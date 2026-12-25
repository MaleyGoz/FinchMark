<!-- src/components/EditorSource.vue — 源码编辑视图，基于CodeMirror 6 -->

<template>
  <div
    class="source-editor w-full h-full min-h-0 overflow-hidden bg-editor-bg"
    style="--editor-toolbar-offset: 0px"
  >
    <div ref="editorRef" class="source-editor-view w-full h-full"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from "vue";
import { useI18n } from "vue-i18n";
import {
  EditorState,
  Compartment,
  StateEffect,
  StateField,
  type Range,
} from "@codemirror/state";

import {
  EditorView,
  ViewPlugin,
  Decoration,
  keymap,
  lineNumbers,
  highlightActiveLine,
  type DecorationSet,
  type ViewUpdate,
} from "@codemirror/view";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
  redo,
  redoDepth,
  undo,
  undoDepth,
} from "@codemirror/commands";
import {
  SearchQuery,
  setSearchQuery,
  getSearchQuery,
  findNext,
  findPrevious,
  replaceNext,
  replaceAll,
  search,
  highlightSelectionMatches,
} from "@codemirror/search";
import { markdown } from "@codemirror/lang-markdown";
import { syntaxTree } from "@codemirror/language";

import { useDocumentStore } from "../stores/document.ts";
import { useSettingsStore } from "../stores/settings.ts";
import {
  normalizeMarkdown,
  createCursorStateFromSource,
  resolveCursorStateToSource,
  captureScrollRatio,
  applyScrollRatio,
  ensureSourceLineVisible,
  type CursorState,
} from "../markdown";
import {
  registerEditorRefocusCallback,
  setActiveEditorKind,
} from "../composables/editorFocusGuard.ts";
import { registerMarkdownOutlineJump } from "../composables/outline.ts";
import { emitToast } from "../composables/toast.ts";
import {
  resolvePasteContent,
  writePlainText,
} from "../services/clipboardService.ts";

const docStore = useDocumentStore();
const settingsStore = useSettingsStore();
const { t } = useI18n();
let lastReadOnlyToastAt = 0;

const editorRef = ref<HTMLElement | null>(null);

let editorView: EditorView | null = null;
let isUpdatingFromStore = false;
let themeObserver: MutationObserver | null = null;

// 防回环：记录与 Store 对齐的规范化文本，避免在源码打字输入空行时被 Store 立即覆写回弹
let syncedNormalizedMarkdown = "";
let currentTabId: string | null = null;
let isRestoringPosition = false;
let userScrolledRecently = false;
let scrollYieldTimer: number | null = null;

const themeCompartment = new Compartment();
const editableCompartment = new Compartment();
const historyCompartment = new Compartment();

const isSourceMode = computed(() => Boolean(docStore.activeTab?.isSourceMode));
const isReadOnly = computed(() => Boolean(docStore.activeTab?.isReadOnly));

const sanitizeForStore = (raw: string) =>
  normalizeMarkdown(raw, { lineEnding: "\n", trailingNewline: false });

// ================= 光标、滚动与打字机锚定 =================
const markUserScrollYield = () => {
  if (isRestoringPosition) return;
  userScrolledRecently = true;
  if (scrollYieldTimer !== null) {
    window.clearTimeout(scrollYieldTimer);
  }
  scrollYieldTimer = window.setTimeout(() => {
    userScrolledRecently = false;
    scrollYieldTimer = null;
  }, 800);
};

/**
 * 保存源码滚动比例；仅当 updateCursor 为 true（用户主动改字/主动移光标）时才刷新跨视图光标状态
 */
const saveCurrentPosition = (
  tabId: string | null = currentTabId,
  updateCursor = false,
) => {
  if (!editorView || !tabId) return;

  docStore.saveScrollState(
    tabId,
    "source",
    captureScrollRatio(editorView.scrollDOM),
  );

  if (updateCursor) {
    const { head } = editorView.state.selection.main;
    const rawSource = editorView.state.doc.toString();
    docStore.saveCursorState(
      tabId,
      createCursorStateFromSource(rawSource, head),
    );
  }
};

const handleEditorScroll = () => {
  if (isRestoringPosition) return;
  markUserScrollYield();
  saveCurrentPosition(currentTabId, false);
};

const applyTypewriterScroll = (force = false) => {
  if (!settingsStore.isTypewriterMode || !isSourceMode.value) return;
  if (!force && userScrolledRecently) return;
  if (!editorView) return;

  const { from } = editorView.state.selection.main;
  const coords = editorView.coordsAtPos(from);
  if (!coords) return;

  const rect = editorView.scrollDOM.getBoundingClientRect();
  const targetY = rect.top + rect.height * 0.42;
  const delta = coords.top - targetY;

  if (Math.abs(delta) > 4) {
    editorView.scrollDOM.scrollTop += delta;
  }
};

const restorePosition = async (
  tabId: string,
  shouldFocus = isSourceMode.value,
) => {
  const scrollState = docStore.getScrollState(tabId, "source");
  const isZeroTarget = !scrollState || scrollState.ratio <= 0.0001;

  if (editorView && isZeroTarget && !docStore.getCursorState(tabId)) {
    editorView.scrollDOM.scrollTop = 0;
  }

  await nextTick();
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  if (!editorView || docStore.activeTabId !== tabId) {
    isRestoringPosition = false;
    return;
  }

  const cursorState = docStore.getCursorState(tabId);
  const rawSource = editorView.state.doc.toString();
  const maxPosition = editorView.state.doc.length;
  const currentHead = editorView.state.selection.main.head;

  const mappedSourcePos = cursorState
    ? resolveCursorStateToSource(rawSource, cursorState)
    : currentHead;
  const cursorPosition = Math.max(0, Math.min(mappedSourcePos, maxPosition));

  isRestoringPosition = true;
  try {
    if (cursorState) {
      editorView.dispatch({
        selection: {
          anchor: cursorPosition,
          head: cursorPosition,
        },
        scrollIntoView: false,
      });
    }

    // 优先用真实光标坐标对齐可视区；若无法取到坐标，再按行号或比例兜底
    const coords = editorView.coordsAtPos(cursorPosition);
    const scroller = editorView.scrollDOM;
    const rect = scroller.getBoundingClientRect();

    if (coords && rect.height > 0) {
      const targetTopInContent = coords.top - rect.top + scroller.scrollTop;
      const targetBottomInContent =
        coords.bottom - rect.top + scroller.scrollTop;
      const viewTop = scroller.scrollTop + 32;
      const viewBottom = scroller.scrollTop + rect.height - 32;

      if (targetTopInContent < viewTop || targetBottomInContent > viewBottom) {
        const desiredTop =
          targetTopInContent -
          0.35 *
            Math.max(
              0,
              rect.height - (targetBottomInContent - targetTopInContent),
            );
        const maxScrollTop = Math.max(0, scroller.scrollHeight - rect.height);
        scroller.scrollTop = Math.max(0, Math.min(maxScrollTop, desiredTop));
      }
    } else if (cursorState) {
      const line = editorView.state.doc.lineAt(cursorPosition);
      const alignedByLine = ensureSourceLineVisible(
        scroller,
        line.number - 1,
        editorView.state.doc.lines,
        { alignRatio: 0.35, behavior: "instant" },
      );
      if (!alignedByLine && !settingsStore.isTypewriterMode && scrollState) {
        applyScrollRatio(scroller, scrollState);
      }
    } else if (!settingsStore.isTypewriterMode && scrollState) {
      applyScrollRatio(scroller, scrollState);
    }

    if (shouldFocus && isSourceMode.value && !editorView.hasFocus) {
      editorView.focus();
    }
  } finally {
    requestAnimationFrame(() => {
      isRestoringPosition = false;
    });
  }
};

const handleSourceWindowRefocus = async () => {
  if (!editorView || !isSourceMode.value || !currentTabId) return;
  if (isRestoringPosition || isUpdatingFromStore) return;
  if (docStore.activeTabId !== currentTabId) return;
  setActiveEditorKind("source");
  await restorePosition(currentTabId, true);
};

const syncEditableCompartment = () => {
  if (!editorView) return;
  editorView.dispatch({
    effects: editableCompartment.reconfigure(
      EditorView.editable.of(!isReadOnly.value),
    ),
  });
};

const jumpToSourceOutlineCursor = (cursorState: CursorState) => {
  const activeId = docStore.activeTabId ?? currentTabId;
  if (!editorView || !activeId) return;
  if (!isSourceMode.value && !docStore.activeTab?.isSourceMode) return;

  const rawSource = editorView.state.doc.toString();
  const maxPosition = editorView.state.doc.length;
  const mappedPos = resolveCursorStateToSource(rawSource, cursorState);
  const targetPos = Math.max(0, Math.min(mappedPos, maxPosition));
  const line = editorView.state.doc.lineAt(targetPos);
  const isFirstLineHeading = line.number === 1;

  isRestoringPosition = true;
  try {
    editorView.dispatch({
      selection: {
        anchor: targetPos,
        head: targetPos,
      },
      scrollIntoView: false,
    });

    const scroller = editorView.scrollDOM;
    const coords = editorView.coordsAtPos(targetPos);
    const rect = scroller.getBoundingClientRect();

    if (isFirstLineHeading) {
      scroller.scrollTop = 0;
    } else if (coords && rect.height > 0) {
      const topInContent = coords.top - rect.top + scroller.scrollTop;
      const bottomInContent = coords.bottom - rect.top + scroller.scrollTop;
      const targetHeight = Math.max(0, bottomInContent - topInContent);
      const maxScrollTop = Math.max(0, scroller.scrollHeight - rect.height);
      const desiredTop =
        topInContent - 0.25 * Math.max(0, rect.height - targetHeight);
      scroller.scrollTop = Math.max(0, Math.min(maxScrollTop, desiredTop));
    } else {
      ensureSourceLineVisible(
        scroller,
        line.number - 1,
        editorView.state.doc.lines,
        { alignRatio: 0.25, behavior: "instant" },
      );
    }

    if (!isReadOnly.value && !editorView.hasFocus) {
      editorView.focus();
    }

    if (isFirstLineHeading) {
      requestAnimationFrame(() => {
        if (editorView) {
          editorView.scrollDOM.scrollTop = 0;
        }
      });
    }
  } finally {
    requestAnimationFrame(() => {
      isRestoringPosition = false;
    });
  }
};

// ================= Heading Styles =================
const headingClasses: Record<string, string> = {
  ATXHeading1: "cm-heading-1",
  ATXHeading2: "cm-heading-2",
  ATXHeading3: "cm-heading-3",
  ATXHeading4: "cm-heading-4",
  ATXHeading5: "cm-heading-5",
  ATXHeading6: "cm-heading-6",
};

const headingDecorationPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = this.buildDecorations(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = this.buildDecorations(update.view);
      }
    }

    buildDecorations(view: EditorView): DecorationSet {
      const ranges: Range<Decoration>[] = [];

      syntaxTree(view.state).iterate({
        enter: (node) => {
          const className = headingClasses[node.name];
          if (!className) return;

          const line = view.state.doc.lineAt(node.from);
          ranges.push(
            Decoration.line({
              attributes: {
                class: className,
              },
            }).range(line.from),
          );
        },
      });

      return Decoration.set(ranges, true);
    }
  },
  {
    decorations: (plugin) => plugin.decorations,
  },
);

interface SearchHighlightSpec {
  query: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  useRegex: boolean;
  currentIndex: number;
}

const setSearchHighlightEffect =
  StateEffect.define<SearchHighlightSpec | null>();

function buildSearchDecorationsFromState(
  state: EditorState,
  spec: SearchHighlightSpec,
): DecorationSet {
  if (!spec.query) {
    return Decoration.none;
  }

  const q = new SearchQuery({
    search: spec.query,
    caseSensitive: spec.caseSensitive,
    wholeWord: spec.wholeWord,
    regexp: spec.useRegex,
  });

  if (!q.valid) {
    return Decoration.none;
  }

  const ranges: Array<{ from: number; to: number }> = [];
  const cursor = q.getCursor(state.doc);
  let item = cursor.next();
  while (!item.done) {
    ranges.push({ from: item.value.from, to: item.value.to });
    item = cursor.next();
  }

  if (ranges.length === 0) {
    return Decoration.none;
  }

  // 优先按当前选区定位匹配项；若无精确选区则退回 spec.currentIndex
  const { from, to } = state.selection.main;
  const selMatchedIdx = ranges.findIndex(
    (r) => (r.from === from && r.to === to) || (from >= r.from && to <= r.to),
  );

  const activeIdx =
    selMatchedIdx >= 0
      ? selMatchedIdx
      : spec.currentIndex >= 0 && spec.currentIndex < ranges.length
        ? spec.currentIndex
        : 0;

  const decos: Range<Decoration>[] = [];

  const activeLine = state.doc.lineAt(ranges[activeIdx].from);
  decos.push(
    Decoration.line({
      attributes: { class: "cm-search-match-line" },
    }).range(activeLine.from),
  );

  ranges.forEach((r, idx) => {
    if (r.from < r.to) {
      decos.push(
        Decoration.mark({
          class:
            idx === activeIdx
              ? "cm-search-match-current"
              : "cm-search-match-other",
        }).range(r.from, r.to),
      );
    }
  });

  decos.sort((a, b) => a.from - b.from || a.to - b.to);
  return Decoration.set(decos, true);
}

const searchHighlightField = StateField.define<{
  decorations: DecorationSet;
  spec: SearchHighlightSpec | null;
}>({
  create() {
    return { decorations: Decoration.none, spec: null };
  },
  update(value, tr) {
    let nextSpec = value.spec;
    let specChanged = false;

    for (const effect of tr.effects) {
      if (effect.is(setSearchHighlightEffect)) {
        nextSpec = effect.value;
        specChanged = true;
      }
    }

    if (nextSpec === null) {
      return { decorations: Decoration.none, spec: null };
    }

    // 每次文档变化、选区跳转或 effect 更新都重算，保证当前结果文字与当前结果行严格同步
    if (specChanged || tr.docChanged || tr.selection) {
      return {
        decorations: buildSearchDecorationsFromState(tr.state, nextSpec),
        spec: nextSpec,
      };
    }

    return {
      decorations: value.decorations.map(tr.changes),
      spec: nextSpec,
    };
  },
  provide: (field) =>
    EditorView.decorations.from(field, (value) => value.decorations),
});

// ================= Theme =================
const isDarkTheme = () => {
  return document.documentElement.classList.contains("dark");
};

const lightTheme = EditorView.theme(
  {
    "&": {
      height: "100%",
      backgroundColor: "var(--finch-bg-editor)",
      color: "var(--finch-text-main)",
      fontSize: "16px",
    },

    ".cm-scroller": {
      fontFamily: "var(--finch-font-mono)",
      lineHeight: "1.7",
      overflow: "auto",
    },

    ".cm-content": {
      caretColor: "var(--finch-primary)",
      padding: "16px 24px",
    },

    ".cm-gutters": {
      backgroundColor: "var(--finch-bg-panel)",
      color: "var(--finch-text-muted)",
      border: "none",
    },

    ".cm-activeLine": {
      backgroundColor: "var(--finch-bg-subtle)",
    },

    ".cm-activeLineGutter": {
      color: "var(--finch-text-main)",
    },

    ".cm-selectionBackground": {
      backgroundColor: "transparent !important",
    },

    "&.cm-focused .cm-selectionBackground": {
      backgroundColor: "transparent !important",
    },

    ".cm-search-match-other": {
      backgroundColor: "#ccffbb !important",
      color: "#111827 !important",
      borderRadius: "2px",
    },

    ".cm-search-match-current": {
      backgroundColor: "#ff9e2c !important",
      color: "#111827 !important",
      fontWeight: "600",
      borderRadius: "2px",
    },

    ".cm-line.cm-search-match-line": {
      backgroundColor: "#fef3c7 !important",
    },
  },
  { dark: false },
);

const darkTheme = EditorView.theme(
  {
    "&": {
      height: "100%",
      backgroundColor: "var(--finch-bg-editor)",
      color: "var(--finch-text-main)",
      fontSize: "16px",
    },

    ".cm-scroller": {
      fontFamily: "var(--finch-font-mono)",
      lineHeight: "1.7",
      overflow: "auto",
    },

    ".cm-content": {
      caretColor: "var(--finch-primary)",
      padding: "16px 24px",
    },

    ".cm-gutters": {
      backgroundColor: "var(--finch-bg-panel)",
      color: "var(--finch-text-muted)",
      border: "none",
    },

    ".cm-activeLine": {
      backgroundColor: "var(--finch-bg-subtle)",
    },

    ".cm-activeLineGutter": {
      color: "var(--finch-text-main)",
    },

    ".cm-selectionBackground": {
      backgroundColor: "transparent !important",
    },

    "&.cm-focused .cm-selectionBackground": {
      backgroundColor: "transparent !important",
    },

    ".cm-search-match-other": {
      backgroundColor: "#ccffbb !important",
      color: "#111827 !important",
      borderRadius: "2px",
    },

    ".cm-search-match-current": {
      backgroundColor: "#ff9e2c !important",
      color: "#111827 !important",
      fontWeight: "600",
      borderRadius: "2px",
    },

    ".cm-line.cm-search-match-line": {
      backgroundColor: "#fef3c7 !important",
    },
  },
  { dark: true },
);

const getThemeExtension = () => (isDarkTheme() ? darkTheme : lightTheme);

// ================= Initialize =================

onMounted(() => {
  if (!editorRef.value) return;

  if (isSourceMode.value) {
    setActiveEditorKind("source");
  }
  registerEditorRefocusCallback("source", handleSourceWindowRefocus);

  const initialDoc = docStore.activeContent;
  syncedNormalizedMarkdown = sanitizeForStore(initialDoc);

  const state = EditorState.create({
    doc: initialDoc,

    extensions: [
      lineNumbers(),
      highlightActiveLine(),
      historyCompartment.of(history()),
      history(),
      markdown(),
      headingDecorationPlugin,
      searchHighlightField,
      highlightSelectionMatches(),
      search({
        createPanel: () => ({ dom: document.createElement("div") }),
      }),
      keymap.of([
        {
          key: "Mod-z",
          run: () => {
            if (!docStore.activeTabId || isReadOnly.value) return false;
            const ok = docStore.undoTabHistory(docStore.activeTabId);
            if (ok && editorView) {
              const targetContent = docStore.activeContent ?? "";
              const currentContent = editorView.state.doc.toString();
              syncedNormalizedMarkdown = sanitizeForStore(targetContent);
              isUpdatingFromStore = true;
              try {
                editorView.dispatch({
                  changes: {
                    from: 0,
                    to: currentContent.length,
                    insert: targetContent,
                  },
                });
              } finally {
                isUpdatingFromStore = false;
              }
              emitSourceHistoryState();
            }
            return true;
          },
        },
        {
          key: "Mod-y",
          run: () => {
            if (!docStore.activeTabId || isReadOnly.value) return false;
            const ok = docStore.redoTabHistory(docStore.activeTabId);
            if (ok && editorView) {
              const targetContent = docStore.activeContent ?? "";
              const currentContent = editorView.state.doc.toString();
              syncedNormalizedMarkdown = sanitizeForStore(targetContent);
              isUpdatingFromStore = true;
              try {
                editorView.dispatch({
                  changes: {
                    from: 0,
                    to: currentContent.length,
                    insert: targetContent,
                  },
                });
              } finally {
                isUpdatingFromStore = false;
              }
              emitSourceHistoryState();
            }
            return true;
          },
        },
        {
          key: "Mod-Shift-z",
          run: () => {
            if (!docStore.activeTabId || isReadOnly.value) return false;
            const ok = docStore.redoTabHistory(docStore.activeTabId);
            if (ok && editorView) {
              const targetContent = docStore.activeContent ?? "";
              const currentContent = editorView.state.doc.toString();
              syncedNormalizedMarkdown = sanitizeForStore(targetContent);
              isUpdatingFromStore = true;
              try {
                editorView.dispatch({
                  changes: {
                    from: 0,
                    to: currentContent.length,
                    insert: targetContent,
                  },
                });
              } finally {
                isUpdatingFromStore = false;
              }
              emitSourceHistoryState();
            }
            return true;
          },
        },
        { key: "Mod-Shift-Z", run: redo },
        indentWithTab,
        ...defaultKeymap,
        ...historyKeymap,
      ]),
      EditorView.lineWrapping,
      editableCompartment.of(EditorView.editable.of(!isReadOnly.value)),
      EditorState.transactionFilter.of((tr) => {
        if (isReadOnly.value && tr.docChanged) {
          const now = Date.now();
          if (now - lastReadOnlyToastAt > 1200) {
            lastReadOnlyToastAt = now;
            emitToast(t("editor.readOnlyModeToast"));
          }
          return [];
        }
        return tr;
      }),
      themeCompartment.of(getThemeExtension()),

      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          emitSourceHistoryState();
        }
        if (update.docChanged && !isUpdatingFromStore) {
          if (!currentTabId || docStore.activeTabId !== currentTabId) return;
          const rawContent = update.state.doc.toString();
          syncedNormalizedMarkdown = sanitizeForStore(rawContent);
          docStore.updateActiveContent(rawContent, "source");
        }

        const userInitiatedMove =
          !isRestoringPosition &&
          !isUpdatingFromStore &&
          (update.docChanged ||
            (update.selectionSet &&
              update.transactions.some(
                (tr) => tr.isUserEvent("select") || tr.isUserEvent("input"),
              )));

        if (userInitiatedMove) {
          saveCurrentPosition(currentTabId, true);
        } else if (
          !isRestoringPosition &&
          !isUpdatingFromStore &&
          update.viewportChanged
        ) {
          saveCurrentPosition(currentTabId, false);
        }

        if (!isRestoringPosition && !isUpdatingFromStore && update.docChanged) {
          userScrolledRecently = false;
          requestAnimationFrame(() => applyTypewriterScroll(false));
        }
      }),
    ],
  });

  editorView = new EditorView({
    state,
    parent: editorRef.value,
  });

  emitSourceHistoryState();

  registerMarkdownOutlineJump(jumpToSourceOutlineCursor);

  editorView.scrollDOM.classList.add("global-scrollbar");
  editorView.scrollDOM.addEventListener("scroll", handleEditorScroll, {
    passive: true,
  });

  currentTabId = docStore.activeTabId;

  if (currentTabId) {
    restorePosition(currentTabId, isSourceMode.value);
  }

  themeObserver = new MutationObserver(() => {
    if (!editorView) return;

    editorView.dispatch({
      effects: themeCompartment.reconfigure(getThemeExtension()),
    });
  });

  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
});

// ================= 标签切换与视图切换 =================

watch(
  () => docStore.activeTabId,
  async (newTabId, oldTabId) => {
    if (oldTabId) {
      saveCurrentPosition(oldTabId, isSourceMode.value);
    }

    isRestoringPosition = true;
    currentTabId = newTabId;
    syncEditableCompartment();

    if (editorView) {
      editorView.dispatch({
        effects: historyCompartment.reconfigure(history()),
      });
    }

    if (newTabId) {
      emitSourceHistoryState();
      await restorePosition(newTabId, isSourceMode.value);
    } else {
      emitSourceHistoryState();
      isRestoringPosition = false;
    }
  },
  {
    flush: "sync",
  },
);

watch(
  isSourceMode,
  async (nowSource, wasSource) => {
    syncEditableCompartment();

    if (!wasSource && nowSource && currentTabId) {
      registerMarkdownOutlineJump(jumpToSourceOutlineCursor);
      if (editorView) {
        const latest = docStore.activeContent ?? "";
        const normalizedLatest = sanitizeForStore(latest);
        const currentDoc = editorView.state.doc.toString();
        const normalizedCurrent = sanitizeForStore(currentDoc);
        syncedNormalizedMarkdown = normalizedLatest;

        if (normalizedLatest !== normalizedCurrent || latest !== currentDoc) {
          isUpdatingFromStore = true;
          try {
            editorView.dispatch({
              changes: {
                from: 0,
                to: currentDoc.length,
                insert: latest,
              },
            });
          } finally {
            isUpdatingFromStore = false;
          }
        }
      }
      setActiveEditorKind("source");
      await restorePosition(currentTabId, true);
      return;
    }

    if (wasSource && !nowSource && currentTabId) {
      setActiveEditorKind("markdown");
      saveCurrentPosition(currentTabId, true);
    }
  },
  {
    flush: "sync",
  },
);

watch(isReadOnly, async () => {
  syncEditableCompartment();
  if (currentTabId && isSourceMode.value) {
    await restorePosition(currentTabId, false);
  }
});

watch(
  () => settingsStore.isFocusMode,
  async () => {
    if (!editorView || !isSourceMode.value) return;
    if (currentTabId) {
      await restorePosition(currentTabId, false);
    }
  },
);

watch(
  () => settingsStore.isTypewriterMode,
  () => {
    if (!editorView || !isSourceMode.value || !currentTabId) return;
    saveCurrentPosition(currentTabId, false);
  },
);

// ================= Store Synchronization =================
watch(
  () => docStore.activeContent,
  (newContent) => {
    if (!editorView) return;

    const incoming = newContent ?? "";
    const currentContent = editorView.state.doc.toString();
    if (incoming === currentContent) {
      syncedNormalizedMarkdown = sanitizeForStore(incoming);
      return;
    }

    syncedNormalizedMarkdown = sanitizeForStore(incoming);
    isUpdatingFromStore = true;
    try {
      editorView.dispatch({
        changes: {
          from: 0,
          to: currentContent.length,
          insert: incoming,
        },
      });
    } finally {
      isUpdatingFromStore = false;
    }

    // 换文档（切标签）后，若仍有搜索词，重新统计让计数/箭头状态跟随新文档
    // （源码模式的"定位"不记忆，默认第 1 个匹配）
    if (lastSearchPayload && lastSearchPayload.query && lastOnStats) {
      emitSearchMatches(lastOnStats, lastSearchPayload);
    }
  },
);

// ================= 查找替换功能 =================

export interface SourceSearchState {
  query: string;
  replace: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  useRegex: boolean;
}

const syncSearchHighlight = (
  payload: SourceSearchState,
  currentIndex: number,
  total: number,
) => {
  if (!editorView) return;
  if (!payload.query || total <= 0) {
    editorView.dispatch({
      effects: setSearchHighlightEffect.of(null),
    });
    return;
  }

  editorView.dispatch({
    effects: setSearchHighlightEffect.of({
      query: payload.query,
      caseSensitive: payload.caseSensitive,
      wholeWord: payload.wholeWord,
      useRegex: payload.useRegex,
      currentIndex: currentIndex >= 0 ? currentIndex : 0,
    }),
  });
};

const emitSearchMatches = (
  onStats?: (stats: { currentIndex: number; total: number }) => void,
  payload?: SourceSearchState,
) => {
  if (!editorView) return;
  const q = getSearchQuery(editorView.state);
  if (!q.search || !q.valid) {
    if (payload) {
      syncSearchHighlight(payload, -1, 0);
    }
    onStats?.({ currentIndex: -1, total: 0 });
    return;
  }

  const cursor = q.getCursor(editorView.state.doc);
  const ranges: Array<{ from: number; to: number }> = [];
  let item = cursor.next();
  while (!item.done) {
    ranges.push({ from: item.value.from, to: item.value.to });
    item = cursor.next();
  }

  if (ranges.length === 0) {
    if (payload) {
      syncSearchHighlight(payload, -1, 0);
    }
    onStats?.({ currentIndex: -1, total: 0 });
    return;
  }

  const { from, to } = editorView.state.selection.main;
  const matchedIdx = ranges.findIndex((r) => r.from === from && r.to === to);
  const resolvedIndex = matchedIdx >= 0 ? matchedIdx : 0;

  if (payload) {
    syncSearchHighlight(payload, resolvedIndex, ranges.length);
  }

  onStats?.({
    currentIndex: resolvedIndex,
    total: ranges.length,
  });
};

let lastSearchPayload: SourceSearchState | undefined;
let lastOnStats:
  | ((stats: { currentIndex: number; total: number }) => void)
  | undefined;

const applySourceSearchQuery = (
  payload: SourceSearchState,
  onStats?: (stats: { currentIndex: number; total: number }) => void,
) => {
  if (!editorView) return;
  lastSearchPayload = payload;
  if (onStats) lastOnStats = onStats;
  const query = new SearchQuery({
    search: payload.query,
    replace: payload.replace,
    caseSensitive: payload.caseSensitive,
    wholeWord: payload.wholeWord,
    regexp: payload.useRegex,
  });
  editorView.dispatch({
    effects: setSearchQuery.of(query),
  });
  emitSearchMatches(onStats, payload);
};

const emitSourceHistoryState = () => {
  const { canUndo, canRedo } = docStore.getTabHistoryAvailability(
    docStore.activeTabId,
  );
  window.dispatchEvent(
    new CustomEvent("finchmark:source-history-change", {
      detail: { canUndo, canRedo },
    }),
  );
};

defineExpose({
  setSearch: applySourceSearchQuery,
  findNext: (
    onStats?: (stats: { currentIndex: number; total: number }) => void,
  ) => {
    if (!editorView) return;
    findNext(editorView);
    emitSearchMatches(onStats, lastSearchPayload);
  },
  findPrevious: (
    onStats?: (stats: { currentIndex: number; total: number }) => void,
  ) => {
    if (!editorView) return;
    findPrevious(editorView);
    emitSearchMatches(onStats, lastSearchPayload);
  },
  replaceCurrent: (
    replaceText: string,
    payload: SourceSearchState,
    onStats?: (stats: { currentIndex: number; total: number }) => void,
  ) => {
    if (!editorView) return;
    lastSearchPayload = { ...payload, replace: replaceText };
    const query = new SearchQuery({
      search: payload.query,
      replace: replaceText,
      caseSensitive: payload.caseSensitive,
      wholeWord: payload.wholeWord,
      regexp: payload.useRegex,
    });
    editorView.dispatch({ effects: setSearchQuery.of(query) });
    replaceNext(editorView);
    emitSearchMatches(onStats, lastSearchPayload);
  },
  replaceAll: (
    replaceText: string,
    payload: SourceSearchState,
    onStats?: (stats: { currentIndex: number; total: number }) => void,
  ) => {
    if (!editorView) return;
    lastSearchPayload = { ...payload, replace: replaceText };
    const query = new SearchQuery({
      search: payload.query,
      replace: replaceText,
      caseSensitive: payload.caseSensitive,
      wholeWord: payload.wholeWord,
      regexp: payload.useRegex,
    });
    editorView.dispatch({ effects: setSearchQuery.of(query) });
    replaceAll(editorView);
    emitSearchMatches(onStats, lastSearchPayload);
  },
  clearSearch: (
    onStats?: (stats: { currentIndex: number; total: number }) => void,
  ) => {
    if (!editorView) return;
    lastSearchPayload = undefined;
    if (onStats) lastOnStats = onStats;
    // 清 CodeMirror 的 SearchQuery（否则 findNext 之类快捷键还会命中旧词）
    editorView.dispatch({
      effects: setSearchQuery.of(new SearchQuery({ search: "" })),
    });
    // 清自定义高亮 field
    editorView.dispatch({
      effects: setSearchHighlightEffect.of(null),
    });
    onStats?.({ currentIndex: -1, total: 0 });
  },
  undo: () => {
    const targetTabId = docStore.activeTabId;
    if (!editorView || !targetTabId || isReadOnly.value) return;
    const ok = docStore.undoTabHistory(targetTabId);
    if (ok && docStore.activeTabId === targetTabId) {
      const targetContent = docStore.tabContents[targetTabId] ?? "";
      const currentContent = editorView.state.doc.toString();
      syncedNormalizedMarkdown = sanitizeForStore(targetContent);
      isUpdatingFromStore = true;
      try {
        editorView.dispatch({
          changes: {
            from: 0,
            to: currentContent.length,
            insert: targetContent,
          },
        });
      } finally {
        isUpdatingFromStore = false;
      }
    }
    emitSourceHistoryState();
  },
  redo: () => {
    if (!editorView || isReadOnly.value) return;
    const ok = docStore.redoTabHistory(docStore.activeTabId);
    if (ok) {
      const targetContent = docStore.activeContent ?? "";
      const currentContent = editorView.state.doc.toString();
      syncedNormalizedMarkdown = sanitizeForStore(targetContent);
      isUpdatingFromStore = true;
      try {
        editorView.dispatch({
          changes: {
            from: 0,
            to: currentContent.length,
            insert: targetContent,
          },
        });
      } finally {
        isUpdatingFromStore = false;
      }
    }
    emitSourceHistoryState();
  },
  getHistoryState: () => {
    return docStore.getTabHistoryAvailability(docStore.activeTabId);
  },
  getSelectedText: (): string => {
    if (!editorView) return "";
    const { from, to } = editorView.state.selection.main;
    if (from === to) return "";
    return editorView.state.doc.sliceString(from, to);
  },
  cut: async (): Promise<void> => {
    if (!editorView || isReadOnly.value) return;
    const { from, to } = editorView.state.selection.main;
    if (from === to) return;
    const text = editorView.state.doc.sliceString(from, to);
    const wrote = await writePlainText(text);
    if (!wrote) {
      document.execCommand("cut");
      return;
    }
    editorView.dispatch({
      changes: { from, to, insert: "" },
      selection: { anchor: from },
    });
  },
  copy: async (): Promise<void> => {
    if (!editorView) return;
    const { from, to } = editorView.state.selection.main;
    if (from === to) return;
    const text = editorView.state.doc.sliceString(from, to);
    const wrote = await writePlainText(text);
    if (!wrote) {
      document.execCommand("copy");
    }
  },
  paste: async (): Promise<void> => {
    if (!editorView || isReadOnly.value) return;
    const resolved = await resolvePasteContent({ preferRichMarkdown: true });
    const text = resolved.markdown || resolved.plainText;
    if (!text) return;
    const { from, to } = editorView.state.selection.main;
    editorView.focus();
    editorView.dispatch({
      changes: { from, to, insert: text },
      selection: { anchor: from + text.length },
      scrollIntoView: true,
    });
    emitSourceHistoryState();
  },
  pasteAsPlainText: async (): Promise<void> => {
    if (!editorView || isReadOnly.value) return;
    const resolved = await resolvePasteContent({ preferRichMarkdown: false });
    const text = resolved.plainText;
    if (!text) return;
    const { from, to } = editorView.state.selection.main;
    editorView.focus();
    editorView.dispatch({
      changes: { from, to, insert: text },
      selection: { anchor: from + text.length },
      scrollIntoView: true,
    });
    emitSourceHistoryState();
  },
  selectAll: (): void => {
    if (!editorView) return;
    const docLength = editorView.state.doc.length;
    if (docLength <= 0) return;
    editorView.dispatch({
      selection: { anchor: 0, head: docLength },
    });
  },
  getContextMenuState: () => {
    if (!editorView || !docStore.activeTab) {
      return {
        canUndo: false,
        canRedo: false,
        canCut: false,
        canCopy: false,
        canPaste: false,
        canSelectAll: false,
      };
    }
    const { from, to } = editorView.state.selection.main;
    const hasSelection = from !== to;
    const hasContent = editorView.state.doc.length > 0;
    const editable = !isReadOnly.value;
    const hist = docStore.getTabHistoryAvailability(docStore.activeTabId);
    return {
      canUndo: editable && hist.canUndo,
      canRedo: editable && hist.canRedo,
      canCut: editable && hasSelection,
      canCopy: hasSelection,
      canPaste: editable,
      canSelectAll: hasContent,
    };
  },
  focusEditor: () => {
    editorView?.focus();
  },
});

// ================= Cleanup =================
onUnmounted(() => {
  registerMarkdownOutlineJump(null);
  registerEditorRefocusCallback("source", null);
  if (currentTabId) {
    saveCurrentPosition(currentTabId, false);
  }
  if (scrollYieldTimer !== null) {
    window.clearTimeout(scrollYieldTimer);
  }
  themeObserver?.disconnect();
  themeObserver = null;

  editorView?.scrollDOM.removeEventListener("scroll", handleEditorScroll);
  editorView?.destroy();
  editorView = null;
});
</script>

<style scoped>
.source-editor-view {
  height: 100%;
  overflow: hidden;
}

.source-editor-view :deep(.cm-line.cm-heading-1) {
  color: var(--finch-primary);
  font-size: 32px;
  font-weight: 700;
  line-height: 1.3;
  padding-top: 24px;
  padding-bottom: 12px;
}

.source-editor-view :deep(.cm-line.cm-heading-2) {
  color: var(--finch-primary);
  font-size: 24px;
  font-weight: 700;
  line-height: 1.4;
  padding-top: 20px;
  padding-bottom: 10px;
}

.source-editor-view :deep(.cm-line.cm-heading-3) {
  color: var(--finch-primary);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.5;
  padding-top: 16px;
  padding-bottom: 8px;
}

.source-editor-view
  :deep(.cm-line.cm-heading-4, .cm-line.cm-heading-5, .cm-line.cm-heading-6) {
  color: var(--finch-primary);
  font-size: 16px;
  font-weight: 700;
  line-height: 1.7;
  padding-top: 12px;
  padding-bottom: 6px;
}

.source-editor-view :deep(.cm-editor) {
  height: 100%;
}

.source-editor-view :deep(.cm-lineNumbers .cm-gutterElement) {
  display: flex;
  align-items: center;
}
</style>

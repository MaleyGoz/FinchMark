<!-- src/components/Editor.vue — 编辑器容器与模式切换 -->

<template>
  <div
    class="relative flex-1 flex flex-col min-h-0 h-full w-full overflow-hidden bg-editor-bg"
    :class="{
      'is-focus-mode': settingsStore.isFocusMode,
      'is-typewriter-mode': settingsStore.isTypewriterMode,
      'is-readonly-mode': isReadOnly,
    }"
  >
    <!-- 可视化编辑模式 -->
    <div
      v-show="!isSourceMode"
      class="relative flex-1 min-h-0 w-full"
      style="background-color: var(--finch-canvas-bg)"
      @contextmenu.prevent.stop="handleEditorContextMenu"
    >
      <!-- 悬浮工具栏（只读模式、源代码模式下自动收起） -->
      <Toolbar v-if="showFloatingToolbar" />

      <MilkdownProvider>
        <div
          ref="containerRef"
          class="w-full h-full min-h-0 overflow-y-auto overflow-x-hidden global-scrollbar px-4 sm:px-6 md:px-8"
          :class="[
            showFloatingToolbar ? 'pt-[72px]' : 'pt-6',
            isReadOnly ? 'cursor-default' : 'cursor-text',
          ]"
          @scroll="handleMarkdownContainerScroll"
          @click="handleMarkdownContainerClick"
          @dragleave="handleMarkdownPaddingDragLeave"
        >
          <div
            class="milkdown-container finch-markdown w-full max-w-[900px] mx-auto px-5 sm:px-6 md:px-12 pt-4 pb-10 min-h-full rounded-xl"
            style="background-color: var(--finch-markdown-bg)"
            @dragover.capture="handleMarkdownPaddingDragOver"
            @drop="handleMarkdownPaddingDrop"
          >
            <Markdown
              ref="markdownRef"
              :is-dark="isDark"
              @ready="emit('ready')"
            />
          </div>
        </div>
      </MilkdownProvider>
    </div>

    <!-- 源码编辑模式 -->
    <div
      v-show="isSourceMode"
      class="w-full h-full min-h-0 overflow-hidden"
      @contextmenu.prevent.stop="handleEditorContextMenu"
    >
      <Source ref="sourceRef" />
    </div>

    <!-- 悬浮查找替换框 -->
    <FindReplace
      ref="findReplaceRef"
      v-model:visible="findReplaceVisible"
      :initial-replace-mode="findReplaceExpandReplace"
      :initial-query="findReplaceInitialQuery"
      :query-trigger="findReplaceQueryTrigger"
      :current-match-index="currentMatchIndex"
      :total-matches="totalMatches"
      :top-offset="44"
      :right-offset="20"
      @query-change="handleQueryChange"
      @find-next="handleFindNext"
      @find-previous="handleFindPrevious"
      @replace-current="handleReplaceCurrent"
      @replace-all="handleReplaceAll"
      @close="handleFindReplaceClose"
    />

    <!-- 超链接输入弹窗 -->
    <LinkPopover />

    <!-- 图片兼容风险与 50MB 大体积悬停提示 -->
    <ImageHoverTip />

    <!-- 图片链接尾部悬停“转为图片”按钮 -->
    <button
      v-if="linkConvertBtn.visible && !isSourceMode && !isReadOnly"
      type="button"
      class="fixed z-40 inline-flex items-center gap-1.5 h-[26px] px-2 py-0 rounded-md text-xs font-medium leading-none shadow-sm border transition-opacity select-none cursor-pointer"
      :style="{
        left: `${linkConvertBtn.x}px`,
        top: `${linkConvertBtn.y}px`,
        backgroundColor: isDark ? '#262629' : '#ffffff',
        borderColor: isDark ? '#3f3f46' : '#d1d5db',
        color: isDark ? '#f4f4f5' : '#1f2937',
      }"
      @mouseenter="cancelHideLinkConvertBtn"
      @mouseleave="scheduleHideLinkConvertBtn"
      @mousedown.prevent.stop
      @click.prevent.stop="handleConvertLinkToImageClick"
    >
      <PictureIcon class="w-[17px] h-[17px] shrink-0" />
      <span class="leading-none">{{ t("editor.convertLinkToImage") }}</span>
    </button>

    <!-- 正文版心上方自动消失提示 -->
    <Toast />

    <!-- 第二/第三梯队特殊图片右键菜单（第一梯队保持无菜单干净状态） -->
    <SpecialImagesContextMenu
      v-model:visible="specialImageMenuVisible"
      :x="specialImageMenuX"
      :y="specialImageMenuY"
      :target-ext-label="specialImageMenuState.targetExtLabel"
      :busy="specialImageMenuBusy"
      :can-convert-to-jpg="specialImageMenuState.canConvertToJpg"
      :can-convert-to-png="specialImageMenuState.canConvertToPng"
      :can-compress-single="specialImageMenuState.canCompressSingle"
      :can-convert-all-failed="specialImageMenuState.canConvertAllFailed"
      :can-compress-all="specialImageMenuState.canCompressAll"
      @action="handleSpecialImageMenuAction"
    />

    <!-- 编辑器右键菜单 -->
    <EditorContextMenu
      v-model:visible="contextMenuVisible"
      :x="contextMenuX"
      :y="contextMenuY"
      :can-undo="contextMenuState.canUndo"
      :can-redo="contextMenuState.canRedo"
      :can-cut="contextMenuState.canCut"
      :can-copy="contextMenuState.canCopy"
      :can-paste="contextMenuState.canPaste"
      :can-paste-as-plain-text="contextMenuState.canPaste"
      :can-delete="contextMenuState.canDelete"
      :can-select-All="contextMenuState.canSelectAll"
      :table-multi-cell-selected="contextMenuState.tableMultiCellSelected"
      @action="handleContextMenuAction"
    />

    <!-- 快捷键 Ctrl/Cmd + E 光标处 Emoji 选择器（仅可视化视图） -->
    <Teleport to="body">
      <EmojiPicker
        v-if="cursorEmojiPicker.open && !isSourceMode && !isReadOnly"
        mode="cursor"
        :anchor-rect="cursorEmojiPicker.anchorRect"
        :locale="settingsStore.language"
        :insert-context="cursorEmojiPicker.insertContext"
        @select="handleCursorEmojiSelect"
        @close="closeCursorEmojiPicker"
      />
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import { emitToast } from "../composables/toast.ts";
import { MilkdownProvider } from "@milkdown/vue";
import Markdown from "./EditorMarkdown.vue";
import Source from "./EditorSource.vue";
import Toolbar from "./Toolbar.vue";
import Toast from "./widgets/Toast.vue";
import ImageHoverTip from "./widgets/ImageHoverTip.vue";
import LinkPopover from "./widgets/LinkPopover.vue";
import FindReplace, { type FindReplaceQuery } from "./widgets/FindReplace.vue";
import SpecialImagesContextMenu, {
  type SpecialImageMenuAction,
} from "./widgets/SpecialImagesContextMenu.vue";
import EditorContextMenu, {
  type EditorContextMenuAction,
} from "./widgets/EditorContextMenu.vue";
import { sanitizeSelectionForFind } from "../composables/findRepalce.ts";
import {
  EmojiPicker,
  type PickerAnchorRect,
  type EmojiInsertContext,
} from "../emoji";
import PictureIcon from "../assets/ui-icons/toolbar/picture.svg";
import { isSupportedNetworkImageUrl } from "../services/clipboardService.ts";
import {
  prepareImageInsertion,
  validateLocalImageFile,
} from "../services/imageService.ts";
import { useDocumentStore } from "../stores/document.ts";
import { useSettingsStore } from "../stores/settings.ts";
import { applyScrollRatio, captureScrollRatio } from "../markdown";
import { openUrl } from "@tauri-apps/plugin-opener";

// 引入 Milkdown 主题公共基础样式
import "@milkdown/crepe/theme/common/style.css";

const THEME_LINK_ID = "finch-milkdown-theme-css";
const NORD_LIGHT_URL = new URL(
  "@milkdown/crepe/theme/nord.css",
  import.meta.url,
).href;
const NORD_DARK_URL = new URL(
  "@milkdown/crepe/theme/nord-dark.css",
  import.meta.url,
).href;

let htmlClassObserver: MutationObserver | null = null;
const isDark = ref(document.documentElement.classList.contains("dark"));

const syncMilkdownColorTheme = () => {
  const darkNow = document.documentElement.classList.contains("dark");
  isDark.value = darkNow;
  const targetHref = darkNow ? NORD_DARK_URL : NORD_LIGHT_URL;

  let linkEl = document.getElementById(THEME_LINK_ID) as HTMLLinkElement | null;
  if (!linkEl) {
    linkEl = document.createElement("link");
    linkEl.id = THEME_LINK_ID;
    linkEl.rel = "stylesheet";
    document.head.appendChild(linkEl);
  }

  if (linkEl.getAttribute("href") !== targetHref) {
    linkEl.setAttribute("href", targetHref);
  }
};

const emit = defineEmits<{
  ready: [];
}>();

const docStore = useDocumentStore();
const settingsStore = useSettingsStore();

const containerRef = ref<HTMLElement | null>(null);

// 标签级源码模式（默认 false -> 可视化视图）
const isSourceMode = computed(() => Boolean(docStore.activeTab?.isSourceMode));

// 标签级只读模式（默认 false -> 可编辑）
const isReadOnly = computed(() => Boolean(docStore.activeTab?.isReadOnly));

// 仅在悬浮工具栏模式且当前标签非只读、非源码模式时显示悬浮工具栏
const showFloatingToolbar = computed(
  () =>
    settingsStore.toolbarMode === "floating" &&
    !isReadOnly.value &&
    !isSourceMode.value,
);

const lastNonZeroRatioByTab = new Map<string, number>();

// 切换标签期间的过渡态保护：
// 关闭/切换标签时，EditorMarkdown 会 replaceAll 新内容，但 containerRef 的 scrollTop
// 仍保留旧 tab 的残留值。此时浏览器会 fire scroll 事件，如果 handleMarkdownContainerScroll
// 照常调用 saveMarkdownScrollRatio，会把旧 tab 的 scrollTop 除以新 tab 的 maxScroll，
// 得到 corrupted ratio 存进新 tab 的状态 → 后续 restore 把新 tab 滚到最底。
let isSwitchingTab = false;
let switchSequence = 0;

const saveMarkdownScrollRatio = (
  tabId: string | null = docStore.activeTabId,
) => {
  if (!tabId || isSourceMode.value) return;
  const el = containerRef.value;
  const captured = captureScrollRatio(el);
  const hasRange = el ? el.scrollHeight - el.clientHeight > 8 : false;

  if (hasRange && captured.ratio > 0.0001) {
    lastNonZeroRatioByTab.set(tabId, captured.ratio);
    docStore.saveScrollState(tabId, "markdown", captured);
    return;
  }

  // 如果容器当前处于收缩/归零过渡态，且之前记过非零比例，优先保留之前的位置
  const cachedNonZero = lastNonZeroRatioByTab.get(tabId);
  if (cachedNonZero && cachedNonZero > 0.0001) {
    docStore.saveScrollState(tabId, "markdown", { ratio: cachedNonZero });
    return;
  }

  docStore.saveScrollState(tabId, "markdown", captured);
};

const restoreMarkdownScrollRatio = async (
  tabId: string | null = docStore.activeTabId,
) => {
  if (!tabId || isSourceMode.value) return;
  const storeState = docStore.getScrollState(tabId, "markdown");
  const cachedRatio = lastNonZeroRatioByTab.get(tabId);
  const targetRatio =
    storeState && storeState.ratio > 0.0001
      ? storeState.ratio
      : (cachedRatio ?? 0);
  const isZeroTarget = targetRatio <= 0.0001;

  if (isZeroTarget && containerRef.value) {
    containerRef.value.scrollTop = 0;
  }

  await nextTick();
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  if (
    docStore.activeTabId !== tabId ||
    isSourceMode.value ||
    !containerRef.value
  ) {
    return;
  }

  const maxScroll = Math.max(
    0,
    containerRef.value.scrollHeight - containerRef.value.clientHeight,
  );
  containerRef.value.scrollTop = isZeroTarget ? 0 : targetRatio * maxScroll;

  requestAnimationFrame(() => {
    if (
      docStore.activeTabId !== tabId ||
      isSourceMode.value ||
      !containerRef.value
    ) {
      return;
    }
    const maxAfter = Math.max(
      0,
      containerRef.value.scrollHeight - containerRef.value.clientHeight,
    );
    containerRef.value.scrollTop = isZeroTarget ? 0 : targetRatio * maxAfter;
  });
};

const handleMarkdownContainerScroll = () => {
  if (!isSwitchingTab) {
    saveMarkdownScrollRatio(docStore.activeTabId);
  }
  (
    markdownRef.value as {
      $refs?: { tableToolbarRef?: { refresh?: () => void } };
    } | null
  )?.$refs?.tableToolbarRef?.refresh?.();
};

// 超链接支持点击打开外部浏览器
const applyModKeyPointerState = (isDown: boolean) => {
  document.documentElement.classList.toggle("finch-mod-key-down", isDown);
};
const handleGlobalKeyDownForPointer = (e: KeyboardEvent) => {
  if (e.metaKey || e.ctrlKey) {
    applyModKeyPointerState(true);
  }
};
const handleGlobalKeyUpForPointer = (e: KeyboardEvent) => {
  if (!e.metaKey && !e.ctrlKey) {
    applyModKeyPointerState(false);
  }
};
const handleGlobalBlurForPointer = () => {
  applyModKeyPointerState(false);
};

const handleMarkdownContainerClick = (e: MouseEvent) => {
  if (isReadOnly.value || isSourceMode.value) return;

  const target = e.target as HTMLElement | null;
  if (!target || target.closest(".ProseMirror")) return;

  const proseMirror = containerRef.value?.querySelector(
    ".ProseMirror",
  ) as HTMLElement | null;
  proseMirror?.focus({ preventScroll: true });
};

// 防止手动派发合成拖拽事件时产生重入循环
let isForwardingDragEvent = false;

const getClampedClientXForProseMirror = (
  e: DragEvent,
): { pmEl: HTMLElement; clientX: number } | null => {
  if (isForwardingDragEvent) return null;
  if (isReadOnly.value || isSourceMode.value) return null;
  const target = e.target as HTMLElement | null;
  if (!target) return null;

  // 已经在 ProseMirror 内部时无需干预
  if (target.closest(".ProseMirror")) return null;

  const cardEl = target.closest(".finch-markdown") as HTMLElement | null;
  const pmEl = cardEl?.querySelector(".ProseMirror") as HTMLElement | null;
  if (!pmEl) return null;

  const rect = pmEl.getBoundingClientRect();
  const clampedX = Math.max(rect.left + 2, Math.min(e.clientX, rect.right - 2));
  return { pmEl, clientX: clampedX };
};

const dispatchMappedDragEvent = (
  type: "dragover" | "drop",
  e: DragEvent,
  mapped: { pmEl: HTMLElement; clientX: number },
) => {
  isForwardingDragEvent = true;
  try {
    const forwardedEvent = new DragEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: mapped.clientX,
      clientY: e.clientY,
      dataTransfer: e.dataTransfer,
    });
    mapped.pmEl.dispatchEvent(forwardedEvent);
  } finally {
    isForwardingDragEvent = false;
  }
};

const isAcceptableDragPayload = (dt: DataTransfer | null): boolean => {
  if (!dt) return false;
  const types = Array.from(dt.types || []);
  return types.includes("Files") || Boolean(dt.files && dt.files.length > 0);
};

const handleMarkdownPaddingDragOver = (e: DragEvent) => {
  if (isForwardingDragEvent) return;
  if (isReadOnly.value || isSourceMode.value) return;

  // ProseMirror 内部拖拽（含 milkdown-block-handle 块手柄拖拽）完全放行给 ProseMirror 自己处理；
  // 避免 stopPropagation 阻断 ProseMirror 的 dragover handler，导致浏览器显示禁止符号
  const target = e.target as HTMLElement | null;
  if (
    target?.closest(".milkdown-block-handle") ||
    target?.closest(".ProseMirror")
  ) {
    return;
  }

  // 仅本地文件/Tauri 文件拖放接管光标与定位线；普通网页选区/混合内容放行
  if (!isAcceptableDragPayload(e.dataTransfer)) {
    return;
  }

  e.preventDefault();
  e.stopPropagation();
  if (e.dataTransfer) {
    e.dataTransfer.dropEffect = "copy";
  }

  const mapped = getClampedClientXForProseMirror(e);
  if (!mapped) return;

  // 把水平坐标吸附到正文区内并转发给 ProseMirror，触发灰色定位线更新
  dispatchMappedDragEvent("dragover", e, mapped);
};

const insertPreparedLocalImagesInVisualEditor = async (
  filePaths: string[],
): Promise<boolean> => {
  const activeTab = docStore.activeTab;
  if (!activeTab || filePaths.length === 0) return false;

  let insertedCount = 0;
  let skippedCount = 0;
  let currentMd = docStore.activeContent;

  for (const filePath of filePaths) {
    const validation = await validateLocalImageFile(filePath);
    if (!validation.ok || !validation.meta) {
      skippedCount++;
      continue;
    }

    const prepared = await prepareImageInsertion({
      meta: validation.meta,
      filePath: activeTab.filePath,
      fileName: activeTab.fileName,
      markdownContent: currentMd,
      draftCacheId: activeTab.cacheId || activeTab.id,
    });

    if (!prepared) {
      skippedCount++;
      continue;
    }

    if (prepared.isDraftCache && prepared.draftCacheId && !activeTab.cacheId) {
      activeTab.cacheId = prepared.draftCacheId;
    }

    const insertedByEditor = markdownRef.value?.insertLocalImage?.({
      src: prepared.markdownPath,
      alt: prepared.markdownAlt,
      title: "",
    });

    if (insertedByEditor) {
      window.dispatchEvent(
        new CustomEvent("finchmark:images-inserted", {
          detail: {
            items: [prepared],
            filePath: activeTab.filePath,
          },
        }),
      );
      currentMd = docStore.activeContent;
      insertedCount++;
    } else {
      const nextMd = currentMd
        ? `${currentMd}\n\n${prepared.markdownSnippet}`
        : prepared.markdownSnippet;
      docStore.updateActiveContent(nextMd, "markdown");
      currentMd = nextMd;
      insertedCount++;
    }
  }

  if (skippedCount > 0) {
    emitToast(
      t("editor.imagePartialSkipped", {
        inserted: insertedCount,
        skipped: skippedCount,
      }),
    );
  }

  return insertedCount > 0 || skippedCount > 0;
};

const tryInsertDroppedImageFiles = async (e: DragEvent): Promise<boolean> => {
  if (isReadOnly.value || isSourceMode.value) return false;
  const dt = e.dataTransfer;
  if (!dt) return false;

  const candidatePaths: string[] = [];
  if (dt.files && dt.files.length > 0) {
    for (const f of Array.from(dt.files)) {
      const fileWithPath = f as File & { path?: string };
      if (typeof fileWithPath.path === "string" && fileWithPath.path.trim()) {
        candidatePaths.push(fileWithPath.path.trim());
      }
    }
  }

  if (candidatePaths.length > 0) {
    return insertPreparedLocalImagesInVisualEditor(candidatePaths);
  }

  return false;
};

const handleMarkdownPaddingDrop = async (e: DragEvent) => {
  // ProseMirror 内部拖拽的 drop（含 milkdown-block-handle 块手柄拖拽）完全放行给 ProseMirror 处理
  const target = e.target as HTMLElement | null;
  if (
    target?.closest(".milkdown-block-handle") ||
    target?.closest(".ProseMirror")
  ) {
    return;
  }

  if (await tryInsertDroppedImageFiles(e)) {
    e.preventDefault();
    e.stopPropagation();
    return;
  }

  const mapped = getClampedClientXForProseMirror(e);
  if (!mapped) return;

  e.preventDefault();
  e.stopPropagation();

  dispatchMappedDragEvent("drop", e, mapped);
};

const handleMarkdownPaddingDragLeave = (e: DragEvent) => {
  if (isForwardingDragEvent) return;
  const related = e.relatedTarget as HTMLElement | null;
  if (related && containerRef.value?.contains(related)) return;
  const pmEl = containerRef.value?.querySelector(
    ".ProseMirror",
  ) as HTMLElement | null;
  if (!pmEl) return;

  isForwardingDragEvent = true;
  try {
    pmEl.dispatchEvent(
      new DragEvent("dragleave", {
        bubbles: true,
        cancelable: true,
        clientX: e.clientX,
        clientY: e.clientY,
        dataTransfer: e.dataTransfer,
      }),
    );
  } finally {
    isForwardingDragEvent = false;
  }
};

const { t } = useI18n();

const markdownRef = ref<
  | (InstanceType<typeof Markdown> & {
      insertEmoji?: (emoji: string) => boolean;
      getEmojiInsertContext?: () => EmojiInsertContext | null;
      insertLocalImage?: (payload: {
        src: string;
        alt?: string;
        title?: string;
      }) => boolean;
    })
  | null
>(null);

const cursorEmojiPicker = ref<{
  open: boolean;
  anchorRect: PickerAnchorRect | null;
  insertContext: EmojiInsertContext | null;
}>({
  open: false,
  anchorRect: null,
  insertContext: null,
});

const closeCursorEmojiPicker = () => {
  cursorEmojiPicker.value.open = false;
  cursorEmojiPicker.value.anchorRect = null;
  cursorEmojiPicker.value.insertContext = null;
};

const handleOpenCursorEmojiPicker = (event: Event) => {
  if (isSourceMode.value || isReadOnly.value || !docStore.activeTab) {
    return;
  }

  const detail = (
    event as CustomEvent<{
      anchorRect?: PickerAnchorRect | null;
    }>
  ).detail;

  // 主动从 EditorMarkdown 获取最新光标上下文
  const insertContext = markdownRef.value?.getEmojiInsertContext?.() ?? null;

  // 如果事件里没带位置（比如快捷键），用浏览器选区兜底计算一个
  let anchorRect = detail?.anchorRect;
  if (!anchorRect) {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      if (rect) {
        anchorRect = {
          left: rect.left,
          top: rect.top,
          right: rect.right || rect.left,
          bottom: rect.bottom || rect.top,
        };
      }
    }
  }

  cursorEmojiPicker.value = {
    open: true,
    anchorRect: anchorRect ?? null,
    insertContext,
  };
};

const handleCursorEmojiSelect = (emoji: string) => {
  if (!isSourceMode.value && !isReadOnly.value) {
    markdownRef.value?.insertEmoji?.(emoji);
  }
  closeCursorEmojiPicker();
};
const sourceRef = ref<InstanceType<typeof Source> | null>(null);
const findReplaceRef = ref<InstanceType<typeof FindReplace> | null>(null);

const specialImageMenuVisible = ref(false);
const specialImageMenuX = ref(0);
const specialImageMenuY = ref(0);
const specialImageMenuBusy = ref(false);
let lastSpecialImageContextEvent: MouseEvent | null = null;
const specialImageMenuState = ref({
  targetExtLabel: "",
  canConvertToJpg: true,
  canConvertToPng: true,
  canCompressSingle: true,
  canConvertAllFailed: true,
  canCompressAll: true,
});

const contextMenuVisible = ref(false);
const contextMenuX = ref(0);
const contextMenuY = ref(0);
let lastContextMenuEvent: MouseEvent | null = null;
const contextMenuState = ref({
  canUndo: false,
  canRedo: false,
  canCut: false,
  canCopy: false,
  canPaste: false,
  canDelete: false,
  canSelectAll: false,
  tableMultiCellSelected: false,
});

const handleSpecialImageMenuAction = async (action: SpecialImageMenuAction) => {
  if (specialImageMenuBusy.value) return;
  specialImageMenuBusy.value = true;
  try {
    await markdownRef.value?.runSpecialImageAction?.(
      action,
      lastSpecialImageContextEvent,
    );
  } finally {
    specialImageMenuBusy.value = false;
  }
};

const handleEditorContextMenu = (event: MouseEvent) => {
  if (!docStore.activeTab) {
    contextMenuVisible.value = false;
    specialImageMenuVisible.value = false;
    return;
  }

  // 可视化视图下命中第二/第三梯队特殊图片：仅显示 SpecialImagesContextMenu，不显示 EditorContextMenu
  if (!isSourceMode.value) {
    const specialCtx = markdownRef.value?.getSpecialImageContext?.(event);
    if (specialCtx?.isSpecial) {
      contextMenuVisible.value = false;
      lastSpecialImageContextEvent = event;
      specialImageMenuState.value = {
        targetExtLabel: specialCtx.targetExtLabel || "",
        canConvertToJpg: Boolean(specialCtx.canConvertToJpg),
        canConvertToPng: Boolean(specialCtx.canConvertToPng),
        canCompressSingle: Boolean(specialCtx.canCompressSingle),
        canConvertAllFailed: Boolean(specialCtx.canConvertAllFailed),
        canCompressAll: Boolean(specialCtx.canCompressAll),
      };
      specialImageMenuX.value = event.clientX;
      specialImageMenuY.value = event.clientY;
      specialImageMenuVisible.value = true;
      return;
    }
  }

  specialImageMenuVisible.value = false;

  let tableMultiCellSelected = false;
  if (!isSourceMode.value) {
    (
      markdownRef.value as {
        $refs?: { tableToolbarRef?: { refresh?: () => void } };
      } | null
    )?.$refs?.tableToolbarRef?.refresh?.();

    const rootEl = containerRef.value ?? document;
    const selectedCellsCount = rootEl.querySelectorAll(
      "td.selectedCell, th.selectedCell",
    ).length;
    tableMultiCellSelected = selectedCellsCount > 1;
  }

  const nextState = (
    isSourceMode.value
      ? sourceRef.value?.getContextMenuState()
      : markdownRef.value?.getContextMenuState(event)
  ) as
    | {
        canUndo?: boolean;
        canRedo?: boolean;
        canCut?: boolean;
        canCopy?: boolean;
        canPaste?: boolean;
        canDelete?: boolean;
        canSelectAll?: boolean;
        tableMultiCellSelected?: boolean;
      }
    | undefined;

  contextMenuState.value = {
    canUndo: Boolean(nextState?.canUndo),
    canRedo: Boolean(nextState?.canRedo),
    canCut: Boolean(nextState?.canCut),
    canCopy: Boolean(nextState?.canCopy),
    canPaste: Boolean(nextState?.canPaste),
    canDelete: Boolean(nextState?.canDelete),
    canSelectAll: Boolean(nextState?.canSelectAll),
    tableMultiCellSelected: Boolean(
      nextState?.tableMultiCellSelected ?? tableMultiCellSelected,
    ),
  };
  lastContextMenuEvent = event;
  contextMenuX.value = event.clientX;
  contextMenuY.value = event.clientY;
  contextMenuVisible.value = true;
};

const handleContextMenuAction = async (action: EditorContextMenuAction) => {
  if (!docStore.activeTab) return;

  if (action === "undo") {
    handleEditorUndoEvent();
    return;
  }
  if (action === "redo") {
    handleEditorRedoEvent();
    return;
  }

  if (isSourceMode.value) {
    const view = sourceRef.value;
    if (!view) return;
    if (action === "cut") await view.cut();
    else if (action === "copy") await view.copy();
    else if (action === "paste") await view.paste();
    else if (action === "pasteAsPlainText") await view.pasteAsPlainText();
    else if (action === "selectAll") view.selectAll();
    if (!isReadOnly.value || action === "copy" || action === "selectAll") {
      view.focusEditor();
    }
    return;
  }

  const view = markdownRef.value;
  if (!view) return;
  if (action === "cut") await view.cut();
  else if (action === "copy") await view.copy();
  else if (action === "paste") await view.paste();
  else if (action === "pasteAsPlainText") await view.pasteAsPlainText();
  else if (action === "delete")
    await view.deleteSelection?.(lastContextMenuEvent);
  else if (action === "selectAll") view.selectAll();
  if (!isReadOnly.value || action === "copy" || action === "selectAll") {
    view.focusEditor();
  }
};

const linkConvertBtn = ref<{
  visible: boolean;
  x: number;
  y: number;
  url: string;
  alt: string;
  anchorEl: HTMLElement | null;
}>({
  visible: false,
  x: 0,
  y: 0,
  url: "",
  alt: "",
  anchorEl: null,
});

let hideLinkConvertTimer: number | null = null;

const cancelHideLinkConvertBtn = () => {
  if (hideLinkConvertTimer !== null) {
    window.clearTimeout(hideLinkConvertTimer);
    hideLinkConvertTimer = null;
  }
};

const hideLinkConvertBtnNow = () => {
  cancelHideLinkConvertBtn();
  linkConvertBtn.value.visible = false;
  linkConvertBtn.value.anchorEl = null;
};

const scheduleHideLinkConvertBtn = () => {
  cancelHideLinkConvertBtn();
  hideLinkConvertTimer = window.setTimeout(() => {
    hideLinkConvertTimer = null;
    linkConvertBtn.value.visible = false;
    linkConvertBtn.value.anchorEl = null;
  }, 140);
};

const resolveImageLinkTarget = (
  target: EventTarget | null,
): { anchorEl: HTMLElement; url: string; alt: string } | null => {
  if (!(target instanceof HTMLElement) || !containerRef.value) return null;
  const linkEl = target.closest("a") as HTMLAnchorElement | null;
  if (!linkEl || !containerRef.value.contains(linkEl)) return null;
  if (linkEl.closest(".image-wrapper")) return null;

  const href = (linkEl.getAttribute("href") || "").trim();
  const text = (linkEl.textContent || "").trim();
  const candidateUrl = isSupportedNetworkImageUrl(href)
    ? href
    : isSupportedNetworkImageUrl(text)
      ? text
      : "";

  if (!candidateUrl) return null;
  const altText =
    text && text !== candidateUrl && !isSupportedNetworkImageUrl(text)
      ? text
      : "图片";

  return {
    anchorEl: linkEl,
    url: candidateUrl,
    alt: altText,
  };
};

const resolveLastCharRect = (el: HTMLElement): DOMRect | null => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.nodeValue && node.nodeValue.trim().length > 0
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_SKIP;
    },
  });

  let lastTextNode: Text | null = null;
  let cur = walker.nextNode();
  while (cur) {
    lastTextNode = cur as Text;
    cur = walker.nextNode();
  }

  if (lastTextNode && lastTextNode.length > 0) {
    try {
      const range = document.createRange();
      const startOffset = Math.max(0, lastTextNode.length - 1);
      range.setStart(lastTextNode, startOffset);
      range.setEnd(lastTextNode, lastTextNode.length);
      const rects = Array.from(range.getClientRects()).filter(
        (r) => r.width > 0 || r.height > 0,
      );
      if (rects.length > 0) {
        return rects[rects.length - 1];
      }
    } catch {
      // 回退到元素整体包围盒
    }
  }

  const fallbackRects = Array.from(el.getClientRects()).filter(
    (r) => r.width > 0 || r.height > 0,
  );
  if (fallbackRects.length > 0) {
    return fallbackRects[fallbackRects.length - 1];
  }

  return el.getBoundingClientRect();
};

const handleEditorLinkMouseOver = (event: MouseEvent) => {
  if (isSourceMode.value || isReadOnly.value) return;
  const found = resolveImageLinkTarget(event.target);
  if (!found) return;

  cancelHideLinkConvertBtn();
  const tailRect = resolveLastCharRect(found.anchorEl);
  if (!tailRect) return;

  const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;
  const btnWidth = 124;
  const btnHeight = 26;
  const gap = 6;

  // 优先紧跟在最后一个字符右侧；若右侧空间不够，则自动翻到最后一个字符下方
  const rightCandidateX = tailRect.right + gap;
  const fitsOnRight = rightCandidateX + btnWidth <= vw - 8;

  let x: number;
  let y: number;

  if (fitsOnRight) {
    x = rightCandidateX;
    y = tailRect.top + (tailRect.height - btnHeight) / 2;
  } else {
    x = Math.max(8, Math.min(tailRect.right - btnWidth, vw - btnWidth - 8));
    y = tailRect.bottom + gap;
  }

  x = Math.max(8, Math.min(x, vw - btnWidth - 8));
  y = Math.max(8, Math.min(y, vh - btnHeight - 8));

  linkConvertBtn.value = {
    visible: true,
    x,
    y,
    url: found.url,
    alt: found.alt,
    anchorEl: found.anchorEl,
  };
};

const handleEditorLinkMouseOut = (event: MouseEvent) => {
  if (!linkConvertBtn.value.visible) return;
  const related = event.relatedTarget as HTMLElement | null;
  const currentAnchor = linkConvertBtn.value.anchorEl;
  if (related && currentAnchor && currentAnchor.contains(related)) {
    return;
  }
  scheduleHideLinkConvertBtn();
};

const handleConvertLinkToImageClick = () => {
  const current = { ...linkConvertBtn.value };
  hideLinkConvertBtnNow();
  if (!current.url) return;
  markdownRef.value?.convertLinkToImage?.({
    anchorEl: current.anchorEl,
    url: current.url,
    alt: current.alt,
  });
};

const findReplaceVisible = ref(false);
const findReplaceExpandReplace = ref(false);
const findReplaceInitialQuery = ref("");
const findReplaceQueryTrigger = ref(0);
const currentMatchIndex = ref(-1);
const totalMatches = ref(0);
const latestQuery = ref<FindReplaceQuery>({
  query: "",
  replace: "",
  caseSensitive: false,
  wholeWord: false,
  useRegex: false,
});
// 最近一次实际下发的搜索词，用于判断用户是否改了 query（改了才清 per-tab 定位记忆）
let lastSearchedQuery: string | null = null;

const updateMatchStats = (stats: { currentIndex: number; total: number }) => {
  currentMatchIndex.value = stats.currentIndex;
  totalMatches.value = stats.total;
};

const syncActiveEditorSearch = (options?: { jumpToFirst?: boolean }) => {
  const queryText = latestQuery.value.query;

  // query 变了才清空 per-tab 定位记忆（新搜索从第 1 个开始）；
  // 关闭搜索框重开 / 切标签不改词 → 不清记忆 → 恢复上次定位
  if (queryText !== lastSearchedQuery) {
    lastSearchedQuery = queryText;
    markdownRef.value?.clearLastSearchIndex?.();
  }

  if (isSourceMode.value) {
    sourceRef.value?.setSearch(latestQuery.value, updateMatchStats);
  } else {
    markdownRef.value?.setSearch(latestQuery.value, updateMatchStats, options);
  }
};

const handleQueryChange = (payload: FindReplaceQuery) => {
  latestQuery.value = payload;
  syncActiveEditorSearch();
};

const handleFindNext = () => {
  if (isSourceMode.value) {
    sourceRef.value?.findNext(updateMatchStats);
  } else {
    markdownRef.value?.findNext(updateMatchStats);
  }
};

const handleFindPrevious = () => {
  if (isSourceMode.value) {
    sourceRef.value?.findPrevious(updateMatchStats);
  } else {
    markdownRef.value?.findPrevious(updateMatchStats);
  }
};

const handleReplaceCurrent = (replaceValue: string) => {
  latestQuery.value = { ...latestQuery.value, replace: replaceValue };
  if (isSourceMode.value) {
    sourceRef.value?.replaceCurrent(
      replaceValue,
      latestQuery.value,
      updateMatchStats,
    );
  } else {
    markdownRef.value?.replaceCurrent(
      replaceValue,
      latestQuery.value,
      updateMatchStats,
    );
  }
};

const handleReplaceAll = (replaceValue: string) => {
  latestQuery.value = { ...latestQuery.value, replace: replaceValue };
  if (isSourceMode.value) {
    sourceRef.value?.replaceAll(
      replaceValue,
      latestQuery.value,
      updateMatchStats,
    );
  } else {
    markdownRef.value?.replaceAll(
      replaceValue,
      latestQuery.value,
      updateMatchStats,
    );
  }
};

const handleFindReplaceClose = () => {
  findReplaceVisible.value = false;
  // 无论当前是可视化还是源码模式，都清两边的搜索状态
  // （PM plugin state 是全局的；CM 的 search 状态也跨标签保留，必须两侧都清）
  markdownRef.value?.clearSearch(updateMatchStats);
  sourceRef.value?.clearSearch?.(updateMatchStats);
  updateMatchStats({ currentIndex: -1, total: 0 });
  if (isSourceMode.value) {
    sourceRef.value?.focusEditor();
  } else {
    markdownRef.value?.focusEditor();
  }
};

// 全局 Esc 关闭搜索框：焦点不在 FindReplace 面板内时也能用 Esc 退出
const handleGlobalEscForFindReplace = (event: KeyboardEvent) => {
  if (event.key !== "Escape") return;
  if (!findReplaceVisible.value) return;
  // 焦点在 FindReplace 面板内 → 由 FindReplace 自己处理（避免重复关闭）
  const target = event.target as HTMLElement | null;
  if (target?.closest(".find-replace-panel")) return;
  // 有更高优先级弹窗打开 → 让弹窗自己处理 Esc
  if (
    document.querySelector(
      '[role="dialog"][aria-modal="true"], dialog[open], .modal.is-open, .modal.show',
    )
  ) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  handleFindReplaceClose();
};

const handleEditorUndoEvent = () => {
  if (isReadOnly.value) return;
  if (isSourceMode.value) {
    sourceRef.value?.undo();
    sourceRef.value?.focusEditor();
  } else {
    markdownRef.value?.undo();
    markdownRef.value?.focusEditor();
  }
};

const handleEditorRedoEvent = () => {
  if (isReadOnly.value) return;
  if (isSourceMode.value) {
    sourceRef.value?.redo();
    sourceRef.value?.focusEditor();
  } else {
    markdownRef.value?.redo();
    markdownRef.value?.focusEditor();
  }
};

const handleOpenFindReplaceEvent = async (event: Event) => {
  const detail = (event as CustomEvent<{ mode?: "find" | "replace" }>).detail;
  const isReplace = detail?.mode === "replace";
  findReplaceExpandReplace.value = isReplace;

  const rawSelection = isSourceMode.value
    ? (sourceRef.value?.getSelectedText() ?? "")
    : (markdownRef.value?.getSelectedText() ?? "");
  const cleanedSelection = sanitizeSelectionForFind(rawSelection);

  if (cleanedSelection) {
    findReplaceInitialQuery.value = cleanedSelection;
    findReplaceQueryTrigger.value += 1;
    latestQuery.value = {
      ...latestQuery.value,
      query: cleanedSelection,
    };
  } else {
    findReplaceInitialQuery.value = "";
  }

  findReplaceVisible.value = true;

  await nextTick();
  if (isReplace) {
    await findReplaceRef.value?.focusReplaceInput(true);
  } else {
    await findReplaceRef.value?.focusFindInput(true);
  }

  syncActiveEditorSearch({ jumpToFirst: false });
};

onMounted(() => {
  syncMilkdownColorTheme();
  htmlClassObserver = new MutationObserver(syncMilkdownColorTheme);
  htmlClassObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  containerRef.value?.addEventListener("mouseover", handleEditorLinkMouseOver);
  containerRef.value?.addEventListener("mouseout", handleEditorLinkMouseOut);
  window.addEventListener("scroll", hideLinkConvertBtnNow, true);
  window.addEventListener("blur", hideLinkConvertBtnNow);
  window.addEventListener("finchmark:find-replace", handleOpenFindReplaceEvent);
  window.addEventListener("finchmark:editor-undo", handleEditorUndoEvent);
  window.addEventListener("finchmark:editor-redo", handleEditorRedoEvent);
  window.addEventListener(
    "finchmark:open-emoji-picker",
    handleOpenCursorEmojiPicker,
  );

  window.addEventListener("keydown", handleGlobalKeyDownForPointer, true);
  window.addEventListener("keyup", handleGlobalKeyUpForPointer, true);
  window.addEventListener("blur", handleGlobalBlurForPointer);
  window.addEventListener("keydown", handleGlobalEscForFindReplace, true);
});

onBeforeUnmount(() => {
  cancelHideLinkConvertBtn();
  closeCursorEmojiPicker();
  containerRef.value?.removeEventListener(
    "mouseover",
    handleEditorLinkMouseOver,
  );
  containerRef.value?.removeEventListener("mouseout", handleEditorLinkMouseOut);
  window.removeEventListener("scroll", hideLinkConvertBtnNow, true);
  window.removeEventListener("blur", hideLinkConvertBtnNow);
  window.removeEventListener(
    "finchmark:find-replace",
    handleOpenFindReplaceEvent,
  );
  window.removeEventListener("finchmark:editor-undo", handleEditorUndoEvent);
  window.removeEventListener("finchmark:editor-redo", handleEditorRedoEvent);
  window.removeEventListener(
    "finchmark:open-emoji-picker",
    handleOpenCursorEmojiPicker,
  );
  htmlClassObserver?.disconnect();
  htmlClassObserver = null;
  document.getElementById(THEME_LINK_ID)?.remove();

  window.removeEventListener("keydown", handleGlobalKeyDownForPointer, true);
  window.removeEventListener("keyup", handleGlobalKeyUpForPointer, true);
  window.removeEventListener("blur", handleGlobalBlurForPointer);
  window.removeEventListener("keydown", handleGlobalEscForFindReplace, true);
});

watch(
  () => docStore.activeTabId,
  async (newTabId, oldTabId) => {
    contextMenuVisible.value = false;
    specialImageMenuVisible.value = false;
    // 上一次切换的异步恢复还没完成时，DOM 内容可能已不是 oldTabId，
    // 跳过保存避免把残留 scrollTop 误记到 oldTabId 上（连续快速关闭时触发）。
    if (!isSwitchingTab && oldTabId && !isSourceMode.value) {
      saveMarkdownScrollRatio(oldTabId);
    }
    const mySeq = ++switchSequence;
    isSwitchingTab = true;
    if (newTabId && !isSourceMode.value) {
      await restoreMarkdownScrollRatio(newTabId);
    }
    // 只有最新一次切换才清标记（连续快速切换时避免过早解除保护）
    if (mySeq === switchSequence) {
      isSwitchingTab = false;
    }
  },
  { flush: "sync" },
);

// 开启专注模式时提示
watch(
  () => settingsStore.isFocusMode,
  (enabled, prev) => {
    if (enabled && !prev) {
      emitToast(t("editor.focusModeToast"));
    }
  },
);

// 开启打字机模式时提示
watch(
  () => settingsStore.isTypewriterMode,
  (enabled, prev) => {
    if (enabled && !prev) {
      emitToast(t("editor.typewriterModeToast"));
    }
  },
);

// 开启源代码模式时提示，刷新匹配计数
watch(isSourceMode, (enabled, prev) => {
  if (enabled) {
    closeCursorEmojiPicker();
  }
  if (enabled && !prev) {
    saveMarkdownScrollRatio(docStore.activeTabId);
    emitToast(t("editor.sourceCodeModeToast"));
    if (findReplaceVisible.value) {
      nextTick(() => {
        sourceRef.value?.setSearch(latestQuery.value, updateMatchStats);
      });
    }
  } else if (!enabled && prev) {
    void restoreMarkdownScrollRatio(docStore.activeTabId);
    if (findReplaceVisible.value) {
      nextTick(() => {
        markdownRef.value?.setSearch(latestQuery.value, updateMatchStats);
      });
    }
  }
});

// 开启只读模式时提示
watch(isReadOnly, (enabled, prev) => {
  if (enabled && !prev) {
    emitToast(t("editor.readOnlyModeToast"));
  }
});
</script>

<style>
/* 编辑器基础样式 */
.milkdown-container .milkdown {
  background: transparent !important;
  color: inherit !important;
  font-family: inherit !important;
  padding: 0 !important;
  margin: 0 !important;
  max-width: 100% !important;
  width: 100% !important;
  box-sizing: border-box !important;
  box-shadow: none !important;
}

.milkdown-container .milkdown .ProseMirror {
  outline: none !important;
  padding: 0 !important;
  margin: 0 !important;
  max-width: 100% !important;
  width: 100% !important;
  box-sizing: border-box !important;
  min-height: 60vh;
  font-family: var(--finch-font-editor);
  color: var(--finch-text-main);
}

/* 按住 Cmd/Ctrl 时：链接指针变手型 */
html.finch-mod-key-down .ProseMirror a[href] {
  cursor: pointer !important;
}

html.finch-mod-key-down .ProseMirror a[href] * {
  cursor: pointer !important;
}
</style>

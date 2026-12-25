<!-- src/components/EditorMarkdown.vue — 可视化编辑视图，基于现成 @milkdown/crepe 能力 -->

<template>
  <div class="relative w-full h-full min-h-0 flex flex-col">
    <div ref="editorRef" class="editor-container w-full h-full min-h-0" />
    <TableToolbar
      ref="tableToolbarRef"
      :get-view="getCurrentPmView"
      :root-el="editorRef"
      :disabled="isReadOnly || isSourceMode"
      :is-dark="props.isDark"
    />
  </div>
</template>

<script setup lang="ts">
// ============================================================================
// 分区 1：导入依赖
// ============================================================================
import {
  ref,
  computed,
  h,
  render,
  onMounted,
  onUnmounted,
  watch,
  nextTick,
} from "vue";
import { useI18n } from "vue-i18n";
import {
  buildNetworkImageAlt,
  isSupportedNetworkImageUrl,
  resolvePasteContent,
  splitPlainTextLines,
  writePlainText,
} from "../services/clipboardService.ts";
import {
  serializeSelectionToPlainText,
  serializeSelectionToHtml,
  extractTableMatrixFromView,
  extractTableMatrixFromNode,
  serializeTableMatrixToPlainText,
  serializeTableMatrixToHtml,
  type TableMatrixData,
} from "../composables/clipboardSerializer";
import {
  isCursorInTable,
  pasteTableMatrixIntoTable,
  insertTableMatrixAtCursor,
} from "../composables/tableActions";
import { createAlerts } from "../markdown/extensions/quoteAlerts";
import { createMermaidPlugin } from "../markdown/extensions/mermaid";
import { createMathPlugin } from "../markdown/extensions/math";
import { createFootnotesPlugin } from "../markdown/extensions/footnotes";
import { createCodeBlockPlugin } from "../markdown/extensions/codeBlock";
import { createHtmlPlugin } from "../markdown/extensions/html";
import { createTaskListPlugin } from "../markdown/extensions/taskList";
import { createStackListPlugin } from "../markdown/extensions/stackList.ts";
import { createRtlDirectionPlugin } from "../markdown/extensions/rtlDirection.ts";
import { createBlockDragHandlePlugin } from "../composables/blockDragHandle";
import { applyExtensionAntiEscape } from "../markdown/extensions/antiEscape";
import { Crepe, CrepeFeature } from "@milkdown/crepe";
import "@milkdown/crepe/theme/common/style.css";
import { editorViewCtx, parserCtx, serializerCtx } from "@milkdown/kit/core";
import {
  DOMParser as PmDOMParser,
  Fragment,
  Slice,
} from "@milkdown/kit/prose/model";
import { Plugin, TextSelection } from "@milkdown/kit/prose/state";
import { Decoration, DecorationSet } from "@milkdown/kit/prose/view";
import { $prose, replaceAll } from "@milkdown/kit/utils";

import { convertFileSrc } from "@tauri-apps/api/core";
import { getDirectoryPath } from "../services/fileService.ts";
import { mdzService } from "../services/mdzService.ts";
import { useDocumentStore } from "../stores/document.ts";
import { useSettingsStore } from "../stores/settings.ts";
import {
  registerEditorRefocusCallback,
  setActiveEditorKind,
} from "../composables/editorFocusGuard.ts";
import { emitToast } from "../composables/toast.ts";
import {
  isBlankMarkdown,
  normalizeMarkdown,
  createCursorStateFromPm,
  resolveCursorStateToPm,
  captureScrollRatio,
  applyScrollRatio,
  type CursorState,
} from "../markdown";

// 工具栏实现
import type { EditorView } from "@milkdown/kit/prose/view";
import { registerToolbarEditorBridge } from "../composables/toolbarActions.ts";
import { attachSelectionToolBar } from "../composables/selectionToolbar.ts";
import {
  extractCleanImageExtLabel,
  extractImageBaseKey,
  isSpecialImageTarget,
  MAX_SPECIAL_IMAGE_WIDTH,
  normalizeImageLookupKey,
  planTargetImageFolder,
  requestImageTranscodeFallback,
  resolveImageFormatSpec,
  resolveImageHoverLinesFromSource,
  resolvePreviewMaxEdgeForDisplay,
  type PreparedImageInsertion,
} from "../services/imageService.ts";
import type { SpecialImageMenuAction } from "./widgets/SpecialImagesContextMenu.vue";
import TextBoldIcon from "../assets/ui-icons/toolbar/textBold.svg";
import TextItalicIcon from "../assets/ui-icons/toolbar/textItalic.svg";
import TextStrikethroughIcon from "../assets/ui-icons/toolbar/textStrikethrough.svg";
import LinkIcon from "../assets/ui-icons/toolbar/link.svg";
import InlineCodeIcon from "../assets/ui-icons/toolbar/inlineCode.svg";
import ClearFormattingIcon from "../assets/ui-icons/toolbar/clearFormatting.svg";
import CommentIcon from "../assets/ui-icons/editor/comment.svg";
import { registerMarkdownOutlineJump } from "../composables/outline.ts";
import { registerHtmlExportViewGetter } from "../export";
import {
  createMarkdownSearchPlugin,
  createMarkdownSearchController,
  type SearchMatchStats,
} from "../composables/findRepalce.ts";
import type { FindReplaceQuery } from "./widgets/FindReplace.vue";
import TableToolbar from "./widgets/TableToolbar.vue";
import { handleTableEditorKeydown } from "../composables/shortcut.ts";
import { buildEmojiInsertion, type EmojiInsertContext } from "../emoji";

// ============================================================================
// 分区 2：组件基础配置与实例
// ============================================================================
const props = withDefaults(
  defineProps<{
    isDark?: boolean;
  }>(),
  {
    isDark: false,
  },
);

const emit = defineEmits<{
  ready: [];
}>();

let hasReportedReady = false;

const reportReady = () => {
  if (hasReportedReady) return;
  hasReportedReady = true;
  emit("ready");
};

const docStore = useDocumentStore();
const settingsStore = useSettingsStore();
const { t, locale } = useI18n();

// 接入 GitHub Alerts
const alerts = createAlerts({
  t: (key) => t(key),
});

const syncAlertsTheme = () => {
  alerts.syncTheme(Boolean(props.isDark));
};

const editorRef = ref<HTMLElement | null>(null);

let crepeInstance: Crepe | null = null;
let scrollContainer: HTMLElement | null = null;
let detachSelectionToolbar: (() => void) | null = null;
let detachImageHoverListeners: (() => void) | null = null;
let imageDomObserver: MutationObserver | null = null;

// ============================================================================
// 分区 3：核心状态与通用工具
// ============================================================================
// 防回环：记录与 Store 对齐的规范化文本，避免自身输入触发 replaceAll 重置选区
let syncedNormalizedMarkdown = "";
let currentTabId: string | null = docStore.activeTabId;
// 每个 tab 的搜索定位记忆（tabId → currentIndex）；切 tab 时恢复高亮定位
const lastSearchIndexByTab = new Map<string, number>();
let isSyncingFromStore = false;
let isRestoringPosition = false;
let isComposingIme = false;
let protectH1Until = 0;
let userScrolledRecently = false;
let scrollYieldTimer: number | null = null;

const isReadOnly = computed(() => Boolean(docStore.activeTab?.isReadOnly));
const isSourceMode = computed(() => Boolean(docStore.activeTab?.isSourceMode));

const sanitizeForStore = (raw: string) =>
  normalizeMarkdown(raw, { lineEnding: "\n", trailingNewline: false });

const refreshPlaceholderDecoration = () => {
  if (!crepeInstance) return;
  try {
    crepeInstance.editor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      if (!view.isDestroyed) {
        view.dispatch(view.state.tr.setMeta("finch-placeholder-refresh", true));
      }
    });
  } catch {
    // 编辑器尚未就绪时安全跳过
  }
};

// ============================================================================
// 分区 4：ProseMirror 视图辅助
// ============================================================================
const getCurrentPmView = (): EditorView | null => {
  if (!crepeInstance) return null;
  let view: EditorView | null = null;
  try {
    crepeInstance.editor.action((ctx) => {
      const v = ctx.get(editorViewCtx);
      if (!v.isDestroyed) {
        view = v;
      }
    });
  } catch {
    return null;
  }
  return view;
};

const resolveContextMenuDeleteRange = (
  view: EditorView,
  contextEvent?: MouseEvent | null,
): { from: number; to: number } | null => {
  const { state } = view;
  const { selection, doc } = state;

  if (!selection.empty && selection.from < selection.to) {
    return { from: selection.from, to: selection.to };
  }

  const rawTarget = contextEvent?.target as HTMLElement | null;
  if (!rawTarget) return null;

  // 1. 命中文法围栏公式或 Mermaid 节点（带有明确 from/to 或对应 code_block）
  const mermaidHost = rawTarget.closest(
    "[data-finch-mermaid='true']",
  ) as HTMLElement | null;
  if (mermaidHost) {
    const mFrom = Number(mermaidHost.getAttribute("data-finch-mermaid-from"));
    const mTo = Number(mermaidHost.getAttribute("data-finch-mermaid-to"));
    if (!Number.isNaN(mFrom) && !Number.isNaN(mTo)) {
      const $pos = doc.resolve(Math.max(0, Math.min(mFrom, doc.content.size)));
      for (let d = $pos.depth; d > 0; d--) {
        const node = $pos.node(d);
        if (node.type.name === "code_block") {
          const blockStart = $pos.before(d);
          return { from: blockStart, to: blockStart + node.nodeSize };
        }
      }
      return {
        from: Math.max(0, mFrom),
        to: Math.min(doc.content.size, mTo),
      };
    }
  }

  // 2. 命中文法围栏公式块（```math / ```latex）或块级公式
  const mathBlockEl = rawTarget.closest(
    ".fm-math-block-node, [data-finch-math='true']",
  ) as HTMLElement | null;
  if (mathBlockEl) {
    const syntax = mathBlockEl.getAttribute("data-finch-math-syntax") ?? "";
    const rawFrom = Number(mathBlockEl.getAttribute("data-finch-math-from"));
    const rawTo = Number(mathBlockEl.getAttribute("data-finch-math-to"));
    if (syntax === "fence-math" || syntax === "fence-latex") {
      if (!Number.isNaN(rawFrom)) {
        const $pos = doc.resolve(
          Math.max(0, Math.min(rawFrom, doc.content.size)),
        );
        for (let d = $pos.depth; d > 0; d--) {
          const node = $pos.node(d);
          if (node.type.name === "code_block") {
            const blockStart = $pos.before(d);
            return { from: blockStart, to: blockStart + node.nodeSize };
          }
        }
      }
    }
    if (
      mathBlockEl.classList.contains("fm-math-block-node") &&
      !Number.isNaN(rawFrom) &&
      !Number.isNaN(rawTo)
    ) {
      const safeFrom = Math.max(0, Math.min(rawFrom, doc.content.size));
      const safeTo = Math.max(safeFrom, Math.min(rawTo, doc.content.size));
      const $from = doc.resolve(safeFrom);
      const $to = doc.resolve(safeTo);
      if ($from.sameParent($to) && $from.parent.type.name === "paragraph") {
        const paraStart = $from.before($from.depth);
        const paraEnd = paraStart + $from.parent.nodeSize;
        const beforeText = doc
          .textBetween(paraStart + 1, safeFrom, "", "")
          .trim();
        const afterText = doc.textBetween(safeTo, paraEnd - 1, "", "").trim();
        if (!beforeText && !afterText) {
          return { from: paraStart, to: paraEnd };
        }
      }
      return { from: safeFrom, to: safeTo };
    }
  }

  // 3. 命中代码块或图片，优先通过 DOM 定位，再回退坐标定位
  let resolvedDocPos: number | null = null;
  try {
    resolvedDocPos = view.posAtDOM(rawTarget, 0);
  } catch {
    resolvedDocPos = null;
  }

  const coords =
    resolvedDocPos === null &&
    contextEvent &&
    typeof contextEvent.clientX === "number" &&
    typeof contextEvent.clientY === "number"
      ? view.posAtCoords({
          left: contextEvent.clientX,
          top: contextEvent.clientY,
        })
      : null;

  const basePos = resolvedDocPos ?? coords?.pos ?? null;
  if (basePos !== null) {
    const $pos = doc.resolve(Math.max(0, Math.min(basePos, doc.content.size)));
    const isImageTarget = Boolean(
      rawTarget.closest("img, [data-type='image']"),
    );
    const isCodeBlockTarget = Boolean(
      rawTarget.closest(".milkdown-code-block, pre"),
    );

    if (isImageTarget) {
      const nodeAfter = $pos.nodeAfter;
      if (nodeAfter && nodeAfter.type.name === "image") {
        return { from: $pos.pos, to: $pos.pos + nodeAfter.nodeSize };
      }
      const nodeBefore = $pos.nodeBefore;
      if (nodeBefore && nodeBefore.type.name === "image") {
        return { from: $pos.pos - nodeBefore.nodeSize, to: $pos.pos };
      }
    }

    if (isCodeBlockTarget) {
      for (let d = $pos.depth; d > 0; d--) {
        const node = $pos.node(d);
        if (node.type.name === "code_block") {
          const blockStart = $pos.before(d);
          return { from: blockStart, to: blockStart + node.nodeSize };
        }
      }
    }
  }

  return null;
};

const emitMarkdownHistoryState = () => {
  const { canUndo, canRedo } = docStore.getTabHistoryAvailability(
    docStore.activeTabId,
  );
  window.dispatchEvent(
    new CustomEvent("finchmark:markdown-history-change", {
      detail: { canUndo, canRedo },
    }),
  );
};

// ============================================================================
// 分区 5：图片处理
// ============================================================================
const syncImageCaptionTriggerIcons = () => {
  const root = editorRef.value;
  if (!root) return;

  const captionLabel = String(t("editor.imageCaption"));
  const items = Array.from(
    root.querySelectorAll(".image-wrapper .operation > .operation-item"),
  ) as HTMLElement[];

  for (const item of items) {
    let iconHost = item.querySelector(".milkdown-icon") as HTMLElement | null;
    if (!iconHost) {
      iconHost = document.createElement("span");
      iconHost.className = "milkdown-icon finch-caption-icon-host";
      item.innerHTML = "";
      item.appendChild(iconHost);
    } else {
      iconHost.classList.add("finch-caption-icon-host");
    }

    if (
      iconHost.dataset.finchCommentIconMounted !== "1" ||
      !iconHost.querySelector("svg")
    ) {
      render(null, iconHost);
      iconHost.innerHTML = "";
      render(
        h(CommentIcon as unknown as any, {
          class: "finch-caption-comment-icon",
          width: "15",
          height: "15",
          "aria-hidden": "true",
        }),
        iconHost,
      );
      iconHost.dataset.finchCommentIconMounted = "1";
    }

    let labelEl = item.querySelector(
      ".finch-caption-trigger-label",
    ) as HTMLSpanElement | null;
    if (!labelEl) {
      labelEl = document.createElement("span");
      labelEl.className = "finch-caption-trigger-label";
      item.appendChild(labelEl);
    }
    if (labelEl.textContent !== captionLabel) {
      labelEl.textContent = captionLabel;
    }
    item.removeAttribute("title");
    iconHost.removeAttribute("title");
    labelEl.removeAttribute("title");
  }
};

const syncImageCaptionPlaceholders = () => {
  const root = editorRef.value;
  if (!root) return;

  const placeholderText = String(t("editor.imagePlaceholder"));
  const inputs = Array.from(
    root.querySelectorAll("input.caption-input"),
  ) as HTMLInputElement[];

  for (const input of inputs) {
    if (input.getAttribute("placeholder") !== placeholderText) {
      input.setAttribute("placeholder", placeholderText);
    }
    if (input.placeholder !== placeholderText) {
      input.placeholder = placeholderText;
    }
    if (input.getAttribute("dir") !== "auto") {
      input.setAttribute("dir", "auto");
    }
  }
};

const syncImageRoundedCorners = () => {
  const root = editorRef.value;
  if (!root) return;

  const imgs = Array.from(
    root.querySelectorAll(".ProseMirror .image-wrapper img, .ProseMirror img"),
  ) as HTMLImageElement[];

  for (const img of imgs) {
    const rect = img.getBoundingClientRect();
    const minSide = Math.min(rect.width || 0, rect.height || 0);
    let radiusPx = 8;

    if (minSide > 0 && minSide < 40) {
      radiusPx = 2;
    } else if (minSide >= 40 && minSide < 64) {
      radiusPx = 4;
    }

    const nextRadius = `${radiusPx}px`;
    if (img.style.borderRadius !== nextRadius) {
      img.style.borderRadius = nextRadius;
    }
  }
};

// 兜底：Crepe 拖拽松手提交尺寸事务时会把 img 的内联 style.height 清空，
// 但 data-height 保留。这里在下一帧按 data-height 把 style.height 补回去，
// 避免图片失去高度约束后按原图比例撑满最大宽度。
const syncImageHeightFallback = () => {
  const root = editorRef.value;
  if (!root) return;

  const imgs = Array.from(
    root.querySelectorAll(".milkdown-image-block img, .ProseMirror img"),
  ) as HTMLImageElement[];

  for (const img of imgs) {
    if (img.style.height) continue;
    const dataHeight = img.getAttribute("data-height");
    if (!dataHeight) continue;
    const n = Number(dataHeight);
    if (Number.isFinite(n) && n > 0) {
      img.style.height = `${n}px`;
    }
  }
};

const failedImageSrcSet = new Set<string>();
const attemptedTranscodeSrcSet = new Set<string>();
const transcodedUrlByKeyMap = new Map<string, string>();
const boundErrorImgs = new WeakSet<HTMLImageElement>();
const visibleTranscodeImgSet = new WeakSet<HTMLImageElement>();
let imageViewportObserver: IntersectionObserver | null = null;

const resetImageTranscodeSessionState = () => {
  failedImageSrcSet.clear();
  attemptedTranscodeSrcSet.clear();
  transcodedUrlByKeyMap.clear();
  knownImageTipMap.clear();
};

const clearDomImageTranscodeMarkersForPathChange = () => {
  const root = editorRef.value;
  if (!root) return;

  const imgs = Array.from(
    root.querySelectorAll(".ProseMirror .image-wrapper img, .ProseMirror img"),
  ) as HTMLImageElement[];

  for (const img of imgs) {
    // 仅清除转码/失败相关状态，保留 data-raw-src 与 data-disk-path 这两个“路径信息”
    // 若 ProseMirror 已 replaceAll 重建 DOM，新 DOM 没有这些标记，后续 syncDomImagesForWebview 会重新写入；
    // 若 ProseMirror 未重建（旧 DOM），保留路径信息可避免“清除后无法从 asset URL 反推”的坑
    img.removeAttribute("data-finch-transcoded");
    img.removeAttribute("data-finch-transcoding-pending");
    img.removeAttribute("data-finch-render-failed");
    clearImageTranscodingPlaceholder(img);

    const wrapper = img.closest(".image-wrapper") as HTMLElement | null;
    if (wrapper) {
      wrapper.classList.remove("finch-image-render-failed");
      wrapper.classList.remove("finch-image-transcoding");
      wrapper.removeAttribute("data-render-failed");
      wrapper.querySelector(".finch-image-center-error")?.remove();
      wrapper.querySelector(".finch-image-center-loading")?.remove();
      wrapper.style.minHeight = "";
    }
  }
};

const resolveImageRenderKey = (img: HTMLImageElement): string => {
  const raw =
    img.getAttribute("data-raw-src") ||
    img.getAttribute("data-src") ||
    img.getAttribute("src") ||
    img.alt ||
    "";
  return normalizeImageLookupKey(raw) || `dom:${img.alt || "img"}`;
};

const ensureImagePlaceholderBox = (img: HTMLImageElement) => {
  const wrapper = img.closest(".image-wrapper") as HTMLElement | null;
  if (!wrapper) return;

  const attrW = Number(img.getAttribute("width")) || 0;
  const attrH = Number(img.getAttribute("height")) || 0;
  const rect = wrapper.getBoundingClientRect();
  const minH =
    attrW > 0 && attrH > 0
      ? Math.max(
          120,
          Math.min(
            420,
            Math.round((Math.min(rect.width || 804, 804) * attrH) / attrW),
          ),
        )
      : 180;

  if (!wrapper.style.minHeight) {
    wrapper.style.minHeight = `${minH}px`;
  }
};

const showImageTranscodingPlaceholder = (img: HTMLImageElement) => {
  ensureImagePlaceholderBox(img);
  const wrapper = img.closest(".image-wrapper") as HTMLElement | null;
  if (!wrapper) return;

  wrapper.classList.add("finch-image-transcoding");
  let loadingBox = wrapper.querySelector(
    ".finch-image-center-loading",
  ) as HTMLDivElement | null;
  if (!loadingBox) {
    loadingBox = document.createElement("div");
    loadingBox.className = "finch-image-center-loading";
    loadingBox.setAttribute("aria-live", "polite");
    wrapper.appendChild(loadingBox);
  }
  const label = `预览加载中 (${extractCleanImageExtLabel(
    img.getAttribute("data-raw-src") || img.getAttribute("src") || "",
  )})`;
  if (loadingBox.textContent !== label) {
    loadingBox.textContent = label;
  }
};

const clearImageTranscodingPlaceholder = (img: HTMLImageElement) => {
  img.removeAttribute("data-finch-transcoding-pending");
  const wrapper = img.closest(".image-wrapper") as HTMLElement | null;
  if (!wrapper) return;
  wrapper.classList.remove("finch-image-transcoding");
  wrapper.querySelector(".finch-image-center-loading")?.remove();
  if (!wrapper.classList.contains("finch-image-render-failed")) {
    wrapper.style.minHeight = "";
  }
};

const isImgNearViewport = (img: HTMLImageElement, marginPx = 360): boolean => {
  if (!img.isConnected) return false;
  const rect = img.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight || 900;
  const vw = window.innerWidth || document.documentElement.clientWidth || 1440;
  return (
    rect.bottom >= -marginPx &&
    rect.top <= vh + marginPx &&
    rect.right >= -marginPx &&
    rect.left <= vw + marginPx
  );
};

const clearBrokenImageState = (img: HTMLImageElement) => {
  const key = resolveImageRenderKey(img);
  failedImageSrcSet.delete(key);
  img.removeAttribute("data-finch-render-failed");
  clearImageTranscodingPlaceholder(img);

  const wrapper = img.closest(".image-wrapper") as HTMLElement | null;
  if (wrapper) {
    wrapper.classList.remove("finch-image-render-failed");
    wrapper.removeAttribute("data-render-failed");
    wrapper.querySelector(".finch-image-center-error")?.remove();
  }
};

const markImageAsUnrenderable = (img: HTMLImageElement) => {
  clearImageTranscodingPlaceholder(img);
  const key = resolveImageRenderKey(img);
  failedImageSrcSet.add(key);
  img.setAttribute("data-finch-render-failed", "1");

  const wrapper = img.closest(".image-wrapper") as HTMLElement | null;
  if (!wrapper) return;

  wrapper.classList.add("finch-image-render-failed");
  wrapper.setAttribute("data-render-failed", "1");

  const candidateSource =
    img.getAttribute("data-raw-src") ||
    img.getAttribute("data-src") ||
    img.getAttribute("src") ||
    img.alt ||
    "";
  const extLabel = extractCleanImageExtLabel(candidateSource);
  const message = String(t("editor.imageRenderFailed", { ext: extLabel }));

  let tipBox = wrapper.querySelector(
    ".finch-image-center-error",
  ) as HTMLDivElement | null;
  if (!tipBox) {
    tipBox = document.createElement("div");
    tipBox.className = "finch-image-center-error";
    tipBox.setAttribute("aria-live", "polite");
    wrapper.appendChild(tipBox);
  }
  if (tipBox.textContent !== message) {
    tipBox.textContent = message;
  }
};

const handleImageNativeRenderFailure = async (
  img: HTMLImageElement,
  options?: { forceImmediate?: boolean },
) => {
  const key = resolveImageRenderKey(img);
  const rawCandidate =
    img.getAttribute("data-raw-src") ||
    img.getAttribute("data-src") ||
    img.getAttribute("src") ||
    "";
  const diskPath =
    img.getAttribute("data-disk-path") ||
    resolveLocalDiskImagePath(rawCandidate);

  // 若当前会话已为该 key 拿到过转码后可访问的 URL，直接复用并恢复显示
  const existingFallbackUrl = transcodedUrlByKeyMap.get(key);
  if (existingFallbackUrl && img.isConnected) {
    clearBrokenImageState(img);
    img.setAttribute("data-finch-transcoded", "1");
    img.setAttribute("src", existingFallbackUrl);
    return;
  }

  // 仅对尚未尝试过后端兜底的本地图片请求 Rust 转码缓存
  if (
    diskPath &&
    img.getAttribute("data-finch-transcoded") !== "1" &&
    !attemptedTranscodeSrcSet.has(key)
  ) {
    const nearViewport =
      Boolean(options?.forceImmediate) ||
      visibleTranscodeImgSet.has(img) ||
      isImgNearViewport(img);

    if (!nearViewport) {
      ensureImagePlaceholderBox(img);
      return;
    }

    attemptedTranscodeSrcSet.add(key);
    img.setAttribute("data-finch-transcoding-pending", "1");
    showImageTranscodingPlaceholder(img);

    const previewMaxEdge = resolvePreviewMaxEdgeForDisplay();
    const priority = isImgNearViewport(img, 80) ? 10 : 1;
    const cachedOutputPath = await requestImageTranscodeFallback(
      diskPath,
      previewMaxEdge,
      { priority },
    );

    if (cachedOutputPath && img.isConnected) {
      try {
        const fallbackUrl = convertFileSrc(cachedOutputPath);
        const onLoaded = () => {
          clearImageTranscodingPlaceholder(img);
          img.removeEventListener("load", onLoaded);
        };
        transcodedUrlByKeyMap.set(key, fallbackUrl);
        img.addEventListener("load", onLoaded);
        img.setAttribute("data-finch-transcoded", "1");
        img.setAttribute("src", fallbackUrl);
        return;
      } catch {
        clearImageTranscodingPlaceholder(img);
      }
    } else {
      clearImageTranscodingPlaceholder(img);
    }
  }

  if (img.isConnected) {
    markImageAsUnrenderable(img);
  }
};

const ensureImageViewportObserver = () => {
  if (imageViewportObserver) return;
  const root = editorRef.value;
  if (!root) return;

  imageViewportObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const img = entry.target as HTMLImageElement;
        visibleTranscodeImgSet.add(img);
        const isBroken =
          img.complete &&
          img.naturalWidth === 0 &&
          Boolean(img.getAttribute("src"));
        if (
          isBroken &&
          img.getAttribute("data-finch-transcoded") !== "1" &&
          img.getAttribute("data-finch-render-failed") !== "1"
        ) {
          void handleImageNativeRenderFailure(img, { forceImmediate: true });
        }
      }
    },
    {
      root: scrollContainer ?? null,
      rootMargin: "360px 0px",
      threshold: 0.01,
    },
  );
};

const syncUnrenderableImages = () => {
  const root = editorRef.value;
  if (!root) return;
  ensureImageViewportObserver();

  const imgs = Array.from(
    root.querySelectorAll(".ProseMirror .image-wrapper img, .ProseMirror img"),
  ) as HTMLImageElement[];

  for (const img of imgs) {
    imageViewportObserver?.observe(img);

    if (!boundErrorImgs.has(img)) {
      boundErrorImgs.add(img);
      img.addEventListener("error", () => {
        void handleImageNativeRenderFailure(img);
      });
      img.addEventListener("load", () => {
        if (img.complete && img.naturalWidth > 0) {
          clearBrokenImageState(img);
        }
      });
    }

    const key = resolveImageRenderKey(img);
    const isAlreadyBrokenInDom =
      img.complete &&
      img.naturalWidth === 0 &&
      Boolean(img.getAttribute("src"));

    if (failedImageSrcSet.has(key)) {
      markImageAsUnrenderable(img);
    } else if (isAlreadyBrokenInDom) {
      void handleImageNativeRenderFailure(img);
    } else if (img.complete && img.naturalWidth > 0) {
      clearBrokenImageState(img);
    }
  }
};

const syncImageEditorEnhancements = () => {
  syncDomImagesForWebview();
  syncImageHeightFallback();
  syncImageRoundedCorners();
  syncUnrenderableImages();
  syncImageCaptionTriggerIcons();
  syncImageCaptionPlaceholders();
};

const startImageDomObserver = () => {
  imageDomObserver?.disconnect();
  if (!editorRef.value) return;

  let scheduled = false;
  const scheduleSync = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      syncImageEditorEnhancements();
    });
  };

  imageDomObserver = new MutationObserver((mutations) => {
    // 忽略虚拟光标动画 / ProseMirror 根元素自身属性变化造成的噪声，
    // 否则每帧都会触发全量图片同步 → 强制重排 → 输入时闪屏
    const hasRelevant = mutations.some((m) => {
      const target = m.target;
      if (!(target instanceof HTMLElement)) return true;
      if (target.classList.contains("prosemirror-virtual-cursor")) return false;
      if (
        m.type === "attributes" &&
        (target.classList.contains("ProseMirror") ||
          target.closest(".prosemirror-virtual-cursor"))
      ) {
        return false;
      }
      return true;
    });
    if (!hasRelevant) return;
    scheduleSync();
  });

  imageDomObserver.observe(editorRef.value, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["src", "placeholder", "style", "width", "height"],
  });
};

// 记录刚插入图片的已知体积/提示行，便于悬停时叠加展示 >= 50MB 提示
const knownImageTipMap = new Map<
  string,
  { sizeBytes?: number; hoverHints?: string[] }
>();

const resolveLocalDiskImagePath = (rawSrc: string): string | null => {
  const trimmed = rawSrc.trim().replace(/^<|>$/g, "");
  if (!trimmed) return null;
  if (/^(https?:|data:|blob:|asset:|tauri:)/i.test(trimmed)) {
    return null;
  }

  let diskPath = trimmed.replace(/^file:\/\//i, "");
  try {
    diskPath = decodeURIComponent(diskPath);
  } catch {
    // 保持原解码结果
  }

  const isWinAbs = /^[a-zA-Z]:[/\\]/.test(diskPath);
  const isPosixAbs = diskPath.startsWith("/");

  if (!isWinAbs && !isPosixAbs) {
    const rawDocPath = docStore.activeTab?.filePath ?? null;
    const editableDocPath = rawDocPath
      ? mdzService.resolveEditablePath(rawDocPath)
      : null;
    const docDir = getDirectoryPath(editableDocPath);
    if (!docDir) return null;
    const sep = docDir.includes("\\") ? "\\" : "/";
    const relClean = diskPath.replace(/^\.\/+/, "").replace(/[/\\]+/g, sep);
    diskPath = `${docDir}${sep}${relClean}`;
  }

  return diskPath;
};

const resolveWebviewImageSrc = (rawSrc: string): string | null => {
  const diskPath = resolveLocalDiskImagePath(rawSrc);
  if (!diskPath) return null;
  try {
    return convertFileSrc(diskPath);
  } catch {
    return null;
  }
};

const extractImageAttrSrc = (
  attrs: Record<string, any> | null | undefined,
): string => {
  if (!attrs) return "";
  return String(attrs.src || attrs.url || "").trim();
};

const resolvePmImageSrcFromDom = (img: HTMLImageElement): string => {
  const view = getCurrentPmView();
  if (!view || view.isDestroyed) return "";
  const isImageNode = (name?: string) =>
    name === "image" || name === "image_block";

  try {
    const pos = view.posAtDOM(img, 0);
    const $pos = view.state.doc.resolve(
      Math.max(0, Math.min(pos, view.state.doc.content.size)),
    );
    if (isImageNode($pos.nodeAfter?.type.name)) {
      const src = extractImageAttrSrc($pos.nodeAfter?.attrs);
      if (src) return src;
    }
    if (isImageNode($pos.nodeBefore?.type.name)) {
      const src = extractImageAttrSrc($pos.nodeBefore?.attrs);
      if (src) return src;
    }
    for (let d = $pos.depth; d > 0; d--) {
      const parent = $pos.node(d);
      if (isImageNode(parent.type.name)) {
        const src = extractImageAttrSrc(parent.attrs);
        if (src) return src;
      }
    }

    // 兜底：当 posAtDOM 落在包装块外侧时，在附近节点或整篇文档中按序匹配未设置 src 的块级图片
    const blockHost = img.closest(".milkdown-image-block");
    if (blockHost) {
      const allBlockImgs = Array.from(
        view.dom.querySelectorAll(".milkdown-image-block img"),
      );
      const domIdx = allBlockImgs.indexOf(img);
      if (domIdx >= 0) {
        const blockNodes: any[] = [];
        view.state.doc.descendants((node) => {
          if (node.type.name === "image-block") {
            blockNodes.push(node);
          }
        });
        const matched = blockNodes[domIdx];
        const src = extractImageAttrSrc(matched?.attrs);
        if (src) return src;
      }
    }
  } catch {
    // 节点尚未完成映射时安全返回空串
  }
  return "";
};

const syncDomImagesForWebview = () => {
  const root = editorRef.value;
  if (!root) return;

  const imgs = Array.from(root.querySelectorAll("img")) as HTMLImageElement[];
  for (const img of imgs) {
    if (img.classList.contains("ProseMirror-separator")) {
      continue;
    }
    // 已由后端兜底转码接管成功的图片，不再被原始路径覆盖
    if (img.getAttribute("data-finch-transcoded") === "1") {
      continue;
    }

    const currentSrc = img.getAttribute("src") || "";
    const recordedRaw = img.getAttribute("data-raw-src");
    let rawCandidate =
      recordedRaw &&
      !/^(asset:|http:\/\/asset\.localhost|tauri:)/i.test(currentSrc)
        ? currentSrc
        : recordedRaw || currentSrc;

    // 兜底：rawCandidate 为空或是 asset URL（data-raw-src 被清除 / 从未设置）时，
    // 从 ProseMirror 节点反查原始 src，避免无法从 asset URL 反推磁盘路径
    if (
      !rawCandidate ||
      /^(asset:|http:\/\/asset\.localhost|tauri:)/i.test(rawCandidate)
    ) {
      const pmSrc = resolvePmImageSrcFromDom(img);
      if (pmSrc) {
        rawCandidate = pmSrc;
      }
    }

    if (
      !recordedRaw &&
      rawCandidate &&
      !/^(asset:|http:\/\/asset\.localhost|tauri:)/i.test(rawCandidate)
    ) {
      img.setAttribute("data-raw-src", rawCandidate);
    }

    const diskPath = resolveLocalDiskImagePath(rawCandidate);
    if (diskPath && img.getAttribute("data-disk-path") !== diskPath) {
      img.setAttribute("data-disk-path", diskPath);
    }

    const mapped = resolveWebviewImageSrc(rawCandidate);
    if (mapped && img.getAttribute("src") !== mapped) {
      img.setAttribute("src", mapped);
    }
  }
};

const attachEditorImageHover = (rootEl: HTMLElement): (() => void) => {
  let activeImg: HTMLImageElement | null = null;

  const findTargetImg = (
    target: EventTarget | null,
  ): HTMLImageElement | null => {
    if (!(target instanceof HTMLElement)) return null;
    const img = target.closest("img") as HTMLImageElement | null;
    if (!img || !rootEl.contains(img)) return null;
    return img;
  };

  const isImgUnrenderable = (img: HTMLImageElement): boolean => {
    if (img.getAttribute("data-finch-render-failed") === "1") return true;
    const wrapper = img.closest(".image-wrapper");
    if (wrapper?.classList.contains("finch-image-render-failed")) return true;
    const key = resolveImageRenderKey(img);
    if (failedImageSrcSet.has(key)) return true;
    return Boolean(
      img.complete && img.naturalWidth === 0 && img.getAttribute("src"),
    );
  };

  const getCandidateSource = (img: HTMLImageElement): string =>
    img.getAttribute("data-raw-src") ||
    img.getAttribute("data-src") ||
    img.getAttribute("src") ||
    img.alt ||
    "";

  const lookupKnownRecord = (src: string) => {
    const full = normalizeImageLookupKey(src);
    if (full && knownImageTipMap.has(full)) {
      return knownImageTipMap.get(full);
    }
    const base = extractImageBaseKey(src);
    if (base && knownImageTipMap.has(`name:${base}`)) {
      return knownImageTipMap.get(`name:${base}`);
    }
    return undefined;
  };

  const showForImg = (img: HTMLImageElement, event: MouseEvent) => {
    if (isImgUnrenderable(img)) {
      if (activeImg) {
        activeImg = null;
        window.dispatchEvent(new CustomEvent("finchmark:image-hover-hide-now"));
      }
      return;
    }

    const src = getCandidateSource(img);
    const known = lookupKnownRecord(src);
    const lines =
      known?.hoverHints && known.hoverHints.length > 0
        ? known.hoverHints
        : resolveImageHoverLinesFromSource({
            sourceOrSrc: src,
            sizeBytes: known?.sizeBytes ?? 0,
            translate: (key, named) =>
              t(key, (named ?? {}) as Record<string, unknown>),
          });

    if (lines.length === 0) {
      if (activeImg) {
        activeImg = null;
        window.dispatchEvent(new CustomEvent("finchmark:image-hover-hide"));
      }
      return;
    }

    activeImg = img;
    const rect = img.getBoundingClientRect();
    window.dispatchEvent(
      new CustomEvent("finchmark:image-hover-show", {
        detail: {
          lines,
          anchorRect: {
            left: rect.left,
            top: rect.top,
            bottom: rect.bottom,
            right: rect.right,
            width: rect.width,
          },
          clientX: event.clientX,
          clientY: event.clientY,
        },
      }),
    );
  };

  const handleMouseOver = (event: MouseEvent) => {
    if (isSourceMode.value) return;
    const img = findTargetImg(event.target);
    if (!img) {
      if (activeImg) {
        activeImg = null;
        window.dispatchEvent(new CustomEvent("finchmark:image-hover-hide"));
      }
      return;
    }
    showForImg(img, event);
  };

  const handleMouseOut = (event: MouseEvent) => {
    if (!activeImg) return;
    const related = event.relatedTarget as HTMLElement | null;
    const stillInsideImg = related ? activeImg.contains(related) : false;
    if (!stillInsideImg) {
      activeImg = null;
      window.dispatchEvent(new CustomEvent("finchmark:image-hover-hide"));
    }
  };

  const hideImmediately = () => {
    activeImg = null;
    window.dispatchEvent(new CustomEvent("finchmark:image-hover-hide-now"));
  };

  const handleImagesInserted = (event: Event) => {
    const detail = (event as CustomEvent<{ items?: PreparedImageInsertion[] }>)
      .detail;
    if (!Array.isArray(detail?.items)) return;

    for (const item of detail.items) {
      const fullKey = normalizeImageLookupKey(item.markdownPath);
      const baseKey = extractImageBaseKey(item.markdownPath);
      const entry = {
        sizeBytes: item.sizeBytes,
        hoverHints: item.hoverHints,
      };
      if (fullKey) knownImageTipMap.set(fullKey, entry);
      if (baseKey) knownImageTipMap.set(`name:${baseKey}`, entry);
    }
  };

  rootEl.addEventListener("mouseover", handleMouseOver);
  rootEl.addEventListener("mouseout", handleMouseOut);
  window.addEventListener("scroll", hideImmediately, true);
  window.addEventListener("blur", hideImmediately);
  window.addEventListener("finchmark:images-inserted", handleImagesInserted);

  return () => {
    hideImmediately();
    rootEl.removeEventListener("mouseover", handleMouseOver);
    rootEl.removeEventListener("mouseout", handleMouseOut);
    window.removeEventListener("scroll", hideImmediately, true);
    window.removeEventListener("blur", hideImmediately);
    window.removeEventListener(
      "finchmark:images-inserted",
      handleImagesInserted,
    );
  };
};

// 处理剪贴板图片文件粘贴：落盘临时文件 → 走现有图片校验/准备 → 插入节点 → 清理临时文件
async function handleClipboardImagePaste(
  view: EditorView,
  imageFiles: File[],
): Promise<void> {
  if (!imageFiles.length || isReadOnly.value || isSourceMode.value) return;

  const activeTab = docStore.activeTab;
  if (!activeTab) return;

  const { invoke } = await import("@tauri-apps/api/core");
  const { validateLocalImageFile, prepareImageInsertion } =
    await import("../services/imageService.ts");

  const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  };

  const insertedItems: Array<{ src: string; alt: string; title: string }> = [];
  const preparedMetaList: PreparedImageInsertion[] = [];
  let skippedCount = 0;
  let currentMd = docStore.activeContent;

  for (const file of imageFiles) {
    try {
      const buffer = await file.arrayBuffer();
      const bytesBase64 = arrayBufferToBase64(buffer);
      const extFromMime = file.type.split("/")[1]?.split("+")[0] || "png";
      const ext = extFromMime === "jpeg" ? "jpg" : extFromMime;
      const rawName =
        file.name && file.name.includes(".")
          ? file.name
          : `clipboard-${Date.now()}.${ext}`;

      const tempPath = await invoke<string>("save_clipboard_image_bytes", {
        fileName: rawName,
        bytesBase64,
      });

      const checked = await validateLocalImageFile(tempPath);
      if (!checked.ok || !checked.meta) {
        skippedCount++;
        await invoke("remove_temp_image_file", { path: tempPath }).catch(
          () => {},
        );
        continue;
      }

      const prepared = await prepareImageInsertion({
        meta: checked.meta,
        filePath: activeTab.filePath,
        fileName: activeTab.fileName,
        markdownContent: currentMd,
        draftCacheId: activeTab.cacheId || activeTab.id,
      });

      await invoke("remove_temp_image_file", { path: tempPath }).catch(
        () => {},
      );

      if (!prepared) {
        skippedCount++;
        continue;
      }

      if (
        prepared.isDraftCache &&
        prepared.draftCacheId &&
        !activeTab.cacheId
      ) {
        activeTab.cacheId = prepared.draftCacheId;
      }

      insertedItems.push({
        src: prepared.markdownPath,
        alt: prepared.markdownAlt,
        title: "",
      });
      preparedMetaList.push(prepared);
      if (prepared.markdownSnippet) {
        currentMd = `${currentMd}\n\n${prepared.markdownSnippet}`;
      }
    } catch (error) {
      console.error("Failed to paste clipboard image:", error);
      skippedCount++;
    }
  }

  if (skippedCount > 0) {
    emitToast(
      t("editor.imagePartialSkipped", {
        inserted: insertedItems.length,
        skipped: skippedCount,
      }),
    );
  }

  if (insertedItems.length === 0) return;

  if (insertImageNodesAtCursorRule(view, insertedItems)) {
    emitMarkdownHistoryState();
    window.dispatchEvent(
      new CustomEvent("finchmark:images-inserted", {
        detail: {
          items: preparedMetaList,
          filePath: activeTab.filePath,
        },
      }),
    );
    requestAnimationFrame(() => {
      syncImageEditorEnhancements();
    });
  }
}

const insertImageNodesAtCursorRule = (
  view: EditorView,
  images: Array<{ src: string; alt: string; title?: string }>,
): boolean => {
  if (!images.length || view.isDestroyed) return false;
  const { state } = view;
  const { doc, schema, selection } = state;
  const imageType = schema.nodes.image;
  const paragraphType = schema.nodes.paragraph;
  if (!imageType || !paragraphType) return false;

  const $from = selection.$from;
  if ($from.depth < 1) return false;

  const topIndex = Math.max(0, Math.min($from.index(0), doc.childCount - 1));
  const isLastTopBlock = topIndex === doc.childCount - 1;

  let blockStart = 0;
  for (let i = 0; i < topIndex; i++) {
    blockStart += doc.child(i).nodeSize;
  }
  const currentBlock = doc.child(topIndex);
  const blockEnd = blockStart + currentBlock.nodeSize;

  const hasContentInLine = currentBlock.content.size > 0;
  const isAtLineStart = $from.parentOffset === 0;
  const isEmptyLineAtEnd = !hasContentInLine && isLastTopBlock;

  const builtNodes = images
    .map((img) => {
      const attrs: Record<string, unknown> = {
        src: img.src,
        url: img.src,
        alt: img.alt || "图片",
        title: img.title ?? "",
      };
      return imageType.create(attrs);
    })
    .filter(Boolean);

  if (!builtNodes.length) return false;

  const imageParagraphs = builtNodes.map((imgNode) =>
    paragraphType.create(null, imgNode),
  );

  const tr = state.tr;

  if (isEmptyLineAtEnd) {
    // 新行无内容且已是文末：在当前位置插入图片，并在末尾新增一个空行
    tr.insert(blockStart, imageParagraphs);
    tr.insert(tr.doc.content.size, paragraphType.create());
  } else if (hasContentInLine && isAtLineStart) {
    // 有内容的行首：在上一节点位置插入图片
    tr.insert(blockStart, imageParagraphs);
    if (isLastTopBlock) {
      tr.insert(tr.doc.content.size, paragraphType.create());
    }
  } else {
    // 行中或行尾（含其他有内容行或非文末空行）：在下一个节点位置插入图片
    tr.insert(blockEnd, imageParagraphs);
    if (isLastTopBlock) {
      tr.insert(tr.doc.content.size, paragraphType.create());
    }
  }

  tr.setMeta("addToHistory", true).scrollIntoView();
  view.focus();
  view.dispatch(tr);
  requestAnimationFrame(() => {
    syncImageEditorEnhancements();
  });
  return true;
};

// ============================================================================
// 分区 6：文本辅助与 Emoji 插入
// ============================================================================
const serializeSelectionToMarkdown = (
  view: EditorView,
  from: number,
  to: number,
): string => {
  const plainFallback = view.state.doc.textBetween(from, to, "\n", "\n");
  if (!crepeInstance) return plainFallback;

  try {
    let md = "";
    crepeInstance.editor.action((ctx) => {
      const serializer = ctx.get(serializerCtx);
      const slice = view.state.doc.slice(from, to);
      const tempDoc = view.state.schema.topNodeType.createAndFill(
        null,
        slice.content,
      );
      if (tempDoc) {
        md = serializer(tempDoc);
      }
    });
    const trimmed = md.trim();
    if (trimmed) return trimmed;
  } catch {
    // 跨部分内联节点或特殊节点序列化失败时回退到纯文本
  }
  return plainFallback;
};

const createPlainTextSlice = (view: EditorView, rawText: string): Slice => {
  const lines = splitPlainTextLines(rawText);
  const paragraphType = view.state.schema.nodes.paragraph;
  if (!paragraphType || lines.length <= 1) {
    const textNode =
      rawText.length > 0 ? view.state.schema.text(rawText) : undefined;
    return new Slice(textNode ? Fragment.from(textNode) : Fragment.empty, 0, 0);
  }
  const nodes = lines.map((line) =>
    paragraphType.create(
      null,
      line.length > 0 ? view.state.schema.text(line) : undefined,
    ),
  );
  return new Slice(Fragment.from(nodes), 0, 0);
};

const parseMarkdownToSlice = (
  view: EditorView,
  markdownText: string,
): Slice | null => {
  if (!crepeInstance) return null;
  try {
    let parsedDoc: any = null;
    crepeInstance.editor.action((ctx) => {
      const parser = ctx.get(parserCtx);
      parsedDoc = parser(markdownText);
    });
    if (parsedDoc?.content && parsedDoc.content.childCount > 0) {
      return new Slice(parsedDoc.content, 0, 0);
    }
  } catch {
    // 解析失败时交由纯文本段落逻辑处理
  }
  return createPlainTextSlice(view, markdownText);
};

const findTableNodeInSlice = (slice: Slice): any | null => {
  let found: any = null;
  slice.content.descendants((node) => {
    if (!found && node.type.name === "table") {
      found = node;
      return false;
    }
    return true;
  });
  return found;
};

const sliceIsOnlyTable = (slice: Slice): boolean => {
  let hasTable = false;
  let hasOther = false;
  slice.content.forEach((node) => {
    if (node.type.name === "table") {
      hasTable = true;
    } else if (node.isTextblock && node.content.size === 0) {
      // 忽略空段落
    } else {
      hasOther = true;
    }
  });
  return hasTable && !hasOther;
};

const parseMarkdownTextToTableMatrix = (
  view: EditorView,
  text: string,
): TableMatrixData | null => {
  if (!text.trim()) return null;
  const slice = parseMarkdownToSlice(view, text);
  if (!slice) return null;
  if (!sliceIsOnlyTable(slice)) return null;
  const tableNode = findTableNodeInSlice(slice);
  if (!tableNode) return null;
  return extractTableMatrixFromNode(tableNode);
};

const looksLikeGfmTable = (text: string): boolean => {
  const lines = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return false;
  const sep = lines[1];
  if (!/^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)+\|?\s*$/.test(sep)) {
    return false;
  }
  return lines[0].includes("|");
};

const parseHtmlToTableMatrix = (
  view: EditorView,
  html: string,
): TableMatrixData | null => {
  if (!/<table[\s>]/i.test(html)) return null;
  try {
    const container = document.createElement("div");
    container.innerHTML = html;
    const slice = PmDOMParser.fromSchema(view.state.schema).parseSlice(
      container,
    );
    if (!sliceIsOnlyTable(slice)) return null;
    const tableNode = findTableNodeInSlice(slice);
    if (!tableNode) return null;
    return extractTableMatrixFromNode(tableNode);
  } catch {
    return null;
  }
};

const parseTsvToTableMatrix = (
  view: EditorView,
  text: string,
): TableMatrixData | null => {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  while (lines.length > 0 && lines[lines.length - 1].trim() === "") {
    lines.pop();
  }
  if (lines.length < 2) return null;
  const rowsRaw = lines.map((l) => l.split("\t"));
  if (!rowsRaw.some((r) => r.length >= 2)) return null;
  if (rowsRaw[0].length < 2) return null;

  const colCount = Math.max(...rowsRaw.map((r) => r.length));
  const schema = view.state.schema;
  const paragraphType = schema.nodes.paragraph;

  const makeContent = (cellText: string) => {
    if (!paragraphType) return Fragment.empty;
    const para = paragraphType.create(
      null,
      cellText.length > 0 ? schema.text(cellText) : undefined,
    );
    return Fragment.from(para);
  };

  const rows = rowsRaw.map((r) =>
    r.map((cell) => ({
      content: makeContent(cell),
      plainText: cell,
      isHeader: false,
      alignment: null,
    })),
  );
  return { rows, colCount, hasHeader: false };
};

const parseClipboardToTableMatrix = (
  view: EditorView,
  data: { plain: string; markdown: string; html: string },
): TableMatrixData | null => {
  const plain = (data.plain || "").trim();
  if (plain && looksLikeGfmTable(plain)) {
    const m = parseMarkdownTextToTableMatrix(view, plain);
    if (m) return m;
  }

  const md = (data.markdown || "").trim();
  if (md) {
    const m = parseMarkdownTextToTableMatrix(view, md);
    if (m) return m;
  }

  const html = data.html || "";
  if (html) {
    const m = parseHtmlToTableMatrix(view, html);
    if (m) return m;
  }

  if (plain && isCursorInTable(view)) {
    const m = parseTsvToTableMatrix(view, plain);
    if (m) return m;
  }

  return null;
};

const serializeTableMatrixToMarkdown = (
  view: EditorView,
  matrix: TableMatrixData,
): string => {
  const schema = view.state.schema;
  const tableType = schema.nodes.table;
  const rowType = schema.nodes.table_row;
  const headerRowType = schema.nodes.table_header_row ?? rowType;
  const cellType = schema.nodes.table_cell;
  const headerCellType = schema.nodes.table_header;
  const paragraphType = schema.nodes.paragraph;
  if (!tableType || !rowType || !cellType || !headerCellType) return "";

  const makeCell = (
    cellData: TableMatrixData["rows"][number][number] | undefined,
    isHeader: boolean,
    preserveAlign: boolean,
  ) => {
    const type = isHeader ? headerCellType : cellType;
    const alignment = preserveAlign && cellData ? cellData.alignment : null;
    const attrs: Record<string, unknown> = {
      colspan: 1,
      rowspan: 1,
      colwidth: null,
      alignment,
    };
    const content =
      cellData && cellData.content.size > 0
        ? cellData.content
        : paragraphType
          ? (paragraphType.createAndFill() ?? paragraphType.create())
          : undefined;
    return type.createAndFill(attrs, content) ?? type.create(attrs, content);
  };

  const rowsNodes = matrix.rows.map((row, rIdx) => {
    const isHeaderRow = rIdx === 0;
    const preserveAlign = matrix.hasHeader;
    const rowNodeType = isHeaderRow ? headerRowType : rowType;
    const cells: any[] = [];
    for (let c = 0; c < matrix.colCount; c++) {
      cells.push(makeCell(row[c], isHeaderRow, preserveAlign));
    }
    return rowNodeType.create(null, cells);
  });

  const tableNode = tableType.create(null, rowsNodes);
  let md = "";
  try {
    crepeInstance?.editor.action((ctx) => {
      const serializer = ctx.get(serializerCtx);
      const docNode = schema.topNodeType.createAndFill(null, tableNode);
      if (docNode) md = serializer(docNode);
    });
  } catch {
    // ignore
  }
  return md.trim();
};

const insertEmojiIntoPmView = (view: EditorView, emoji: string): boolean => {
  if (!emoji || view.isDestroyed || isReadOnly.value || isSourceMode.value) {
    return false;
  }

  const { state } = view;
  const { $from, $to } = state.selection;
  const isTextblock = $from.parent.isTextblock;
  const parentText = isTextblock ? $from.parent.textContent : "";
  const blockStart = isTextblock ? $from.start($from.depth) : 0;
  const startOffset = Math.max(0, $from.pos - blockStart);
  const endOffset = Math.max(startOffset, $to.pos - blockStart);
  const beforeText = isTextblock
    ? $from.parent.textBetween(
        0,
        Math.min(startOffset, $from.parent.content.size),
        "",
        "",
      )
    : "";
  const afterText = isTextblock
    ? $from.parent.textBetween(
        Math.min(endOffset, $from.parent.content.size),
        $from.parent.content.size,
        "",
        "",
      )
    : "";

  const ctx: EmojiInsertContext = {
    text: parentText,
    selectionStart: startOffset,
    selectionEnd: endOffset,
    beforeText,
    afterText,
    recordHistory: true,
  };

  const plan = buildEmojiInsertion(emoji, ctx);
  if (!plan.insertText) {
    return false;
  }

  const cursorPos = Math.max(
    0,
    Math.min(state.selection.to, state.doc.content.size),
  );
  const tr = state.tr
    .insertText(plan.insertText, cursorPos, cursorPos)
    .setMeta("addToHistory", true);

  view.dispatch(tr.scrollIntoView());
  view.focus();
  emitMarkdownHistoryState();
  return true;
};

const handleInsertEmojiEvent = (event: Event) => {
  const customEvent = event as CustomEvent<{
    emoji?: string;
    insertText?: string;
    source?: "toolbar" | "picker";
  }>;
  const emoji = customEvent.detail?.emoji;
  if (!emoji) return;

  const view = getCurrentPmView();
  if (!view || view.isDestroyed || isReadOnly.value || isSourceMode.value) {
    return;
  }

  insertEmojiIntoPmView(view, emoji);
};

const openEmojiPickerAtPmCursor = (view: EditorView): boolean => {
  if (view.isDestroyed || isReadOnly.value || isSourceMode.value) {
    return false;
  }

  let anchorRect: {
    left: number;
    top: number;
    right: number;
    bottom: number;
  } | null = null;

  try {
    const coords = view.coordsAtPos(view.state.selection.from);
    if (coords) {
      anchorRect = {
        left: coords.left,
        top: coords.top,
        right: coords.left,
        bottom: coords.bottom,
      };
    }
  } catch {
    anchorRect = null;
  }

  const { $from, $to } = view.state.selection;
  const isTextblock = $from.parent.isTextblock;
  const parentText = isTextblock ? $from.parent.textContent : "";
  const blockStart = isTextblock ? $from.start($from.depth) : 0;
  const startOffset = Math.max(0, $from.pos - blockStart);
  const endOffset = Math.max(startOffset, $to.pos - blockStart);
  const beforeText = isTextblock
    ? $from.parent.textBetween(
        0,
        Math.min(startOffset, $from.parent.content.size),
        "",
        "",
      )
    : "";
  const afterText = isTextblock
    ? $from.parent.textBetween(
        Math.min(endOffset, $from.parent.content.size),
        $from.parent.content.size,
        "",
        "",
      )
    : "";

  window.dispatchEvent(
    new CustomEvent("finchmark:open-emoji-picker", {
      detail: {
        mode: "cursor" as const,
        anchorRect,
        insertContext: {
          text: parentText,
          selectionStart: startOffset,
          selectionEnd: endOffset,
          beforeText,
          afterText,
          recordHistory: true,
        } satisfies EmojiInsertContext,
      },
    }),
  );
  return true;
};

// 监听 Toolbar 发来的上下文请求
const handleRequestEmojiContext = (event: Event) => {
  const detail = (
    event as CustomEvent<{ callback?: (ctx: EmojiInsertContext) => void }>
  ).detail;
  if (detail?.callback) {
    const ctx = getEmojiInsertContext();
    if (ctx) detail.callback(ctx);
  }
};

// 获取当前光标附近的上下文（供外部统一调用）
const getEmojiInsertContext = (): EmojiInsertContext | null => {
  const view = getCurrentPmView();
  if (!view || view.isDestroyed || isReadOnly.value || isSourceMode.value) {
    return null;
  }

  const { $from, $to } = view.state.selection;
  const isTextblock = $from.parent.isTextblock;
  const parentText = isTextblock ? $from.parent.textContent : "";
  const blockStart = isTextblock ? $from.start($from.depth) : 0;
  const startOffset = Math.max(0, $from.pos - blockStart);
  const endOffset = Math.max(startOffset, $to.pos - blockStart);

  const beforeText = isTextblock
    ? $from.parent.textBetween(
        0,
        Math.min(startOffset, $from.parent.content.size),
        "",
        "",
      )
    : "";
  const afterText = isTextblock
    ? $from.parent.textBetween(
        Math.min(endOffset, $from.parent.content.size),
        $from.parent.content.size,
        "",
        "",
      )
    : "";

  return {
    text: parentText,
    selectionStart: startOffset,
    selectionEnd: endOffset,
    beforeText,
    afterText,
    recordHistory: true,
  };
};

// ================= 剪贴板三份 MIME 写入（document capture 阶段）=================

// 处理 copy / cut 事件：
// - 只读模式：copy 允许，cut 阻止
// - 源码模式：放行（走 textarea 原生）
// - 焦点不在编辑器内：放行（走浏览器默认）
// - 空选区：放行（不写剪贴板）
// - 否则：preventDefault 阻止 ProseMirror 默认，写三份 MIME；
//         cut 时同步删除选区
function handleClipboardCopyOrCutEvent(e: ClipboardEvent): void {
  if (isSourceMode.value) return;

  const view = getCurrentPmView();
  if (!view || view.isDestroyed) return;

  const activeEl = document.activeElement;
  const isEditableFocus =
    !activeEl ||
    activeEl === document.body ||
    activeEl === view.dom ||
    view.dom.contains(activeEl);
  if (!isEditableFocus) return;

  const { selection } = view.state;
  if (selection.empty) return;

  const isCut = e.type === "cut";
  if (isCut && isReadOnly.value) {
    e.preventDefault();
    e.stopPropagation();
    return;
  }

  e.preventDefault();
  e.stopPropagation();

  const cellSel = selection as unknown as {
    $anchorCell?: unknown;
    $headCell?: unknown;
  };

  if (cellSel.$anchorCell && cellSel.$headCell) {
    const matrix = extractTableMatrixFromView(view, { selectedOnly: true });
    if (matrix) {
      const plain = serializeTableMatrixToPlainText(matrix);
      const html = serializeTableMatrixToHtml(view, matrix);
      const markdown = serializeTableMatrixToMarkdown(view, matrix);
      if (e.clipboardData) {
        e.clipboardData.setData("text/plain", plain);
        e.clipboardData.setData("text/html", html);
        e.clipboardData.setData("text/markdown", markdown);
      }
      if (isCut) {
        clearSelectedCellsForCut(view);
      }
      return;
    }
  }

  const { from, to } = selection;
  const markdown = serializeSelectionToMarkdown(view, from, to);
  const html = serializeSelectionToHtml(view, from, to);
  const plain = serializeSelectionToPlainText(view, from, to);

  if (e.clipboardData) {
    e.clipboardData.setData("text/plain", plain);
    e.clipboardData.setData("text/html", html);
    e.clipboardData.setData("text/markdown", markdown);
  }

  if (isCut) {
    const tr = view.state.tr.delete(from, to);
    tr.setMeta("addToHistory", true);
    view.dispatch(tr);
    view.focus();
  }
}

function clearSelectedCellsForCut(view: EditorView): void {
  const rootEl = editorRef.value ?? view.dom;
  const selectedEls = Array.from(
    rootEl.querySelectorAll("td.selectedCell, th.selectedCell"),
  ) as HTMLElement[];
  if (selectedEls.length === 0) return;

  const doc = view.state.doc;
  const schema = view.state.schema;
  const paragraphType = schema.nodes.paragraph;
  if (!paragraphType) return;

  const ranges: Array<{ from: number; to: number }> = [];
  for (const el of selectedEls) {
    try {
      const insidePos = view.posAtDOM(el, 1);
      const $pos = doc.resolve(
        Math.max(0, Math.min(insidePos, doc.content.size)),
      );
      let cellDepth = -1;
      for (let d = $pos.depth; d > 0; d--) {
        const n = $pos.node(d);
        if (n.type.name === "table_cell" || n.type.name === "table_header") {
          cellDepth = d;
          break;
        }
      }
      if (cellDepth === -1) continue;
      const cellStart = $pos.before(cellDepth);
      const cellNode = $pos.node(cellDepth);
      const contentStart = cellStart + 1;
      const contentEnd = cellStart + cellNode.nodeSize - 1;
      if (contentStart < contentEnd) {
        ranges.push({ from: contentStart, to: contentEnd });
      }
    } catch {
      // ignore
    }
  }
  if (ranges.length === 0) return;

  ranges.sort((a, b) => b.from - a.from);
  let tr = view.state.tr;
  for (const r of ranges) {
    try {
      const empty = paragraphType.createAndFill() ?? paragraphType.create();
      tr = tr.replaceWith(r.from, r.to, empty);
    } catch {
      // ignore
    }
  }
  if (tr.docChanged) {
    tr.setMeta("addToHistory", true);
    view.dispatch(tr);
    view.focus();
  }
}

// ============================================================================
// 分区 7：ProseMirror 插件
// ============================================================================
const historyObserverPlugin = $prose(
  () =>
    new Plugin({
      props: {
        handleDOMEvents: {
          paste(view, event) {
            if (isReadOnly.value || isSourceMode.value) {
              return false;
            }
            const clipboardEvent = event as ClipboardEvent;

            // 优先处理剪贴板中的图片文件（如系统截图），避免 Milkdown/ProseMirror 默认粘贴
            // 直接插入 blob: URL 导致渲染层无法解析
            const dataTransfer = clipboardEvent.clipboardData;
            const imageFiles: File[] = [];
            if (dataTransfer?.files && dataTransfer.files.length > 0) {
              for (const f of Array.from(dataTransfer.files)) {
                if (f.type.startsWith("image/")) imageFiles.push(f);
              }
            }
            if (imageFiles.length === 0 && dataTransfer?.items) {
              for (const item of Array.from(dataTransfer.items)) {
                if (item.kind === "file" && item.type.startsWith("image/")) {
                  const f = item.getAsFile();
                  if (f) imageFiles.push(f);
                }
              }
            }
            if (imageFiles.length > 0) {
              clipboardEvent.preventDefault();
              clipboardEvent.stopPropagation();
              void handleClipboardImagePaste(view, imageFiles);
              return true;
            }

            const rawText = (
              clipboardEvent.clipboardData?.getData("text/plain") || ""
            ).trim();

            if (clipboardEvent.clipboardData) {
              const matrix = parseClipboardToTableMatrix(view, {
                plain: rawText,
                markdown:
                  clipboardEvent.clipboardData.getData("text/markdown") || "",
                html: clipboardEvent.clipboardData.getData("text/html") || "",
              });
              if (matrix) {
                clipboardEvent.preventDefault();
                clipboardEvent.stopPropagation();
                if (isCursorInTable(view)) {
                  pasteTableMatrixIntoTable(view, matrix);
                } else {
                  insertTableMatrixAtCursor(view, matrix);
                }
                emitMarkdownHistoryState();
                return true;
              }
            }

            const isPureSingleImageUrl =
              Boolean(rawText) &&
              !/\r?\n/.test(rawText) &&
              isSupportedNetworkImageUrl(rawText);

            if (isPureSingleImageUrl) {
              clipboardEvent.preventDefault();
              clipboardEvent.stopPropagation();
              const alt = buildNetworkImageAlt(rawText);
              if (insertImageNodesAtCursorRule(view, [{ src: rawText, alt }])) {
                emitMarkdownHistoryState();
              }
              return true;
            }

            // 纯文本多行兜底：避免 ProseMirror 默认把单换行处理为 hard_break 或被吞掉，
            // 确保从记事本 / 终端 / 其它纯文本源粘贴的多行内容按行成为独立段落。
            const htmlText =
              clipboardEvent.clipboardData?.getData("text/html") || "";
            const plainTextRaw =
              clipboardEvent.clipboardData?.getData("text/plain") || "";
            const hasStructuredHtml =
              /<(p|br|div|li|tr|h[1-6]|blockquote|pre|table)\b/i.test(htmlText);
            if (
              !hasStructuredHtml &&
              plainTextRaw &&
              /[\r\n]/.test(plainTextRaw)
            ) {
              clipboardEvent.preventDefault();
              clipboardEvent.stopPropagation();
              const slice = createPlainTextSlice(view, plainTextRaw);
              if (slice.content.size > 0) {
                const tr = view.state.tr
                  .replaceSelection(slice)
                  .setMeta("addToHistory", true)
                  .scrollIntoView();
                view.focus();
                view.dispatch(tr);
                emitMarkdownHistoryState();
              }
              return true;
            }

            return false;
          },
        },
        handleKeyDown(view, event) {
          if (event.isComposing || view.composing) {
            return false;
          }
          const isMod = event.ctrlKey || event.metaKey;
          if (
            !isMod ||
            event.altKey ||
            isReadOnly.value ||
            isSourceMode.value
          ) {
            return false;
          }
          const key = event.key.toLowerCase();
          if (key === "e" && !event.shiftKey) {
            event.preventDefault();
            event.stopPropagation();
            return openEmojiPickerAtPmCursor(view);
          }
          if (key === "z" && !event.shiftKey) {
            event.preventDefault();
            exposedActions.undo();
            return true;
          }
          if (key === "y" || (key === "z" && event.shiftKey)) {
            event.preventDefault();
            exposedActions.redo();
            return true;
          }
          return false;
        },
      },
      view() {
        return {
          update() {
            if (!isSourceMode.value) {
              emitMarkdownHistoryState();
            }
          },
        };
      },
    }),
);

const tableToolbarRef = ref<InstanceType<typeof TableToolbar> | null>(null);

const tableInteractionPlugin = $prose(
  () =>
    new Plugin({
      props: {
        handleKeyDown(_view, event) {
          return handleTableEditorKeydown(event, getCurrentPmView);
        },
      },
      view() {
        let rafId: number | null = null;
        const scheduleRefresh = () => {
          if (rafId !== null) {
            cancelAnimationFrame(rafId);
          }
          rafId = requestAnimationFrame(() => {
            rafId = null;
            if (!isSourceMode.value) {
              tableToolbarRef.value?.refresh();
            }
          });
        };

        return {
          update(view) {
            if (isSourceMode.value || view.composing) return;
            scheduleRefresh();
          },
          destroy() {
            if (rafId !== null) {
              cancelAnimationFrame(rafId);
              rafId = null;
            }
          },
        };
      },
    }),
);

const createCellNodeView = (tagName: "td" | "th", node: any) => {
  const dom = document.createElement(tagName);

  const applyAttrs = (n: any) => {
    const { colspan, rowspan, colwidth, alignment } = n.attrs;

    const nextColspan = colspan && colspan !== 1 ? String(colspan) : null;
    if (nextColspan) {
      if (dom.getAttribute("colspan") !== nextColspan) {
        dom.setAttribute("colspan", nextColspan);
      }
    } else if (dom.hasAttribute("colspan")) {
      dom.removeAttribute("colspan");
    }

    const nextRowspan = rowspan && rowspan !== 1 ? String(rowspan) : null;
    if (nextRowspan) {
      if (dom.getAttribute("rowspan") !== nextRowspan) {
        dom.setAttribute("rowspan", nextRowspan);
      }
    } else if (dom.hasAttribute("rowspan")) {
      dom.removeAttribute("rowspan");
    }

    const nextColwidth = colwidth ? colwidth.join(",") : null;
    if (nextColwidth) {
      if (dom.getAttribute("data-colwidth") !== nextColwidth) {
        dom.setAttribute("data-colwidth", nextColwidth);
      }
    } else if (dom.hasAttribute("data-colwidth")) {
      dom.removeAttribute("data-colwidth");
    }

    const nextAlign =
      alignment && alignment !== "left" ? String(alignment) : null;
    if (nextAlign) {
      if (dom.getAttribute("align") !== nextAlign) {
        dom.setAttribute("align", nextAlign);
      }
      if (dom.style.textAlign !== nextAlign) {
        dom.style.textAlign = nextAlign;
      }
    } else {
      if (dom.hasAttribute("align")) {
        dom.removeAttribute("align");
      }
      if (dom.style.textAlign !== "") {
        dom.style.textAlign = "";
      }
    }
  };

  applyAttrs(node);

  return {
    dom,
    // 直接用 td/th 作为 contentDOM，恢复标准结构，避免 display:contents 打断 IME 组字
    contentDOM: dom,
    update: (newNode: any) => {
      if (newNode.type.name !== node.type.name) return false;
      applyAttrs(newNode);
      return true;
    },
    // 自己在 update 里改 dom 属性，不让 ProseMirror 把属性变化当成外部 DOM 变更
    ignoreMutation: (mutation: { type: string; target: Node }) => {
      if (mutation.type === "attributes" && mutation.target === dom) {
        return true;
      }
      return false;
    },
  };
};

const tableCellNodeViewPlugin = $prose(
  () =>
    new Plugin({
      props: {
        nodeViews: {
          table_cell: (node) => createCellNodeView("td", node),
          table_header: (node) => createCellNodeView("th", node),
        },
      },
    }),
);

const markdownSearchPlugin = $prose(() => createMarkdownSearchPlugin());
const markdownSearchController =
  createMarkdownSearchController(getCurrentPmView);

const shouldShowWelcomePlaceholder = (): boolean => {
  const tab = docStore.activeTab;
  if (!tab || !tab.showWelcomePlaceholder || isReadOnly.value) {
    return false;
  }
  return isBlankMarkdown(docStore.activeContent);
};

// 核心插件 1：空文档占位 + 组字期间首行 H1 视觉保持（消除组字与上屏之间的样式跳变）
const placeholderPlugin = $prose(
  () =>
    new Plugin({
      props: {
        decorations(state) {
          void docStore.activeContentVersion;

          if (state.doc.childCount !== 1) {
            return DecorationSet.empty;
          }

          const firstNode = state.doc.child(0);
          if (!firstNode) {
            return DecorationSet.empty;
          }

          const tab = docStore.activeTab;
          const isEditableTab = Boolean(tab && !isReadOnly.value);

          // 场景 A：空文档首行段落正在中文输入法组字中 -> 保持 H1 视觉样式，不改真实 DOM 节点
          if (
            isEditableTab &&
            isComposingIme &&
            firstNode.type.name === "paragraph"
          ) {
            return DecorationSet.create(state.doc, [
              Decoration.node(0, firstNode.nodeSize, {
                class: "finch-composing-h1",
              }),
            ]);
          }

          // 场景 B：空文档欢迎占位提示（场景 1）
          if (!shouldShowWelcomePlaceholder() || firstNode.content.size !== 0) {
            return DecorationSet.empty;
          }

          return DecorationSet.create(state.doc, [
            Decoration.node(0, firstNode.nodeSize, {
              class: "finch-placeholder finch-placeholder-title",
              "data-placeholder": t("editor.welcomeTitle"),
            }),
          ]);
        },
      },
    }),
);

// 核心插件 2：组字期间不改写节点类型防首字母重复；组字结束后转 H1 并同步三端；单行 H1 删空还原空段落
const autoHeadingPlugin = $prose(
  () =>
    new Plugin({
      props: {
        handleDOMEvents: {
          compositionstart(view) {
            isComposingIme = true;
            // 只在非表格、且确实是单块首行段落场景下刷新 H1 视觉装饰器；
            // 表格单元格内组字时不能 dispatch，否则会打断中文输入法组字。
            const { doc, selection } = view.state;
            let inTable = false;
            for (let d = selection.$from.depth; d > 0; d--) {
              if (selection.$from.node(d).type.name === "table") {
                inTable = true;
                break;
              }
            }
            if (
              !inTable &&
              doc.childCount === 1 &&
              doc.child(0)?.type.name === "paragraph"
            ) {
              view.dispatch(view.state.tr.setMeta("finch-ime-refresh", true));
            }
            return false;
          },
          compositionend(view) {
            isComposingIme = false;
            const targetTabId = docStore.activeTabId;
            requestAnimationFrame(() => {
              if (
                view.isDestroyed ||
                isComposingIme ||
                !targetTabId ||
                docStore.activeTabId !== targetTabId
              ) {
                return;
              }
              const firstNode = view.state.doc.child(0);
              if (
                view.state.doc.childCount === 1 &&
                firstNode &&
                firstNode.type.name === "paragraph" &&
                firstNode.content.size > 0
              ) {
                const headingType = view.state.schema.nodes.heading;
                if (headingType) {
                  const headingText = firstNode.textContent ?? "";
                  view.dispatch(
                    view.state.tr
                      .setNodeMarkup(0, headingType, { level: 1 })
                      .setMeta("addToHistory", false),
                  );

                  if (headingText.length > 0) {
                    const nextMarkdown =
                      headingText.length > 0
                        ? `# ${headingText.replace(/^#+\s*/, "")}`
                        : "";
                    const cleanSynced = sanitizeForStore(nextMarkdown);
                    protectH1Until = Date.now() + 400;
                    syncedNormalizedMarkdown = cleanSynced;
                    docStore.updateActiveContent(nextMarkdown, "markdown");
                  }
                  return;
                }
              }
              if (!view.isDestroyed) {
                view.dispatch(view.state.tr.setMeta("finch-ime-refresh", true));
              }
            });
            return false;
          },
        },
      },
      appendTransaction(transactions, oldState, newState) {
        const docChanged = transactions.some((tr) => tr.docChanged);
        if (!docChanged) return null;

        const tab = docStore.activeTab;
        const isEditableTab = Boolean(tab && !isReadOnly.value);

        // 场景 3：可编辑标签且只有一行，最后一个字符被删空时，直接恢复空段落并同步空态
        if (isEditableTab && newState.doc.childCount === 1) {
          const oldFirstNode = oldState.doc.child(0);
          const firstNode = newState.doc.child(0);
          const wasNonEmpty = Boolean(
            oldFirstNode && oldFirstNode.content.size > 0,
          );
          const isNowEmpty = Boolean(firstNode && firstNode.content.size === 0);
          if (wasNonEmpty && isNowEmpty) {
            const paragraphType = newState.schema.nodes.paragraph;
            if (paragraphType) {
              const emptyParagraph =
                paragraphType.createAndFill() ?? paragraphType.create();
              const tr = newState.tr.replaceWith(
                0,
                newState.doc.content.size,
                emptyParagraph,
              );

              if (docStore.activeContent !== "") {
                syncedNormalizedMarkdown = "";
                docStore.updateActiveContent("", "markdown");
              }

              return tr
                .setMeta("addToHistory", false)
                .setMeta("finch-placeholder-refresh", true);
            }
          }
        }

        // 输入法正在组字时绝对不转换节点类型，避免首字母重复（如 xin -> xxin）
        if (isComposingIme) return null;
        if (
          transactions.some((tr) => tr.docChanged && tr.getMeta("composition"))
        ) {
          return null;
        }

        // 场景 2（非组字输入，如英文/粘贴）：首行空段落变成有内容段落后转 H1
        if (
          oldState.doc.childCount === 1 &&
          oldState.doc.child(0).content.size === 0
        ) {
          const firstNode = newState.doc.child(0);
          if (
            firstNode.type.name === "paragraph" &&
            firstNode.content.size > 0
          ) {
            const headingType = newState.schema.nodes.heading;
            if (headingType) {
              return newState.tr.setNodeMarkup(0, headingType, {
                level: 1,
              });
            }
          }
        }
        return null;
      },
    }),
);

// ================= 专注模式（当前顶层块高亮）插件 =================
const focusModePlugin = $prose(
  () =>
    new Plugin({
      props: {
        decorations(state) {
          if (!settingsStore.isFocusMode || isSourceMode.value) {
            return DecorationSet.empty;
          }

          const { $from } = state.selection;
          if ($from.depth < 1) {
            return DecorationSet.empty;
          }

          const blockIndex = Math.max(
            0,
            Math.min($from.index(0), state.doc.childCount - 1),
          );

          let blockPos = 0;
          for (let i = 0; i < blockIndex; i++) {
            blockPos += state.doc.child(i).nodeSize;
          }

          const targetNode = state.doc.child(blockIndex);
          if (!targetNode) {
            return DecorationSet.empty;
          }

          return DecorationSet.create(state.doc, [
            Decoration.node(blockPos, blockPos + targetNode.nodeSize, {
              class: "finch-focus-block",
            }),
          ]);
        },
      },
    }),
);

// ================= 只读模式防改插件 =================
let lastReadOnlyToastAt = 0;

const notifyReadOnlyBlocked = () => {
  const now = Date.now();
  if (now - lastReadOnlyToastAt > 1200) {
    lastReadOnlyToastAt = now;
    emitToast(t("editor.readOnlyModeToast"));
  }
};

const readOnlyGuardPlugin = $prose(
  () =>
    new Plugin({
      props: {
        handleDOMEvents: {
          beforeinput(_view, event) {
            if (!isReadOnly.value) return false;
            const inputEvent = event as InputEvent;
            if (
              inputEvent.inputType === "historyUndo" ||
              inputEvent.inputType === "historyRedo"
            ) {
              event.preventDefault();
              notifyReadOnlyBlocked();
              return true;
            }
            if (
              (inputEvent.inputType &&
                inputEvent.inputType.startsWith("insert")) ||
              inputEvent.inputType?.startsWith("delete") ||
              inputEvent.inputType?.startsWith("format")
            ) {
              event.preventDefault();
              notifyReadOnlyBlocked();
              return true;
            }
            return false;
          },
          paste(_view, event) {
            if (!isReadOnly.value) return false;
            event.preventDefault();
            notifyReadOnlyBlocked();
            return true;
          },
          cut(_view, event) {
            if (!isReadOnly.value) return false;
            event.preventDefault();
            notifyReadOnlyBlocked();
            return true;
          },
          drop(_view, event) {
            if (!isReadOnly.value) return false;
            event.preventDefault();
            notifyReadOnlyBlocked();
            return true;
          },
        },
      },
      filterTransaction(tr) {
        if (isReadOnly.value && tr.docChanged) {
          return false;
        }
        return true;
      },
    }),
);

// ============================================================================
// 分区 8：位置记忆与打字机滚动
// ============================================================================

// 链接点击插件：Cmd/Ctrl+Click 在 ProseMirror 内部拦截，阻止默认的段落选中
const EXTERNAL_LINK_PROTOCOL_RE = /^(https?:|mailto:)/i;
const linkClickPlugin = $prose(
  () =>
    new Plugin({
      props: {
        handleDOMEvents: {
          mousedown(_view, event) {
            const me = event as MouseEvent;
            if (me.button !== 0) return false;
            if (!(me.ctrlKey || me.metaKey)) return false;
            if (isReadOnly.value || isSourceMode.value) return false;

            const target = me.target as Element | null;
            if (!target) return false;

            const linkEl = target.closest("a") as HTMLAnchorElement | null;
            if (!linkEl) return false;

            const href = (linkEl.getAttribute("href") ?? "").trim();
            if (!href) return false;
            if (!EXTERNAL_LINK_PROTOCOL_RE.test(href)) return false;

            me.preventDefault();
            me.stopPropagation();

            return true;
          },
        },
      },
    }),
);

const findScrollContainer = (): HTMLElement | null => {
  if (!editorRef.value) return null;
  const byClass = editorRef.value.closest(
    ".overflow-y-auto, .overflow-auto",
  ) as HTMLElement | null;
  if (byClass) return byClass;

  let cur: HTMLElement | null = editorRef.value.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const style = window.getComputedStyle(cur);
    if (
      (style.overflowY === "auto" || style.overflowY === "scroll") &&
      cur.scrollHeight > cur.clientHeight
    ) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
};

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

const saveMarkdownPosition = (tabId: string | null = currentTabId) => {
  if (!tabId || !crepeInstance) return;
  const scroller = scrollContainer ?? findScrollContainer();

  docStore.saveScrollState(tabId, "markdown", captureScrollRatio(scroller));

  try {
    crepeInstance.editor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const pmPos = view.state.selection.from;
      const cursorState = createCursorStateFromPm(view.state.doc, pmPos);
      docStore.saveCursorState(tabId, cursorState);
    });
  } catch {
    // 编辑器尚未就绪时安全跳过
  }
};

const handleScroll = () => {
  if (isRestoringPosition || isSourceMode.value) return;
  markUserScrollYield();
  saveMarkdownPosition(currentTabId);
};

const applyTypewriterScroll = (force = false) => {
  if (!settingsStore.isTypewriterMode || isSourceMode.value) return;
  if (!force && userScrolledRecently) return;
  if (!crepeInstance) return;

  const scroller = scrollContainer ?? findScrollContainer();
  if (!scroller) return;

  crepeInstance.editor.action((ctx) => {
    const view = ctx.get(editorViewCtx);
    const coords = view.coordsAtPos(view.state.selection.from);
    if (!coords) return;

    const rect = scroller.getBoundingClientRect();
    const targetY = rect.top + rect.height * 0.42;
    const delta = coords.top - targetY;

    if (Math.abs(delta) > 4) {
      scroller.scrollTop += delta;
    }
  });
};

const createSafeTextSelection = (doc: any, pos: number) => {
  const maxPos = Math.max(0, doc.content.size);
  const clamped = Math.max(0, Math.min(pos, maxPos));
  try {
    const resolved = doc.resolve(clamped);
    if (resolved.parent.inlineContent) {
      return TextSelection.create(doc, clamped);
    }
    return TextSelection.near(resolved);
  } catch {
    return TextSelection.atStart(doc);
  }
};

// 找到文档中第一个 textblock 节点的内容起始位置（用于 cursorState 为 null 时的默认光标定位）
// 找不到时返回 null
const findFirstTextblockStartPos = (doc: any): number | null => {
  let found: number | null = null;
  doc.descendants((node: any, pos: number) => {
    if (found !== null) return false;
    if (node.isTextblock) {
      found = pos + 1;
      return false;
    }
    return true;
  });
  return found;
};

const restoreMarkdownSelectionAndFocus = async (
  tabId: string,
  shouldFocus = true,
) => {
  await nextTick();
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  if (!crepeInstance || docStore.activeTabId !== tabId || isSourceMode.value) {
    isRestoringPosition = false;
    return;
  }

  const cursorState = docStore.getCursorState(tabId);
  const savedScroll = docStore.getScrollState(tabId, "markdown");
  const scroller = scrollContainer ?? findScrollContainer();

  isRestoringPosition = true;
  try {
    crepeInstance.editor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      let targetPos = view.state.selection.from;

      if (cursorState) {
        const mappedPmPos = resolveCursorStateToPm(view.state.doc, cursorState);
        const clampedPos = Math.max(
          0,
          Math.min(mappedPmPos, view.state.doc.content.size),
        );
        targetPos = clampedPos;
        try {
          const selection = createSafeTextSelection(view.state.doc, clampedPos);
          view.dispatch(
            view.state.tr
              .setSelection(selection)
              .setMeta("addToHistory", false),
          );
        } catch {
          try {
            const fallback = TextSelection.near(
              view.state.doc.resolve(clampedPos),
            );
            view.dispatch(
              view.state.tr
                .setSelection(fallback)
                .setMeta("addToHistory", false),
            );
          } catch {
            // 极端节点下安全跳过
          }
        }
      } else {
        // cursorState 为 null（首次打开 / 关闭标签后重开等）：
        // 主动定位到文档开头第一个 textblock，避免 replaceAll 后默认 selection
        // 落在文档末尾的图片 block 上形成 NodeSelection（导致图片被"选中"描边）
        const firstTextblockPos = findFirstTextblockStartPos(view.state.doc);
        if (firstTextblockPos !== null) {
          targetPos = firstTextblockPos;
          try {
            const selection = TextSelection.near(
              view.state.doc.resolve(firstTextblockPos),
            );
            view.dispatch(
              view.state.tr
                .setSelection(selection)
                .setMeta("addToHistory", false),
            );
          } catch {
            // 极端节点下安全跳过
          }
        }
      }

      if (scroller) {
        const coords = view.coordsAtPos(targetPos);
        const rect = scroller.getBoundingClientRect();
        if (coords && rect.height > 0 && cursorState) {
          const topInContent = coords.top - rect.top + scroller.scrollTop;
          const bottomInContent = coords.bottom - rect.top + scroller.scrollTop;
          const safeTop = scroller.scrollTop + 32;
          const safeBottom = scroller.scrollTop + rect.height - 32;
          if (topInContent < safeTop || bottomInContent > safeBottom) {
            const desiredTop =
              topInContent -
              0.35 *
                Math.max(0, rect.height - (bottomInContent - topInContent));
            const maxTop = Math.max(0, scroller.scrollHeight - rect.height);
            scroller.scrollTop = Math.max(0, Math.min(maxTop, desiredTop));
          }
        } else if (savedScroll && !settingsStore.isTypewriterMode) {
          applyScrollRatio(scroller, savedScroll);
        }
      }

      if (shouldFocus) {
        view.focus();
      }
    });
  } finally {
    requestAnimationFrame(() => {
      isRestoringPosition = false;
    });
  }
};

const handleMarkdownWindowRefocus = async () => {
  if (!crepeInstance || isSourceMode.value || !currentTabId) return;
  if (isRestoringPosition || isSyncingFromStore) return;
  if (docStore.activeTabId !== currentTabId) return;
  setActiveEditorKind("markdown");
  await restoreMarkdownSelectionAndFocus(currentTabId, true);
};

const syncEditableState = () => {
  if (!crepeInstance) return;
  crepeInstance.setReadonly(isReadOnly.value);
};

const jumpToOutlineCursor = (cursorState: CursorState) => {
  const activeId = docStore.activeTabId ?? currentTabId;
  if (!crepeInstance || !activeId) return;
  if (isSourceMode.value || docStore.activeTab?.isSourceMode) return;

  isRestoringPosition = true;
  try {
    crepeInstance.editor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      if (view.isDestroyed) return;

      const mappedPmPos = resolveCursorStateToPm(view.state.doc, cursorState);
      const clampedPos = Math.max(
        0,
        Math.min(mappedPmPos, view.state.doc.content.size),
      );
      const selection = createSafeTextSelection(view.state.doc, clampedPos);

      view.dispatch(
        view.state.tr.setSelection(selection).setMeta("addToHistory", false),
      );

      const scroller = scrollContainer ?? findScrollContainer();
      const coords = view.coordsAtPos(selection.from);
      if (coords && scroller) {
        const rect = scroller.getBoundingClientRect();
        const topInContent = coords.top - rect.top + scroller.scrollTop;
        const maxTop = Math.max(0, scroller.scrollHeight - rect.height);
        const desiredTop = topInContent - rect.height * 0.25;
        scroller.scrollTop = Math.max(0, Math.min(maxTop, desiredTop));
      }

      if (!isReadOnly.value && !view.hasFocus()) {
        view.focus();
      }
    });
  } finally {
    requestAnimationFrame(() => {
      isRestoringPosition = false;
    });
  }
};

// ============================================================================
// 分区 9：生命周期：初始化
// ============================================================================
onMounted(async () => {
  if (!editorRef.value) return;

  if (!isSourceMode.value) {
    setActiveEditorKind("markdown");
  }
  registerEditorRefocusCallback("markdown", handleMarkdownWindowRefocus);

  scrollContainer = findScrollContainer();
  scrollContainer?.addEventListener("scroll", handleScroll, { passive: true });

  const initialContent = sanitizeForStore(docStore.activeContent);
  syncedNormalizedMarkdown = initialContent;
  currentTabId = docStore.activeTabId;

  try {
    const crepe = new Crepe({
      root: editorRef.value,
      defaultValue: initialContent,
      features: {
        [CrepeFeature.Placeholder]: false,
        [CrepeFeature.Latex]: false,
        // 👇 核心修复：彻底关闭 Crepe 自带的表格增强插件（干掉该死的拖拽手柄）
        [CrepeFeature.Table]: false,
      },
    });

    alerts.plugins.forEach((plugin) => {
      crepe.editor.use(plugin);
    });

    crepe.editor.use(
      createMermaidPlugin({
        t: (key) => t(key),
        isMac: settingsStore.isMac,
      }),
    );

    crepe.editor.use(
      createMathPlugin({
        t: (key) => t(key),
        isMac: settingsStore.isMac,
      }),
    );

    // 挂载自定义插件：自动 H1、占位符、专注模式、只读守卫、表格交互、查找替换高亮、历史状态同步
    crepe.editor
      .use(placeholderPlugin)
      .use(autoHeadingPlugin) // <--- 挂载自动 H1 转换插件
      .use(focusModePlugin)
      .use(readOnlyGuardPlugin)
      .use(tableInteractionPlugin)
      .use(tableCellNodeViewPlugin)
      .use(markdownSearchPlugin)
      .use(historyObserverPlugin)
      .use(createFootnotesPlugin())
      .use(createCodeBlockPlugin())
      .use(createTaskListPlugin())
      .use(createStackListPlugin())
      .use(createBlockDragHandlePlugin({ getIsMac: () => settingsStore.isMac }))
      .use(createHtmlPlugin())
      .use(createRtlDirectionPlugin())
      .use(linkClickPlugin);

    crepe.on((listener) => {
      listener.markdownUpdated((_, markdown) => {
        requestAnimationFrame(() => syncDomImagesForWebview());
        if (isSyncingFromStore) return;
        if (!currentTabId || docStore.activeTabId !== currentTabId) return;

        const rawMarkdown = applyExtensionAntiEscape(markdown ?? "");
        const nextMarkdown = /^#+\s*$/.test(rawMarkdown.trim())
          ? ""
          : rawMarkdown;
        syncedNormalizedMarkdown = sanitizeForStore(nextMarkdown);

        let isFirstNodeStillH1 = false;
        if (Date.now() < protectH1Until && crepeInstance) {
          try {
            crepeInstance.editor.action((ctx) => {
              const view = ctx.get(editorViewCtx);
              const firstNode = view.state.doc.child(0);
              isFirstNodeStillH1 = Boolean(
                firstNode &&
                firstNode.type.name === "heading" &&
                firstNode.attrs?.level === 1,
              );
            });
          } catch {
            isFirstNodeStillH1 = false;
          }
        }

        const isDowngradingProtectedH1 =
          Date.now() < protectH1Until &&
          isFirstNodeStillH1 &&
          docStore.activeContent.startsWith("# ") &&
          !nextMarkdown.trimStart().startsWith("#");

        if (
          !isDowngradingProtectedH1 &&
          nextMarkdown !== docStore.activeContent
        ) {
          docStore.updateActiveContent(nextMarkdown, "markdown");
          emitMarkdownHistoryState();
        }

        if (!isRestoringPosition) {
          userScrolledRecently = false;
          saveMarkdownPosition(currentTabId);
          requestAnimationFrame(() => applyTypewriterScroll(false));
        }
      });
    });

    syncAlertsTheme();
    await crepe.create();

    // patch table_cell / table_header 的 toDOM：把 alignment 输出为内联 style。
    // 原 toDOM 不输出 alignment，导致节点重建瞬间无内联对齐样式 → CSS 兜底为左 →
    // 非左对齐列闪烁一下再被 decoration 加回来。patch 后 toDOM 自带 style，
    // 重建即带对齐，不用 decoration 也不闪。
    crepe.editor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const schema = view.state.schema;
      const cellTypes = [schema.nodes.table_cell, schema.nodes.table_header];
      for (const type of cellTypes) {
        if (!type) continue;
        const spec = type.spec as any;
        if (typeof spec.toDOM === "function" && !spec.__finchAlignPatched) {
          const origToDOM = spec.toDOM;
          spec.toDOM = (node: any) => {
            const res = origToDOM(node);
            if (Array.isArray(res)) {
              const [tag, attrs, ...rest] = res;
              const align = node.attrs?.alignment;
              if (align && align !== "left") {
                const newAttrs = { ...(attrs || {}) };
                const existingStyle = String(newAttrs.style || "");
                const styleParts = existingStyle
                  .split(";")
                  .map((s) => s.trim())
                  .filter(
                    (s) => s && !s.toLowerCase().startsWith("text-align"),
                  );
                styleParts.push(`text-align: ${align}`);
                newAttrs.style = styleParts.join("; ");
                return [tag, newAttrs, ...rest];
              }
            }
            return res;
          };
          spec.__finchAlignPatched = true;
        }
      }
    });

    syncImageEditorEnhancements();
    startImageDomObserver();

    detachSelectionToolbar?.();
    detachSelectionToolbar = attachSelectionToolBar({
      rootEl: editorRef.value,
      getView: () => getCurrentPmView(),
      translate: (key) => t(key),
      isReadonly: () => isReadOnly.value,
      icons: {
        bold: TextBoldIcon as unknown as any,
        italic: TextItalicIcon as unknown as any,
        strikethrough: TextStrikethroughIcon as unknown as any,
        link: LinkIcon as unknown as any,
        inlineCode: InlineCodeIcon as unknown as any,
        clearFormatting: ClearFormattingIcon as unknown as any,
      },
    });

    const handleDocumentPathChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ tabId?: string }>).detail;
      if (!detail?.tabId || detail.tabId !== currentTabId) return;
      resetImageTranscodeSessionState();
      clearDomImageTranscodeMarkersForPathChange();
      // 清除标记后立即同步刷新一次，避免中间留出失效窗口
      syncImageEditorEnhancements();
      requestAnimationFrame(() => {
        syncImageEditorEnhancements();
      });
    };

    window.addEventListener(
      "finchmark:document-path-changed",
      handleDocumentPathChanged,
    );

    const rootEl = editorRef.value;

    detachImageHoverListeners?.();
    detachImageHoverListeners = attachEditorImageHover(rootEl);

    const prevDetach = detachImageHoverListeners;
    detachImageHoverListeners = () => {
      window.removeEventListener(
        "finchmark:document-path-changed",
        handleDocumentPathChanged,
      );
      prevDetach();
    };

    registerToolbarEditorBridge({
      getView: () => {
        if (!crepeInstance) return null;
        let currentView: EditorView | null = null;
        crepeInstance.editor.action((ctx) => {
          currentView = ctx.get(editorViewCtx);
        });
        return currentView;
      },
      runMilkdownAction: (fn) => {
        if (!crepeInstance) return false;
        crepeInstance.editor.action(fn);
        return true;
      },
      isEditableVisualMode: () => !isSourceMode.value && !isReadOnly.value,
      clipboardActions: {
        cut: () => exposedActions.cut(),
        copy: () => exposedActions.copy(),
        paste: () => exposedActions.paste(),
        pasteAsPlainText: () => exposedActions.pasteAsPlainText(),
      },
    });

    crepeInstance = crepe;
    syncEditableState();

    // 👇 核心修复：动态注入 CSS，隐藏 Milkdown 新建按钮及表格拖拽手柄
    const styleId = "finch-disable-table-handles";
    if (!document.getElementById(styleId)) {
      const styleEl = document.createElement("style");
      styleEl.id = styleId;
      styleEl.innerHTML = `
        /* 仅隐藏 Milkdown 块级操作中的新建按钮 */
        .milkdown-block-handle .operation-item:has(svg path[d^="M18 13H13V18"]) {
            display: none !important;
        }

        /* 隐藏 Milkdown 表格的拖拽手柄 */
        .milkdown-table-block .handle,
        .milkdown-table-block [class*="handle"],
        .milkdown-table-block .ProseMirror-widget {
            display: none !important;
            pointer-events: none !important;
            visibility: hidden !important;
        }
    `;
      document.head.appendChild(styleEl);
    }

    const handleTauriDropImages = async (event: Event) => {
      if (isReadOnly.value || isSourceMode.value) return;
      const detail = (event as CustomEvent<{ paths?: string[] }>).detail;
      const paths = Array.isArray(detail?.paths) ? detail.paths : [];
      if (paths.length === 0) return;

      const activeTab = docStore.activeTab;
      if (!activeTab) return;

      const { validateLocalImageFile, prepareImageInsertion } =
        await import("../services/imageService.ts");

      const insertedItems: Array<{
        src: string;
        alt: string;
        title: string;
      }> = [];
      const preparedMetaList: PreparedImageInsertion[] = [];
      let skippedCount = 0;
      let currentMd = docStore.activeContent;

      for (const rawPath of paths) {
        const cleanPath = rawPath.trim();
        if (!cleanPath) continue;

        const checked = await validateLocalImageFile(cleanPath);
        if (!checked.ok || !checked.meta) {
          skippedCount++;
          continue;
        }

        const prepared = await prepareImageInsertion({
          meta: checked.meta,
          filePath: activeTab.filePath,
          fileName: activeTab.fileName,
          markdownContent: currentMd,
          draftCacheId: activeTab.cacheId || activeTab.id,
        });

        if (!prepared) {
          skippedCount++;
          continue;
        }

        if (
          prepared.isDraftCache &&
          prepared.draftCacheId &&
          !activeTab.cacheId
        ) {
          activeTab.cacheId = prepared.draftCacheId;
        }

        insertedItems.push({
          src: prepared.markdownPath,
          alt: prepared.markdownAlt,
          title: "",
        });
        preparedMetaList.push(prepared);
        if (prepared.markdownSnippet) {
          currentMd = `${currentMd}\n\n${prepared.markdownSnippet}`;
        }
      }

      if (skippedCount > 0) {
        emitToast(
          t("editor.imagePartialSkipped", {
            inserted: insertedItems.length,
            skipped: skippedCount,
          }),
        );
      }

      const view = getCurrentPmView();
      if (!view || view.isDestroyed || insertedItems.length === 0) return;

      if (insertImageNodesAtCursorRule(view, insertedItems)) {
        emitMarkdownHistoryState();
        window.dispatchEvent(
          new CustomEvent("finchmark:images-inserted", {
            detail: {
              items: preparedMetaList,
              filePath: activeTab.filePath,
            },
          }),
        );
        requestAnimationFrame(() => {
          syncImageEditorEnhancements();
        });
      }
    };

    window.addEventListener(
      "finchmark:tauri-drop-images",
      handleTauriDropImages,
    );
    window.addEventListener("finchmark:insert-emoji", handleInsertEmojiEvent);
    window.addEventListener(
      "finchmark:request-emoji-context",
      handleRequestEmojiContext,
    );
    (
      window as unknown as { __finchCleanupTauriDropImages?: () => void }
    ).__finchCleanupTauriDropImages = () => {
      window.removeEventListener(
        "finchmark:tauri-drop-images",
        handleTauriDropImages,
      );
    };

    document.addEventListener("copy", handleClipboardCopyOrCutEvent, true);
    document.addEventListener("cut", handleClipboardCopyOrCutEvent, true);

    emitMarkdownHistoryState();
    registerMarkdownOutlineJump(jumpToOutlineCursor);
    registerHtmlExportViewGetter(getCurrentPmView);

    const latestContent = sanitizeForStore(docStore.activeContent);
    if (latestContent !== syncedNormalizedMarkdown) {
      syncedNormalizedMarkdown = latestContent;
      isSyncingFromStore = true;
      crepe.editor.action(replaceAll(latestContent));
      syncDomImagesForWebview();
      syncImageHeightFallback();
      syncImageRoundedCorners();
      if (isBlankMarkdown(latestContent)) {
        refreshPlaceholderDecoration();
      }
      isSyncingFromStore = false;
    }

    // 等待 Vue 完成当前轮次的 DOM 更新
    await nextTick();

    // 通知上层：Milkdown 已经创建，可以显示主窗口
    reportReady();

    // 光标和滚动位置恢复不阻塞窗口显示
    if (currentTabId && !isSourceMode.value) {
      void restoreMarkdownSelectionAndFocus(currentTabId, true);
    }
  } catch (error) {
    console.error("可视化编辑器初始化失败:", error);

    // 即使编辑器初始化失败，也不能让整个软件一直隐藏
    reportReady();
  }
});

// ============================================================================
// 分区 10：生命周期：响应式监听
// ============================================================================
watch(
  () => docStore.activeContent,
  (newContent) => {
    console.log("[watch-activeContent]", {
      writer: docStore.activeContentLastWriter,
      willReplaceAll: docStore.activeContentLastWriter !== "markdown",
    });

    const clean = sanitizeForStore(newContent);

    if (clean === syncedNormalizedMarkdown) {
      if (crepeInstance && isBlankMarkdown(clean)) {
        refreshPlaceholderDecoration();
      }
      return;
    }

    // 若内容来自当前可视化编辑器自身修改，只同步记录与刷新占位，不整篇 replaceAll 跳顶
    if (docStore.activeContentLastWriter === "markdown") {
      syncedNormalizedMarkdown = clean;
      if (crepeInstance && isBlankMarkdown(clean)) {
        refreshPlaceholderDecoration();
      }
      return;
    }

    // 源码模式下：不更新 syncedNormalizedMarkdown，也不 replaceAll 后台 PM。
    // 源码内容变化只通过 store 单向同步；切回可视化时由 watch(isSourceMode) 一次性 replaceAll。
    // 若此处也更新 syncedNormalizedMarkdown，切回可视化时会出现 latest === syncedNormalizedMarkdown，
    // 从而跳过 replaceAll → PM 内容不同步。
    if (isSourceMode.value) {
      return;
    }

    syncedNormalizedMarkdown = clean;
    if (!crepeInstance) return;

    isSyncingFromStore = true;
    isRestoringPosition = true;
    resetImageTranscodeSessionState();
    clearDomImageTranscodeMarkersForPathChange();
    try {
      crepeInstance.editor.action(replaceAll(clean));
      syncEditableState();
      syncDomImagesForWebview();
      syncImageHeightFallback();
      syncImageRoundedCorners();
      refreshPlaceholderDecoration();

      // replaceAll 后 ProseMirror 的默认 selection 会落到文档末尾，
      // 若末尾是图片 block 会形成 NodeSelection（图片被"选中"描边）。
      // 立刻根据 cursorState 或文档开头第一个 textblock 恢复 selection，
      // 覆盖"复用空白 tab 打开文档"等不走 watch(activeTabId) 的路径。
      const activeTabId = docStore.activeTabId;
      if (activeTabId) {
        const view = getCurrentPmView();
        if (view && !view.isDestroyed) {
          const cs = docStore.getCursorState(activeTabId);
          let targetPos: number | null = null;
          let useCursor = false;
          if (cs) {
            const mapped = resolveCursorStateToPm(view.state.doc, cs);
            targetPos = Math.max(
              0,
              Math.min(mapped, view.state.doc.content.size),
            );
            useCursor = true;
          } else {
            targetPos = findFirstTextblockStartPos(view.state.doc);
          }
          if (targetPos !== null) {
            try {
              const sel = useCursor
                ? createSafeTextSelection(view.state.doc, targetPos)
                : TextSelection.near(view.state.doc.resolve(targetPos));
              view.dispatch(
                view.state.tr.setSelection(sel).setMeta("addToHistory", false),
              );
            } catch {
              // 兜底跳过
            }
          }
        }
      }
    } finally {
      requestAnimationFrame(() => {
        isSyncingFromStore = false;
        isRestoringPosition = false;
        syncImageEditorEnhancements();
        if (isBlankMarkdown(clean)) {
          refreshPlaceholderDecoration();
        }
      });
    }
  },
);

watch(
  () => docStore.activeTabId,
  async (newTabId, oldTabId) => {
    // 离开前：保存旧 tab 的搜索定位（无匹配/无搜索词时不保存）
    if (oldTabId) {
      const prevIdx = markdownSearchController.getCurrentIndex();
      if (prevIdx >= 0) {
        lastSearchIndexByTab.set(oldTabId, prevIdx);
      } else {
        lastSearchIndexByTab.delete(oldTabId);
      }
    }

    if (oldTabId && !isSourceMode.value) {
      saveMarkdownPosition(oldTabId);
    }
    resetImageTranscodeSessionState();
    isRestoringPosition = true;
    currentTabId = newTabId;
    syncEditableState();

    if (newTabId && crepeInstance) {
      const targetContent = sanitizeForStore(docStore.activeContent);
      syncedNormalizedMarkdown = targetContent;
      isSyncingFromStore = true;
      try {
        crepeInstance.editor.action(replaceAll(targetContent));
        // 同步补全图片 src / height，避免 replaceAll 后第一帧按最大宽度渲染导致闪烁
        syncDomImagesForWebview();
        syncImageHeightFallback();
        syncImageRoundedCorners();
        refreshPlaceholderDecoration();
        // 恢复新 tab 的搜索定位（无记忆 → 第 1 个）；高亮行/高亮词由 plugin 的 decorations 自动跟上
        markdownSearchController.setIndex(
          lastSearchIndexByTab.get(newTabId) ?? 0,
        );
        // 计数和箭头 disabled 状态依赖 onStats 回调，这里主动触发一次让它们同步
        markdownSearchController.refreshStats();
      } finally {
        requestAnimationFrame(() => {
          isSyncingFromStore = false;
          if (isBlankMarkdown(targetContent)) {
            refreshPlaceholderDecoration();
          }
        });
      }
    } else if (crepeInstance) {
      refreshPlaceholderDecoration();
    }

    if (newTabId && !isSourceMode.value) {
      await restoreMarkdownSelectionAndFocus(newTabId, true);
      emitMarkdownHistoryState();
    } else {
      isRestoringPosition = false;
      emitMarkdownHistoryState();
    }
  },
  {
    flush: "sync",
  },
);

watch(
  isSourceMode,
  async (nowSource, wasSource) => {
    if (!wasSource && nowSource && currentTabId) {
      saveMarkdownPosition(currentTabId);
      setActiveEditorKind("source");
      return;
    }

    if (wasSource && !nowSource && currentTabId) {
      registerMarkdownOutlineJump(jumpToOutlineCursor);
      setActiveEditorKind("markdown");
      syncEditableState();
      const rawLatest = docStore.activeContent ?? "";
      const latest = sanitizeForStore(rawLatest);

      // 关键修复：源码视图期间若内容未变化，跳过 replaceAll，
      // 避免重建 ProseMirror 文档导致 Mermaid widget 被销毁重建、
      // 以及多个 mermaid 块并发 mermaid.render 引发渲染失败。
      if (crepeInstance && latest === syncedNormalizedMarkdown) {
        refreshPlaceholderDecoration();
        emitMarkdownHistoryState();
        await restoreMarkdownSelectionAndFocus(currentTabId, true);
        return;
      }

      syncedNormalizedMarkdown = latest;
      if (crepeInstance) {
        isSyncingFromStore = true;
        isRestoringPosition = true;
        try {
          crepeInstance.editor.action(replaceAll(latest));
          syncDomImagesForWebview();
          syncImageHeightFallback();
          syncImageRoundedCorners();
          refreshPlaceholderDecoration();
        } finally {
          requestAnimationFrame(() => {
            isSyncingFromStore = false;
            isRestoringPosition = false;
            if (isBlankMarkdown(latest)) {
              refreshPlaceholderDecoration();
            }
          });
        }
      }
      await restoreMarkdownSelectionAndFocus(currentTabId, true);
    }
  },
  {
    flush: "sync",
  },
);

watch(isReadOnly, async () => {
  syncEditableState();
  if (!isSourceMode.value) {
    emitMarkdownHistoryState();
  }
  if (currentTabId && !isSourceMode.value) {
    await restoreMarkdownSelectionAndFocus(currentTabId, false);
  }
});

watch(
  () => settingsStore.isFocusMode,
  async () => {
    if (!crepeInstance || isSourceMode.value) return;
    crepeInstance.editor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      view.dispatch(view.state.tr.setMeta("finch-focus-refresh", true));
    });
    if (currentTabId) {
      await restoreMarkdownSelectionAndFocus(currentTabId, false);
    }
  },
);

watch(
  () => settingsStore.isTypewriterMode,
  () => {
    if (isSourceMode.value || !currentTabId) return;
    saveMarkdownPosition(currentTabId);
  },
);

watch(locale, () => {
  syncAlertsTheme();
  refreshPlaceholderDecoration();
  syncUnrenderableImages();
  syncImageCaptionTriggerIcons();
  syncImageCaptionPlaceholders();
});

watch(
  () => props.isDark,
  () => {
    syncAlertsTheme();
  },
);

// ============================================================================
// 分区 11：生命周期：卸载清理
// ============================================================================
onUnmounted(async () => {
  resetImageTranscodeSessionState();
  imageViewportObserver?.disconnect();
  imageViewportObserver = null;
  imageDomObserver?.disconnect();
  imageDomObserver = null;
  editorRef.value
    ?.querySelectorAll(
      ".image-wrapper .operation .milkdown-icon, .image-wrapper .operation .finch-caption-trigger-label",
    )
    .forEach((el) => {
      render(null, el as HTMLElement);
    });
  detachImageHoverListeners?.();
  detachImageHoverListeners = null;
  detachSelectionToolbar?.();
  detachSelectionToolbar = null;
  document.removeEventListener("copy", handleClipboardCopyOrCutEvent, true);
  document.removeEventListener("cut", handleClipboardCopyOrCutEvent, true);
  window.removeEventListener("finchmark:insert-emoji", handleInsertEmojiEvent);
  (
    window as unknown as { __finchCleanupTauriDropImages?: () => void }
  ).__finchCleanupTauriDropImages?.();
  delete (window as unknown as { __finchCleanupTauriDropImages?: () => void })
    .__finchCleanupTauriDropImages;

  registerMarkdownOutlineJump(null);
  registerHtmlExportViewGetter(null);
  registerToolbarEditorBridge(null);
  registerEditorRefocusCallback("markdown", null);

  if (currentTabId && !isSourceMode.value) {
    saveMarkdownPosition(currentTabId);
  }
  if (scrollYieldTimer !== null) {
    window.clearTimeout(scrollYieldTimer);
  }
  scrollContainer?.removeEventListener("scroll", handleScroll);

  alerts.destroy();
  window.removeEventListener(
    "finchmark:request-emoji-context",
    handleRequestEmojiContext,
  );
  if (crepeInstance) {
    await crepeInstance.destroy();
    crepeInstance = null;
  }
});

// ============================================================================
// 分区 12：对外暴露的动作
// ============================================================================
const exposedActions = {
  setSearch: (
    query: FindReplaceQuery,
    onStats?: (stats: SearchMatchStats) => void,
    options?: { jumpToFirst?: boolean },
  ) => {
    // 不再在这里清空 lastSearchIndexByTab：
    // 改由 Editor.vue 在检测到 query 变化时主动调 clearLastSearchIndex()，
    // 避免"关闭搜索框重开"或"切标签但不改词"时无谓清掉所有 tab 的定位记忆
    const scroller = scrollContainer ?? findScrollContainer();
    markdownSearchController.setSearch(query, onStats, {
      ...options,
      scrollContainer: scroller,
    });
  },
  findNext: (onStats?: (stats: SearchMatchStats) => void) => {
    const scroller = scrollContainer ?? findScrollContainer();
    markdownSearchController.findNext(onStats, scroller);
  },
  findPrevious: (onStats?: (stats: SearchMatchStats) => void) => {
    const scroller = scrollContainer ?? findScrollContainer();
    markdownSearchController.findPrevious(onStats, scroller);
  },
  replaceCurrent: (
    replaceText: string,
    query: FindReplaceQuery,
    onStats?: (stats: SearchMatchStats) => void,
  ) => {
    const scroller = scrollContainer ?? findScrollContainer();
    markdownSearchController.replaceCurrent(
      replaceText,
      query,
      onStats,
      scroller,
    );
  },
  replaceAll: (
    replaceText: string,
    query: FindReplaceQuery,
    onStats?: (stats: SearchMatchStats) => void,
  ) => {
    markdownSearchController.replaceAll(replaceText, query, onStats);
  },
  clearSearch: (onStats?: (stats: SearchMatchStats) => void) => {
    markdownSearchController.clearSearch(onStats);
  },
  clearLastSearchIndex: (): void => {
    lastSearchIndexByTab.clear();
  },
  undo: (): boolean => {
    const tabId = docStore.activeTabId;
    if (!tabId || !docStore.activeTab || isReadOnly.value) return false;
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return false;

    const ok = docStore.undoTabHistory(tabId);
    if (ok && docStore.activeTabId === tabId) {
      const targetContent = sanitizeForStore(docStore.tabContents[tabId] ?? "");
      syncedNormalizedMarkdown = targetContent;
      isSyncingFromStore = true;
      try {
        crepeInstance?.editor.action(replaceAll(targetContent));
        refreshPlaceholderDecoration();
      } finally {
        isSyncingFromStore = false;
      }
    }
    emitMarkdownHistoryState();
    return ok;
  },
  redo: (): boolean => {
    const tabId = docStore.activeTabId;
    if (!tabId || !docStore.activeTab || isReadOnly.value) return false;
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return false;

    const ok = docStore.redoTabHistory(tabId);
    if (ok) {
      const targetContent = sanitizeForStore(docStore.activeContent);
      syncedNormalizedMarkdown = targetContent;
      isSyncingFromStore = true;
      try {
        crepeInstance?.editor.action(replaceAll(targetContent));
        refreshPlaceholderDecoration();
      } finally {
        isSyncingFromStore = false;
      }
    }
    emitMarkdownHistoryState();
    return ok;
  },
  getSelectedText: (): string => {
    const view = getCurrentPmView();
    if (!view) return "";
    const { from, to, empty } = view.state.selection;
    if (empty || from >= to) return "";
    return view.state.doc.textBetween(from, to, "\n", "\n");
  },
  cut: async (): Promise<void> => {
    if (isReadOnly.value) return;
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return;
    const { empty } = view.state.selection;
    if (empty) return;
    // 恢复焦点让 document.activeElement 回到编辑器（execCommand 的 capture handler 检查这个）
    view.focus();
    // 同步触发 copy 事件 → 我们的 capture handler 写三份 MIME + 删除选区
    document.execCommand("cut");
    emitMarkdownHistoryState();
  },
  copy: async (): Promise<void> => {
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return;
    const { empty } = view.state.selection;
    if (empty) return;
    view.focus();
    document.execCommand("copy");
  },
  tryPastePureImageUrl: async (): Promise<boolean> => {
    if (isReadOnly.value || isSourceMode.value) return false;
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return false;

    const resolved = await resolvePasteContent({
      preferRichMarkdown: true,
      imageContext: {
        filePath: docStore.activeTab?.filePath ?? null,
        fileName: docStore.activeTab?.fileName ?? "未命名.md",
        markdownContent: docStore.activeContent,
      },
    });
    if (resolved.mode === "empty") return false;

    const trimmedPlain = (resolved.plainText || "").trim();
    const isPureSingleUrl =
      Boolean(trimmedPlain) &&
      !/\r?\n/.test(trimmedPlain) &&
      isSupportedNetworkImageUrl(trimmedPlain);

    if (!isPureSingleUrl) {
      return false;
    }

    const alt = buildNetworkImageAlt(trimmedPlain);
    insertImageNodesAtCursorRule(view, [{ src: trimmedPlain, alt }]);
    emitMarkdownHistoryState();
    return true;
  },
  paste: async (): Promise<void> => {
    if (isReadOnly.value) return;
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return;

    const resolved = await resolvePasteContent({
      preferRichMarkdown: true,
      imageContext: {
        filePath: docStore.activeTab?.filePath ?? null,
        fileName: docStore.activeTab?.fileName ?? "未命名.md",
        markdownContent: docStore.activeContent,
      },
    });
    if (resolved.mode === "empty") return;

    const matrixFromResolved = parseClipboardToTableMatrix(view, {
      plain: resolved.plainText || "",
      markdown: resolved.markdown || "",
      html: resolved.html || "",
    });
    if (matrixFromResolved) {
      if (isCursorInTable(view)) {
        pasteTableMatrixIntoTable(view, matrixFromResolved);
      } else {
        insertTableMatrixAtCursor(view, matrixFromResolved);
      }
      emitMarkdownHistoryState();
      return;
    }

    const trimmedPlain = (resolved.plainText || "").trim();
    if (
      resolved.mode === "markdown" &&
      trimmedPlain &&
      isSupportedNetworkImageUrl(trimmedPlain)
    ) {
      const alt = buildNetworkImageAlt(trimmedPlain);
      insertImageNodesAtCursorRule(view, [{ src: trimmedPlain, alt }]);
      emitMarkdownHistoryState();
      return;
    }

    let targetSlice: Slice | null = null;

    if (resolved.mode === "markdown" && resolved.markdown) {
      const mdSlice = parseMarkdownToSlice(view, resolved.markdown);
      if (mdSlice && mdSlice.content.size > 0) {
        targetSlice = mdSlice;
      }
    }

    if (!targetSlice && resolved.mode === "html" && resolved.html) {
      const container = document.createElement("div");
      container.innerHTML = resolved.html;
      const parsedHtmlSlice: Slice = PmDOMParser.fromSchema(
        view.state.schema,
      ).parseSlice(container);
      if (parsedHtmlSlice.content.size > 0) {
        targetSlice = parsedHtmlSlice;
      }
    }

    if (!targetSlice && resolved.plainText) {
      targetSlice = createPlainTextSlice(view, resolved.plainText);
    }

    if (!targetSlice || targetSlice.content.size === 0) return;

    const tr = view.state.tr
      .replaceSelection(targetSlice)
      .setMeta("addToHistory", true)
      .scrollIntoView();

    view.focus();
    view.dispatch(tr);
    emitMarkdownHistoryState();
  },
  pasteAsPlainText: async (): Promise<void> => {
    if (isReadOnly.value) return;
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return;

    const resolved = await resolvePasteContent({ preferRichMarkdown: false });
    if (resolved.mode === "empty" || !resolved.plainText) return;

    const plainSlice = createPlainTextSlice(view, resolved.plainText);
    if (plainSlice.content.size === 0) return;

    const tr = view.state.tr
      .replaceSelection(plainSlice)
      .setMeta("addToHistory", true)
      .scrollIntoView();

    view.focus();
    view.dispatch(tr);
    emitMarkdownHistoryState();
  },
  deleteSelection: (contextEvent?: MouseEvent | null): void => {
    if (isReadOnly.value) return;
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return;

    const rootEl = editorRef.value ?? view.dom;
    const selectedCells = Array.from(
      rootEl.querySelectorAll("td.selectedCell, th.selectedCell"),
    ) as HTMLElement[];

    if (selectedCells.length > 0) {
      const { doc, schema } = view.state;
      const paragraphType = schema.nodes.paragraph;
      const ranges: Array<{ from: number; to: number; cellNode: any }> = [];

      for (const cellEl of selectedCells) {
        try {
          const insidePos = view.posAtDOM(cellEl, 1);
          const $pos = doc.resolve(
            Math.max(0, Math.min(insidePos, doc.content.size)),
          );
          for (let d = $pos.depth; d > 0; d--) {
            const node = $pos.node(d);
            const name = node.type.name;
            if (
              name === "table_cell" ||
              name === "table_header" ||
              name === "td" ||
              name === "th"
            ) {
              const cellStart = $pos.before(d);
              const cellEnd = cellStart + node.nodeSize;
              ranges.push({
                from: cellStart + 1,
                to: cellEnd - 1,
                cellNode: node,
              });
              break;
            }
          }
        } catch {
          // 忽略无法映射的单元格 DOM
        }
      }

      if (ranges.length > 0) {
        ranges.sort((a, b) => b.from - a.from);
        const tr = view.state.tr;
        let modified = false;

        for (const item of ranges) {
          const safeFrom = Math.max(
            0,
            Math.min(item.from, tr.doc.content.size),
          );
          const safeTo = Math.max(
            safeFrom,
            Math.min(item.to, tr.doc.content.size),
          );
          if (safeFrom < safeTo) {
            if (paragraphType) {
              const emptyPara =
                paragraphType.createAndFill() ?? paragraphType.create();
              tr.replaceWith(safeFrom, safeTo, emptyPara);
            } else {
              tr.delete(safeFrom, safeTo);
            }
            modified = true;
          }
        }

        if (modified) {
          view.dispatch(tr.scrollIntoView());
          emitMarkdownHistoryState();
          return;
        }
      }
    }

    const targetRange = resolveContextMenuDeleteRange(view, contextEvent);
    if (!targetRange) return;
    const from = Math.max(
      0,
      Math.min(targetRange.from, view.state.doc.content.size),
    );
    const to = Math.max(
      from,
      Math.min(targetRange.to, view.state.doc.content.size),
    );
    if (from >= to) return;

    const tr = view.state.tr.delete(from, to).scrollIntoView();
    view.dispatch(tr);
    emitMarkdownHistoryState();
  },
  selectAll: (): void => {
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return;
    const docSize = view.state.doc.content.size;
    if (docSize <= 0) return;
    const selection = TextSelection.create(view.state.doc, 0, docSize);
    view.dispatch(view.state.tr.setSelection(selection));
  },
  insertEmoji: (emoji: string): boolean => {
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return false;
    return insertEmojiIntoPmView(view, emoji);
  },
  insertLocalImage: (payload: {
    src: string;
    alt?: string;
    title?: string;
  }): boolean => {
    if (isReadOnly.value || isSourceMode.value) return false;
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return false;
    const cleanSrc = (payload.src || "").trim().replace(/^<|>$/g, "");
    if (!cleanSrc) return false;
    return insertImageNodesAtCursorRule(view, [
      {
        src: cleanSrc,
        alt: (payload.alt || "").trim() || "图片",
        title: payload.title ?? "",
      },
    ]);
  },
  convertLinkToImage: (payload: {
    anchorEl?: HTMLElement | null;
    url: string;
    alt?: string;
  }): boolean => {
    if (isReadOnly.value || isSourceMode.value) return false;
    const view = getCurrentPmView();
    if (!view || view.isDestroyed) return false;

    const cleanUrl = (payload.url || "").trim().replace(/^<|>$/g, "");
    if (!cleanUrl || !isSupportedNetworkImageUrl(cleanUrl)) return false;

    const imageType = view.state.schema.nodes.image;
    if (!imageType) return false;

    const altText =
      (payload.alt || "").trim() || buildNetworkImageAlt(cleanUrl);
    const imageNode = imageType.create({
      src: cleanUrl,
      alt: altText,
      title: "",
    });

    const tr = view.state.tr;
    let replacedLinkRange = false;

    if (payload.anchorEl && view.dom.contains(payload.anchorEl)) {
      try {
        const startPos = view.posAtDOM(payload.anchorEl, 0);
        const endPos = view.posAtDOM(
          payload.anchorEl,
          payload.anchorEl.childNodes.length,
        );
        const safeFrom = Math.max(0, Math.min(startPos, tr.doc.content.size));
        const safeTo = Math.max(
          safeFrom,
          Math.min(endPos, tr.doc.content.size),
        );
        if (safeFrom < safeTo) {
          tr.replaceWith(safeFrom, safeTo, imageNode);
          replacedLinkRange = true;
        }
      } catch {
        replacedLinkRange = false;
      }
    }

    if (!replacedLinkRange) {
      tr.replaceSelectionWith(imageNode);
    }

    tr.setMeta("addToHistory", true).scrollIntoView();
    view.focus();
    view.dispatch(tr);
    emitMarkdownHistoryState();
    return true;
  },
  getContextMenuState: (contextEvent?: MouseEvent | null) => {
    const view = getCurrentPmView();
    if (!view || view.isDestroyed || !docStore.activeTab) {
      return {
        canUndo: false,
        canRedo: false,
        canCut: false,
        canCopy: false,
        canPaste: false,
        canDelete: false,
        canSelectAll: false,
      };
    }
    const { from, to, empty } = view.state.selection;
    const hasSelection = !empty && from < to;
    const hasDeletableTarget = Boolean(
      resolveContextMenuDeleteRange(view, contextEvent),
    );
    const hasContent = view.state.doc.content.size > 0;
    const editable = !isReadOnly.value;
    const hist = docStore.getTabHistoryAvailability(docStore.activeTabId);
    return {
      canUndo: editable && hist.canUndo,
      canRedo: editable && hist.canRedo,
      canCut: editable && hasSelection,
      canCopy: hasSelection,
      canPaste: editable,
      canDelete: editable && hasDeletableTarget,
      canSelectAll: hasContent,
    };
  },
  focusEditor: () => {
    const view = getCurrentPmView();
    if (view && !isReadOnly.value) {
      view.focus();
    }
  },
  getSpecialImageContext: (contextEvent?: MouseEvent | null) => {
    const rawTarget = contextEvent?.target as HTMLElement | null;
    const img = rawTarget?.closest("img") as HTMLImageElement | null;
    if (!img || !editorRef.value?.contains(img)) {
      return null;
    }

    const candidateSource =
      img.getAttribute("data-raw-src") ||
      img.getAttribute("data-src") ||
      img.getAttribute("src") ||
      img.alt ||
      "";
    const diskPath =
      img.getAttribute("data-disk-path") ||
      resolveLocalDiskImagePath(candidateSource) ||
      "";
    const lookupKey = diskPath || candidateSource;

    if (!isSpecialImageTarget(lookupKey)) {
      return null;
    }

    const spec = resolveImageFormatSpec(lookupKey);
    const allImgs = Array.from(
      editorRef.value.querySelectorAll(
        ".ProseMirror .image-wrapper img, .ProseMirror img",
      ),
    ) as HTMLImageElement[];

    const hasFailedImages = allImgs.some((el) => {
      const key = resolveImageRenderKey(el);
      const wrapperFailed = Boolean(
        el
          .closest(".image-wrapper")
          ?.classList.contains("finch-image-render-failed"),
      );
      return (
        el.getAttribute("data-finch-render-failed") === "1" ||
        wrapperFailed ||
        failedImageSrcSet.has(key) ||
        (el.complete &&
          el.naturalWidth === 0 &&
          Boolean(el.getAttribute("src")))
      );
    });

    const hasSpecialImages = allImgs.some((el) => {
      const src =
        el.getAttribute("data-disk-path") ||
        resolveLocalDiskImagePath(
          el.getAttribute("data-raw-src") ||
            el.getAttribute("data-src") ||
            el.getAttribute("src") ||
            "",
        ) ||
        el.getAttribute("data-raw-src") ||
        el.getAttribute("src") ||
        "";
      return isSpecialImageTarget(src);
    });

    const isAlreadyJpg =
      spec?.canonicalFormat === "jpeg" &&
      !img.getAttribute("data-finch-render-failed");

    return {
      isSpecial: true,
      tier: spec?.tier ?? "tier2",
      targetExtLabel:
        spec?.canonicalFormat === "jpeg"
          ? "JPG"
          : spec?.ext.replace(/^\./, "").toUpperCase() || "",
      sourceDiskPath: diskPath,
      rawSrc: candidateSource,
      canConvertToJpg: !isReadOnly.value && Boolean(diskPath) && !isAlreadyJpg,
      canConvertToPng: !isReadOnly.value && Boolean(diskPath),
      canCompressSingle: !isReadOnly.value && Boolean(diskPath),
      canConvertAllFailed: !isReadOnly.value && hasFailedImages,
      canCompressAll: !isReadOnly.value && hasSpecialImages,
    };
  },
  runSpecialImageAction: async (
    action: SpecialImageMenuAction,
    contextEvent?: MouseEvent | null,
  ): Promise<void> => {
    if (isReadOnly.value) return;
    const tab = docStore.activeTab;
    if (!tab) return;

    const plan = planTargetImageFolder({
      filePath: tab.filePath,
      fileName: tab.fileName,
      markdownContent: docStore.activeContent,
    });

    if (plan.isDraftCache || !plan.absoluteDir) {
      emitToast(t("editor.specialImageNeedSavedDocToast"));
      return;
    }

    const { invoke } = await import("@tauri-apps/api/core");

    const rewriteSingleMarkdownLink = (
      sourceMarkdown: string,
      oldRawSrc: string,
      newFileName: string,
    ): string => {
      const relPrefix = plan.relativeDir.replace(/\/+$/, "");
      const nextRelPath = `${relPrefix}/${newFileName}`;
      const cleanOld = oldRawSrc.trim().replace(/^<|>$/g, "");
      if (!cleanOld) return sourceMarkdown;

      const escapedOld = cleanOld.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const linkRegex = new RegExp(
        `(!\\[[^\\]]*\\]\\()${escapedOld}(\\s+"[^"]*")?(\\))`,
      );
      if (linkRegex.test(sourceMarkdown)) {
        return sourceMarkdown.replace(
          linkRegex,
          (_m, prefix: string, titlePart = "", suffix: string) =>
            `${prefix}${nextRelPath}${titlePart}${suffix}`,
        );
      }

      const oldBase = cleanOld.split(/[?#]/)[0].split(/[/\\]/).pop() || "";
      if (!oldBase) return sourceMarkdown;
      const escapedBase = oldBase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const fallbackRegex = new RegExp(
        `(!\\[[^\\]]*\\]\\()([^)\\s]*/${escapedBase})(\\s+"[^"]*")?(\\))`,
      );
      return sourceMarkdown.replace(
        fallbackRegex,
        (
          _m,
          prefix: string,
          _oldPath: string,
          titlePart = "",
          suffix: string,
        ) => `${prefix}${nextRelPath}${titlePart}${suffix}`,
      );
    };

    const convertOneDiskImage = async (params: {
      sourcePath: string;
      targetFormat: "jpg" | "png" | "auto";
      maxWidth: number | null;
      quality?: number;
    }): Promise<{ fileName: string; filePath: string } | null> => {
      const res = await invoke<{
        fileName?: string;
        file_name?: string;
        filePath?: string;
        file_path?: string;
      }>("convert_special_image_asset", {
        sourcePath: params.sourcePath,
        targetDir: plan.absoluteDir,
        targetFormat: params.targetFormat,
        maxWidth: params.maxWidth,
        quality: params.quality ?? 85,
        preserveOriginal: true,
      });
      const fileName = (res?.fileName ?? res?.file_name ?? "").trim();
      const filePath = (res?.filePath ?? res?.file_path ?? "").trim();
      if (!fileName) return null;
      return { fileName, filePath };
    };

    if (
      action === "convertToJpg" ||
      action === "convertToPng" ||
      action === "compressSingle"
    ) {
      const rawTarget = contextEvent?.target as HTMLElement | null;
      const img = rawTarget?.closest("img") as HTMLImageElement | null;
      const rawSrc =
        img?.getAttribute("data-raw-src") ||
        img?.getAttribute("data-src") ||
        img?.getAttribute("src") ||
        "";
      const diskPath =
        img?.getAttribute("data-disk-path") ||
        resolveLocalDiskImagePath(rawSrc) ||
        "";

      if (!diskPath) {
        emitToast(t("editor.specialImageActionFailedToast"));
        return;
      }

      const targetFormat: "jpg" | "png" | "auto" =
        action === "convertToJpg"
          ? "jpg"
          : action === "convertToPng"
            ? "png"
            : "auto";
      const maxWidth =
        action === "compressSingle" ? MAX_SPECIAL_IMAGE_WIDTH : null;

      try {
        const saved = await convertOneDiskImage({
          sourcePath: diskPath,
          targetFormat,
          maxWidth,
          quality: 85,
        });
        if (!saved) {
          emitToast(t("editor.specialImageActionFailedToast"));
          return;
        }

        const nextMd = rewriteSingleMarkdownLink(
          docStore.activeContent,
          rawSrc,
          saved.fileName,
        );
        if (nextMd !== docStore.activeContent) {
          docStore.updateActiveContent(nextMd, "markdown");
        }

        if (img && saved.filePath) {
          const nextRelPath = `${plan.relativeDir.replace(/\/+$/, "")}/${saved.fileName}`;
          const oldKey = normalizeImageLookupKey(rawSrc);
          const oldBase = extractImageBaseKey(rawSrc);
          if (oldKey) knownImageTipMap.delete(oldKey);
          if (oldBase) knownImageTipMap.delete(`name:${oldBase}`);
          failedImageSrcSet.delete(resolveImageRenderKey(img));
          clearBrokenImageState(img);
          img.setAttribute("data-raw-src", nextRelPath);
          img.removeAttribute("data-src");
          img.setAttribute("data-disk-path", saved.filePath);
          img.setAttribute("data-finch-transcoded", "1");
          img.setAttribute("src", convertFileSrc(saved.filePath));
          window.dispatchEvent(
            new CustomEvent("finchmark:image-hover-hide-now"),
          );
        }

        emitToast(
          t("editor.specialImageSavedToast", { fileName: saved.fileName }),
        );
      } catch {
        emitToast(t("editor.specialImageActionFailedToast"));
      }
      return;
    }

    // 批量处理：转换所有异常图片 / 压缩所有图片（单图隔离、跳过无需处理项、保留原图）
    const root = editorRef.value;
    if (!root) return;

    const allImgs = Array.from(
      root.querySelectorAll(
        ".ProseMirror .image-wrapper img, .ProseMirror img",
      ),
    ) as HTMLImageElement[];

    let converted = 0;
    let skipped = 0;
    let failed = 0;
    let nextMd = docStore.activeContent;

    for (const img of allImgs) {
      const key = resolveImageRenderKey(img);
      const isFailed =
        img.getAttribute("data-finch-render-failed") === "1" ||
        Boolean(
          img
            .closest(".image-wrapper")
            ?.classList.contains("finch-image-render-failed"),
        ) ||
        failedImageSrcSet.has(key) ||
        (img.complete &&
          img.naturalWidth === 0 &&
          Boolean(img.getAttribute("src")));

      const rawSrc =
        img.getAttribute("data-raw-src") ||
        img.getAttribute("data-src") ||
        img.getAttribute("src") ||
        "";
      const diskPath =
        img.getAttribute("data-disk-path") ||
        resolveLocalDiskImagePath(rawSrc) ||
        "";

      if (!diskPath || !isSpecialImageTarget(diskPath)) {
        skipped++;
        continue;
      }

      if (action === "convertAllFailed" && !isFailed) {
        skipped++;
        continue;
      }

      try {
        const saved = await convertOneDiskImage({
          sourcePath: diskPath,
          targetFormat: "auto",
          maxWidth: action === "compressAll" ? MAX_SPECIAL_IMAGE_WIDTH : null,
          quality: 85,
        });
        if (!saved) {
          failed++;
          continue;
        }

        nextMd = rewriteSingleMarkdownLink(nextMd, rawSrc, saved.fileName);
        const nextRelPath = `${plan.relativeDir.replace(/\/+$/, "")}/${saved.fileName}`;
        const oldKey = normalizeImageLookupKey(rawSrc);
        const oldBase = extractImageBaseKey(rawSrc);
        if (oldKey) knownImageTipMap.delete(oldKey);
        if (oldBase) knownImageTipMap.delete(`name:${oldBase}`);
        failedImageSrcSet.delete(resolveImageRenderKey(img));
        clearBrokenImageState(img);
        img.setAttribute("data-raw-src", nextRelPath);
        img.removeAttribute("data-src");
        if (saved.filePath) {
          img.setAttribute("data-disk-path", saved.filePath);
        }
        img.setAttribute("data-finch-transcoded", "1");
        if (saved.filePath) {
          img.setAttribute("src", convertFileSrc(saved.filePath));
        }
        converted++;
      } catch {
        failed++;
      }
    }

    if (nextMd !== docStore.activeContent) {
      docStore.updateActiveContent(nextMd, "markdown");
    }

    emitToast(
      t("editor.specialImageBatchSummaryToast", {
        converted,
        skipped,
        failed,
      }),
    );
  },
};

defineExpose({
  ...exposedActions,
  getEmojiInsertContext,
});
</script>

<style scoped>
/* 图片块整体上下外边距（包含图片本体与下方图注，避免图注与图片被撑开） */
:deep(.ProseMirror .milkdown-image-block) {
  margin-top: 20px;
  margin-bottom: 20px;
}

/* 图片统一克制圆角（缩放时保持稳定弧度，极小图由脚本降级为更小圆角） */
:deep(.ProseMirror .image-wrapper),
:deep(.ProseMirror .image-wrapper .image-container) {
  border-radius: 8px;
}

:deep(.ProseMirror .image-wrapper img),
:deep(.ProseMirror img) {
  border-radius: 8px;
}

/* 视口转码中的轻量占位框：保持高度稳定避免 DOM 抖动 */
:deep(.ProseMirror .image-wrapper.finch-image-transcoding) {
  position: relative !important;
  min-height: 180px;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  background: rgba(128, 128, 128, 0.05);
  border-radius: 8px;
  box-sizing: border-box;
}

:deep(.ProseMirror .image-wrapper .finch-image-center-loading) {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 2;
  padding: 5px 10px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 500;
  color: var(--finch-text-muted);
  background-color: color-mix(in srgb, var(--finch-primary) 8%, transparent);
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
}

/* 无法渲染图片：设定冗余宽高，保证居中提示框与右下角图注按钮均有充足空间 */
:deep(.ProseMirror .image-wrapper.finch-image-render-failed) {
  position: relative !important;
  width: 100% !important;
  min-height: 180px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  background: rgba(128, 128, 128, 0.08);
  border: 1px dashed rgba(128, 128, 128, 0.32);
  border-radius: 8px;
  box-sizing: border-box;
}

:deep(.ProseMirror .image-wrapper.finch-image-render-failed img) {
  opacity: 0;
  width: 100%;
  min-height: 180px;
}

/* 无法渲染图片专属固定居中提示框（与悬停提示框互斥，严格对齐 ImageHoverTip 外观与换行） */
:deep(.ProseMirror .image-wrapper .finch-image-center-error) {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 3;
  width: max-content;
  max-width: min(360px, calc(100% - 48px));
  padding: 6px 12px;
  border-radius: 8px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1.625;
  text-align: left;
  white-space: normal;
  word-break: normal;
  overflow-wrap: break-word;
  color: var(--finch-primary);
  background-color: color-mix(in srgb, var(--finch-primary) 10%, #ffffff);
  border: 1px solid color-mix(in srgb, var(--finch-primary) 20%, transparent);
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
}

:deep(.dark .ProseMirror .image-wrapper .finch-image-center-error),
:deep(.ProseMirror.dark .image-wrapper .finch-image-center-error) {
  color: var(--finch-primary);
  background-color: color-mix(in srgb, var(--finch-primary) 10%, #171717);
  border-color: color-mix(in srgb, var(--finch-primary) 20%, transparent);
}

/* 图注触发胶囊：锚定右下角、自适应宽度向左伸展，仅区分浅色与深色实心底色 */
:deep(.ProseMirror .image-wrapper .operation) {
  top: auto !important;
  right: 10px !important;
  bottom: 10px !important;
  left: auto !important;
  z-index: 2 !important;
  width: auto !important;
  min-width: max-content !important;
  max-width: none !important;
  overflow: visible !important;
  background: transparent !important;
  background-color: transparent !important;
  border: none !important;
  box-shadow: none !important;
  padding: 0 !important;
  user-select: none !important;
  -webkit-user-select: none !important;
}

:deep(.ProseMirror .image-wrapper .operation),
:deep(.ProseMirror .image-wrapper .operation *),
:deep(.ProseMirror .image-wrapper .operation ::selection),
:deep(.ProseMirror .image-wrapper .operation *::selection) {
  background-color: transparent;
  user-select: none !important;
  -webkit-user-select: none !important;
}

:deep(.ProseMirror .image-wrapper .operation .operation-item) {
  display: inline-flex !important;
  align-items: center !important;
  gap: 10px;
  width: auto !important;
  min-width: max-content !important;
  max-width: none !important;
  flex-shrink: 0 !important;
  overflow: visible !important;
  padding: 4px 9px !important;
  margin: 0 !important;
  border-radius: 999px !important;
  background: #ffffff !important;
  background-color: #ffffff !important;
  border: 1px solid #d1d5db !important;
  box-shadow: none !important;
  color: #374151 !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  line-height: 1.2 !important;
  white-space: nowrap !important;
  user-select: none !important;
  -webkit-user-select: none !important;
}

:deep(.ProseMirror .image-wrapper .operation .operation-item::selection),
:deep(.ProseMirror .image-wrapper .operation .operation-item *::selection) {
  background: transparent !important;
  background-color: transparent !important;
  color: inherit !important;
}

:deep(.dark .ProseMirror .image-wrapper .operation .operation-item) {
  background: #2b2b2e !important;
  background-color: #2b2b2e !important;
  border: 1px solid #45454a !important;
  box-shadow: none !important;
  color: #e5e7eb !important;
}

:deep(.ProseMirror .image-wrapper .operation .finch-caption-icon-host) {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}

:deep(.ProseMirror .image-wrapper .operation .finch-caption-comment-icon),
:deep(.ProseMirror .image-wrapper .operation svg) {
  display: block;
  width: 15px;
  height: 15px;
  color: currentColor;
  flex-shrink: 0;
}

:deep(.ProseMirror .image-wrapper .operation .finch-caption-trigger-label) {
  display: inline-block;
  overflow: visible;
  text-overflow: clip;
  white-space: nowrap;
  flex-shrink: 0;
}

/* 底部图注输入框占位符与克制外观 */
:deep(.ProseMirror .image-wrapper input.caption-input),
:deep(.ProseMirror input.caption-input) {
  font-size: 13px;
  color: var(--finch-text-secondary);
}

:deep(.ProseMirror .image-wrapper input.caption-input::placeholder),
:deep(.ProseMirror input.caption-input::placeholder) {
  color: var(--finch-text-muted);
  opacity: 0.85;
}

/* 默认占位样式 */
:deep(.finch-placeholder::before) {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  pointer-events: none;
  user-select: none;
  color: var(--finch-text-muted);
  opacity: 0.55;
  font-weight: 400;
}

/* 统一 placeholder 与组字期首行占位尺寸/位置，不修改全局真实内容布局 */
:deep(.finch-placeholder-title),
:deep(.finch-composing-h1) {
  font-size: 32px !important;
  font-weight: 700 !important;
  line-height: 1.25 !important;
  letter-spacing: -0.02em !important;
  margin-top: 0 !important;
  padding-top: 48px !important;
  padding-bottom: 0 !important;
}

:deep(.finch-placeholder-title) {
  color: var(--finch-primary) !important;
}

:deep(.finch-composing-h1) {
  color: var(--finch-text-main) !important;
}

:deep(.ProseMirror :not(.milkdown-code-block):not(.cm-editor) > code),
:deep(.ProseMirror p > code),
:deep(.ProseMirror li > code),
:deep(.ProseMirror h1 > code),
:deep(.ProseMirror h2 > code),
:deep(.ProseMirror h3 > code),
:deep(.ProseMirror h4 > code),
:deep(.ProseMirror h5 > code),
:deep(.ProseMirror h6 > code),
:deep(.ProseMirror blockquote > code),
:deep(.ProseMirror td > code),
:deep(.ProseMirror th > code) {
  color: var(--finch-text-main, currentColor) !important;
  background-color: rgba(128, 128, 128, 0.14) !important;
}

:deep(.ProseMirror .finch-search-match-other) {
  background-color: #ccffbb !important;
  color: #111827 !important;
  border-radius: 2px;
}

:deep(.ProseMirror .finch-search-match-current) {
  background-color: #ff9e2c !important;
  color: #111827 !important;
  font-weight: 600;
  border-radius: 2px;
}

:deep(.ProseMirror .finch-search-match-line) {
  background-color: #fef3c7 !important;
}

:deep(.ProseMirror td.selectedCell),
:deep(.ProseMirror th.selectedCell) {
  background-color: rgba(129, 140, 248, 0.24) !important;
}

:deep(.ProseMirror td.selectedCell *),
:deep(.ProseMirror th.selectedCell *) {
  background-color: transparent !important;
  color: var(--finch-text-main) !important;
}
</style>

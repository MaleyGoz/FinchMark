// src/markdown/index.ts — Markdown 引擎统一对外出口

export type {
    LineEnding,
    MarkdownDocument,
    MarkdownNode,
    MarkdownNodeType,
    NormalizeOptions,
    ParseResult,
    ProtectedBlockKind,
    SerializeOptions,
} from "./types";

export {
    classifyBlock,
    detectProtectedKind,
    isProtectedBlock,
    type ClassificationResult,
    type DetectProtectedOptions,
} from "./classifier";

export {
    limitBlankLinesOutsideProtected,
    normalizeLineEndings,
    normalizeMarkdown,
} from "./normalizer";

export {
    parseMarkdown,
} from "./parser";

export {
    serializeDocument,
    serializePureGfmDocument,
} from "./serializer";

export {
    createDocumentFromMarkdown,
    createEmptyDocument,
    exportDocumentMarkdown,
    exportPureGfmMarkdown,
    getProtectedBlocks,
    isBlankMarkdown,
    moveDocumentNode,
    updateDocumentNodeRaw,
    type ProtectedBlockSummary,
} from "./document";

export {
    formatSourceText,
    inspectSourceMarkdown,
    toPureGfmSource,
    type SourceBlockSummary,
    type SourceInspection,
} from "./source";

// ===== 全新的光标系统（唯一入口） =====
export {
    buildPmVisibleMap,
    buildSourceVisibleMap,
    createCursorStateFromPm,
    createCursorStateFromSource,
    resolveCursorStateToPm,
    resolveCursorStateToSource,
    captureScrollRatio,
    applyScrollRatio,
    ensureVerticalRangeVisible,
    ensureSourceLineVisible,
    assertVisibleAligned,
    type CursorState,
    type ScrollState,
    type VisibleMap,
    type EnsureCaretVisibleOptions,
} from "./cursorBridge";
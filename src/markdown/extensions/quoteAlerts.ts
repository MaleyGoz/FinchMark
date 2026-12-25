// src/markdown/extensions/quoteAlerts.ts
// FinchMark：普通引用与 GitHub Alerts 统一扩展
//
// 文档结构：
//   普通引用：blockquote > paragraph / ...
//   Alert：  blockquote > paragraph([!TAG]) + paragraph(body) + ...
//
// Alert 标记行保留在 Markdown 文档中，用于类型识别和序列化；
// 可视化编辑时通过 Node Decoration 隐藏并设为不可编辑，标题由 Widget 显示。

import { $prose } from "@milkdown/kit/utils";
import { Fragment } from "@milkdown/kit/prose/model";
import type { Node as ProseMirrorNode, NodeType, ResolvedPos } from "@milkdown/kit/prose/model";
import { Plugin, PluginKey, TextSelection, type Transaction } from "@milkdown/kit/prose/state";
import {
    Decoration,
    DecorationSet,
    type EditorView,
} from "@milkdown/kit/prose/view";

export type AlertType = "note" | "tip" | "important" | "warning" | "caution";

export type QuoteKind =
    | "blockquote"
    | "alert-note"
    | "alert-tip"
    | "alert-important"
    | "alert-warning"
    | "alert-caution";

export interface AlertsOptions {
    enableAlerts?: boolean;
    /** 传入 i18n 的 t 函数，读取 editor.note / tip / important / warning / caution */
    t?: (key: string) => string;
}

export interface QuoteAlertActionOptions {
    closeMenus?: boolean;
}

export interface QuoteAlertsBridge {
    getView: () => EditorView | null;
    isEditable?: () => boolean;
    onAfterAction?: (options?: QuoteAlertActionOptions) => void;
}

interface QuoteAlertsPluginState {
    themeVersion: number;
}

interface TopLevelBlock {
    node: ProseMirrorNode;
    pos: number;
    index: number;
}

interface CleanedMarkerResult {
    node: ProseMirrorNode;
    matched: boolean;
}

const ALERT_TAGS: Record<AlertType, string> = {
    note: "NOTE",
    tip: "TIP",
    important: "IMPORTANT",
    warning: "WARNING",
    caution: "CAUTION",
};

const ALERT_TAG_TO_TYPE: Record<string, AlertType> = {
    NOTE: "note",
    TIP: "tip",
    IMPORTANT: "important",
    WARNING: "warning",
    CAUTION: "caution",
};

const QUOTE_KIND_TO_ALERT: Record<QuoteKind, AlertType | null> = {
    blockquote: null,
    "alert-note": "note",
    "alert-tip": "tip",
    "alert-important": "important",
    "alert-warning": "warning",
    "alert-caution": "caution",
};

const FALLBACK_LABELS: Record<AlertType, string> = {
    note: "提醒",
    tip: "建议",
    important: "重要",
    warning: "警告",
    caution: "注意",
};

const ALERT_MARKER_RE = /^[ \t]*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*$/i;
const ALERT_MARKER_PREFIX_RE = /^[ \t]*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i;
const STYLE_ELEMENT_ID = "finch-quote-alerts-style";

export const ALERT_STYLES: Record<
    AlertType,
    { lightColor: string; darkColor: string; iconSvg: string }
> = {
    note: {
        lightColor: "#0969da",
        darkColor: "#58a6ff",
        iconSvg: `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>`,
    },
    tip: {
        lightColor: "#1a7f37",
        darkColor: "#3fb950",
        iconSvg: `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 1.5c-2.363 0-4 1.69-4 3.75 0 .984.424 1.625.984 2.304l.214.253c.223.264.47.556.673.848.284.411.537.896.621 1.49a.75.75 0 0 1-1.484.211c-.04-.282-.163-.547-.37-.847a8.456 8.456 0 0 0-.542-.68c-.084-.1-.173-.205-.268-.32C3.201 7.75 2.5 6.766 2.5 5.25 2.5 2.31 4.863 0 8 0s5.5 2.31 5.5 5.25c0 1.516-.701 2.5-1.42 3.318-.095.115-.184.22-.268.32-.207.245-.383.453-.541.681-.208.3-.33.565-.37.847a.751.751 0 0 1-1.485-.212c.084-.593.337-1.078.621-1.489.203-.292.45-.584.673-.848.075-.088.147-.173.213-.253.561-.679.985-1.32.985-2.304 0-2.06-1.637-3.75-4-3.75ZM5.75 12h4.5a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1 0-1.5ZM6 15.25a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 0 1.5h-2.5a.75.75 0 0 1-.75-.75Z"/></svg>`,
    },
    important: {
        lightColor: "#8250df",
        darkColor: "#bc8cff",
        iconSvg: `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v9.5A1.75 1.75 0 0 1 14.25 13H8.06l-2.573 2.573A1.458 1.458 0 0 1 3 14.543V13H1.75A1.75 1.75 0 0 1 0 11.25Zm1.75-.25a.25.25 0 0 0-.25.25v9.5c0 .138.112.25.25.25h2a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h6.5a.25.25 0 0 0 .25-.25v-9.5a.25.25 0 0 0-.25-.25Zm7 2.25v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"/></svg>`,
    },
    warning: {
        lightColor: "#9a6700",
        darkColor: "#d4a72c",
        iconSvg: `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"/></svg>`,
    },
    caution: {
        lightColor: "#cf222e",
        darkColor: "#f85149",
        iconSvg: `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M4.47.22A.749.749 0 0 1 5 0h6c.199 0 .389.079.53.22l4.25 4.25c.141.14.22.331.22.53v6a.749.749 0 0 1-.22.53l-4.25 4.25A.749.749 0 0 1 11 16H5a.749.749 0 0 1-.53-.22L.22 11.53A.749.749 0 0 1 0 11V5c0-.199.079-.389.22-.53Zm.84 1.28L1.5 5.31v5.38l3.81 3.81h5.38l3.81-3.81V5.31L10.69 1.5ZM8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4Zm0 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>`,
    },
};

let activeBridge: QuoteAlertsBridge | null = null;
let activeController: {
    applyQuoteKind: (kind: QuoteKind, options?: QuoteAlertActionOptions) => boolean;
    syncTheme: (nextIsDark?: boolean) => void;
} | null = null;

export function registerQuoteAlertsBridge(bridge: QuoteAlertsBridge | null): void {
    activeBridge = bridge;
}

function injectStyles(): void {
    if (typeof document === "undefined") return;
    if (document.getElementById(STYLE_ELEMENT_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ELEMENT_ID;
    style.textContent = `
      .milkdown .ProseMirror blockquote,
      .ProseMirror blockquote {
        background: transparent !important;
        border: 0 !important;
        border-inline-start: 3px solid var(--finch-border, rgba(128,128,128,.35)) !important;
        border-radius: 0 !important;
        margin-block: 8px !important;
        margin-inline: 0 !important;
        padding-block: 4px !important;
        padding-inline: 16px !important;
      }
      .ProseMirror blockquote::before,
      .ProseMirror blockquote::after { display: none !important; content: none !important; }
      .ProseMirror blockquote > p,
      .ProseMirror blockquote > :first-child {
        margin-top: 0 !important;
        margin-bottom: 6px;
        margin-inline-start: 0 !important;
        padding-inline-start: 0 !important;
        text-indent: 0 !important;
        line-height: 1.55;
      }
      .ProseMirror blockquote > :last-child { margin-bottom: 0 !important; }
      .ProseMirror .finch-alert-marker-paragraph {
        display: none !important;
        user-select: none !important;
        pointer-events: none !important;
      }
      .finch-alert-header {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0 0 4px 0;
        padding: 0;
        font-size: 1em;
        font-weight: 500;
        line-height: 1.5;
        user-select: none;
        pointer-events: none;
      }
      .finch-alert-header svg { display: block; flex: 0 0 16px; width: 16px; height: 16px; }
      html:not(.dark) [data-finch-alert="note"] { border-inline-start-color: ${ALERT_STYLES.note.lightColor} !important; }
      html.dark [data-finch-alert="note"] { border-inline-start-color: ${ALERT_STYLES.note.darkColor} !important; }
      html:not(.dark) [data-finch-alert="note"] .finch-alert-header { color: ${ALERT_STYLES.note.lightColor}; }
      html.dark [data-finch-alert="note"] .finch-alert-header { color: ${ALERT_STYLES.note.darkColor}; }
      html:not(.dark) [data-finch-alert="tip"] { border-inline-start-color: ${ALERT_STYLES.tip.lightColor} !important; }
      html.dark [data-finch-alert="tip"] { border-inline-start-color: ${ALERT_STYLES.tip.darkColor} !important; }
      html:not(.dark) [data-finch-alert="tip"] .finch-alert-header { color: ${ALERT_STYLES.tip.lightColor}; }
      html.dark [data-finch-alert="tip"] .finch-alert-header { color: ${ALERT_STYLES.tip.darkColor}; }
      html:not(.dark) [data-finch-alert="important"] { border-inline-start-color: ${ALERT_STYLES.important.lightColor} !important; }
      html.dark [data-finch-alert="important"] { border-inline-start-color: ${ALERT_STYLES.important.darkColor} !important; }
      html:not(.dark) [data-finch-alert="important"] .finch-alert-header { color: ${ALERT_STYLES.important.lightColor}; }
      html.dark [data-finch-alert="important"] .finch-alert-header { color: ${ALERT_STYLES.important.darkColor}; }
      html:not(.dark) [data-finch-alert="warning"] { border-inline-start-color: ${ALERT_STYLES.warning.lightColor} !important; }
      html.dark [data-finch-alert="warning"] { border-inline-start-color: ${ALERT_STYLES.warning.darkColor} !important; }
      html:not(.dark) [data-finch-alert="warning"] .finch-alert-header { color: ${ALERT_STYLES.warning.lightColor}; }
      html.dark [data-finch-alert="warning"] .finch-alert-header { color: ${ALERT_STYLES.warning.darkColor}; }
      html:not(.dark) [data-finch-alert="caution"] { border-inline-start-color: ${ALERT_STYLES.caution.lightColor} !important; }
      html.dark [data-finch-alert="caution"] { border-inline-start-color: ${ALERT_STYLES.caution.darkColor} !important; }
      html:not(.dark) [data-finch-alert="caution"] .finch-alert-header { color: ${ALERT_STYLES.caution.lightColor}; }
      html.dark [data-finch-alert="caution"] .finch-alert-header { color: ${ALERT_STYLES.caution.darkColor}; }
    `;
    document.head.appendChild(style);
}

function resolveAlertType(value: string | null | undefined): AlertType | null {
    if (!value) return null;
    return ALERT_TAG_TO_TYPE[value.toUpperCase()] ?? null;
}

function getTextWithBreaks(node: ProseMirrorNode): string {
    let value = "";
    node.descendants((child) => {
        if (child.isText) {
            value += child.text ?? "";
        } else if (
            child.type.name.toLowerCase().includes("break") ||
            child.type.name === "br"
        ) {
            value += "\n";
        }
        return true;
    });
    return value;
}

function detectAlertType(blockquote: ProseMirrorNode): AlertType | null {
    if (blockquote.type.name !== "blockquote" || !blockquote.firstChild?.isTextblock) {
        return null;
    }

    const firstPara = blockquote.firstChild;
    let rawText = "";

    // 精确遍历子节点，拼接文本并处理换行符
    firstPara.forEach((child) => {
        if (child.isText) {
            rawText += child.text ?? "";
        } else if (
            child.type.name.toLowerCase().includes("break") ||
            child.type.name === "br"
        ) {
            rawText += "\n";
        }
    });

    // 取第一行（即遇到 \n 之前的内容）
    const firstLine = rawText.split(/\r?\n/, 1)[0] ?? "";

    // 使用 ALERT_MARKER_RE (带有 $) 进行严格匹配。
    // 只有第一行【完全】是 `[!NOTE]`（允许前后有空格）才算 Alert。
    // 如果是 `[!NOTE] 紧跟正文`，则无法匹配 `$`，自动落入普通引用。
    const match = firstLine.trim().match(ALERT_MARKER_RE);

    return match ? resolveAlertType(match[1]) : null;
}

function isMarkerLine(value: string): boolean {
    return ALERT_MARKER_RE.test(value);
}

/** 从段落开头移除完整的 Alert 标记行及其后的一个换行节点。 */
function stripMarkerFromTextblock(node: ProseMirrorNode): CleanedMarkerResult {
    if (!node.isTextblock) return { node, matched: false };

    const inline: Array<{ node: ProseMirrorNode; from: number; to: number; text: string }> = [];
    let logicalText = "";
    let pmOffset = 0;

    node.forEach((child) => {
        let text = "";
        if (child.isText) text = child.text ?? "";
        else if (["hard_break", "hardBreak", "br"].includes(child.type.name)) text = "\n";
        inline.push({ node: child, from: pmOffset, to: pmOffset + child.nodeSize, text });
        logicalText += text;
        pmOffset += child.nodeSize;
    });

    const firstBreak = logicalText.search(/\r?\n/);
    const firstLine = firstBreak < 0 ? logicalText : logicalText.slice(0, firstBreak);
    if (!isMarkerLine(firstLine)) return { node, matched: false };

    // 标记行必须独立；若段落中还有下一行，连同一个换行符一起移除。
    const logicalCut = firstBreak < 0
        ? firstLine.length
        : firstBreak + (logicalText.slice(firstBreak).startsWith("\r\n") ? 2 : 1);

    let remainingCut = logicalCut;
    let pmCut = 0;
    for (const item of inline) {
        if (remainingCut <= 0) break;
        const consumed = Math.min(remainingCut, item.text.length);
        if (consumed > 0) {
            pmCut = item.from + (item.node.isText ? consumed : item.node.nodeSize);
            remainingCut -= consumed;
        }
    }

    const content = pmCut < node.content.size
        ? node.content.cut(pmCut, node.content.size)
        : Fragment.empty;
    return {
        node: node.type.create(node.attrs, content.size ? content : undefined),
        matched: true,
    };
}

/** 清理引用块内容：只移除首段中的 Alert 标记，不丢失正文及其他块级节点。 */
function getCleanQuoteChildren(blockquote: ProseMirrorNode): ProseMirrorNode[] {
    const children: ProseMirrorNode[] = [];
    for (let index = 0; index < blockquote.childCount; index++) {
        const child = blockquote.child(index);
        if (index === 0 && child.isTextblock) {
            const cleaned = stripMarkerFromTextblock(child);
            if (cleaned.matched) {
                if (cleaned.node.content.size > 0) children.push(cleaned.node);
                continue;
            }
        }
        children.push(child);
    }
    return children;
}

/** 本扩展的作用域只有普通段落和引用块；其他块级节点均视为非作用域。 */
function isScopeBlock(node: ProseMirrorNode): boolean {
    return node.type.name === "paragraph" || node.type.name === "blockquote";
}

function getQuoteKind(node: ProseMirrorNode): QuoteKind | null {
    if (node.type.name !== "blockquote") return null;
    const alertType = detectAlertType(node);
    return alertType ? `alert-${alertType}` : "blockquote";
}

function buildQuoteNode(
    state: EditorView["state"],
    blockquoteType: NodeType,
    sourceBlocks: ProseMirrorNode[],
    targetKind: QuoteKind,
): ProseMirrorNode {
    const paragraphType = state.schema.nodes.paragraph;
    const cleanBlocks: ProseMirrorNode[] = [];

    for (const block of sourceBlocks) {
        if (block.type.name === "blockquote") {
            cleanBlocks.push(...getCleanQuoteChildren(block));
        } else {
            cleanBlocks.push(block);
        }
    }

    const targetAlert = QUOTE_KIND_TO_ALERT[targetKind];
    if (!targetAlert) {
        const content = cleanBlocks.length
            ? cleanBlocks
            : paragraphType ? [paragraphType.create()] : [];
        return blockquoteType.create(null, content);
    }

    if (!paragraphType) return blockquoteType.create(null, cleanBlocks);

    const markerParagraph = paragraphType.create(
        null,
        state.schema.text(`[!${ALERT_TAGS[targetAlert]}]`),
    );

    const firstBlock = cleanBlocks[0];
    let bodyParagraph: ProseMirrorNode;
    let remainingBlocks: ProseMirrorNode[];

    if (firstBlock?.isTextblock) {
        bodyParagraph = paragraphType.create(firstBlock.attrs, firstBlock.content);
        remainingBlocks = cleanBlocks.slice(1);
    } else {
        bodyParagraph = paragraphType.create();
        remainingBlocks = cleanBlocks;
    }

    return blockquoteType.create(null, [markerParagraph, bodyParagraph, ...remainingBlocks]);
}

function unwrapQuoteNode(
    blockquote: ProseMirrorNode,
    paragraphType: NodeType,
): ProseMirrorNode[] {
    const children = getCleanQuoteChildren(blockquote);
    const result: ProseMirrorNode[] = [];

    for (const child of children) {
        // 还原时保留原始块类型、属性与内容，不把标题等文本块强制降级为段落。
        result.push(child);
    }

    return result.length ? result : [paragraphType.create()];
}

function getTopLevelBlocks(doc: ProseMirrorNode): TopLevelBlock[] {
    const result: TopLevelBlock[] = [];
    doc.forEach((node, pos, index) => result.push({ node, pos, index }));
    return result;
}

function getSelectedTopLevelBlocks(
    doc: ProseMirrorNode,
    from: number,
    to: number,
): TopLevelBlock[] {
    return getTopLevelBlocks(doc).filter(({ node, pos }) => {
        const end = pos + node.nodeSize;
        return end > from && pos < to;
    });
}

function findNearestBlockquote($pos: ResolvedPos):
    | { node: ProseMirrorNode; pos: number }
    | null {
    for (let depth = $pos.depth; depth > 0; depth--) {
        const node = $pos.node(depth);
        if (node.type.name === "blockquote") {
            return { node, pos: $pos.before(depth) };
        }
    }
    return null;
}

function findQuoteCaret(doc: ProseMirrorNode, quotePos: number, kind: QuoteKind): number {
    const quote = doc.nodeAt(quotePos);
    if (!quote || quote.type.name !== "blockquote") return Math.min(quotePos + 1, doc.content.size);

    if (QUOTE_KIND_TO_ALERT[kind]) {
        if (quote.childCount >= 2) {
            const marker = quote.child(0);
            return Math.min(quotePos + 1 + marker.nodeSize + 1, doc.content.size);
        }
    }

    if (quote.childCount > 0) {
        let offset = quotePos + 1;
        for (let index = 0; index < quote.childCount; index++) {
            const child = quote.child(index);
            if (child.isTextblock) return Math.min(offset + 1, doc.content.size);
            offset += child.nodeSize;
        }
    }
    return Math.min(quotePos + 2, doc.content.size);
}

function setCaret(tr: Transaction, pos: number): void {
    const safePos = Math.max(0, Math.min(pos, tr.doc.content.size));
    tr.setSelection(TextSelection.near(tr.doc.resolve(safePos), 1));
}

function injectAlertDecorations(
    state: EditorView["state"],
    enabled: boolean,
    isDark: boolean,
    t: (key: string) => string,
): DecorationSet {
    if (!enabled) return DecorationSet.empty;

    const decorations: Decoration[] = [];
    state.doc.descendants((node, pos) => {
        if (node.type.name !== "blockquote") return;
        const alertType = detectAlertType(node);
        if (!alertType) return;

        const style = ALERT_STYLES[alertType];
        const label = t(`editor.${alertType}`) || FALLBACK_LABELS[alertType];
        const accent = isDark ? style.darkColor : style.lightColor;

        decorations.push(Decoration.node(pos, pos + node.nodeSize, {
            "data-finch-alert": alertType,
        }));

        const markerParagraph = node.firstChild;
        if (markerParagraph?.isTextblock && typeof document !== "undefined") {
            const markerPos = pos + 1;
            const text = getTextWithBreaks(markerParagraph);
            const expectedMarker = `[!${ALERT_TAGS[alertType]}]`;
            const isSingleParagraph = text.includes("\n") || text.trim() !== expectedMarker;

            if (isSingleParagraph) {
                // ★ 终极修复：合并所有节点文本，计算从开头到第一个有效正文的真实隐藏位置
                const textSegments: { text: string; pos: number }[] = [];
                let fullText = "";

                markerParagraph.forEach((child, childOffset) => {
                    const absolutePos = markerPos + 1 + childOffset;
                    if (child.isText) {
                        textSegments.push({ text: child.text || "", pos: absolutePos });
                        fullText += child.text || "";
                    } else if (["hard_break", "hardBreak", "br"].includes(child.type.name)) {
                        textSegments.push({ text: "\n", pos: absolutePos });
                        fullText += "\n";
                    }
                });

                // 1. 匹配标记前缀，找到 [!
                const match = fullText.match(ALERT_MARKER_PREFIX_RE);
                let contentStartIndex = match ? match[0].length : 0;

                // 2. 把标记后所有的换行、空格、特殊空白都略过，直到遇到真正的正文（如字母或汉字）
                while (contentStartIndex < fullText.length && /[\s\u200B\u00A0]/.test(fullText[contentStartIndex])) {
                    contentStartIndex++;
                }

                // 3. 将逻辑索引精准映射回 ProseMirror 的绝对坐标
                let targetEndPos = markerPos + 1;
                let currentLen = 0;
                for (const p of textSegments) {
                    if (contentStartIndex <= currentLen + p.text.length) {
                        targetEndPos = p.pos + (contentStartIndex - currentLen);
                        break;
                    }
                    currentLen += p.text.length;
                }

                if (targetEndPos > markerPos + 1) {
                    decorations.push(Decoration.inline(
                        markerPos + 1,
                        targetEndPos,
                        {
                            class: "finch-alert-marker-paragraph",
                            contenteditable: "false",
                            "aria-hidden": "true",
                        }
                    ));
                }
            } else {
                // 标准双段落结构：隐藏整个首段落
                decorations.push(Decoration.node(
                    markerPos,
                    markerPos + markerParagraph.nodeSize,
                    {
                        class: "finch-alert-marker-paragraph",
                        contenteditable: "false",
                        "aria-hidden": "true",
                    }
                ));
            }

            const header = document.createElement("div");
            header.className = "finch-alert-header";
            header.contentEditable = "false";
            header.setAttribute("aria-hidden", "true");
            header.style.color = accent;
            header.innerHTML = style.iconSvg;
            const labelNode = document.createElement("span");
            labelNode.textContent = label;
            header.appendChild(labelNode);
            decorations.push(Decoration.widget(pos + 1, header, {
                side: -1,
                key: `finch-alert-${alertType}-${label}`,
            }));
        }
    });

    return DecorationSet.create(state.doc, decorations);
}

function dispatchWithCaret(
    view: EditorView,
    tr: Transaction,
    caretPos: number,
    options?: QuoteAlertActionOptions,
): void {
    setCaret(tr, caretPos);
    view.dispatch(tr.scrollIntoView());
    view.focus();
    activeBridge?.onAfterAction?.(options);
}

export function createQuoteAlerts(options: AlertsOptions = {}) {
    const enableAlerts = options.enableAlerts ?? true;
    const t = options.t ?? ((key: string) => {
        const shortKey = key.replace(/^editor\./, "") as AlertType;
        return FALLBACK_LABELS[shortKey] ?? shortKey;
    });

    injectStyles();

    let editorView: EditorView | null = null;
    let isDark = typeof document !== "undefined"
        ? document.documentElement.classList.contains("dark")
        : false;

    const pluginKey = new PluginKey<QuoteAlertsPluginState>("finch-quote-alerts");

    const prosePlugin = $prose(() => new Plugin<QuoteAlertsPluginState>({
        key: pluginKey,
        state: {
            init: () => ({ themeVersion: 0 }),
            apply: (tr, previous) => {
                const meta = tr.getMeta(pluginKey);
                return typeof meta?.themeVersion === "number"
                    ? { themeVersion: meta.themeVersion }
                    : previous;
            },
        },
        view(view) {
            editorView = view;
            return {
                update(updatedView) { editorView = updatedView; },
                destroy() {
                    if (editorView === view) editorView = null;
                },
            };
        },
        props: {
            decorations(state) {
                return injectAlertDecorations(state, enableAlerts, isDark, t);
            },
        },
    }));

    let themeVersion = 0;

    const syncTheme = (nextIsDark?: boolean): void => {
        isDark = typeof nextIsDark === "boolean"
            ? nextIsDark
            : typeof document !== "undefined" && document.documentElement.classList.contains("dark");
        themeVersion += 1;
        if (editorView && !editorView.isDestroyed) {
            editorView.dispatch(editorView.state.tr.setMeta(pluginKey, { themeVersion }));
        }
    };

    const applyQuoteKind = (
        targetKind: QuoteKind,
        actionOptions?: QuoteAlertActionOptions,
    ): boolean => {
        const view = activeBridge?.getView() ?? editorView;
        if (!view || view.isDestroyed) return false;
        if (activeBridge?.isEditable && !activeBridge.isEditable()) return false;
        if (QUOTE_KIND_TO_ALERT[targetKind] && !enableAlerts) return false;

        const state = view.state;
        const { doc, selection } = state;
        const blockquoteType = state.schema.nodes.blockquote;
        const paragraphType = state.schema.nodes.paragraph;
        if (!blockquoteType || !paragraphType) return false;

        const targetAlert = QUOTE_KIND_TO_ALERT[targetKind];
        const fromQuote = findNearestBlockquote(selection.$from);
        const toQuote = selection.empty ? fromQuote : findNearestBlockquote(selection.$to);

        // A. 光标或选区完全处于同一个引用块内：切换/还原整个引用块。
        if (fromQuote && toQuote && fromQuote.pos === toQuote.pos) {
            const currentKind = getQuoteKind(fromQuote.node) ?? "blockquote";
            const tr = state.tr;
            if (currentKind === targetKind) {
                const plainBlocks = unwrapQuoteNode(fromQuote.node, paragraphType);
                tr.replaceWith(
                    fromQuote.pos,
                    fromQuote.pos + fromQuote.node.nodeSize,
                    Fragment.from(plainBlocks),
                );
                dispatchWithCaret(view, tr, fromQuote.pos + 1, actionOptions);
            } else {
                const converted = buildQuoteNode(
                    state,
                    blockquoteType,
                    [fromQuote.node],
                    targetKind,
                );
                tr.replaceWith(
                    fromQuote.pos,
                    fromQuote.pos + fromQuote.node.nodeSize,
                    converted,
                );
                dispatchWithCaret(view, tr, findQuoteCaret(tr.doc, fromQuote.pos, targetKind), actionOptions);
            }
            return true;
        }

        // B. 取得本次操作覆盖的顶层块。空选区只命中光标所在块。
        const topBlocks = getSelectedTopLevelBlocks(
            doc,
            selection.empty ? selection.$from.pos : selection.from,
            selection.empty ? selection.$from.pos + 1 : selection.to,
        );
        const currentBlock = topBlocks[0];
        if (!currentBlock) return false;

        // C. 非作用域块：不修改该块，只按光标相对位置在前/后插入空引用。
        if (!isScopeBlock(currentBlock.node)) {
            const atStart = selection.$from.pos <= currentBlock.pos + 1;
            const insertPos = atStart
                ? currentBlock.pos
                : currentBlock.pos + currentBlock.node.nodeSize;
            const quote = buildQuoteNode(state, blockquoteType, [paragraphType.create()], targetKind);
            const tr = state.tr.insert(insertPos, quote);
            dispatchWithCaret(view, tr, findQuoteCaret(tr.doc, insertPos, targetKind), actionOptions);
            return true;
        }

        // 若选区跨越了非作用域节点，不吞并或改写这些节点；在锚点块旁插入。
        if (topBlocks.some((block) => !isScopeBlock(block.node))) {
            const atStart = selection.$from.pos <= currentBlock.pos + 1;
            const insertPos = atStart
                ? currentBlock.pos
                : currentBlock.pos + currentBlock.node.nodeSize;
            const quote = buildQuoteNode(state, blockquoteType, [paragraphType.create()], targetKind);
            const tr = state.tr.insert(insertPos, quote);
            dispatchWithCaret(view, tr, findQuoteCaret(tr.doc, insertPos, targetKind), actionOptions);
            return true;
        }

        // D. 选中的块全部已经是目标格式：统一还原为普通正文。
        const allAlreadyTarget = topBlocks.every(({ node }) => getQuoteKind(node) === targetKind);
        if (allAlreadyTarget) {
            const plainBlocks: ProseMirrorNode[] = [];
            for (const { node } of topBlocks) {
                plainBlocks.push(...unwrapQuoteNode(node, paragraphType));
            }
            const first = topBlocks[0];
            const last = topBlocks[topBlocks.length - 1];
            const tr = state.tr.replaceWith(
                first.pos,
                last.pos + last.node.nodeSize,
                Fragment.from(plainBlocks),
            );
            dispatchWithCaret(view, tr, first.pos + 1, actionOptions);
            return true;
        }

        // E. 空段落插入、正文格式化、混合引用转换，统一包裹为目标格式。
        const first = topBlocks[0];
        const last = topBlocks[topBlocks.length - 1];
        const sourceNodes = topBlocks.map(({ node }) => node);
        const quote = buildQuoteNode(state, blockquoteType, sourceNodes, targetKind);
        const tr = state.tr.replaceWith(
            first.pos,
            last.pos + last.node.nodeSize,
            quote,
        );
        dispatchWithCaret(view, tr, findQuoteCaret(tr.doc, first.pos, targetKind), actionOptions);
        return true;
    };

    const controller = { applyQuoteKind, syncTheme };
    activeController = controller;

    return {
        plugins: [prosePlugin],
        applyQuoteKind,
        syncTheme,
        destroy: () => {
            editorView = null;
            if (activeController === controller) activeController = null;
        },
    };
}

// 兼容旧导入名 createAlerts
export const createAlerts = createQuoteAlerts;

// 供 toolbarActions.ts 使用的六种引用统一入口
export function applyQuoteOrAlertAction(
    targetKind: QuoteKind,
    options?: QuoteAlertActionOptions,
): boolean {
    return activeController?.applyQuoteKind(targetKind, options) ?? false;
}

export function applyBlockquoteAction(options?: QuoteAlertActionOptions): boolean {
    return applyQuoteOrAlertAction("blockquote", options);
}

export function applyAlertNoteAction(options?: QuoteAlertActionOptions): boolean {
    return applyQuoteOrAlertAction("alert-note", options);
}

export function applyAlertTipAction(options?: QuoteAlertActionOptions): boolean {
    return applyQuoteOrAlertAction("alert-tip", options);
}

export function applyAlertImportantAction(options?: QuoteAlertActionOptions): boolean {
    return applyQuoteOrAlertAction("alert-important", options);
}

export function applyAlertWarningAction(options?: QuoteAlertActionOptions): boolean {
    return applyQuoteOrAlertAction("alert-warning", options);
}

export function applyAlertCautionAction(options?: QuoteAlertActionOptions): boolean {
    return applyQuoteOrAlertAction("alert-caution", options);
}

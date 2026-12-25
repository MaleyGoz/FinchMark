// src/markdown/extensions/math.ts
// FinchMark 数学公式扩展（全新解耦架构：扫描器 + 渲染器 + 弹窗编辑器）
// 保持对外接口 MathPluginOptions 与 createMathPlugin 不变
// 支持：$...$、$`...`$、$$...$$（单行及多行独占行）、```math、```latex

import { $prose } from "@milkdown/kit/utils";
import { Plugin, PluginKey, TextSelection, type EditorState } from "@milkdown/kit/prose/state";
import {
    buildAtomicSelectionDecorations,
    constrainSelectionToAtomicSpans,
    handleAtomicBlankClick,
    handleAtomicKeyDown,
    scheduleCaretVisibilitySync,
    type AtomicSpan,
} from "../atomicObjects";
import type { Node as PmNode } from "@milkdown/kit/prose/model";
import { Decoration, DecorationSet, type EditorView } from "@milkdown/kit/prose/view";
import katex from "katex";
import "katex/dist/katex.min.css";

// ============================================================
// 对外接口（保持不变）
// ============================================================

export interface MathPluginOptions {
    t?: (key: string) => string;
    isMac?: boolean;
}

// ============================================================
// 内部领域模型
// ============================================================

type MathKind =
    | "inline"
    | "inline-code"
    | "display-inline"
    | "display-multiline"
    | "fence-math"
    | "fence-latex";

interface MathSpan {
    from: number;
    to: number;
    source: string;
    kind: MathKind;
    isBlock: boolean;
}

interface MathEditSession {
    from: number;
    to: number;
    source: string;
    kind: MathKind;
    isBlock: boolean;
}

const MATH_PLUGIN_KEY = new PluginKey<DecorationSet>("finch-math-v2");
const MATH_STYLE_TAG_ID = "finch-math-v2-styles";
const KATEX_OPTIONS = {
    throwOnError: true,
    strict: "ignore" as const,
    trust: false,
};

// ============================================================
// 样式注入（仅管隐藏源码/围栏、防多余滚动条与弹窗外观）
// ============================================================

function mountMathStylesheet(): void {
    if (typeof document === "undefined") return;
    if (document.getElementById(MATH_STYLE_TAG_ID)) return;

    const tag = document.createElement("style");
    tag.id = MATH_STYLE_TAG_ID;
    tag.textContent = `
        .ProseMirror .fm-math-raw-hidden {
            display: none !important;
        }

        .ProseMirror .fm-math-fence-hidden,
        .ProseMirror .fm-math-fence-hidden * {
            display: none !important;
            height: 0 !important;
            max-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            border: 0 !important;
        }

        .ProseMirror .fm-math-inline-node {
            display: inline-block;
            vertical-align: middle;
            padding: 1px 4px;
            margin-inline-end: 2px;
            border-radius: 4px;
            cursor: pointer;
            user-select: none;
            overflow-y: clip;
            transition: background-color 0.15s ease;
        }

        .ProseMirror .fm-math-inline-tail-anchor {
            display: inline-block;
            width: 1px;
            height: 1.15em;
            vertical-align: middle;
            pointer-events: none;
            user-select: none;
        }

        .ProseMirror .fm-math-inline-empty {
            display: inline-flex;
            align-items: center;
            padding: 1px 8px;
            border-radius: 4px;
            background: var(--finch-bg-subtle, rgba(128, 128, 128, 0.14));
            color: var(--finch-text-muted, #888888);
            font-size: 0.85em;
            line-height: 1.4;
        }

        .ProseMirror .fm-math-inline-node:hover,
        .ProseMirror .fm-math-block-node:hover {
            background-color: rgba(128, 128, 128, 0.12);
        }

        .ProseMirror .fm-math-block-node {
            display: block;
            box-sizing: border-box;
            width: 100%;
            margin: 12px 0;
            padding: 16px;
            border: 1px solid var(--finch-border-subtle, rgba(128, 128, 128, 0.2));
            border-radius: 8px;
            text-align: center;
            cursor: pointer;
            overflow-x: auto;
            overflow-y: clip;
            transition: background-color 0.15s ease, border-color 0.15s ease;
        }

        .ProseMirror .fm-math-block-node:hover {
            background: var(--finch-bg-subtle, rgba(128, 128, 128, 0.06));
            border-color: var(--finch-primary, #db2274);
        }

        .ProseMirror .fm-math-block-empty {
            color: var(--finch-text-muted, #888888);
            font-size: 13px;
            padding: 12px;
            text-align: center;
        }

        .ProseMirror .fm-math-fallback {
            color: #d44;
            background: rgba(221, 68, 68, 0.08);
            padding: 0 4px;
            border-radius: 3px;
            font-family: monospace;
        }

        .finch-math-editor {
            position: fixed;
            z-index: 10000;
            box-sizing: border-box;
            width: min(720px, calc(100vw - 32px));
            max-width: calc(100vw - 32px);
            max-height: calc(100vh - 32px);
            padding: 12px;
            border: 1px solid var(--finch-border-popover, #e5e7eb);
            border-radius: 12px;
            background: var(--finch-bg-popover, #ffffff);
            color: var(--finch-text-main, #1f2937);
            font-family: var(--finch-font-ui);
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
            overflow-y: auto;
            overflow-x: hidden;
        }

        .finch-math-editor.is-block {
            width: min(680px, calc(100vw - 32px));
        }

        .finch-math-editor textarea {
            display: block;
            width: 100%;
            min-height: 76px;
            resize: none;
            overflow-y: hidden;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            box-sizing: border-box;
            padding: 10px 12px;
            border: 1px solid var(--finch-border-popover, #e5e7eb);
            border-radius: 8px;
            outline: none;
            background: var(--finch-bg-subtle, #f9fafb);
            color: var(--finch-text-main, inherit);
            font-family: var(--finch-font-mono);
            font-size: 13px;
            line-height: 1.6;
            transition: border-color 0.15s ease, background-color 0.15s ease;
        }

        .finch-math-editor textarea:focus {
            border-color: var(--finch-primary, #db2274);
            background: var(--finch-bg-editor, #ffffff);
        }

        .finch-math-editor .finch-math-actions {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            align-items: center;
            gap: 8px 12px;
            margin-top: 10px;
        }

        .finch-math-editor .finch-math-hint {
            font-size: 12px;
            color: var(--finch-text-muted, #9ca3af);
            white-space: nowrap;
        }

        .finch-math-editor .finch-math-btns {
            display: flex;
            gap: 8px;
            flex-shrink: 0;
        }

        .finch-math-editor button {
            height: 32px;
            padding: 0 14px;
            border: 1px solid var(--finch-border-popover, #e5e7eb);
            border-radius: 8px;
            background: transparent;
            color: var(--finch-text-secondary, #4b5563);
            font-family: var(--finch-font-ui);
            font-size: 12px;
            font-weight: 500;
            cursor: pointer;
            transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }

        .finch-math-editor button:hover {
            background: var(--finch-bg-subtle, #f9fafb);
            color: var(--finch-text-main, #1f2937);
        }

        .finch-math-editor button.finch-math-confirm {
            background: var(--finch-primary, #db2274);
            border-color: var(--finch-primary, #db2274);
            color: var(--finch-text-inverse, #ffffff);
            font-weight: 600;
        }

        .finch-math-editor button.finch-math-confirm:hover {
            background: var(--finch-primary-hover, #bd1a61);
            border-color: var(--finch-primary-hover, #bd1a61);
            color: var(--finch-text-inverse, #ffffff);
        }

        .finch-math-editor .finch-math-error {
            margin-top: 8px;
            color: var(--finch-primary, #db2274);
            font-size: 12px;
            white-space: pre-wrap;
        }
    `;
    document.head.appendChild(tag);
}

// ============================================================
// 公式扫描器（纯函数，负责从文档中提取公式区间）
// ============================================================

function hasBackslashEscape(text: string, idx: number): boolean {
    let slashes = 0;
    for (let i = idx - 1; i >= 0 && text[i] === "\\"; i--) {
        slashes++;
    }
    return slashes % 2 === 1;
}

function isCodeMark(node: PmNode): boolean {
    return node.marks.some(
        (mark) => mark.type.name === "inlineCode" || mark.type.name === "code_inline",
    );
}

function readParagraphPlainText(paragraph: PmNode): string {
    let buffer = "";
    paragraph.forEach((child) => {
        if (child.isText) {
            buffer += child.text ?? "";
        } else if (child.type.name === "hardbreak" || child.type.name === "hard_break") {
            buffer += "\n";
        }
    });
    return buffer;
}

function scanParagraphSpans(paragraph: PmNode, startPos: number): MathSpan[] {
    const isHeading = paragraph.type.name === "heading";
    const plain = readParagraphPlainText(paragraph);
    if (!isHeading) {
        const blockMatch = plain.match(/^\s*\$\$\s*\n([\s\S]*?)\n\s*\$\$\s*$/);
        if (blockMatch) {
            return [
                {
                    from: startPos + 1,
                    to: startPos + paragraph.nodeSize - 1,
                    source: blockMatch[1].trim(),
                    kind: "display-multiline",
                    isBlock: true,
                },
            ];
        }
    }

    const segments: Array<{ node: PmNode; pos: number }> = [];
    let cursorPos = startPos + 1;
    paragraph.forEach((child) => {
        segments.push({ node: child, pos: cursorPos });
        cursorPos += child.nodeSize;
    });

    const spans: MathSpan[] = [];
    const maskedRanges: Array<{ from: number; to: number }> = [];

    // 1. 识别 $`...`$ 形式
    for (let i = 0; i < segments.length - 2; i++) {
        const left = segments[i];
        const center = segments[i + 1];
        const right = segments[i + 2];

        if (!left.node.isText || !center.node.isText || !right.node.isText) continue;
        if (!isCodeMark(center.node)) continue;
        if (isCodeMark(left.node) || isCodeMark(right.node)) continue;

        const leftStr = left.node.text ?? "";
        const centerStr = center.node.text ?? "";
        const rightStr = right.node.text ?? "";

        if (!leftStr.endsWith("$") || leftStr.endsWith("$$")) continue;
        if (hasBackslashEscape(leftStr, leftStr.length - 1)) continue;
        if (!rightStr.startsWith("$") || rightStr.startsWith("$$")) continue;
        if (!centerStr.trim()) continue;

        const from = left.pos + leftStr.length - 1;
        const to = right.pos + 1;
        spans.push({
            from,
            to,
            source: centerStr,
            kind: "inline-code",
            isBlock: false,
        });
        maskedRanges.push({ from, to });
        i += 1;
    }

    const overlapsMasked = (from: number, to: number) =>
        maskedRanges.some((r) => from < r.to && to > r.from);

    // 2. 扫描普通文本中的 $$...$$ 与 $...$
    for (const { node, pos } of segments) {
        if (!node.isText || isCodeMark(node)) continue;
        const text = node.text ?? "";
        let idx = 0;

        while (idx < text.length) {
            if (text[idx] !== "$" || hasBackslashEscape(text, idx)) {
                idx++;
                continue;
            }

            if (text[idx + 1] === "$") {
                if (isHeading) {
                    idx += 2;
                    continue;
                }
                const bodyStart = idx + 2;
                let closeIdx = -1;
                for (let j = bodyStart; j < text.length - 1; j++) {
                    if (
                        text[j] === "$" &&
                        text[j + 1] === "$" &&
                        !hasBackslashEscape(text, j)
                    ) {
                        closeIdx = j;
                        break;
                    }
                }

                if (closeIdx > bodyStart) {
                    const source = text.slice(bodyStart, closeIdx);
                    const from = pos + idx;
                    const to = pos + closeIdx + 2;
                    if (source.trim() && !overlapsMasked(from, to)) {
                        spans.push({
                            from,
                            to,
                            source,
                            kind: "display-inline",
                            isBlock: true,
                        });
                        idx = closeIdx + 2;
                        continue;
                    }
                }

                idx += 2;
                continue;
            }

            const bodyStart = idx + 1;
            const isZeroWidthEmpty = text[bodyStart] === "\u200B" && text[bodyStart + 1] === "$";
            if (isZeroWidthEmpty) {
                const from = pos + idx;
                const to = pos + bodyStart + 2;
                if (!overlapsMasked(from, to)) {
                    spans.push({
                        from,
                        to,
                        source: "",
                        kind: "inline",
                        isBlock: false,
                    });
                    idx = bodyStart + 2;
                    continue;
                }
            }

            if (
                bodyStart >= text.length ||
                text[bodyStart] === "`" ||
                /\s/.test(text[bodyStart])
            ) {
                idx++;
                continue;
            }

            if (idx > 0 && /[0-9]/.test(text[idx - 1])) {
                idx++;
                continue;
            }

            let closeIdx = -1;
            for (let j = bodyStart; j < text.length; j++) {
                if (text[j] !== "$" || hasBackslashEscape(text, j)) continue;
                if (text[j + 1] === "$") break;
                if (j <= bodyStart || /\s/.test(text[j - 1])) continue;
                if (j + 1 < text.length && /[0-9]/.test(text[j + 1])) continue;
                closeIdx = j;
                break;
            }

            if (closeIdx < 0) {
                idx++;
                continue;
            }

            const source = text.slice(bodyStart, closeIdx);
            const from = pos + idx;
            const to = pos + closeIdx + 1;

            if (!source.trim() || overlapsMasked(from, to)) {
                idx = closeIdx + 1;
                continue;
            }

            spans.push({
                from,
                to,
                source,
                kind: "inline",
                isBlock: false,
            });
            idx = closeIdx + 1;
        }
    }

    return spans.sort((a, b) => a.from - b.from);
}

function scanDocumentMathSpans(state: EditorState): Decoration[] {
    const decorations: Decoration[] = [];
    const { doc, selection } = state;

    doc.descendants((node, pos) => {
        if (node.type.name === "code_block") {
            const lang = String(node.attrs.language ?? "").toLowerCase();
            if (lang === "math" || lang === "latex") {
                const nodeFrom = pos;
                const nodeTo = pos + node.nodeSize;
                const span: MathSpan = {
                    from: pos + 1,
                    to: pos + node.nodeSize - 1,
                    source: node.textContent,
                    kind: lang === "latex" ? "fence-latex" : "fence-math",
                    isBlock: true,
                };

                const isSelected = !selection.empty && selection.from <= nodeFrom && selection.to >= nodeTo;
                decorations.push(
                    Decoration.node(nodeFrom, nodeTo, {
                        class: "fm-math-fence-hidden",
                    }),
                );
                decorations.push(
                    Decoration.widget(
                        nodeTo,
                        () => buildRenderedMathElement(span, isSelected),
                        {
                            side: 1,
                            key: `fm-math-fence-${nodeFrom}-${nodeTo}-${span.source}-${isSelected}`,
                        },
                    ),
                );
            }
            return false;
        }

        if (node.type.name === "paragraph" || node.type.name === "heading") {
            const found = scanParagraphSpans(node, pos);
            for (const item of found) {
                // 独占行的多行块级公式
                if (item.kind === "display-multiline") {
                    const nodeTo = pos + node.nodeSize;
                    const isSelected = !selection.empty && selection.from <= pos && selection.to >= nodeTo;
                    decorations.push(
                        Decoration.node(pos, nodeTo, {
                            class: "fm-math-raw-hidden",
                        }),
                    );
                    decorations.push(
                        Decoration.widget(
                            nodeTo,
                            () => buildRenderedMathElement(item, isSelected),
                            {
                                side: 1,
                                key: `fm-math-${item.from}-${item.to}-${item.source}-${isSelected}`,
                            },
                        ),
                    );
                    continue;
                }

                // 其他公式（行内、单行块级）
                const isSelected = !selection.empty && selection.from <= item.from && selection.to >= item.to;
                decorations.push(
                    Decoration.inline(item.from, item.to, {
                        class: "fm-math-raw-hidden",
                    }),
                );
                decorations.push(
                    Decoration.widget(
                        item.from,
                        () => buildRenderedMathElement(item, isSelected),
                        {
                            side: 1,
                            key: `fm-math-${item.from}-${item.to}-${item.source}-${isSelected}`,
                        },
                    ),
                );
            }
            return false;
        }
        return true;
    });

    return decorations;
}

// ============================================================
// KaTeX 渲染器（通过 renderToString 生成标记）
// ============================================================

function buildRenderedMathElement(span: MathSpan, isSelected: boolean = false): HTMLElement {
    const host = document.createElement("span");
    host.className = span.isBlock ? "fm-math-block-node" : "fm-math-inline-node";

    // ★ 核心修改：选中时加上 fm-atomic-selected 类，触发与 hover 一致的高亮
    if (isSelected) {
        host.classList.add("fm-atomic-selected");
    }
    host.className = span.isBlock ? "fm-math-block-node" : "fm-math-inline-node";
    host.contentEditable = "false";
    host.setAttribute("data-finch-math", "true");
    host.setAttribute("data-finch-math-from", String(span.from));
    host.setAttribute("data-finch-math-to", String(span.to));
    host.setAttribute("data-finch-math-value", span.source);
    host.setAttribute("data-finch-math-syntax", span.kind);

    if (span.isBlock && !span.source.trim()) {
        const emptyEl = document.createElement("div");
        emptyEl.className = "fm-math-block-empty";
        emptyEl.textContent = (cachedMathTranslate ?? ((k: string) => k))("editor.mathBlockEmptyState");
        host.appendChild(emptyEl);
        return host;
    }

    if (!span.isBlock && !span.source.trim()) {
        const emptyInlineEl = document.createElement("span");
        emptyInlineEl.className = "fm-math-inline-empty";
        emptyInlineEl.textContent = (cachedMathTranslate ?? ((k: string) => k))("editor.inlineMathEmptyState");
        host.appendChild(emptyInlineEl);
        return host;
    }

    try {
        const html = katex.renderToString(span.source, {
            ...KATEX_OPTIONS,
            displayMode: span.isBlock,
        });

        host.innerHTML = html;
    } catch {
        host.classList.add("fm-math-fallback");
        host.textContent = span.source;
    }

    if (!span.isBlock) {
        const tailAnchor = document.createElement("span");
        tailAnchor.className = "fm-math-inline-tail-anchor";
        tailAnchor.setAttribute("aria-hidden", "true");
        host.appendChild(tailAnchor);
    }

    if (!span.isBlock) {
        const tail = document.createElement("span");
        tail.className = "fm-math-inline-tail";
        tail.textContent = "\u200B";
        tail.style.cssText =
            "display:inline-block;width:1px;height:1em;overflow:hidden;user-select:none;pointer-events:none;vertical-align:middle;";
        host.appendChild(tail);
    }

    return host;
}

function serializeEditedMath(value: string, kind: MathKind): string {
    const trimmed = value.trim();

    switch (kind) {
        case "inline":
            return `$${trimmed}$`;

        case "inline-code":
            return `$${"`"}${trimmed}${"`"}$`;

        case "display-inline":
            return `$$${trimmed}$$`;

        case "display-multiline":
            return `$$\n${trimmed}\n$$`;

        case "fence-math":
            return `\`\`\`math\n${value}\n\`\`\``;

        case "fence-latex":
            return `\`\`\`latex\n${value}\n\`\`\``;
    }
}

// ============================================================
// 悬浮编辑框控制器
// ============================================================

function measureLineWidth(text: string, refEl: HTMLElement): number {
    let widest = "";
    for (const line of text.split("\n")) {
        if (line.length > widest.length) widest = line;
    }

    const probe = document.createElement("span");
    const cs = window.getComputedStyle(refEl);
    probe.style.position = "fixed";
    probe.style.left = "-99999px";
    probe.style.top = "-99999px";
    probe.style.visibility = "hidden";
    probe.style.pointerEvents = "none";
    probe.style.whiteSpace = "pre";
    probe.style.fontFamily = cs.fontFamily;
    probe.style.fontSize = cs.fontSize;
    probe.style.fontWeight = cs.fontWeight;
    probe.style.letterSpacing = cs.letterSpacing;
    probe.textContent = widest || refEl.getAttribute("placeholder") || "";

    document.body.appendChild(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();

    return Math.ceil(width + 80);
}

function placeEditorPopup(
    popup: HTMLElement,
    anchor: HTMLElement,
    suggestedWidth: number,
    isBlock: boolean,
): void {
    const margin = 16;
    const bounds = anchor
        .closest(".finch-markdown, .milkdown-container, .ProseMirror")
        ?.getBoundingClientRect();

    const minX = bounds ? Math.max(margin, bounds.left + 8) : margin;
    const maxX = bounds
        ? Math.min(window.innerWidth - margin, bounds.right - 8)
        : window.innerWidth - margin;

    const minW = Math.min(isBlock ? 360 : 300, window.innerWidth - margin * 2);
    const maxW = Math.min(
        isBlock ? 680 : 720,
        window.innerWidth - margin * 2,
        Math.max(240, maxX - minX),
    );
    const width = Math.max(minW, Math.min(suggestedWidth, maxW));
    popup.style.width = `${width}px`;

    const rect = anchor.getBoundingClientRect();
    const actualW = popup.offsetWidth || width;
    const left = isBlock ? rect.left + rect.width / 2 - actualW / 2 : rect.left;
    popup.style.left = `${Math.max(margin, Math.min(left, window.innerWidth - actualW - margin))}px`;

    const maxH = Math.max(isBlock ? 180 : 160, window.innerHeight - margin * 2);
    popup.style.maxHeight = `${maxH}px`;

    const actualH = popup.offsetHeight;
    const below = window.innerHeight - rect.bottom - margin;
    const above = rect.top - margin;

    let top: number;
    if (below >= actualH + 8) {
        top = rect.bottom + 8;
    } else if (above >= actualH + 8) {
        top = rect.top - actualH - 8;
    } else {
        top = window.innerHeight - actualH - margin;
    }
    popup.style.top = `${Math.max(margin, Math.min(top, window.innerHeight - actualH - margin))}px`;
}

function openMathEditorModal(
    session: MathEditSession,
    anchor: HTMLElement,
    t: (key: string) => string,
    isMac: boolean,
    onSubmit: (nextSource: string) => void,
    onDismiss: () => void,
): {
    element: HTMLElement;
    dispose: () => void;
} {
    const popup = document.createElement("div");
    popup.className = session.isBlock ? "finch-math-editor is-block" : "finch-math-editor";

    const input = document.createElement("textarea");
    input.value = session.source;
    input.spellcheck = false;
    input.placeholder = t("editor.inputLatex");
    const errorBox = document.createElement("div");
    errorBox.className = "finch-math-error";

    const footer = document.createElement("div");
    footer.className = "finch-math-actions";

    const hint = document.createElement("span");
    hint.className = "finch-math-hint";
    hint.textContent = `${isMac ? "Cmd" : "Ctrl"}${t("modal.shortcutHint")}`;

    const actions = document.createElement("div");
    actions.className = "finch-math-btns";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.textContent = t("modal.cancelBtn");

    const confirmBtn = document.createElement("button");
    confirmBtn.type = "button";
    confirmBtn.className = "finch-math-confirm";
    confirmBtn.textContent = t("modal.okBtn");

    actions.append(cancelBtn, confirmBtn);
    footer.append(hint, actions);
    popup.append(input, errorBox, footer);
    document.body.appendChild(popup);

    const syncLayout = () => {
        const smartWidth = measureLineWidth(input.value, input);
        placeEditorPopup(popup, anchor, smartWidth, session.isBlock);

        const minTextareaH = session.isBlock ? 220 : 76;
        const maxTextareaH = Math.max(session.isBlock ? 140 : 110, window.innerHeight - 170);
        input.style.height = "auto";
        input.style.overflowY = "hidden";
        const nextH = Math.max(minTextareaH, Math.min(input.scrollHeight, maxTextareaH));
        input.style.height = `${nextH}px`;
        input.style.overflowY = input.scrollHeight > maxTextareaH ? "auto" : "hidden";

        placeEditorPopup(popup, anchor, smartWidth, session.isBlock);
    };

    syncLayout();

    let disposed = false;
    const dispose = () => {
        if (disposed) return;
        disposed = true;
        popup.remove();
        document.removeEventListener("pointerdown", handleOutsidePointer, true);
        document.removeEventListener("keydown", handleKey, true);
        document.removeEventListener("finchmark:close-editor-popups", dispose);
        window.removeEventListener("resize", syncLayout);
    };

    const commit = () => {
        const nextVal = input.value;
        try {
            katex.renderToString(nextVal, {
                ...KATEX_OPTIONS,
                displayMode: session.isBlock,
            });
        } catch {
            errorBox.textContent = t("modal.syntaxError");
            syncLayout();
            return;
        }
        dispose();
        onSubmit(nextVal);
    };

    const handleOutsidePointer = (ev: PointerEvent) => {
        if (!popup.contains(ev.target as Node)) {
            dispose();
            onDismiss();
        }
    };

    const handleKey = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") {
            ev.preventDefault();
            dispose();
            onDismiss();
        } else if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
            ev.preventDefault();
            commit();
        }
    };

    input.addEventListener("input", () => {
        if (errorBox.textContent) errorBox.textContent = "";
        syncLayout();
    });

    cancelBtn.addEventListener("click", () => {
        dispose();
        onDismiss();
    });

    confirmBtn.addEventListener("click", commit);

    document.addEventListener("pointerdown", handleOutsidePointer, true);
    document.addEventListener("keydown", handleKey, true);
    document.addEventListener("finchmark:close-editor-popups", dispose);
    window.addEventListener("resize", syncLayout);

    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);

    return {
        element: popup,
        dispose,
    };
}

// ============================================================
// Milkdown ProseMirror 入口（保持接口不变）
// ============================================================
function collectAtomicMathSpans(doc: PmNode): AtomicSpan[] {
    const spans: AtomicSpan[] = [];
    doc.descendants((node, pos) => {
        if (node.type.name === "code_block") {
            const lang = String(node.attrs.language ?? "").toLowerCase();
            if (lang === "math" || lang === "latex") {
                spans.push({
                    from: pos,
                    to: pos + node.nodeSize,
                    kind: "block",
                });
            }
            return false;
        }

        if (node.type.name === "paragraph" || node.type.name === "heading") {
            for (const s of scanParagraphSpans(node, pos)) {
                spans.push({
                    from: s.from,
                    to: s.to,
                    kind: s.isBlock ? "block" : "inline",
                });
            }
            return false;
        }

        return true;
    });
    return spans;
}

let cachedMathTranslate: ((key: string) => string) | null = null;
let cachedMathIsMac: boolean | null = null;
export function createMathPlugin(options: MathPluginOptions = {}) {
    const translate = options.t ?? ((key: string) => key);
    const isMac = Boolean(options.isMac);
    if (options.t) cachedMathTranslate = options.t;
    if (typeof options.isMac === "boolean") cachedMathIsMac = options.isMac;
    mountMathStylesheet();

    return $prose(() => {
        let openModal: {
            element: HTMLElement;
            dispose: () => void;
        } | null = null;

        return new Plugin({
            key: MATH_PLUGIN_KEY,

            view(view) {
                const container = (view.dom.closest(".milkdown-container") || view.dom.parentElement) as HTMLElement | null;

                const handleContainerMouseDown = (e: MouseEvent) => {
                    if (!view.editable) return;
                    if (e.target !== container) return;
                    const domRect = view.dom.getBoundingClientRect();
                    const posInfo = view.posAtCoords({ left: domRect.left + 1, top: e.clientY });

                    if (posInfo) {
                        const $pos = view.state.doc.resolve(posInfo.pos);
                        const start = $pos.start();
                        view.dispatch(
                            view.state.tr
                                .setSelection(TextSelection.create(view.state.doc, start))
                                .scrollIntoView()
                        );
                        view.focus();
                    }
                };

                if (container) {
                    container.addEventListener("mousedown", handleContainerMouseDown);
                }

                return {
                    update(view, prevState) {
                        // ★ 核心修复：手动同步 Widget 的选中高亮状态
                        // 因为 Widget DOM 可能被复用，依赖 key 重建有时不及时
                        if (!view.state.selection.eq(prevState.selection)) {
                            view.dom.querySelectorAll<HTMLElement>("[data-finch-math='true']").forEach(widget => {
                                const from = Number(widget.getAttribute("data-finch-math-from"));
                                const to = Number(widget.getAttribute("data-finch-math-to"));
                                if (Number.isNaN(from) || Number.isNaN(to)) return;

                                const sel = view.state.selection;
                                // 如果选区覆盖了当前公式，则加上高亮类
                                if (!sel.empty && sel.from <= from && sel.to >= to) {
                                    widget.classList.add("fm-atomic-selected");
                                } else {
                                    widget.classList.remove("fm-atomic-selected");
                                }
                            });
                        }

                        if (view.state.selection.eq(prevState.selection)) return;
                        const { selection } = view.state;
                        if (!(selection instanceof TextSelection) || !selection.empty) return;
                        const pos = selection.from;
                        const spans = collectAtomicMathSpans(view.state.doc);
                        const touchingInlineBoundary = spans.some(
                            (s) => s.kind === "inline" && (s.from === pos || s.to === pos),
                        );
                        if (touchingInlineBoundary) {
                            scheduleCaretVisibilitySync(view);
                        }
                    },
                    destroy() {
                        if (container) {
                            container.removeEventListener("mousedown", handleContainerMouseDown);
                        }
                        openModal?.dispose();
                        openModal = null;
                    },
                };
            },

            appendTransaction(transactions, _oldState, newState) {
                if (!transactions.some((tr) => tr.selectionSet || tr.docChanged)) {
                    return null;
                }
                const mathSpans = collectAtomicMathSpans(newState.doc);
                return constrainSelectionToAtomicSpans(newState, mathSpans);
            },

            props: {
                decorations(state) {
                    const baseDecos = scanDocumentMathSpans(state);
                    const mathSpans = collectAtomicMathSpans(state.doc);
                    const selSet = buildAtomicSelectionDecorations(state, mathSpans);
                    return DecorationSet.create(state.doc, [...baseDecos, ...selSet.find()]);
                },

                handleKeyDown(view, event) {
                    const mathSpans = collectAtomicMathSpans(view.state.doc);
                    return handleAtomicKeyDown(view, event, mathSpans);
                },

                handleDOMEvents: {
                    mousedown(view, event) {
                        const rawTarget = event.target as HTMLElement | null;
                        // 如果按下的目标是公式本体，阻止默认的光标选区移动（防止光标闪烁）
                        if (rawTarget?.closest("[data-finch-math='true']")) {
                            event.preventDefault();
                        }
                        return false;
                    },
                    click(view, event) {
                        const mathSpans = collectAtomicMathSpans(view.state.doc);
                        if (handleAtomicBlankClick(view, event, mathSpans)) {
                            event.preventDefault();
                            event.stopPropagation();
                            return true;
                        }

                        if (!view.editable) return false;

                        const rawTarget = event.target as HTMLElement | null;
                        // 点击行内公式右侧留白/尾部锚点时，将光标直接放到行内公式之后
                        if (rawTarget?.classList.contains("fm-math-inline-tail-anchor")) {
                            const host = rawTarget.closest("[data-finch-math='true']") as HTMLElement | null;
                            const to = Number(host?.getAttribute("data-finch-math-to"));
                            if (host && !Number.isNaN(to)) {
                                const safeTo = Math.max(0, Math.min(to, view.state.doc.content.size));
                                view.dispatch(
                                    view.state.tr
                                        .setSelection(TextSelection.create(view.state.doc, safeTo))
                                        .scrollIntoView(),
                                );
                                view.focus();
                                scheduleCaretVisibilitySync(view);
                                event.preventDefault();
                                event.stopPropagation();
                                return true;
                            }
                        }

                        const trigger = rawTarget?.closest(
                            "[data-finch-math='true']",
                        ) as HTMLElement | null;

                        if (!trigger) return false;

                        const from = Number(trigger.getAttribute("data-finch-math-from"));
                        const to = Number(trigger.getAttribute("data-finch-math-to"));
                        const source = trigger.getAttribute("data-finch-math-value") ?? "";
                        const kind = (trigger.getAttribute("data-finch-math-syntax") ??
                            "inline") as MathKind;
                        const isBlock = trigger.classList.contains("fm-math-block-node");

                        if (Number.isNaN(from) || Number.isNaN(to)) return false;

                        openModal?.dispose();
                        openModal = null;
                        openModal = openMathEditorModal(
                            { from, to, source, kind, isBlock },
                            trigger,
                            translate,
                            isMac,
                            (nextSource) => {
                                openModal = null;
                                const { state, dispatch } = view;
                                if (kind === "fence-math" || kind === "fence-latex") {
                                    dispatch(state.tr.insertText(nextSource, from, to));
                                } else if (kind === "inline-code") {
                                    let codeMark = null;

                                    state.doc.nodesBetween(from, to, (node) => {
                                        if (!node.isText) return;

                                        const mark = node.marks.find(
                                            (item) =>
                                                item.type.name === "inlineCode" ||
                                                item.type.name === "code_inline",
                                        );

                                        if (mark) {
                                            codeMark = mark;
                                            return false;
                                        }
                                    });

                                    if (!codeMark) {
                                        console.error("[FinchMark] 无法找到原公式的 inline-code Mark");
                                        return;
                                    }

                                    const tr = state.tr.replaceWith(from, to, [
                                        state.schema.text("$"),
                                        state.schema.text(nextSource, [codeMark]),
                                        state.schema.text("$"),
                                    ]);
                                    const afterPos = Math.min(from + nextSource.length + 2, tr.doc.content.size);
                                    tr.setSelection(TextSelection.create(tr.doc, afterPos));
                                    dispatch(tr);
                                    scheduleCaretVisibilitySync(view);
                                } else {
                                    const trimmed = nextSource.trim();
                                    const formatted =
                                        !isBlock && !trimmed
                                            ? "$\u200B$"
                                            : serializeEditedMath(nextSource, kind);

                                    const tr = state.tr
                                        .removeMark(from, to)
                                        .insertText(formatted, from, to);
                                    if (!isBlock) {
                                        const afterPos = Math.min(from + formatted.length, tr.doc.content.size);
                                        tr.setSelection(TextSelection.create(tr.doc, afterPos));
                                    }
                                    dispatch(tr);
                                    if (!isBlock) {
                                        scheduleCaretVisibilitySync(view);
                                    }
                                }
                                view.focus();
                            },
                            () => {
                                openModal = null;
                                view.focus();
                            },
                        );

                        event.preventDefault();
                        event.stopPropagation();
                        return true;
                    },
                },
            },
        });
    });
}

export type { MathKind };

export function openMathEditorAtRange(
    view: EditorView,
    anchor: HTMLElement,
    session: MathEditSession,
    options: MathPluginOptions = {},
): void {
    if (view.isDestroyed || !view.editable) return;
    const translate = options.t ?? cachedMathTranslate ?? ((key: string) => key);
    const isMac = typeof options.isMac === "boolean" ? options.isMac : Boolean(cachedMathIsMac);
    mountMathStylesheet();

    openMathEditorModal(
        session,
        anchor,
        translate,
        isMac,
        (nextSource) => {
            if (view.isDestroyed) return;
            const { state, dispatch } = view;
            const trimmed = nextSource.trim();
            const formatted =
                !session.isBlock && !trimmed
                    ? "$\u200B$"
                    : serializeEditedMath(nextSource, session.kind);
            const tr = state.tr.removeMark(session.from, session.to).insertText(formatted, session.from, session.to);
            if (!session.isBlock) {
                const afterPos = Math.min(session.from + formatted.length, tr.doc.content.size);
                tr.setSelection(TextSelection.create(tr.doc, afterPos));
            }
            dispatch(tr);
            view.focus();
        },
        () => {
            if (!view.isDestroyed) {
                view.focus();
            }
        },
    );
}
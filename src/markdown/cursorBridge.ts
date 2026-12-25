// src/markdown/cursorBridge.ts
// 分层跨视图光标映射层：
// 1. 块与行骨架对齐
// 2. 块内前缀与行内语法剥离
// 3. 局部上下文锚点 + 偏移落点解析

import { normalizeLineEndings } from "./normalizer";
import { parseMarkdown } from "./parser";

export interface CursorState {
    visibleOffset: number;
    leftContext: string;
    rightContext: string;
}

export interface ScrollState {
    ratio: number;
}

export interface VisibleMap {
    visible: string;
    posMap: number[];
}

export interface EnsureCaretVisibleOptions {
    marginPx?: number;
    behavior?: ScrollBehavior;
    alignRatio?: number;
}

interface TextSpan {
    text: string;
    offsets: number[];
}

const CONTEXT_WINDOW = 16;

// ================= 1. 块与行骨架判定 =================

const HR_LINE_RE = /^[ \t]*(?:---+|\*\*\*+|___+)[ \t]*$/;
const FENCE_OPEN_RE = /^[ \t]*(`{3,}|~{3,})(.*)$/;
const HIDDEN_FENCE_LANG_RE = /^(mermaid|math|latex)\b/i;
const HEADING_PREFIX_RE = /^(#{1,6})[ \t]+/;
const QUOTE_PREFIX_RE = /^[ \t]*>[ \t]?/;
const ALERT_HEADER_RE = /^[ \t]*>[ \t]*\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*$/i;
const STACK_LIST_PREFIX_RE = /^[ \t]*(?:[-*+]\s+)?\[stack(?::[xX])?\][ \t]*/i;
const LIST_ITEM_PREFIX_RE = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+(?:\[[ xX]\][ \t]+)?/;
const FOOTNOTE_DEF_RE = /^\[\^([^\]]+)\]:[ \t]*/;
const HARD_BREAK_TAIL_RE = /(?: {2,}|\\)$/;
const HTML_INLINE_WHITELIST_RE =
    /^<(\/?)\s*(kbd|u|sub|sup|del|s|ins|mark|br|details|summary|div|span|img)\b(?![^>]*\bon[a-z0-9_-]*\s*=)(?![^>]*\bstyle\s*=)([^>]*)>$/i;

function appendSpan(out: VisibleMap, span: TextSpan): void {
    for (let i = 0; i < span.text.length; i++) {
        out.visible += span.text[i];
        out.posMap.push(span.offsets[i]);
    }
}

function appendChar(out: VisibleMap, ch: string, offset: number): void {
    out.visible += ch;
    out.posMap.push(offset);
}

// ================= 2. 行内语法剥离（保留逐字符源码偏移） =================

function findMatchingParen(text: string, openParenIdx: number): number {
    if (text[openParenIdx] !== "(") return -1;
    let depth = 0;
    for (let i = openParenIdx; i < text.length; i++) {
        if (text[i] === "(") depth++;
        else if (text[i] === ")") {
            depth--;
            if (depth === 0) return i;
        }
    }
    return -1;
}

function isDelimiterOpen(text: string, pos: number, marker: string): boolean {
    const prev = pos > 0 ? text[pos - 1] : "";
    if (/[a-zA-Z0-9]/.test(prev)) return false;
    const next = text[pos + marker.length] ?? "";
    return Boolean(next) && !/\s/.test(next);
}

function matchMathEnd(text: string, start: number): number {
    if (text[start] !== "$") return -1;
    if (start > 0 && text[start - 1] === "\\") return -1;

    const isDouble = text[start + 1] === "$";
    const delim = isDouble ? "$$" : "$";
    let searchFrom = start + delim.length;

    while (searchFrom < text.length) {
        const closeIdx = text.indexOf(delim, searchFrom);
        if (closeIdx === -1) return -1;
        if (closeIdx > 0 && text[closeIdx - 1] === "\\") {
            searchFrom = closeIdx + delim.length;
            continue;
        }
        if (!isDouble) {
            const inner = text.slice(start + 1, closeIdx);
            if (!inner || /^\s/.test(inner) || /\s$/.test(inner)) return -1;
        }
        return closeIdx + delim.length;
    }
    return -1;
}

function extractInlineSpan(text: string, baseOffset: number, depth = 0): TextSpan {
    const chars: string[] = [];
    const offsets: number[] = [];

    if (depth > 8) {
        for (let i = 0; i < text.length; i++) {
            chars.push(text[i]);
            offsets.push(baseOffset + i);
        }
        return { text: chars.join(""), offsets };
    }

    let i = 0;
    while (i < text.length) {
        const ch = text[i];

        // 1. 转义字符 \x
        if (ch === "\\" && i + 1 < text.length) {
            chars.push(text[i + 1]);
            offsets.push(baseOffset + i);
            i += 2;
            continue;
        }

        // 2. 图片 ![alt](url) -> 渲染节点不占正文字符，偏移锚定到图片末尾
        if (ch === "!" && text[i + 1] === "[") {
            const closeBracket = text.indexOf("]", i + 2);
            if (closeBracket !== -1 && text[closeBracket + 1] === "(") {
                const closeParen = findMatchingParen(text, closeBracket + 1);
                if (closeParen !== -1) {
                    i = closeParen + 1;
                    continue;
                }
            }
        }

        // 3. 脚注引用 [^label] -> 渲染为上标/脚注标记，不输出字面量
        if (ch === "[" && text[i + 1] === "^") {
            const closeBracket = text.indexOf("]", i + 2);
            if (closeBracket !== -1) {
                i = closeBracket + 1;
                continue;
            }
        }

        // 4. 链接 [label](url) -> 仅保留 label
        if (ch === "[") {
            const closeBracket = text.indexOf("]", i + 1);
            if (closeBracket !== -1 && text[closeBracket + 1] === "(") {
                const closeParen = findMatchingParen(text, closeBracket + 1);
                if (closeParen !== -1) {
                    const inner = extractInlineSpan(
                        text.slice(i + 1, closeBracket),
                        baseOffset + i + 1,
                        depth + 1,
                    );
                    for (let k = 0; k < inner.text.length; k++) {
                        chars.push(inner.text[k]);
                        offsets.push(inner.offsets[k]);
                    }
                    i = closeParen + 1;
                    continue;
                }
            }
        }

        // 5. 行内代码 `...`（含 $`...`$）
        if (ch === "`") {
            let runEnd = i + 1;
            while (runEnd < text.length && text[runEnd] === "`") runEnd++;
            const ticks = runEnd - i;
            const close = text.indexOf("`".repeat(ticks), runEnd);
            if (close !== -1) {
                const isDollarWrappedMath =
                    i > 0 &&
                    text[i - 1] === "$" &&
                    !(i > 1 && text[i - 2] === "\\") &&
                    text[close + ticks] === "$";
                if (isDollarWrappedMath) {
                    i = close + ticks + 1;
                    continue;
                }
                for (let k = runEnd; k < close; k++) {
                    chars.push(text[k]);
                    offsets.push(baseOffset + k);
                }
                i = close + ticks;
                continue;
            }
        }

        // 6. 数学公式 $...$ / $$...$$ -> 渲染为公式节点，不输出源码定界符
        if (ch === "$") {
            const mathEnd = matchMathEnd(text, i);
            if (mathEnd !== -1) {
                i = mathEnd;
                continue;
            }
        }

        // 7. 强调 / 删除线 ** / __ / * / _ / ~~
        if (ch === "*" || ch === "_" || ch === "~") {
            const isDouble = text[i + 1] === ch;
            const marker = isDouble ? ch + ch : ch;
            if (ch !== "~" || isDouble) {
                if (isDelimiterOpen(text, i, marker)) {
                    const close = text.indexOf(marker, i + marker.length);
                    if (close !== -1) {
                        const inner = extractInlineSpan(
                            text.slice(i + marker.length, close),
                            baseOffset + i + marker.length,
                            depth + 1,
                        );
                        for (let k = 0; k < inner.text.length; k++) {
                            chars.push(inner.text[k]);
                            offsets.push(inner.offsets[k]);
                        }
                        i = close + marker.length;
                        continue;
                    }
                }
            }
        }

        // 8. 白名单行内 HTML 标签
        if (ch === "<") {
            const close = text.indexOf(">", i + 1);
            if (close !== -1) {
                const tag = text.slice(i, close + 1);
                if (HTML_INLINE_WHITELIST_RE.test(tag)) {
                    if (/^<br\s*\/?>$/i.test(tag)) {
                        chars.push("\n");
                        offsets.push(baseOffset + close);
                    }
                    i = close + 1;
                    continue;
                }
            }
        }

        chars.push(ch);
        offsets.push(baseOffset + i);
        i++;
    }

    return { text: chars.join(""), offsets };
}

// ================= 3. 块与行处理 =================

type BlockRole =
    | "hidden"
    | "hr"
    | "heading"
    | "code"
    | "quoteOrAlert"
    | "list"
    | "paragraph";

function classifyBlockRole(raw: string, protectedKind?: string): BlockRole {
    if (
        protectedKind === "yaml-frontmatter" ||
        protectedKind === "math-block" ||
        protectedKind === "html-block"
    ) {
        return "hidden";
    }

    const firstLine = raw.split("\n")[0] ?? "";
    const trimmedFirst = firstLine.trim();

    if (HR_LINE_RE.test(trimmedFirst)) return "hr";
    if (raw.trimStart().startsWith("$$")) return "hidden";
    if (/^<[a-zA-Z][a-zA-Z0-9-]*[\s>/]/.test(trimmedFirst)) return "hidden";

    if (protectedKind === "alert-block" || ALERT_HEADER_RE.test(firstLine) || /^[ \t]*>/.test(firstLine)) {
        return "quoteOrAlert";
    }
    if (HEADING_PREFIX_RE.test(firstLine)) return "heading";
    if (STACK_LIST_PREFIX_RE.test(firstLine) || LIST_ITEM_PREFIX_RE.test(firstLine)) {
        return "list";
    }

    const fenceMatch = firstLine.match(FENCE_OPEN_RE);
    if (fenceMatch) {
        const lang = (fenceMatch[2] ?? "").trim();
        if (HIDDEN_FENCE_LANG_RE.test(lang)) return "hidden";
        return "code";
    }

    return "paragraph";
}

function stripLinePrefixForRole(
    line: string,
    role: BlockRole,
    lineIndex: number,
): { prefixLen: number; skipLine: boolean } {
    let prefixLen = 0;

    if (role === "heading") {
        const hm = line.match(HEADING_PREFIX_RE);
        if (hm) prefixLen = hm[0].length;
        return { prefixLen, skipLine: false };
    }

    if (role === "quoteOrAlert" || /^[ \t]*>/.test(line)) {
        if (lineIndex === 0 && ALERT_HEADER_RE.test(line)) {
            return { prefixLen: line.length, skipLine: true };
        }
        const qm = line.match(QUOTE_PREFIX_RE);
        if (qm) prefixLen = qm[0].length;

        const afterQuote = line.slice(prefixLen);
        // Alert/引用块内嵌套围栏行跳过
        if (FENCE_OPEN_RE.test(afterQuote)) {
            return { prefixLen: line.length, skipLine: true };
        }

        const lm = afterQuote.match(LIST_ITEM_PREFIX_RE);
        if (lm) {
            prefixLen += lm[0].length;
        }
        return { prefixLen, skipLine: false };
    }

    if (role === "list") {
        const rm = line.match(STACK_LIST_PREFIX_RE);
        if (rm) {
            prefixLen = rm[0].length;
        } else {
            const lm = line.match(LIST_ITEM_PREFIX_RE);
            if (lm) prefixLen = lm[0].length;
        }
        return { prefixLen, skipLine: false };
    }

    // 普通段落或脚注延续缩进行：剥离行首缩进与脚注定义前缀 [^id]:
    const indentMatch = line.match(/^(?: {4}|\t)+/);
    if (indentMatch) {
        prefixLen = indentMatch[0].length;
    }
    const fnMatch = line.slice(prefixLen).match(FOOTNOTE_DEF_RE);
    if (fnMatch) {
        prefixLen += fnMatch[0].length;
    }
    return { prefixLen, skipLine: false };
}

function appendBlockToVisibleMap(
    rawBlock: string,
    role: BlockRole,
    baseOffset: number,
    out: VisibleMap,
): void {
    if (role === "hidden" || role === "hr") return;

    const lines = rawBlock.split("\n");

    if (role === "code") {
        let inside = false;
        let fenceChars = "";
        let cursor = 0;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const fm = line.match(FENCE_OPEN_RE);
            if (fm) {
                const token = fm[1];
                if (!inside) {
                    inside = true;
                    fenceChars = token[0];
                } else if (token[0] === fenceChars && token.length >= 3) {
                    inside = false;
                    fenceChars = "";
                }
                cursor += line.length + 1;
                continue;
            }

            if (inside) {
                for (let k = 0; k < line.length; k++) {
                    appendChar(out, line[k], baseOffset + cursor + k);
                }
                if (i < lines.length - 1) {
                    appendChar(out, "\n", baseOffset + cursor + line.length);
                }
            }
            cursor += line.length + 1;
        }
        return;
    }

    let lineCursor = 0;
    let emittedAnyLine = false;

    for (let li = 0; li < lines.length; li++) {
        const line = lines[li];
        const { prefixLen, skipLine } = stripLinePrefixForRole(line, role, li);

        if (skipLine) {
            lineCursor += line.length + 1;
            continue;
        }

        // 多行脚注或块内续行若在段落中出现新行，补充行间分隔
        if (emittedAnyLine && role === "paragraph" && li > 0) {
            appendChar(out, "\n", baseOffset + lineCursor);
        }

        const hasHardBreak = li < lines.length - 1 && HARD_BREAK_TAIL_RE.test(line);
        let content = line.slice(prefixLen);
        if (hasHardBreak) {
            content = content.replace(HARD_BREAK_TAIL_RE, "");
        }

        const span = extractInlineSpan(content, baseOffset + lineCursor + prefixLen);
        appendSpan(out, span);
        emittedAnyLine = true;

        if (hasHardBreak) {
            appendChar(out, "\n", baseOffset + lineCursor + line.length);
        }

        lineCursor += line.length + 1;
    }
}

export function buildPmVisibleMap(pmDoc: any): VisibleMap {
    const out: VisibleMap = { visible: "", posMap: [] };
    let blockStart = 0;

    for (let i = 0; i < pmDoc.childCount; i++) {
        const block = pmDoc.child(i);

        if (i > 0) {
            appendChar(out, "\n", blockStart);
        }

        const contentBase = blockStart + 1;
        block.descendants((node: any, pos: number) => {
            if (node.isText && typeof node.text === "string") {
                for (let k = 0; k < node.text.length; k++) {
                    appendChar(out, node.text[k], contentBase + pos + k);
                }
                return false;
            }
            if (node.isLeaf) {
                if (node.type.name === "hard_break") {
                    appendChar(out, "\n", contentBase + pos);
                }
                return false;
            }
            return true;
        });

        blockStart += block.nodeSize;
    }

    return out;
}

export function buildSourceVisibleMap(source: string): VisibleMap {
    const lf = normalizeLineEndings(source, "\n");
    const parsed = parseMarkdown(lf);
    const out: VisibleMap = { visible: "", posMap: [] };

    const nodes = parsed.document.nodes;
    for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const startOffset = node.meta?.startOffset ?? 0;

        if (i > 0) {
            appendChar(out, "\n", startOffset);
        }

        const role = classifyBlockRole(node.raw, node.meta?.protectedKind);
        appendBlockToVisibleMap(node.raw, role, startOffset, out);
    }

    return out;
}

// ================= 4. 光标状态构建与局部锚点解析 =================

function findVisibleOffsetForPos(map: VisibleMap, pos: number): number {
    const { posMap } = map;
    if (posMap.length === 0) return 0;

    let bestIdx = 0;
    let bestDist = Infinity;

    for (let i = 0; i < posMap.length; i++) {
        const dBefore = Math.abs(posMap[i] - pos);
        if (dBefore < bestDist) {
            bestDist = dBefore;
            bestIdx = i;
        }
        const dAfter = Math.abs(posMap[i] + 1 - pos);
        if (dAfter < bestDist) {
            bestDist = dAfter;
            bestIdx = i + 1;
        }
    }

    return bestIdx;
}

function makeCursorState(map: VisibleMap, visibleOffset: number): CursorState {
    const safeOffset = Math.max(0, Math.min(visibleOffset, map.visible.length));
    return {
        visibleOffset: safeOffset,
        leftContext: map.visible.slice(Math.max(0, safeOffset - CONTEXT_WINDOW), safeOffset),
        rightContext: map.visible.slice(
            safeOffset,
            Math.min(map.visible.length, safeOffset + CONTEXT_WINDOW),
        ),
    };
}

export function createCursorStateFromPm(pmDoc: any, pmPos: number): CursorState {
    const map = buildPmVisibleMap(pmDoc);
    return makeCursorState(map, findVisibleOffsetForPos(map, pmPos));
}

export function createCursorStateFromSource(source: string, sourceOffset: number): CursorState {
    const map = buildSourceVisibleMap(source);
    return makeCursorState(map, findVisibleOffsetForPos(map, sourceOffset));
}

function findBestContextMatch(
    haystack: string,
    needle: string,
    anchorInsideNeedle: number,
    target: number,
    searchStart: number,
    searchEnd: number,
): number | null {
    if (!needle) return null;
    const slice = haystack.slice(searchStart, searchEnd);
    let from = 0;
    let bestOffset: number | null = null;
    let bestDist = Infinity;

    while (from <= slice.length - needle.length) {
        const found = slice.indexOf(needle, from);
        if (found === -1) break;
        const candidate = searchStart + found + anchorInsideNeedle;
        const dist = Math.abs(candidate - target);
        if (dist < bestDist) {
            bestDist = dist;
            bestOffset = candidate;
        }
        from = found + 1;
    }

    return bestOffset;
}

function resolveVisibleOffset(visible: string, state: CursorState): number {
    const maxLen = visible.length;
    const target = Math.max(0, Math.min(state.visibleOffset, maxLen));

    const left = visible.slice(Math.max(0, target - state.leftContext.length), target);
    const right = visible.slice(target, target + state.rightContext.length);
    const leftOk = !state.leftContext || left === state.leftContext.slice(-left.length);
    const rightOk = !state.rightContext || right === state.rightContext.slice(0, right.length);
    if (leftOk && rightOk) {
        return target;
    }

    // 优先在当前行/邻近窗口内做上下文匹配，避免跨块漂移或长文远跳
    const lineStart = visible.lastIndexOf("\n", Math.max(0, target - 1)) + 1;
    const nextNewline = visible.indexOf("\n", target);
    const lineEnd = nextNewline === -1 ? maxLen : nextNewline;

    const combined = state.leftContext + state.rightContext;
    const candidates: Array<{ needle: string; anchor: number }> = [];
    if (combined.length >= 4) {
        candidates.push({ needle: combined, anchor: state.leftContext.length });
    }
    if (state.leftContext.length >= 3) {
        candidates.push({ needle: state.leftContext, anchor: state.leftContext.length });
    }
    if (state.rightContext.length >= 3) {
        candidates.push({ needle: state.rightContext, anchor: 0 });
    }

    for (const { needle, anchor } of candidates) {
        const inLine = findBestContextMatch(
            visible,
            needle,
            anchor,
            target,
            Math.max(0, lineStart - 8),
            Math.min(maxLen, lineEnd + 8),
        );
        if (inLine !== null) {
            return Math.max(0, Math.min(inLine, maxLen));
        }
    }

    for (const { needle, anchor } of candidates) {
        const nearby = findBestContextMatch(
            visible,
            needle,
            anchor,
            target,
            Math.max(0, target - 180),
            Math.min(maxLen, target + 180),
        );
        if (nearby !== null) {
            return Math.max(0, Math.min(nearby, maxLen));
        }
    }

    return target;
}

function resolveOffsetFromVisibleMap(map: VisibleMap, state: CursorState): number {
    const visibleOffset = resolveVisibleOffset(map.visible, state);
    const { posMap, visible } = map;
    if (posMap.length === 0) return 0;

    if (visibleOffset <= 0) return Math.max(0, posMap[0]);
    if (visibleOffset >= visible.length) {
        return Math.max(0, posMap[posMap.length - 1] + 1);
    }

    if (visible[visibleOffset - 1] === "\n") {
        return Math.max(0, posMap[visibleOffset]);
    }

    const prevPos = posMap[visibleOffset - 1];
    const currPos = posMap[visibleOffset];
    if (typeof prevPos === "number") {
        if (typeof currPos === "number" && currPos > prevPos) {
            return Math.min(currPos, prevPos + 1);
        }
        return prevPos + 1;
    }

    return Math.max(0, currPos ?? 0);
}

export function resolveCursorStateToPm(pmDoc: any, state: CursorState): number {
    return resolveOffsetFromVisibleMap(buildPmVisibleMap(pmDoc), state);
}

export function resolveCursorStateToSource(source: string, state: CursorState): number {
    return resolveOffsetFromVisibleMap(buildSourceVisibleMap(source), state);
}

// ================= 5. 滚动条与可视区间对齐 =================

export function captureScrollRatio(el: HTMLElement | null): ScrollState {
    if (!el) return { ratio: 0 };
    const max = Math.max(1, el.scrollHeight - el.clientHeight);
    return { ratio: Math.max(0, Math.min(1, el.scrollTop / max)) };
}

export function applyScrollRatio(el: HTMLElement | null, state: ScrollState): void {
    if (!el) return;
    const max = Math.max(0, el.scrollHeight - el.clientHeight);
    const clampedRatio = Math.max(0, Math.min(1, state.ratio));
    el.scrollTop = clampedRatio * max;
}

export function ensureVerticalRangeVisible(
    container: HTMLElement | null,
    targetTopInContent: number,
    targetBottomInContent: number,
    options: EnsureCaretVisibleOptions = {},
): boolean {
    if (!container) return false;

    const {
        marginPx = 32,
        behavior = "instant" as ScrollBehavior,
        alignRatio = 0.35,
    } = options;

    const clientHeight = container.clientHeight;
    if (clientHeight <= 0) return false;

    const viewTop = container.scrollTop + marginPx;
    const viewBottom = container.scrollTop + clientHeight - marginPx;
    if (targetTopInContent >= viewTop && targetBottomInContent <= viewBottom) {
        return false;
    }

    const maxScrollTop = Math.max(0, container.scrollHeight - clientHeight);
    const targetHeight = Math.max(0, targetBottomInContent - targetTopInContent);
    const desiredTop =
        targetTopInContent -
        Math.max(0, Math.min(1, alignRatio)) * Math.max(0, clientHeight - targetHeight);
    const nextScrollTop = Math.max(0, Math.min(maxScrollTop, desiredTop));

    if (Math.abs(nextScrollTop - container.scrollTop) < 1) return false;

    container.scrollTo({ top: nextScrollTop, behavior });
    return true;
}

export function ensureSourceLineVisible(
    container: HTMLElement | null,
    lineIndex: number,
    totalLines: number,
    options: EnsureCaretVisibleOptions = {},
): boolean {
    if (!container || totalLines <= 0) return false;

    const safeLine = Math.max(0, Math.min(lineIndex, totalLines - 1));
    const totalHeight = container.scrollHeight;
    if (totalHeight <= container.clientHeight) return false;

    const lineHeight = totalHeight / totalLines;
    const top = safeLine * lineHeight;
    const bottom = top + lineHeight;

    return ensureVerticalRangeVisible(container, top, bottom, options);
}

// ================= 6. 开发期对齐检查 =================

export function assertVisibleAligned(
    pmMap: VisibleMap,
    sourceMap: VisibleMap,
    context = "",
): void {
    if (!import.meta.env?.DEV) return;
    if (pmMap.visible === sourceMap.visible) return;

    let diffAt = 0;
    const n = Math.min(pmMap.visible.length, sourceMap.visible.length);
    while (diffAt < n && pmMap.visible[diffAt] === sourceMap.visible[diffAt]) diffAt++;

    const win = 24;
    console.warn(
        `[cursorBridge] visible mismatch ${context} at char ${diffAt}\n` +
        `  PM : ...${JSON.stringify(pmMap.visible.slice(Math.max(0, diffAt - win), diffAt + win))}...\n` +
        `  SRC: ...${JSON.stringify(sourceMap.visible.slice(Math.max(0, diffAt - win), diffAt + win))}...`,
    );
}
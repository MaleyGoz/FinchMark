// src/composables/outline.ts — 文档大纲提取与跨视图光标状态构建

import { createCursorStateFromSource, type CursorState } from "../markdown/cursorBridge";
import { normalizeLineEndings } from "../markdown/normalizer";
import { parseMarkdown } from "../markdown/parser";

export interface OutlineItem {
    id: string;
    level: number; // 1 ~ 6
    text: string;
    lineNumber: number; // 1-based 源码行号
    sourceOffset: number; // 标题行在 LF 源码中的字符偏移
}

const ATX_HEADING_RE = /^(#{1,6})[ \t]+(.+?)[ \t]*#*$/;

function stripInlineSyntaxForLabel(raw: string): string {
    return raw
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/`+([^`]+)`+/g, "$1")
        .replace(/(\*\*|__|~~|\*|_)/g, "")
        .replace(/<[^>]+>/g, "")
        .trim();
}

/**
 * 从 Markdown 正文提取 h1~h6 大纲列表（跳过围栏代码块与多行受保护块内部）
 */
export function extractMarkdownOutline(rawMarkdown: string): OutlineItem[] {
    if (!rawMarkdown) return [];

    const lfText = normalizeLineEndings(rawMarkdown, "\n");
    const { document } = parseMarkdown(lfText);
    const items: OutlineItem[] = [];

    const lines = lfText.split("\n");
    let lineStartOffset = 0;
    const lineOffsets: number[] = [];
    for (let i = 0; i < lines.length; i++) {
        lineOffsets.push(lineStartOffset);
        lineStartOffset += lines[i].length + 1;
    }

    const getLineNumberAt = (offset: number): number => {
        let low = 0;
        let high = lineOffsets.length - 1;
        let ans = 0;
        while (low <= high) {
            const mid = (low + high) >> 1;
            if (lineOffsets[mid] <= offset) {
                ans = mid;
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return ans + 1;
    };

    for (const node of document.nodes) {
        if (node.type === "protected") continue;

        const blockStart = node.meta?.startOffset ?? 0;
        const blockLines = node.raw.split("\n");
        let relCursor = 0;
        let inFence = false;
        let fenceChar = "";
        let fenceLen = 0;

        for (let i = 0; i < blockLines.length; i++) {
            const line = blockLines[i];
            const absOffset = blockStart + relCursor;
            relCursor += line.length + 1;

            const fenceMatch = line.match(/^[ \t]*(`{3,}|~{3,})/);
            if (fenceMatch) {
                const token = fenceMatch[1];
                if (!inFence) {
                    inFence = true;
                    fenceChar = token[0];
                    fenceLen = token.length;
                } else if (token[0] === fenceChar && token.length >= fenceLen) {
                    inFence = false;
                    fenceChar = "";
                    fenceLen = 0;
                }
                continue;
            }
            if (inFence) continue;

            const match = line.match(ATX_HEADING_RE);
            if (!match) continue;

            const level = match[1].length;
            const cleanText = stripInlineSyntaxForLabel(match[2] ?? "");
            if (!cleanText) continue;

            const titleBody = match[2] ?? "";
            const bodyIdxInLine = line.indexOf(titleBody);
            const targetOffset =
                bodyIdxInLine >= 0
                    ? absOffset + bodyIdxInLine
                    : absOffset + match[1].length + 1;
            const lineNumber = getLineNumberAt(absOffset);

            items.push({
                id: `heading-${items.length}-${lineNumber}-${targetOffset}`,
                level,
                text: cleanText,
                lineNumber,
                sourceOffset: targetOffset,
            });
        }
    }

    return items;
}

/**
 * 将大纲标题的源码偏移转换为跨视图 CursorState
 */
export function buildOutlineCursorState(
    rawMarkdown: string,
    item: OutlineItem,
): CursorState {
    const lfText = normalizeLineEndings(rawMarkdown, "\n");
    const clampedOffset = Math.max(0, Math.min(item.sourceOffset, lfText.length));
    return createCursorStateFromSource(lfText, clampedOffset);
}

export type MarkdownOutlineJumpHandler = (cursorState: CursorState) => void;

let markdownOutlineJumpHandler: MarkdownOutlineJumpHandler | null = null;

export function registerMarkdownOutlineJump(
    handler: MarkdownOutlineJumpHandler | null,
): void {
    markdownOutlineJumpHandler = handler;
}

export function triggerMarkdownOutlineJump(cursorState: CursorState): void {
    markdownOutlineJumpHandler?.(cursorState);
}
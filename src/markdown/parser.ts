// src/markdown/parser.ts — 轻量块级解析器（切分块、保护多行块、标记 GFM 与异构块）

import { classifyBlock } from "./classifier";
import { normalizeLineEndings } from "./normalizer";
import type {
    LineEnding,
    MarkdownDocument,
    MarkdownNode,
    ParseResult,
} from "./types";

const DOCUMENT_VERSION = 1;
const SINGLE_LINE_MATH_BLOCK_RE = /^\$\$(?!\$)(?:\\.|[^\\\n$])+?\$\$$/;
const HTML_VOID_TAGS = new Set([
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
]);

function detectLineEnding(raw: string): LineEnding {
    return raw.includes("\r\n") ? "\r\n" : "\n";
}

function createNodeId(index: number): string {
    return `md-block-${index + 1}`;
}

/**
 * 将规范化为 LF 的 Markdown 文本按“顶层块”切分：
 * - 绝不 trim() 块内容，保留原始缩进与偏移。
 * - 围栏代码块、YAML 前言、$$ 块级公式、多行 HTML 容器视为完整块。
 * - 遇到多行构造闭合标签/标记时，立即 flush 当前块，防止后续普通段落被误伤。
 * - 其余块严格按空行分隔。
 */
function splitIntoRawBlocks(lfText: string): Array<{
    raw: string;
    startOffset: number;
    endOffset: number;
}> {
    const lines = lfText.split("\n");
    const blocks: Array<{ raw: string; startOffset: number; endOffset: number }> = [];

    let currentLines: string[] = [];
    let currentStart = 0;
    let cursor = 0;

    let inFence = false;
    let fenceChar = "";
    let fenceLen = 0;

    let inMathBlock = false;
    let inYamlFrontmatter = false;
    let htmlTagStack: string[] = [];

    const flushCurrent = (endPos: number) => {
        if (currentLines.length === 0) return;

        // 原始内容直接拼接，不 trim
        const rawContent = currentLines.join("\n");
        // 去掉块首尾的纯空行，但保留行内缩进
        const cleanRaw = rawContent.replace(/^\n+|\n+$/g, "");

        if (cleanRaw.length > 0) {
            // 计算精确的偏移量（基于去掉首尾空行后的位置）
            const startTrimCount = rawContent.length - rawContent.replace(/^\n+/, "").length;
            const actualStart = currentStart + startTrimCount;

            blocks.push({
                raw: cleanRaw,
                startOffset: actualStart,
                endOffset: actualStart + cleanRaw.length,
            });
        }
        currentLines = [];
        currentStart = endPos;
    };

    const isInsideMultiLineConstruct = () =>
        inFence || inMathBlock || inYamlFrontmatter || htmlTagStack.length > 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineStart = cursor;
        const lineEnd = lineStart + line.length;
        const trimmed = line.trim();

        if (currentLines.length === 0) {
            currentStart = lineStart;
        }

        // 1. YAML 前言（仅文档最开头）
        if (i === 0 && trimmed === "---") {
            inYamlFrontmatter = true;
            currentLines.push(line);
            cursor = lineEnd + 1;
            continue;
        }
        if (inYamlFrontmatter) {
            currentLines.push(line);
            if (trimmed === "---" || trimmed === "...") {
                inYamlFrontmatter = false;
                flushCurrent(lineEnd + 1); // 闭合立即 flush
            }
            cursor = lineEnd + 1;
            continue;
        }

        // 2. 围栏代码块（``` 或 ~~~）
        const fenceMatch = line.match(/^[ \t]*(`{3,}|~{3,})(.*)$/);
        if (fenceMatch) {
            const marker = fenceMatch[1];
            const ch = marker[0];
            const len = marker.length;

            if (!inFence) {
                inFence = true;
                fenceChar = ch;
                fenceLen = len;
            } else if (
                ch === fenceChar &&
                len >= fenceLen &&
                (fenceMatch[2] ?? "").trim().length === 0
            ) {
                inFence = false;
                fenceChar = "";
                fenceLen = 0;
                currentLines.push(line);
                flushCurrent(lineEnd + 1); // 闭合立即 flush
                cursor = lineEnd + 1;
                continue;
            }
            currentLines.push(line);
            cursor = lineEnd + 1;
            continue;
        }
        if (inFence) {
            currentLines.push(line);
            cursor = lineEnd + 1;
            continue;
        }

        // 3. 块级数学公式（支持独占行 $$ ... $$ 与单行 $$...$$）
        if (!inMathBlock && SINGLE_LINE_MATH_BLOCK_RE.test(trimmed)) {
            if (currentLines.length > 0) {
                flushCurrent(lineStart);
                currentStart = lineStart;
            }
            currentLines.push(line);
            flushCurrent(lineEnd + 1);
            cursor = lineEnd + 1;
            continue;
        }
        if (trimmed === "$$") {
            if (!inMathBlock && currentLines.length > 0) {
                flushCurrent(lineStart);
                currentStart = lineStart;
            }
            inMathBlock = !inMathBlock;
            currentLines.push(line);
            if (!inMathBlock) {
                flushCurrent(lineEnd + 1); // 闭合立即 flush
            }
            cursor = lineEnd + 1;
            continue;
        }
        if (inMathBlock) {
            currentLines.push(line);
            cursor = lineEnd + 1;
            continue;
        }

        // 4. 块级 HTML 开闭标签追踪
        let shouldFlushHtml = false;
        if (!inMathBlock && !inFence) {
            const tagMatches = [
                ...line.matchAll(
                    /<(\/?)(div|section|article|aside|header|footer|main|nav|center|details|summary|figure|figcaption|iframe|style|script|table|tbody|thead|tfoot|tr|td|th)\b[^>]*>/gi,
                ),
            ];
            for (const m of tagMatches) {
                const isClosing = m[1] === "/";
                const tagName = m[2].toLowerCase();
                const isSelfClosing =
                    /\/\s*>$/.test(m[0]) || HTML_VOID_TAGS.has(tagName);
                if (isSelfClosing) continue;
                if (!isClosing) {
                    htmlTagStack.push(tagName);
                } else if (
                    htmlTagStack.length > 0 &&
                    htmlTagStack[htmlTagStack.length - 1] === tagName
                ) {
                    htmlTagStack.pop();
                    if (htmlTagStack.length === 0) {
                        shouldFlushHtml = true;
                    }
                }
            }
        }

        // 如果 HTML 块闭合，立即 flush 并跳过后续处理
        if (shouldFlushHtml) {
            currentLines.push(line);
            flushCurrent(lineEnd + 1);
            cursor = lineEnd + 1;
            continue;
        }

        // 5. 空行处理：不在多行结构内时，空行作为块分隔点
        if (trimmed.length === 0 && !isInsideMultiLineConstruct()) {
            flushCurrent(lineEnd + 1);
            cursor = lineEnd + 1;
            continue;
        }

        currentLines.push(line);
        cursor = lineEnd + 1;
    }

    if (currentLines.length > 0) {
        flushCurrent(cursor);
    }

    return blocks;
}

/**
 * 解析原始 Markdown 文本为 FinchMark 混合文档结构
 */
export function parseMarkdown(rawMarkdown: string): ParseResult {
    const lineEnding = detectLineEnding(rawMarkdown);
    const lfText = normalizeLineEndings(rawMarkdown, "\n");
    const rawBlocks = splitIntoRawBlocks(lfText);

    let hasProtectedBlocks = false;

    const nodes: MarkdownNode[] = rawBlocks.map((block, index) => {
        const classification = classifyBlock(block.raw, {
            startOffset: block.startOffset,
        });
        if (classification.type === "protected") {
            hasProtectedBlocks = true;
        }

        return {
            id: createNodeId(index),
            type: classification.type,
            raw: block.raw,
            text: block.raw, // 保留兼容，但引擎内部不再使用
            meta: {
                protectedKind: classification.protectedKind,
                draggable: classification.draggable,
                startOffset: block.startOffset,
                endOffset: block.endOffset,
                extra: {
                    editable: classification.editable,
                },
            },
        };
    });

    const document: MarkdownDocument = {
        version: DOCUMENT_VERSION,
        nodes,
        lineEnding,
        hasProtectedBlocks,
    };

    return {
        document,
        hasProtectedBlocks,
    };
}
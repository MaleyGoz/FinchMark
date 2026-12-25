// src/markdown/normalizer.ts — Markdown 规范化器（纯文本收敛与幂等性）

import type { LineEnding, NormalizeOptions } from "./types";

const DEFAULT_LINE_ENDING: LineEnding = "\n";
const DEFAULT_MAX_CONSECUTIVE_BLANK_LINES = 1; // 最多保留 1 个空行（即连续最多两个 \n）
const SINGLE_LINE_MATH_BLOCK_RE = /^\$\$(?!\$)(?:\\.|[^\\\n$])+?\$\$$/;

/**
 * 统一换行符为指定风格（默认 '\n'）
 */
export function normalizeLineEndings(
    input: string,
    lineEnding: LineEnding = DEFAULT_LINE_ENDING,
): string {
    const lfText = input.replace(/\r\n?/g, "\n");
    return lineEnding === "\r\n" ? lfText.replace(/\n/g, "\r\n") : lfText;
}

/**
 * 控制受保护构造外的连续纯空行数量。
 * 注意：只折叠真正的空行（\n{3,}），绝对不触碰 <br />。
 */
export function limitBlankLinesOutsideProtected(
    lfMarkdown: string,
    maxBlankLines: number,
): string {
    const safeMax = Math.max(0, Math.floor(maxBlankLines));
    const lines = lfMarkdown.split("\n");
    const output: string[] = [];

    let inYamlFrontmatter = false;
    let inFence = false;
    let fenceMarker = "";
    let fenceLen = 0;
    let inMathBlock = false;

    // 简化版 HTML 追踪，用于防止 normalizer 误伤 HTML 内部结构
    let htmlTagStack: string[] = [];

    let consecutiveBlankCount = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        // 0. YAML 前言追踪（仅文档最开头）
        if (i === 0 && trimmed === "---") {
            inYamlFrontmatter = true;
            consecutiveBlankCount = 0;
            output.push(line);
            continue;
        }
        if (inYamlFrontmatter) {
            output.push(line);
            if (trimmed === "---" || trimmed === "...") {
                inYamlFrontmatter = false;
                consecutiveBlankCount = 0;
            }
            continue;
        }

        // 1. Fence 追踪
        const fenceMatch = line.match(/^[ \t]*(`{3,}|~{3,})/);
        if (fenceMatch) {
            const rawMarker = fenceMatch[1];
            const ch = rawMarker[0];
            const len = rawMarker.length;
            if (!inFence) {
                inFence = true;
                fenceMarker = ch;
                fenceLen = len;
            } else if (ch === fenceMarker && len >= fenceLen) {
                inFence = false;
                fenceMarker = "";
                fenceLen = 0;
            }
            consecutiveBlankCount = 0;
            output.push(line);
            continue;
        }

        // 2. Math 追踪（支持单行 $$...$$ 与独占行 $$）
        if (!inFence && !inMathBlock && SINGLE_LINE_MATH_BLOCK_RE.test(trimmed)) {
            consecutiveBlankCount = 0;
            output.push(line);
            continue;
        }
        if (trimmed === "$$" && !inFence) {
            inMathBlock = !inMathBlock;
            if (!inMathBlock) {
                consecutiveBlankCount = 0;
            }
            output.push(line);
            continue;
        }

        // 3. HTML 粗略追踪
        if (!inFence && !inMathBlock) {
            const tagMatches = [
                ...line.matchAll(
                    /<(\/?)(div|section|article|aside|header|footer|main|nav|center|details|summary|figure|figcaption|iframe|style|script|table|tbody|thead|tfoot|tr|td|th)\b[^>]*>/gi,
                ),
            ];
            for (const m of tagMatches) {
                const isClosing = m[1] === "/";
                const tagName = m[2].toLowerCase();
                if (/\/\s*>$/.test(m[0])) continue;
                if (!isClosing) {
                    htmlTagStack.push(tagName);
                } else if (
                    htmlTagStack.length > 0 &&
                    htmlTagStack[htmlTagStack.length - 1] === tagName
                ) {
                    htmlTagStack.pop();
                }
            }
        }

        const isInsideProtected = inFence || inMathBlock || htmlTagStack.length > 0;

        // 如果在保护块内，原样输出，不参与空行折叠
        if (isInsideProtected) {
            output.push(line);
            continue;
        }

        // 4. 普通文本区：纯空行折叠
        const isBlank = trimmed.length === 0;
        if (isBlank) {
            consecutiveBlankCount += 1;
            if (consecutiveBlankCount <= safeMax) {
                output.push("");
            }
        } else {
            consecutiveBlankCount = 0;
            output.push(line);
        }
    }

    return output.join("\n");
}

/**
 * 规范化 Markdown 纯文本：
 * 满足幂等性：normalize(normalize(x)) === normalize(x)
 */
export function normalizeMarkdown(
    input: string,
    options: NormalizeOptions = {},
): string {
    const {
        lineEnding = DEFAULT_LINE_ENDING,
        maxConsecutiveBlankLines = DEFAULT_MAX_CONSECUTIVE_BLANK_LINES,
        trailingNewline = true,
    } = options;

    let text = normalizeLineEndings(input, "\n");

    // 折叠纯空行（跳过保护块）
    text = limitBlankLinesOutsideProtected(text, maxConsecutiveBlankLines);

    // 去除文首多余空行，文末按策略保留单一换行或不保留
    text = text.replace(/^\n+/, "").replace(/\n+$/, "");

    if (text.length > 0 && trailingNewline) {
        text = `${text}\n`;
    }

    return normalizeLineEndings(text, lineEnding);
}
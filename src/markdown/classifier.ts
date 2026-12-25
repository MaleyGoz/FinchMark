// src/markdown/classifier.ts — 块级节点分类器（标准 GFM vs 只读受保护异构块）

import type { MarkdownNodeType, ProtectedBlockKind } from "./types";

export interface ClassificationResult {
    type: MarkdownNodeType;
    protectedKind?: ProtectedBlockKind;
    editable: boolean;
    draggable: boolean;
}

const YAML_FRONTMATTER_RE = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;
const MATH_BLOCK_RE = /^\$\$(?:[\s\S]*?)\$\$$/;
const ALERT_BLOCK_RE =
    /^(?:>\s*)\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\r?\n|$)/i;
const HTML_BLOCK_RE =
    /^<\/?(?:div|section|article|aside|header|footer|main|nav|center|details|summary|figure|figcaption|iframe|style|script|table|tbody|thead|tfoot|tr|td|th)\b[^>]*>/i;

export interface DetectProtectedOptions {
    /** 块在文档中的起始偏移（用于判定 YAML 前言是否位于文档开头） */
    startOffset?: number;
}

/**
 * 识别受保护异构块的子类别；若不属于需保护的异构块，则返回 undefined
 */
export function detectProtectedKind(
    rawMarkdown: string,
    options: DetectProtectedOptions = {},
): ProtectedBlockKind | undefined {
    const trimmedStart = rawMarkdown.trimStart();
    if (!trimmedStart) return undefined;

    const startOffset = options.startOffset ?? 0;

    // 1. YAML 前言（仅在文档起始位置识别）
    if (startOffset === 0 && YAML_FRONTMATTER_RE.test(rawMarkdown)) {
        return "yaml-frontmatter";
    }

    // 2. 块级数学公式（$$ ... $$，防止被空行折叠误伤）
    const trimmedBoth = trimmedStart.trimEnd();
    if (MATH_BLOCK_RE.test(trimmedBoth)) {
        return "math-block";
    }

    // 3. GitHub Alerts（> [!NOTE] / [!WARNING] 等扩展语法）
    if (ALERT_BLOCK_RE.test(trimmedStart)) {
        return "alert-block";
    }

    // 4. 超出纯 GFM 常规内联/简单标签范畴的 HTML 块级结构
    if (HTML_BLOCK_RE.test(trimmedStart)) {
        return "html-block";
    }

    return undefined;
}

/**
 * 对单个 Markdown 块文本进行分类：
 * - 异构扩展块 -> 'protected'（可视化层块级只读保护，原文透传）
 * - 常规 GFM 块 -> 'gfm'（可视化层可自由编辑）
 */
export function classifyBlock(
    rawMarkdown: string,
    options: DetectProtectedOptions = {},
): ClassificationResult {
    const protectedKind = detectProtectedKind(rawMarkdown, options);

    if (protectedKind) {
        return {
            type: "protected",
            protectedKind,
            editable: false,
            draggable: protectedKind !== "yaml-frontmatter",
        };
    }

    return {
        type: "gfm",
        editable: true,
        draggable: true,
    };
}

/**
 * 快捷判断是否为受保护异构块
 */
export function isProtectedBlock(
    rawMarkdown: string,
    options: DetectProtectedOptions = {},
): boolean {
    return detectProtectedKind(rawMarkdown, options) !== undefined;
}
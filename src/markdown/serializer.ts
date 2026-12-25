// src/markdown/serializer.ts — 高保真、幂等的 Markdown 序列化器

import { normalizeLineEndings, normalizeMarkdown } from "./normalizer";
import type {
    MarkdownDocument,
    MarkdownNode,
    SerializeOptions,
} from "./types";

/**
 * 序列化单个节点：
 * - 'protected' 节点：原封不动透传原始片段（仅统一文档级换行符风格），绝不做空行/HTML 改写
 * - 'gfm' 节点：按规范化规则收敛，保证标准 GFM 片段的幂等性
 */
function serializeNode(
    node: MarkdownNode,
    options: Required<
        Pick<
            SerializeOptions,
            | "preserveRaw"
            | "stripProtectedBlocks"
            | "lineEnding"
            | "maxConsecutiveBlankLines"
        >
    >,
): string | null {
    if (node.type === "protected") {
        if (options.stripProtectedBlocks) {
            return null;
        }
        // 原样透传，不裁剪尾部换行
        const rawProtected = node.raw || "";
        return normalizeLineEndings(rawProtected, options.lineEnding);
    }

    const content = options.preserveRaw ? (node.raw ?? "") : (node.raw || "");

    return normalizeMarkdown(content, {
        lineEnding: options.lineEnding,
        maxConsecutiveBlankLines: options.maxConsecutiveBlankLines,
        trailingNewline: false,
    });
}

/**
 * 将混合文档结构序列化为规范、幂等的 Markdown 纯文本
 */
export function serializeDocument(
    doc: MarkdownDocument,
    options: SerializeOptions = {},
): string {
    const {
        preserveRaw = true,
        stripProtectedBlocks = false,
        lineEnding = doc.lineEnding ?? "\n",
        maxConsecutiveBlankLines = 1,
        trailingNewline = true,
    } = options;

    const parts: string[] = [];

    for (const node of doc.nodes) {
        const serialized = serializeNode(node, {
            preserveRaw,
            stripProtectedBlocks,
            lineEnding,
            maxConsecutiveBlankLines,
        });

        if (serialized !== null && serialized.length > 0) {
            parts.push(serialized);
        }
    }

    // 块间分隔受 maxConsecutiveBlankLines 约束（默认 1 个空行，即 \n\n）
    const blankLinesBetweenBlocks = Math.max(
        1,
        Math.min(2, Math.floor(maxConsecutiveBlankLines)),
    );
    const separator = lineEnding.repeat(blankLinesBetweenBlocks + 1);
    let output = parts.join(separator);

    if (output.length > 0 && trailingNewline) {
        output += lineEnding;
    }

    return output;
}

/**
 * 快捷方法：序列化为“纯 GFM 副本”文本（剥离超出 GFM 规范的受保护异构块）
 */
export function serializePureGfmDocument(
    doc: MarkdownDocument,
    options: Omit<SerializeOptions, "stripProtectedBlocks"> = {},
): string {
    return serializeDocument(doc, {
        ...options,
        stripProtectedBlocks: true,
    });
}
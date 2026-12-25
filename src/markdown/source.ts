// src/markdown/source.ts — 源码模式辅助（结构检视、纯 GFM 转换与源码格式化）

import { detectProtectedKind } from "./classifier";
import { normalizeLineEndings } from "./normalizer";
import { parseMarkdown } from "./parser";
import { serializePureGfmDocument } from "./serializer";
import type { LineEnding, MarkdownNodeType, ProtectedBlockKind } from "./types";

export interface SourceBlockSummary {
    index: number;
    type: MarkdownNodeType;
    protectedKind?: ProtectedBlockKind;
    preview: string;
}

export interface SourceInspection {
    lineCount: number;
    charCount: number;
    hasProtectedBlocks: boolean;
    protectedCount: number;
    blocks: SourceBlockSummary[];
}

/**
 * 检视源码文本的结构与受保护异构块概览
 */
export function inspectSourceMarkdown(rawMarkdown: string): SourceInspection {
    const normalized = normalizeLineEndings(rawMarkdown, "\n");
    const lines = normalized.length === 0 ? [] : normalized.split("\n");
    const { document } = parseMarkdown(normalized);

    const blocks: SourceBlockSummary[] = document.nodes.map((node, index) => {
        const firstLine = (node.raw || "").split(/\r?\n/)[0] ?? "";
        const preview =
            firstLine.length > 60 ? `${firstLine.slice(0, 60)}…` : firstLine;
        return {
            index,
            type: node.type,
            protectedKind:
                node.meta?.protectedKind ?? detectProtectedKind(node.raw || ""),
            preview,
        };
    });

    const protectedCount = blocks.filter((b) => b.type === "protected").length;

    return {
        lineCount: lines.length,
        charCount: rawMarkdown.length,
        hasProtectedBlocks: protectedCount > 0,
        protectedCount,
        blocks,
    };
}

/**
 * 将源码文本转换为“纯 GFM 源码”（剥离受保护异构块并规范化）
 */
export function toPureGfmSource(
    rawMarkdown: string,
    lineEnding: LineEnding = "\n",
): string {
    // 统一走 Parser -> Serializer 链路，消除双标
    const { document } = parseMarkdown(rawMarkdown);
    return serializePureGfmDocument(document, { lineEnding });
}

/**
 * 格式化源码展示文本
 */
export function formatSourceText(
    content: string,
    lineEnding: LineEnding = "\n",
): string {
    return normalizeLineEndings(content, lineEnding);
}
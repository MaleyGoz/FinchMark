// src/markdown/document.ts — 文档级编排接口（新建、加载、块级调整、序列化与空白判定）

import { classifyBlock } from "./classifier";
import { normalizeMarkdown } from "./normalizer";
import { parseMarkdown } from "./parser";
import { serializeDocument, serializePureGfmDocument } from "./serializer";
import { inspectSourceMarkdown, toPureGfmSource } from "./source";
import type {
    LineEnding,
    MarkdownDocument,
    MarkdownNode,
    NormalizeOptions,
    ProtectedBlockKind,
    SerializeOptions,
} from "./types";

const DOCUMENT_VERSION = 1;

export interface ProtectedBlockSummary {
    id: string;
    index: number;
    kind: ProtectedBlockKind;
    raw: string;
    draggable: boolean;
}

/**
 * 创建空白文档模型（纯文本层面默认为空字符串，避免无意义占位符污染源码）
 */
export function createEmptyDocument(lineEnding: LineEnding = "\n"): MarkdownDocument {
    return {
        version: DOCUMENT_VERSION,
        nodes: [],
        lineEnding,
        hasProtectedBlocks: false,
    };
}

/**
 * 从原始 Markdown 文本创建文档模型
 */
export function createDocumentFromMarkdown(rawMarkdown: string): MarkdownDocument {
    return parseMarkdown(rawMarkdown).document;
}

/**
 * 判断文本或文档是否为空白/无实质内容状态（用于空白标签复用等判断）
 */
export function isBlankMarkdown(input: string | MarkdownDocument): boolean {
    if (typeof input === "string") {
        // 仅按纯空白字符判定是否为空白文本
        return input.trim().length === 0;
    }

    if (input.nodes.length === 0) {
        return true;
    }

    return input.nodes.every((node) => {
        const text = (node.raw || "").trim();
        return text.length === 0;
    });
}

/**
 * 提取文档中所有受保护异构块概览（用于只读提示、大纲标记与往返保真检视）
 */
export function getProtectedBlocks(doc: MarkdownDocument): ProtectedBlockSummary[] {
    const result: ProtectedBlockSummary[] = [];

    doc.nodes.forEach((node, index) => {
        if (node.type !== "protected") return;
        result.push({
            id: node.id,
            index,
            kind: node.meta?.protectedKind ?? "other",
            raw: node.raw,
            draggable: node.meta?.draggable ?? true,
        });
    });

    return result;
}

/**
 * 更新指定节点的内容并重新分类（保持节点 id 稳定）
 */
export function updateDocumentNodeRaw(
    doc: MarkdownDocument,
    nodeId: string,
    nextRaw: string,
): MarkdownDocument {
    let offsetDelta = 0;

    const nodes: MarkdownNode[] = doc.nodes.map((node, index) => {
        const baseStart =
            typeof node.meta?.startOffset === "number"
                ? node.meta.startOffset + offsetDelta
                : index === 0
                    ? 0
                    : undefined;

        if (node.id !== nodeId) {
            if (
                typeof baseStart === "number" &&
                typeof node.meta?.endOffset === "number"
            ) {
                const prevLen = Math.max(
                    0,
                    node.meta.endOffset - (node.meta.startOffset ?? baseStart),
                );
                return {
                    ...node,
                    meta: {
                        ...node.meta,
                        startOffset: baseStart,
                        endOffset: baseStart + prevLen,
                    },
                };
            }
            return node;
        }

        const prevRawLen = (node.raw ?? "").length;
        const nextRawLen = nextRaw.length;
        offsetDelta = nextRawLen - prevRawLen;

        const classification = classifyBlock(nextRaw, { startOffset: baseStart });

        return {
            ...node,
            type: classification.type,
            raw: nextRaw,
            text: nextRaw,
            meta: {
                ...node.meta,
                protectedKind: classification.protectedKind,
                draggable: classification.draggable,
                startOffset: baseStart,
                endOffset:
                    typeof baseStart === "number"
                        ? baseStart + nextRawLen
                        : node.meta?.endOffset,
                extra: {
                    ...node.meta?.extra,
                    editable: classification.editable,
                },
            },
        };
    });

    const hasProtectedBlocks = nodes.some((node) => node.type === "protected");

    return {
        ...doc,
        nodes,
        hasProtectedBlocks,
    };
}

/**
 * 移动块级节点顺序（支持 GFM 块与受保护异构块整体拖拽调序，禁止移动不可拖拽元信息块）
 */
export function moveDocumentNode(
    doc: MarkdownDocument,
    fromIndex: number,
    toIndex: number,
): MarkdownDocument {
    const { nodes } = doc;
    if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= nodes.length ||
        toIndex >= nodes.length ||
        fromIndex === toIndex
    ) {
        return doc;
    }

    const movingNode = nodes[fromIndex];
    if (movingNode?.meta?.draggable === false) {
        return doc;
    }

    // 禁止将其他块拖拽到不可拖拽的前置元信息块（如 yaml-frontmatter）之前
    if (
        toIndex === 0 &&
        nodes[0]?.meta?.draggable === false
    ) {
        return doc;
    }

    const nextNodes = [...nodes];
    const [moved] = nextNodes.splice(fromIndex, 1);
    nextNodes.splice(toIndex, 0, moved);

    return {
        ...doc,
        nodes: nextNodes,
    };
}

/**
 * 导出为标准/规范化 Markdown 纯文本
 */
export function exportDocumentMarkdown(
    doc: MarkdownDocument,
    options: SerializeOptions = {},
): string {
    return serializeDocument(doc, options);
}

/**
 * 导出为“纯 GFM 副本”（剥离超出 GFM 规范的受保护异构块）
 */
export function exportPureGfmMarkdown(
    doc: MarkdownDocument,
    options: Omit<SerializeOptions, "stripProtectedBlocks"> = {},
): string {
    return serializePureGfmDocument(doc, options);
}

export {
    inspectSourceMarkdown,
    normalizeMarkdown,
    parseMarkdown,
    toPureGfmSource,
};
export type { NormalizeOptions, SerializeOptions };
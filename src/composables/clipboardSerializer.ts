// src/composables/clipboardSerializer.ts
// ProseMirror selection → 两份外部格式：
// - text/plain：可视化纯文本（微信 / QQ / 记事本 / 输入框）
// - text/html：语义 HTML（Word / Notion / 富文本）
// （text/markdown 沿用 EditorMarkdown.vue 的 serializeSelectionToMarkdown）
//
// text/plain 规则：
// - H1-H6 → 纯文字
// - 段落 → 纯文字（去所有 mark 符号）
// - strong / em / strike / inlineCode → 去符号留文字
// - link → "text (url)"
// - 行内公式 $x$ / $`x`$ → 去 $ 保留 LaTeX 源码
// - 无序列表 → "• 项"
// - 有序列表 → "1. 项"（保留原起始序号）
// - 任务清单 → "☐ 项" / "☑ 项"
// - Stack 清单 → "☐ 项" / "☑ 项"（与 stackList.ts 的严格前缀规则一致）
// - 引用 / Alert → "> " 前缀保留（Alert 首行 "> [!NOTE]" 保留）
// - 代码块 / 公式块 / Mermaid → 保留 ``` 围栏
// - 表格 → 纯文本
// - 图片 → "![alt](src)" 保留源码
// - hr → "---" 保留源码

import type { EditorView } from "@milkdown/kit/prose/view";
import type { Node as ProseMirrorNode } from "@milkdown/kit/prose/model";
import { DOMSerializer, Fragment, Slice } from "@milkdown/kit/prose/model";
// ============================================================================
// 常量与工具
// ============================================================================

const STACK_CHECKED_PREFIX_RE = /^\(stack:x\)[ \t]?/;
const STACK_ANY_PREFIX_RE = /^\(stack(?::x)?\)[ \t]?/;

const ALERT_MARKER_RE =
    /^[ \t]*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*$/i;

const HEADING_NODE_NAMES = new Set(["heading", "header"]);

const BULLET_LIST_NAMES = new Set([
    "bullet_list",
    "bulletList",
    "unordered_list",
    "unorderedList",
]);
const ORDERED_LIST_NAMES = new Set(["ordered_list", "orderedList"]);

const CODE_BLOCK_NAMES = new Set(["code_block", "codeBlock", "fence"]);

const IMAGE_BLOCK_NAMES = new Set(["image-block", "image_block", "imageBlock"]);
const IMAGE_NODE_NAMES = new Set(["image"]);

const TABLE_NAMES = new Set(["table"]);
const TABLE_ROW_NAMES = new Set([
    "table_row",
    "table_header_row",
    "tableRow",
    "tr",
]);
const TABLE_CELL_NAMES = new Set([
    "table_cell",
    "tableCell",
    "td",
    "table_header",
    "tableHeader",
    "th",
]);

const HR_NODE_NAMES = new Set(["hr", "horizontal_rule", "horizontalRule"]);

const HARD_BREAK_NAMES = new Set([
    "hard_break",
    "hardBreak",
    "hardbreak",
    "br",
]);

const BLOCKQUOTE_NAMES = new Set(["blockquote"]);

const LIST_ITEM_NAMES = new Set([
    "list_item",
    "listItem",
    "task_list_item",
    "taskListItem",
    "todo_item",
    "todoItem",
]);

// ============================================================================
// Stack / Alert 判定
// ============================================================================

function parseStackPrefix(text: string): {
    matched: boolean;
    isChecked: boolean;
    bodyText: string;
} {
    if (!STACK_ANY_PREFIX_RE.test(text)) {
        return { matched: false, isChecked: false, bodyText: text };
    }
    const isChecked = STACK_CHECKED_PREFIX_RE.test(text);
    const bodyText = text.replace(STACK_ANY_PREFIX_RE, "");
    return { matched: true, isChecked, bodyText };
}

function detectAlertType(blockquote: ProseMirrorNode): string | null {
    if (
        blockquote.type.name !== "blockquote" ||
        !blockquote.firstChild?.isTextblock
    ) {
        return null;
    }
    const firstPara = blockquote.firstChild;
    const rawText = firstPara.textContent ?? "";
    const firstLine = rawText.split(/\r?\n/, 1)[0] ?? "";
    const match = firstLine.trim().match(ALERT_MARKER_RE);
    return match ? match[1].toUpperCase() : null;
}

// ============================================================================
// 内联内容 → text/plain
// ============================================================================

interface InlineChar {
    ch: string;
    isInlineCode: boolean;
    linkHref: string | null;
}

function collectInlineChars(
    content: ProseMirrorNode["content"],
): InlineChar[] {
    const chars: InlineChar[] = [];
    content.forEach((child) => {
        if (child.isText) {
            const text = child.text ?? "";
            const marks = child.marks || [];
            const isInlineCode = marks.some(
                (m) =>
                    m.type.name === "inlineCode" ||
                    m.type.name === "code" ||
                    m.type.name === "code_inline",
            );
            const linkMark = marks.find((m) => m.type.name === "link");
            const linkHref = linkMark ? String(linkMark.attrs?.href ?? "") : null;
            for (const ch of text) {
                chars.push({ ch, isInlineCode, linkHref });
            }
        } else if (HARD_BREAK_NAMES.has(child.type.name)) {
            chars.push({ ch: "\n", isInlineCode: false, linkHref: null });
        } else if (IMAGE_NODE_NAMES.has(child.type.name)) {
            const alt = String(child.attrs?.alt ?? "");
            const src = String(child.attrs?.src ?? child.attrs?.url ?? "");
            const inlineText = `![${alt}](${src})`;
            for (const ch of inlineText) {
                chars.push({ ch, isInlineCode: false, linkHref: null });
            }
        }
    });
    return chars;
}

function serializeInlineChars(chars: InlineChar[]): string {
    // 1. 标记公式要删除的 $ 位置
    const toRemove = new Array<boolean>(chars.length).fill(false);
    let i = 0;
    while (i < chars.length) {
        const c = chars[i];
        if (c.ch === "$" && !c.isInlineCode) {
            // 排除 $$...$$（块级公式，保留原样）
            if (i + 1 < chars.length && chars[i + 1].ch === "$") {
                i += 2;
                continue;
            }
            // 向后寻找结尾 $
            let j = i + 1;
            let hasCodeMark = false;
            let endIdx = -1;
            while (j < chars.length) {
                if (chars[j].ch === "$" && !chars[j].isInlineCode) {
                    // 排除结尾 $$
                    if (j + 1 < chars.length && chars[j + 1].ch === "$") {
                        j += 2;
                        continue;
                    }
                    endIdx = j;
                    break;
                }
                if (chars[j].isInlineCode) hasCodeMark = true;
                j++;
            }
            if (endIdx !== -1 && endIdx > i + 1) {
                // 合法行内公式（$...$ 或 $`...`$）
                toRemove[i] = true;
                toRemove[endIdx] = true;
                i = endIdx + 1;
                continue;
            }
        }
        i++;
    }

    // 2. 输出：link 段特殊处理，其余直接拼字
    let output = "";
    let idx = 0;
    while (idx < chars.length) {
        if (toRemove[idx]) {
            idx++;
            continue;
        }
        const c = chars[idx];
        if (c.linkHref !== null && c.linkHref !== "") {
            const href = c.linkHref;
            let endIdx = idx;
            let text = "";
            while (
                endIdx < chars.length &&
                chars[endIdx].linkHref === href &&
                !toRemove[endIdx]
            ) {
                text += chars[endIdx].ch;
                endIdx++;
            }
            output += `${text} (${href})`;
            idx = endIdx;
            continue;
        }
        output += c.ch;
        idx++;
    }

    return output;
}

function serializeInlineContent(
    content: ProseMirrorNode["content"],
): string {
    return serializeInlineChars(collectInlineChars(content));
}

// ============================================================================
// 块级内容 → text/plain
// ============================================================================

function serializeHeadingPlain(node: ProseMirrorNode): string {
    return serializeInlineContent(node.content);
}

function serializeParagraphPlain(node: ProseMirrorNode): string {
    const text = serializeInlineContent(node.content);
    const stackParsed = parseStackPrefix(text);
    if (stackParsed.matched) {
        const prefix = stackParsed.isChecked ? "☑" : "☐";
        const body = stackParsed.bodyText.trim();
        return body ? `${prefix} ${body}` : prefix;
    }
    return text;
}

function serializeListItem(
    item: ProseMirrorNode,
    kind: "bullet" | "ordered",
    orderIndex: number,
): string {
    const checked = item.attrs?.checked;
    let prefix: string;
    if (typeof checked === "boolean") {
        prefix = checked ? "☑" : "☐";
    } else if (kind === "ordered") {
        prefix = `${orderIndex}.`;
    } else {
        prefix = "•";
    }

    const contentParts: string[] = [];
    item.forEach((child) => {
        if (child.isTextblock) {
            contentParts.push(serializeInlineContent(child.content));
        } else if (BULLET_LIST_NAMES.has(child.type.name)) {
            contentParts.push(serializeListPlain(child, "bullet"));
        } else if (ORDERED_LIST_NAMES.has(child.type.name)) {
            contentParts.push(serializeListPlain(child, "ordered"));
        } else if (BLOCKQUOTE_NAMES.has(child.type.name)) {
            contentParts.push(serializeBlockquotePlain(child));
        } else if (CODE_BLOCK_NAMES.has(child.type.name)) {
            contentParts.push(serializeCodeBlockPlain(child));
        } else if (TABLE_NAMES.has(child.type.name)) {
            contentParts.push(serializeTablePlain(child));
        } else if (IMAGE_BLOCK_NAMES.has(child.type.name)) {
            contentParts.push(serializeImageBlockPlain(child));
        } else {
            const t = child.textContent ?? "";
            if (t) contentParts.push(t);
        }
    });

    const content = contentParts.filter((p) => p).join("\n");
    return content ? `${prefix} ${content}` : prefix;
}

function serializeListPlain(
    node: ProseMirrorNode,
    kind: "bullet" | "ordered",
): string {
    const lines: string[] = [];
    const startOrder =
        kind === "ordered"
            ? Number(node.attrs?.order ?? node.attrs?.start ?? 1) || 1
            : 1;
    let orderIndex = startOrder - 1;
    node.forEach((item) => {
        if (!LIST_ITEM_NAMES.has(item.type.name)) return;
        orderIndex++;
        lines.push(serializeListItem(item, kind, orderIndex));
    });
    return lines.join("\n");
}

function serializeBlockquotePlain(node: ProseMirrorNode): string {
    const alertType = detectAlertType(node);
    const lines: string[] = [];
    if (alertType) {
        lines.push(`> [!${alertType}]`);
    }
    node.forEach((child, _offset, idx) => {
        if (alertType && idx === 0 && child.isTextblock) {
            // 跳过 Alert marker 段
            return;
        }
        let inner: string;
        if (child.isTextblock) {
            inner = serializeInlineContent(child.content);
        } else if (BULLET_LIST_NAMES.has(child.type.name)) {
            inner = serializeListPlain(child, "bullet");
        } else if (ORDERED_LIST_NAMES.has(child.type.name)) {
            inner = serializeListPlain(child, "ordered");
        } else if (BLOCKQUOTE_NAMES.has(child.type.name)) {
            inner = serializeBlockquotePlain(child);
        } else if (CODE_BLOCK_NAMES.has(child.type.name)) {
            inner = serializeCodeBlockPlain(child);
        } else if (TABLE_NAMES.has(child.type.name)) {
            inner = serializeTablePlain(child);
        } else if (IMAGE_BLOCK_NAMES.has(child.type.name)) {
            inner = serializeImageBlockPlain(child);
        } else {
            inner = child.textContent ?? "";
        }
        for (const l of inner.split("\n")) {
            lines.push(l ? `> ${l}` : ">");
        }
    });
    return lines.join("\n");
}

function serializeCodeBlockPlain(node: ProseMirrorNode): string {
    const lang = String(node.attrs?.language ?? node.attrs?.lang ?? "");
    const text = node.textContent ?? "";
    return `\`\`\`${lang}\n${text}\n\`\`\``;
}

function serializeTablePlain(node: ProseMirrorNode): string {
    const rows: string[][] = [];
    node.forEach((row) => {
        if (!TABLE_ROW_NAMES.has(row.type.name)) return;
        const cells: string[] = [];
        row.forEach((cell) => {
            if (!TABLE_CELL_NAMES.has(cell.type.name)) return;
            const parts: string[] = [];
            cell.forEach((child) => {
                if (child.isTextblock) {
                    parts.push(serializeInlineContent(child.content));
                } else {
                    const t = serializeBlockPlain(child);
                    if (t) parts.push(t);
                }
            });
            const text = parts
                .filter(Boolean)
                .join(" ")
                .replace(/\t/g, " ")
                .replace(/\r?\n/g, " ");
            cells.push(text);
        });
        rows.push(cells);
    });
    return rows.map((r) => r.join("\t")).join("\n");
}

function serializeImageBlockPlain(node: ProseMirrorNode): string {
    const alt = String(node.attrs?.alt ?? "");
    const src = String(node.attrs?.src ?? node.attrs?.url ?? "");
    const title = String(node.attrs?.title ?? "");
    return title ? `![${alt}](${src} "${title}")` : `![${alt}](${src})`;
}

function serializeBlockPlain(node: ProseMirrorNode): string {
    const name = node.type.name;
    if (HEADING_NODE_NAMES.has(name)) return serializeHeadingPlain(node);
    if (name === "paragraph") return serializeParagraphPlain(node);
    if (BULLET_LIST_NAMES.has(name)) return serializeListPlain(node, "bullet");
    if (ORDERED_LIST_NAMES.has(name)) return serializeListPlain(node, "ordered");
    if (BLOCKQUOTE_NAMES.has(name)) return serializeBlockquotePlain(node);
    if (CODE_BLOCK_NAMES.has(name)) return serializeCodeBlockPlain(node);
    if (TABLE_NAMES.has(name)) return serializeTablePlain(node);
    if (IMAGE_BLOCK_NAMES.has(name)) return serializeImageBlockPlain(node);
    if (HR_NODE_NAMES.has(name)) return "---";
    // 未知节点兜底
    return node.textContent ?? "";
}

// ============================================================================
// 列表/Stack 统一复制策略的辅助函数
// ============================================================================

interface SelectionBlockInfo {
    node: ProseMirrorNode;
    pos: number;
    kind: "list_item" | "stack" | "other_block";
    listKind?: "bullet" | "ordered" | "task";
    listStart?: number;
    listIndex?: number;
    listChecked?: boolean | null;
}

function collectSelectionBlocks(
    doc: ProseMirrorNode,
    from: number,
    to: number,
): SelectionBlockInfo[] {
    const blocks: SelectionBlockInfo[] = [];

    doc.nodesBetween(from, to, (node, pos) => {
        const name = node.type.name;
        const isOverlapping = pos + node.nodeSize > from && pos < to;

        if (LIST_ITEM_NAMES.has(name)) {
            if (isOverlapping) {
                const $pos = doc.resolve(pos);
                const listParent = $pos.parent;
                const parentName = listParent?.type?.name ?? "";
                const parentStartAttr =
                    Number(
                        (listParent?.attrs as any)?.start ??
                        (listParent?.attrs as any)?.order ??
                        1,
                    ) || 1;
                const itemIndex = $pos.index();

                const checked = node.attrs?.checked;
                const isTask = typeof checked === "boolean";
                const listKind: "bullet" | "ordered" | "task" = isTask
                    ? "task"
                    : ORDERED_LIST_NAMES.has(parentName)
                        ? "ordered"
                        : "bullet";

                blocks.push({
                    node,
                    pos,
                    kind: "list_item",
                    listKind,
                    listStart: parentStartAttr,
                    listIndex: itemIndex,
                    listChecked: isTask ? (checked as boolean) : null,
                });
            }
            return false;
        }

        if (name === "paragraph") {
            const $pos = doc.resolve(pos);
            const inList =
                $pos.depth >= 2 &&
                LIST_ITEM_NAMES.has($pos.node($pos.depth - 1).type.name);
            if (inList) return false;

            if (isOverlapping) {
                const rawText = node.textContent;
                const parsed = parseStackPrefix(rawText);
                if (parsed.matched) {
                    blocks.push({ node, pos, kind: "stack" });
                } else {
                    blocks.push({ node, pos, kind: "other_block" });
                }
            }
            return false;
        }

        if (
            HEADING_NODE_NAMES.has(name) ||
            CODE_BLOCK_NAMES.has(name) ||
            BLOCKQUOTE_NAMES.has(name) ||
            TABLE_NAMES.has(name) ||
            IMAGE_BLOCK_NAMES.has(name) ||
            HR_NODE_NAMES.has(name)
        ) {
            const $pos = doc.resolve(pos);
            const inList =
                $pos.depth >= 2 &&
                LIST_ITEM_NAMES.has($pos.node($pos.depth - 1).type.name);
            if (inList) return false;

            if (isOverlapping) {
                blocks.push({ node, pos, kind: "other_block" });
            }
            return false;
        }

        return true;
    });

    return blocks;
}

function extractListItemPureText(item: ProseMirrorNode): string {
    const parts: string[] = [];
    item.forEach((child) => {
        if (child.isTextblock) {
            parts.push(serializeInlineContent(child.content));
        }
        // 忽略嵌套列表（bullet_list / ordered_list）
    });
    return parts.filter((p) => p).join("\n");
}

function extractStackPureText(node: ProseMirrorNode): string {
    const rawText = node.textContent;
    const parsed = parseStackPrefix(rawText);
    if (parsed.matched) {
        return parsed.bodyText.trim();
    }
    return rawText;
}

function computeListItemPrefix(info: SelectionBlockInfo): string {
    if (info.listKind === "task") {
        return info.listChecked ? "☑" : "☐";
    }
    if (info.listKind === "ordered") {
        const idx = (info.listStart ?? 1) + (info.listIndex ?? 0);
        return `${idx}.`;
    }
    return "•";
}

function serializeBlockWithMarker(info: SelectionBlockInfo): string {
    if (info.kind === "list_item") {
        const prefix = computeListItemPrefix(info);
        const content = extractListItemPureText(info.node);
        return content ? `${prefix} ${content}` : prefix;
    }
    if (info.kind === "stack") {
        return serializeParagraphPlain(info.node);
    }
    return serializeBlockPlain(info.node);
}

function serializeSliceContent(slice: Slice): string {
    const parts: string[] = [];
    slice.content.forEach((n) => {
        if (n.isTextblock) {
            parts.push(serializeInlineContent(n.content));
        } else if (n.isBlock) {
            parts.push(serializeBlockPlain(n));
        } else {
            parts.push(serializeInlineContent(Fragment.from(n)));
        }
    });
    return parts.filter((p) => p).join("\n");
}

function extractSelectedContentInBlock(
    doc: ProseMirrorNode,
    block: SelectionBlockInfo,
    from: number,
    to: number,
): string {
    const blockStart = block.pos;
    const blockEnd = block.pos + block.node.nodeSize;
    const selStart = Math.max(from, blockStart);
    const selEnd = Math.min(to, blockEnd);
    if (selStart >= selEnd) return "";
    const slice = doc.slice(selStart, selEnd);
    return serializeSliceContent(slice);
}

// ============================================================================
// 对外导出
// ============================================================================

export function serializeSelectionToPlainText(
    view: EditorView,
    from: number,
    to: number,
): string {
    const { doc } = view.state;

    const blocks = collectSelectionBlocks(doc, from, to);

    if (blocks.length === 0) {
        const slice = doc.slice(from, to);
        return serializeSliceContent(slice);
    }

    // 单选（恰好 1 个块）→ 纯内容（不管是否完整覆盖）
    if (blocks.length === 1) {
        const only = blocks[0];
        if (only.kind === "stack") {
            const text = extractSelectedContentInBlock(doc, only, from, to);
            const parsed = parseStackPrefix(text);
            if (parsed.matched) return parsed.bodyText.trim();
            return text;
        }
        // list_item 或 other_block：都用 slice 截取内容
        return extractSelectedContentInBlock(doc, only, from, to);
    }

    // 多选 / 跨段：按块顺序处理
    const parts: string[] = [];
    let currentListGroup: string[] = [];

    const flushListGroup = () => {
        if (currentListGroup.length > 0) {
            parts.push(currentListGroup.join("\n"));
            currentListGroup = [];
        }
    };

    for (const b of blocks) {
        if (b.kind === "stack") {
            const selectedText = extractSelectedContentInBlock(doc, b, from, to);
            // 用完整 paragraph 的 textContent 决定 ☑/☐：
            // 选中片段可能不含 (stack)/(stack:x) 前缀，若按片段解析会误判为 ☐
            const fullParsed = parseStackPrefix(b.node.textContent);
            const mark = fullParsed.matched
                ? fullParsed.isChecked
                    ? "☑"
                    : "☐"
                : "☐";
            // 选中片段可能包含或不含前缀，统一去掉前缀再 trim（去前置空格）
            const selectedParsed = parseStackPrefix(selectedText);
            const body = (
                selectedParsed.matched ? selectedParsed.bodyText : selectedText
            ).trim();
            currentListGroup.push(body ? `${mark} ${body}` : mark);
        } else if (b.kind === "list_item") {
            const prefix = computeListItemPrefix(b);
            const text = extractSelectedContentInBlock(doc, b, from, to);
            currentListGroup.push(text ? `${prefix} ${text}` : prefix);
        } else {
            flushListGroup();
            parts.push(serializeBlockPlain(b.node));
        }
    }
    flushListGroup();

    return parts.filter((p) => p).join("\n\n");
}

export function serializeSelectionToHtml(
    view: EditorView,
    from: number,
    to: number,
): string {
    const { doc, schema } = view.state;
    const slice = doc.slice(from, to);
    const serializer = DOMSerializer.fromSchema(schema);
    const fragment = serializer.serializeFragment(slice.content);
    const container = document.createElement("div");
    container.appendChild(fragment);
    // 加 data-finch-clipboard 标记：告诉 resolvePasteContent 这是 FinchMark 自己序列化的 HTML，
    // 直接走 PmDOMParser（保留图片相对路径、表格等全部结构），
    // 不经过 materializeHtmlImagesForPaste / htmlFragmentToMarkdown（那两个只适合外部 HTML）。
    return `<div data-finch-clipboard="1">${container.innerHTML}</div>`;
}

/**
 * 序列化单个节点为 HTML（复用 serializeSelectionToHtml 的 data-finch-clipboard 包装约定）。
 * 用于表格单元格多选时的复制。
 */
export function serializeNodeToHtml(
    view: EditorView,
    node: ProseMirrorNode,
): string {
    const { schema } = view.state;
    const serializer = DOMSerializer.fromSchema(schema);
    const dom = serializer.serializeNode(node);
    const container = document.createElement("div");
    container.appendChild(dom);
    return `<div data-finch-clipboard="1">${container.innerHTML}</div>`;
}

/**
 * 序列化单个节点为纯文本（复用 serializeBlockPlain）。
 * 用于表格单元格多选时的复制。
 */
export function serializeNodeToPlainText(node: ProseMirrorNode): string {
    return serializeBlockPlain(node);
}

// ============================================================================
// 表格矩阵（多选单元格复制/粘贴统一模型）
// ============================================================================

export interface TableMatrixCell {
    content: Fragment;
    plainText: string;
    isHeader: boolean;
    alignment: string | null;
}

export interface TableMatrixData {
    rows: TableMatrixCell[][];
    colCount: number;
    hasHeader: boolean;
}

interface GridCellInfo {
    cell: ProseMirrorNode;
    pos: number;
    isHeader: boolean;
    alignment: string | null;
    content: Fragment;
    plainText: string;
}

function cellNodeToPlainText(cell: ProseMirrorNode): string {
    const parts: string[] = [];
    cell.forEach((child) => {
        if (child.isTextblock) {
            parts.push(serializeInlineContent(child.content));
        } else {
            const t = serializeBlockPlain(child);
            if (t) parts.push(t);
        }
    });
    return parts
        .filter(Boolean)
        .join(" ")
        .replace(/\t/g, " ")
        .replace(/\r?\n/g, " ");
}

function buildTableMatrix(
    tableNode: ProseMirrorNode,
    basePos: number | null,
    isSelectedFn?: (cellPos: number) => boolean,
): TableMatrixData | null {
    const grid: (GridCellInfo | null)[][] = [];
    const allInfos: GridCellInfo[] = [];
    const selectedSet = new Set<GridCellInfo>();

    let currentOffset = basePos !== null ? basePos + 1 : 0;
    for (let r = 0; r < tableNode.childCount; r++) {
        const row = tableNode.child(r);
        let rowOffset = currentOffset + 1;
        let col = 0;
        row.forEach((cell) => {
            const name = cell.type.name;
            if (name === "table_cell" || name === "table_header") {
                const cellPos = rowOffset;
                const selected = isSelectedFn ? isSelectedFn(cellPos) : true;
                const alignmentRaw =
                    (cell.attrs as any).alignment ??
                    (cell.attrs as any).align ??
                    null;
                const info: GridCellInfo = {
                    cell,
                    pos: cellPos,
                    isHeader: name === "table_header",
                    alignment:
                        typeof alignmentRaw === "string" ? alignmentRaw : null,
                    content: cell.content,
                    plainText: cellNodeToPlainText(cell),
                };
                allInfos.push(info);
                if (selected) selectedSet.add(info);
                const colspan = Math.max(
                    1,
                    Number((cell.attrs as any).colspan) || 1,
                );
                const rowspan = Math.max(
                    1,
                    Number((cell.attrs as any).rowspan) || 1,
                );
                while (grid[r] && grid[r][col]) col++;
                for (let dr = 0; dr < rowspan; dr++) {
                    const rr = r + dr;
                    if (!grid[rr]) grid[rr] = [];
                    for (let dc = 0; dc < colspan; dc++) {
                        grid[rr][col + dc] = info;
                    }
                }
                col += colspan;
            }
            rowOffset += cell.nodeSize;
        });
        currentOffset += row.nodeSize;
    }

    const useInfos = isSelectedFn ? Array.from(selectedSet) : allInfos;
    if (useInfos.length === 0) return null;

    const boundsMap = new Map<
        GridCellInfo,
        { minR: number; maxR: number; minC: number; maxC: number }
    >();
    for (let r = 0; r < grid.length; r++) {
        const row = grid[r] || [];
        for (let c = 0; c < row.length; c++) {
            const info = row[c];
            if (!info) continue;
            let b = boundsMap.get(info);
            if (!b) {
                b = { minR: r, maxR: r, minC: c, maxC: c };
                boundsMap.set(info, b);
            } else {
                if (r < b.minR) b.minR = r;
                if (r > b.maxR) b.maxR = r;
                if (c < b.minC) b.minC = c;
                if (c > b.maxC) b.maxC = c;
            }
        }
    }

    let minR = Infinity,
        maxR = -1,
        minC = Infinity,
        maxC = -1;
    for (const info of useInfos) {
        const b = boundsMap.get(info);
        if (!b) continue;
        minR = Math.min(minR, b.minR);
        maxR = Math.max(maxR, b.maxR);
        minC = Math.min(minC, b.minC);
        maxC = Math.max(maxC, b.maxC);
    }
    if (maxR < 0 || maxC < 0) return null;

    const rows: TableMatrixCell[][] = [];
    for (let r = minR; r <= maxR; r++) {
        const rowOut: TableMatrixCell[] = [];
        for (let c = minC; c <= maxC; c++) {
            const info = grid[r]?.[c];
            if (!info) {
                rowOut.push({
                    content: Fragment.empty,
                    plainText: "",
                    isHeader: false,
                    alignment: null,
                });
            } else {
                rowOut.push({
                    content: info.content,
                    plainText: info.plainText,
                    isHeader: info.isHeader,
                    alignment: info.alignment,
                });
            }
        }
        rows.push(rowOut);
    }

    const hasHeader = rows[0]?.some((c) => c.isHeader) ?? false;
    return {
        rows,
        colCount: maxC - minC + 1,
        hasHeader,
    };
}

export function extractTableMatrixFromNode(
    tableNode: ProseMirrorNode,
): TableMatrixData | null {
    return buildTableMatrix(tableNode, null);
}

export function extractTableMatrixFromView(
    view: EditorView,
    options: { selectedOnly: boolean },
): TableMatrixData | null {
    const { state } = view;
    const { selection } = state;
    const $from = selection.$from;

    let tableDepth = -1;
    for (let d = $from.depth; d > 0; d--) {
        if ($from.node(d).type.name === "table") {
            tableDepth = d;
            break;
        }
    }
    if (tableDepth === -1) return null;
    const tableNode = $from.node(tableDepth);
    const tablePos = $from.before(tableDepth);

    return buildTableMatrix(
        tableNode,
        tablePos,
        options.selectedOnly
            ? (cellPos: number) => {
                const dom = view.nodeDOM(cellPos) as HTMLElement | null;
                return Boolean(
                    dom && dom.classList.contains("selectedCell"),
                );
            }
            : undefined,
    );
}

export function serializeTableMatrixToPlainText(
    matrix: TableMatrixData,
): string {
    return matrix.rows
        .map((row) =>
            row
                .map((cell) =>
                    cell.plainText
                        .replace(/\t/g, " ")
                        .replace(/\r?\n/g, " "),
                )
                .join("\t"),
        )
        .join("\n");
}

export function serializeTableMatrixToHtml(
    view: EditorView,
    matrix: TableMatrixData,
): string {
    const { schema } = view.state;
    const serializer = DOMSerializer.fromSchema(schema);
    const tableEl = document.createElement("table");

    matrix.rows.forEach((row) => {
        const trEl = document.createElement("tr");
        row.forEach((cell) => {
            const cellEl = document.createElement(cell.isHeader ? "th" : "td");
            if (cell.alignment) {
                cellEl.style.textAlign = cell.alignment;
            }
            const frag = serializer.serializeFragment(cell.content);
            cellEl.appendChild(frag);
            trEl.appendChild(cellEl);
        });
        tableEl.appendChild(trEl);
    });

    const container = document.createElement("div");
    container.appendChild(tableEl);
    return `<div data-finch-clipboard="1">${container.innerHTML}</div>`;
}
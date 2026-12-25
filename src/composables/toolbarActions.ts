// src/composables/toolbarActions.ts
// 工具栏与顶部栏按钮功能管理
// 统一管理应用内各个按钮的功能实现与调用。
// 按工具栏分组分区组织，便于后续逐项补全与单独调试。
// 当前仅处理可视化视图（Milkdown），源代码视图不作特殊处理。

import { TextSelection, type Transaction } from "@milkdown/kit/prose/state";
import type { EditorView } from "@milkdown/kit/prose/view";
import { Fragment, type MarkType, type Node as ProseMirrorNode, type NodeType, type ResolvedPos } from "@milkdown/kit/prose/model";
import { parserCtx } from "@milkdown/kit/core";
import {
    pickLocalImages,
    validateLocalImageFile,
    prepareImageInsertion,
    type PreparedImageInsertion,
} from "../services/imageService";
import { emitToast } from "./toast";
import {
    applyQuoteOrAlertAction as runQuoteOrAlertAction,
    applyBlockquoteAction as runBlockquoteAction,
    applyAlertNoteAction as runAlertNoteAction,
    applyAlertTipAction as runAlertTipAction,
    applyAlertImportantAction as runAlertImportantAction,
    applyAlertWarningAction as runAlertWarningAction,
    applyAlertCautionAction as runAlertCautionAction,
    type QuoteKind,
    type QuoteAlertActionOptions,
} from "../markdown/extensions/quoteAlerts.ts";

export type ToolbarActionId =
    | "paste"
    | "bold"
    | "h1"
    | "h2"
    | "h3"
    | "h4"
    | "h5"
    | "h6"
    | "unorderedList"
    | "orderedList"
    | "taskList"
    | "stackList"
    | "alert-note"
    | "alert-tip"
    | "alert-important"
    | "alert-warning"
    | "alert-caution"
    | "link"
    | "table"
    | "image"
    | "blockquote"
    | "codeBlock"
    | "mathBlock"
    | "mermaid"
    | "inlineMath"
    | "thematicBreak"
    | "italic"
    | "strikethrough"
    | "inlineCode"
    | "cut"
    | "copy"
    | "pasteAsPlainText"
    | "clearFormatting"
    | "emojiPanel";

export type ToolbarActionHandler = (payload?: unknown) => boolean | Promise<boolean>;

export interface ToolbarClipboardBridge {
    cut: () => Promise<void> | void;
    copy: () => Promise<void> | void;
    paste: () => Promise<void> | void;
    pasteAsPlainText: () => Promise<void> | void;
}

export interface ToolbarEditorBridge {
    /** 返回当前可用的 Milkdown ProseMirror EditorView；不可用时返回 null */
    getView: () => EditorView | null;
    /** 可选：直接执行 Milkdown editor.action */
    runMilkdownAction?: (fn: (ctx: any) => void) => boolean;
    /** 是否处于可编辑的可视化视图（非源码模式、非只读模式） */
    isEditableVisualMode?: () => boolean;
    /** 可选：触发动作后收起工具栏下拉菜单（如 More Tools） */
    closeMenus?: () => void;
    /** 可选：可视化视图下的剪贴板操作实现 */
    clipboardActions?: ToolbarClipboardBridge;
}

export interface LinkDialogRequest {
    selectedText: string;
    initialHref: string;
    focusTarget: "text" | "url";
    anchorRect: { left: number; top: number; bottom: number; right: number } | null;
    onConfirm: (payload: { text: string; url: string }) => void;
    onCancel?: () => void;
}

type LinkDialogListener = (req: LinkDialogRequest) => void;


// ============================================================================
// 分区 0：编辑器上下文与通用辅助
// ============================================================================

let registeredEditorBridge: ToolbarEditorBridge | null = null;
let linkDialogListener: LinkDialogListener | null = null;

// 注册或注销编辑器桥接实例
export function registerToolbarEditorBridge(bridge: ToolbarEditorBridge | null): void {
    registeredEditorBridge = bridge;
}

// 注册或注销超链接弹窗监听回调
export function registerLinkDialogListener(listener: LinkDialogListener | null): void {
    linkDialogListener = listener;
}

// 获取当前可编辑的可视化 EditorView
function getActiveEditableView(): EditorView | null {
    if (!registeredEditorBridge) return null;
    if (
        registeredEditorBridge.isEditableVisualMode &&
        !registeredEditorBridge.isEditableVisualMode()
    ) {
        return null;
    }

    const view = registeredEditorBridge.getView();
    if (!view || view.isDestroyed || !view.editable) {
        return null;
    }

    return view;
}

// 分发事务并恢复编辑器焦点与选区同步
function dispatchAndFocus(
    view: EditorView,
    tr: Transaction,
    options?: { closeMenus?: boolean },
): boolean {
    view.dispatch(tr.scrollIntoView());
    view.focus();

    if (options?.closeMenus) {
        registeredEditorBridge?.closeMenus?.();
    }

    // 下一帧同步一次选区与焦点；若正处于输入法合成（IME）阶段，跳过选区重同步以免打断拼音上屏
    requestAnimationFrame(() => {
        if (view.isDestroyed || view.composing) return;
        if (!view.hasFocus()) {
            view.focus();
        }
        const syncTr = view.state.tr
            .setSelection(view.state.selection)
            .setMeta("addToHistory", false);
        view.dispatch(syncTr);
    });

    return true;
}

// ============================================================================
// 分区 1：粘贴分组
// ============================================================================

// 统一执行可视化视图下的剪贴板动作
async function runVisualClipboardAction(
    method: keyof ToolbarClipboardBridge,
    options?: { closeMenus?: boolean },
): Promise<boolean> {
    const view = getActiveEditableView();
    const fn = registeredEditorBridge?.clipboardActions?.[method];
    if (!view || typeof fn !== "function") {
        return false;
    }

    await fn();

    if (options?.closeMenus) {
        registeredEditorBridge?.closeMenus?.();
    }

    if (!view.isDestroyed) {
        view.focus();
    }

    return true;
}

// 粘贴剪贴板内容
export function applyPasteAction(options?: { closeMenus?: boolean }): Promise<boolean> {
    return runVisualClipboardAction("paste", options);
}

// 以纯文本形式粘贴剪贴板内容
export function applyPasteAsPlainTextAction(options?: { closeMenus?: boolean }): Promise<boolean> {
    return runVisualClipboardAction("pasteAsPlainText", options);
}

// 剪切当前选中内容
export function applyCutAction(options?: { closeMenus?: boolean }): Promise<boolean> {
    return runVisualClipboardAction("cut", options);
}

// 复制当前选中内容
export function applyCopyAction(options?: { closeMenus?: boolean }): Promise<boolean> {
    return runVisualClipboardAction("copy", options);
}

// ============================================================================
// 分区 2：格式分组
// ============================================================================

const FORMAT_MARK_CANDIDATES: Record<
    "bold" | "italic" | "strikethrough" | "inlineCode" | "link",
    string[]
> = {
    bold: ["strong", "bold"],
    italic: ["emphasis", "em", "italic"],
    strikethrough: ["strike_through", "strikethrough", "strike"],
    inlineCode: ["inlineCode", "code"],
    link: ["link"],
};

const CLEARABLE_MARK_NAMES = [
    "strong",
    "bold",
    "emphasis",
    "em",
    "italic",
    "strike_through",
    "strikethrough",
    "strike",
    "inlineCode",
    "code",
    "link",
];

// 查找目标行内标记类型
function findMarkType(
    view: EditorView,
    kind: "bold" | "italic" | "strikethrough" | "inlineCode" | "link",
): MarkType | null {
    const candidates = FORMAT_MARK_CANDIDATES[kind];
    for (const name of candidates) {
        const markType = view.state.schema.marks[name];
        if (markType) return markType;
    }
    return null;
}

// 判断指定选区范围内是否包含目标行内标记
function rangeHasMark(
    view: EditorView,
    from: number,
    to: number,
    markType: MarkType,
): boolean {
    if (from >= to) return false;
    let hasAny = false;
    view.state.doc.nodesBetween(from, to, (node) => {
        if (node.isInline && markType.isInSet(node.marks)) {
            hasAny = true;
            return false;
        }
        return undefined;
    });
    return hasAny;
}

// 切换选区或光标处的行内标记状态
function toggleInlineMark(
    kind: "bold" | "italic" | "strikethrough" | "inlineCode",
    options?: { closeMenus?: boolean },
): boolean {
    const view = getActiveEditableView();
    if (!view) return false;

    const markType = findMarkType(view, kind);
    if (!markType) return false;

    const { state } = view;
    const { selection } = state;
    const tr = state.tr;

    if (!selection.empty) {
        const { from, to } = selection;
        const active = rangeHasMark(view, from, to, markType);
        if (active) {
            tr.removeMark(from, to, markType);
        } else {
            tr.addMark(from, to, markType.create());
        }
    } else {
        const activeStored =
            Boolean(state.storedMarks?.some((m) => m.type === markType)) ||
            Boolean(selection.$from.marks().some((m) => m.type === markType));
        if (activeStored) {
            tr.removeStoredMark(markType);
        } else {
            tr.addStoredMark(markType.create());
        }
    }

    return dispatchAndFocus(view, tr, {
        closeMenus: options?.closeMenus ?? true,
    });
}

// 加粗格式
export function applyBoldAction(options?: { closeMenus?: boolean }): boolean {
    return toggleInlineMark("bold", options);
}

// 斜体格式
export function applyItalicAction(options?: {
    closeMenus?: boolean;
}): boolean {
    return toggleInlineMark("italic", options);
}

// 删除线格式
export function applyStrikethroughAction(options?: {
    closeMenus?: boolean;
}): boolean {
    return toggleInlineMark("strikethrough", options);
}

// 超链接插入或编辑
export function applyLinkAction(options?: {
    closeMenus?: boolean;
    href?: string;
}): boolean {
    const view = getActiveEditableView();
    if (!view) return false;

    const markType = findMarkType(view, "link");
    if (!markType) return false;

    if (options?.closeMenus ?? true) {
        registeredEditorBridge?.closeMenus?.();
    }

    interface ExistingLinkInfo {
        from: number;
        to: number;
        text: string;
        href: string;
    }

    const findExistingLinkAtSelection = (): ExistingLinkInfo | null => {
        const { doc, selection } = view.state;
        const probeFrom = selection.from;
        const probeTo = selection.empty ? selection.from : selection.to;

        // 1. 优先在当前选区/光标所在文本块内查找包含或相交的 link mark
        const { $from } = selection;
        if (!$from.parent.inlineContent) return null;

        const blockStart = $from.start();
        const blockEnd = $from.end();

        let found: ExistingLinkInfo | null = null;

        doc.nodesBetween(blockStart, blockEnd, (node, pos) => {
            if (found) return false;
            if (!node.isText) return undefined;

            const linkMark = node.marks.find((m) => m.type === markType);
            if (!linkMark) return undefined;

            const nodeStart = pos;
            const nodeEnd = pos + node.nodeSize;
            const overlaps =
                selection.empty
                    ? probeFrom >= nodeStart && probeFrom <= nodeEnd
                    : Math.max(probeFrom, nodeStart) < Math.min(probeTo, nodeEnd);

            if (!overlaps) return undefined;

            // 向左、向右扩展同一 link mark 的连续文本片段，保证拿到完整超链接文本与范围
            let fullFrom = nodeStart;
            let fullTo = nodeEnd;
            let fullText = node.text ?? "";

            doc.nodesBetween(blockStart, blockEnd, (peer, peerPos) => {
                if (!peer.isText) return undefined;
                const peerMark = peer.marks.find(
                    (m) => m.type === markType && (m.attrs?.href ?? "") === (linkMark.attrs?.href ?? ""),
                );
                if (!peerMark) return undefined;

                const peerStart = peerPos;
                const peerEnd = peerPos + peer.nodeSize;

                if (peerEnd === fullFrom) {
                    fullText = `${peer.text ?? ""}${fullText}`;
                    fullFrom = peerStart;
                } else if (peerStart === fullTo) {
                    fullText = `${fullText}${peer.text ?? ""}`;
                    fullTo = peerEnd;
                }
                return undefined;
            });

            found = {
                from: fullFrom,
                to: fullTo,
                text: fullText,
                href: String(linkMark.attrs?.href ?? ""),
            };
            return false;
        });

        return found;
    };

    const existingLink = findExistingLinkAtSelection();
    const { state } = view;
    const { selection } = state;
    const hasSelection = !selection.empty && selection.from < selection.to;
    const selectedText = existingLink
        ? existingLink.text
        : hasSelection
            ? state.doc.textBetween(selection.from, selection.to, " ", " ")
            : "";
    const initialHref = existingLink
        ? existingLink.href
        : (options?.href ?? "");

    let anchorRect: {
        left: number;
        top: number;
        bottom: number;
        right: number;
    } | null = null;
    try {
        const posForCoords = existingLink
            ? existingLink.to
            : hasSelection
                ? selection.to
                : selection.from;
        const coords = view.coordsAtPos(posForCoords);
        if (coords) {
            anchorRect = {
                left: coords.left,
                top: coords.top,
                bottom: coords.bottom,
                right: coords.right,
            };
        }
    } catch {
        anchorRect = null;
    }

    const insertOrReplaceLink = (rawText: string, rawUrl: string) => {
        const currentView = getActiveEditableView();
        if (!currentView) return;
        const activeMark = findMarkType(currentView, "link");
        if (!activeMark) return;

        const cleanUrl = rawUrl.trim();
        if (!cleanUrl) return;

        const displayText = rawText.trim() || cleanUrl;
        const curState = currentView.state;
        const curSel = curState.selection;
        const nextTr = curState.tr;

        if (existingLink) {
            const targetFrom = Math.max(0, Math.min(existingLink.from, nextTr.doc.content.size));
            const targetTo = Math.max(targetFrom, Math.min(existingLink.to, nextTr.doc.content.size));
            nextTr.removeMark(targetFrom, targetTo, activeMark);
            nextTr.replaceWith(
                targetFrom,
                targetTo,
                curState.schema.text(displayText),
            );
            nextTr.addMark(
                targetFrom,
                targetFrom + displayText.length,
                activeMark.create({ href: cleanUrl }),
            );
            nextTr.setSelection(
                TextSelection.create(
                    nextTr.doc,
                    targetFrom + displayText.length,
                    targetFrom + displayText.length,
                ),
            );
        } else if (!curSel.empty && curSel.from < curSel.to) {
            const { from, to } = curSel;
            nextTr.replaceWith(from, to, curState.schema.text(displayText));
            nextTr.addMark(
                from,
                from + displayText.length,
                activeMark.create({ href: cleanUrl }),
            );
            nextTr.setSelection(
                TextSelection.create(
                    nextTr.doc,
                    from + displayText.length,
                    from + displayText.length,
                ),
            );
        } else {
            const insertPos = curSel.from;
            nextTr.insertText(displayText, insertPos);
            nextTr.addMark(
                insertPos,
                insertPos + displayText.length,
                activeMark.create({ href: cleanUrl }),
            );
            nextTr.setSelection(
                TextSelection.create(
                    nextTr.doc,
                    insertPos + displayText.length,
                    insertPos + displayText.length,
                ),
            );
        }

        dispatchAndFocus(currentView, nextTr, { closeMenus: false });
    };

    if (linkDialogListener) {
        linkDialogListener({
            selectedText,
            initialHref,
            focusTarget: existingLink || hasSelection ? "url" : "text",
            anchorRect,
            onConfirm: ({ text, url }) => insertOrReplaceLink(text, url),
            onCancel: () => {
                if (!view.isDestroyed) {
                    view.focus();
                }
            },
        });
        return true;
    }

    return false;
}

// 行内代码格式
export function applyInlineCodeAction(options?: {
    closeMenus?: boolean;
}): boolean {
    return toggleInlineMark("inlineCode", options);
}

// 清除行内格式并将标题（H1~H6）还原为普通段落
export function applyClearFormattingAction(options?: {
    closeMenus?: boolean;
}): boolean {
    const view = getActiveEditableView();
    if (!view) return false;

    const targetMarks = CLEARABLE_MARK_NAMES.map(
        (name) => view.state.schema.marks[name],
    ).filter((m): m is MarkType => Boolean(m));

    const headingType = findHeadingNodeType(view);
    const paragraphType = view.state.schema.nodes.paragraph ?? null;

    const { state } = view;
    const { selection } = state;
    const { $from } = selection;
    const tr = state.tr;

    let markFrom = selection.from;
    let markTo = selection.to;

    if (selection.empty && $from.parent.isTextblock) {
        markFrom = $from.start();
        markTo = $from.end();
    }

    if (markFrom < markTo) {
        for (const markType of targetMarks) {
            tr.removeMark(markFrom, markTo, markType);
        }
    }

    for (const markType of targetMarks) {
        tr.removeStoredMark(markType);
    }

    // 仅将 H1~H6 标题节点还原为普通 paragraph，其他块级结构/扩展保持不动
    if (headingType && paragraphType && paragraphType.isTextblock) {
        const rangeFrom = selection.empty ? $from.before($from.depth) : selection.from;
        const rangeTo = selection.empty
            ? $from.before($from.depth) + $from.parent.nodeSize
            : selection.to;

        state.doc.nodesBetween(rangeFrom, rangeTo, (node, pos) => {
            if (node.type === headingType) {
                const level = Number(node.attrs?.level ?? 0);
                if (level >= 1 && level <= 6) {
                    tr.setNodeMarkup(pos, paragraphType, {});
                }
            }
            return undefined;
        });
    }

    return dispatchAndFocus(view, tr, {
        closeMenus: options?.closeMenus ?? true,
    });
}

// ============================================================================
// 分区 3：标题分组
// ============================================================================

// 查找标题节点类型
function findHeadingNodeType(view: EditorView): NodeType | null {
    const schemaNodes = view.state.schema.nodes;
    return schemaNodes.heading ?? schemaNodes.header ?? null;
}

// 强制将当前所在文本块转换为指定级别标题（1~4）
type HeadingLevel = 1 | 2 | 3 | 4;
export function applyHeadingAction(
    level: HeadingLevel,
    options?: { closeMenus?: boolean },
): boolean {
    const view = getActiveEditableView();
    if (!view) return false;

    const headingType = findHeadingNodeType(view);
    if (!headingType) return false;

    const { state } = view;
    const { selection } = state;
    const { $from, $to } = selection;
    const tr = state.tr;
    let converted = false;

    const convertTextblockRange = (fromPos: number, toPos: number) => {
        state.doc.nodesBetween(fromPos, toPos, (node, pos) => {
            if (!node.isTextblock) return undefined;
            if (node.type === headingType && node.attrs?.level === level) {
                converted = true;
                return false;
            }
            if (!headingType.isTextblock) return undefined;
            tr.setNodeMarkup(pos, headingType, {
                ...(node.attrs ?? {}),
                level,
            });
            converted = true;
            return undefined;
        });
    };

    if (!selection.empty) {
        convertTextblockRange(selection.from, selection.to);
    } else if ($from.parent.isTextblock) {
        const blockPos = $from.before($from.depth);
        const blockEndPos = blockPos + $from.parent.nodeSize;
        convertTextblockRange(blockPos, blockEndPos);
    }

    if (!converted && $from.parent.isTextblock && headingType.isTextblock) {
        const blockPos = $from.before($from.depth);
        tr.setNodeMarkup(blockPos, headingType, {
            ...($from.parent.attrs ?? {}),
            level,
        });
        converted = true;
    }

    if (!converted) return false;

    // 尽量保持光标在当前文本块内的相对位置
    const caretOffset = Math.max(0, $to.pos - $to.start());
    const targetParent = tr.doc.resolve(
        Math.min($from.pos, tr.doc.content.size),
    ).parent;
    if (targetParent.isTextblock) {
        const resolved = tr.doc.resolve(
            Math.min(
                tr.doc.resolve(Math.min($from.pos, tr.doc.content.size)).start() +
                caretOffset,
                tr.doc.content.size,
            ),
        );
        tr.setSelection(TextSelection.near(resolved));
    }

    return dispatchAndFocus(view, tr, {
        closeMenus: options?.closeMenus ?? true,
    });
}

// 转为一级标题 H1
export function applyH1Action(options?: { closeMenus?: boolean }): boolean {
    return applyHeadingAction(1, options);
}

// 转为二级标题 H2
export function applyH2Action(options?: { closeMenus?: boolean }): boolean {
    return applyHeadingAction(2, options);
}

// 转为三级标题 H3
export function applyH3Action(options?: { closeMenus?: boolean }): boolean {
    return applyHeadingAction(3, options);
}

// 转为四级标题 H4
export function applyH4Action(options?: { closeMenus?: boolean }): boolean {
    return applyHeadingAction(4, options);
}

// ============================================================================
// 分区 4：列表分组
// ============================================================================

type ListKind = "unorderedList" | "orderedList" | "taskList" | "stackList";

interface CandidateEntry {
    /** 文本块自身起始坐标 */
    textblockPos: number;
    /** 文本块自身结束坐标 */
    textblockEnd: number;
    /** 顶层可替换单元起始坐标（若在列表内则为外层列表容器或列表项范围） */
    unitPos: number;
    /** 顶层可替换单元结束坐标 */
    unitEnd: number;
    /** 文本块节点 */
    node: ProseMirrorNode;
    /** 当前识别出的列表类型 */
    kind: ListKind | "paragraph";
    /** 任务清单或 Stack 清单勾选状态 */
    checked: boolean;
}

// 尾部空格可选（Milkdown 解析段落时会 trim 尾空格，导致空 stack 项的 "(stack) " 变成 "(stack)"）
// 必须小写 x；不允许前导空白；不允许 `-` 等列表前缀
const STACK_CHECKED_PREFIX_RE = /^\(stack:x\)[ \t]?/;
const STACK_ANY_PREFIX_RE = /^\(stack(?::x)?\)[ \t]?/;

const TASK_CHECKED_PREFIX_RE = /^(?:\\?[-*+]\s+)?\\?\[[xX]\\?\][ \t]*/;
const TASK_UNCHECKED_PREFIX_RE = /^(?:\\?[-*+]\s+)?\\?\[ ?\\?\][ \t]*/;
const ORDERED_PREFIX_RE = /^\d+\\?[.)][ \t]+/;
const UNORDERED_PREFIX_RE = /^\\?[-*+][ \t]+/;

// 查找 Schema 中的列表容器与列表项节点类型
function resolveListSchemaTypes(view: EditorView) {
    const nodes = view.state.schema.nodes;
    const paragraphType = nodes.paragraph ?? null;
    const bulletListType =
        nodes.bullet_list ?? nodes.unordered_list ?? nodes.bulletList ?? nodes.unorderedList ?? null;
    const orderedListType =
        nodes.ordered_list ?? nodes.orderedList ?? null;
    const taskListType =
        nodes.task_list ?? nodes.taskList ?? nodes.todo_list ?? nodes.todoList ?? bulletListType;
    const listItemType =
        nodes.list_item ?? nodes.listItem ?? null;
    const taskListItemType =
        nodes.task_list_item ?? nodes.taskListItem ?? nodes.todo_item ?? nodes.todoItem ?? listItemType;

    return {
        paragraphType,
        bulletListType,
        orderedListType,
        taskListType,
        listItemType,
        taskListItemType,
    };
}

// 判断节点名是否为列表容器或列表项
function isListContainerName(name: string): boolean {
    return (
        name === "bullet_list" ||
        name === "unordered_list" ||
        name === "bulletList" ||
        name === "unorderedList" ||
        name === "ordered_list" ||
        name === "orderedList" ||
        name === "task_list" ||
        name === "taskList" ||
        name === "todo_list" ||
        name === "todoList"
    );
}

function isListItemName(name: string): boolean {
    return (
        name === "list_item" ||
        name === "listItem" ||
        name === "task_list_item" ||
        name === "taskListItem" ||
        name === "todo_item" ||
        name === "todoItem"
    );
}

// 判断文本块是否处于跳过保护的块级结构内（H1~H6、代码块、公式块、引用/Alert、表格等）
function isProtectedBlock(
    state: EditorView["state"],
    $pos: ResolvedPos,
    blockNode: ProseMirrorNode,
): boolean {
    const schemaNodes = state.schema.nodes;
    const headingType = schemaNodes.heading ?? schemaNodes.header;
    if (headingType && blockNode.type === headingType) {
        return true;
    }

    const protectedNodeNames = new Set([
        "code_block",
        "codeBlock",
        "fence",
        "math_block",
        "mathBlock",
        "mermaid",
        "blockquote",
        "table",
        "table_row",
        "table_cell",
        "table_header",
        "callout",
        "alert",
    ]);

    if (protectedNodeNames.has(blockNode.type.name)) {
        return true;
    }

    for (let depth = $pos.depth; depth > 0; depth--) {
        const ancestor = $pos.node(depth);
        if (headingType && ancestor.type === headingType) {
            return true;
        }
        if (protectedNodeNames.has(ancestor.type.name)) {
            return true;
        }
    }

    return false;
}

// 识别单个文本块当前的列表类型与勾选状态
function detectEntryListKind(
    state: EditorView["state"],
    blockPos: number,
    blockNode: ProseMirrorNode,
): { kind: ListKind | "paragraph"; checked: boolean } {
    const $blockStart = state.doc.resolve(blockPos + 1);
    const plainText = blockNode.textContent ?? "";

    if (STACK_CHECKED_PREFIX_RE.test(plainText)) {
        return { kind: "stackList", checked: true };
    }
    if (STACK_ANY_PREFIX_RE.test(plainText)) {
        return { kind: "stackList", checked: false };
    }

    for (let depth = $blockStart.depth; depth > 0; depth--) {
        const ancestor = $blockStart.node(depth);
        const ancestorName = ancestor.type.name;
        const attrs = ancestor.attrs ?? {};

        if (isListItemName(ancestorName)) {
            if (typeof attrs.checked === "boolean") {
                return { kind: "taskList", checked: attrs.checked };
            }
            if (ancestorName.includes("task") || ancestorName.includes("todo")) {
                return { kind: "taskList", checked: Boolean(attrs.checked) };
            }
        }

        if (isListContainerName(ancestorName)) {
            if (ancestorName.includes("task") || ancestorName.includes("todo")) {
                return { kind: "taskList", checked: false };
            }
            if (ancestorName.includes("ordered")) {
                return { kind: "orderedList", checked: false };
            }
            return { kind: "unorderedList", checked: false };
        }
    }

    if (TASK_CHECKED_PREFIX_RE.test(plainText)) {
        return { kind: "taskList", checked: true };
    }
    if (TASK_UNCHECKED_PREFIX_RE.test(plainText)) {
        return { kind: "taskList", checked: false };
    }
    if (ORDERED_PREFIX_RE.test(plainText)) {
        return { kind: "orderedList", checked: false };
    }
    if (UNORDERED_PREFIX_RE.test(plainText)) {
        return { kind: "unorderedList", checked: false };
    }

    return { kind: "paragraph", checked: false };
}

// 剥离文本块内容开头残留的文本前缀（如 [stack] / - / 1. / [ ]），保留后续所有行内格式节点
function stripLeadingInlinePrefix(node: ProseMirrorNode): Fragment {
    const plainText = node.textContent ?? "";
    let prefixLen = 0;

    const matchers = [
        STACK_CHECKED_PREFIX_RE,
        STACK_ANY_PREFIX_RE,
        TASK_CHECKED_PREFIX_RE,
        TASK_UNCHECKED_PREFIX_RE,
        ORDERED_PREFIX_RE,
        UNORDERED_PREFIX_RE,
    ];

    for (const re of matchers) {
        const m = plainText.match(re);
        if (m && m[0].length > 0) {
            prefixLen = m[0].length;
            break;
        }
    }

    if (prefixLen <= 0) {
        return node.content;
    }

    const totalSize = node.content.size;
    let remaining = prefixLen;
    let cutOffset = 0;

    node.content.forEach((child, offset) => {
        if (remaining <= 0) return;
        if (child.isText) {
            const len = (child.text ?? "").length;
            if (remaining >= len) {
                remaining -= len;
                cutOffset = offset + child.nodeSize;
            } else {
                cutOffset = offset + remaining;
                remaining = 0;
            }
        } else {
            cutOffset = offset + child.nodeSize;
        }
    });

    if (cutOffset <= 0) {
        return node.content;
    }
    if (cutOffset >= totalSize) {
        return Fragment.empty;
    }
    return node.content.cut(cutOffset, totalSize);
}

// 收集选区覆盖的可切换条目（支持单行、多行及整段列表项，自动跳过标题和受保护块）
function collectCandidateEntries(view: EditorView): CandidateEntry[] {
    const { state } = view;
    const { selection } = state;
    const entries: CandidateEntry[] = [];
    const seenTextblocks = new Set<number>();

    const addTextblock = (textblockPos: number, textblockNode: ProseMirrorNode) => {
        if (!textblockNode.isTextblock || seenTextblocks.has(textblockPos)) return;
        const $inside = state.doc.resolve(textblockPos + 1);
        if (isProtectedBlock(state, $inside, textblockNode)) return;

        seenTextblocks.add(textblockPos);

        // 若该文本块位于列表项内，记录其直接所属的 list_item 范围，便于按条目粒度拆解或重建
        let unitPos = textblockPos;
        let unitEnd = textblockPos + textblockNode.nodeSize;

        for (let depth = $inside.depth; depth > 0; depth--) {
            const ancestor = $inside.node(depth);
            if (isListItemName(ancestor.type.name)) {
                unitPos = $inside.before(depth);
                unitEnd = unitPos + ancestor.nodeSize;
                break;
            }
        }

        const info = detectEntryListKind(state, textblockPos, textblockNode);
        entries.push({
            textblockPos,
            textblockEnd: textblockPos + textblockNode.nodeSize,
            unitPos,
            unitEnd,
            node: textblockNode,
            kind: info.kind,
            checked: info.checked,
        });
    };

    if (selection.empty) {
        const { $from } = selection;
        if ($from.parent.isTextblock) {
            addTextblock($from.before($from.depth), $from.parent);
        }
    } else {
        state.doc.nodesBetween(selection.from, selection.to, (node, pos) => {
            if (node.isTextblock) {
                addTextblock(pos, node);
            }
            return undefined;
        });
    }

    return entries;
}

// 构造单个目标节点（还原为 paragraph，或构建对应列表项节点）
function buildTargetListItemNode(
    state: EditorView["state"],
    types: ReturnType<typeof resolveListSchemaTypes>,
    entry: CandidateEntry,
    targetKind: ListKind | "paragraph",
): ProseMirrorNode | null {
    const { paragraphType, listItemType, taskListItemType } = types;
    if (!paragraphType) return null;

    let cleanContent = stripLeadingInlinePrefix(entry.node);

    // 若目标为 Stack 清单，在独立 paragraph 内加入 `(stack) ` / `(stack:x) ` 标记，不包在 list_item / bullet_list 中
    if (targetKind === "stackList") {
        const stackMarker = entry.checked ? "(stack:x) " : "(stack) ";
        cleanContent = Fragment.from(state.schema.text(stackMarker)).append(cleanContent);
    }

    const paragraphNode = paragraphType.create(null, cleanContent);
    if (targetKind === "paragraph" || targetKind === "stackList") {
        return paragraphNode;
    }

    if (targetKind === "taskList") {
        const itemType = taskListItemType ?? listItemType;
        if (!itemType) return paragraphNode;
        const itemAttrs =
            itemType.spec.attrs && "checked" in itemType.spec.attrs
                ? { checked: entry.checked }
                : undefined;
        return itemType.create(itemAttrs, paragraphNode);
    }

    if (!listItemType) return paragraphNode;
    const defaultItemAttrs =
        listItemType.spec.attrs && "checked" in listItemType.spec.attrs
            ? { checked: null }
            : undefined;
    return listItemType.create(defaultItemAttrs, paragraphNode);
}

// 统一切换 4 种列表：仅当全部已是目标格式时才还原为正文（paragraph）；混合格式则全部转为目标列表节点
function toggleFourListKinds(
    targetKind: ListKind,
    options?: { closeMenus?: boolean },
): boolean {
    const view = getActiveEditableView();
    if (!view) return false;

    const types = resolveListSchemaTypes(view);
    if (!types.paragraphType) return false;

    const entries = collectCandidateEntries(view);
    if (entries.length === 0) return false;

    const { state } = view;
    const { selection } = state;

    // 仅当选区内的候选条目全部已是目标列表类型时，才还原为普通正文（类似 Milkdown Text 按钮）
    const allAlreadyTarget = entries.every((e) => e.kind === targetKind);
    const resolvedTarget: ListKind | "paragraph" = allAlreadyTarget ? "paragraph" : targetKind;

    // 确定需要替换的顶层文档范围：
    // 若某些条目位于列表容器内，需把未选中的前后兄弟列表项一并保留（拆分为独立的列表前后段），避免破坏未选中的列表项
    const firstEntry = entries[0];
    const lastEntry = entries[entries.length - 1];

    let replaceFrom = firstEntry.unitPos;
    let replaceTo = lastEntry.unitEnd;

    const $firstUnit = state.doc.resolve(firstEntry.unitPos);
    const $lastUnit = state.doc.resolve(lastEntry.unitEnd);

    const leadingSiblingItems: ProseMirrorNode[] = [];
    const trailingSiblingItems: ProseMirrorNode[] = [];
    let leadingListType: NodeType | null = null;
    let leadingListAttrs: Record<string, any> | null = null;
    let trailingListType: NodeType | null = null;
    let trailingListAttrs: Record<string, any> | null = null;

    // 检查首条是否处于某个列表容器中，若是则扩展替换范围到整个列表容器并保留前面未选中的条目
    for (let depth = $firstUnit.depth; depth > 0; depth--) {
        const ancestor = $firstUnit.node(depth);
        if (isListContainerName(ancestor.type.name)) {
            const listStart = $firstUnit.before(depth);
            replaceFrom = Math.min(replaceFrom, listStart);
            leadingListType = ancestor.type;
            leadingListAttrs = ancestor.attrs ?? null;

            let childOffset = listStart + 1;
            ancestor.forEach((child) => {
                const childEnd = childOffset + child.nodeSize;
                if (childEnd <= firstEntry.unitPos) {
                    leadingSiblingItems.push(child);
                }
                childOffset = childEnd;
            });
            break;
        }
    }

    // 检查末条是否处于某个列表容器中，若是则扩展替换范围到整个列表容器并保留后面未选中的条目
    for (let depth = $lastUnit.depth; depth > 0; depth--) {
        const ancestor = $lastUnit.node(depth);
        if (isListContainerName(ancestor.type.name)) {
            const listEnd = $lastUnit.before(depth) + ancestor.nodeSize;
            replaceTo = Math.max(replaceTo, listEnd);
            trailingListType = ancestor.type;
            trailingListAttrs = ancestor.attrs ?? null;

            let childOffset = $lastUnit.before(depth) + 1;
            ancestor.forEach((child) => {
                const childEnd = childOffset + child.nodeSize;
                if (childOffset >= lastEntry.unitEnd) {
                    trailingSiblingItems.push(child);
                }
                childOffset = childEnd;
            });
            break;
        }
    }

    // 保留跨列表之间未被收集到的中间保护块（如中间夹着 H1~H6 标题或代码块）
    const entryByUnitPos = new Map<number, CandidateEntry>();
    for (const entry of entries) {
        entryByUnitPos.set(entry.unitPos, entry);
    }

    const resultNodes: ProseMirrorNode[] = [];

    if (leadingSiblingItems.length > 0 && leadingListType) {
        resultNodes.push(leadingListType.create(leadingListAttrs, leadingSiblingItems));
    }

    let pendingTargetItems: ProseMirrorNode[] = [];

    const flushTargetList = () => {
        if (pendingTargetItems.length === 0) return;
        if (resolvedTarget === "paragraph" || resolvedTarget === "stackList") {
            resultNodes.push(...pendingTargetItems);
            pendingTargetItems = [];
            return;
        }

        let containerType: NodeType | null = types.bulletListType;
        if (resolvedTarget === "orderedList") {
            containerType = types.orderedListType ?? types.bulletListType;
        } else if (resolvedTarget === "taskList") {
            containerType = types.taskListType ?? types.bulletListType;
        }

        if (containerType) {
            resultNodes.push(containerType.create(null, pendingTargetItems));
        } else {
            resultNodes.push(...pendingTargetItems);
        }
        pendingTargetItems = [];
    };

    // 遍历 replaceFrom ~ replaceTo 范围内的顶层块，按原顺序重排
    state.doc.nodesBetween(replaceFrom, replaceTo, (node, pos) => {
        // 如果整个列表容器在范围内，深入其内部 list_item 处理
        if (isListContainerName(node.type.name)) {
            return true;
        }

        const matchedEntry = entryByUnitPos.get(pos);
        if (matchedEntry) {
            const built = buildTargetListItemNode(state, types, matchedEntry, resolvedTarget);
            if (built) {
                if (resolvedTarget === "paragraph" || resolvedTarget === "stackList") {
                    flushTargetList();
                    resultNodes.push(built);
                } else {
                    pendingTargetItems.push(built);
                }
            }
            return false;
        }

        // 跳过已被前面列表容器拆出的首尾未选中兄弟条目
        if (pos < firstEntry.unitPos || pos >= lastEntry.unitEnd) {
            return false;
        }

        // 遇到中间夹杂的标题或特殊保护块，先收口前一段目标列表，再原样保留该保护块
        if (node.isBlock && !isListItemName(node.type.name)) {
            flushTargetList();
            resultNodes.push(node);
            return false;
        }

        return undefined;
    });

    flushTargetList();

    if (trailingSiblingItems.length > 0 && trailingListType) {
        resultNodes.push(trailingListType.create(trailingListAttrs, trailingSiblingItems));
    }

    if (resultNodes.length === 0) return false;

    // 记录原选区在首尾候选文本块内的相对字符偏移，用于整块替换后精准恢复选中状态
    const wasEmptySelection = selection.empty;
    const isBackwardSelection = selection.anchor > selection.head;
    const selStart = selection.from;
    const selEnd = selection.to;

    const firstStartOffset = Math.max(0, selStart - (firstEntry.textblockPos + 1));
    const lastEndOffset = Math.max(0, selEnd - (lastEntry.textblockPos + 1));

    const tr = state.tr.replaceWith(replaceFrom, replaceTo, Fragment.from(resultNodes));

    // 在替换后的新范围内收集转换后的文本块，精准恢复非空选区或光标位置
    const replacedRangeEnd = Math.min(
        replaceFrom + Fragment.from(resultNodes).size,
        tr.doc.content.size,
    );
    const newTextblocks: Array<{ start: number; end: number; text: string }> = [];
    tr.doc.nodesBetween(replaceFrom, replacedRangeEnd, (node, pos) => {
        if (node.isTextblock) {
            newTextblocks.push({
                start: pos + 1,
                end: pos + 1 + node.content.size,
                text: node.textContent ?? "",
            });
        }
        return undefined;
    });

    // 若首尾存在未选中的兄弟列表项，跳过它们，定位到实际参与转换的文本块区间
    const skipLeadingCount = leadingSiblingItems.length;
    const usableEndIdx = Math.max(
        skipLeadingCount,
        newTextblocks.length - trailingSiblingItems.length - 1,
    );
    const targetFirstBlock = newTextblocks[skipLeadingCount] ?? newTextblocks[0];
    const targetLastBlock = newTextblocks[usableEndIdx] ?? newTextblocks[newTextblocks.length - 1];

    if (targetFirstBlock && targetLastBlock) {
        const calcAdjustedPos = (
            block: { start: number; end: number; text: string },
            rawOffset: number,
        ) => {
            // 若目标为 Stack 清单，需跳过自动插入的 `(stack) ` 或 `(stack:x) ` 标记长度
            // 尾空格可选（Milkdown 解析段落时会 trim 尾空格）
            const stackPrefixMatch = block.text.match(/^\(stack(?::x)?\)[ \t]?/);

            const markerLen = stackPrefixMatch ? stackPrefixMatch[0].length : 0;
            const maxBodyLen = Math.max(0, block.end - block.start - markerLen);
            const clampedOffset = Math.max(0, Math.min(rawOffset, maxBodyLen));
            return Math.min(block.start + markerLen + clampedOffset, block.end);
        };

        if (wasEmptySelection) {
            const caretPos = calcAdjustedPos(targetFirstBlock, firstStartOffset);
            tr.setSelection(TextSelection.create(tr.doc, caretPos, caretPos));
        } else {
            // 多行选中时若原本从行首开始，保持覆盖首块正文起点；否则按相对偏移恢复
            const fromPos =
                selStart <= firstEntry.textblockPos + 1
                    ? targetFirstBlock.start
                    : calcAdjustedPos(targetFirstBlock, firstStartOffset);
            const toPos =
                selEnd >= lastEntry.textblockEnd - 1
                    ? targetLastBlock.end
                    : calcAdjustedPos(targetLastBlock, lastEndOffset);

            const finalFrom = Math.min(fromPos, toPos);
            const finalTo = Math.max(fromPos, toPos);
            const anchorPos = isBackwardSelection ? finalTo : finalFrom;
            const headPos = isBackwardSelection ? finalFrom : finalTo;
            tr.setSelection(TextSelection.create(tr.doc, anchorPos, headPos));
        }
    }

    return dispatchAndFocus(view, tr, {
        closeMenus: options?.closeMenus ?? true,
    });
}

// 无序列表切换（Cmd/Ctrl + Shift + ]）
export function applyUnorderedListAction(options?: { closeMenus?: boolean }): boolean {
    return toggleFourListKinds("unorderedList", options);
}

// 有序列表切换（Cmd/Ctrl + Shift + [）
export function applyOrderedListAction(options?: { closeMenus?: boolean }): boolean {
    return toggleFourListKinds("orderedList", options);
}

// 任务清单切换（Cmd/Ctrl + Shift + X）
export function applyTaskListAction(options?: { closeMenus?: boolean }): boolean {
    return toggleFourListKinds("taskList", options);
}

// 倒序清单（stack 清单）切换
export function applyStackListAction(options?: { closeMenus?: boolean }): boolean {
    return toggleFourListKinds("stackList", options);
}

// ============================================================================
// 分区 5：引用分组
// ============================================================================

export type { QuoteKind, QuoteAlertActionOptions };

export function applyQuoteOrAlertAction(
    targetKind: QuoteKind,
    options?: QuoteAlertActionOptions,
): boolean {
    return runQuoteOrAlertAction(targetKind, options);
}

export function applyBlockquoteAction(
    options?: QuoteAlertActionOptions,
): boolean {
    return runBlockquoteAction(options);
}

export function applyAlertNoteAction(
    options?: QuoteAlertActionOptions,
): boolean {
    return runAlertNoteAction(options);
}

export function applyAlertTipAction(
    options?: QuoteAlertActionOptions,
): boolean {
    return runAlertTipAction(options);
}

export function applyAlertImportantAction(
    options?: QuoteAlertActionOptions,
): boolean {
    return runAlertImportantAction(options);
}

export function applyAlertWarningAction(
    options?: QuoteAlertActionOptions,
): boolean {
    return runAlertWarningAction(options);
}

export function applyAlertCautionAction(
    options?: QuoteAlertActionOptions,
): boolean {
    return runAlertCautionAction(options);
}

// ============================================================================
// 分区 6：图片按钮
// ============================================================================

export async function applyInsertImageAction(options?: {
    closeMenus?: boolean;
    docContext?: {
        filePath: string | null;
        fileName: string;
        markdownContent: string;
        draftCacheId?: string;
    };
}): Promise<boolean> {
    const view = getActiveEditableView();
    if (!view) return false;

    if (options?.closeMenus ?? true) {
        registeredEditorBridge?.closeMenus?.();
    }

    const selectedPaths = await pickLocalImages();
    if (selectedPaths.length === 0) return false;

    const preparedList: PreparedImageInsertion[] = [];
    const skippedMessages: string[] = [];

    for (const filePath of selectedPaths) {
        const checked = await validateLocalImageFile(filePath);
        if (!checked.ok || !checked.meta) {
            if (checked.message) skippedMessages.push(checked.message);
            continue;
        }

        const prepared = await prepareImageInsertion({
            meta: checked.meta,
            filePath: options?.docContext?.filePath ?? null,
            fileName: options?.docContext?.fileName ?? "未命名",
            markdownContent: options?.docContext?.markdownContent ?? "",
            draftCacheId: options?.docContext?.draftCacheId,
        });

        if (prepared) {
            preparedList.push(prepared);
        } else {
            skippedMessages.push(`图片处理失败，已跳过：${checked.meta.fileName}`);
        }
    }

    if (skippedMessages.length > 0) {
        emitToast(skippedMessages[0]);
    }

    if (preparedList.length === 0) return false;

    const markdownToInsert = preparedList.map((item) => item.markdownSnippet).join("\n\n");
    const { state } = view;
    const { doc, schema } = state;
    const paragraphType = schema.nodes.paragraph ?? null;
    const anchor = resolveAnchorTopLevelBlock(view);
    if (!anchor) return false;

    let parsedNodes: ProseMirrorNode[] = [];
    if (registeredEditorBridge?.runMilkdownAction) {
        registeredEditorBridge.runMilkdownAction((ctx) => {
            try {
                const parser = ctx.get(parserCtx);
                const parsedDoc = parser(markdownToInsert);
                if (parsedDoc?.content && parsedDoc.content.childCount > 0) {
                    const list: ProseMirrorNode[] = [];
                    parsedDoc.content.forEach((child: ProseMirrorNode) => {
                        list.push(child);
                    });
                    parsedNodes = list;
                }
            } catch {
                parsedNodes = [];
            }
        });
    }

    if (parsedNodes.length === 0) {
        if (!paragraphType) return false;
        parsedNodes = preparedList.map((item) =>
            paragraphType.create(null, schema.text(item.markdownSnippet)),
        );
    }

    const tr = state.tr;
    const atStart = isCaretAtBlockStart(view);
    const replaceCurrentEmpty = isEmptyTopLevelParagraph(anchor.node);

    // 若插入在文档末尾，补充一个空段落，防止图片位于文末时无法继续在后面输入
    const insertingAtDocEnd = replaceCurrentEmpty
        ? anchor.end >= doc.content.size - 1
        : atStart
            ? false
            : anchor.end >= doc.content.size - 1;
    const trailingParagraph =
        insertingAtDocEnd && paragraphType ? paragraphType.create() : null;

    const nodesToInsert = trailingParagraph
        ? [...parsedNodes, trailingParagraph]
        : parsedNodes;
    const insertFragment = Fragment.from(nodesToInsert);

    let focusTargetPos = anchor.pos + 1;

    if (replaceCurrentEmpty) {
        tr.replaceWith(anchor.pos, anchor.end, insertFragment);
        focusTargetPos = trailingParagraph
            ? Math.min(anchor.pos + insertFragment.size - 1, tr.doc.content.size)
            : Math.min(anchor.pos + insertFragment.size, tr.doc.content.size);
    } else if (atStart) {
        // 行首：在当前块上方插入
        tr.insert(anchor.pos, insertFragment);
        focusTargetPos = Math.min(anchor.pos + insertFragment.size, tr.doc.content.size);
    } else {
        // 行中或行尾：在当前块下方插入
        tr.insert(anchor.end, insertFragment);
        focusTargetPos = trailingParagraph
            ? Math.min(anchor.end + insertFragment.size - 1, tr.doc.content.size)
            : Math.min(anchor.end + insertFragment.size, tr.doc.content.size);
    }

    tr.setSelection(
        TextSelection.near(
            tr.doc.resolve(Math.max(0, Math.min(focusTargetPos, tr.doc.content.size))),
            1,
        ),
    );
    dispatchAndFocus(view, tr, { closeMenus: false });

    // 派发插入完成事件，供悬停提示（50MB / 兼容风险）绑定提示元数据
    window.dispatchEvent(
        new CustomEvent("finchmark:images-inserted", {
            detail: {
                items: preparedList,
                filePath: options?.docContext?.filePath ?? null,
            },
        }),
    );

    return true;
}

// ============================================================================
// 分区 7：表格按钮
// ============================================================================

import { commandsCtx } from "@milkdown/kit/core";
import { insertTableCommand } from "@milkdown/kit/preset/gfm";

export interface InsertTableOptions {
    rows?: number;
    cols?: number;
    closeMenus?: boolean;
}

// 直接走 Milkdown 原生表格命令插入表格
export function applyInsertTableAction(
    options?: InsertTableOptions,
): boolean {
    const view = getActiveEditableView();
    if (!view) return false;

    const rows = Math.max(1, Math.min(20, Math.floor(Number(options?.rows) || 3)));
    const cols = Math.max(1, Math.min(20, Math.floor(Number(options?.cols) || 3)));

    let handledByNative = false;

    if (registeredEditorBridge?.runMilkdownAction) {
        handledByNative = registeredEditorBridge.runMilkdownAction((ctx) => {
            const commands = ctx.get(commandsCtx);
            commands.call(insertTableCommand.key, { row: rows, col: cols });
        });
    }

    if (!handledByNative) {
        const { table, table_row, table_header, table_cell, paragraph } = view.state.schema.nodes;
        if (!table || !table_row || !table_header || !table_cell) return false;

        const makeCell = (cellType: typeof table_header) =>
            cellType.createAndFill(null, paragraph ? paragraph.createAndFill() : undefined) ??
            cellType.create();

        const headerCells = Array.from({ length: cols }, () => makeCell(table_header));
        const bodyRows = Array.from({ length: Math.max(0, rows - 1) }, () =>
            table_row.create(null, Array.from({ length: cols }, () => makeCell(table_cell))),
        );
        const tableNode = table.create(null, [
            table_row.create(null, headerCells),
            ...bodyRows,
        ]);

        const { $from } = view.state.selection;
        const insertPos = $from.depth >= 1 ? $from.before(1) + $from.node(1).nodeSize : view.state.doc.content.size;
        const tr = view.state.tr.insert(insertPos, tableNode);
        tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(insertPos + 4, tr.doc.content.size)), 1));
        view.dispatch(tr.scrollIntoView());
    }

    if (options?.closeMenus ?? true) {
        registeredEditorBridge?.closeMenus?.();
    }

    setTimeout(() => {
        if (!view.isDestroyed && !view.composing) {
            view.focus();
        }
    }, 0);

    return true;
}

// ============================================================================
// 分区 8：其它按钮或扩展
// ============================================================================

import {
    openMathEditorAtRange,
    type MathKind,
} from "../markdown/extensions/math.ts";
import { openMermaidEditorAtRange } from "../markdown/extensions/mermaid.ts";

type BlockInsertKind = "thematicBreak" | "codeBlock" | "mathBlock" | "mermaid";

interface TopLevelAnchorInfo {
    node: ProseMirrorNode;
    pos: number;
    end: number;
}

// 查找水平分割线节点类型（兼容 schema 命名差异）
function findHorizontalRuleNodeType(view: EditorView): NodeType | null {
    const nodes = view.state.schema.nodes;
    return nodes.hr ?? nodes.horizontal_rule ?? nodes.horizontalRule ?? null;
}

// 查找代码块节点类型（兼容 schema 命名差异）
function findCodeBlockNodeType(view: EditorView): NodeType | null {
    const nodes = view.state.schema.nodes;
    return nodes.code_block ?? nodes.codeBlock ?? nodes.fence ?? null;
}

// 判断当前选区折叠光标是否处于所在块的起始位置（行首）
function isCaretAtBlockStart(view: EditorView): boolean {
    const { selection } = view.state;
    if (!selection.empty) return false;

    const { $from } = selection;
    if ($from.depth <= 0) return false;

    const blockStart = $from.start($from.depth);
    // 紧挨块起点（或允许跨过空行/起始边界）视为行首
    return $from.pos <= blockStart + 1;
}

// 获取光标/选区所在的顶层块信息
function resolveAnchorTopLevelBlock(view: EditorView): TopLevelAnchorInfo | null {
    const { doc, selection } = view.state;
    const probePos = Math.max(0, Math.min(selection.$from.pos, doc.content.size));
    const $probe = doc.resolve(probePos);

    if ($probe.depth >= 1) {
        const topIndex = $probe.index(0);
        if (topIndex >= 0 && topIndex < doc.childCount) {
            const node = doc.child(topIndex);
            let pos = 0;
            for (let i = 0; i < topIndex; i++) {
                pos += doc.child(i).nodeSize;
            }
            return { node, pos, end: pos + node.nodeSize };
        }
    }

    if (doc.childCount > 0) {
        const node = doc.child(0);
        return { node, pos: 0, end: node.nodeSize };
    }

    return null;
}

// 判断顶层块是否为空段落（可直接被块级插入替换）
function isEmptyTopLevelParagraph(node: ProseMirrorNode): boolean {
    if (node.type.name !== "paragraph") return false;
    const text = (node.textContent ?? "").replace(/[\s\u200B\u00A0]/g, "");
    return text.length === 0 && node.childCount === 0;
}

// 构造各块级节点
function buildSection8BlockNode(
    view: EditorView,
    kind: BlockInsertKind,
): ProseMirrorNode | null {
    const { schema } = view.state;
    const paragraphType = schema.nodes.paragraph ?? null;

    if (kind === "thematicBreak") {
        const hrType = findHorizontalRuleNodeType(view);
        return hrType ? hrType.create() : null;
    }

    if (kind === "codeBlock") {
        const codeBlockType = findCodeBlockNodeType(view);
        if (!codeBlockType) return null;
        const attrs =
            codeBlockType.spec.attrs && "language" in codeBlockType.spec.attrs
                ? { ...codeBlockType.spec.attrs, language: "" }
                : null;
        return codeBlockType.create(attrs);
    }

    if (kind === "mermaid") {
        const codeBlockType = findCodeBlockNodeType(view);
        if (!codeBlockType) return null;
        const attrs =
            codeBlockType.spec.attrs && "language" in codeBlockType.spec.attrs
                ? { ...codeBlockType.spec.attrs, language: "mermaid" }
                : { language: "mermaid" };
        return codeBlockType.create(attrs);
    }

    if (kind === "mathBlock") {
        // 默认形态：独占行的 $$\n...\n$$（对应 math.ts 的 display-multiline）
        if (!paragraphType) return null;
        const hardBreakType =
            schema.nodes.hard_break ?? schema.nodes.hardBreak ?? schema.nodes.hardbreak ?? null;
        if (hardBreakType) {
            return paragraphType.create(null, [
                schema.text("$$"),
                hardBreakType.create(),
                hardBreakType.create(),
                schema.text("$$"),
            ]);
        }
        return paragraphType.create(null, schema.text("$$\n\n$$"));
    }

    return null;
}

// 根据光标坐标构造兜底锚点，确保弹窗在 Widget 尚未挂载时也能定位
function createFallbackAnchorAtPos(view: EditorView, docPos: number): HTMLElement | null {
    if (typeof document === "undefined") return null;
    try {
        const safePos = Math.max(0, Math.min(docPos, view.state.doc.content.size));
        const coords = view.coordsAtPos(safePos);
        const el = document.createElement("span");
        el.setAttribute("data-finch-math-anchor", "true");
        el.style.position = "fixed";
        el.style.left = `${coords.left}px`;
        el.style.top = `${coords.top}px`;
        el.style.width = `${Math.max(4, coords.right - coords.left)}px`;
        el.style.height = `${Math.max(16, coords.bottom - coords.top)}px`;
        el.style.pointerEvents = "none";
        el.style.opacity = "0";
        document.body.appendChild(el);
        window.setTimeout(() => el.remove(), 30000);
        return el;
    } catch {
        return null;
    }
}

// 插入后延迟一帧自动唤起公式块或 Mermaid 块编辑浮层
function scheduleBlockPopupAfterInsert(
    view: EditorView,
    kind: "mathBlock" | "mermaid",
    expectedBlockStart: number,
): void {
    requestAnimationFrame(() => {
        if (view.isDestroyed || !view.editable) return;

        let targetFrom = -1;
        let targetTo = -1;
        let sourceText = "";

        view.state.doc.descendants((node, pos) => {
            if (targetFrom >= 0) return false;
            if (kind === "mermaid") {
                const isCode =
                    node.type.name === "code_block" ||
                    node.type.name === "codeBlock" ||
                    node.type.name === "fence";
                if (
                    isCode &&
                    String(node.attrs?.language ?? "").toLowerCase() === "mermaid" &&
                    Math.abs(pos - expectedBlockStart) <= 8
                ) {
                    targetFrom = pos + 1;
                    targetTo = pos + node.nodeSize - 1;
                    sourceText = node.textContent ?? "";
                    return false;
                }
            } else if (kind === "mathBlock" && node.type.name === "paragraph") {
                if (Math.abs(pos - expectedBlockStart) <= 8) {
                    targetFrom = pos + 1;
                    targetTo = pos + node.nodeSize - 1;
                    sourceText = "";
                    return false;
                }
            }
            return true;
        });

        if (targetFrom < 0 || targetTo < targetFrom) {
            return;
        }

        const selector =
            kind === "mermaid"
                ? `[data-finch-mermaid='true'][data-finch-mermaid-from='${targetFrom}']`
                : `[data-finch-math='true'][data-finch-math-from='${targetFrom}']`;

        let anchor =
            (document.querySelector(selector) as HTMLElement | null) ??
            (document.querySelector(
                kind === "mermaid"
                    ? "[data-finch-mermaid='true']:last-of-type"
                    : "[data-finch-math='true']:last-of-type",
            ) as HTMLElement | null) ??
            createFallbackAnchorAtPos(view, targetFrom);

        if (!anchor) return;

        if (kind === "mermaid") {
            openMermaidEditorAtRange(view, anchor, {
                from: targetFrom,
                to: targetTo,
                source: sourceText,
            });
        } else {
            openMathEditorAtRange(view, anchor, {
                from: targetFrom,
                to: targetTo,
                source: sourceText,
                kind: "display-multiline" as MathKind,
                isBlock: true,
            });
        }
    });
}

// 统一执行分区 8 块级插入（水平分割线、代码块、公式块、Mermaid 块）
function insertSection8Block(
    kind: BlockInsertKind,
    options?: { closeMenus?: boolean },
): boolean {
    const view = getActiveEditableView();
    if (!view) return false;

    const { state } = view;
    const { doc } = state;
    const paragraphType = state.schema.nodes.paragraph ?? null;
    const targetNode = buildSection8BlockNode(view, kind);
    if (!targetNode) return false;

    const anchor = resolveAnchorTopLevelBlock(view);
    if (!anchor) return false;

    const tr = state.tr;
    const atStart = isCaretAtBlockStart(view);
    const replaceCurrentEmpty = isEmptyTopLevelParagraph(anchor.node);

    let insertedNodePos = anchor.pos;
    let caretPos = anchor.pos + 1;

    if (kind === "thematicBreak") {
        // 水平分割线：纯插入，确保后方有可编辑空段落并落光标于该段落开头
        const trailingParagraph = paragraphType ? paragraphType.create() : null;

        if (replaceCurrentEmpty) {
            const fragmentNodes = trailingParagraph
                ? [targetNode, trailingParagraph]
                : [targetNode];
            tr.replaceWith(anchor.pos, anchor.end, Fragment.from(fragmentNodes));
            insertedNodePos = anchor.pos;
            caretPos = anchor.pos + targetNode.nodeSize + 1;
        } else if (atStart) {
            // 光标在行首：在当前块上方插入分割线（若下一块不是分割线且无紧邻空行，只插分割线）
            tr.insert(anchor.pos, targetNode);
            insertedNodePos = anchor.pos;
            caretPos = anchor.pos + targetNode.nodeSize + 1;
        } else {
            // 光标在行中/行尾或有选区：在当前块下方插入分割线，并在其后补可编辑空段落
            const insertAt = anchor.end;
            const fragmentNodes = trailingParagraph
                ? [targetNode, trailingParagraph]
                : [targetNode];
            tr.insert(insertAt, Fragment.from(fragmentNodes));
            insertedNodePos = insertAt;
            caretPos = insertAt + targetNode.nodeSize + 1;
        }

        tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(caretPos, tr.doc.content.size)), 1));
        return dispatchAndFocus(view, tr, {
            closeMenus: options?.closeMenus ?? true,
        });
    }

    // codeBlock / mathBlock / mermaid：
    // 空段落直接替换；非空行或非作用域块：行首插上方，行中/行尾插下方；
    // 若插入点后方为空（位于文末），顺带补一个空段落，避免文末无法继续新建下一行
    const isInsertingAtDocEnd =
        replaceCurrentEmpty
            ? anchor.end >= doc.content.size - 1
            : atStart
                ? false
                : anchor.end >= doc.content.size - 1;
    const trailingEmptyPara =
        isInsertingAtDocEnd && paragraphType ? paragraphType.createAndFill() : null;

    if (replaceCurrentEmpty) {
        const nodesToPut = trailingEmptyPara ? [targetNode, trailingEmptyPara] : targetNode;
        tr.replaceWith(anchor.pos, anchor.end, nodesToPut);
        insertedNodePos = anchor.pos;
    } else if (atStart) {
        tr.insert(anchor.pos, targetNode);
        insertedNodePos = anchor.pos;
    } else {
        const nodesToInsert = trailingEmptyPara ? [targetNode, trailingEmptyPara] : targetNode;
        tr.insert(anchor.end, nodesToInsert);
        insertedNodePos = anchor.end;
    }

    if (kind === "codeBlock") {
        // 光标落入新代码块内容区开头
        caretPos = Math.min(insertedNodePos + 1, tr.doc.content.size);
        tr.setSelection(TextSelection.near(tr.doc.resolve(caretPos), 1));
        const ok = dispatchAndFocus(view, tr, {
            closeMenus: options?.closeMenus ?? true,
        });
        return ok;
    }

    // mathBlock 与 mermaid：派发插入后在下一帧自动弹出编辑浮层
    caretPos = Math.min(insertedNodePos + 1, tr.doc.content.size);
    tr.setSelection(TextSelection.near(tr.doc.resolve(caretPos), 1));
    const dispatched = dispatchAndFocus(view, tr, {
        closeMenus: options?.closeMenus ?? true,
    });
    if (dispatched) {
        scheduleBlockPopupAfterInsert(view, kind, insertedNodePos);
    }
    return dispatched;
}

// 插入水平分割线
export function applyThematicBreakAction(options?: { closeMenus?: boolean }): boolean {
    return insertSection8Block("thematicBreak", options);
}

// 插入普通代码块
export function applyCodeBlockAction(options?: { closeMenus?: boolean }): boolean {
    return insertSection8Block("codeBlock", options);
}

// 插入公式块（默认 $$\n...\n$$）并自动打开编辑浮层
export function applyMathBlockAction(options?: { closeMenus?: boolean }): boolean {
    return insertSection8Block("mathBlock", options);
}

// 插入 Mermaid 块并自动打开编辑浮层
export function applyMermaidBlockAction(options?: { closeMenus?: boolean }): boolean {
    return insertSection8Block("mermaid", options);
}

// 插入行内公式（统一在 selection.to 处插入行内公式并自动打开编辑浮层）
export function applyInlineMathAction(options?: { closeMenus?: boolean }): boolean {
    const view = getActiveEditableView();
    if (!view) return false;

    const { state } = view;
    const { selection } = state;
    const insertPos = Math.max(0, Math.min(selection.to, state.doc.content.size));

    const $pos = state.doc.resolve(insertPos);
    const isAtStart = $pos.parentOffset === 0;
    const isAtEnd = $pos.parentOffset === $pos.parent.content.size;

    let placeholder = "$\u200B$";
    let rangeFrom = insertPos;

    // ★ 核心修复：如果是行尾或空行，补充不可见零宽字符作为物理文本锚点，防止光标失去落脚点
    if (isAtEnd) {
        placeholder += "\u200B";
    }
    if (isAtStart && isAtEnd) {
        placeholder = "\u200B" + placeholder;
        rangeFrom += 1;
    }

    const rangeTo = rangeFrom + "$\u200B$".length;
    const tr = state.tr.insertText(placeholder, insertPos, insertPos);
    const afterPos = Math.min(insertPos + placeholder.length, tr.doc.content.size);

    tr.setSelection(TextSelection.create(tr.doc, afterPos));
    view.dispatch(tr.scrollIntoView());

    if (options?.closeMenus ?? true) {
        registeredEditorBridge?.closeMenus?.();
    }

    requestAnimationFrame(() => {
        if (view.isDestroyed || !view.editable) return;
        const anchor =
            (document.querySelector(
                `[data-finch-math='true'][data-finch-math-from='${rangeFrom}']`,
            ) as HTMLElement | null) ??
            createFallbackAnchorAtPos(view, rangeFrom);
        if (!anchor) return;

        openMathEditorAtRange(view, anchor, {
            from: rangeFrom,
            to: rangeTo,
            source: "",
            kind: "inline" as MathKind,
            isBlock: false,
        });
    });

    return true;
}

const normalizeActionOptions = (payload?: unknown): { closeMenus?: boolean } =>
    payload && typeof payload === "object"
        ? (payload as { closeMenus?: boolean })
        : { closeMenus: true };

const actionRegistry: Partial<Record<ToolbarActionId, ToolbarActionHandler>> = {
    paste: (payload) => applyPasteAction(normalizeActionOptions(payload)),
    pasteAsPlainText: (payload) => applyPasteAsPlainTextAction(normalizeActionOptions(payload)),
    cut: (payload) => applyCutAction(normalizeActionOptions(payload)),
    copy: (payload) => applyCopyAction(normalizeActionOptions(payload)),
    bold: (payload) => applyBoldAction(normalizeActionOptions(payload)),
    italic: (payload) => applyItalicAction(normalizeActionOptions(payload)),
    strikethrough: (payload) => applyStrikethroughAction(normalizeActionOptions(payload)),
    link: (payload) =>
        applyLinkAction(
            payload && typeof payload === "object"
                ? (payload as { closeMenus?: boolean; href?: string })
                : { closeMenus: true },
        ),
    inlineCode: (payload) => applyInlineCodeAction(normalizeActionOptions(payload)),
    clearFormatting: (payload) => applyClearFormattingAction(normalizeActionOptions(payload)),
    h1: (payload) => applyH1Action(normalizeActionOptions(payload)),
    h2: (payload) => applyH2Action(normalizeActionOptions(payload)),
    h3: (payload) => applyH3Action(normalizeActionOptions(payload)),
    h4: (payload) => applyH4Action(normalizeActionOptions(payload)),
    unorderedList: (payload) => applyUnorderedListAction(normalizeActionOptions(payload)),
    orderedList: (payload) => applyOrderedListAction(normalizeActionOptions(payload)),
    taskList: (payload) => applyTaskListAction(normalizeActionOptions(payload)),
    stackList: (payload) => applyStackListAction(normalizeActionOptions(payload)),
    blockquote: (payload) => applyBlockquoteAction(normalizeActionOptions(payload)),
    "alert-note": (payload) => applyAlertNoteAction(normalizeActionOptions(payload)),
    "alert-tip": (payload) => applyAlertTipAction(normalizeActionOptions(payload)),
    "alert-important": (payload) => applyAlertImportantAction(normalizeActionOptions(payload)),
    "alert-warning": (payload) => applyAlertWarningAction(normalizeActionOptions(payload)),
    "alert-caution": (payload) => applyAlertCautionAction(normalizeActionOptions(payload)),
    table: (payload) =>
        applyInsertTableAction(
            payload && typeof payload === "object"
                ? (payload as InsertTableOptions)
                : { rows: 3, cols: 3, closeMenus: true },
        ),
    image: (payload) =>
        applyInsertImageAction(
            payload && typeof payload === "object"
                ? (payload as {
                    closeMenus?: boolean;
                    docContext?: {
                        filePath: string | null;
                        fileName: string;
                        markdownContent: string;
                        draftCacheId?: string;
                    };
                })
                : { closeMenus: true },
        ),
    codeBlock: (payload) => applyCodeBlockAction(normalizeActionOptions(payload)),
    inlineMath: (payload) => applyInlineMathAction(normalizeActionOptions(payload)),
    mathBlock: (payload) => applyMathBlockAction(normalizeActionOptions(payload)),
    mermaid: (payload) => applyMermaidBlockAction(normalizeActionOptions(payload)),
    thematicBreak: (payload) => applyThematicBreakAction(normalizeActionOptions(payload)),
};

// 统一工具栏动作分发与组合式导出
export function useToolbarActions() {
    const runAction = (actionId: ToolbarActionId, payload?: unknown): boolean | Promise<boolean> => {
        const handler = actionRegistry[actionId];
        if (!handler) {
            return false;
        }
        return handler(payload);
    };

    return {
        runAction,
        applyPasteAction,
        applyPasteAsPlainTextAction,
        applyCutAction,
        applyCopyAction,
        applyBoldAction,
        applyItalicAction,
        applyStrikethroughAction,
        applyLinkAction,
        applyInlineCodeAction,
        applyClearFormattingAction,
        applyHeadingAction,
        applyH1Action,
        applyH2Action,
        applyH3Action,
        applyH4Action,
        applyUnorderedListAction,
        applyOrderedListAction,
        applyTaskListAction,
        applyStackListAction,
        applyBlockquoteAction,
        applyAlertNoteAction,
        applyAlertTipAction,
        applyAlertImportantAction,
        applyAlertWarningAction,
        applyAlertCautionAction,
        applyInsertTableAction,
        applyInsertImageAction,
        applyCodeBlockAction,
        applyMathBlockAction,
        applyMermaidBlockAction,
        applyInlineMathAction,
        applyThematicBreakAction,
        registerToolbarEditorBridge,
        registerLinkDialogListener,
    };
}
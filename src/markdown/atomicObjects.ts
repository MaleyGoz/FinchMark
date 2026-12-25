// src/markdown/atomicObjects.ts — 原子化整体对象通用规则（行内公式、公式块、Mermaid 图表）

import { TextSelection, type EditorState, type Transaction } from "@milkdown/kit/prose/state";
import type { Node as PmNode } from "@milkdown/kit/prose/model";
import type { EditorView } from "@milkdown/kit/prose/view";

export type AtomicKind = "inline" | "block";

export interface AtomicSpan {
    /** 原子对象在 ProseMirror 文档中的起始偏移 */
    from: number;
    /** 原子对象在 ProseMirror 文档中的结束偏移 */
    to: number;
    /** 行内整体对象或块级整体对象 */
    kind: AtomicKind;
}

import { Decoration, DecorationSet } from "@milkdown/kit/prose/view";

export type AtomicSpanCollector = (doc: PmNode) => AtomicSpan[];

/**
 * 判断文档在 `pos` 之后是否没有后续内容（处于文档末尾或紧邻结尾）
 */
export function isPositionAtDocumentEnd(doc: PmNode, pos: number): boolean {
    const clamped = Math.max(0, Math.min(pos, doc.content.size));
    return clamped >= doc.content.size - 1;
}

/**
 * 在块级对象插入后，若后方为空（位于文末），自动补一个空段落，保证后续可正常新建/编辑下一行
 * 返回建议落点的文档位置
 */
export function appendTrailingParagraphIfEmpty(
    tr: Transaction,
    afterBlockPos: number,
): number {
    const safeAfterPos = Math.max(0, Math.min(afterBlockPos, tr.doc.content.size));
    if (!isPositionAtDocumentEnd(tr.doc, safeAfterPos)) {
        return safeAfterPos;
    }
    const paragraphType = tr.doc.type.schema.nodes.paragraph;
    if (!paragraphType) {
        return safeAfterPos;
    }
    const emptyPara = paragraphType.createAndFill();
    if (!emptyPara) {
        return safeAfterPos;
    }
    tr.insert(safeAfterPos, emptyPara);
    return Math.min(safeAfterPos + 1, tr.doc.content.size);
}

const ATOMIC_SELECTED_CLASS = "fm-atomic-selected";
const ATOMIC_STYLE_ID = "finch-atomic-objects-style";

function ensureAtomicStyleInjected(): void {
    if (typeof document === "undefined") return;
    if (document.getElementById(ATOMIC_STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = ATOMIC_STYLE_ID;
    style.textContent = `
        .ProseMirror .fm-math-inline-node.${ATOMIC_SELECTED_CLASS},
        .ProseMirror .fm-math-block-node.${ATOMIC_SELECTED_CLASS} {
            background-color: rgba(128, 128, 128, 0.12) !important;
        }

        .ProseMirror .fm-math-block-node.${ATOMIC_SELECTED_CLASS},
        .ProseMirror .finch-mermaid-preview.${ATOMIC_SELECTED_CLASS} {
            background: var(--finch-bg-subtle, rgba(128, 128, 128, 0.06)) !important;
            border-color: var(--finch-primary, #db2274) !important;
        }

        .ProseMirror .${ATOMIC_SELECTED_CLASS}:not(.fm-math-inline-node):not(.fm-math-block-node):not(.finch-mermaid-preview) {
            background-color: rgba(128, 128, 128, 0.12) !important;
            border-radius: 4px;
        }
    `;
    document.head.appendChild(style);
}

/**
 * 当选区覆盖某个原子对象区间时，为该区间生成高亮装饰，补齐 Widget 无法显示原生选区底色的问题
 */
export function buildAtomicSelectionDecorations(
    state: EditorState,
    spans: AtomicSpan[],
): DecorationSet {
    ensureAtomicStyleInjected();
    const { selection, doc } = state;
    if (selection.empty || spans.length === 0) {
        return DecorationSet.empty;
    }

    const decos: Decoration[] = [];
    for (const span of spans) {
        if (selection.from <= span.from && selection.to >= span.to) {
            if (span.kind === "block") {
                const node = doc.nodeAt(span.from);
                if (node) {
                    decos.push(
                        Decoration.node(span.from, span.from + node.nodeSize, {
                            class: ATOMIC_SELECTED_CLASS,
                        }),
                    );
                }
            } else {
                decos.push(
                    Decoration.inline(span.from, span.to, {
                        class: ATOMIC_SELECTED_CLASS,
                    }),
                );
            }
        }
    }
    return DecorationSet.create(doc, decos);
}

/**
 * 点击行内公式右侧或块级对象下方空白时，将光标精确落到对象后方或新建段落，避免点空白处无反应
 */
export function handleAtomicBlankClick(
    view: EditorView,
    event: MouseEvent,
    spans: AtomicSpan[],
): boolean {
    if (!view.editable || spans.length === 0) return false;
    if (!view.state.selection.empty) return false;

    const target = event.target as HTMLElement | null;
    if (!target) return false;

    if (target.closest("[data-finch-math='true'], [data-finch-mermaid='true']")) {
        return false;
    }

    const { state } = view;
    const inlineSpans = spans.filter((s) => s.kind === "inline");

    for (const span of inlineSpans) {
        const widgets = view.dom.querySelectorAll<HTMLElement>("[data-finch-math='true']");
        let widgetDOM: HTMLElement | null = null;
        for (const el of widgets) {
            if (
                Number(el.getAttribute("data-finch-math-from")) === span.from &&
                Number(el.getAttribute("data-finch-math-to")) === span.to
            ) {
                widgetDOM = el;
                break;
            }
        }
        if (!widgetDOM) continue;

        const rect = widgetDOM.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;

        const clickX = event.clientX;
        const clickY = event.clientY;

        const $from = state.doc.resolve(span.from);
        const $to = state.doc.resolve(span.to);

        // 判断公式前/后是否有真实字符
        const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, "\uFFFC");
        const hasTextBefore = textBefore.replace(/[\s\u200B\uFEFF]/g, "").length > 0;

        const textAfter = $to.parent.textBetween($to.parentOffset, $to.parent.content.size, undefined, "\uFFFC");
        const hasTextAfter = textAfter.replace(/[\s\u200B\uFEFF]/g, "").length > 0;

        const inRow = clickY >= rect.top - 12 && clickY <= rect.bottom + 12;

        // 1. 点在公式左侧
        if (clickX < rect.left) {
            // ★ 只有左侧纯粹是空白（行首公式），才由我们接管。
            // 如果有文字（哪怕只是空格），交给浏览器原生定位，防止吞掉空格前的点击。
            if (!hasTextBefore && inRow) {
                view.dispatch(
                    state.tr.setSelection(TextSelection.create(state.doc, span.from)).scrollIntoView()
                );
                scheduleCaretVisibilitySync(view);
                return true;
            }
        }
        // 2. 点在公式右侧
        else if (clickX >= rect.right) {
            // ★ 只有右侧纯粹是空白（行尾公式），才由我们接管。
            if (!hasTextAfter && inRow) {
                view.dispatch(
                    state.tr.setSelection(TextSelection.create(state.doc, span.to)).scrollIntoView()
                );
                scheduleCaretVisibilitySync(view);
                return true;
            }
        }
    }

    // ============== 3. 文档末尾块级公式下方的空白区域处理 ==============
    const lastBlock = [...spans]
        .filter((s) => s.kind === "block")
        .sort((a, b) => b.to - a.to)[0];
    if (lastBlock && lastBlock.to >= state.doc.content.size - 2) {
        const lastDom = view.nodeDOM(lastBlock.from) as HTMLElement | null;
        const nextSibling = lastDom?.nextElementSibling as HTMLElement | null;
        const blockRect = (nextSibling ?? lastDom)?.getBoundingClientRect();
        if (blockRect && event.clientY > blockRect.bottom) {
            const paragraphType = state.schema.nodes.paragraph;
            if (paragraphType) {
                const insertPos = Math.min(lastBlock.to, state.doc.content.size);
                const newPara = paragraphType.createAndFill();
                if (newPara) {
                    const tr = state.tr.insert(insertPos, newPara);
                    const targetPos = Math.min(insertPos + 1, tr.doc.content.size);
                    tr.setSelection(TextSelection.create(tr.doc, targetPos)).scrollIntoView();
                    view.dispatch(tr);
                    return true;
                }
            }
        }
    }

    return false;
}

export function scheduleCaretVisibilitySync(view: EditorView): void {
    if (typeof requestAnimationFrame === "undefined") return;
    requestAnimationFrame(() => {
        if (view.isDestroyed) return;
        const { state } = view;
        if (!(state.selection instanceof TextSelection)) return;
        if (!view.hasFocus()) {
            view.focus();
        }
        view.dispatch(
            state.tr.setSelection(state.selection).setMeta("addToHistory", false),
        );
    });
}

/**
 * 将光标或选区约束到原子对象外部：
 * - 折叠光标若落在原子对象内部，就近吸附到对象前或对象后
 * - 范围选区若端点落在原子对象内部，向外扩展到完整原子边界，保证整体选中
 */
export function constrainSelectionToAtomicSpans(
    newState: EditorState,
    spans: AtomicSpan[],
): Transaction | null {
    if (spans.length === 0) return null;
    const { selection } = newState;
    if (!(selection instanceof TextSelection)) return null;

    if (selection.empty) {
        const pos = selection.from;
        const inside = spans.find((s) => pos > s.from && pos < s.to);
        if (!inside) return null;
        const snapPos = pos - inside.from < inside.to - pos ? inside.from : inside.to;
        return newState.tr.setSelection(TextSelection.create(newState.doc, snapPos));
    }

    let nextFrom = selection.from;
    let nextTo = selection.to;
    let changed = false;

    for (const span of spans) {
        if (nextFrom > span.from && nextFrom < span.to) {
            nextFrom = span.from;
            changed = true;
        }
        if (nextTo > span.from && nextTo < span.to) {
            nextTo = span.to;
            changed = true;
        }
    }

    if (!changed) return null;

    const isBackward = selection.anchor > selection.head;
    const anchor = isBackward ? nextTo : nextFrom;
    const head = isBackward ? nextFrom : nextTo;
    return newState.tr.setSelection(TextSelection.create(newState.doc, anchor, head));
}

/**
 * 统一处理原子对象的键盘导航与整块删除：
 * - 行内对象：左右方向键跳过对象内部，Shift+左右方向键整体选中，紧邻 Backspace/Delete 整体删除
 * - 块级对象：在块前后紧邻位置按 Backspace/Delete 时整体删除，上下方向键自然跨块
 */
let pendingBlockDeleteKey: string | null = null;
let pendingBlockDeleteTimer: ReturnType<typeof setTimeout> | null = null;

function clearPendingBlockDelete(): void {
    pendingBlockDeleteKey = null;
    if (pendingBlockDeleteTimer !== null) {
        clearTimeout(pendingBlockDeleteTimer);
        pendingBlockDeleteTimer = null;
    }
}

/**
 * 统一处理原子对象的键盘导航与整块删除：
 * - 行内对象：左右方向键跳过对象内部，Shift+左右方向键整体选中，紧邻 Backspace/Delete 整体删除
 * - 块级对象：光标在块下方紧邻位置按 Backspace 需连续按 2 次才整体删除，避免误删
 */
export function handleAtomicKeyDown(
    view: EditorView,
    event: KeyboardEvent,
    spans: AtomicSpan[],
): boolean {
    if (!view.editable || spans.length === 0) return false;
    const { state } = view;
    const { selection } = state;
    if (!(selection instanceof TextSelection) || !selection.empty) {
        return false;
    }

    const pos = selection.from;
    const inlineSpans = spans.filter((s) => s.kind === "inline");
    const blockSpans = spans.filter((s) => s.kind === "block");

    // 0. 块级原子对象紧邻或位于文末时按 Enter，在块后新建一个空段落并落焦
    if (event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const adjacentBlock = blockSpans.find((s) => s.to === pos || s.to + 1 === pos);
        if (adjacentBlock) {
            const paragraphType = state.schema.nodes.paragraph;
            if (paragraphType) {
                event.preventDefault();
                const insertPos = Math.min(adjacentBlock.to, state.doc.content.size);
                const newPara = paragraphType.createAndFill();
                if (newPara) {
                    const tr = state.tr.insert(insertPos, newPara);
                    const targetPos = Math.min(insertPos + 1, tr.doc.content.size);
                    tr.setSelection(TextSelection.create(tr.doc, targetPos)).scrollIntoView();
                    view.dispatch(tr);
                    scheduleCaretVisibilitySync(view);
                    return true;
                }
            }
        }
    }

    // 1. 行内原子对象：右方向键从整体前跳到整体后
    if (event.key === "ArrowRight" && !event.shiftKey) {
        const nextInline = inlineSpans.find((s) => s.from === pos);
        if (nextInline) {
            event.preventDefault();
            view.dispatch(
                state.tr
                    .setSelection(TextSelection.create(state.doc, nextInline.to))
                    .scrollIntoView(),
            );
            scheduleCaretVisibilitySync(view);
            return true;
        }
    }

    // 2. 行内原子对象：左方向键从整体后跳到整体前
    if (event.key === "ArrowLeft" && !event.shiftKey) {
        const prevInline = inlineSpans.find((s) => s.to === pos);
        if (prevInline) {
            event.preventDefault();
            view.dispatch(
                state.tr
                    .setSelection(TextSelection.create(state.doc, prevInline.from))
                    .scrollIntoView(),
            );
            scheduleCaretVisibilitySync(view);
            return true;
        }
    }

    // 3. 行内原子对象：Shift + 左右方向键整体选中
    if (event.key === "ArrowRight" && event.shiftKey) {
        const nextInline = inlineSpans.find((s) => s.from === pos);
        if (nextInline) {
            event.preventDefault();
            view.dispatch(
                state.tr
                    .setSelection(TextSelection.create(state.doc, pos, nextInline.to))
                    .scrollIntoView(),
            );
            return true;
        }
    }

    if (event.key === "ArrowLeft" && event.shiftKey) {
        const prevInline = inlineSpans.find((s) => s.to === pos);
        if (prevInline) {
            event.preventDefault();
            view.dispatch(
                state.tr
                    .setSelection(TextSelection.create(state.doc, prevInline.from, pos))
                    .scrollIntoView(),
            );
            return true;
        }
    }

    // 4. 紧贴原子对象后方按 Backspace：
    // - 块级对象在下方（s.to + 1 === pos）时需按 2 次才整块删除，防止误删
    // - 其余紧邻位置保持原有整件删除逻辑
    if (event.key === "Backspace") {
        const belowBlockSpan = spans.find((s) => s.kind === "block" && s.to + 1 === pos);
        if (belowBlockSpan) {
            event.preventDefault();
            const blockKey = `${belowBlockSpan.from}:${belowBlockSpan.to}:${pos}`;
            if (pendingBlockDeleteKey === blockKey) {
                clearPendingBlockDelete();
                view.dispatch(
                    state.tr.delete(belowBlockSpan.from, belowBlockSpan.to).scrollIntoView(),
                );
                scheduleCaretVisibilitySync(view);
            } else {
                clearPendingBlockDelete();
                pendingBlockDeleteKey = blockKey;
                pendingBlockDeleteTimer = setTimeout(() => {
                    clearPendingBlockDelete();
                }, 1500);
            }
            return true;
        }

        clearPendingBlockDelete();
        const prevSpan = spans.find((s) => s.to === pos);
        if (prevSpan) {
            event.preventDefault();
            view.dispatch(state.tr.delete(prevSpan.from, prevSpan.to).scrollIntoView());
            scheduleCaretVisibilitySync(view);
            return true;
        }
    } else if (event.key !== "Shift") {
        clearPendingBlockDelete();
    }

    // 5. 紧贴原子对象前方按 Delete：整体删除整件原子对象
    if (event.key === "Delete") {
        const nextSpan = spans.find((s) => s.from === pos);
        if (nextSpan) {
            event.preventDefault();
            view.dispatch(state.tr.delete(nextSpan.from, nextSpan.to).scrollIntoView());
            scheduleCaretVisibilitySync(view);
            return true;
        }
    }

    return false;
}
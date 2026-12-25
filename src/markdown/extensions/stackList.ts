// src/markdown/extensions/stackList.ts
// FinchMark Stack 清单（Stack List / 清单栈）扩展：
// - 装饰器渲染：隐藏原始 `(stack) ` / `(stack:x) ` 标记，显示可点击切换的圆圈/绿勾徽章
// - 栈式向上新建：在当前 `(stack) ` 行按 Enter，新条目插在当前行上方（行中拆分时光标后内容带入新项）
// - 3 重防困 + Esc 避让弹窗：空 `(stack) ` 行按 Enter 退出到下方普通行；Mod+Enter 强制跳到下方普通行；点击下方普通区域自动脱离
// - 受保护块（代码块、引用块、表格、公式块、Mermaid、标题等）内的 `(stack) ` 不识别
// - 行首 `(stack) ` 前缀若被 inline code（反引号）包裹，视为字面文本不识别

import { $prose } from "@milkdown/kit/utils";
import {
    Plugin,
    PluginKey,
    TextSelection,
    type EditorState,
    type Transaction,
} from "@milkdown/kit/prose/state";
import {
    Decoration,
    DecorationSet,
    type EditorView,
} from "@milkdown/kit/prose/view";
import type {
    Mark,
    Node as ProseMirrorNode,
    ResolvedPos,
} from "@milkdown/kit/prose/model";

export interface StackListPluginOptions {
    /** 是否启用 Stack 清单栈式换行与样式 */
    enableStackList?: boolean;
    /** 已完成项文本保留当前颜色的比例（默认 70%，与任务列表视觉调性一致） */
    checkedTextMixPercent?: number;
}

const STYLE_ID = "finch-stack-list-style";
const stackListPluginKey = new PluginKey("finch-stack-list-plugin");

// 规范：
// - 行首 `(stack)` / `(stack) ` 是未完成 Stack 清单；
// - 行首 `(stack:x)` / `(stack:x) ` 是已完成 Stack 清单；
// - 必须小写 x；不允许前导空白；不允许 `-` 等列表前缀；尾部空格可选；
// - 尾部空格可选的原因：Milkdown / CommonMark 解析段落时会 trim 段落首尾空白，
//   导致空 stack 项的 `(stack) `（8 字符）被 trim 成 `(stack)`（7 字符）。
//   antiEscape 会在序列化出站 / Store 入站时补回尾空格，但 ProseMirror 内部 doc 仍是 7 字符，
//   所以这里两个正则必须允许 0 空格，否则 decorations 无法命中、徽章不渲染。
const STACK_CHECKED_PREFIX_RE = /^\(stack:x\)[ \t]?/;
const STACK_ANY_PREFIX_RE = /^\(stack(?::x)?\)[ \t]?/;

const CHECKED_CIRCLE_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='10' fill='%2316a34a'/%3E%3Cpath d='M7.2 12.3L10.4 15.5L17.1 8.6' fill='none' stroke='%23ffffff' stroke-width='2.3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`;

const UNCHECKED_CIRCLE_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='9.5' fill='none' stroke='%239ca3af' stroke-width='1.8'/%3E%3C/svg%3E")`;

function ensureStackListStyles(checkedTextMixPercent = 70): void {
    if (typeof document === "undefined") return;

    const mixPct = Math.max(20, Math.min(100, Math.round(checkedTextMixPercent)));
    const existing = document.getElementById(STYLE_ID) as HTMLStyleElement | null;

    const cssText = `
        /* Stack 清单与普通列表左对齐并统一项间距 */
        .ProseMirror [data-finch-stack-item="true"] {
            position: relative;
            margin-top: 0 !important;
            margin-bottom: 0 !important;
            padding-top: 2px !important;
            padding-bottom: 2px !important;
            line-height: 1.7;
        }

        /* 连续 Stack 清单项之间保持紧凑，仅在非连续项之间留出轻微间隔 */
        .ProseMirror [data-finch-stack-item="true"] + [data-finch-stack-item="true"] {
            margin-top: 0 !important;
        }

        .ProseMirror .finch-stack-badge {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 24px;
            height: 24px;
            margin-inline-end: 6px;
            vertical-align: -0.35em;
            line-height: 1;
            cursor: pointer;
            background-repeat: no-repeat;
            background-position: center;
            background-size: 18px 18px;
            box-shadow: none !important;
            user-select: none;
        }

        .ProseMirror .finch-stack-marker-raw {
            display: inline-block;
            width: 0;
            height: 1.7em;
            overflow: hidden;
            font-size: 0 !important;
            line-height: 1.7em !important;
            vertical-align: middle;
            color: transparent !important;
            user-select: none;
            pointer-events: none;
        }

        .ProseMirror .finch-stack-caret-anchor {
            display: inline;
            vertical-align: middle;
            font-size: inherit;
            line-height: inherit;
            user-select: none;
            pointer-events: none;
        }

        .ProseMirror .finch-stack-badge[data-checked="false"] {
            background-image: ${UNCHECKED_CIRCLE_SVG};
        }

        .ProseMirror .finch-stack-badge[data-checked="false"]:hover {
            filter: brightness(0.85);
        }

        .ProseMirror .finch-stack-badge[data-checked="true"] {
            background-image: ${CHECKED_CIRCLE_SVG};
            border-radius: 9999px;
            box-shadow: none !important;
        }

        .ProseMirror [data-finch-stack-item="true"][data-checked="true"] {
            color: color-mix(in srgb, currentColor ${mixPct}%, transparent) !important;
        }
    `;

    if (existing) {
        existing.textContent = cssText;
        return;
    }

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = cssText;
    document.head.appendChild(style);
}

function hasOpenOverlayOrModal(target?: EventTarget | null): boolean {
    if (typeof document === "undefined") return false;

    if (target instanceof HTMLElement) {
        if (
            target.closest(
                '[role="dialog"], [aria-modal="true"], .modal, .dialog, .context-menu, .dropdown-menu, .popover',
            )
        ) {
            return true;
        }
    }

    const openDialog = document.querySelector(
        '[role="dialog"][aria-modal="true"], dialog[open], .modal.is-open, .modal.show',
    );
    return Boolean(openDialog);
}

// 判断文本块是否处于受保护结构内（H1~H6、代码块、公式块、引用/Alert、表格等），
// 命中时不识别为 Stack 项，避免误伤教程/代码示例里的 `(stack) `
function isProtectedBlock(
    state: EditorState,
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

// 判断 marks 集合里是否包含 inline code 的 mark（兼容多种 schema 命名）
function hasInlineCodeMark(marks: readonly Mark[]): boolean {
    return marks.some((m) => {
        const name = m.type.name;
        return (
            name === "code" ||
            name === "code_inline" ||
            name === "inlineCode" ||
            name === "inline_code"
        );
    });
}

// 判断 [textStart, textStart + prefixLen) 这段文本是否全部被 inline code mark 包裹。
// 用户用反引号把 `(stack) ` 整段包起来时视为字面文本，不识别为 Stack 项。
function isPrefixEntirelyInCodeMark(
    state: EditorState,
    textStart: number,
    prefixLen: number,
): boolean {
    if (prefixLen <= 0) return false;

    let hasText = false;
    let allCode = true;

    state.doc.nodesBetween(textStart, textStart + prefixLen, (node) => {
        if (node.isText) {
            hasText = true;
            if (!hasInlineCodeMark(node.marks)) {
                allCode = false;
            }
        }
        return undefined;
    });

    return hasText && allCode;
}

interface StackItemContext {
    itemStart: number;
    itemEnd: number;
    textStart: number;
    textEnd: number;
    fullText: string;
    bodyText: string;
    isChecked: boolean;
    listBlockEnd: number;
}

function parseStackLine(text: string): {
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

// 综合判断：受保护块跳过 + 行首严格匹配 + 前缀非 code mark 包裹
function parseStackLineAt(
    state: EditorState,
    textStart: number,
    textEnd: number,
): {
    matched: boolean;
    isChecked: boolean;
    bodyText: string;
    prefixLen: number;
    hasTrailingSpace: boolean;
} {
    const lineText = state.doc.textBetween(textStart, textEnd, "\n", "\n");
    const parsed = parseStackLine(lineText);
    if (!parsed.matched) {
        return {
            matched: false,
            isChecked: false,
            bodyText: lineText,
            prefixLen: 0,
            hasTrailingSpace: false,
        };
    }

    const prefixLen = lineText.length - parsed.bodyText.length;
    if (prefixLen > 0 && isPrefixEntirelyInCodeMark(state, textStart, prefixLen)) {
        return {
            matched: false,
            isChecked: false,
            bodyText: lineText,
            prefixLen: 0,
            hasTrailingSpace: false,
        };
    }

    // prefix 末尾是否真有空格：Milkdown / CommonMark 可能已 trim 掉空 stack 项的尾空格
    const hasTrailingSpace = /[ \t]$/.test(lineText.slice(0, prefixLen));

    return {
        matched: true,
        isChecked: parsed.isChecked,
        bodyText: parsed.bodyText,
        prefixLen,
        hasTrailingSpace,
    };
}

function resolveStackItemContext(state: EditorState): StackItemContext | null {
    const { $from } = state.selection;
    if (!$from.parent.isTextblock) return null;

    const blockStart = $from.before($from.depth);
    const $inside = state.doc.resolve(blockStart + 1);
    if (isProtectedBlock(state, $inside, $from.parent)) {
        return null;
    }

    const textStart = $from.start();
    const textEnd = $from.end();
    const fullText = state.doc.textBetween(textStart, textEnd, "\n", "\n");
    const parsed = parseStackLineAt(state, textStart, textEnd);

    if (!parsed.matched) {
        return null;
    }

    const depth = $from.depth;
    const itemStart = $from.before(depth);
    const itemEnd = $from.after(depth);

    // 扫描同级兄弟节点，找到连续 Stack 清单块的末尾
    let listBlockEnd = itemEnd;
    const parentNode = itemStart > 0 ? state.doc.resolve(itemStart).parent : state.doc;
    const baseOffset = itemStart > 0 ? state.doc.resolve(itemStart).start() : 0;

    let passedCurrent = false;
    let cursorPos = baseOffset;
    parentNode.forEach((sibling) => {
        const sibStart = cursorPos;
        const sibEnd = sibStart + sibling.nodeSize;
        cursorPos = sibEnd;

        if (sibStart === itemStart) {
            passedCurrent = true;
            listBlockEnd = sibEnd;
            return;
        }

        if (!passedCurrent) return;

        const sibTextStart = Math.min(sibStart + 1, state.doc.content.size);
        const sibTextEnd = Math.min(sibEnd - 1, state.doc.content.size);
        const siblingMatches = parseStackLineAt(state, sibTextStart, sibTextEnd).matched;

        if (siblingMatches) {
            listBlockEnd = sibEnd;
        }
    });

    return {
        itemStart,
        itemEnd,
        textStart,
        textEnd,
        fullText,
        bodyText: parsed.bodyText,
        isChecked: parsed.isChecked,
        listBlockEnd,
    };
}

/**
 * 切换指定文本块开头 `(stack) ` 与 `(stack:x) ` 的完成状态
 */
function toggleStackItemCheckedAtBlock(
    view: EditorView,
    blockStart: number,
    blockEnd: number,
): boolean {
    const { state } = view;
    const lineText = state.doc.textBetween(blockStart, blockEnd, "\n", "\n");
    const parsed = parseStackLine(lineText);
    if (!parsed.matched) return false;

    const nextChecked = !parsed.isChecked;
    const nextPrefix = nextChecked ? "(stack:x) " : "(stack) ";
    const nextText = `${nextPrefix}${parsed.bodyText}`;

    const tr = state.tr.replaceWith(
        blockStart,
        blockEnd,
        nextText ? state.schema.text(nextText) : [],
    );

    const safeCaret = Math.min(
        blockStart + nextPrefix.length + parsed.bodyText.length,
        tr.doc.content.size,
    );
    tr.setSelection(TextSelection.near(tr.doc.resolve(safeCaret)));
    view.dispatch(tr);
    view.focus();
    return true;
}

function insertPlainParagraphAfter(
    state: EditorState,
    dispatch: (tr: Transaction) => void,
    afterPos: number,
): boolean {
    const paragraphType = state.schema.nodes.paragraph;
    if (!paragraphType) return false;

    const safePos = Math.max(0, Math.min(afterPos, state.doc.content.size));
    const newParagraph = paragraphType.createAndFill();
    if (!newParagraph) return false;

    const tr = state.tr.insert(safePos, newParagraph);
    const targetPos = Math.min(safePos + 1, tr.doc.content.size);
    tr.setSelection(TextSelection.near(tr.doc.resolve(targetPos)));
    dispatch(tr.scrollIntoView());
    return true;
}

function insertStackItemAbove(
    state: EditorState,
    dispatch: (tr: Transaction) => void,
    ctx: StackItemContext,
): boolean {
    const textblockType = state.schema.nodes.paragraph;
    if (!textblockType) return false;

    const { from, to } = state.selection;
    const clampedFrom = Math.max(ctx.textStart, Math.min(from, ctx.textEnd));
    const clampedTo = Math.max(ctx.textStart, Math.min(to, ctx.textEnd));

    const tailRaw = state.doc.textBetween(clampedTo, ctx.textEnd, "\n", "\n");
    const tailClean = tailRaw.replace(STACK_ANY_PREFIX_RE, "").trimStart();

    const headRaw = state.doc.textBetween(ctx.textStart, clampedFrom, "\n", "\n");
    const hasMarkerInHead = STACK_ANY_PREFIX_RE.test(headRaw);
    const headClean = headRaw.replace(STACK_ANY_PREFIX_RE, "");

    const aboveText = `(stack) ${tailClean}`;
    const currentText = hasMarkerInHead
        ? `(stack${ctx.isChecked ? ":x" : ""}) ${headClean}`
        : headClean;

    const aboveNode = textblockType.create(
        null,
        aboveText ? state.schema.text(aboveText) : undefined,
    );

    let tr = state.tr;
    tr = tr.insert(ctx.itemStart, aboveNode);

    const shiftedTextStart = ctx.textStart + aboveNode.nodeSize;
    const shiftedTextEnd = ctx.textEnd + aboveNode.nodeSize;

    if (shiftedTextEnd >= shiftedTextStart) {
        if (currentText) {
            tr = tr.replaceWith(
                shiftedTextStart,
                shiftedTextEnd,
                state.schema.text(currentText),
            );
        } else {
            tr = tr.delete(shiftedTextStart, shiftedTextEnd);
        }
    }

    const caretPos = Math.min(
        ctx.itemStart + 1 + aboveText.length,
        tr.doc.content.size,
    );
    tr = tr.setSelection(TextSelection.near(tr.doc.resolve(caretPos)));
    dispatch(tr.scrollIntoView());
    return true;
}

export function createStackListPlugin(options: StackListPluginOptions = {}) {
    const enableStackList = options.enableStackList ?? true;
    const checkedTextMixPercent = options.checkedTextMixPercent ?? 70;

    if (enableStackList) {
        ensureStackListStyles(checkedTextMixPercent);
    }

    return $prose(() => {
        let currentView: EditorView | null = null;

        return new Plugin({
            key: stackListPluginKey,

            view(view) {
                currentView = view;
                return {
                    update(updatedView) {
                        currentView = updatedView;
                    },
                    destroy() {
                        if (currentView === view) {
                            currentView = null;
                        }
                    },
                };
            },

            // 事务层规范化：若 textblock（paragraph）开头是 `(stack)` 或 `(stack:x)` 但缺少尾空格
            // （常见于 Milkdown / CommonMark 打开文件时 trim 段落尾空白），自动补回一个半角空格。
            // - 覆盖"打开文件（replaceAll 是 transaction）"与"用户输入"两个场景
            // - IME 组字期间跳过，避免打断组字
            // - 不进 undo 栈（setMeta addToHistory false）
            // - 受保护块（代码块/引用/表格/标题等）跳过
            // - 只处理 paragraph（stack 项永远是独立 paragraph）
            appendTransaction(transactions, _oldState, newState) {
                if (currentView?.composing) return null;
                if (transactions.some((tr) => tr.getMeta("composition"))) return null;
                if (!transactions.some((tr) => tr.docChanged)) return null;

                const fixPositions: number[] = [];
                newState.doc.descendants((node, pos) => {
                    if (!node.isTextblock) return;
                    if (node.type.name !== "paragraph") return;

                    const $inside = newState.doc.resolve(pos + 1);
                    if (isProtectedBlock(newState, $inside, node)) return;

                    const text = node.textContent;
                    // 匹配 "(stack)" 或 "(stack:x)" 后紧跟非空格（含行尾），但不匹配 "(stack) "（已标准）
                    const m = text.match(/^\(stack(?::x)?\)(?! )/);
                    if (!m) return;

                    // 在 `)` 之后插入空格
                    fixPositions.push(pos + 1 + m[0].length);
                });

                if (fixPositions.length === 0) return null;

                // 从后往前插入，避免前面的插入影响后面坐标
                let tr = newState.tr;
                for (let i = fixPositions.length - 1; i >= 0; i--) {
                    tr = tr.insertText(" ", fixPositions[i]);
                }
                return tr.setMeta("addToHistory", false);
            },

            props: {
                decorations(state) {
                    if (!enableStackList) return DecorationSet.empty;

                    const decos: Decoration[] = [];

                    state.doc.descendants((node, pos) => {
                        if (!node.isTextblock) return;

                        // 受保护块内的 `(stack) ` 不识别，避免误伤教程/代码/引用/表格内容
                        const $inside = state.doc.resolve(pos + 1);
                        if (isProtectedBlock(state, $inside, node)) return;

                        const textStart = pos + 1;
                        const textEnd = pos + node.nodeSize - 1;
                        const parsed = parseStackLineAt(state, textStart, textEnd);
                        if (!parsed.matched) return;

                        // 1. 标记当前块节点属性，控制已完成文本弱化
                        decos.push(
                            Decoration.node(pos, pos + node.nodeSize, {
                                "data-finch-stack-item": "true",
                                "data-checked": String(parsed.isChecked),
                            }),
                        );

                        // 2. 隐藏原始 `(stack)` / `(stack:x)` 文本区间（不含尾部空格，若有）：
                        //    - `(stack) `（8 字符，带尾空格）：隐藏前 7 字符 `(stack)`，保留尾空格（font-size 16px，IME caret rect 高度有效）
                        //    - `(stack)`（7 字符，被 Milkdown trim 后）：隐藏全部 7 字符，caret 落 `)` 之后
                        if (parsed.prefixLen > 0) {
                            const hideFrom = textStart;
                            const hideTo = Math.min(
                                textStart + parsed.prefixLen - (parsed.hasTrailingSpace ? 1 : 0),
                                textEnd,
                            );
                            if (hideTo > hideFrom) {
                                decos.push(
                                    Decoration.inline(hideFrom, hideTo, {
                                        class: "finch-stack-marker-raw",
                                    }),
                                );
                                if (typeof document !== "undefined") {
                                    const caretAnchor = document.createElement("span");
                                    caretAnchor.className = "finch-stack-caret-anchor";
                                    caretAnchor.setAttribute("aria-hidden", "true");
                                    caretAnchor.textContent = "\u200b";
                                    decos.push(
                                        Decoration.widget(hideTo, caretAnchor, {
                                            side: -1,
                                            key: `finch-stack-caret-${pos}-${hideTo}`,
                                        }),
                                    );
                                }
                            }
                        }

                        // 3. 在行首插入可点击切换圆圈/绿勾的徽章 Widget
                        if (typeof document !== "undefined") {
                            const badge = document.createElement("span");
                            badge.className = "finch-stack-badge";
                            badge.contentEditable = "false";
                            badge.dataset.checked = String(parsed.isChecked);
                            badge.addEventListener("mousedown", (ev) => {
                                ev.preventDefault();
                                ev.stopPropagation();
                                if (!currentView) return;
                                const latestStart = textStart;
                                const latestEnd =
                                    latestStart +
                                    (currentView.state.doc.nodeAt(pos)?.nodeSize ??
                                        node.nodeSize) -
                                    2;
                                toggleStackItemCheckedAtBlock(
                                    currentView,
                                    latestStart,
                                    latestEnd,
                                );
                            });

                            decos.push(
                                Decoration.widget(textStart, badge, {
                                    side: -1,
                                    key: `finch-stack-badge-${pos}-${parsed.isChecked ? "x" : "o"}`,
                                }),
                            );
                        }
                    });

                    return DecorationSet.create(state.doc, decos);
                },

                handleClick(view, _pos, event) {
                    if (!enableStackList) return false;

                    const target = event.target as HTMLElement | null;
                    if (target?.closest(".finch-stack-badge")) {
                        return false;
                    }

                    const { state } = view;
                    const { $from } = state.selection;
                    if (!$from.parent.isTextblock) return false;

                    const blockStart = $from.before($from.depth);
                    const $inside = state.doc.resolve(blockStart + 1);
                    if (isProtectedBlock(state, $inside, $from.parent)) {
                        return false;
                    }

                    const textStart = $from.start();
                    const textEnd = $from.end();
                    const parsed = parseStackLineAt(state, textStart, textEnd);
                    if (!parsed.matched) return false;

                    if (parsed.bodyText.trim().length === 0) {
                        const targetPos = Math.max(textStart, Math.min(textEnd, state.doc.content.size));
                        const nextSel = TextSelection.near(state.doc.resolve(targetPos));
                        const tr = state.tr
                            .setSelection(nextSel)
                            .setMeta("addToHistory", false);
                        view.dispatch(tr);
                        view.focus();

                        requestAnimationFrame(() => {
                            if (view.isDestroyed) return;
                            if (!view.hasFocus()) {
                                view.focus();
                            }
                            view.dispatch(
                                view.state.tr
                                    .setSelection(view.state.selection)
                                    .setMeta("addToHistory", false),
                            );
                        });
                    }

                    return false;
                },

                handleDOMEvents: {
                    compositionstart(view) {
                        if (!enableStackList) return false;
                        const { state } = view;
                        const { $from } = state.selection;
                        if (!$from.parent.isTextblock) return false;

                        const blockStart = $from.before($from.depth);
                        const $inside = state.doc.resolve(blockStart + 1);
                        if (isProtectedBlock(state, $inside, $from.parent)) {
                            return false;
                        }

                        const textStart = $from.start();
                        const textEnd = $from.end();
                        const parsed = parseStackLineAt(state, textStart, textEnd);
                        if (!parsed.matched || parsed.bodyText.trim().length > 0) {
                            return false;
                        }

                        if (!view.hasFocus()) {
                            view.focus();
                        }

                        const endPos = Math.max(textStart, Math.min(textEnd, state.doc.content.size));
                        const nextSel = TextSelection.near(state.doc.resolve(endPos));
                        if (!state.selection.eq(nextSel)) {
                            view.dispatch(
                                state.tr
                                    .setSelection(nextSel)
                                    .setMeta("addToHistory", false),
                            );
                        }
                        return false;
                    },
                },

                handleKeyDown(view, event) {
                    if (!enableStackList) return false;

                    if (event.key === "Escape" && hasOpenOverlayOrModal(event.target)) {
                        return false;
                    }

                    const ctx = resolveStackItemContext(view.state);
                    if (!ctx) {
                        return false;
                    }

                    if (
                        event.key === "Enter" &&
                        (event.metaKey || event.ctrlKey) &&
                        !event.altKey &&
                        !event.shiftKey
                    ) {
                        event.preventDefault();
                        return insertPlainParagraphAfter(
                            view.state,
                            view.dispatch,
                            ctx.listBlockEnd,
                        );
                    }

                    // 行尾按 Delete：若下一段也是 Stack 项，整段剥离下一项的 `(stack) ` / `(stack:x) ` 标记并合并正文
                    if (
                        event.key === "Delete" &&
                        !event.isComposing &&
                        !event.metaKey &&
                        !event.ctrlKey &&
                        !event.altKey &&
                        !event.shiftKey
                    ) {
                        const { from, to } = view.state.selection;
                        if (from === to && to === ctx.textEnd) {
                            const nextNodePos = ctx.itemEnd;
                            if (nextNodePos < view.state.doc.content.size) {
                                const nextNode = view.state.doc.nodeAt(nextNodePos);
                                if (nextNode && nextNode.isTextblock) {
                                    const nextTextStart = nextNodePos + 1;
                                    const nextTextEnd = nextNodePos + nextNode.nodeSize - 1;
                                    const nextParsed = parseStackLineAt(
                                        view.state,
                                        nextTextStart,
                                        nextTextEnd,
                                    );
                                    if (nextParsed.matched) {
                                        event.preventDefault();
                                        let tr = view.state.tr;
                                        tr = tr.delete(
                                            nextNodePos,
                                            nextNodePos + nextNode.nodeSize,
                                        );
                                        if (nextParsed.bodyText.length > 0) {
                                            tr = tr.insertText(
                                                nextParsed.bodyText,
                                                ctx.textEnd,
                                            );
                                        }
                                        tr = tr.setSelection(
                                            TextSelection.near(
                                                tr.doc.resolve(ctx.textEnd),
                                            ),
                                        );
                                        view.dispatch(tr.scrollIntoView());
                                        return true;
                                    }
                                }
                            }
                        }
                    }

                    // 在标记末尾（正文起点）或标记内部按 Backspace：一次性整段剥离 `(stack) ` / `(stack:x) ` 标记，避免逐字删出标记
                    if (
                        event.key === "Backspace" &&
                        !event.isComposing &&
                        !event.metaKey &&
                        !event.ctrlKey &&
                        !event.altKey &&
                        !event.shiftKey
                    ) {
                        const rawMatch = ctx.fullText.match(STACK_ANY_PREFIX_RE);
                        const prefixLen = rawMatch ? rawMatch[0].length : 0;
                        const prefixEndPos = ctx.textStart + prefixLen;
                        const { from, to } = view.state.selection;

                        if (
                            prefixLen > 0 &&
                            from === to &&
                            from > ctx.textStart &&
                            from <= prefixEndPos
                        ) {
                            event.preventDefault();
                            let tr = view.state.tr.delete(ctx.textStart, prefixEndPos);
                            const nextCaret = Math.max(
                                1,
                                Math.min(ctx.textStart, tr.doc.content.size),
                            );
                            tr = tr.setSelection(
                                TextSelection.near(tr.doc.resolve(nextCaret)),
                            );
                            view.dispatch(tr.scrollIntoView());
                            return true;
                        }
                    }

                    if (
                        event.key !== "Enter" ||
                        event.isComposing ||
                        event.metaKey ||
                        event.ctrlKey ||
                        event.altKey ||
                        event.shiftKey
                    ) {
                        return false;
                    }

                    if (ctx.bodyText.trim().length === 0) {
                        event.preventDefault();
                        const paragraphType = view.state.schema.nodes.paragraph;
                        if (!paragraphType) return false;

                        let tr = view.state.tr;
                        const insertPos = Math.min(
                            ctx.listBlockEnd,
                            tr.doc.content.size,
                        );
                        const nextNode =
                            insertPos < tr.doc.content.size
                                ? tr.doc.nodeAt(insertPos)
                                : null;

                        // 如果清单块紧跟的就是一个空普通段落，直接把光标放进去；否则在 listBlockEnd 处插入一个新的普通段落
                        if (
                            nextNode &&
                            nextNode.type === paragraphType &&
                            nextNode.content.size === 0
                        ) {
                            const caretPos = Math.min(
                                insertPos + 1,
                                tr.doc.content.size,
                            );
                            tr = tr.setSelection(
                                TextSelection.near(tr.doc.resolve(caretPos)),
                            );
                        } else {
                            const plainNode = paragraphType.createAndFill();
                            if (!plainNode) return false;
                            tr = tr.insert(insertPos, plainNode);
                            const caretPos = Math.min(
                                insertPos + 1,
                                tr.doc.content.size,
                            );
                            tr = tr.setSelection(
                                TextSelection.near(tr.doc.resolve(caretPos)),
                            );
                        }

                        view.dispatch(tr.scrollIntoView());
                        return true;
                    }

                    event.preventDefault();
                    return insertStackItemAbove(view.state, view.dispatch, ctx);
                },
            },
        });
    });
}
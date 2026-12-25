// src/composables/findReplace.ts — 主要实现可视化视图查找替换功能（源代码视图直接使用Codemirror6自带的），并且无缝衔接视图切换。


import { Plugin, PluginKey, TextSelection } from "@milkdown/kit/prose/state";
import { Decoration, DecorationSet, type EditorView } from "@milkdown/kit/prose/view";
import type { Node as ProseMirrorNode } from "@milkdown/kit/prose/model";
import type { FindReplaceQuery } from "../components/widgets/FindReplace.vue";

export interface MatchRange {
    from: number;
    to: number;
    text: string;
}

export interface SearchMatchStats {
    currentIndex: number;
    total: number;
}

interface TextSegment {
    text: string;
    /** 每个字符对应的 ProseMirror 文档位置（字符 i 覆盖 [posMap[i], posMap[i] + 1)） */
    posMap: number[];
}

interface SearchPluginState {
    query: FindReplaceQuery;
    matches: MatchRange[];
    currentIndex: number;
}

const searchPluginKey = new PluginKey<SearchPluginState>("finch-md-find-replace");

const META_SET_QUERY = "finch-md-search-set-query";
const META_SET_INDEX = "finch-md-search-set-index";
const META_CLEAR = "finch-md-search-clear";

function escapeRegExp(input: string): string {
    return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSearchRegExp(query: FindReplaceQuery): RegExp | null {
    const raw = query.query;
    if (!raw) return null;

    let pattern = raw;
    if (!query.useRegex) {
        pattern = escapeRegExp(raw);
    }

    if (query.wholeWord) {
        // 兼顾 ASCII 词边界与中文/CJK 边界，避免把中文词组截断
        const isAsciiWord = /^[A-Za-z0-9_]+$/.test(raw);
        if (isAsciiWord) {
            pattern = `\\b${pattern}\\b`;
        } else {
            pattern = `(?:^|(?<![\\p{L}\\p{N}_]))(?:${pattern})(?=$|(?![\\p{L}\\p{N}_]))`;
        }
    }

    const flags = query.caseSensitive ? "gu" : "giu";
    try {
        return new RegExp(pattern, flags);
    } catch {
        return null;
    }
}

/**
 * 收集块级节点内的可视化文本与位置映射。
 * 跳过 code_block / math_block 等非普通排版文本块，避免误搜内部语法块。
 */
function collectBlockTextSegments(doc: ProseMirrorNode): TextSegment[] {
    const segments: TextSegment[] = [];
    const skipBlockTypes = new Set(["code_block", "fence", "math_block"]);

    doc.descendants((node, pos) => {
        if (skipBlockTypes.has(node.type.name)) {
            return false;
        }

        if (node.isTextblock) {
            let text = "";
            const posMap: number[] = [];

            node.descendants((child, childOffset) => {
                if (child.isText && child.text) {
                    const basePos = pos + 1 + childOffset;
                    for (let i = 0; i < child.text.length; i++) {
                        text += child.text[i];
                        posMap.push(basePos + i);
                    }
                }
                return true;
            });

            if (text.length > 0) {
                segments.push({ text, posMap });
            }
            return false;
        }

        return true;
    });

    return segments;
}

export function findMatchesInDoc(
    doc: ProseMirrorNode,
    query: FindReplaceQuery,
): MatchRange[] {
    const regex = buildSearchRegExp(query);
    if (!regex) return [];

    const matches: MatchRange[] = [];
    const segments = collectBlockTextSegments(doc);

    for (const seg of segments) {
        regex.lastIndex = 0;
        let match: RegExpExecArray | null;
        while ((match = regex.exec(seg.text)) !== null) {
            const matchedStr = match[0];
            if (!matchedStr || matchedStr.length === 0) {
                regex.lastIndex += 1;
                continue;
            }

            const startIdx = match.index;
            const endIdx = startIdx + matchedStr.length - 1;
            const from = seg.posMap[startIdx];
            const to = seg.posMap[endIdx] + 1;

            if (typeof from === "number" && typeof to === "number" && from < to) {
                matches.push({ from, to, text: matchedStr });
            }
        }
    }

    return matches;
}

function findTopLevelBlockRange(
    doc: ProseMirrorNode,
    pos: number,
): { from: number; to: number } | null {
    if (doc.childCount <= 0) return null;
    const clampedPos = Math.max(0, Math.min(pos, doc.content.size));
    const resolved = doc.resolve(clampedPos);
    if (resolved.depth < 1) return null;

    const blockIndex = Math.max(
        0,
        Math.min(resolved.index(0), doc.childCount - 1),
    );

    let from = 0;
    for (let i = 0; i < blockIndex; i++) {
        from += doc.child(i).nodeSize;
    }
    const blockNode = doc.child(blockIndex);
    if (!blockNode) return null;

    return { from, to: from + blockNode.nodeSize };
}

function buildSearchDecorations(
    doc: ProseMirrorNode,
    state: SearchPluginState,
): DecorationSet {
    if (!state.query.query || state.matches.length === 0) {
        return DecorationSet.empty;
    }

    const activeIdx =
        state.currentIndex >= 0 && state.currentIndex < state.matches.length
            ? state.currentIndex
            : 0;

    const decos: Decoration[] = [];
    const activeMatch = state.matches[activeIdx];

    const activeBlock = findTopLevelBlockRange(doc, activeMatch.from);
    if (activeBlock) {
        decos.push(
            Decoration.node(activeBlock.from, activeBlock.to, {
                class: "finch-search-match-line",
            }),
        );
    }

    state.matches.forEach((m, idx) => {
        if (m.from < m.to) {
            decos.push(
                Decoration.inline(m.from, m.to, {
                    class:
                        idx === activeIdx
                            ? "finch-search-match-current"
                            : "finch-search-match-other",
                }),
            );
        }
    });

    return DecorationSet.create(doc, decos);
}

export function createMarkdownSearchPlugin() {
    return new Plugin<SearchPluginState>({
        key: searchPluginKey,
        state: {
            init(): SearchPluginState {
                return {
                    query: {
                        query: "",
                        replace: "",
                        caseSensitive: false,
                        wholeWord: false,
                        useRegex: false,
                    },
                    matches: [],
                    currentIndex: -1,
                };
            },
            apply(tr, prev, _oldState, newState): SearchPluginState {
                if (tr.getMeta(META_CLEAR)) {
                    // 连 query 一起清空：否则后续 docChanged（切标签 / 输入 / replaceAll）会用
                    // 残留 query 重算 matches，导致高亮复活
                    return {
                        query: {
                            ...prev.query,
                            query: "",
                        },
                        matches: [],
                        currentIndex: -1,
                    };
                }

                const nextQuery = tr.getMeta(META_SET_QUERY) as
                    | FindReplaceQuery
                    | undefined;
                const nextIndex = tr.getMeta(META_SET_INDEX) as number | undefined;

                if (nextQuery !== undefined) {
                    const matches = findMatchesInDoc(newState.doc, nextQuery);
                    if (matches.length === 0) {
                        return {
                            query: nextQuery,
                            matches: [],
                            currentIndex: -1,
                        };
                    }
                    const idx =
                        typeof nextIndex === "number" &&
                            nextIndex >= 0 &&
                            nextIndex < matches.length
                            ? nextIndex
                            : 0;
                    return {
                        query: nextQuery,
                        matches,
                        currentIndex: idx,
                    };
                }

                if (tr.docChanged) {
                    const matches = findMatchesInDoc(newState.doc, prev.query);
                    if (matches.length === 0) {
                        return {
                            ...prev,
                            matches: [],
                            currentIndex: -1,
                        };
                    }
                    const clampedIdx =
                        prev.currentIndex >= 0
                            ? Math.min(prev.currentIndex, matches.length - 1)
                            : 0;
                    return {
                        ...prev,
                        matches,
                        currentIndex: clampedIdx,
                    };
                }

                if (typeof nextIndex === "number") {
                    if (prev.matches.length === 0) {
                        return { ...prev, currentIndex: -1 };
                    }
                    const wrapped =
                        ((nextIndex % prev.matches.length) + prev.matches.length) %
                        prev.matches.length;
                    return {
                        ...prev,
                        currentIndex: wrapped,
                    };
                }

                return prev;
            },
        },
        props: {
            decorations(state) {
                const pluginState = searchPluginKey.getState(state);
                if (!pluginState) return DecorationSet.empty;
                return buildSearchDecorations(state.doc, pluginState);
            },
        },
    });
}

function scrollMatchIntoView(
    view: EditorView,
    match: MatchRange,
    scrollContainer?: HTMLElement | null,
) {
    const safeFrom = Math.max(0, Math.min(match.from, view.state.doc.content.size));
    const safeTo = Math.max(safeFrom, Math.min(match.to, view.state.doc.content.size));

    try {
        const sel = TextSelection.create(view.state.doc, safeFrom, safeTo);
        view.dispatch(view.state.tr.setSelection(sel).setMeta("addToHistory", false));
    } catch {
        // 非内联节点安全兜底
    }

    const scroller =
        scrollContainer ??
        (view.dom.closest(".overflow-y-auto, .overflow-auto") as HTMLElement | null);
    const coords = view.coordsAtPos(safeFrom);
    if (coords && scroller) {
        const rect = scroller.getBoundingClientRect();
        const topInContent = coords.top - rect.top + scroller.scrollTop;
        const maxTop = Math.max(0, scroller.scrollHeight - rect.height);
        const desiredTop = topInContent - rect.height * 0.35;
        scroller.scrollTop = Math.max(0, Math.min(maxTop, desiredTop));
    }
}

export interface MarkdownSearchController {
    setSearch: (
        query: FindReplaceQuery,
        onStats?: (stats: SearchMatchStats) => void,
        options?: { jumpToFirst?: boolean; scrollContainer?: HTMLElement | null },
    ) => void;
    findNext: (
        onStats?: (stats: SearchMatchStats) => void,
        scrollContainer?: HTMLElement | null,
    ) => void;
    findPrevious: (
        onStats?: (stats: SearchMatchStats) => void,
        scrollContainer?: HTMLElement | null,
    ) => void;
    replaceCurrent: (
        replaceText: string,
        query: FindReplaceQuery,
        onStats?: (stats: SearchMatchStats) => void,
        scrollContainer?: HTMLElement | null,
    ) => void;
    replaceAll: (
        replaceText: string,
        query: FindReplaceQuery,
        onStats?: (stats: SearchMatchStats) => void,
    ) => void;
    clearSearch: (onStats?: (stats: SearchMatchStats) => void) => void;
    /** 用当前 view state 重新统计并触发最近一次 onStats 回调（供切 tab 等外部 doc 变化场景使用） */
    refreshStats: () => void;
    /** 读取当前 search plugin state 的 currentIndex（无匹配返回 -1），供切 tab 时保存定位 */
    getCurrentIndex: () => number;
    /** 设置 currentIndex（会 clamp 处理越界），供切 tab 时恢复定位 */
    setIndex: (index: number) => void;
}

export function createMarkdownSearchController(
    getView: () => EditorView | null,
): MarkdownSearchController {
    // 最近一次 setSearch 传入的 onStats 回调：供 refreshStats 在切 tab 等
    // 外部 doc 变化后主动触发，让计数 / 箭头 disabled 状态跟随新 tab 更新
    let lastOnStats: ((stats: SearchMatchStats) => void) | null = null;

    const readStats = (view: EditorView): SearchMatchStats => {
        const st = searchPluginKey.getState(view.state);
        if (!st || st.matches.length === 0) {
            return { currentIndex: -1, total: 0 };
        }
        return {
            currentIndex: st.currentIndex >= 0 ? st.currentIndex : 0,
            total: st.matches.length,
        };
    };

    return {
        setSearch(query, onStats, options) {
            if (onStats) lastOnStats = onStats;

            const view = getView();
            if (!view || view.isDestroyed) {
                onStats?.({ currentIndex: -1, total: 0 });
                return;
            }

            const tr = view.state.tr.setMeta(META_SET_QUERY, query);
            view.dispatch(tr);

            const st = searchPluginKey.getState(view.state);
            if (st && st.matches.length > 0 && options?.jumpToFirst) {
                scrollMatchIntoView(view, st.matches[0], options.scrollContainer);
            }

            onStats?.(readStats(view));
        },

        findNext(onStats, scrollContainer) {
            if (onStats) lastOnStats = onStats;

            const view = getView();
            if (!view || view.isDestroyed) {
                onStats?.({ currentIndex: -1, total: 0 });
                return;
            }

            const st = searchPluginKey.getState(view.state);
            if (!st || st.matches.length === 0) {
                onStats?.({ currentIndex: -1, total: 0 });
                return;
            }

            const nextIdx = (st.currentIndex + 1) % st.matches.length;
            view.dispatch(view.state.tr.setMeta(META_SET_INDEX, nextIdx));

            const updated = searchPluginKey.getState(view.state);
            if (updated && updated.matches[updated.currentIndex]) {
                scrollMatchIntoView(
                    view,
                    updated.matches[updated.currentIndex],
                    scrollContainer,
                );
            }

            onStats?.(readStats(view));
        },

        findPrevious(onStats, scrollContainer) {
            if (onStats) lastOnStats = onStats;

            const view = getView();
            if (!view || view.isDestroyed) {
                onStats?.({ currentIndex: -1, total: 0 });
                return;
            }

            const st = searchPluginKey.getState(view.state);
            if (!st || st.matches.length === 0) {
                onStats?.({ currentIndex: -1, total: 0 });
                return;
            }

            const prevIdx =
                (st.currentIndex - 1 + st.matches.length) % st.matches.length;
            view.dispatch(view.state.tr.setMeta(META_SET_INDEX, prevIdx));

            const updated = searchPluginKey.getState(view.state);
            if (updated && updated.matches[updated.currentIndex]) {
                scrollMatchIntoView(
                    view,
                    updated.matches[updated.currentIndex],
                    scrollContainer,
                );
            }

            onStats?.(readStats(view));
        },

        replaceCurrent(replaceText, query, onStats, scrollContainer) {
            if (onStats) lastOnStats = onStats;

            const view = getView();
            if (!view || view.isDestroyed) {
                onStats?.({ currentIndex: -1, total: 0 });
                return;
            }

            let st = searchPluginKey.getState(view.state);
            if (!st || st.matches.length === 0) {
                view.dispatch(view.state.tr.setMeta(META_SET_QUERY, query));
                st = searchPluginKey.getState(view.state);
            }

            if (!st || st.matches.length === 0) {
                onStats?.({ currentIndex: -1, total: 0 });
                return;
            }

            const idx =
                st.currentIndex >= 0 && st.currentIndex < st.matches.length
                    ? st.currentIndex
                    : 0;
            const target = st.matches[idx];

            let tr = view.state.tr;
            if (replaceText.length > 0) {
                tr = tr.insertText(replaceText, target.from, target.to);
            } else {
                tr = tr.delete(target.from, target.to);
            }

            view.dispatch(tr);

            const after = searchPluginKey.getState(view.state);
            if (after && after.matches.length > 0) {
                const nextIdx = Math.min(idx, after.matches.length - 1);
                view.dispatch(view.state.tr.setMeta(META_SET_INDEX, nextIdx));
                const finalState = searchPluginKey.getState(view.state);
                if (finalState && finalState.matches[finalState.currentIndex]) {
                    scrollMatchIntoView(
                        view,
                        finalState.matches[finalState.currentIndex],
                        scrollContainer,
                    );
                }
            }

            onStats?.(readStats(view));
        },

        replaceAll(replaceText, query, onStats) {
            if (onStats) lastOnStats = onStats;

            const view = getView();
            if (!view || view.isDestroyed) {
                onStats?.({ currentIndex: -1, total: 0 });
                return;
            }

            const matches = findMatchesInDoc(view.state.doc, query);
            if (matches.length === 0) {
                onStats?.({ currentIndex: -1, total: 0 });
                return;
            }

            // 从后往前替换，避免前面的文本长度变化影响后面区间的 pos
            let tr = view.state.tr;
            for (let i = matches.length - 1; i >= 0; i--) {
                const m = matches[i];
                if (replaceText.length > 0) {
                    tr = tr.insertText(replaceText, m.from, m.to);
                } else {
                    tr = tr.delete(m.from, m.to);
                }
            }

            view.dispatch(tr);
            onStats?.(readStats(view));
        },

        clearSearch(onStats) {
            if (onStats) lastOnStats = onStats;

            const view = getView();
            if (!view || view.isDestroyed) {
                onStats?.({ currentIndex: -1, total: 0 });
                return;
            }

            view.dispatch(view.state.tr.setMeta(META_CLEAR, true));
            onStats?.(readStats(view));
        },

        refreshStats() {
            if (!lastOnStats) return;
            const view = getView();
            if (!view || view.isDestroyed) {
                lastOnStats({ currentIndex: -1, total: 0 });
                return;
            }
            lastOnStats(readStats(view));
        },

        getCurrentIndex() {
            const view = getView();
            if (!view || view.isDestroyed) return -1;
            const st = searchPluginKey.getState(view.state);
            if (!st || st.matches.length === 0) return -1;
            return st.currentIndex >= 0 ? st.currentIndex : 0;
        },

        setIndex(index) {
            const view = getView();
            if (!view || view.isDestroyed) return;
            const st = searchPluginKey.getState(view.state);
            if (!st || st.matches.length === 0) return;
            // 越界归 0（用户要求：记忆失效时默认第 1 个）
            const safeIdx = index >= 0 && index < st.matches.length ? index : 0;
            view.dispatch(view.state.tr.setMeta(META_SET_INDEX, safeIdx));
        },
    };
}

export const MAX_FIND_SELECTION_LENGTH = 80;

/**
 * 选区文本前置清洗函数：
 * 1. 遇到换行（\r / \n）截断，只取第一行
 * 2. 剔除控制字符，规范空白并去除首尾多余空白
 * 3. 限制最大长度，防止全选或大段划词塞满查找框
 * 返回空字符串表示无合法选词，调用方应保留原有搜索词。
 */
export function sanitizeSelectionForFind(
    rawText: string | null | undefined,
    maxLength: number = MAX_FIND_SELECTION_LENGTH,
): string {
    if (!rawText) return "";

    const firstLine = rawText.split(/\r\n|\r|\n/)[0] ?? "";
    // 去掉常见不可见控制字符（含零宽字符）
    const withoutControl = firstLine.replace(
        /[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g,
        "",
    );
    const trimmed = withoutControl.trim();
    if (!trimmed) return "";

    const limit = Math.max(1, maxLength);
    if (trimmed.length <= limit) {
        return trimmed;
    }
    return trimmed.slice(0, limit).trimEnd();
}
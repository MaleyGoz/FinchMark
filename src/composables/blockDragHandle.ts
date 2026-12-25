// src/composables/blockDragHandle.ts
// 块级手柄 pointer 拖拽 —— 在 Windows + Tauri dragDropEnabled:true 环境下
// 替代 Crepe 原生 HTML5 drag，恢复 .milkdown-block-handle 的拖拽能力。
//
// 背景：
//   Tauri 的 dragDropEnabled: true 在 Windows WebView2 和 macOS WKWebView 上
//   都会拦截 document 级 HTML5 dragover/drop，导致 Crepe 手柄
//   （.milkdown-block-handle，draggable=true）的 dragstart 触发后
//   dragover/drop 被吃掉、浏览器显示禁止符号、拖拽失效。
//   所有平台统一使用 pointer 拖拽接管，避开对 HTML5 DnD 的依赖。
//
// 特性：
// 1. 悬停 / 点击 / 按住拖拽按钮时，当前块高亮背景（匹配主题选区色调，支持浅色/深色）
// 2. 支持拖拽定位到正文版心左侧空白/边距（红框手柄活动区），使用垂直 DOM rect 扫描
// 3. pointer 事件接管拖拽，独立 fixed overlay 绘制粉色定位线（零 transaction 开销）
// 4. （已移除）原本 Mac/Linux 不接管、保留 Crepe 原生拖拽；现全平台统一接管

import { $prose } from "@milkdown/kit/utils";
import { Plugin, PluginKey } from "@milkdown/kit/prose/state";
import type { EditorView } from "@milkdown/kit/prose/view";
import type { Node as ProseMirrorNode, Slice } from "@milkdown/kit/prose/model";

export interface BlockDragHandleOptions {
    /**
     * @deprecated 已全平台统一 pointer 拖拽接管，参数保留以兼容外部调用，当前不再使用。
     */
    getIsMac?: () => boolean;
}

const blockDragHandleKey = new PluginKey("finch-block-drag-handle");

const INDICATOR_ID = "finch-block-drag-indicator";
const FOLLOWER_ID = "finch-block-drag-follower";
const STYLE_ID = "finch-block-drag-style";

const DRAG_INDICATOR_COLOR = "var(--finch-primary, #db2274)";
const DRAG_START_THRESHOLD_PX = 4;

const DRAGGING_CLASS = "finch-block-dragging";

// ============================================================================
// 模块内部状态
// ============================================================================

interface DragState {
    sourceFrom: number;
    sourceTo: number;
    sourceSlice: Slice;
    sourceDomEl: HTMLElement | null;
    pointerStartX: number;
    pointerStartY: number;
    currentInsertPos: number | null;
    followerEl: HTMLElement | null;
    cleanup: (() => void) | null;
    view: EditorView;
}

let activeDrag: DragState | null = null;

// ============================================================================
// 样式注入
// ============================================================================

function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        .${DRAGGING_CLASS} {
            opacity: 0.4 !important;
            transition: opacity 0.15s;
        }

        #${FOLLOWER_ID} {
            position: fixed;
            z-index: 9998;
            pointer-events: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 28px;
            height: 28px;
            border-radius: 6px;
            background: var(--finch-markdown-bg, #ffffff);
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.14);
            opacity: 0.92;
            transform: translate(-50%, -50%);
            will-change: left, top;
        }

        .dark #${FOLLOWER_ID},
        [data-theme="dark"] #${FOLLOWER_ID} {
            background: #2a2a2c;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
        }
    `;
    document.head.appendChild(style);
}

// ============================================================================
// 拖拽按钮跟随
// ============================================================================

function createHandleFollower(handleEl: HTMLElement): HTMLElement | null {
    // Crepe 手柄里有 2 个 operation-item：第 1 个是新建（已被 CSS 隐藏），最后 1 个是拖拽按钮
    const items = handleEl.querySelectorAll(".operation-item");
    const dragItem = items[items.length - 1] as HTMLElement | undefined;
    if (!dragItem) return null;

    const follower = document.createElement("div");
    follower.id = FOLLOWER_ID;

    const icon = dragItem.querySelector(".milkdown-icon");
    if (icon) {
        follower.appendChild(icon.cloneNode(true));
    } else {
        follower.innerHTML = dragItem.innerHTML;
    }

    return follower;
}

function removeHandleFollower() {
    document.getElementById(FOLLOWER_ID)?.remove();
}

// ============================================================================
// 顶层块定位与落点计算（支持正文版心左侧空白区域）
// ============================================================================

function computeBlockStart(doc: ProseMirrorNode, topIndex: number): number {
    let acc = 0;
    for (let i = 0; i < topIndex; i++) acc += doc.child(i).nodeSize;
    return acc;
}

function findTopLevelBlockByY(
    view: EditorView,
    clientY: number,
): { from: number; to: number; node: ProseMirrorNode } | null {
    const doc = view.state.doc;
    if (doc.childCount === 0) return null;

    let targetIndex = -1;
    let start = 0;

    for (let i = 0; i < doc.childCount; i++) {
        const node = doc.child(i);
        const blockFrom = start;
        const blockTo = start + node.nodeSize;
        start = blockTo;

        const dom = view.nodeDOM(blockFrom);
        if (!(dom instanceof HTMLElement)) continue;
        const rect = dom.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;

        if (clientY >= rect.top && clientY <= rect.bottom) {
            return { from: blockFrom, to: blockTo, node };
        }
        if (clientY < rect.top && targetIndex === -1) {
            return { from: blockFrom, to: blockTo, node };
        }
        targetIndex = i;
    }

    if (targetIndex >= 0) {
        const node = doc.child(targetIndex);
        const from = computeBlockStart(doc, targetIndex);
        return { from, to: from + node.nodeSize, node };
    }

    return null;
}

interface DropTarget {
    insertPos: number;
    indicatorY: number;
    indicatorX: number;
    indicatorWidth: number;
}

function findDropTarget(
    view: EditorView,
    clientX: number,
    clientY: number,
): DropTarget | null {
    const pmRect = view.dom.getBoundingClientRect();
    if (clientX < pmRect.left - 96 || clientX > pmRect.right + 96) {
        return null;
    }

    const doc = view.state.doc;
    if (doc.childCount === 0) return null;

    let targetIndex = -1;
    let before = true;
    let targetRect: DOMRect | null = null;
    let start = 0;

    for (let i = 0; i < doc.childCount; i++) {
        const node = doc.child(i);
        const blockFrom = start;
        start += node.nodeSize;

        const dom = view.nodeDOM(blockFrom);
        if (!(dom instanceof HTMLElement)) continue;
        const rect = dom.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;

        if (clientY >= rect.top && clientY <= rect.bottom) {
            targetIndex = i;
            before = clientY < rect.top + rect.height / 2;
            targetRect = rect;
            break;
        }

        if (clientY < rect.top && targetIndex === -1) {
            targetIndex = i;
            before = true;
            targetRect = rect;
            break;
        }

        targetIndex = i;
        before = false;
        targetRect = rect;
    }

    if (targetIndex !== -1 && targetRect) {
        const blockFrom = computeBlockStart(doc, targetIndex);
        const blockNode = doc.child(targetIndex);
        const blockTo = blockFrom + blockNode.nodeSize;
        const insertPos = before ? blockFrom : blockTo;

        return {
            insertPos,
            indicatorY: before ? targetRect.top : targetRect.bottom,
            indicatorX: targetRect.left,
            indicatorWidth: targetRect.width,
        };
    }

    const probeX = Math.max(
        pmRect.left + 16,
        Math.min(clientX, pmRect.right - 16),
    );
    const hit = view.posAtCoords({ left: probeX, top: clientY });
    if (!hit) return null;

    const $pos = doc.resolve(hit.pos);
    let topIndex: number;
    if ($pos.depth === 0) {
        topIndex = hit.pos === 0 ? 0 : doc.childCount - 1;
    } else {
        topIndex = $pos.index(0);
    }
    if (topIndex < 0 || topIndex >= doc.childCount) return null;

    const blockFrom = computeBlockStart(doc, topIndex);
    const blockNode = doc.child(topIndex);
    const blockTo = blockFrom + blockNode.nodeSize;

    const dom = view.nodeDOM(blockFrom);
    if (dom instanceof HTMLElement) {
        const rect = dom.getBoundingClientRect();
        const isBefore = clientY < rect.top + rect.height / 2;
        return {
            insertPos: isBefore ? blockFrom : blockTo,
            indicatorY: isBefore ? rect.top : rect.bottom,
            indicatorX: rect.left,
            indicatorWidth: rect.width,
        };
    }

    return null;
}

// ============================================================================
// 粉色定位线（fixed overlay，零 transaction）
// ============================================================================

function showIndicator(y: number, x: number, width: number) {
    let el = document.getElementById(INDICATOR_ID);
    if (!el) {
        el = document.createElement("div");
        el.id = INDICATOR_ID;
        el.style.position = "fixed";
        el.style.height = "2px";
        el.style.backgroundColor = DRAG_INDICATOR_COLOR;
        el.style.pointerEvents = "none";
        el.style.zIndex = "9999";
        el.style.borderRadius = "1px";
        document.body.appendChild(el);
    }
    el.style.top = `${Math.round(y - 1)}px`;
    el.style.left = `${x}px`;
    el.style.width = `${width}px`;
    el.style.display = "block";
}

function hideIndicator() {
    const el = document.getElementById(INDICATOR_ID);
    if (el) el.style.display = "none";
}

function removeIndicator() {
    document.getElementById(INDICATOR_ID)?.remove();
}

// ============================================================================
// 边缘自动滚动
// ============================================================================

function findScrollContainer(view: EditorView): HTMLElement | null {
    let cur: HTMLElement | null = view.dom.parentElement;
    while (cur && cur !== document.body) {
        const style = window.getComputedStyle(cur);
        if (
            (style.overflowY === "auto" || style.overflowY === "scroll") &&
            cur.scrollHeight > cur.clientHeight
        ) {
            return cur;
        }
        cur = cur.parentElement;
    }
    return null;
}

function autoScroll(scrollContainer: HTMLElement | null, clientY: number) {
    if (!scrollContainer) return;
    const rect = scrollContainer.getBoundingClientRect();
    const threshold = 60;
    const speed = 12;
    if (clientY < rect.top + threshold) {
        scrollContainer.scrollTop -= speed;
    } else if (clientY > rect.bottom - threshold) {
        scrollContainer.scrollTop += speed;
    }
}

// ============================================================================
// 拖拽执行与清理
// ============================================================================

function cleanupDrag() {
    if (!activeDrag) return;
    const state = activeDrag;
    activeDrag = null;

    state.cleanup?.();
    state.sourceDomEl?.classList.remove(DRAGGING_CLASS);
    removeHandleFollower();
    hideIndicator();
    document.body.style.cursor = "";
}

function executeMove(view: EditorView, state: DragState) {
    if (state.currentInsertPos === null) return;

    if (
        state.currentInsertPos >= state.sourceFrom &&
        state.currentInsertPos <= state.sourceTo
    ) {
        return;
    }

    try {
        const tr = view.state.tr;
        tr.delete(state.sourceFrom, state.sourceTo);
        const mapped = tr.mapping.map(state.currentInsertPos);
        tr.replace(mapped, mapped, state.sourceSlice);
        tr.setMeta("addToHistory", true).scrollIntoView();
        view.dispatch(tr);
    } catch (e) {
        console.error("[blockDragHandle] move failed:", e);
    }
}

// ============================================================================
// 插件导出
// ============================================================================

export function createBlockDragHandlePlugin(options: BlockDragHandleOptions) {
    return $prose(() => {
        return new Plugin({
            key: blockDragHandleKey,

            view(editorView) {
                // 全平台统一走 pointer 拖拽接管：
                // Tauri 的 dragDropEnabled: true 在 macOS WKWebView 上同样会接管
                // document 级 HTML5 dragover/drop（原以为只影响 Windows WebView2），
                // 导致 Crepe 原生 HTML5 drag 在 macOS 上 dragstart 触发后光标变 🚫 无法 drop。
                // pointer 拖拽不依赖 dragover/drop 事件，因此全平台统一接管更稳。
                // 注：options.getIsMac 参数保留以兼容外部调用，当前不再使用。
                void options;
                ensureStyles();

                // 1. document capture dragstart：阻止 HTML5 drag 在 .milkdown-block-handle 上启动
                const dragstartHandler = (e: DragEvent) => {
                    const target = e.target as HTMLElement | null;
                    if (!target) return;
                    if (target.closest(".milkdown-block-handle")) {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                };
                document.addEventListener("dragstart", dragstartHandler, true);

                // 2. pointerdown：抓取手柄
                // 不调用 preventDefault / stopPropagation，让 Crepe 自己处理点击高亮等原生交互
                const pointerdownHandler = (e: PointerEvent) => {
                    if (e.button !== 0) return;

                    const target = e.target as HTMLElement | null;
                    if (!target) return;
                    const handleEl = target.closest(
                        ".milkdown-block-handle",
                    ) as HTMLElement | null;
                    if (!handleEl) return;

                    if (!editorView.editable) return;
                    if (activeDrag) return;
                    if (editorView.state.doc.childCount <= 1) return;

                    const handleRect = handleEl.getBoundingClientRect();
                    const centerY = handleRect.top + handleRect.height / 2;
                    const source = findTopLevelBlockByY(editorView, centerY);
                    if (!source) return;

                    const slice = editorView.state.doc.slice(
                        source.from,
                        source.to,
                    );
                    if (!slice || slice.size === 0) return;

                    const sourceDom = editorView.nodeDOM(source.from);
                    const sourceDomEl =
                        sourceDom instanceof HTMLElement ? sourceDom : null;

                    const startX = e.clientX;
                    const startY = e.clientY;
                    let dragging = false;
                    let rafId: number | null = null;
                    let lastX = startX;
                    let lastY = startY;

                    const state: DragState = {
                        sourceFrom: source.from,
                        sourceTo: source.to,
                        sourceSlice: slice,
                        sourceDomEl,
                        pointerStartX: startX,
                        pointerStartY: startY,
                        currentInsertPos: null,
                        followerEl: null,
                        cleanup: null,
                        view: editorView,
                    };

                    function cleanupPending() {
                        if (rafId !== null) {
                            cancelAnimationFrame(rafId);
                            rafId = null;
                        }
                        document.removeEventListener(
                            "pointermove",
                            onPointerMove,
                        );
                        document.removeEventListener(
                            "pointerup",
                            onPointerUp,
                        );
                        document.removeEventListener(
                            "pointercancel",
                            onPointerCancel,
                        );
                        document.removeEventListener("keydown", onKeyDown);
                        window.removeEventListener("blur", onBlur);
                    }

                    const beginDragVisuals = () => {
                        dragging = true;
                        activeDrag = state;

                        window.getSelection()?.removeAllRanges();
                        sourceDomEl?.classList.add(DRAGGING_CLASS);
                        document.body.style.cursor = "grabbing";

                        // 拖拽按钮跟随鼠标
                        const follower = createHandleFollower(handleEl);
                        if (follower) {
                            follower.style.left = `${lastX}px`;
                            follower.style.top = `${lastY}px`;
                            document.body.appendChild(follower);
                            state.followerEl = follower;
                        }
                    };

                    const scheduleUpdate = () => {
                        if (rafId !== null) return;
                        rafId = requestAnimationFrame(() => {
                            rafId = null;
                            if (!dragging || activeDrag !== state) return;

                            // 更新拖拽按钮跟随位置
                            if (state.followerEl) {
                                state.followerEl.style.left = `${lastX}px`;
                                state.followerEl.style.top = `${lastY}px`;
                            }

                            const targetInfo = findDropTarget(
                                editorView,
                                lastX,
                                lastY,
                            );
                            if (targetInfo) {
                                state.currentInsertPos = targetInfo.insertPos;
                                showIndicator(
                                    targetInfo.indicatorY,
                                    targetInfo.indicatorX,
                                    targetInfo.indicatorWidth,
                                );
                            } else {
                                state.currentInsertPos = null;
                                hideIndicator();
                            }

                            autoScroll(findScrollContainer(editorView), lastY);
                        });
                    };

                    const onPointerMove = (ev: PointerEvent) => {
                        lastX = ev.clientX;
                        lastY = ev.clientY;

                        if (!dragging) {
                            const dx = lastX - startX;
                            const dy = lastY - startY;
                            if (
                                Math.hypot(dx, dy) < DRAG_START_THRESHOLD_PX
                            ) {
                                return;
                            }
                            beginDragVisuals();
                        }

                        scheduleUpdate();
                    };

                    const onPointerUp = (ev: PointerEvent) => {
                        lastX = ev.clientX;
                        lastY = ev.clientY;

                        if (rafId !== null) {
                            cancelAnimationFrame(rafId);
                            rafId = null;
                        }

                        if (dragging && activeDrag === state) {
                            const targetInfo = findDropTarget(
                                editorView,
                                lastX,
                                lastY,
                            );
                            if (targetInfo) {
                                state.currentInsertPos =
                                    targetInfo.insertPos;
                            }
                            executeMove(editorView, state);
                            cleanupDrag();
                        } else {
                            cleanupPending();
                        }
                    };

                    const onPointerCancel = () => {
                        if (dragging && activeDrag === state) {
                            cleanupDrag();
                        } else {
                            cleanupPending();
                        }
                    };

                    const onKeyDown = (ev: KeyboardEvent) => {
                        if (ev.key === "Escape") {
                            ev.preventDefault();
                            if (dragging && activeDrag === state) {
                                cleanupDrag();
                            } else {
                                cleanupPending();
                            }
                        }
                    };

                    const onBlur = () => {
                        if (dragging && activeDrag === state) {
                            cleanupDrag();
                        } else {
                            cleanupPending();
                        }
                    };

                    state.cleanup = cleanupPending;

                    document.addEventListener("pointermove", onPointerMove);
                    document.addEventListener("pointerup", onPointerUp);
                    document.addEventListener(
                        "pointercancel",
                        onPointerCancel,
                    );
                    document.addEventListener("keydown", onKeyDown);
                    window.addEventListener("blur", onBlur);
                };

                document.addEventListener(
                    "pointerdown",
                    pointerdownHandler,
                    true,
                );

                return {
                    update() { },
                    destroy() {
                        cleanupDrag();
                        document.removeEventListener(
                            "dragstart",
                            dragstartHandler,
                            true,
                        );
                        document.removeEventListener(
                            "pointerdown",
                            pointerdownHandler,
                            true,
                        );
                        removeIndicator();
                    },
                };
            },
        });
    });
}
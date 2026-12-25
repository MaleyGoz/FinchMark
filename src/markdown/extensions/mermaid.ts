// src/markdown/extensions/mermaid.ts — Mermaid 图表渲染与点击编辑扩展

import { $prose } from "@milkdown/kit/utils";
import { Plugin, PluginKey } from "@milkdown/kit/prose/state";
import type { Node as PmNode } from "@milkdown/kit/prose/model";
import type { EditorView } from "@milkdown/kit/prose/view";
import { Decoration, DecorationSet } from "@milkdown/kit/prose/view";
import {
    buildAtomicSelectionDecorations,
    constrainSelectionToAtomicSpans,
    handleAtomicBlankClick,
    handleAtomicKeyDown,
    scheduleCaretVisibilitySync,
    type AtomicSpan,
} from "../atomicObjects";
import mermaid from "mermaid";

// ================= 类型与基础配置 =================

export interface MermaidPluginOptions {
    t?: (key: string) => string;
    isMac?: boolean;
}

const STYLE_ELEMENT_ID = "finch-mermaid-style";
const mermaidPluginKey = new PluginKey("finch-mermaid-renderer");

type MermaidThemeMode = "default" | "dark";

// 全局缓存：`${theme}::${source}` -> 完美的、带样式的原始 SVG 字符串
const renderCache = new Map<string, string>();
const pendingRenders = new Set<string>();

// 串行渲染队列
let mermaidQueue = Promise.resolve();
let initializedTheme: MermaidThemeMode | null = null;

function isDarkThemeActive(): boolean {
    return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}

function getMermaidThemeMode(): MermaidThemeMode {
    return isDarkThemeActive() ? "dark" : "default";
}

function getMermaidCacheKey(source: string, theme: MermaidThemeMode = getMermaidThemeMode()): string {
    return `${theme}::${source}`;
}

// ================= 样式注入 =================

function ensureMermaidStyleInjected(): void {
    if (typeof document === "undefined") return;
    if (document.getElementById(STYLE_ELEMENT_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ELEMENT_ID;
    style.textContent = `
        /* 隐藏原始 Mermaid 代码块 */
        .ProseMirror .finch-mermaid-source-hidden,
        .ProseMirror .finch-mermaid-source-hidden * {
            display: none !important;
            height: 0 !important;
            max-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            border: 0 !important;
        }

        /* Mermaid 图表容器 */
        .ProseMirror .finch-mermaid-preview {
            box-sizing: border-box;
            width: 100%;
            margin: 12px 0;
            padding: 16px;
            overflow-x: auto;
            border: 1px solid var(--finch-border-subtle, rgba(128, 128, 128, 0.2));
            border-radius: 8px;
            background: transparent;
            cursor: pointer;
            transition: background-color 0.15s ease, border-color 0.15s ease;
        }

        .ProseMirror .finch-mermaid-preview:hover {
            background: var(--finch-bg-subtle, rgba(128, 128, 128, 0.06));
            border-color: var(--finch-primary, #db2274);
        }

        .ProseMirror .mermaid-loading {
            color: var(--finch-text-muted, #888);
            font-size: 13px;
            padding: 12px;
            text-align: center;
        }

        .ProseMirror .finch-mermaid-error {
            padding: 8px;
            color: var(--finch-primary, #db2274);
            font-size: 0.875rem;
        }

        /* Mermaid 编辑浮层 */
        .finch-mermaid-editor {
            position: fixed;
            z-index: 10000;
            box-sizing: border-box;
            width: min(680px, calc(100vw - 32px));
            max-width: calc(100vw - 32px);
            max-height: calc(100vh - 32px);
            padding: 12px;
            border: 1px solid var(--finch-border-popover, #e5e7eb);
            border-radius: 12px;
            background: var(--finch-bg-popover, #ffffff);
            color: var(--finch-text-main, #1f2937);
            font-family: var(--finch-font-ui);
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
            overflow-x: hidden;
            overflow-y: auto;
        }

        .finch-mermaid-editor textarea {
            display: block;
            width: 100%;
            min-height: 220px;
            resize: none;
            overflow-y: hidden;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            box-sizing: border-box;
            padding: 10px 12px;
            border: 1px solid var(--finch-border-popover, #e5e7eb);
            border-radius: 8px;
            outline: none;
            background: var(--finch-bg-subtle, #f9fafb);
            color: var(--finch-text-main, inherit);
            font-family: var(--finch-font-mono);
            font-size: 13px;
            line-height: 1.6;
        }

        .finch-mermaid-editor textarea:focus {
            border-color: var(--finch-primary, #db2274);
            background: var(--finch-bg-editor, #ffffff);
        }

        .finch-mermaid-editor .finch-mermaid-actions {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            align-items: center;
            gap: 8px 12px;
            margin-top: 10px;
        }

        .finch-mermaid-editor .finch-mermaid-hint {
            font-size: 12px;
            color: var(--finch-text-muted, #9ca3af);
            white-space: nowrap;
        }

        .finch-mermaid-editor .finch-mermaid-btns {
            display: flex;
            gap: 8px;
            flex-shrink: 0;
        }

        .finch-mermaid-editor button {
            height: 32px;
            padding: 0 14px;
            border: 1px solid var(--finch-border-popover, #e5e7eb);
            border-radius: 8px;
            background: transparent;
            color: var(--finch-text-secondary, #4b5563);
            font-family: var(--finch-font-ui);
            font-size: 12px;
            font-weight: 500;
            cursor: pointer;
        }

        .finch-mermaid-editor button:hover {
            background: var(--finch-bg-subtle, #f9fafb);
            color: var(--finch-text-main, #1f2937);
        }

        .finch-mermaid-editor button.finch-mermaid-confirm {
            background: var(--finch-primary, #db2274);
            border-color: var(--finch-primary, #db2274);
            color: var(--finch-text-inverse, #ffffff);
            font-weight: 600;
        }

        .finch-mermaid-editor button.finch-mermaid-confirm:hover {
            background: var(--finch-primary-hover, #bd1a61);
            border-color: var(--finch-primary-hover, #bd1a61);
        }

        .finch-mermaid-editor .finch-mermaid-error-msg {
            margin-top: 8px;
            color: var(--finch-primary, #db2274);
            font-size: 12px;
            white-space: pre-wrap;
        }
    `;

    document.head.appendChild(style);
}

// ================= Mermaid 初始化 =================

function ensureMermaidInitialized(theme: MermaidThemeMode = getMermaidThemeMode()): void {
    if (initializedTheme === theme) return;
    mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme,
    });
    initializedTheme = theme;
}

// ================= 核心：串行渲染与严格校验 =================

function enqueueRender(task: () => Promise<void>): Promise<void> {
    mermaidQueue = mermaidQueue.then(task, task);
    return mermaidQueue;
}

async function renderMermaidSource(
    source: string,
    view: EditorView,
    theme: MermaidThemeMode = getMermaidThemeMode(),
) {
    const cacheKey = getMermaidCacheKey(source, theme);
    if (renderCache.has(cacheKey) || pendingRenders.has(cacheKey)) return;
    pendingRenders.add(cacheKey);

    const renderId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    await enqueueRender(async () => {
        try {
            ensureMermaidInitialized(theme);
            const result = await mermaid.render(renderId, source);
            const svg = result.svg;

            // 【极其关键的防线】
            // 在频繁重绘或不可见状态下，Mermaid 有可能返回没有任何样式的空壳 SVG。
            // 一旦这种 SVG 被放进缓存，就会导致整个页面永久错乱。这里必须严格拦截！
            const styleMatch = svg.match(/<style\b[^>]*>([\s\S]*?)<\/style>/i);
            const hasStyle = styleMatch && styleMatch[1].trim().length > 10;
            if (!hasStyle || svg.length < 100) {
                throw new Error("Mermaid 渲染结果缺失样式或过短");
            }

            // 纯净存盘。我们不再做任何 ID 替换和破坏，因为后面用 Shadow DOM 自然隔离。
            renderCache.set(cacheKey, svg);
        } catch (err) {
            console.warn(`[mermaid] 渲染失败或被拦截（稍后将自动重试）:`, err);
            // 出错时绝不存入缓存，保持 pending 状态，等下一次重绘触发重试
        } finally {
            // 清理 Mermaid 临时节点
            document.getElementById(renderId)?.remove();
            document.getElementById(`d${renderId}`)?.remove();
            pendingRenders.delete(cacheKey);
        }
    });

    if (!view.isDestroyed && getMermaidThemeMode() === theme) {
        view.dispatch(view.state.tr.setMeta("mermaid-force-update", Date.now()));
    }
}

// ================= Widget DOM 生成（Shadow DOM 终极隔离） =================

function createWidgetDOM(
    source: string,
    from: number,
    to: number,
    isSelected: boolean = false,
): HTMLElement {
    const container = document.createElement("div");
    container.className = isSelected
        ? "finch-mermaid-preview fm-atomic-selected"
        : "finch-mermaid-preview";
    container.contentEditable = "false";
    container.setAttribute("data-finch-mermaid", "true");
    container.setAttribute("data-finch-mermaid-source", source);
    container.setAttribute("data-finch-mermaid-from", String(from));
    container.setAttribute("data-finch-mermaid-to", String(to));

    const theme = getMermaidThemeMode();
    const cachedSvg = renderCache.get(getMermaidCacheKey(source, theme));

    if (!cachedSvg) {
        container.innerHTML = `<div class="mermaid-loading">${cachedMermaidTranslate?.("editor.mermaidEmptyState") ?? "editor.mermaidEmptyState"}</div>`;
        return container;
    }

    // 启用 Shadow DOM，构造一个物理级别的沙箱
    const shadow = container.attachShadow({ mode: "open" });

    // 注入基础的 Reset CSS，让 SVG 能够完美居中并自适应大小
    const shadowStyle = document.createElement("style");
    shadowStyle.textContent = `
        :host {
            display: flex;
            justify-content: center;
            width: 100%;
            overflow-x: auto;
            overflow-y: hidden;
        }
        svg {
            display: block;
            max-width: 100%;
            height: auto;
            margin: 0 auto;
        }
    `;
    shadow.appendChild(shadowStyle);

    const wrapper = document.createElement("div");
    wrapper.style.width = "100%";
    wrapper.innerHTML = cachedSvg;
    shadow.appendChild(wrapper);

    return container;
}

// ================= 编辑浮层（保持原样） =================

function measureMermaidLongestLineWidth(text: string, referenceEl: HTMLElement): number {
    const lines = text.split("\n");
    let longestLine = "";
    for (const line of lines) {
        if (line.length > longestLine.length) longestLine = line;
    }
    const probe = document.createElement("span");
    const cs = window.getComputedStyle(referenceEl);
    probe.style.position = "fixed";
    probe.style.left = "-99999px";
    probe.style.top = "-99999px";
    probe.style.visibility = "hidden";
    probe.style.pointerEvents = "none";
    probe.style.whiteSpace = "pre";
    probe.style.fontFamily = cs.fontFamily;
    probe.style.fontSize = cs.fontSize;
    probe.style.fontWeight = cs.fontWeight;
    probe.style.letterSpacing = cs.letterSpacing;
    probe.textContent = longestLine || "";
    document.body.appendChild(probe);
    const measuredTextWidth = probe.getBoundingClientRect().width;
    probe.remove();
    return Math.ceil(measuredTextWidth + 80);
}

function positionMermaidPopupSafely(panel: HTMLElement, anchor: HTMLElement, contentWidth: number): void {
    const margin = 16;
    const editorBounds = anchor.closest(".finch-markdown, .milkdown-container, .ProseMirror")?.getBoundingClientRect();
    const minX = editorBounds ? Math.max(margin, editorBounds.left + 8) : margin;
    const maxX = editorBounds ? Math.min(window.innerWidth - margin, editorBounds.right - 8) : window.innerWidth - margin;
    const minWidth = Math.min(360, window.innerWidth - margin * 2);
    const maxAllowedWidth = Math.min(680, window.innerWidth - margin * 2, Math.max(240, maxX - minX));
    const desiredWidth = Math.max(minWidth, Math.min(contentWidth, maxAllowedWidth));
    panel.style.width = `${desiredWidth}px`;

    const rect = anchor.getBoundingClientRect();
    const panelWidth = panel.offsetWidth || desiredWidth;
    const centeredLeft = rect.left + rect.width / 2 - panelWidth / 2;
    const clampedLeft = Math.max(margin, Math.min(centeredLeft, window.innerWidth - panelWidth - margin));
    panel.style.left = `${clampedLeft}px`;

    const maxPanelHeight = Math.max(180, window.innerHeight - margin * 2);
    panel.style.maxHeight = `${maxPanelHeight}px`;
    const panelHeight = panel.offsetHeight;
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;

    let top: number;
    if (spaceBelow >= panelHeight + 8) top = rect.bottom + 8;
    else if (spaceAbove >= panelHeight + 8) top = rect.top - panelHeight - 8;
    else top = window.innerHeight - panelHeight - margin;
    panel.style.top = `${Math.max(margin, Math.min(top, window.innerHeight - panelHeight - margin))}px`;
}

function createMermaidEditorPanel(
    source: string,
    anchor: HTMLElement,
    translate: (key: string) => string,
    isMac: boolean,
    onConfirm: (value: string) => void,
    onCancel: () => void,
) {
    const panel = document.createElement("div");
    panel.className = "finch-mermaid-editor";

    const textarea = document.createElement("textarea");
    textarea.value = source;
    textarea.placeholder = translate("editor.inputMermaid");
    textarea.spellcheck = false;

    const error = document.createElement("div");
    error.className = "finch-mermaid-error-msg";

    const actions = document.createElement("div");
    actions.className = "finch-mermaid-actions";

    const hint = document.createElement("span");
    hint.className = "finch-mermaid-hint";
    hint.textContent = `${isMac ? "Cmd" : "Ctrl"}${translate("modal.shortcutHint")}`;

    const btns = document.createElement("div");
    btns.className = "finch-mermaid-btns";

    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = translate("modal.cancelBtn");

    const confirm = document.createElement("button");
    confirm.type = "button";
    confirm.className = "finch-mermaid-confirm";
    confirm.textContent = translate("modal.okBtn");

    btns.append(cancel, confirm);
    actions.append(hint, btns);
    panel.append(textarea, error, actions);
    document.body.appendChild(panel);

    const resizeAndPosition = () => {
        const smartWidth = measureMermaidLongestLineWidth(textarea.value, textarea);
        positionMermaidPopupSafely(panel, anchor, smartWidth);

        const maxTextareaHeight = Math.max(140, window.innerHeight - 170);
        textarea.style.height = "auto";
        textarea.style.overflowY = "hidden";
        const nextHeight = Math.max(220, Math.min(textarea.scrollHeight, maxTextareaHeight));
        textarea.style.height = `${nextHeight}px`;
        textarea.style.overflowY = textarea.scrollHeight > maxTextareaHeight ? "auto" : "hidden";
        positionMermaidPopupSafely(panel, anchor, smartWidth);
    };
    resizeAndPosition();

    let closed = false;
    const onCloseAll = () => close(false);
    const close = (callCancel = false) => {
        if (closed) return;
        closed = true;
        panel.remove();
        document.removeEventListener("pointerdown", outsideClick, true);
        document.removeEventListener("keydown", keydown, true);
        document.removeEventListener("finchmark:close-editor-popups", onCloseAll);
        window.removeEventListener("resize", resizeAndPosition);
        if (callCancel) onCancel();
    };

    const submit = async () => {
        const value = textarea.value;
        try {
            if (value.trim()) await mermaid.parse(value);
        } catch {
            error.textContent = translate("modal.syntaxError");
            resizeAndPosition();
            return;
        }
        close(false);
        onConfirm(value);
    };

    const outsideClick = (event: PointerEvent) => {
        // 注意：在 Shadow DOM 中，event.target 可能会被重定向为 Shadow Host
        if (!panel.contains(event.target as Node)) close(true);
    };

    const keydown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
            event.preventDefault();
            close(true);
        } else if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            event.preventDefault();
            void submit();
        }
    };

    textarea.addEventListener("input", () => {
        if (error.textContent) error.textContent = "";
        resizeAndPosition();
    });
    cancel.addEventListener("click", () => close(true));
    confirm.addEventListener("click", () => void submit());

    document.addEventListener("pointerdown", outsideClick, true);
    document.addEventListener("keydown", keydown, true);
    document.addEventListener("finchmark:close-editor-popups", onCloseAll);
    window.addEventListener("resize", resizeAndPosition);

    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);

    return { el: panel, close };
}

// ================= ProseMirror 插件 =================

function collectAtomicMermaidSpans(doc: PmNode): AtomicSpan[] {
    const spans: AtomicSpan[] = [];
    doc.descendants((node, pos) => {
        if (node.type.name === "code_block") {
            if (String(node.attrs.language ?? "").toLowerCase() === "mermaid") {
                spans.push({
                    from: pos,
                    to: pos + node.nodeSize,
                    kind: "block",
                });
            }
            return false;
        }
        return true;
    });
    return spans;
}

let cachedMermaidTranslate: ((key: string) => string) | null = null;
let cachedMermaidIsMac: boolean | null = null;

export function createMermaidPlugin(options: MermaidPluginOptions = {}) {
    const translate = options.t ?? ((key: string) => key);
    const isMac = Boolean(options.isMac);
    if (options.t) cachedMermaidTranslate = options.t;
    if (typeof options.isMac === "boolean") cachedMermaidIsMac = options.isMac;

    ensureMermaidStyleInjected();
    ensureMermaidInitialized();

    return $prose(() => {
        let activePanel: HTMLElement | null = null;
        let activePanelClose: (() => void) | null = null;
        let currentView: EditorView | null = null;

        const closeActivePanel = () => {
            activePanelClose?.();
            activePanel?.remove();
            activePanel = null;
            activePanelClose = null;
        };

        let lastIsDark = isDarkThemeActive();
        let themeObserver: MutationObserver | null = null;

        const checkAndRender = (view: EditorView) => {
            const theme = getMermaidThemeMode();
            view.state.doc.descendants((node) => {
                if (node.type.name === "code_block" && String(node.attrs.language ?? "").toLowerCase() === "mermaid") {
                    const source = node.textContent;
                    const cacheKey = getMermaidCacheKey(source, theme);
                    if (!renderCache.has(cacheKey) && !pendingRenders.has(cacheKey)) {
                        void renderMermaidSource(source, view, theme);
                    }
                }
            });
        };

        return new Plugin({
            key: mermaidPluginKey,

            view(editorView) {
                currentView = editorView;
                lastIsDark = isDarkThemeActive();

                if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
                    themeObserver = new MutationObserver(() => {
                        const nextIsDark = isDarkThemeActive();
                        if (nextIsDark === lastIsDark) return;
                        lastIsDark = nextIsDark;
                        if (currentView && !currentView.isDestroyed) {
                            currentView.dispatch(
                                currentView.state.tr.setMeta("mermaid-force-update", Date.now()),
                            );
                            checkAndRender(currentView);
                        }
                    });
                    themeObserver.observe(document.documentElement, {
                        attributes: true,
                        attributeFilter: ["class"],
                    });
                }

                setTimeout(() => {
                    if (currentView && !currentView.isDestroyed) checkAndRender(currentView);
                }, 0);

                return {
                    update(view, prevState) {
                        currentView = view;

                        if (!view.state.selection.eq(prevState.selection)) {
                            const sel = view.state.selection;
                            view.dom.querySelectorAll<HTMLElement>("[data-finch-mermaid='true']").forEach((widget) => {
                                const from = Number(widget.getAttribute("data-finch-mermaid-from"));
                                const to = Number(widget.getAttribute("data-finch-mermaid-to"));
                                if (Number.isNaN(from) || Number.isNaN(to)) return;

                                const isSelected = !sel.empty && sel.from <= from && sel.to >= to;
                                widget.classList.toggle("fm-atomic-selected", isSelected);
                            });
                        }

                        if (view.state.doc.eq(prevState.doc) && !view.state.tr.getMeta("mermaid-force-update")) {
                            return;
                        }
                        checkAndRender(view);
                    },
                    destroy() {
                        themeObserver?.disconnect();
                        themeObserver = null;
                        closeActivePanel();
                        currentView = null;
                    }
                };
            },

            appendTransaction(transactions, _oldState, newState) {
                if (!transactions.some((tr) => tr.selectionSet || tr.docChanged)) {
                    return null;
                }
                const spans = collectAtomicMermaidSpans(newState.doc);
                return constrainSelectionToAtomicSpans(newState, spans);
            },

            props: {
                decorations(state) {
                    const decorations: Decoration[] = [];
                    const theme = getMermaidThemeMode();

                    state.doc.descendants((node, pos) => {
                        if (node.type.name !== "code_block") return true;
                        if (String(node.attrs.language ?? "").toLowerCase() !== "mermaid") return false;

                        const source = node.textContent;
                        const contentFrom = pos + 1;
                        const contentTo = pos + node.nodeSize - 1;
                        const nodeFrom = pos;
                        const nodeTo = pos + node.nodeSize;
                        const isReady = renderCache.has(getMermaidCacheKey(source, theme));
                        const isSelected =
                            !state.selection.empty &&
                            state.selection.from <= nodeFrom &&
                            state.selection.to >= nodeTo;

                        decorations.push(
                            Decoration.node(pos, nodeTo, {
                                class: "finch-mermaid-source-hidden",
                            }),
                        );

                        decorations.push(
                            Decoration.widget(
                                nodeTo,
                                () => createWidgetDOM(source, contentFrom, contentTo, isSelected),
                                {
                                    side: 1,
                                    // key 包含 theme、isReady、isSelected 和位置信息，状态变化时同步重建 widget
                                    key: `finch-mermaid-${theme}-${nodeTo}-${contentFrom}-${contentTo}-${source.length}-${isReady}-${isSelected}`,
                                },
                            ),
                        );

                        return false;
                    });

                    const spans = collectAtomicMermaidSpans(state.doc);
                    const selSet = buildAtomicSelectionDecorations(state, spans);
                    return DecorationSet.create(state.doc, [...decorations, ...selSet.find()]);
                },

                handleKeyDown(view, event) {
                    const spans = collectAtomicMermaidSpans(view.state.doc);
                    return handleAtomicKeyDown(view, event, spans);
                },

                handleDOMEvents: {
                    click(view, event) {
                        const spans = collectAtomicMermaidSpans(view.state.doc);
                        if (handleAtomicBlankClick(view, event, spans)) {
                            event.preventDefault();
                            event.stopPropagation();
                            return true;
                        }
                        if (!view.editable) return false;

                        // Shadow DOM 下，如果点中内部，target 会自动变成 host (container)
                        const target = (event.target as HTMLElement).closest("[data-finch-mermaid='true']") as HTMLElement | null;
                        if (!target) return false;

                        const from = Number(target.getAttribute("data-finch-mermaid-from"));
                        const to = Number(target.getAttribute("data-finch-mermaid-to"));
                        const source = target.getAttribute("data-finch-mermaid-source") ?? "";

                        if (Number.isNaN(from) || Number.isNaN(to)) return false;

                        closeActivePanel();

                        const handle = createMermaidEditorPanel(
                            source,
                            target,
                            translate,
                            isMac,
                            (newValue) => {
                                activePanel = null;
                                activePanelClose = null;
                                const { state, dispatch } = view;
                                const tr = state.tr.insertText(newValue, from, to);
                                dispatch(tr);
                                view.focus();
                                scheduleCaretVisibilitySync(view);
                            },
                            () => {
                                activePanel = null;
                                activePanelClose = null;
                                view.focus();
                            },
                        );

                        activePanel = handle.el;
                        activePanelClose = () => handle.close(false);

                        event.preventDefault();
                        event.stopPropagation();
                        return true;
                    },
                },
            },
        });
    });
}

export function openMermaidEditorAtRange(
    view: EditorView,
    anchor: HTMLElement,
    session: { from: number; to: number; source: string },
    options: MermaidPluginOptions = {},
): void {
    if (view.isDestroyed || !view.editable) return;
    const translate = options.t ?? cachedMermaidTranslate ?? ((key: string) => key);
    const isMac = typeof options.isMac === "boolean" ? options.isMac : Boolean(cachedMermaidIsMac);
    ensureMermaidStyleInjected();
    ensureMermaidInitialized();

    createMermaidEditorPanel(
        session.source,
        anchor,
        translate,
        isMac,
        (newValue) => {
            if (view.isDestroyed) return;
            const { state, dispatch } = view;
            dispatch(state.tr.insertText(newValue, session.from, session.to));
            view.focus();
        },
        () => {
            if (!view.isDestroyed) {
                view.focus();
            }
        },
    );
}
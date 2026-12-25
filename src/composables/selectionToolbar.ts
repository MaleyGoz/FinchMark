// src/composables/selectionToolBar.ts，替换 milkdown 自带的快捷格式工具栏
import { createApp, defineComponent, h, type Component } from "vue";
import type { Node as PmNode } from "@milkdown/kit/prose/model";
import { TextSelection } from "@milkdown/kit/prose/state";
import type { EditorView } from "@milkdown/kit/prose/view";
import { useToolbarActions, type ToolbarActionId } from "./toolbarActions";
import { getShortcutLabel, type ShortcutId } from "./shortcut";

export interface SelectionToolbarIconSet {
    bold: Component | string;
    italic: Component | string;
    strikethrough: Component | string;
    link: Component | string;
    inlineCode: Component | string;
    clearFormatting: Component | string;
}

type FormatItemId = Extract<
    ToolbarActionId,
    | "bold"
    | "italic"
    | "strikethrough"
    | "link"
    | "inlineCode"
    | "clearFormatting"
>;

interface SelectionFormatItem {
    id: FormatItemId;
    labelKey: string;
    fallbackLabel: string;
    shortcutId?: ShortcutId;
    hint?: string;
    markCandidates: string[];
    isToggleState: boolean;
}

const FORMAT_ITEMS: SelectionFormatItem[] = [
    {
        id: "bold",
        labelKey: "toolbar.bold",
        fallbackLabel: "加粗",
        shortcutId: "format-bold",
        markCandidates: ["strong", "bold"],
        isToggleState: true,
    },
    {
        id: "italic",
        labelKey: "toolbar.italic",
        fallbackLabel: "斜体",
        shortcutId: "format-italic",
        markCandidates: ["emphasis", "em", "italic"],
        isToggleState: true,
    },
    {
        id: "strikethrough",
        labelKey: "toolbar.strikethrough",
        fallbackLabel: "删除线",
        hint: "~~A~~",
        markCandidates: ["strike_through", "strikethrough", "strike"],
        isToggleState: true,
    },
    {
        id: "link",
        labelKey: "toolbar.link",
        fallbackLabel: "超链接",
        shortcutId: "format-link",
        markCandidates: ["link"],
        isToggleState: true,
    },
    {
        id: "inlineCode",
        labelKey: "toolbar.inlineCode",
        fallbackLabel: "行内代码",
        hint: "`code`",
        markCandidates: ["inlineCode", "code"],
        isToggleState: true,
    },
    {
        id: "clearFormatting",
        labelKey: "toolbar.clearFormatting",
        fallbackLabel: "清除格式",
        shortcutId: "format-clear",
        markCandidates: [],
        isToggleState: false,
    },
];

const FORMAT_TARGET_MARKS = FORMAT_ITEMS.filter(
    (item) => item.id !== "clearFormatting",
).flatMap((item) => item.markCandidates);

function getTipSecondaryText(item: SelectionFormatItem): string {
    if (item.shortcutId) {
        return getShortcutLabel(item.shortcutId);
    }
    return item.hint ?? "";
}

function renderIconIntoContainer(
    container: HTMLElement,
    iconSource: Component | string,
): () => void {
    container.innerHTML = "";
    container.style.display = "inline-flex";
    container.style.alignItems = "center";
    container.style.justifyContent = "center";
    container.style.width = "20px";
    container.style.height = "20px";
    container.style.lineHeight = "0";
    container.style.pointerEvents = "none";

    const normalizeSvgEl = (svg: SVGElement) => {
        svg.style.display = "block";
        svg.style.width = "20px";
        svg.style.height = "20px";
        svg.style.margin = "0";
        svg.style.flexShrink = "0";
    };

    if (typeof iconSource === "string") {
        const trimmed = iconSource.trim();
        if (trimmed.startsWith("<svg")) {
            container.innerHTML = trimmed;
            const svg = container.querySelector("svg");
            if (svg) normalizeSvgEl(svg);
        } else {
            const img = document.createElement("img");
            img.src = trimmed;
            img.alt = "";
            img.style.display = "block";
            img.style.width = "20px";
            img.style.height = "20px";
            img.style.objectFit = "contain";
            container.appendChild(img);
        }
        return () => {
            container.innerHTML = "";
        };
    }

    const mountNode = document.createElement("span");
    mountNode.style.display = "inline-flex";
    mountNode.style.alignItems = "center";
    mountNode.style.justifyContent = "center";
    mountNode.style.width = "20px";
    mountNode.style.height = "20px";
    mountNode.style.lineHeight = "0";
    container.appendChild(mountNode);

    const app = createApp(
        defineComponent({
            name: "SelectionToolbarIconHost",
            render() {
                return h(iconSource, {
                    style: {
                        display: "block",
                        width: "20px",
                        height: "20px",
                        margin: "0",
                        flexShrink: "0",
                    },
                });
            },
        }),
    );
    app.mount(mountNode);

    return () => {
        app.unmount();
        container.innerHTML = "";
    };
}

function isMarkActiveInView(view: EditorView, markNames: string[]): boolean {
    if (markNames.length === 0) return false;
    const { state } = view;
    const { selection, schema } = state;

    const markTypes = markNames
        .map((name) => schema.marks[name])
        .filter((m): m is NonNullable<typeof m> => Boolean(m));

    if (markTypes.length === 0) return false;

    if (!selection.empty && selection.from < selection.to) {
        let matched = false;
        state.doc.nodesBetween(selection.from, selection.to, (node) => {
            if (matched) return false;
            if (node.isInline && markTypes.some((mt) => mt.isInSet(node.marks))) {
                matched = true;
                return false;
            }
            return undefined;
        });
        return matched;
    }

    const storedMatch = state.storedMarks?.some((m) => markTypes.includes(m.type));
    if (storedMatch) return true;

    if (selection.$from.marks().some((m) => markTypes.includes(m.type))) {
        return true;
    }

    const pos = selection.from;
    const $pos = selection.$from;
    if (!$pos.parent.inlineContent) return false;

    let edgeMatched = false;
    state.doc.nodesBetween($pos.start(), $pos.end(), (node, nodePos) => {
        if (edgeMatched) return false;
        if (!node.isInline) return undefined;
        const hasMark = node.marks.some((m) => markTypes.includes(m.type));
        if (!hasMark) return undefined;

        const start = nodePos;
        const end = nodePos + node.nodeSize;
        if (pos >= start && pos <= end) {
            edgeMatched = true;
            return false;
        }
        return undefined;
    });

    return edgeMatched;
}

function isCursorInsideOrOnEdgeOfFormatMark(view: EditorView): boolean {
    const { state } = view;
    const { selection, schema, doc } = state;
    if (!selection.empty) return true;

    const markTypes = FORMAT_TARGET_MARKS.map((name) => schema.marks[name]).filter(
        (m): m is NonNullable<typeof m> => Boolean(m),
    );
    if (markTypes.length === 0) return false;

    const pos = selection.from;
    const $pos = selection.$from;

    if ($pos.marks().some((m) => markTypes.includes(m.type))) {
        return true;
    }

    if (!$pos.parent.inlineContent) return false;

    const blockStart = $pos.start();
    const blockEnd = $pos.end();
    let nearFormatMark = false;

    doc.nodesBetween(blockStart, blockEnd, (node, nodePos) => {
        if (nearFormatMark) return false;
        if (!node.isInline) return undefined;
        const hasTargetMark = node.marks.some((m) => markTypes.includes(m.type));
        if (!hasTargetMark) return undefined;

        const start = nodePos;
        const end = nodePos + node.nodeSize;
        if (pos >= start && pos <= end) {
            nearFormatMark = true;
            return false;
        }
        return undefined;
    });

    return nearFormatMark;
}

function isSelectionInsideTable(view: EditorView): boolean {
    const { selection } = view.state;
    const checkPos = (pos: number): boolean => {
        try {
            const $pos = view.state.doc.resolve(
                Math.max(0, Math.min(pos, view.state.doc.content.size)),
            );
            for (let d = $pos.depth; d > 0; d--) {
                if ($pos.node(d).type.name === "table") {
                    return true;
                }
            }
        } catch {
            // 忽略越界位置
        }
        return false;
    };

    return checkPos(selection.from) || checkPos(selection.to);
}

const BLOCK_NODE_TYPE_NAMES = new Set([
    "code_block",
    "hr",
    "horizontal_rule",
    "image",
]);

function isSpecialNonFormatNode(node: PmNode | null | undefined): boolean {
    if (!node) return false;
    const typeName = String(node.type?.name ?? "");
    if (BLOCK_NODE_TYPE_NAMES.has(typeName)) {
        return true;
    }
    if (typeName === "code_block") {
        const lang = String(node.attrs?.language ?? "").toLowerCase();
        if (lang === "mermaid" || lang === "math" || lang === "latex") {
            return true;
        }
    }
    return false;
}

function isSelectionInDisallowedBlockOrMedia(view: EditorView): boolean {
    const { state } = view;
    const { selection, doc } = state;

    // 整块/非文本选区（如选中图片、块级节点等）不弹出格式工具栏
    if (!(selection instanceof TextSelection)) {
        return true;
    }

    // 检查选区覆盖或经过的节点中是否包含代码块、分割线、图片、Mermaid、公式块等
    let hasDisallowedNode = false;
    const safeFrom = Math.max(0, Math.min(selection.from, doc.content.size));
    const safeTo = Math.max(safeFrom, Math.min(selection.to, doc.content.size));

    doc.nodesBetween(safeFrom, safeTo, (node) => {
        if (hasDisallowedNode) return false;
        if (isSpecialNonFormatNode(node)) {
            hasDisallowedNode = true;
            return false;
        }
        return undefined;
    });
    if (hasDisallowedNode) return true;

    // 检查起止点祖先节点链中是否落在块级代码块 / 图片块中
    const checkAncestors = (pos: number): boolean => {
        try {
            const $pos = doc.resolve(Math.max(0, Math.min(pos, doc.content.size)));
            for (let d = $pos.depth; d > 0; d--) {
                if (isSpecialNonFormatNode($pos.node(d))) {
                    return true;
                }
            }
        } catch {
            // 忽略越界位置
        }
        return false;
    };

    if (checkAncestors(safeFrom) || checkAncestors(safeTo)) {
        return true;
    }

    // 检查 DOM 焦点/选区是否落在图片容器、图注输入框、代码块、Mermaid 预览或块级公式上
    const activeEl =
        typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
    if (
        activeEl?.matches("input.caption-input") ||
        activeEl?.closest(".image-wrapper, .milkdown-code-block, [data-finch-mermaid='true'], .fm-math-block-node")
    ) {
        return true;
    }

    try {
        const domAtFrom = view.domAtPos(safeFrom)?.node as Node | null;
        const elFrom =
            domAtFrom instanceof HTMLElement ? domAtFrom : domAtFrom?.parentElement ?? null;
        if (
            elFrom?.closest(
                "input.caption-input, .image-wrapper, img, .milkdown-code-block, pre, [data-finch-mermaid='true'], .finch-mermaid-preview, .fm-math-block-node",
            )
        ) {
            return true;
        }
    } catch {
        // 忽略 DOM 映射异常
    }

    return false;
}

function shouldShowSelectionToolbar(
    view: EditorView | null,
    isReadonly = false,
): boolean {
    if (isReadonly) return false;
    if (!view || view.isDestroyed) return false;
    if (!view.editable) return false;
    const { selection } = view.state;
    if (selection.empty || selection.from >= selection.to) return false;
    if (isSelectionInDisallowedBlockOrMedia(view)) return false;
    return true;
}

export function attachSelectionToolBar(options: {
    rootEl: HTMLElement | null;
    getView: () => EditorView | null;
    icons: SelectionToolbarIconSet;
    translate?: (key: string) => string;
    isReadonly?: boolean | (() => boolean);
}): () => void {
    const {
        rootEl,
        getView,
        icons,
        translate,
        isReadonly,
    } = options;
    if (!rootEl) return () => { };

    const resolveReadonly = () =>
        typeof isReadonly === "function" ? Boolean(isReadonly()) : Boolean(isReadonly);

    const { runAction } = useToolbarActions();
    const cleanupCallbacks: Array<() => void> = [];
    let wiredToolbarEl: HTMLElement | null = null;
    let dismissedByOutsideClick = false;
    let isPointerDown = false;
    let isRebuilding = false;
    let toolbarObserver: MutationObserver | null = null;

    const buttonHoverMap = new WeakMap<HTMLButtonElement, boolean>();

    const isDarkTheme = () =>
        Boolean(
            document.documentElement.classList.contains("dark") ||
            document.body.classList.contains("dark") ||
            rootEl.closest(".dark"),
        );

    const applyToolbarThemeStyle = (toolbarEl: HTMLElement) => {
        const dark = isDarkTheme();
        toolbarEl.style.display = "inline-flex";
        toolbarEl.style.alignItems = "center";
        toolbarEl.style.gap = "4px";
        toolbarEl.style.padding = "4px 8px";
        toolbarEl.style.borderRadius = "10px";
        toolbarEl.style.backgroundColor = dark ? "var(--finch-bg-toolbar)" : "#ffffff";
        toolbarEl.style.border = "1px solid var(--finch-border-subtle)";
        toolbarEl.style.boxShadow = dark
            ? "0 10px 28px rgba(0, 0, 0, 0.48)"
            : "0 8px 24px rgba(0, 0, 0, 0.14)";
        toolbarEl.style.color = "var(--finch-text-main)";
    };

    const applyIconColorToButton = (btn: HTMLButtonElement, color: string) => {
        btn.style.color = color;
        const iconWrap = btn.querySelector<HTMLElement>(".milkdown-icon");
        if (iconWrap) {
            iconWrap.style.color = color;
        }
        const shapes = btn.querySelectorAll<SVGElement>(
            "svg, svg path, svg circle, svg rect, svg line, svg polygon, svg polyline, svg ellipse, svg g",
        );
        shapes.forEach((el) => {
            if (el.tagName.toLowerCase() === "svg") {
                el.style.color = color;
                return;
            }
            const strokeAttr = el.getAttribute("stroke");
            if (strokeAttr && strokeAttr !== "none") {
                el.setAttribute("stroke", "currentColor");
                el.style.stroke = "currentColor";
            }
            const fillAttr = el.getAttribute("fill");
            if (fillAttr && fillAttr !== "none") {
                el.setAttribute("fill", "currentColor");
                el.style.fill = "currentColor";
            }
        });
    };

    const syncButtonVisualState = (
        btn: HTMLButtonElement,
        active: boolean,
        hovered: boolean,
    ) => {
        btn.classList.toggle("active", active);
        const dark = isDarkTheme();
        const activeIconColor = dark ? "#ffffff" : "#111827";
        const hoverIconColor = dark ? "#ffffff" : "#111827";
        const idleIconColor = "var(--finch-text-secondary)";

        let targetColor = idleIconColor;
        if (active) {
            btn.style.backgroundColor = dark
                ? "rgba(255, 255, 255, 0.12)"
                : "rgba(107, 114, 128, 0.16)";
            targetColor = activeIconColor;
        } else if (hovered) {
            btn.style.backgroundColor = dark
                ? "rgba(255, 255, 255, 0.08)"
                : "rgba(107, 114, 128, 0.1)";
            targetColor = hoverIconColor;
        } else {
            btn.style.backgroundColor = "transparent";
            targetColor = idleIconColor;
        }

        btn.style.setProperty("color", targetColor, "important");

        const iconWrap = btn.querySelector<HTMLElement>(".milkdown-icon");
        if (iconWrap) {
            iconWrap.style.setProperty("color", targetColor, "important");
        }

        const mountSpan = btn.querySelector<HTMLElement>(".milkdown-icon > span");
        if (mountSpan) {
            mountSpan.style.setProperty("color", targetColor, "important");
        }

        const svgEls = btn.querySelectorAll<SVGElement>("svg");
        svgEls.forEach((svg) => {
            svg.style.setProperty("color", targetColor, "important");
            if (active || hovered) {
                svg.style.setProperty("fill", targetColor, "important");
            } else {
                svg.style.removeProperty("fill");
            }

            const shapes = svg.querySelectorAll<SVGElement>(
                "path, circle, rect, line, polygon, polyline, ellipse, g",
            );
            shapes.forEach((el) => {
                if (active || hovered) {
                    el.style.setProperty("color", targetColor, "important");
                    if (el.getAttribute("fill") !== "none") {
                        el.style.setProperty("fill", "currentColor", "important");
                    }
                    if (el.getAttribute("stroke") && el.getAttribute("stroke") !== "none") {
                        el.style.setProperty("stroke", "currentColor", "important");
                    }
                } else {
                    el.style.removeProperty("color");
                    el.style.removeProperty("fill");
                    el.style.removeProperty("stroke");
                }
            });
        });
    };

    const syncActiveStates = (toolbarEl: HTMLElement) => {
        const view = getView();
        const buttons = Array.from(
            toolbarEl.querySelectorAll<HTMLButtonElement>("button.toolbar-item"),
        );

        for (const btn of buttons) {
            const itemId = btn.dataset.toolbarItem as FormatItemId | undefined;
            const spec = FORMAT_ITEMS.find((f) => f.id === itemId);
            const hovered = Boolean(buttonHoverMap.get(btn));
            if (!spec || !spec.isToggleState) {
                syncButtonVisualState(btn, false, hovered);
                continue;
            }
            const active = view
                ? isMarkActiveInView(view, spec.markCandidates)
                : false;
            syncButtonVisualState(btn, active, hovered);
        }
    };

    const repositionToolbarToSelection = (toolbarEl: HTMLElement) => {
        const view = getView();
        if (!view || view.isDestroyed) return;

        const { from, to } = view.state.selection;
        const startCoords = view.coordsAtPos(from);
        const endCoords = from === to ? startCoords : view.coordsAtPos(to);

        const targetLeft = (startCoords.left + endCoords.right) / 2;
        const targetTop = Math.min(startCoords.top, endCoords.top);
        const targetBottom = Math.max(startCoords.bottom, endCoords.bottom);
        const inTable = isSelectionInsideTable(view);

        const parentEl =
            (toolbarEl.offsetParent as HTMLElement | null) ?? document.body;
        const parentRect = parentEl.getBoundingClientRect();
        const toolbarRect = toolbarEl.getBoundingClientRect();
        const toolbarW = toolbarRect.width || toolbarEl.offsetWidth || 240;
        const toolbarH = toolbarRect.height || toolbarEl.offsetHeight || 40;

        const offsetX =
            parentEl === document.body
                ? window.scrollX
                : parentEl.scrollLeft - parentRect.left;
        const offsetY =
            parentEl === document.body
                ? window.scrollY
                : parentEl.scrollTop - parentRect.top;

        const gap = 8;
        const margin = 8;

        let left = targetLeft - toolbarW / 2 + offsetX;
        let top: number;

        if (inTable) {
            // 表格内划选优先放下方，避免遮挡表格上方工具栏；下方空间不足时再翻到上方
            const belowViewportTop = targetBottom + gap;
            const aboveViewportTop = targetTop - toolbarH - gap;
            if (
                belowViewportTop + toolbarH <= window.innerHeight - margin ||
                aboveViewportTop < margin
            ) {
                top = belowViewportTop + offsetY;
            } else {
                top = aboveViewportTop + offsetY;
            }
        } else {
            top = targetTop - toolbarH - gap + offsetY;
            if (targetTop - toolbarH - gap < margin) {
                top = targetBottom + gap + offsetY;
            }
        }

        const maxLeft =
            (parentEl === document.body
                ? window.innerWidth + window.scrollX
                : parentEl.scrollLeft + parentEl.clientWidth) -
            toolbarW -
            margin;
        const minLeft =
            parentEl === document.body
                ? window.scrollX + margin
                : parentEl.scrollLeft + margin;

        left = Math.max(minLeft, Math.min(left, maxLeft));

        toolbarEl.style.position = "absolute";
        toolbarEl.style.left = `${left}px`;
        toolbarEl.style.top = `${top}px`;
    };

    const syncToolbarVisibility = (toolbarEl: HTMLElement) => {
        const view = getView();
        const readonly = resolveReadonly() || Boolean(view && !view.editable);
        const allowed =
            !isPointerDown &&
            !readonly &&
            !dismissedByOutsideClick &&
            shouldShowSelectionToolbar(view, readonly);
        toolbarEl.dataset.show = allowed ? "true" : "false";
        toolbarEl.style.display = allowed ? "inline-flex" : "none";
        if (allowed) {
            applyToolbarThemeStyle(toolbarEl);
            syncActiveStates(toolbarEl);
            requestAnimationFrame(() => {
                if (toolbarEl.isConnected && toolbarEl.dataset.show === "true") {
                    repositionToolbarToSelection(toolbarEl);
                }
            });
        }
    };

    const rebuildToolbarButtons = (toolbarEl: HTMLElement) => {
        while (cleanupCallbacks.length > 0) {
            cleanupCallbacks.pop()?.();
        }

        toolbarEl.innerHTML = "";
        toolbarEl.classList.add("finch-selection-toolbar");
        applyToolbarThemeStyle(toolbarEl);

        const tipEl = document.createElement("div");
        tipEl.className =
            "fixed z-[9999] hidden items-baseline justify-between gap-4 px-2.5 py-1.5 text-xs rounded-lg shadow-lg border pointer-events-none bg-popover border-popover-border text-text-main select-none";
        document.body.appendChild(tipEl);

        let tipTimer: ReturnType<typeof setTimeout> | null = null;

        const hideTip = () => {
            if (tipTimer !== null) {
                clearTimeout(tipTimer);
                tipTimer = null;
            }
            tipEl.style.display = "none";
        };

        const showTipForButton = (
            targetBtn: HTMLButtonElement,
            labelText: string,
            secondaryText: string,
            isShortcut: boolean,
        ) => {
            hideTip();
            tipTimer = setTimeout(() => {
                if (!targetBtn.isConnected) return;
                tipEl.innerHTML = "";

                const nameSpan = document.createElement("span");
                nameSpan.className =
                    "whitespace-nowrap leading-none font-medium text-gray-600 dark:text-white";
                nameSpan.textContent = labelText;
                tipEl.appendChild(nameSpan);

                if (secondaryText) {
                    const keySpan = document.createElement("span");
                    keySpan.className = isShortcut
                        ? "finch-shortcut text-text-muted font-mono text-xs shrink-0 leading-none"
                        : "text-text-muted font-mono text-xs shrink-0 leading-none";
                    keySpan.textContent = secondaryText;
                    tipEl.appendChild(keySpan);
                }

                tipEl.style.display = "flex";
                tipEl.style.left = "0px";
                tipEl.style.top = "0px";

                const btnRect = targetBtn.getBoundingClientRect();
                const tipRect = tipEl.getBoundingClientRect();
                const margin = 8;

                let left = btnRect.left + btnRect.width / 2 - tipRect.width / 2;
                let top = btnRect.top - tipRect.height - 8;
                if (top < margin) {
                    top = btnRect.bottom + 8;
                }

                left = Math.max(
                    margin,
                    Math.min(left, window.innerWidth - tipRect.width - margin),
                );
                top = Math.max(
                    margin,
                    Math.min(top, window.innerHeight - tipRect.height - margin),
                );

                tipEl.style.left = `${left}px`;
                tipEl.style.top = `${top}px`;
            }, 400);
        };

        cleanupCallbacks.push(() => {
            hideTip();
            tipEl.remove();
        });

        FORMAT_ITEMS.forEach((spec, index) => {
            if (index === 5) {
                const divider = document.createElement("div");
                divider.className = "divider finch-selection-divider";
                toolbarEl.appendChild(divider);
            }

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "toolbar-item finch-selection-item";
            btn.dataset.toolbarItem = spec.id;
            buttonHoverMap.set(btn, false);

            const translated = translate ? translate(spec.labelKey) : "";
            const label =
                translated && translated !== spec.labelKey
                    ? translated
                    : spec.fallbackLabel;
            const secondaryText = getTipSecondaryText(spec);
            btn.setAttribute(
                "aria-label",
                secondaryText ? `${label} (${secondaryText})` : label,
            );

            const iconWrap = document.createElement("span");
            iconWrap.className = "milkdown-icon finch-selection-icon";

            const unmountIcon = renderIconIntoContainer(iconWrap, icons[spec.id]);
            cleanupCallbacks.push(unmountIcon);

            const preventBlur = (e: Event) => {
                e.preventDefault();
                e.stopPropagation();
                hideTip();
            };
            btn.addEventListener("pointerdown", preventBlur);
            btn.addEventListener("mousedown", preventBlur);

            const isSpecActive = () => {
                const view = getView();
                return spec.isToggleState && view
                    ? isMarkActiveInView(view, spec.markCandidates)
                    : false;
            };

            const onEnter = () => {
                buttonHoverMap.set(btn, true);
                syncButtonVisualState(btn, isSpecActive(), true);
                showTipForButton(
                    btn,
                    label,
                    secondaryText,
                    Boolean(spec.shortcutId),
                );
            };
            const onLeave = () => {
                buttonHoverMap.set(btn, false);
                syncButtonVisualState(btn, isSpecActive(), false);
                hideTip();
            };
            btn.addEventListener("mouseenter", onEnter);
            btn.addEventListener("mouseleave", onLeave);

            const handleClick = (e: MouseEvent) => {
                e.preventDefault();
                e.stopPropagation();
                hideTip();
                void runAction(spec.id, { closeMenus: true });
                requestAnimationFrame(() => {
                    if (toolbarEl.isConnected) {
                        syncActiveStates(toolbarEl);
                    }
                });
            };
            btn.addEventListener("click", handleClick);

            cleanupCallbacks.push(() => {
                btn.removeEventListener("pointerdown", preventBlur);
                btn.removeEventListener("mousedown", preventBlur);
                btn.removeEventListener("mouseenter", onEnter);
                btn.removeEventListener("mouseleave", onLeave);
                btn.removeEventListener("click", handleClick);
            });

            btn.appendChild(iconWrap);
            toolbarEl.appendChild(btn);
        });

        syncActiveStates(toolbarEl);
    };

    const observeSpecificToolbar = (toolbarEl: HTMLElement) => {
        toolbarObserver?.disconnect();
        toolbarObserver = new MutationObserver((mutations) => {
            if (isRebuilding) return;
            const onlyDataShowChanged = mutations.every(
                (m) => m.type === "attributes" && m.attributeName === "data-show",
            );
            if (onlyDataShowChanged) {
                syncActiveStates(toolbarEl);
                return;
            }
            const btnCount = toolbarEl.querySelectorAll("button.toolbar-item").length;
            if (btnCount !== FORMAT_ITEMS.length) {
                ensureToolbarHooked();
            } else {
                syncActiveStates(toolbarEl);
            }
        });
        toolbarObserver.observe(toolbarEl, {
            childList: true,
            attributes: true,
            attributeFilter: ["data-show"],
        });
    };

    const ensureToolbarHooked = () => {
        if (isRebuilding) return;
        const toolbarEl =
            rootEl.querySelector<HTMLElement>(".milkdown-toolbar") ??
            document.querySelector<HTMLElement>(".milkdown-toolbar");

        if (!toolbarEl) return;

        const currentButtons = toolbarEl.querySelectorAll("button.toolbar-item");
        if (
            wiredToolbarEl === toolbarEl &&
            currentButtons.length === FORMAT_ITEMS.length
        ) {
            syncToolbarVisibility(toolbarEl);
            return;
        }

        isRebuilding = true;
        try {
            wiredToolbarEl = toolbarEl;
            rebuildToolbarButtons(toolbarEl);
            observeSpecificToolbar(toolbarEl);
            syncToolbarVisibility(toolbarEl);
            observer.disconnect();
        } finally {
            queueMicrotask(() => {
                isRebuilding = false;
            });
        }
    };

    const observer = new MutationObserver(() => {
        if (isRebuilding) return;
        ensureToolbarHooked();
    });

    observer.observe(rootEl, {
        childList: true,
        subtree: true,
    });

    const handleSelectionChange = () => {
        dismissedByOutsideClick = false;
        if (wiredToolbarEl && wiredToolbarEl.isConnected) {
            syncToolbarVisibility(wiredToolbarEl);
        }
    };

    const handlePointerDownCapture = (event: PointerEvent) => {
        isPointerDown = true;
        if (!wiredToolbarEl || !wiredToolbarEl.isConnected) return;
        const target = event.target as Node | null;
        if (target && wiredToolbarEl.contains(target)) return;

        dismissedByOutsideClick = true;
        wiredToolbarEl.dataset.show = "false";
        wiredToolbarEl.style.display = "none";
    };

    const handlePointerRelease = () => {
        if (!isPointerDown) return;
        isPointerDown = false;
        if (wiredToolbarEl && wiredToolbarEl.isConnected) {
            syncToolbarVisibility(wiredToolbarEl);
        }
    };

    document.addEventListener("selectionchange", handleSelectionChange);
    document.addEventListener("pointerdown", handlePointerDownCapture, true);
    document.addEventListener("pointerup", handlePointerRelease, true);
    document.addEventListener("pointercancel", handlePointerRelease, true);
    window.addEventListener("blur", handlePointerRelease);
    ensureToolbarHooked();

    return () => {
        observer.disconnect();
        toolbarObserver?.disconnect();
        toolbarObserver = null;
        document.removeEventListener("selectionchange", handleSelectionChange);
        document.removeEventListener("pointerdown", handlePointerDownCapture, true);
        document.removeEventListener("pointerup", handlePointerRelease, true);
        document.removeEventListener("pointercancel", handlePointerRelease, true);
        window.removeEventListener("blur", handlePointerRelease);
        while (cleanupCallbacks.length > 0) {
            cleanupCallbacks.pop()?.();
        }
        wiredToolbarEl = null;
    };
}
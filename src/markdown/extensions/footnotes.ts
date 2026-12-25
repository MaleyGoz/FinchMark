// src/markdown/extensions/footnotes.ts
import { $prose } from "@milkdown/kit/utils";
import { Plugin, PluginKey } from "@milkdown/kit/prose/state";

export interface FootnotesPluginOptions {
    highlightDurationMs?: number;
}

const STYLE_ID = "finch-fn-final-style";
const DYNAMIC_BACK_STYLE_ID = "finch-fn-dynamic-back-style";
const HIGHLIGHT_CLASS = "finch-fn-flash";
const PLUGIN_KEY = new PluginKey("finch-fn-final-plugin");

function ensureStyle(): void {
    if (typeof document === "undefined") return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        /* 正文脚注引用 [^label]：无下划线，不影响普通超链接 */
        .ProseMirror sup[data-type="footnote_reference"],
        .ProseMirror sup[data-type="footnote_reference"]:hover {
            display: inline !important;
            margin: 0 2px !important;
            padding: 0 2px !important;
            font-size: 0.75em !important;
            line-height: 1 !important;
            vertical-align: super !important;
            color: #0db3db !important;
            text-decoration: none !important;
            cursor: pointer !important;
            user-select: none !important;
        }

        /* 正文脚注引用统一显示为 [label] 形态（仅视觉，不改 DOM 内容） */
        .ProseMirror sup[data-type="footnote_reference"]::before {
            content: "[";
        }

        .ProseMirror sup[data-type="footnote_reference"]::after {
            content: "]";
        }

        /* 脚注定义 [^label]: 渲染为单行 [label]: 内容 ↩（纯 CSS，不修改 DOM） */
        .ProseMirror dl[data-type="footnote_definition"] {
            display: block !important;
            margin: 6px 0 !important;
            padding: 2px 4px !important;
            font-size: 14px !important;
            line-height: 1.65 !important;
            opacity: 0.9 !important;
        }

        .ProseMirror dl[data-type="footnote_definition"],
        .ProseMirror dl[data-type="footnote_definition"] > dd,
        .ProseMirror dl[data-type="footnote_definition"] > dd > p {
            font-size: 14px !important;
        }

        .ProseMirror dl[data-type="footnote_definition"][data-label]::before {
            content: "[" attr(data-label) "]: ";
            font-weight: 600;
            user-select: none;
            unicode-bidi: isolate;
        }

        .ProseMirror dl[dir="rtl"][data-type="footnote_definition"][data-label]::before {
            direction: rtl;
        }

        .ProseMirror dl[data-type="footnote_definition"] > dt {
            display: none !important;
        }

        .ProseMirror dl[data-type="footnote_definition"] > dd {
            display: inline !important;
            margin: 0 !important;
            padding: 0 !important;
        }

        .ProseMirror dl[data-type="footnote_definition"] > dd > p {
            display: inline !important;
            margin: 0 !important;
            padding: 0 !important;
        }

        .ProseMirror dl[data-type="footnote_definition"] > dd::after,
        .ProseMirror dl[data-type="footnote_definition"] > dd:hover::after {
            content: " ↩";
            color: #0db3db;
            font-size: 0.9em;
            margin-inline-start: 4px;
            text-decoration: none !important;
            cursor: pointer;
            user-select: none;
            direction: ltr;
            unicode-bidi: isolate;
        }

        .ProseMirror .${HIGHLIGHT_CLASS} {
            background-color: rgba(13, 179, 219, 0.24) !important;
            border-radius: 4px !important;
        }

        /* 悬停在包含连续 3 个及以上脚注引用的块/区域上时，隐藏块级新建/拖拽手柄 */
        .milkdown:has(.ProseMirror :has(> sup[data-type="footnote_reference"] + sup[data-type="footnote_reference"] + sup[data-type="footnote_reference"]):hover)
            > .milkdown-block-handle,
        .milkdown:has(.ProseMirror sup[data-type="footnote_reference"] + sup[data-type="footnote_reference"] + sup[data-type="footnote_reference"]:hover)
            > .milkdown-block-handle {
            opacity: 0 !important;
            pointer-events: none !important;
            transition: none !important;
        }
    `;
    document.head.appendChild(style);
}

function syncMultiRefStyle(refCountByLabel: Map<string, number>, maxButtons = 12): void {
    if (typeof document === "undefined") return;

    const rules: string[] = [];
    for (const [label, rawCount] of refCountByLabel.entries()) {
        if (rawCount < 2) continue;
        const n = Math.min(rawCount, maxButtons);
        const escaped = label.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        const seq = Array.from({ length: n }, (_, idx) => `"↩${idx + 1}\u00A0\u00A0"`).join(" ");
        rules.push(
            `.ProseMirror dl[data-type="footnote_definition"][data-label="${escaped}"] > dd::after,
             .ProseMirror dl[data-type="footnote_definition"][data-label="${escaped}"] > dd:hover::after {
                 content: ${seq} !important;
                 margin-inline-start: 16px !important;
                 letter-spacing: 0.5px !important;
                 direction: ltr;
                 unicode-bidi: isolate;
             }`,
        );
    }

    let style = document.getElementById(DYNAMIC_BACK_STYLE_ID) as HTMLStyleElement | null;
    if (rules.length === 0) {
        if (style) style.textContent = "";
        return;
    }

    if (!style) {
        style = document.createElement("style");
        style.id = DYNAMIC_BACK_STYLE_ID;
        document.head.appendChild(style);
    }
    style.textContent = rules.join("\n");
}

function findScrollContainer(el: HTMLElement): HTMLElement | null {
    let cur: HTMLElement | null = el.parentElement;
    while (cur && cur !== document.body && cur !== document.documentElement) {
        const cs = window.getComputedStyle(cur);
        if (
            (cs.overflowY === "auto" || cs.overflowY === "scroll" || cs.overflowY === "overlay") &&
            cur.scrollHeight > cur.clientHeight + 2
        ) {
            return cur;
        }
        cur = cur.parentElement;
    }
    return null;
}

function scrollAndFlash(
    el: HTMLElement,
    durationMs: number,
    flash: { timer: number | null; el: HTMLElement | null },
): void {
    const scroller = findScrollContainer(el);
    if (scroller) {
        const sRect = scroller.getBoundingClientRect();
        const eRect = el.getBoundingClientRect();
        const top = scroller.scrollTop + (eRect.top - sRect.top) - sRect.height * 0.35;
        scroller.scrollTo({
            top: Math.max(0, top),
            behavior: "smooth",
        });
    } else {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    if (flash.timer !== null) {
        window.clearTimeout(flash.timer);
        flash.timer = null;
    }
    if (flash.el) {
        flash.el.classList.remove(HIGHLIGHT_CLASS);
        flash.el = null;
    }

    el.classList.add(HIGHLIGHT_CLASS);
    flash.el = el;
    flash.timer = window.setTimeout(() => {
        if (flash.el) {
            flash.el.classList.remove(HIGHLIGHT_CLASS);
            flash.el = null;
        }
        flash.timer = null;
    }, durationMs);
}

function getDefinitionLabel(defEl: HTMLElement): string {
    return (
        defEl.getAttribute("data-label") ??
        defEl.querySelector("dt")?.textContent ??
        ""
    ).trim();
}

function findDefinitionByLabel(pm: HTMLElement, label: string): HTMLElement | null {
    const escaped = label.replace(/"/g, '\\"');
    const direct = pm.querySelector(
        `dl[data-type="footnote_definition"][data-label="${escaped}"]`,
    ) as HTMLElement | null;
    if (direct) return direct;

    const defs = Array.from(
        pm.querySelectorAll('dl[data-type="footnote_definition"]'),
    ) as HTMLElement[];
    return defs.find((d) => getDefinitionLabel(d) === label) ?? null;
}

function getValidBodyRefsByLabel(pm: HTMLElement): Map<string, HTMLElement[]> {
    const map = new Map<string, HTMLElement[]>();
    const refs = Array.from(
        pm.querySelectorAll('sup[data-type="footnote_reference"]'),
    ) as HTMLElement[];

    for (const ref of refs) {
        if (ref.closest('pre, code, dl[data-type="footnote_definition"]')) continue;
        const label = (ref.getAttribute("data-label") ?? ref.textContent ?? "").trim();
        if (!label) continue;
        const list = map.get(label) ?? [];
        list.push(ref);
        map.set(label, list);
    }
    return map;
}

/**
 * 仅当点击落在定义段落末尾返回符号附近时返回对应引用索引（0 起始）；
 * 点击定义正文其他位置返回 null，以保证正常光标定位、划选与编辑。
 */
function resolveBackButtonIndex(
    ev: MouseEvent,
    defEl: HTMLElement,
    refCount: number,
): number | null {
    if (refCount <= 0) return null;

    const targetNode = (defEl.querySelector("dd > p") ??
        defEl.querySelector("dd") ??
        defEl) as HTMLElement;

    const range = document.createRange();
    range.selectNodeContents(targetNode);
    range.collapse(false);
    const endRect = range.getBoundingClientRect();
    range.detach();

    const fallbackRect = targetNode.getBoundingClientRect();
    const right = endRect.width > 0 || endRect.height > 0 ? endRect.right : fallbackRect.right;
    const top = endRect.width > 0 || endRect.height > 0 ? endRect.top : fallbackRect.bottom - 24;
    const bottom =
        endRect.width > 0 || endRect.height > 0 ? endRect.bottom : fallbackRect.bottom;

    if (ev.clientY < top - 8 || ev.clientY > bottom + 8) {
        return null;
    }

    if (refCount === 1) {
        return ev.clientX >= right - 6 && ev.clientX <= right + 30 ? 0 : null;
    }

    const startX = right + 2;
    const stepWidth = 30;
    for (let i = 0; i < refCount; i++) {
        const left = startX + i * stepWidth;
        const maxRight = left + stepWidth;
        if (ev.clientX >= left && ev.clientX <= maxRight) {
            return i;
        }
    }
    return null;
}

export function createFootnotesPlugin(options: FootnotesPluginOptions = {}) {
    const durationMs = options.highlightDurationMs ?? 1200;
    ensureStyle();

    return $prose(() => {
        const flash = { timer: null as number | null, el: null as HTMLElement | null };
        const lastJumpIndexByLabel = new Map<string, number>();
        let refreshTimer: number | null = null;

        const refreshMultiRefStyles = () => {
            const pm = document.querySelector(".ProseMirror") as HTMLElement | null;
            if (!pm) return;
            const refsByLabel = getValidBodyRefsByLabel(pm);
            const countMap = new Map<string, number>();
            for (const [label, list] of refsByLabel.entries()) {
                countMap.set(label, list.length);
            }
            syncMultiRefStyle(countMap);
        };

        const scheduleRefresh = () => {
            if (typeof window === "undefined") return;
            if (refreshTimer !== null) {
                window.clearTimeout(refreshTimer);
            }
            refreshTimer = window.setTimeout(() => {
                refreshTimer = null;
                refreshMultiRefStyles();
            }, 120);
        };

        const handleMouseDown = (ev: MouseEvent) => {
            if (ev.button !== 0) return;
            const pm = document.querySelector(".ProseMirror") as HTMLElement | null;
            if (!pm) return;

            const rawTarget = ev.target instanceof Element ? ev.target : null;
            if (!rawTarget || !pm.contains(rawTarget)) return;

            // 1. 点击正文脚注引用 [^label] -> 跳到底部对应定义
            const refEl = rawTarget.closest(
                'sup[data-type="footnote_reference"]',
            ) as HTMLElement | null;
            if (refEl) {
                if (refEl.closest('pre, code, dl[data-type="footnote_definition"]')) return;
                const label = (
                    refEl.getAttribute("data-label") ??
                    refEl.textContent ??
                    ""
                ).trim();
                if (!label) return;

                const allSameRefs = (getValidBodyRefsByLabel(pm).get(label) ?? []);
                const clickedIdx = Math.max(0, allSameRefs.indexOf(refEl));
                lastJumpIndexByLabel.set(label, clickedIdx);

                const defEl = findDefinitionByLabel(pm, label);
                if (defEl) {
                    ev.preventDefault();
                    ev.stopImmediatePropagation();
                    scrollAndFlash(defEl, durationMs, flash);
                }
                return;
            }

            // 2. 仅点击定义末尾返回按钮（单个 ↩ 或多个 ↩1 ↩2 ...）-> 跳回正文对应引用
            const defEl = rawTarget.closest(
                'dl[data-type="footnote_definition"]',
            ) as HTMLElement | null;
            if (defEl && !defEl.closest("pre, code")) {
                const label = getDefinitionLabel(defEl);
                if (!label) return;

                const matchingRefs = getValidBodyRefsByLabel(pm).get(label) ?? [];
                if (matchingRefs.length === 0) return;

                const clickedIdx = resolveBackButtonIndex(ev, defEl, matchingRefs.length);
                if (clickedIdx === null) return;

                const targetRef = matchingRefs[clickedIdx];
                if (targetRef) {
                    ev.preventDefault();
                    ev.stopImmediatePropagation();
                    lastJumpIndexByLabel.set(label, (clickedIdx + 1) % matchingRefs.length);
                    scrollAndFlash(targetRef, durationMs, flash);
                }
            }
        };

        document.addEventListener("mousedown", handleMouseDown, true);
        scheduleRefresh();

        return new Plugin({
            key: PLUGIN_KEY,
            view() {
                return {
                    update() {
                        scheduleRefresh();
                    },
                    destroy() {
                        if (refreshTimer !== null) {
                            window.clearTimeout(refreshTimer);
                            refreshTimer = null;
                        }
                        if (flash.timer !== null) {
                            window.clearTimeout(flash.timer);
                            flash.timer = null;
                        }
                        if (flash.el) {
                            flash.el.classList.remove(HIGHLIGHT_CLASS);
                            flash.el = null;
                        }
                        document.removeEventListener("mousedown", handleMouseDown, true);
                    },
                };
            },
        });
    });
}
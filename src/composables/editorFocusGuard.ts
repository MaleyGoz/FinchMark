// src/composables/editorFocusGuard.ts — 轻量焦点护卫（非抢占焦点 + 窗口切回安全回焦）

import type { Directive } from "vue";

export type ActiveEditorKind = "markdown" | "source";
export type RefocusCallback = () => void | Promise<void>;

const refocusCallbacks: Record<ActiveEditorKind, RefocusCallback | null> = {
    markdown: null,
    source: null,
};

let activeEditorKind: ActiveEditorKind = "markdown";
let windowFocusListenerInstalled = false;

const EDITABLE_SELECTOR =
    'input, textarea, select, [contenteditable="true"], [contenteditable=""]';

function isEditableElement(el: EventTarget | null): boolean {
    if (!(el instanceof Element)) return false;
    return Boolean(el.closest(EDITABLE_SELECTOR));
}

/**
 * 编辑器登记自己的“安全回焦”回调（内部按标签已记录的 visibleCursorOffset 与滚动位置恢复）
 */
export function registerEditorRefocusCallback(
    kind: ActiveEditorKind,
    callback: RefocusCallback | null,
): void {
    refocusCallbacks[kind] = callback;
}

/**
 * 同步当前激活的编辑器视图类型
 */
export function setActiveEditorKind(kind: ActiveEditorKind): void {
    activeEditorKind = kind;
}

/**
 * 获取当前激活的编辑器视图类型
 */
export function getActiveEditorKind(): ActiveEditorKind {
    return activeEditorKind;
}


/**
 * 触发当前激活编辑器的回焦回调
 */
export function triggerActiveEditorRefocus(): void {
    const cb = refocusCallbacks[activeEditorKind];
    if (cb) {
        void cb();
    }
}

/**
 * 非输入控件按下鼠标时阻止抢占焦点
 */
export function preventFocusSteal(event: Event): void {
    if (isEditableElement(event.target)) return;
    event.preventDefault();
}

/**
 * 安装全局窗口获得焦点监听：切回窗口且不在输入控件中时，交由当前活跃编辑器安全回焦
 */
export function installWindowFocusGuard(): void {
    if (windowFocusListenerInstalled || typeof window === "undefined") return;
    windowFocusListenerInstalled = true;

    window.addEventListener("focus", () => {
        requestAnimationFrame(() => {
            if (isEditableElement(document.activeElement)) return;
            triggerActiveEditorRefocus();
        });
    });
}

/**
 * 指令 v-no-focus-steal：挂载在普通按钮上，点击时不抢走编辑器焦点
 */
export const vNoFocusSteal: Directive<HTMLElement> = {
    mounted(el) {
        el.addEventListener("mousedown", preventFocusSteal, { passive: false });
    },
    unmounted(el) {
        el.removeEventListener("mousedown", preventFocusSteal);
    },
};
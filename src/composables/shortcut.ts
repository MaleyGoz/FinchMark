// src/composables/shortcut.ts

// ==========================================
// 1. 平台识别
// ==========================================

import { useSettingsStore } from "../stores/settings";
import { useDocumentStore } from "../stores/document";
import { useToolbarActions, type ToolbarActionId } from "./toolbarActions";
import { getActiveEditorKind } from "./editorFocusGuard";
import { exportCurrentDocToPdf } from "../export";

export const isMacOS = () => useSettingsStore().isMac;

export const primaryModifier = () =>
    useSettingsStore().isMac ? "meta" : "ctrl";

// ==========================================
// 2. 快捷键类型
// ==========================================

export interface ShortcutOptions {
    key: string;
    primary?: boolean;
    ctrl?: boolean;
    meta?: boolean;
    shift?: boolean;
    alt?: boolean;
    allowInInput?: boolean;
}

type ShortcutHandler = (event: KeyboardEvent) => void;

interface ShortcutBinding {
    options: ShortcutOptions;
    handler: ShortcutHandler;
}

const globalShortcuts = new Map<string, ShortcutBinding>();
const editorShortcuts = new Map<string, ShortcutBinding>();

// ==========================================
// 2.5 快捷键元数据表（唯一真相源）
// ==========================================

export type ShortcutCategory = "global" | "table";

export interface ShortcutMeta {
    category: ShortcutCategory;
    options: ShortcutOptions;
    /** macOS 专用 options（如替换在 macOS 是 Cmd+Option+F） */
    macOptions?: ShortcutOptions;
    labelWin: string;
    labelMac: string;
}

export const SHORTCUTS = {
    // ---------- 文件与标签 ----------
    "open-document": {
        category: "global",
        options: { key: "o", primary: true, allowInInput: true },
        labelWin: "Ctrl+O",
        labelMac: "⌘O",
    },
    "save-active-document": {
        category: "global",
        options: { key: "s", primary: true, allowInInput: true },
        labelWin: "Ctrl+S",
        labelMac: "⌘S",
    },
    "save-active-document-as": {
        category: "global",
        options: { key: "s", primary: true, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+S",
        labelMac: "⇧⌘S",
    },
    "create-new-tab": {
        category: "global",
        options: { key: "t", primary: true, allowInInput: true },
        labelWin: "Ctrl+T",
        labelMac: "⌘T",
    },
    "restore-closed-tab": {
        category: "global",
        options: { key: "t", primary: true, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+T",
        labelMac: "⇧⌘T",
    },
    "rename-active-tab": {
        category: "global",
        options: { key: "F2", allowInInput: false },
        labelWin: "F2",
        labelMac: "F2",
    },
    "close-active-tab": {
        category: "global",
        options: { key: "w", primary: true, allowInInput: true },
        labelWin: "Ctrl+W",
        labelMac: "⌘W",
    },
    "export-pdf": {
        category: "global",
        options: { key: "p", primary: true, allowInInput: true },
        labelWin: "Ctrl+P",
        labelMac: "⌘P",
    },
    "open-settings": {
        category: "global",
        options: { key: ",", primary: true, allowInInput: true },
        labelWin: "Ctrl+,",
        labelMac: "⌘,",
    },

    // ---------- 视图 ----------
    "switch-next-tab": {
        category: "global",
        options: { key: "Tab", ctrl: true, meta: false, allowInInput: true },
        labelWin: "Ctrl+Tab",
        labelMac: "⌃⇥",
    },
    "show-outline-view": {
        category: "global",
        options: { key: "1", ctrl: true, meta: false, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+1",
        labelMac: "⌃⇧1",
    },
    "show-folder-view": {
        category: "global",
        options: { key: "2", ctrl: true, meta: false, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+2",
        labelMac: "⌃⇧2",
    },
    "toggle-source-mode": {
        category: "global",
        options: { key: "/", primary: true, allowInInput: true },
        labelWin: "Ctrl+/",
        labelMac: "⌘/",
    },

    // ---------- 查找 / 替换 ----------
    "open-find": {
        category: "global",
        options: { key: "f", primary: true, allowInInput: true },
        labelWin: "Ctrl+F",
        labelMac: "⌘F",
    },
    "open-replace": {
        category: "global",
        options: { key: "h", ctrl: true, meta: false, allowInInput: true },
        macOptions: { key: "f", meta: true, alt: true, ctrl: false, allowInInput: true },
        labelWin: "Ctrl+H",
        labelMac: "⌥⌘F",
    },

    // ---------- 文本格式 ----------
    "format-bold": {
        category: "global",
        options: { key: "b", primary: true, allowInInput: true },
        labelWin: "Ctrl+B",
        labelMac: "⌘B",
    },
    "format-italic": {
        category: "global",
        options: { key: "i", primary: true, allowInInput: true },
        labelWin: "Ctrl+I",
        labelMac: "⌘I",
    },
    "format-link": {
        category: "global",
        options: { key: "k", primary: true, allowInInput: true },
        labelWin: "Ctrl+K",
        labelMac: "⌘K",
    },
    "format-clear": {
        category: "global",
        options: { key: "\\", primary: true, allowInInput: true },
        labelWin: "Ctrl+\\",
        labelMac: "⌘\\",
    },
    "format-h1": {
        category: "global",
        options: { key: "1", primary: true, allowInInput: true },
        labelWin: "Ctrl+1",
        labelMac: "⌘1",
    },
    "format-h2": {
        category: "global",
        options: { key: "2", primary: true, allowInInput: true },
        labelWin: "Ctrl+2",
        labelMac: "⌘2",
    },
    "format-h3": {
        category: "global",
        options: { key: "3", primary: true, allowInInput: true },
        labelWin: "Ctrl+3",
        labelMac: "⌘3",
    },
    "format-h4": {
        category: "global",
        options: { key: "4", primary: true, allowInInput: true },
        labelWin: "Ctrl+4",
        labelMac: "⌘4",
    },
    "format-unordered-list": {
        category: "global",
        options: { key: "[", primary: true, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+[",
        labelMac: "⇧⌘[",
    },
    "format-ordered-list": {
        category: "global",
        options: { key: "]", primary: true, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+]",
        labelMac: "⇧⌘]",
    },
    "format-task-list": {
        category: "global",
        options: { key: "x", primary: true, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+X",
        labelMac: "⇧⌘X",
    },
    "format-blockquote": {
        category: "global",
        options: { key: "q", ctrl: true, meta: false, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+Q",
        labelMac: "⌃⇧Q",
    },

    // ---------- 通用编辑 ----------
    // 说明：undo / redo 不在 registerBuiltInGlobalShortcuts 中注册，
    // 由 ProseMirror（EditorMarkdown）和 CodeMirror（EditorSource）内部 keymap 处理。
    // 这里仅登记元数据供 UI 显示。
    "format-undo": {
        category: "global",
        options: { key: "z", primary: true },
        labelWin: "Ctrl+Z",
        labelMac: "⌘Z",
    },
    "format-redo": {
        category: "global",
        options: { key: "y", primary: true },
        labelWin: "Ctrl+Y / Ctrl+Shift+Z",
        labelMac: "⌘Y / ⇧⌘Z",
    },

    // ---------- 系统级剪贴板（仅供显示，不通过 registerBuiltInGlobalShortcuts 注册） ----------
    // WebView 原生支持，无需 FinchMark 拦截；这里的 options 仅作为元数据占位，不会被注册。
    "clipboard-copy": {
        category: "global",
        options: { key: "c", primary: true, allowInInput: true },
        labelWin: "Ctrl+C",
        labelMac: "⌘C",
    },
    "clipboard-cut": {
        category: "global",
        options: { key: "x", primary: true, allowInInput: true },
        labelWin: "Ctrl+X",
        labelMac: "⌘X",
    },
    "clipboard-paste": {
        category: "global",
        options: { key: "v", primary: true, allowInInput: true },
        labelWin: "Ctrl+V",
        labelMac: "⌘V",
    },
    "clipboard-paste-plain": {
        category: "global",
        options: { key: "v", primary: true, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+V",
        labelMac: "⇧⌘V",
    },
    "clipboard-select-all": {
        category: "global",
        options: { key: "a", primary: true, allowInInput: true },
        labelWin: "Ctrl+A",
        labelMac: "⌘A",
    },

    // ---------- 插入元素 ----------
    "insert-math-block": {
        category: "global",
        options: { key: "m", primary: true, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+M",
        labelMac: "⇧⌘M",
    },
    "insert-code-block": {
        category: "global",
        options: { key: "c", primary: true, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+C",
        labelMac: "⇧⌘C",
    },
    "insert-image": {
        category: "global",
        options: { key: "p", primary: true, shift: true, allowInInput: true },
        labelWin: "Ctrl+Shift+P",
        labelMac: "⇧⌘P",
    },
    "open-emoji-picker": {
        category: "global",
        options: { key: "e", ctrl: true, meta: false, allowInInput: false },
        labelWin: "Ctrl+E",
        labelMac: "⌃E",
    },

    // ---------- 表格专用（不通过 registerGlobalShortcut 注册） ----------
    "table-insert-row-below": {
        category: "table",
        options: { key: "Enter", primary: true, allowInInput: true },
        labelWin: "Ctrl+Enter",
        labelMac: "⌘⏎",
    },
    "table-move-row-up": {
        category: "table",
        options: { key: "ArrowUp", alt: true, allowInInput: true },
        labelWin: "Alt+↑",
        labelMac: "⌥↑",
    },
    "table-move-row-down": {
        category: "table",
        options: { key: "ArrowDown", alt: true, allowInInput: true },
        labelWin: "Alt+↓",
        labelMac: "⌥↓",
    },
    "table-move-column-left": {
        category: "table",
        options: { key: "ArrowLeft", alt: true, allowInInput: true },
        labelWin: "Alt+←",
        labelMac: "⌥←",
    },
    "table-move-column-right": {
        category: "table",
        options: { key: "ArrowRight", alt: true, allowInInput: true },
        labelWin: "Alt+→",
        labelMac: "⌥→",
    },
} as const satisfies Record<string, ShortcutMeta>;

export type ShortcutId = keyof typeof SHORTCUTS;

/** 解析某条快捷键在当前平台应使用的 options（处理 macOptions 覆盖） */
export function resolveShortcutOptions(id: ShortcutId): ShortcutOptions {
    const meta = SHORTCUTS[id] as ShortcutMeta;
    return isMacOS() && meta.macOptions ? meta.macOptions : meta.options;
}

// ==========================================
// 3. 快捷键显示
// ==========================================

export function getShortcut(
    key: string,
    options: { shift?: boolean; alt?: boolean } = {}
): string {
    const parts: string[] = [];

    if (isMacOS()) {
        parts.push("⌘");
        if (options.shift) parts.push("⇧");
        if (options.alt) parts.push("⌥");
    } else {
        parts.push("Ctrl");
        if (options.shift) parts.push("Shift");
        if (options.alt) parts.push("Alt");
    }

    parts.push(key.toUpperCase());

    return parts.join(" + ");
}

/** 取某条快捷键在当前平台的展示文本（Win/Linux 字母，macOS 符号） */
export function getShortcutLabel(id: ShortcutId): string {
    const meta = SHORTCUTS[id] as ShortcutMeta | undefined;
    if (!meta) {
        console.warn(`[shortcut] unknown shortcut id: ${id}`);
        return "";
    }
    return isMacOS() ? meta.labelMac : meta.labelWin;
}

// ==========================================
// 4. 快捷键匹配
// ==========================================

let lastShiftReleaseTime = 0;

function matchesShortcut(
    event: KeyboardEvent,
    options: ShortcutOptions
): boolean {
    const keyLower = event.key.toLowerCase();
    const targetLower = options.key.toLowerCase();
    const keyCodeMap: Record<string, string[]> = {
        "1": ["Digit1", "Numpad1"],
        "2": ["Digit2", "Numpad2"],
        "3": ["Digit3", "Numpad3"],
        "4": ["Digit4", "Numpad4"],
        "[": ["BracketLeft"],
        "]": ["BracketRight"],
        "/": ["Slash", "NumpadDivide"],
    };
    const expectedCodes = keyCodeMap[targetLower];
    // macOS 上 Option + 字母 会让 event.key 变成特殊字符（如 Option+F → "ƒ"），
    // 单字母键补 event.code 兜底，避免 Cmd+Option+F 匹配不到。
    const singleLetterCode =
        targetLower.length === 1 && /^[a-z]$/.test(targetLower)
            ? `Key${targetLower.toUpperCase()}`
            : null;
    const isKeyMatched =
        keyLower === targetLower ||
        (expectedCodes !== undefined && expectedCodes.includes(event.code)) ||
        (singleLetterCode !== null && event.code === singleLetterCode);

    if (!isKeyMatched) {
        return false;
    }

    // F2 默认不带修饰键，避免与组合键冲突
    if (options.key.toLowerCase() === "f2") {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
            return false;
        }
        return true;
    }

    const expectedCtrl =
        options.ctrl ?? (!isMacOS() && (options.primary ?? false));

    const expectedMeta =
        options.meta ?? (isMacOS() && (options.primary ?? false));

    const isNumpadShiftQuirk =
        !event.shiftKey &&
        event.code.startsWith("Numpad") &&
        Date.now() - lastShiftReleaseTime < 80;
    const effectiveShiftKey = event.shiftKey || isNumpadShiftQuirk;

    const isSlashLayoutShift =
        targetLower === "/" &&
        !(options.shift ?? false) &&
        event.key === "/" &&
        event.code !== "Slash";

    if (event.ctrlKey !== expectedCtrl) return false;
    if (event.metaKey !== expectedMeta) return false;
    if (!isSlashLayoutShift && effectiveShiftKey !== (options.shift ?? false)) {
        return false;
    }
    if (event.altKey !== (options.alt ?? false)) return false;

    return true;
}


// ==========================================
// 5. 输入区域判断
// ==========================================

function isInputTarget(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) return false;

    // 可视化编辑器（ProseMirror）虽是 contenteditable，但不是"普通输入框"。
    // 排除后：allowInInput:false 的快捷键可在可视化视图内触发，
    // 而在 input / textarea / 源码视图（.cm-content）里不触发、不 preventDefault。
    if (target.closest(".ProseMirror")) {
        return false;
    }

    return !!target.closest(
        'input, textarea, select, [contenteditable="true"], [role="textbox"]'
    );
}

// ==========================================
// 6. 全局快捷键注册
// ==========================================

export function registerGlobalShortcut(
    id: string,
    options: ShortcutOptions,
    handler: ShortcutHandler
): () => void {
    const binding: ShortcutBinding = { options, handler };

    globalShortcuts.set(id, binding);

    return () => {
        if (globalShortcuts.get(id) === binding) {
            globalShortcuts.delete(id);
        }
    };
}

// ==========================================
// 7. 编辑器快捷键注册
// ==========================================

export function registerEditorShortcut(
    id: string,
    options: ShortcutOptions,
    handler: ShortcutHandler
): () => void {
    const binding: ShortcutBinding = { options, handler };

    editorShortcuts.set(id, binding);

    return () => {
        if (editorShortcuts.get(id) === binding) {
            editorShortcuts.delete(id);
        }
    };
}

// 编辑器区域调用此方法处理快捷键
export function handleEditorKeydown(event: KeyboardEvent): void {
    for (const binding of editorShortcuts.values()) {
        if (matchesShortcut(event, binding.options)) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            binding.handler(event);
            return;
        }
    }
}

// ==========================================
// 8. WebView 默认快捷键屏蔽
// ==========================================

// 是否开发模式（Vite 环境变量：dev server 为 true，production build 为 false）
const IS_DEV = Boolean((import.meta as { env?: { DEV?: boolean } })?.env?.DEV);

function isWebViewShortcut(event: KeyboardEvent): boolean {
    const mac = isMacOS();
    const primary = mac ? event.metaKey : event.ctrlKey;
    const key = event.key.toLowerCase();

    // ==== 1. DevTools ====
    // dev 模式：放行主 DevTools 快捷键（Win/Linux: Ctrl+Shift+I；macOS: Cmd+Option+I）
    // build 模式：全部屏蔽
    if (IS_DEV) {
        const isDevToolsMain = mac
            ? event.metaKey && event.altKey && key === "i"
            : event.ctrlKey && event.shiftKey && key === "i";
        if (isDevToolsMain) return false;
    }
    if (mac) {
        if (event.metaKey && event.altKey && ["i", "j", "c", "u"].includes(key)) {
            return true;
        }
    } else {
        if (event.ctrlKey && event.shiftKey && ["i", "j", "c", "u"].includes(key)) {
            return true;
        }
    }

    // ==== 2. 特殊单键 ====
    if (event.key === "F5") return true;
    if (event.key === "F12") return true;

    // ==== 3. 主修饰键 + 单字母 ====
    // macOS 不拦 Cmd+H（Hide App）/ Cmd+M（Minimize）/ Cmd+Q（Quit）—— 系统级
    const blockedLetters = mac
        ? ["r", "l", "n", "t", "w", "u", "f", "p", "j", "d"]
        : ["r", "l", "n", "t", "w", "u", "f", "h", "p", "j", "d"];

    if (primary && !event.altKey && !event.shiftKey) {
        if (blockedLetters.includes(key)) return true;
        // 缩放：Ctrl/Cmd + = / - / 0
        if (key === "=" || key === "+" || key === "-" || key === "0") return true;
    }

    // ==== 4. 主修饰键 + Shift + 单字母 ====
    if (primary && event.shiftKey && !event.altKey) {
        // 强制刷新、无痕窗口、恢复标签、打印、书签栏、书签管理器、设备模式
        if (["r", "n", "t", "p", "b", "o", "m"].includes(key)) return true;
        // 清除浏览数据
        if (event.key === "Delete") return true;
    }

    // ==== 5. 历史导航 ====
    if (event.altKey && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
        return true;
    }

    // ==== 6. 标签切换（WebView 内标签页，非 FinchMark 标签） ====
    if (primary && ["PageUp", "PageDown"].includes(event.key)) return true;

    return false;
}

// ==========================================
// 9. 全局快捷键事件管理
// ==========================================

let isInstalled = false;

function handleGlobalKeydown(event: KeyboardEvent): void {
    // 先屏蔽 WebView 默认快捷键
    if (isWebViewShortcut(event)) {
        event.preventDefault();
    }

    // 再检查 FinchMark 自己注册的全局快捷键
    for (const binding of globalShortcuts.values()) {
        if (!matchesShortcut(event, binding.options)) continue;

        // 默认不在输入框中触发全局快捷键
        if (
            isInputTarget(event.target) &&
            !binding.options.allowInInput
        ) {
            continue;
        }

        event.preventDefault();
        event.stopPropagation(); // 阻止继续向下传递给 CodeMirror / ProseMirror
        binding.handler(event);
        return;
    }
}

function runFormatActionFromShortcut(actionId: ToolbarActionId): void {
    const docStore = useDocumentStore();
    if (docStore.activeTab?.isSourceMode || docStore.activeTab?.isReadOnly) {
        return;
    }
    if (getActiveEditorKind() !== "markdown") {
        return;
    }
    const { runAction } = useToolbarActions();
    void runAction(actionId, { closeMenus: true });
}

// 统一注册内置全局快捷键（实现收口在此）
function registerBuiltInGlobalShortcuts(): () => void {
    const docStore = useDocumentStore();
    const settingsStore = useSettingsStore();
    const unsubscribers: Array<() => void> = [];

    // 打开文件
    unsubscribers.push(
        registerGlobalShortcut(
            "open-document",
            resolveShortcutOptions("open-document"),
            () => {
                void docStore.openDocument();
            },
        ),
    );
    // 保存
    unsubscribers.push(
        registerGlobalShortcut(
            "save-active-document",
            resolveShortcutOptions("save-active-document"),
            () => {
                void docStore.saveActiveDocument();
            },
        ),
    );
    // 另存为
    unsubscribers.push(
        registerGlobalShortcut(
            "save-active-document-as",
            resolveShortcutOptions("save-active-document-as"),
            () => {
                void docStore.saveActiveDocumentAs();
            },
        ),
    );
    // 打开设置
    unsubscribers.push(
        registerGlobalShortcut(
            "open-settings",
            resolveShortcutOptions("open-settings"),
            () => {
                settingsStore.requestOpenSettings("language");
            },
        ),
    );
    // 新建标签
    unsubscribers.push(
        registerGlobalShortcut(
            "create-new-tab",
            resolveShortcutOptions("create-new-tab"),
            () => {
                docStore.createNewTab();
            },
        ),
    );
    // 恢复已关闭标签
    unsubscribers.push(
        registerGlobalShortcut(
            "restore-closed-tab",
            resolveShortcutOptions("restore-closed-tab"),
            () => {
                void docStore.restoreLastClosedTab();
            },
        ),
    );
    // 重命名标签
    unsubscribers.push(
        registerGlobalShortcut(
            "rename-active-tab",
            resolveShortcutOptions("rename-active-tab"),
            () => {
                if (!docStore.activeTabId) return;
                docStore.requestRenameTab(docStore.activeTabId);
            },
        ),
    );
    // 关闭标签（选区非空则关选区，否则关 activeTab）
    unsubscribers.push(
        registerGlobalShortcut(
            "close-active-tab",
            resolveShortcutOptions("close-active-tab"),
            () => {
                if (docStore.selectedTabIds.size > 0) {
                    void docStore.closeSelectedTabs();
                    return;
                }
                if (!docStore.activeTabId) return;
                docStore.closeTab(docStore.activeTabId);
            },
        ),
    );
    // 切换到下一个标签
    unsubscribers.push(
        registerGlobalShortcut(
            "switch-next-tab",
            resolveShortcutOptions("switch-next-tab"),
            () => {
                const tabs = docStore.tabs;
                if (tabs.length <= 1) return;

                const currentIndex = tabs.findIndex(
                    (tab) => tab.id === docStore.activeTabId,
                );
                const nextIndex =
                    currentIndex === -1 ? 0 : (currentIndex + 1) % tabs.length;
                const nextTab = tabs[nextIndex];
                if (nextTab) {
                    docStore.setActiveTab(nextTab.id);
                }
            },
        ),
    );
    // 显示大纲视图
    unsubscribers.push(
        registerGlobalShortcut(
            "show-outline-view",
            resolveShortcutOptions("show-outline-view"),
            () => {
                docStore.toggleSidebar("outline");
            },
        ),
    );
    // 显示当前目录
    unsubscribers.push(
        registerGlobalShortcut(
            "show-folder-view",
            resolveShortcutOptions("show-folder-view"),
            () => {
                docStore.toggleSidebar("folder");
            },
        ),
    );
    // 切换源代码视图
    unsubscribers.push(
        registerGlobalShortcut(
            "toggle-source-mode",
            resolveShortcutOptions("toggle-source-mode"),
            () => {
                docStore.toggleTabSourceMode();
            },
        ),
    );
    // 查找
    unsubscribers.push(
        registerGlobalShortcut(
            "open-find",
            resolveShortcutOptions("open-find"),
            () => {
                window.dispatchEvent(
                    new CustomEvent("finchmark:find-replace", {
                        detail: { mode: "find" },
                    }),
                );
            },
        ),
    );
    // 替换（按平台解析 options）
    unsubscribers.push(
        registerGlobalShortcut(
            "open-replace",
            resolveShortcutOptions("open-replace"),
            () => {
                window.dispatchEvent(
                    new CustomEvent("finchmark:find-replace", {
                        detail: { mode: "replace" },
                    }),
                );
            },
        ),
    );
    // 导出 PDF / 打印
    unsubscribers.push(
        registerGlobalShortcut(
            "export-pdf",
            resolveShortcutOptions("export-pdf"),
            () => {
                void exportCurrentDocToPdf();
            },
        ),
    );

    // 格式化：加粗
    unsubscribers.push(
        registerGlobalShortcut(
            "format-bold",
            resolveShortcutOptions("format-bold"),
            () => {
                void runFormatActionFromShortcut("bold");
            },
        ),
    );
    // 格式化：斜体
    unsubscribers.push(
        registerGlobalShortcut(
            "format-italic",
            resolveShortcutOptions("format-italic"),
            () => {
                void runFormatActionFromShortcut("italic");
            },
        ),
    );
    // 格式化：超链接
    unsubscribers.push(
        registerGlobalShortcut(
            "format-link",
            resolveShortcutOptions("format-link"),
            () => {
                void runFormatActionFromShortcut("link");
            },
        ),
    );
    // 格式化：清除格式
    unsubscribers.push(
        registerGlobalShortcut(
            "format-clear",
            resolveShortcutOptions("format-clear"),
            () => {
                void runFormatActionFromShortcut("clearFormatting");
            },
        ),
    );

    // 标题：H1 ~ H4
    const headingShortcutMap: Array<{
        id: ShortcutId;
        action: "h1" | "h2" | "h3" | "h4";
    }> = [
            { id: "format-h1", action: "h1" },
            { id: "format-h2", action: "h2" },
            { id: "format-h3", action: "h3" },
            { id: "format-h4", action: "h4" },
        ];
    for (const item of headingShortcutMap) {
        unsubscribers.push(
            registerGlobalShortcut(
                item.id,
                resolveShortcutOptions(item.id),
                () => {
                    void runFormatActionFromShortcut(item.action);
                },
            ),
        );
    }

    // 无序列表
    unsubscribers.push(
        registerGlobalShortcut(
            "format-unordered-list",
            resolveShortcutOptions("format-unordered-list"),
            () => {
                void runFormatActionFromShortcut("unorderedList");
            },
        ),
    );
    // 有序列表
    unsubscribers.push(
        registerGlobalShortcut(
            "format-ordered-list",
            resolveShortcutOptions("format-ordered-list"),
            () => {
                void runFormatActionFromShortcut("orderedList");
            },
        ),
    );
    // 任务清单
    unsubscribers.push(
        registerGlobalShortcut(
            "format-task-list",
            resolveShortcutOptions("format-task-list"),
            () => {
                void runFormatActionFromShortcut("taskList");
            },
        ),
    );
    // 引用块
    unsubscribers.push(
        registerGlobalShortcut(
            "format-blockquote",
            resolveShortcutOptions("format-blockquote"),
            () => {
                void runFormatActionFromShortcut("blockquote");
            },
        ),
    );

    // 插入公式块
    unsubscribers.push(
        registerGlobalShortcut(
            "insert-math-block",
            resolveShortcutOptions("insert-math-block"),
            () => {
                void runFormatActionFromShortcut("mathBlock");
            },
        ),
    );
    // 插入代码块
    unsubscribers.push(
        registerGlobalShortcut(
            "insert-code-block",
            resolveShortcutOptions("insert-code-block"),
            () => {
                void runFormatActionFromShortcut("codeBlock");
            },
        ),
    );
    // 插入图片
    unsubscribers.push(
        registerGlobalShortcut(
            "insert-image",
            resolveShortcutOptions("insert-image"),
            () => {
                void runFormatActionFromShortcut("image");
            },
        ),
    );

    // 打开 Emoji 选择器
    unsubscribers.push(
        registerGlobalShortcut(
            "open-emoji-picker",
            resolveShortcutOptions("open-emoji-picker"),
            () => {
                if (docStore.activeTab?.isReadOnly) return;
                window.dispatchEvent(
                    new CustomEvent("finchmark:open-emoji-picker", {
                        detail: { source: "shortcut" },
                    }),
                );
            },
        ),
    );

    return () => {
        while (unsubscribers.length > 0) {
            unsubscribers.pop()?.();
        }
    };
}

function handleGlobalKeyup(event: KeyboardEvent): void {
    if (event.key === "Shift") {
        lastShiftReleaseTime = Date.now();
    }
}

// 在应用入口初始化一次
export function installShortcutManager(): () => void {
    if (isInstalled) return () => { };

    const unregisterBuiltIns = registerBuiltInGlobalShortcuts();
    // 第三个参数传 true（捕获阶段），优先于编辑器内部快捷键执行
    window.addEventListener("keydown", handleGlobalKeydown, true);
    window.addEventListener("keyup", handleGlobalKeyup, true);
    isInstalled = true;

    return () => {
        window.removeEventListener("keydown", handleGlobalKeydown, true);
        window.removeEventListener("keyup", handleGlobalKeyup, true);
        unregisterBuiltIns();
        isInstalled = false;
    };
}

// ==========================================
// 10. 表格专用快捷键（独立集中管理，不改动原有快捷键函数）
// ==========================================

import type { EditorView } from "@milkdown/kit/prose/view";
import {
    canRunTableAction,
    runTableAction,
    type TableActionId,
} from "./tableActions";

/**
 * 解析当前按键是否匹配表格专用快捷键：
 * - Ctrl/Cmd + Enter：在当前行下方插入行
 * - Alt + ↑ / ↓：上移 / 下移当前行
 * - Alt + ← / →：左移 / 右移当前列
 */
function resolveTableShortcutAction(event: KeyboardEvent): TableActionId | null {
    // 正在输入法组字时放行，避免打断中文拼音合成
    if (event.isComposing) return null;

    const primary = isMacOS() ? event.metaKey : event.ctrlKey;

    if (
        primary &&
        !event.altKey &&
        !event.shiftKey &&
        event.key === "Enter"
    ) {
        return "insertRowBelow";
    }

    if (
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey
    ) {
        if (event.key === "ArrowUp") return "moveRowUp";
        if (event.key === "ArrowDown") return "moveRowDown";
        if (event.key === "ArrowLeft") return "moveColumnLeft";
        if (event.key === "ArrowRight") return "moveColumnRight";
    }

    return null;
}

/**
 * 在编辑器内处理表格快捷键：
 * 仅当当前处于可视化 Markdown 编辑器、非只读、光标在表格内且未处于输入法组字时生效；
 * 返回 true 表示已消费该快捷键，返回 false 表示交由原有逻辑处理。
 */
export function handleTableEditorKeydown(
    event: KeyboardEvent,
    getView?: () => EditorView | null,
): boolean {
    const actionId = resolveTableShortcutAction(event);
    if (!actionId) return false;

    const docStore = useDocumentStore();
    if (docStore.activeTab?.isSourceMode || docStore.activeTab?.isReadOnly) {
        return false;
    }
    if (getActiveEditorKind() !== "markdown") {
        return false;
    }

    const view = getView?.() ?? null;
    if (!view || view.composing || !canRunTableAction(view)) {
        return false;
    }

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    return runTableAction(view, actionId);
}
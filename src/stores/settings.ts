
// src/stores/settings.ts — 设置与全局运行态

import { defineStore } from "pinia";
import { ref, watch } from "vue";
import { platform } from "@tauri-apps/plugin-os";

// 定义主题类型：浅色、深色、跟随系统
export type Theme = "light" | "dark" | "system";

// 定义工具栏显示模式
export type ToolbarMode = "floating" | "hidden" | "pinned";

// 定义工作区类型
export type Workspace = "editor" | "notebook";

// 顶部栏快捷功能配置
export interface TopbarQuickActions {
    save: boolean;
    undo: boolean;
    redo: boolean;
    search: boolean;
}

export const useSettingsStore = defineStore("settings", () => {
    // ================= State (状态) =================

    // 主题：默认跟随系统
    const theme = ref<Theme>(
        (localStorage.getItem("finchmark_theme") as Theme) || "system",
    );

    // 语言：默认中文
    const language = ref<string>(
        localStorage.getItem("finchmark_language") || "zh-CN",
    );

    // 工具栏显示模式：
    // floating：悬浮在编辑区域顶部居中
    // hidden：隐藏工具栏
    // pinned：固定在顶部栏右侧
    // 默认悬浮，并从本地存储读取
    const toolbarMode = ref<ToolbarMode>(
        (localStorage.getItem("finchmark_toolbar_mode") as ToolbarMode) || "floating",
    );

    // 顶部栏快捷功能区：默认全部显示
    const defaultTopbarQuickActions: TopbarQuickActions = {
        save: true,
        undo: true,
        redo: true,
        search: true,
    };

    // 从本地存储读取顶部栏快捷功能配置
    const loadTopbarQuickActions = (): TopbarQuickActions => {
        try {
            const saved = localStorage.getItem("finchmark_topbar_quick_actions");

            if (saved) {
                return {
                    ...defaultTopbarQuickActions,
                    ...JSON.parse(saved),
                };
            }
        } catch (e) {
            console.error("读取顶部栏快捷功能配置失败", e);
        }

        return { ...defaultTopbarQuickActions };
    };

    const topbarQuickActions = ref<TopbarQuickActions>(
        loadTopbarQuickActions(),
    );

    // 底部状态栏：默认显示
    const showStatusBar = ref<boolean>(
        localStorage.getItem("finchmark_statusbar_visible") !== "false",
    );

    // 正文版心背景
    const markdownBackgroundLight = ref<string>(
        localStorage.getItem("finchmark_markdown_bg_light") || "#ffffff",
    );
    const markdownBackgroundDark = ref<string>(
        localStorage.getItem("finchmark_markdown_bg_dark") || "#1e1e1e",
    );

    // 外围空白背景
    const canvasBackgroundLight = ref<string>(
        localStorage.getItem("finchmark_canvas_bg_light") || "#f5f5f7",
    );
    const canvasBackgroundDark = ref<string>(
        localStorage.getItem("finchmark_canvas_bg_dark") || "#181818",
    );

    // 全局模式开关（会话内维持，软件重启默认 false，防呆不持久化开启态）
    const isFocusMode = ref<boolean>(false);
    const isTypewriterMode = ref<boolean>(false);

    // 当前工作区：默认编辑器
    const activeWorkspace = ref<Workspace>("editor");

    // Windows/Linux/macOS 平台识别状态
    const currentPlatform = ref<string>("unknown");
    const isMac = ref<boolean>(false);

    // 初始化平台
    const initPlatform = async () => {
        try {
            currentPlatform.value = await platform();
            isMac.value = currentPlatform.value === "macos";
        } catch (e) {
            console.error("获取平台失败", e);
        }
    };

    // ================= Actions (行为方法) =================

    /**
     * 将主题应用到 HTML 根节点
     * Tailwind v4 通过监听根节点的 class="dark" 切换深色模式
     */
    const applyTheme = () => {
        const root = window.document.documentElement;
        let activeTheme = theme.value;

        // 如果跟随系统，则读取系统的深色模式偏好
        if (activeTheme === "system") {
            const systemPrefersDark = window.matchMedia(
                "(prefers-color-scheme: dark)",
            ).matches;

            activeTheme = systemPrefersDark ? "dark" : "light";
        }

        // 移除旧主题，应用新主题
        root.classList.remove("light", "dark");
        root.classList.add(activeTheme);

        // 应用正文版心和外围空白背景
        root.style.setProperty(
            "--finch-markdown-bg",
            activeTheme === "dark"
                ? markdownBackgroundDark.value
                : markdownBackgroundLight.value,
        );

        root.style.setProperty(
            "--finch-canvas-bg",
            activeTheme === "dark"
                ? canvasBackgroundDark.value
                : canvasBackgroundLight.value,
        );
    };

    /**
     * 设置主题
     */
    const setTheme = (newTheme: Theme) => {
        theme.value = newTheme;
    };

    /**
     * 设置语言
     */
    const setLanguage = (lang: string) => {
        language.value = lang;
        localStorage.setItem("finchmark_language", lang);
    };

    /**
     * 设置工具栏显示模式，并持久化
     */
    const setToolbarMode = (mode: ToolbarMode) => {
        toolbarMode.value = mode;
        localStorage.setItem("finchmark_toolbar_mode", mode);
    };

    /**
     * 设置顶部栏快捷功能显示状态
     */
    const setTopbarQuickAction = (
        key: keyof TopbarQuickActions,
        visible: boolean,
    ) => {
        topbarQuickActions.value[key] = visible;
    };

    // 切换工作区
    const setWorkspace = (workspace: Workspace) => {
        activeWorkspace.value = workspace;
    };

    // 设置底部状态栏显示状态
    const setStatusBarVisible = (visible: boolean) => {
        showStatusBar.value = visible;
        localStorage.setItem("finchmark_statusbar_visible", String(visible));
    };

    // 设置正文版心背景
    const setMarkdownBackground = (mode: "light" | "dark", color: string) => {
        if (mode === "light") {
            markdownBackgroundLight.value = color;
            localStorage.setItem("finchmark_markdown_bg_light", color);
        } else {
            markdownBackgroundDark.value = color;
            localStorage.setItem("finchmark_markdown_bg_dark", color);
        }

        applyTheme();
    };

    // 设置外围空白背景
    const setCanvasBackground = (mode: "light" | "dark", color: string) => {
        if (mode === "light") {
            canvasBackgroundLight.value = color;
            localStorage.setItem("finchmark_canvas_bg_light", color);
        } else {
            canvasBackgroundDark.value = color;
            localStorage.setItem("finchmark_canvas_bg_dark", color);
        }

        applyTheme();
    };

    // 切换专注模式（仅当前会话生效，重启默认 false）
    const toggleFocusMode = () => {
        isFocusMode.value = !isFocusMode.value;
    };

    // 切换打字机模式（仅当前会话生效，重启默认 false）
    const toggleTypewriterMode = () => {
        isTypewriterMode.value = !isTypewriterMode.value;
    };

    // 待打开的设置分区意图（由全局快捷键声明，由挂载设置弹窗的组件消费）
    type SettingsSectionIntent =
        | "language"
        | "appearance"
        | "topbar"
        | "toolbar"
        | "shortcuts"
        | "guide"
        | "introduction"
        | "privacy"
        | "licenses"

    const pendingSettingsSection = ref<SettingsSectionIntent | null>(null);

    const requestOpenSettings = (section: SettingsSectionIntent = "language") => {
        pendingSettingsSection.value = section;
    };

    const consumeOpenSettingsRequest = (): SettingsSectionIntent | null => {
        const target = pendingSettingsSection.value;
        pendingSettingsSection.value = null;
        return target;
    };

    // ================= Watchers (监听器) =================

    // 1. 监听主题变化：更新本地存储并应用主题
    watch(
        theme,
        (newTheme) => {
            localStorage.setItem("finchmark_theme", newTheme);
            applyTheme();
        },
        { immediate: true },
    );

    // 2. 监听系统主题变化：仅当用户选择跟随系统时生效
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    mediaQuery.addEventListener("change", () => {
        if (theme.value === "system") {
            applyTheme();
        }
    });

    // 3. 监听顶部栏快捷功能配置：自动持久化
    watch(
        topbarQuickActions,
        (newConfig) => {
            localStorage.setItem(
                "finchmark_topbar_quick_actions",
                JSON.stringify(newConfig),
            );
        },
        { deep: true },
    );

    // ================= Return (对外暴露) =================

    return {
        theme,
        language,
        toolbarMode,
        topbarQuickActions,
        activeWorkspace,
        isFocusMode,
        isTypewriterMode,
        showStatusBar,
        markdownBackgroundLight,
        markdownBackgroundDark,
        canvasBackgroundLight,
        canvasBackgroundDark,

        setTheme,
        setLanguage,
        setToolbarMode,
        setTopbarQuickAction,
        setWorkspace,
        toggleFocusMode,
        toggleTypewriterMode,
        setStatusBarVisible,
        setMarkdownBackground,
        setCanvasBackground,
        pendingSettingsSection,
        requestOpenSettings,
        consumeOpenSettingsRequest,
        currentPlatform,
        isMac,
        initPlatform,
    };
});

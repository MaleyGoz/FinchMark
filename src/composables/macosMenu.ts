// src/composables/macosMenu.ts - macOS的菜单

import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { watch, type Ref } from "vue";
import { exportCurrentDocToHtml, exportCurrentDocToPdf } from "../export";
import { useDocumentStore } from "../stores/document";
import { useSettingsStore } from "../stores/settings";

const MENU_ACTION_EVENT = "finchmark:menu-action";

export type TranslateFn = (key: string) => string;

export interface MacosMenuBridgeOptions {
    t: TranslateFn;
    locale: Ref<string>;
}

interface MacosMenuLabelsPayload {
    appName: string;
    about: string;
    checkUpdates: string;
    settings: string;
    fileMenu: string;
    newTab: string;
    open: string;
    save: string;
    saveAs: string;
    exportPdf: string;
    exportHtml: string;
    closeTab: string;
    editMenu: string;
    undo: string;
    redo: string;
    cut: string;
    copy: string;
    paste: string;
    selectAll: string;
    windowMenu: string;
    minimize: string;
    zoom: string;
    closeWindow: string;
    hide: string;
    hideOthers: string;
    showAll: string;
    quit: string;
    helpDocs: string;
}

interface MacosMenuEnabledPayload {
    checkUpdates?: boolean;
    save?: boolean;
    saveAs?: boolean;
    exportPdf?: boolean;
    exportHtml?: boolean;
    closeTab?: boolean;
}

let isCheckingUpdates = false;
let checkUpdatesTimerId: number | null = null;
let stopEnabledWatch: (() => void) | null = null;
let stopLocaleWatch: (() => void) | null = null;
let unlistenMenuAction: UnlistenFn | null = null;
let isInstalled = false;
let currentTranslate: TranslateFn | null = null;

function clearCheckUpdatesTimer(): void {
    if (checkUpdatesTimerId !== null) {
        window.clearTimeout(checkUpdatesTimerId);
        checkUpdatesTimerId = null;
    }
}

function resetCheckingUpdatesState(): void {
    clearCheckUpdatesTimer();
    if (!isCheckingUpdates) return;
    isCheckingUpdates = false;
    void syncMacosMenuEnabled();
}

function readLocaleText(t: TranslateFn, path: string, fallback: string): string {
    const value = t(path);
    if (typeof value !== "string" || value === path || !value.trim()) {
        return fallback;
    }
    return value.trim();
}

function buildMenuLabelsPayload(t: TranslateFn): MacosMenuLabelsPayload {
    const appName = readLocaleText(t, "app.name", "FinchMark");
    const hideVerb = readLocaleText(t, "menu.macOSMenu.hide", "Hide");
    const quitVerb = readLocaleText(t, "menu.macOSMenu.quit", "Quit");

    return {
        appName,
        about: readLocaleText(t, "menu.about", "About FinchMark"),
        checkUpdates: readLocaleText(t, "settings.updates", "Check for Updates"),
        settings: readLocaleText(t, "menu.settings", "Settings"),
        fileMenu: readLocaleText(t, "menu.macOSMenu.file", "File"),
        newTab: readLocaleText(t, "topbar.newTab", "New Tab"),
        open: readLocaleText(t, "menu.open", "Open"),
        save: readLocaleText(t, "menu.save", "Save"),
        saveAs: readLocaleText(t, "menu.saveAs", "Save As"),
        exportPdf: readLocaleText(t, "menu.exportPdf", "Export as PDF"),
        exportHtml: readLocaleText(t, "menu.exportHtml", "Export as HTML"),
        closeTab: readLocaleText(t, "topbar.closeTab", "Close Tab"),
        editMenu: readLocaleText(t, "menu.macOSMenu.edit", "Edit"),
        undo: readLocaleText(t, "topbar.undo", "Undo"),
        redo: readLocaleText(t, "topbar.redo", "Redo"),
        cut: readLocaleText(t, "editor.contextMenuCut", "Cut"),
        copy: readLocaleText(t, "editor.contextMenuCopy", "Copy"),
        paste: readLocaleText(t, "editor.contextMenuPaste", "Paste"),
        selectAll: readLocaleText(t, "editor.contextMenuSelectAll", "Select All"),
        windowMenu: readLocaleText(t, "menu.macOSMenu.window", "Window"),
        minimize: readLocaleText(t, "menu.macOSMenu.minimize", "Minimize"),
        zoom: readLocaleText(t, "menu.macOSMenu.zoom", "Zoom"),
        closeWindow: readLocaleText(t, "menu.macOSMenu.closeWindow", "Close Window"),
        hide: `${hideVerb} ${appName}`,
        hideOthers: readLocaleText(t, "menu.macOSMenu.hideOthers", "Hide Others"),
        showAll: readLocaleText(t, "menu.macOSMenu.showAll", "Show All"),
        quit: `${quitVerb} ${appName}`,
        helpDocs: readLocaleText(t, "settings.guide", "User Guide"),
    };
}

function buildEnabledStatePayload(): MacosMenuEnabledPayload {
    const docStore = useDocumentStore();
    const activeTab = docStore.activeTab;
    const hasActiveTab = Boolean(activeTab);
    const canSave = Boolean(
        activeTab &&
        !activeTab.isReadOnly &&
        (activeTab.isDirty || activeTab.isFileMissing),
    );

    return {
        checkUpdates: !isCheckingUpdates,
        save: canSave,
        saveAs: hasActiveTab,
        exportPdf: hasActiveTab,
        exportHtml: hasActiveTab,
        closeTab: hasActiveTab || docStore.selectedTabIds.size > 0,
    };
}

export async function syncMacosMenuLabels(t?: TranslateFn): Promise<void> {
    const settingsStore = useSettingsStore();
    if (!settingsStore.isMac) return;

    const translator = t ?? currentTranslate;
    if (!translator) return;

    try {
        await invoke("set_macos_menu", { labels: buildMenuLabelsPayload(translator) });
    } catch (error) {
        console.warn("[macosMenu] sync labels skipped/failed:", error);
    }
}

export async function syncMacosMenuEnabled(): Promise<void> {
    const settingsStore = useSettingsStore();
    if (!settingsStore.isMac) return;

    try {
        await invoke("set_macos_menu_enabled", { state: buildEnabledStatePayload() });
    } catch (error) {
        console.warn("[macosMenu] sync enabled state skipped/failed:", error);
    }
}

async function triggerCheckUpdates(): Promise<void> {
    const settingsStore = useSettingsStore();
    settingsStore.requestOpenSettings("introduction");

    if (isCheckingUpdates) return;
    isCheckingUpdates = true;
    clearCheckUpdatesTimer();
    void syncMacosMenuEnabled();

    checkUpdatesTimerId = window.setTimeout(() => {
        resetCheckingUpdatesState();
    }, 8000);

    try {
        window.dispatchEvent(new CustomEvent("finchmark:check-updates"));
    } catch {
        resetCheckingUpdatesState();
    }
}

async function handleMenuAction(actionId: string): Promise<void> {
    const docStore = useDocumentStore();
    const settingsStore = useSettingsStore();
    const activeTab = docStore.activeTab;

    switch (actionId) {
        case "app.about":
            settingsStore.requestOpenSettings("introduction");
            break;
        case "app.checkUpdates":
            await triggerCheckUpdates();
            break;
        case "app.settings":
            settingsStore.requestOpenSettings("language");
            break;
        case "file.new":
            docStore.createNewTab();
            break;
        case "file.open":
            await docStore.openDocument();
            break;
        case "file.save":
            if (
                !activeTab ||
                activeTab.isReadOnly ||
                (!activeTab.isDirty && !activeTab.isFileMissing)
            ) {
                return;
            }
            await docStore.saveActiveDocument();
            break;
        case "file.saveAs":
            if (!activeTab) return;
            await docStore.saveActiveDocumentAs();
            break;
        case "file.exportPdf":
            if (!activeTab) return;
            await exportCurrentDocToPdf();
            break;
        case "file.exportHtml":
            if (!activeTab) return;
            await exportCurrentDocToHtml();
            break;
        case "file.close":
            if (docStore.selectedTabIds.size > 0) {
                await docStore.closeSelectedTabs();
                return;
            }
            if (!activeTab) return;
            docStore.closeTab(activeTab.id);
            break;
        case "help.docs":
            settingsStore.requestOpenSettings("guide");
            break;
        default:
            break;
    }
}

export async function installMacosMenuBridge(
    options: MacosMenuBridgeOptions,
): Promise<() => void> {
    const settingsStore = useSettingsStore();
    if (!settingsStore.isMac || isInstalled) {
        return () => { };
    }

    isInstalled = true;
    currentTranslate = options.t;
    const docStore = useDocumentStore();

    unlistenMenuAction = await listen<string>(MENU_ACTION_EVENT, (event) => {
        if (typeof event.payload !== "string") return;
        void handleMenuAction(event.payload);
    });
    window.addEventListener(
        "finchmark:check-updates-done",
        resetCheckingUpdatesState,
    );

    await syncMacosMenuLabels(options.t);
    await syncMacosMenuEnabled();

    stopLocaleWatch = watch(
        () => options.locale.value,
        () => {
            void syncMacosMenuLabels(options.t);
        },
    );

    stopEnabledWatch = watch(
        () => [
            docStore.activeTabId,
            docStore.activeTab?.isDirty,
            docStore.activeTab?.isReadOnly,
            docStore.activeTab?.isFileMissing,
            docStore.selectedTabIds.size,
            docStore.tabs.length,
        ],
        () => {
            void syncMacosMenuEnabled();
        },
    );

    return () => {
        window.removeEventListener(
            "finchmark:check-updates-done",
            resetCheckingUpdatesState,
        );
        resetCheckingUpdatesState();
        stopLocaleWatch?.();
        stopLocaleWatch = null;
        stopEnabledWatch?.();
        stopEnabledWatch = null;
        unlistenMenuAction?.();
        unlistenMenuAction = null;
        currentTranslate = null;
        isInstalled = false;
    };
}
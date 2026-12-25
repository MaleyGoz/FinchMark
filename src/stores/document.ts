// src/stores/document.ts — 标签状态、文件路径、脏状态与编辑器引擎闭环

import { defineStore } from "pinia";
import { ref, computed, onUnmounted, watch } from "vue";
import type { DocumentKind, DocumentTab, SidebarView } from "../types";
import {
    fileService,
    getDirectoryPath,
    normalizeDirectoryPath,
    isSameOrSubdirectory,
    sanitizeFileBaseName,
} from "../services/fileService"; import { cacheService } from "../services/cacheService";
import { mdzService } from "../services/mdzService";
import {
    migrateDocumentImagesOnSave,
    syncOwnedAssetsFolderOnDocumentRename,
    hasLocalImageReferences,
} from "../services/imageService";
import { useSettingsStore } from "./settings";
import { useRecentFilesStore } from "./recentFiles";
import { refreshTabStats, clearTabStats } from "./wordStats";
import { applyExtensionAntiEscape } from "../markdown/extensions/antiEscape";
import {
    createEmptyDocument,
    exportDocumentMarkdown,
    exportPureGfmMarkdown,
    createDocumentFromMarkdown,
    isBlankMarkdown,
    normalizeMarkdown,
    parseMarkdown,
    type LineEnding,
    type CursorState,
    type ScrollState,
} from "../markdown";

const ACTIVE_TAB_STORAGE_KEY = "finch_last_active_tab_id";

// 在 Pinia store（非组件 setup 上下文）中安全读取当前语言的 i18n 文本
function readStoreI18nText(key: string, fallback: string): string {
    if (typeof document !== "undefined") {
        const app = (
            document.querySelector("#app") as
            | (HTMLElement & {
                __vue_app__?: {
                    config?: {
                        globalProperties?: {
                            $t?: (k: string) => unknown;
                        };
                    };
                };
            })
            | null
        )?.__vue_app__;
        const globalT = app?.config?.globalProperties?.$t;
        if (typeof globalT === "function") {
            const res = globalT(key);
            if (typeof res === "string" && res.trim() && res !== key) {
                return res.trim();
            }
        }
    }
    const globalI18nT = (
        globalThis as {
            __VUE_I18N__?: { global?: { t?: (k: string) => unknown } };
        }
    ).__VUE_I18N__?.global?.t;
    if (typeof globalI18nT === "function") {
        const res = globalI18nT(key);
        if (typeof res === "string" && res.trim() && res !== key) {
            return res.trim();
        }
    }
    return fallback;
}

function readPersistedActiveTabId(): string | null {
    try {
        if (typeof localStorage === "undefined") return null;
        const val = localStorage.getItem(ACTIVE_TAB_STORAGE_KEY);
        return val && val.trim() ? val : null;
    } catch {
        return null;
    }
}

function writePersistedActiveTabId(tabId: string | null): void {
    try {
        if (typeof localStorage === "undefined") return;
        if (tabId) {
            localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, tabId);
        } else {
            localStorage.removeItem(ACTIVE_TAB_STORAGE_KEY);
        }
    } catch {
        // 忽略存储不可用异常
    }
}

// 将滚动比例限制在 [0, 1] 区间
function clampScrollRatio(ratio: number): number {
    if (!Number.isFinite(ratio)) return 0;
    return Math.max(0, Math.min(1, ratio));
}

// 根据文件路径识别文档类型
function detectDocumentKind(filePath: string | null): DocumentKind {
    if (!filePath) return "untitled";
    return filePath.toLowerCase().endsWith(".mdz") ? "mdz" : "md";
}

// 统一构造默认标签对象
function buildDefaultTab(params: {
    id: string;
    fileName: string;
    filePath: string | null;
    showWelcomePlaceholder: boolean;
}): DocumentTab {
    const kind = detectDocumentKind(params.filePath);
    return {
        id: params.id,
        fileName: params.fileName,
        filePath: params.filePath,
        kind,
        isDirty: false,
        isReadOnly: false,
        isSourceMode: false,
        showWelcomePlaceholder: params.showWelcomePlaceholder,
        isFileMissing: false,
        isExternallyModified: false,
        lastKnownMtime: null,
        isEncrypted: kind === "mdz",
        cacheId: null,
        lastCachedAt: null,
        lastError: "none",
        cursorState: null,
        scrollStates: {
            source: { ratio: 0 },
            markdown: { ratio: 0 },
        },
        createdAt: null,
        modifiedAt: null,
    };
}

export const useDocumentStore = defineStore("document", () => {
    const settingsStore = useSettingsStore();
    const recentFilesStore = useRecentFilesStore();
    // 当前打开的所有标签页
    const tabs = ref<DocumentTab[]>([]);
    // 当前激活标签页 ID
    const activeTabId = ref<string | null>(null);
    // 各标签页对应的 Markdown 正文内存态
    const tabContents = ref<Record<string, string>>({});
    // 各标签页版本号，用于跨视图防回环
    const tabVersions = ref<Record<string, number>>({});
    // 各标签页最后写入来源
    const tabLastWriters = ref<Record<string, "markdown" | "source" | "system">>({});
    // 各标签页原始换行符风格
    const tabLineEndings = ref<Record<string, LineEnding>>({});
    // 各标签页是否包含受保护异构块
    const tabProtectedFlags = ref<Record<string, boolean>>({});
    // 各标签页用于判定脏状态的基准线正文
    const tabBaselineContents = ref<Record<string, string>>({});
    // 各标签页统一的撤销/重做历史栈（可视化与源码模式共用，严格按 tabId 隔离）
    interface TabHistoryEntry {
        undoStack: string[];
        redoStack: string[];
    }
    const tabHistoryStacks = ref<Record<string, TabHistoryEntry>>({});
    // 标记当前是否正在执行本标签的 undo/redo 回放，防止回放触发的新增入栈
    const isApplyingTabHistory = ref<boolean>(false);
    // 多选标签选区（只包含顶部栏可见的 tab；由 Tabbar 的 rangeTabSelection 传 visibleIds 保证）
    const selectedTabIds = ref<Set<string>>(new Set());
    // Shift 连选的锚点（最后一次普通点击 / Ctrl 点击的 tab id）
    const selectionAnchorId = ref<string | null>(null);
    // 当前激活的侧边栏视图
    const currentSidebarView = ref<SidebarView>(null);
    // 脏标签发生外部修改时待确认的冲突信息
    const externalConflictPrompt = ref<{ tabId: string; fileName: string } | null>(null);
    // 关闭脏标签时的确认状态
    const closeConfirmPrompt = ref<{ tabId: string; fileName: string } | null>(null);
    // 批量关闭时的待处理标签 ID 队列
    const pendingCloseQueue = ref<string[]>([]);
    // 已关闭的已命名标签栈（后进先出，LIFO）
    const closedNamedTabsStack = ref<string[]>([]);
    const MAX_CLOSED_TABS_HISTORY = 20;
    // 待重命名的目标标签 ID（供快捷键/外部动作声明意图，由标签栏消费）
    const pendingRenameTabId = ref<string | null>(null);
    // 保存失败（无权限或目录/文件不存在）时引导另存为的弹窗状态
    const saveRetryPrompt = ref<{ tabId: string; fileName: string; reason: string } | null>(null);
    // 各标签缓存防抖计时器
    const cacheDebounceTimers = new Map<string, ReturnType<typeof setTimeout>>();
    // 各标签连续编辑最大等待起点时间戳
    const cacheMaxWaitStart = new Map<string, number>();
    // 各标签上次已成功写入缓存的签名
    const lastCachedSignatures = new Map<string, string>();
    // 正在执行缓存写入的标签集合（用于 .mdz 排队合并）
    const cacheInFlightTabs = new Set<string>();
    // 写入期间又产生新改动的待补写标签集合
    const cachePendingResyncTabs = new Set<string>();

    // 已授权/可达目录列表（存放打开文件所在目录；允许向下进入子目录，仅允许回到已授权目录）
    const allowedDirectories = ref<string[]>([]);
    // 当前侧边栏“当前目录”正在浏览的文件夹路径
    const currentBrowseDirectory = ref<string | null>(null);

    // 记录文件所在目录到允许目录数组（若已有父/祖先目录已授权，可按需保留或补充）
    function grantDirectoryAccess(filePath: string | null | undefined) {
        const dir = getDirectoryPath(filePath);
        if (!dir) return;
        const normDir = normalizeDirectoryPath(dir);
        const exists = allowedDirectories.value.some(
            (item) => normalizeDirectoryPath(item) === normDir,
        );
        if (!exists) {
            allowedDirectories.value.push(dir);
        }
        if (!currentBrowseDirectory.value) {
            currentBrowseDirectory.value = dir;
        }
    }

    // 判断某个目标目录是否在允许访问范围内（属于任一已授权目录或其子目录）
    function isDirectoryAllowed(targetDir: string | null | undefined): boolean {
        if (!targetDir) return false;
        return allowedDirectories.value.some((root) =>
            isSameOrSubdirectory(targetDir, root),
        );
    }

    // 获取当前浏览目录的可访问父目录（若父目录不在允许范围内则返回 null）
    const accessibleParentDirectory = computed(() => {
        const cur = currentBrowseDirectory.value;
        if (!cur) return null;
        const parent = getDirectoryPath(cur);
        if (!parent) return null;
        if (normalizeDirectoryPath(parent) === normalizeDirectoryPath(cur)) return null;
        return isDirectoryAllowed(parent) ? parent : null;
    });

    // 切换当前侧边栏浏览目录（仅允许进入已授权目录及其子目录）
    function setBrowseDirectory(targetDir: string | null): boolean {
        if (!targetDir) {
            currentBrowseDirectory.value = null;
            return true;
        }
        if (!isDirectoryAllowed(targetDir)) {
            return false;
        }
        currentBrowseDirectory.value = targetDir;
        return true;
    }

    // 返回上一级目录（不可访问时返回 false）
    function goToParentDirectory(): boolean {
        if (!accessibleParentDirectory.value) return false;
        currentBrowseDirectory.value = accessibleParentDirectory.value;
        return true;
    }

    // 关闭标签后按规则清理不再被引用的目录
    function revokeDirectoryIfUnused(closedFilePath: string | null | undefined) {
        const closedDir = getDirectoryPath(closedFilePath);
        if (!closedDir) return;
        const normClosedDir = normalizeDirectoryPath(closedDir);

        const idx = allowedDirectories.value.findIndex(
            (item) => normalizeDirectoryPath(item) === normClosedDir,
        );
        if (idx === -1) return;

        // 检查剩余已打开标签中，是否有标签同属于 closedDir 或其子目录
        const stillInUse = tabs.value.some((t) => {
            const tabDir = getDirectoryPath(t.filePath);
            if (!tabDir) return false;
            return isSameOrSubdirectory(tabDir, closedDir);
        });

        if (stillInUse) return;

        allowedDirectories.value.splice(idx, 1);

        // 若当前浏览目录已不再被允许访问，切回当前激活标签目录或清空
        if (
            currentBrowseDirectory.value &&
            !isDirectoryAllowed(currentBrowseDirectory.value)
        ) {
            const activeDir = getDirectoryPath(activeTab.value?.filePath);
            if (activeDir && isDirectoryAllowed(activeDir)) {
                currentBrowseDirectory.value = activeDir;
            } else {
                currentBrowseDirectory.value = allowedDirectories.value[0] ?? null;
            }
        }
    }

    // 生成标签当前缓存签名：内容没变、模式与路径没变时跳过写盘
    function buildCacheSignature(tab: DocumentTab, content: string): string {
        return JSON.stringify({
            content,
            kind: tab.kind,
            fileName: tab.fileName,
            filePath: tab.filePath ?? "",
            isSourceMode: tab.isSourceMode,
        });
    }

    // 清除指定标签的防抖与最大等待计时器
    function clearTabCacheTimers(tabId: string) {
        const timer = cacheDebounceTimers.get(tabId);
        if (timer) {
            clearTimeout(timer);
            cacheDebounceTimers.delete(tabId);
        }
        cacheMaxWaitStart.delete(tabId);
    }

    // 清理标签所有缓存调度状态（关闭标签时调用）
    function cleanupTabCacheState(tabId: string) {
        clearTabCacheTimers(tabId);
        lastCachedSignatures.delete(tabId);
        cacheInFlightTabs.delete(tabId);
        cachePendingResyncTabs.delete(tabId);
    }

    // 立即尝试将指定标签写入加密缓存（签名相同跳过，.mdz 写入中排队合并）
    async function flushTabCacheNow(tabId: string): Promise<void> {
        clearTabCacheTimers(tabId);

        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab) return;

        const content = tabContents.value[tabId] ?? "";
        // 未命名且完全空白、且此前从未缓存过的标签跳过首轮无效写盘
        if (!tab.filePath && !tab.cacheId && isBlankMarkdown(content)) {
            return;
        }

        const signature = buildCacheSignature(tab, content);
        if (lastCachedSignatures.get(tabId) === signature) {
            return;
        }

        if (cacheInFlightTabs.has(tabId)) {
            cachePendingResyncTabs.add(tabId);
            return;
        }

        cacheInFlightTabs.add(tabId);
        try {
            const targetCacheId = tab.cacheId || tab.id;
            const requestFilePath = tab.filePath;
            const requestKind = tab.kind;
            const entry = await cacheService.upsertDraftCache({
                cacheId: targetCacheId,
                tabId: tab.id,
                fileName: tab.fileName,
                filePath: requestFilePath,
                kind: requestKind,
                content,
                isDirty: tab.isDirty,
                isSourceMode: tab.isSourceMode,
                updatedAt: Date.now(),
            });

            if (entry) {
                const latestTab = tabs.value.find((item) => item.id === tabId);
                if (
                    latestTab &&
                    latestTab.filePath === requestFilePath &&
                    latestTab.kind === requestKind
                ) {
                    latestTab.cacheId = entry.cacheId;
                    latestTab.lastCachedAt = entry.updatedAt;
                }
                lastCachedSignatures.set(tabId, signature);
            }
        } finally {
            cacheInFlightTabs.delete(tabId);
            if (cachePendingResyncTabs.has(tabId)) {
                cachePendingResyncTabs.delete(tabId);
                void flushTabCacheNow(tabId);
            }
        }
    }

    // 按 .md 与 .mdz 差异化防抖 + 最大等待间隔调度缓存写入
    function scheduleTabCache(tabId: string) {
        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab) return;

        const isMdz = tab.kind === "mdz";
        const debounceMs = isMdz ? 2500 : 1000;
        const maxWaitMs = isMdz ? 8000 : 4000;

        const existingTimer = cacheDebounceTimers.get(tabId);
        if (existingTimer) {
            clearTimeout(existingTimer);
        }

        const now = Date.now();
        const waitStart = cacheMaxWaitStart.get(tabId) ?? now;
        if (!cacheMaxWaitStart.has(tabId)) {
            cacheMaxWaitStart.set(tabId, now);
        }

        // 连续输入达到最大等待上限时立即刷盘
        if (now - waitStart >= maxWaitMs) {
            void flushTabCacheNow(tabId);
            return;
        }

        const timer = setTimeout(() => {
            void flushTabCacheNow(tabId);
        }, debounceMs);
        cacheDebounceTimers.set(tabId, timer);
    }

    // 启动时从加密草稿缓存还原“已打开标签”（异常或损坏条目自动跳过）
    async function restoreSessionFromCache(): Promise<number> {
        const entries = await cacheService.listDraftCaches();
        if (!Array.isArray(entries) || entries.length === 0) {
            return 0;
        }

        // 按缓存更新时间升序还原，使最新更新的标签排在后面或按既定顺序呈现
        const sorted = [...entries].sort(
            (a, b) => (a.updatedAt ?? 0) - (b.updatedAt ?? 0),
        );

        let restoredCount = 0;
        let firstRestoredId: string | null = null;

        for (const item of sorted) {
            const p = item?.payload;
            if (!p || typeof p.content !== "string") continue;

            const normalizedContent = normalizeMarkdown(p.content, {
                lineEnding: "\n",
                trailingNewline: false,
            });
            const kind: DocumentKind =
                p.kind === "mdz" || p.kind === "md" || p.kind === "untitled"
                    ? p.kind
                    : detectDocumentKind(p.filePath ?? null);

            const tabId = p.tabId || crypto.randomUUID();
            if (tabs.value.some((t) => t.id === tabId)) continue;

            const filePath = p.filePath || null;
            const defaultUntitledName = `${readStoreI18nText(
                "topbar.newTabName",
                "未命名",
            )} 1`;
            const fileName =
                p.fileName ||
                (filePath ? filePath.split(/[/\\]/).pop() : null) ||
                defaultUntitledName;

            const resolvedFileName =
                (filePath ? filePath.split(/[/\\]/).pop() : null) ||
                p.fileName ||
                defaultUntitledName;

            const tab: DocumentTab = {
                ...buildDefaultTab({
                    id: tabId,
                    fileName: resolvedFileName,
                    filePath,
                    showWelcomePlaceholder:
                        !filePath && isBlankMarkdown(normalizedContent),
                }),
                kind: filePath ? detectDocumentKind(filePath) : kind,
                isDirty: filePath ? false : Boolean(p.isDirty),
                isSourceMode: Boolean(p.isSourceMode),
                isEncrypted:
                    kind === "mdz" ||
                    Boolean(filePath?.toLowerCase().endsWith(".mdz")),
                cacheId: item.cacheId || p.cacheId || tabId,
                lastCachedAt: item.updatedAt || p.updatedAt || Date.now(),
            };

            tabs.value.push(tab);
            if (filePath) {
                grantDirectoryAccess(filePath);
                try {
                    const diskFile = await fileService.readFile(filePath);
                    if (diskFile) {
                        const normalizedDisk = normalizeMarkdown(diskFile.content, {
                            lineEnding: "\n",
                            trailingNewline: false,
                        });
                        const hasUnsavedCachedDraft =
                            Boolean(p.isDirty) && normalizedContent !== normalizedDisk;

                        applyFileContentToTab(
                            tab,
                            filePath,
                            diskFile.content,
                            typeof diskFile.mtime === "number"
                                ? diskFile.mtime
                                : null,
                            Boolean(diskFile.isReadOnly),
                            typeof diskFile.createdAt === "number"
                                ? diskFile.createdAt
                                : null,
                        );

                        if (hasUnsavedCachedDraft) {
                            tabContents.value[tabId] = normalizedContent;
                            tabBaselineContents.value[tabId] = normalizedDisk;
                            tab.isDirty = true;
                            syncTabEngineMetadata(tabId, normalizedContent);
                            refreshTabStats(tabId, normalizedContent);
                        }

                        tab.cacheId = item.cacheId || p.cacheId || tabId;
                        tab.lastCachedAt =
                            item.updatedAt || p.updatedAt || Date.now();
                    } else {
                        tab.isFileMissing = true;
                        tab.lastError = "file_missing";
                        tab.isDirty = Boolean(p.isDirty) || !isBlankMarkdown(normalizedContent);
                        tabContents.value[tabId] = normalizedContent;
                        tabLineEndings.value[tabId] = "\n";
                        tabBaselineContents.value[tabId] = normalizedContent;
                        tabVersions.value[tabId] = 0;
                        tabLastWriters.value[tabId] = "system";
                        syncTabEngineMetadata(tabId, normalizedContent);
                        refreshTabStats(tabId, normalizedContent);
                    }
                } catch {
                    // 区分“文件真的丢失”和“读取瞬时失败”：
                    // 能拿到 metadata 说明文件还在，应标 io_error 而非 file_missing。
                    const probe = await fileService.getFileMetadata(filePath);
                    if (probe) {
                        tab.isFileMissing = false;
                        tab.lastError = "io_error";
                    } else {
                        tab.isFileMissing = true;
                        tab.lastError = "file_missing";
                    }
                    tab.isDirty = Boolean(p.isDirty) || !isBlankMarkdown(normalizedContent);
                    tabContents.value[tabId] = normalizedContent;
                    tabLineEndings.value[tabId] = "\n";
                    tabBaselineContents.value[tabId] = normalizedContent;
                    tabVersions.value[tabId] = 0;
                    tabLastWriters.value[tabId] = "system";
                    syncTabEngineMetadata(tabId, normalizedContent);
                    refreshTabStats(tabId, normalizedContent);
                }
            } else {
                tab.isDirty = Boolean(p.isDirty) || !isBlankMarkdown(normalizedContent);
                tabContents.value[tabId] = normalizedContent;
                tabLineEndings.value[tabId] = "\n";
                tabBaselineContents.value[tabId] = normalizedContent;
                tabVersions.value[tabId] = 0;
                tabLastWriters.value[tabId] = "system";
                syncTabEngineMetadata(tabId, normalizedContent);
                refreshTabStats(tabId, normalizedContent);
            }
            lastCachedSignatures.set(
                tabId,
                buildCacheSignature(tab, tabContents.value[tabId] ?? normalizedContent),
            );

            if (!firstRestoredId) {
                firstRestoredId = tabId;
            }
            restoredCount++;
        }

        if (restoredCount > 0 && !activeTabId.value) {
            const persistedActiveId = readPersistedActiveTabId();
            const matchedTab = persistedActiveId
                ? tabs.value.find((t) => t.id === persistedActiveId)
                : null;
            activeTabId.value = matchedTab ? matchedTab.id : firstRestoredId;
            if (activeTabId.value) {
                writePersistedActiveTabId(activeTabId.value);
            }
        }

        if (restoredCount > 0 && !currentBrowseDirectory.value) {
            const currentActive = tabs.value.find((t) => t.id === activeTabId.value);
            const activeDir = getDirectoryPath(currentActive?.filePath);
            if (activeDir && isDirectoryAllowed(activeDir)) {
                currentBrowseDirectory.value = activeDir;
            } else {
                currentBrowseDirectory.value = allowedDirectories.value[0] ?? null;
            }
        }

        return restoredCount;
    }

    // 当前激活的标签对象
    const activeTab = computed(() => {
        return tabs.value.find((tab) => tab.id === activeTabId.value) || null;
    });

    // 当前激活标签的 Markdown 正文
    const activeContent = computed(() => {
        if (!activeTabId.value) return "";
        return tabContents.value[activeTabId.value] ?? "";
    });

    // 当前激活标签的版本号
    const activeContentVersion = computed(() => {
        if (!activeTabId.value) return 0;
        return tabVersions.value[activeTabId.value] ?? 0;
    });

    // 当前激活标签的最后写入来源
    const activeContentLastWriter = computed(() => {
        if (!activeTabId.value) return "system";
        return tabLastWriters.value[activeTabId.value] ?? "system";
    });

    // 当前激活标签是否包含受保护异构块
    const activeHasProtectedBlocks = computed(() => {
        if (!activeTabId.value) return false;
        return Boolean(tabProtectedFlags.value[activeTabId.value]);
    });

    // 是否存在未保存修改的标签
    const hasUnsavedTabs = computed(() => {
        return tabs.value.some((tab) => tab.isDirty);
    });

    // 同步解析引擎元数据
    function syncTabEngineMetadata(tabId: string, rawOrNormalizedText: string) {
        const parsed = parseMarkdown(rawOrNormalizedText);
        tabProtectedFlags.value[tabId] = parsed.hasProtectedBlocks;
        return parsed;
    }

    // 递增版本号并记录写入来源
    function bumpVersion(tabId: string, writer: "markdown" | "source" | "system") {
        tabVersions.value[tabId] = (tabVersions.value[tabId] || 0) + 1;
        tabLastWriters.value[tabId] = writer;
    }

    // 对比基准线计算当前是否处于脏状态
    function computeTabDirtyState(tab: DocumentTab, normalizedContent: string): boolean {
        if (!tab.filePath) {
            return !isBlankMarkdown(normalizedContent);
        }
        const baseline = tabBaselineContents.value[tab.id] ?? "";
        return normalizedContent !== baseline;
    }

    // 新建未命名空白标签
    function createNewTab() {
        const baseName = readStoreI18nText("topbar.newTabName", "未命名");
        const existingNames = new Set(tabs.value.map((t) => t.fileName.trim()));
        let num = 1;
        let newFileName = `${baseName} ${num}`;

        while (existingNames.has(newFileName)) {
            num++;
            newFileName = `${baseName} ${num}`;
        }

        const emptyDoc = createEmptyDocument("\n");
        const newId = crypto.randomUUID();
        const newTab = buildDefaultTab({
            id: newId,
            fileName: newFileName,
            filePath: null,
            showWelcomePlaceholder: true,
        });

        tabs.value.push(newTab);
        tabContents.value[newId] = exportDocumentMarkdown(emptyDoc, {
            trailingNewline: false,
        });
        tabLineEndings.value[newId] = "\n";
        tabProtectedFlags.value[newId] = false;
        tabBaselineContents.value[newId] = "";
        tabVersions.value[newId] = 0;
        tabLastWriters.value[newId] = "system";
        refreshTabStats(newId, tabContents.value[newId] ?? "");

        activeTabId.value = newId;
    }

    // 将磁盘文件内容写入已存在或新建的标签页
    function applyFileContentToTab(
        tab: DocumentTab,
        filePath: string,
        rawContent: string,
        mtime: number | null = null,
        isReadOnly = false,
        createdAt: number | null = null,
    ) {
        clearTabCacheTimers(tab.id);
        const parsed = parseMarkdown(rawContent);
        const detectedLineEnding = parsed.document.lineEnding ?? "\n";
        const normalizedMemoryContent = normalizeMarkdown(rawContent, {
            lineEnding: "\n",
            trailingNewline: false,
        });
        const kind = detectDocumentKind(filePath);

        tab.fileName = filePath.split(/[/\\]/).pop() || "未命名.md";
        tab.filePath = filePath;
        tab.kind = kind;
        tab.isDirty = false;
        tab.isReadOnly = isReadOnly;
        tab.showWelcomePlaceholder =
            isBlankMarkdown(normalizedMemoryContent) && !isReadOnly;
        tab.isFileMissing = false;
        tab.isExternallyModified = false;
        tab.lastKnownMtime = mtime;
        tab.isEncrypted = kind === "mdz";
        tab.cacheId = null;
        tab.lastCachedAt = null;
        tab.lastError = "none";
        if (typeof createdAt === "number") {
            tab.createdAt = createdAt;
        }
        if (mtime !== null) {
            tab.modifiedAt = mtime;
        }

        tabContents.value[tab.id] = normalizedMemoryContent;
        tabLineEndings.value[tab.id] = detectedLineEnding;
        tabProtectedFlags.value[tab.id] = parsed.hasProtectedBlocks;
        tabBaselineContents.value[tab.id] = normalizedMemoryContent;

        bumpVersion(tab.id, "system");
        refreshTabStats(tab.id, normalizedMemoryContent);
        recentFilesStore.recordFile(filePath);
        grantDirectoryAccess(filePath);
        const openedDir = getDirectoryPath(filePath);
        if (openedDir) {
            currentBrowseDirectory.value = openedDir;
        }
    }

    // 检查单个已落盘标签的外部修改与文件存在状态
    async function checkExternalFileStatus(
        targetTab: DocumentTab,
        options: { promptOnDirty?: boolean; reloadClean?: boolean } = {},
    ): Promise<{ status: "ok" | "missing" | "reloaded" | "conflict" }> {
        const { promptOnDirty = true, reloadClean = true } = options;
        if (!targetTab.filePath) {
            return { status: "ok" };
        }

        try {
            // 读不到元数据时先重试一次，过滤瞬时 IO/占用/文件替换窗口期，避免误判 missing
            let meta = await fileService.getFileMetadata(targetTab.filePath);
            if (!meta) {
                await new Promise((resolve) => setTimeout(resolve, 60));
                meta = await fileService.getFileMetadata(targetTab.filePath);
            }
            if (!meta) {
                targetTab.isFileMissing = true;
                targetTab.lastError = "file_missing";
                return { status: "missing" };
            }

            targetTab.isFileMissing = false;
            if (typeof meta.createdAt === "number") {
                targetTab.createdAt = meta.createdAt;
            }
            const latestMtime = typeof meta.mtime === "number" ? meta.mtime : null;
            if (latestMtime !== null) {
                targetTab.modifiedAt = latestMtime;
            }
            const hasExternalChange =
                latestMtime !== null &&
                targetTab.lastKnownMtime !== null &&
                latestMtime !== targetTab.lastKnownMtime;

            if (!hasExternalChange) {
                targetTab.isExternallyModified = false;
                if (targetTab.lastError === "externally_modified") {
                    targetTab.lastError = "none";
                }
                return { status: "ok" };
            }

            // 干净标签直接重载磁盘版本，脏标签则标记冲突并按需弹确认框
            if (!targetTab.isDirty && reloadClean) {
                const latest = await fileService.readFile(targetTab.filePath);
                if (!latest) {
                    // 与外层 catch 分支对齐：读取失败也要显式标记 isFileMissing
                    targetTab.isFileMissing = true;
                    targetTab.lastError = "file_missing";
                    return { status: "missing" };
                }
                applyFileContentToTab(
                    targetTab,
                    targetTab.filePath,
                    latest.content,
                    typeof latest.mtime === "number" ? latest.mtime : latestMtime,
                    Boolean(latest.isReadOnly ?? meta.isReadOnly),
                );
                return { status: "reloaded" };
            }

            targetTab.isExternallyModified = true;
            targetTab.lastError = "externally_modified";
            if (promptOnDirty) {
                externalConflictPrompt.value = {
                    tabId: targetTab.id,
                    fileName: targetTab.fileName,
                };
            }
            return { status: "conflict" };
        } catch {
            targetTab.isFileMissing = true;
            targetTab.lastError = "file_missing";
            return { status: "missing" };
        }
    }

    // 处理已打开同路径标签：先切过去，再检查文件丢失与外部修改
    async function handleExistingTab(existingTab: DocumentTab, filePath: string): Promise<boolean> {
        existingTab.filePath = filePath;
        activeTabId.value = existingTab.id;
        refreshTabStats(existingTab.id, tabContents.value[existingTab.id] ?? "");

        const res = await checkExternalFileStatus(existingTab, {
            promptOnDirty: true,
            reloadClean: true,
        });
        return res.status !== "missing";
    }

    // 响应外部修改冲突弹窗选择：true 为放弃修改并重载磁盘版本，false 为保留当前修改并覆盖保存
    async function confirmExternalReload(tabId: string, reload: boolean): Promise<boolean> {
        const tab = tabs.value.find((item) => item.id === tabId);
        if (externalConflictPrompt.value?.tabId === tabId) {
            externalConflictPrompt.value = null;
        }
        if (!tab || !tab.filePath) return false;

        // 保留当前修改：直接写入并覆盖磁盘版本，成功后更新状态与基准线
        if (!reload) {
            if (tab.isReadOnly) return false;
            const { contentToSave, normalizedMemory } = buildSavePayload(tab.id);
            try {
                const success = await fileService.saveFile(tab.filePath, contentToSave);
                if (!success) return false;
                await finalizeSavedTab(tab, tab.filePath, normalizedMemory);
                return true;
            } catch (error) {
                handleSaveError(tab, error);
                return false;
            }
        }

        // 重新加载：放弃当前修改，用磁盘最新版本刷新当前标签
        try {
            if (tab.kind === "mdz") {
                await mdzService.reloadWorkspace(tab.filePath);
            }
            const latest = await fileService.readFile(tab.filePath);
            if (!latest) {
                tab.isFileMissing = true;
                tab.lastError = "file_missing";
                return false;
            }

            applyFileContentToTab(
                tab,
                tab.filePath,
                latest.content,
                typeof latest.mtime === "number" ? latest.mtime : null,
                Boolean(latest.isReadOnly),
            );
            return true;
        } catch {
            tab.isFileMissing = true;
            tab.lastError = "file_missing";
            return false;
        }
    }

    // 按指定路径打开文件（供单开、批量打开、最近文件等复用）
    async function openFileAtPath(
        targetPath: string,
        preloaded?: {
            content: string;
            createdAt?: number | null;
            mtime?: number | null;
            isReadOnly?: boolean;
        },
    ): Promise<boolean> {
        if (!targetPath) return false;

        const existingTab = tabs.value.find((t) => t.filePath === targetPath);
        if (existingTab) {
            return handleExistingTab(existingTab, targetPath);
        }

        const loaded = preloaded ?? (await fileService.readFile(targetPath));
        if (!loaded) return false;

        const createdAt =
            typeof loaded.createdAt === "number" ? loaded.createdAt : null;
        const mtime = typeof loaded.mtime === "number" ? loaded.mtime : null;
        const isReadOnly = Boolean(loaded.isReadOnly);

        // 仅有一个空白未修改标签时直接复用
        if (
            tabs.value.length === 1 &&
            !tabs.value[0].filePath &&
            !tabs.value[0].isDirty &&
            isBlankMarkdown(tabContents.value[tabs.value[0].id] ?? "")
        ) {
            const target = tabs.value[0];
            target.isSourceMode = false;
            target.cursorState = null;
            target.scrollStates = {
                source: { ratio: 0 },
                markdown: { ratio: 0 },
            };
            applyFileContentToTab(
                target,
                targetPath,
                loaded.content,
                mtime,
                isReadOnly,
                createdAt,
            );
            activeTabId.value = target.id;
            return true;
        }

        const newId = crypto.randomUUID();
        const fileName = targetPath.split(/[/\\]/).pop() || "未命名.md";
        const newTab = buildDefaultTab({
            id: newId,
            fileName,
            filePath: targetPath,
            showWelcomePlaceholder: false,
        });

        tabs.value.push(newTab);
        applyFileContentToTab(
            newTab,
            targetPath,
            loaded.content,
            mtime,
            isReadOnly,
            createdAt,
        );
        activeTabId.value = newId;
        return true;
    }

    // 批量打开多个路径（自动过滤文件夹与非 .md/.mdz 格式）
    async function openFilesAtPaths(paths: string[]): Promise<number> {
        if (!Array.isArray(paths) || paths.length === 0) return 0;

        let openedCount = 0;
        const seen = new Set<string>();

        for (const rawPath of paths) {
            if (typeof rawPath !== "string") continue;
            const filePath = rawPath.trim();
            if (!filePath) continue;

            const dedupKey = filePath.replace(/\\/g, "/").toLowerCase();
            if (seen.has(dedupKey)) continue;
            seen.add(dedupKey);

            // 文件夹通常没有 .md/.markdown/.mdz 后缀，且 getFileMetadata 也会先过滤不支持格式；再额外确认非目录
            const lowerPath = filePath.toLowerCase();
            if (
                !lowerPath.endsWith(".md") &&
                !lowerPath.endsWith(".markdown") &&
                !lowerPath.endsWith(".mdz")
            ) {
                continue;
            }

            try {
                // 若存在 listDirectory 且路径是目录，则跳过（此处优先通过 readFile / getFileMetadata 校验）
                const ok = await openFileAtPath(filePath);
                if (ok) {
                    openedCount++;
                }
            } catch (error) {
                // 拖入文件夹或损坏/非文档文件时跳过，不打断其余合法文件打开
                console.warn(`跳过不支持或无法读取的路径: ${filePath}`, error);
            }
        }

        return openedCount;
    }

    // 弹出文件选择框打开一个或多个本地 .md / .mdz 文件
    async function openDocument(): Promise<boolean> {
        const results = await fileService.openFiles();
        if (results.length === 0) return false;

        let openedAny = false;
        for (const item of results) {
            const ok = await openFileAtPath(item.path, {
                content: item.content,
                createdAt: typeof item.createdAt === "number" ? item.createdAt : null,
                mtime: typeof item.mtime === "number" ? item.mtime : null,
                isReadOnly: Boolean(item.isReadOnly),
            });
            if (ok) {
                openedAny = true;
            }
        }

        return openedAny;
    }

    // 切换指定标签的源码视图模式
    function toggleTabSourceMode(tabId: string | null = activeTabId.value) {
        if (!tabId) return;
        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab) return;
        tab.isSourceMode = !tab.isSourceMode;
        void flushTabCacheNow(tab.id);
    }

    // 切换指定标签的只读模式
    function toggleTabReadOnly(tabId: string | null = activeTabId.value) {
        if (!tabId) return;
        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab) return;
        tab.isReadOnly = !tab.isReadOnly;
    }

    // 设置指定标签的只读模式
    function setTabReadOnly(tabId: string, value: boolean) {
        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab) return;
        tab.isReadOnly = value;
    }

    // 解析保存异常原因并同步标签错误标记
    function handleSaveError(tab: DocumentTab, error: unknown) {
        const rawMsg = error instanceof Error ? error.message : String(error ?? "");
        const lower = rawMsg.toLowerCase();
        const isPermission =
            lower.includes("permission") ||
            lower.includes("access") ||
            lower.includes("eacces") ||
            lower.includes("eperm") ||
            rawMsg.includes("权限");
        const isMissing =
            lower.includes("enoent") ||
            lower.includes("not found") ||
            lower.includes("no such file") ||
            rawMsg.includes("不存在");

        if (isPermission) {
            tab.isReadOnly = true;
            tab.lastError = "permission_denied";
        } else if (isMissing) {
            tab.isFileMissing = true;
            tab.lastError = "file_missing";
        } else {
            tab.lastError = "io_error";
        }

        // 无权限或文件/目录不存在时弹窗引导另存为
        if (isPermission || isMissing) {
            saveRetryPrompt.value = {
                tabId: tab.id,
                fileName: tab.fileName,
                reason: rawMsg || (isPermission ? "Permission denied" : "File or directory not found"),
            };
        }
    }

    // 导出当前标签待写入磁盘的内容与规范化内存态
    function buildSavePayload(tabId: string, overrideRawContent?: string) {
        const rawContent = overrideRawContent ?? tabContents.value[tabId] ?? "";
        const lineEnding = tabLineEndings.value[tabId] ?? "\n";
        const doc = createDocumentFromMarkdown(rawContent);
        const exported = exportDocumentMarkdown(doc, {
            lineEnding,
            trailingNewline: true,
        });
        // 幂等兜底：对导出的 Markdown 再过一遍扩展防转义 / 补尾空格。
        // 保存链路本身走的是项目内部 parser / serializer，通常不会 trim 尾空格，
        // 但这层幂等保障可以防止未来 parser / serializer 行为调整导致 Stack 空项
        // `(stack) ` 的尾空格被吞掉；对已正确的文本无副作用。
        const contentToSave = applyExtensionAntiEscape(exported);
        const normalizedMemory = normalizeMarkdown(contentToSave, {
            lineEnding: "\n",
            trailingNewline: false,
        });
        return { contentToSave, normalizedMemory };
    }

    // 在确定目标保存路径后，迁移文档引用的本地图片并重写 Markdown 相对路径
    async function migrateImagesForSavedTarget(
        tab: DocumentTab,
        targetPath: string,
    ): Promise<{ contentToSave: string; normalizedMemory: string; migratedCount: number }> {
        const previousFilePath = tab.filePath;
        const targetFileName = targetPath.split(/[/\\]/).pop() || tab.fileName;
        const currentRaw = tabContents.value[tab.id] ?? "";

        const { content: migratedRaw, migratedCount } = await migrateDocumentImagesOnSave({
            markdownContent: currentRaw,
            previousFilePath,
            targetFilePath: targetPath,
            targetFileName,
        });

        const payload = buildSavePayload(tab.id, migratedRaw);
        return { ...payload, migratedCount };
    }

    // 保存成功时统一更新基准线、状态标记与统计
    async function finalizeSavedTab(tab: DocumentTab, filePath: string, normalizedMemory: string) {
        // 保存成功后先清掉还没触发的防抖定时器 + 旧的缓存签名，
        // 防止旧定时器醒来后把旧内容写进缓存、或旧签名挡掉这次的新写入。
        clearTabCacheTimers(tab.id);
        lastCachedSignatures.delete(tab.id);

        if (tabContents.value[tab.id] !== normalizedMemory) {
            tabContents.value[tab.id] = normalizedMemory;
            syncTabEngineMetadata(tab.id, normalizedMemory);
            bumpVersion(tab.id, "system");
        }
        const nextKind = detectDocumentKind(filePath);
        tab.filePath = filePath;
        tab.fileName = filePath.split(/[/\\]/).pop() || tab.fileName;
        tab.kind = nextKind;
        tab.isEncrypted = nextKind === "mdz";
        tab.isDirty = false;
        tab.isFileMissing = false;
        tab.isExternallyModified = false;
        tab.lastError = "none";
        tabBaselineContents.value[tab.id] = normalizedMemory;
        refreshTabStats(tab.id, tabContents.value[tab.id] ?? normalizedMemory);
        recentFilesStore.recordFile(filePath);

        // 保存成功后立即把最新内容写入草稿缓存（isDirty: false），
        // 保持“磁盘 + 缓存”始终一致。这样即便软件被强杀、重启电脑，
        // 重启时 restoreSessionFromCache 里的 hasUnsavedCachedDraft 判定为 false，
        // 不会拿旧草稿覆盖刚保存的磁盘内容；同时保留缓存以防磁盘读取失败时兜底。
        const latestContent = tabContents.value[tab.id] ?? normalizedMemory;
        const targetCacheId = tab.cacheId || tab.id;
        try {
            const entry = await cacheService.upsertDraftCache({
                cacheId: targetCacheId,
                tabId: tab.id,
                fileName: tab.fileName,
                filePath: tab.filePath,
                kind: tab.kind,
                content: latestContent,
                isDirty: false,
                isSourceMode: tab.isSourceMode,
                updatedAt: Date.now(),
            });
            if (entry) {
                tab.cacheId = entry.cacheId;
                tab.lastCachedAt = entry.updatedAt;
            }
        } catch {
            // 缓存写入失败不阻塞保存；下次编辑防抖会重试
        }
        lastCachedSignatures.set(
            tab.id,
            buildCacheSignature(tab, latestContent),
        );

        // 保存成功后同步刷新 lastKnownMtime 等元数据，
        // 避免下一次外部检查把本次保存误判为外部修改而触发无谓重载。
        const meta = await fileService.getFileMetadata(filePath);
        if (meta) {
            tab.lastKnownMtime = typeof meta.mtime === "number" ? meta.mtime : null;
            if (typeof meta.mtime === "number") {
                tab.modifiedAt = meta.mtime;
            }
            if (typeof meta.createdAt === "number") {
                tab.createdAt = meta.createdAt;
            }
            tab.isReadOnly = Boolean(meta.isReadOnly);
        } else {
            // 读不到元数据时置空，防止下次 check 拿旧 mtime 误判为外部修改
            tab.lastKnownMtime = null;
        }

        if (typeof window !== "undefined") {
            window.dispatchEvent(
                new CustomEvent("finchmark:document-path-changed", {
                    detail: {
                        tabId: tab.id,
                        filePath,
                        fileName: tab.fileName,
                    },
                }),
            );

            if (tab.cacheId) {
                void import("@tauri-apps/api/core")
                    .then(({ invoke }) =>
                        invoke("remove_draft_image_cache", { cacheId: tab.cacheId }),
                    )
                    .catch(() => { });
            }
        }
    }

    // 计算另存为时的推荐目录（原文件丢失优先用原父目录，未命名复用已有已落盘标签目录）
    function resolvePreferredSaveDirectory(tab: DocumentTab): string | null {
        const fromSelf = getDirectoryPath(tab.filePath);
        if (fromSelf) return fromSelf;

        const siblingWithPath = tabs.value.find(
            (item) => item.id !== tab.id && Boolean(item.filePath),
        );
        return getDirectoryPath(siblingWithPath?.filePath);
    }

    // 另存为当前激活文档（先选定目标路径并迁移本地图片、重写相对路径，再写入目标文件）
    async function saveActiveDocumentAs(): Promise<boolean> {
        const tab = activeTab.value;
        if (!tab) return false;

        const { contentToSave: initialContent } = buildSavePayload(tab.id);
        try {
            // 未命名标签：按内容智能推荐（含本地图片 → 推荐 .mdz，否则 .md）；已命名标签：保持原容器类型
            const preferredKind =
                tab.kind === "untitled"
                    ? (hasLocalImageReferences(initialContent) ? "mdz" : "md")
                    : tab.kind;
            const newPath = await fileService.saveFileAs(initialContent, {
                fallbackName: tab.fileName,
                preferredKind,
                preferredDirectory: resolvePreferredSaveDirectory(tab),
                platform: settingsStore.currentPlatform,
            });
            if (!newPath) return false;

            // .mdz → .mdz 另存为到新路径时，fileService.saveFileAs 没传源路径，
            // 先补一次带 source 的 saveMdzAs，让源工作区的图片跟着走到新 .mdz。
            const normalizeComparable = (p: string) =>
                p.trim().replace(/\\/g, "/").toLowerCase();
            if (
                newPath.toLowerCase().endsWith(".mdz") &&
                tab.kind === "mdz" &&
                tab.filePath &&
                normalizeComparable(newPath) !== normalizeComparable(tab.filePath)
            ) {
                try {
                    await mdzService.saveMdzAs(newPath, initialContent, tab.filePath);
                } catch {
                    // source 复用失败时退化为新工作区，不影响整体保存
                }
            }

            const { contentToSave, normalizedMemory, migratedCount } =
                await migrateImagesForSavedTarget(tab, newPath);
            if (migratedCount > 0 || contentToSave !== initialContent) {
                const savedUpdated = await fileService.saveFile(newPath, contentToSave);
                if (!savedUpdated) return false;
            }

            await finalizeSavedTab(tab, newPath, normalizedMemory);
            return true;
        } catch (error) {
            handleSaveError(tab, error);
            return false;
        }
    }

    // 响应保存失败弹窗：true 为走另存为，false 为取消
    async function confirmSaveAsOnFailure(tabId: string, proceedSaveAs: boolean): Promise<boolean> {
        if (saveRetryPrompt.value?.tabId === tabId) {
            saveRetryPrompt.value = null;
        }
        if (!proceedSaveAs) return false;

        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab) return false;

        const { contentToSave: initialContent } = buildSavePayload(tab.id);
        try {
            // 未命名标签：按内容智能推荐（含本地图片 → 推荐 .mdz，否则 .md）；已命名标签：保持原容器类型
            const preferredKind =
                tab.kind === "untitled"
                    ? (hasLocalImageReferences(initialContent) ? "mdz" : "md")
                    : tab.kind;
            const newPath = await fileService.saveFileAs(initialContent, {
                fallbackName: tab.fileName,
                preferredKind,
                preferredDirectory: resolvePreferredSaveDirectory(tab),
                platform: settingsStore.currentPlatform,
            });
            if (!newPath) return false;

            const normalizeComparable = (p: string) =>
                p.trim().replace(/\\/g, "/").toLowerCase();
            if (
                newPath.toLowerCase().endsWith(".mdz") &&
                tab.kind === "mdz" &&
                tab.filePath &&
                normalizeComparable(newPath) !== normalizeComparable(tab.filePath)
            ) {
                try {
                    await mdzService.saveMdzAs(newPath, initialContent, tab.filePath);
                } catch {
                    // source 复用失败时退化为新工作区
                }
            }

            const { contentToSave, normalizedMemory, migratedCount } =
                await migrateImagesForSavedTarget(tab, newPath);
            if (migratedCount > 0 || contentToSave !== initialContent) {
                const savedUpdated = await fileService.saveFile(newPath, contentToSave);
                if (!savedUpdated) return false;
            }

            await finalizeSavedTab(tab, newPath, normalizedMemory);
            return true;
        } catch (error) {
            handleSaveError(tab, error);
            return false;
        }
    }

    // 保存当前激活文档（保存前先核对外部修改，避免静默覆盖；原文件已丢失时直接另存为）
    async function saveActiveDocument(ignoreExternalConflict = false): Promise<boolean> {
        const tab = activeTab.value;
        if (!tab || tab.isReadOnly) return false;

        if (tab.isFileMissing) {
            return await saveActiveDocumentAs();
        }

        if (tab.filePath && !ignoreExternalConflict) {
            const check = await checkExternalFileStatus(tab, {
                promptOnDirty: true,
                reloadClean: true,
            });
            if (check.status === "conflict") {
                return false;
            }
            if (check.status === "missing") {
                return await saveActiveDocumentAs();
            }
        }

        const { contentToSave, normalizedMemory } = buildSavePayload(tab.id);
        try {
            if (tab.filePath) {
                const success = await fileService.saveFile(tab.filePath, contentToSave);
                if (!success) return false;
                await finalizeSavedTab(tab, tab.filePath, normalizedMemory);
                return true;
            }
            return await saveActiveDocumentAs();
        } catch (error) {
            handleSaveError(tab, error);
            return false;
        }
    }

    // 另存为纯 GFM 副本
    async function saveActiveDocumentAsPureGfm(): Promise<string | null> {
        const tab = activeTab.value;
        if (!tab) return null;

        const rawContent = tabContents.value[tab.id] ?? "";
        const lineEnding = tabLineEndings.value[tab.id] ?? "\n";
        const doc = createDocumentFromMarkdown(rawContent);
        const pureGfmContent = exportPureGfmMarkdown(doc, {
            lineEnding,
            trailingNewline: true,
        });

        return fileService.saveFileAs(pureGfmContent);
    }

    // 重命名指定标签及关联磁盘文件（兼容原文件丢失与外部修改状态）
    // 输入非法（清理后为空）时返回 false，由 Tabbar 保持编辑态并全选输入框
    async function renameTab(tabId: string, rawNewName: string): Promise<boolean> {
        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab) return false;

        // 拆 stem + ext：用户输入带 .md/.mdz 时尊重，不带时沿用旧 ext
        const rawTrimmed = (rawNewName ?? "").normalize("NFC").trim();
        if (!rawTrimmed) return false;

        const lowerTrimmed = rawTrimmed.toLowerCase();
        let explicitExt: ".md" | ".markdown" | ".mdz" | "" = "";
        let rawStem = rawTrimmed;
        if (lowerTrimmed.endsWith(".mdz")) {
            explicitExt = ".mdz";
            rawStem = rawTrimmed.slice(0, -4);
        } else if (lowerTrimmed.endsWith(".markdown")) {
            explicitExt = ".markdown";
            rawStem = rawTrimmed.slice(0, -9);
        } else if (lowerTrimmed.endsWith(".md")) {
            explicitExt = ".md";
            rawStem = rawTrimmed.slice(0, -3);
        }

        // 用 fallback="" 检测清理后是否为空
        const sanitizedStem = sanitizeFileBaseName(rawStem, "", 48);
        if (!sanitizedStem) return false;

        // 未命名标签：只改内存显示名，同样走规范化（不带扩展名）
        if (!tab.filePath) {
            tab.fileName = explicitExt
                ? `${sanitizedStem}${explicitExt}`
                : sanitizedStem;
            return true;
        }

        const lastSlashIndex = Math.max(
            tab.filePath.lastIndexOf("/"),
            tab.filePath.lastIndexOf("\\")
        );
        const separator =
            lastSlashIndex >= 0 ? tab.filePath[lastSlashIndex] : "/";
        const dirPath =
            lastSlashIndex >= 0 ? tab.filePath.slice(0, lastSlashIndex) : "";

        const oldFileName =
            lastSlashIndex >= 0 ? tab.filePath.slice(lastSlashIndex + 1) : tab.filePath;
        const dotIndex = oldFileName.lastIndexOf(".");
        const oldExt = dotIndex > 0 ? oldFileName.slice(dotIndex) : "";

        const finalExt = explicitExt || oldExt;
        const finalName = `${sanitizedStem}${finalExt}`;

        const nextPath = dirPath ? `${dirPath}${separator}${finalName}` : finalName;

        // 原文件已丢失时：仅更新内存标签名与类型，不盲目调用磁盘 renameFile
        if (tab.isFileMissing) {
            tab.fileName = finalName;
            tab.kind = detectDocumentKind(nextPath);
            tab.isEncrypted = tab.kind === "mdz";
            return true;
        }

        // 重命名前复核外部修改状态；若存在外部冲突，先交由冲突流程处理，避免静默覆盖
        if (!tab.isExternallyModified) {
            const check = await checkExternalFileStatus(tab, {
                promptOnDirty: true,
                reloadClean: false,
            });
            if (check.status === "conflict") {
                return false;
            }
            if (check.status === "missing") {
                tab.fileName = finalName;
                tab.kind = detectDocumentKind(nextPath);
                tab.isEncrypted = tab.kind === "mdz";
                return true;
            }
        } else if (externalConflictPrompt.value?.tabId !== tab.id) {
            externalConflictPrompt.value = {
                tabId: tab.id,
                fileName: tab.fileName,
            };
            return false;
        }

        if (nextPath === tab.filePath) {
            tab.fileName = finalName;
            return true;
        }

        const conflictTab = tabs.value.find(
            (item) => item.id !== tab.id && item.filePath === nextPath
        );
        if (conflictTab) {
            return false;
        }

        try {
            const previousPath = tab.filePath;
            const renamed = await fileService.renameFile(tab.filePath, nextPath);
            if (!renamed) return false;

            const currentContent = tabContents.value[tab.id] ?? "";
            const assetsSync = await syncOwnedAssetsFolderOnDocumentRename({
                oldFilePath: previousPath,
                newFilePath: nextPath,
                markdownContent: currentContent,
            });
            const finalContent =
                assetsSync.replacedCount > 0 ? assetsSync.content : currentContent;

            tab.filePath = nextPath;
            tab.fileName = finalName;
            tab.kind = detectDocumentKind(nextPath);
            tab.isEncrypted = tab.kind === "mdz";
            tab.isFileMissing = false;
            tab.isExternallyModified = false;
            tab.lastError = "none";

            if (assetsSync.replacedCount > 0) {
                tabContents.value[tab.id] = finalContent;
                syncTabEngineMetadata(tab.id, finalContent);
                bumpVersion(tab.id, "system");
            }

            lastCachedSignatures.set(
                tab.id,
                buildCacheSignature(tab, finalContent),
            );
            refreshTabStats(tab.id, finalContent);
            recentFilesStore.renameFile(previousPath, nextPath);
            if (typeof window !== "undefined") {
                window.dispatchEvent(
                    new CustomEvent("finchmark:document-path-changed", {
                        detail: {
                            tabId: tab.id,
                            filePath: nextPath,
                            fileName: finalName,
                        },
                    }),
                );
            }
            return true;
        } catch (error) {
            handleSaveError(tab, error);
            return false;
        }
    }

    // 更新当前激活标签正文并刷新脏状态与统计
    function updateActiveContent(
        newContent: string,
        source: "markdown" | "source" | "system" = "system"
    ) {
        const tabId = activeTabId.value;
        if (!tabId) return;

        const targetTab = tabs.value.find((item) => item.id === tabId);
        if (!targetTab || targetTab.isReadOnly) return;

        const prevContent = tabContents.value[tabId] ?? "";
        const antiEscapedContent = applyExtensionAntiEscape(newContent);
        const sanitizedContent = normalizeMarkdown(antiEscapedContent, {
            lineEnding: "\n",
            trailingNewline: false,
        });

        if (prevContent === sanitizedContent) return;

        // 仅真实用户输入（可视化或源码视图）且非 undo/redo 回放时记录到该标签的历史栈
        if (
            !isApplyingTabHistory.value &&
            (source === "markdown" || source === "source")
        ) {
            const currentHistory = tabHistoryStacks.value[tabId] ?? {
                undoStack: [],
                redoStack: [],
            };
            const topUndo = currentHistory.undoStack[currentHistory.undoStack.length - 1];
            if (topUndo !== prevContent) {
                tabHistoryStacks.value[tabId] = {
                    undoStack: [...currentHistory.undoStack, prevContent],
                    redoStack: [],
                };
            } else {
                tabHistoryStacks.value[tabId] = {
                    undoStack: [...currentHistory.undoStack],
                    redoStack: [],
                };
            }
        }

        tabContents.value[tabId] = sanitizedContent;

        bumpVersion(tabId, source);
        refreshTabStats(tabId, sanitizedContent);
        syncTabEngineMetadata(tabId, sanitizedContent);

        targetTab.isDirty = computeTabDirtyState(targetTab, sanitizedContent);
        const isEmpty = isBlankMarkdown(sanitizedContent);
        targetTab.showWelcomePlaceholder = isEmpty && !targetTab.isReadOnly;
        scheduleTabCache(tabId);
    }

    // 保存光标状态
    function saveCursorState(tabId: string, state: CursorState | null) {
        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab) return;
        tab.cursorState = state;
    }

    // 读取光标状态
    function getCursorState(tabId: string): CursorState | null {
        const tab = tabs.value.find((item) => item.id === tabId);
        return tab?.cursorState ?? null;
    }

    // 保存指定视图滚动比例
    function saveScrollState(
        tabId: string,
        mode: "source" | "markdown",
        state: ScrollState,
    ) {
        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab) return;
        tab.scrollStates[mode] = {
            ratio: clampScrollRatio(state.ratio),
        };
    }

    // 读取指定视图滚动比例
    function getScrollState(
        tabId: string,
        mode: "source" | "markdown",
    ): ScrollState {
        const tab = tabs.value.find((item) => item.id === tabId);
        const rawRatio = tab?.scrollStates[mode]?.ratio ?? 0;
        return { ratio: clampScrollRatio(rawRatio) };
    }

    // 获取指定标签是否可撤销 / 可重做
    function getTabHistoryAvailability(tabId: string | null = activeTabId.value): {
        canUndo: boolean;
        canRedo: boolean;
    } {
        if (!tabId) return { canUndo: false, canRedo: false };
        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab || tab.isReadOnly) {
            return { canUndo: false, canRedo: false };
        }
        const entry = tabHistoryStacks.value[tabId];
        return {
            canUndo: Boolean(entry && entry.undoStack.length > 0),
            canRedo: Boolean(entry && entry.redoStack.length > 0),
        };
    }

    // 销毁指定标签的全部历史记录（彻底隔离，关闭后不可恢复）
    function clearTabHistory(tabId: string) {
        if (!tabId) return;
        const nextStacks = { ...tabHistoryStacks.value };
        delete nextStacks[tabId];
        tabHistoryStacks.value = nextStacks;
    }

    // 执行指定标签的撤销（默认当前激活标签，严格限定在当前 tabId 内）
    function undoTabHistory(tabId: string | null = activeTabId.value): boolean {
        if (!tabId) return false;
        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab || tab.isReadOnly) return false;

        const entry = tabHistoryStacks.value[tabId];
        if (!entry || entry.undoStack.length === 0) return false;

        const nextUndoStack = [...entry.undoStack];
        const previousContent = nextUndoStack.pop()!;
        const currentContent = tabContents.value[tabId] ?? "";
        const nextRedoStack = [...entry.redoStack, currentContent];

        tabHistoryStacks.value[tabId] = {
            undoStack: nextUndoStack,
            redoStack: nextRedoStack,
        };

        const sanitizedTarget = normalizeMarkdown(previousContent, {
            lineEnding: "\n",
            trailingNewline: false,
        });

        isApplyingTabHistory.value = true;
        try {
            tabContents.value[tabId] = sanitizedTarget;
            bumpVersion(tabId, "system");
            refreshTabStats(tabId, sanitizedTarget);
            syncTabEngineMetadata(tabId, sanitizedTarget);
            tab.isDirty = computeTabDirtyState(tab, sanitizedTarget);
            const isEmpty = isBlankMarkdown(sanitizedTarget);
            tab.showWelcomePlaceholder = isEmpty && !tab.isReadOnly;
            scheduleTabCache(tabId);
        } finally {
            isApplyingTabHistory.value = false;
        }

        return true;
    }

    // 执行指定标签的重做（默认当前激活标签，严格限定在当前 tabId 内）
    function redoTabHistory(tabId: string | null = activeTabId.value): boolean {
        if (!tabId || activeTabId.value !== tabId) return false;
        const tab = tabs.value.find((item) => item.id === tabId);
        if (!tab || tab.isReadOnly) return false;

        const entry = tabHistoryStacks.value[tabId];
        if (!entry || entry.redoStack.length === 0) return false;

        const nextRedoStack = [...entry.redoStack];
        const redoTargetContent = nextRedoStack.pop()!;
        const currentContent = tabContents.value[tabId] ?? "";
        const nextUndoStack = [...entry.undoStack, currentContent];

        const nextStacks = { ...tabHistoryStacks.value };
        nextStacks[tabId] = {
            undoStack: nextUndoStack,
            redoStack: nextRedoStack,
        };
        tabHistoryStacks.value = nextStacks;

        const sanitizedTarget = normalizeMarkdown(redoTargetContent, {
            lineEnding: "\n",
            trailingNewline: false,
        });

        isApplyingTabHistory.value = true;
        try {
            tabContents.value[tabId] = sanitizedTarget;
            bumpVersion(tabId, "system");
            refreshTabStats(tabId, sanitizedTarget);
            syncTabEngineMetadata(tabId, sanitizedTarget);
            tab.isDirty = computeTabDirtyState(tab, sanitizedTarget);
            const isEmpty = isBlankMarkdown(sanitizedTarget);
            tab.showWelcomePlaceholder = isEmpty && !tab.isReadOnly;
            scheduleTabCache(tabId);
        } finally {
            isApplyingTabHistory.value = false;
        }

        return true;
    }

    // 切换当前激活标签
    function setActiveTab(id: string) {
        if (activeTabId.value === id) return;
        const prevTabId = activeTabId.value;
        if (prevTabId) {
            void flushTabCacheNow(prevTabId);
        }
        activeTabId.value = id;
        writePersistedActiveTabId(id);
        refreshTabStats(id, tabContents.value[id] ?? "");

        const tab = tabs.value.find((item) => item.id === id);
        if (tab?.filePath) {
            void checkExternalFileStatus(tab, {
                promptOnDirty: true,
                reloadClean: true,
            });
        }
    }

    // ================= 多选 / 连选 / 拖拽排序（只针对可见 tab） =================

    // 普通点击：点当前激活 tab → 清空选区（bug 2 修复）；否则切 activeTab
    function activateTab(id: string) {
        if (!tabs.value.some((t) => t.id === id)) return;
        if (id === activeTabId.value) {
            // 点击 activeTab 本身：清空选区（恢复到只有 activeTab 的最小选区）
            // clearTabSelection 内部会重置为 {activeTabId}
            clearTabSelection();
            return;
        }
        setActiveTab(id);
    }

    // Ctrl/Cmd 点击：点当前激活 tab → 无变化；否则 toggle 该 tab（不切 activeTab）
    // 选区永远包含 activeTab
    function toggleTabSelection(id: string) {
        if (!tabs.value.some((t) => t.id === id)) return;
        if (id === activeTabId.value) return;
        const next = new Set(selectedTabIds.value);
        if (next.has(id)) {
            next.delete(id);
        } else {
            next.add(id);
        }
        // 确保 activeTab 始终在选区里
        if (activeTabId.value) next.add(activeTabId.value);
        selectedTabIds.value = next;
        selectionAnchorId.value = id;
    }

    // Shift 点击：点当前激活 tab → 无变化；否则从锚点到 id 的可见区间全选
    // 选区永远包含 activeTab；锚点为空时用 activeTab 当起始点
    function rangeTabSelection(id: string, visibleIds: string[]) {
        if (!tabs.value.some((t) => t.id === id)) return;
        if (id === activeTabId.value) return;
        const targetIdx = visibleIds.indexOf(id);
        if (targetIdx === -1) return;

        const anchor = selectionAnchorId.value ?? activeTabId.value;
        const anchorIdx = anchor ? visibleIds.indexOf(anchor) : -1;

        const next = new Set<string>();
        if (activeTabId.value) next.add(activeTabId.value);

        if (anchorIdx === -1) {
            next.add(id);
            selectedTabIds.value = next;
            selectionAnchorId.value = id;
            return;
        }

        const [start, end] =
            anchorIdx <= targetIdx
                ? [anchorIdx, targetIdx]
                : [targetIdx, anchorIdx];

        for (let i = start; i <= end; i++) {
            next.add(visibleIds[i]);
        }
        selectedTabIds.value = next;
        // 锚点保持不动
    }

    // 清空选区：清到只剩 activeTab（size <= 1 时 no-op）
    function clearTabSelection() {
        if (selectedTabIds.value.size <= 1) return;
        if (activeTabId.value) {
            selectedTabIds.value = new Set([activeTabId.value]);
            selectionAnchorId.value = activeTabId.value;
        } else {
            selectedTabIds.value = new Set();
            selectionAnchorId.value = null;
        }
    }

    // 关闭选区内的全部标签
    async function closeSelectedTabs(): Promise<void> {
        if (selectedTabIds.value.size === 0) return;
        const ids = [...selectedTabIds.value];
        await closeTabsBatch(ids);
    }

    // 拖拽重排：把 fromIndex 移到 toIndex（语义 A：插到 index 之前）
    function reorderTabs(fromIndex: number, toIndex: number) {
        const len = tabs.value.length;
        if (fromIndex < 0 || fromIndex >= len) return;
        if (toIndex < 0 || toIndex > len) return;
        if (toIndex === fromIndex || toIndex === fromIndex + 1) return;

        const arr = [...tabs.value];
        const [moved] = arr.splice(fromIndex, 1);
        const actualTo = fromIndex < toIndex ? toIndex - 1 : toIndex;
        arr.splice(actualTo, 0, moved);
        tabs.value = arr;
    }

    // activeTabId 一旦变化 → 清空选区 + 锚点 = 新 active
    // 覆盖所有切 tab 的路径（普通点击/More tabs/Ctrl+T/关闭后切相邻/恢复会话/打开文件）
    watch(
        activeTabId,
        (newId) => {
            if (newId) {
                selectedTabIds.value = new Set([newId]);
                selectionAnchorId.value = newId;
                // 切换标签时，如果 folder 视图正开着，把浏览目录同步到当前标签目录
                // （setActiveTab / handleExistingTab / openFileAtPath 都会改 activeTabId，
                //   watch 是唯一能覆盖全部路径的钩子）
                if (currentSidebarView.value === "folder") {
                    syncBrowseDirectoryToActiveTab();
                }
            } else {
                selectedTabIds.value = new Set();
                selectionAnchorId.value = null;
            }
        },
        { immediate: true },
    );

    function normalizeComparableFilePath(filePath: string): string {
        const norm = filePath.trim().replace(/\\/g, "/");
        return /^[a-zA-Z]:/.test(norm)
            ? norm[0].toLowerCase() + norm.slice(1)
            : norm;
    }

    function pushClosedNamedTab(filePath: string | null | undefined) {
        if (!filePath) return;
        const trimmed = filePath.trim();
        if (!trimmed) return;
        const key = normalizeComparableFilePath(trimmed);
        closedNamedTabsStack.value = [
            ...closedNamedTabsStack.value.filter(
                (item) => normalizeComparableFilePath(item) !== key,
            ),
            trimmed,
        ].slice(-MAX_CLOSED_TABS_HISTORY);
    }

    // 实际销毁标签并清理内存与统计
    function performCloseTab(id: string) {
        const index = tabs.value.findIndex((t) => t.id === id);
        if (index === -1) return;

        // 通知所有编辑浮层（Math / Mermaid 等）在标签关闭前主动关闭。
        // 原因：快捷键关闭（Ctrl/Cmd+W）不触发 pointerdown，浮层的 outside-click 机制不会触发；
        //       点 Tabbar 关闭按钮能消失是 pointerdown 的副作用。走事件总线保证所有关闭路径一致。
        if (typeof document !== "undefined") {
            document.dispatchEvent(new CustomEvent("finchmark:close-editor-popups"));
        }

        const closingTab = tabs.value[index];
        const cacheIdToRemove = closingTab?.cacheId ?? null;

        // 从选区里移除被关的 tab
        if (selectedTabIds.value.has(id)) {
            const next = new Set(selectedTabIds.value);
            next.delete(id);
            selectedTabIds.value = next;
        }
        if (selectionAnchorId.value === id) {
            selectionAnchorId.value = null;
        }

        if (activeTabId.value === id) {
            const nextTab = tabs.value[index + 1] || tabs.value[index - 1];
            activeTabId.value = nextTab ? nextTab.id : null;
            writePersistedActiveTabId(activeTabId.value);
        }

        cleanupTabCacheState(id);
        clearTabHistory(id);
        delete tabContents.value[id];
        delete tabLineEndings.value[id];
        delete tabProtectedFlags.value[id];
        delete tabBaselineContents.value[id];
        delete tabVersions.value[id];
        delete tabLastWriters.value[id];
        clearTabStats(id);

        tabs.value.splice(index, 1);
        pushClosedNamedTab(closingTab?.filePath);
        revokeDirectoryIfUnused(closingTab?.filePath);

        // 释放 .mdz 工作区（.md 路径自动 no-op）
        if (closingTab?.filePath) {
            void mdzService.releaseWorkspace(closingTab.filePath);
        }

        if (cacheIdToRemove) {
            void cacheService.removeDraftCache(cacheIdToRemove);
        }

        const imageDraftCacheId = cacheIdToRemove || (!closingTab?.filePath ? id : null);
        if (imageDraftCacheId) {
            void import("@tauri-apps/api/core")
                .then(({ invoke }) =>
                    invoke("remove_draft_image_cache", { cacheId: imageDraftCacheId }),
                )
                .catch(() => { });
        }

        if (tabs.value.length === 0) {
            createNewTab();
        }
    }

    const canRestoreClosedTab = computed(
        () => closedNamedTabsStack.value.length > 0,
    );

    // 恢复最近关闭的 1 个已命名标签（LIFO；已打开或读取失败则跳过顺延下一条）
    async function restoreLastClosedTab(): Promise<boolean> {
        while (closedNamedTabsStack.value.length > 0) {
            const candidatePath = closedNamedTabsStack.value.pop();
            if (!candidatePath) continue;

            const candidateKey = normalizeComparableFilePath(candidatePath);
            const alreadyOpen = tabs.value.some(
                (t) =>
                    t.filePath &&
                    normalizeComparableFilePath(t.filePath) === candidateKey,
            );
            if (alreadyOpen) {
                continue;
            }

            try {
                const opened = await openFileAtPath(candidatePath);
                if (opened) {
                    return true;
                }
            } catch {
                // 读取失败或文件不存在时跳过，顺延下一条
            }
        }

        return false;
    }

    // 关闭单个标签：脏标签或原文件丢失时先弹确认框，否则直接关闭
    function closeTab(id: string, force = false) {
        const tab = tabs.value.find((t) => t.id === id);
        if (!tab) return;

        if (!force && (tab.isDirty || tab.isFileMissing)) {
            closeConfirmPrompt.value = {
                tabId: tab.id,
                fileName: tab.fileName,
            };
            return;
        }

        performCloseTab(id);
        if (!closeConfirmPrompt.value && pendingCloseQueue.value.length > 0) {
            void flushCloseQueue();
        }
    }

    // 从队列中取出下一个需要确认或可直接关闭的标签
    async function flushCloseQueue(): Promise<void> {
        if (closeConfirmPrompt.value) return;

        while (pendingCloseQueue.value.length > 0) {
            const nextId = pendingCloseQueue.value.shift()!;
            const tab = tabs.value.find((t) => t.id === nextId);
            if (!tab) continue;

            if (tab.isDirty || tab.isFileMissing) {
                closeConfirmPrompt.value = {
                    tabId: tab.id,
                    fileName: tab.fileName,
                };
                return;
            }

            performCloseTab(nextId);
        }
    }

    // 批量关闭指定标签列表（按传入顺序处理）
    async function closeTabsBatch(ids: string[]): Promise<void> {
        const validIds = ids.filter((id) => tabs.value.some((t) => t.id === id));
        if (validIds.length === 0) return;

        pendingCloseQueue.value = [...validIds];
        await flushCloseQueue();
    }

    // 处理关闭确认弹窗选择："save" 保存/另存为后关闭 / "discard" 丢弃并关闭 / "cancel" 取消
    async function resolveCloseConfirm(
        tabId: string,
        action: "save" | "discard" | "cancel",
    ): Promise<boolean> {
        if (closeConfirmPrompt.value?.tabId === tabId) {
            closeConfirmPrompt.value = null;
        }

        if (action === "cancel") {
            pendingCloseQueue.value = [];
            return false;
        }

        if (action === "discard") {
            performCloseTab(tabId);
            await flushCloseQueue();
            return true;
        }

        // 切到该标签执行保存（原文件丢失时走另存为），保存成功后关闭并推进队列
        if (activeTabId.value !== tabId) {
            activeTabId.value = tabId;
        }
        const targetTab = tabs.value.find((t) => t.id === tabId);
        const saved = targetTab?.isFileMissing
            ? await saveActiveDocumentAs()
            : await saveActiveDocument();
        if (!saved) {
            pendingCloseQueue.value = [];
            return false;
        }
        performCloseTab(tabId);
        await flushCloseQueue();
        return true;
    }

    // 将当前浏览目录同步为当前激活标签的目录（有 filePath 且已授权时）
    // 用于：切标签时、打开 folder 侧边栏时，保证侧边栏跟随当前文档
    function syncBrowseDirectoryToActiveTab() {
        const tab = activeTab.value;
        if (!tab?.filePath) return;
        const activeDir = getDirectoryPath(tab.filePath);
        if (!activeDir) return;
        if (!isDirectoryAllowed(activeDir)) return;
        currentBrowseDirectory.value = activeDir;
    }

    // 切换侧边栏视图
    function toggleSidebar(view: Exclude<SidebarView, null>) {
        if (currentSidebarView.value === view) {
            currentSidebarView.value = null;
        } else {
            currentSidebarView.value = view;
            // 打开 folder 视图时，把浏览目录同步为当前激活标签的目录，
            // 避免因其它标签曾打开过 folder 而停留在上一个标签的目录
            if (view === "folder") {
                syncBrowseDirectoryToActiveTab();
            }
        }
    }

    // 判断指定标签当前内容是否为空白（没有任何有效内容）
    function isTabContentBlank(tabId: string): boolean {
        return isBlankMarkdown(tabContents.value[tabId] ?? "");
    }

    // 请求重命名指定标签（默认当前激活标签）
    function requestRenameTab(tabId: string | null = activeTabId.value) {
        if (!tabId) return;
        const exists = tabs.value.some((t) => t.id === tabId);
        if (!exists) return;
        pendingRenameTabId.value = tabId;
    }

    // 消费并清空待重命名标签请求
    function consumeRenameRequest(tabId: string) {
        if (pendingRenameTabId.value === tabId) {
            pendingRenameTabId.value = null;
        }
    }

    // 刷新当前激活标签字数统计
    function refreshActiveTabStats(_locale?: string) {
        const tabId = activeTabId.value;
        if (!tabId) return null;
        return refreshTabStats(tabId, tabContents.value[tabId] ?? "");
    }

    // 关闭/卸载前立即将所有打开标签的未刷盘缓存写入缓存层
    async function flushAllTabsCacheNow(): Promise<void> {
        const tabIds = tabs.value.map((tab) => tab.id);
        if (tabIds.length === 0) return;
        await Promise.allSettled(tabIds.map((id) => flushTabCacheNow(id)));
    }

    onUnmounted(() => {
        void flushAllTabsCacheNow();
        for (const tabId of cacheDebounceTimers.keys()) {
            clearTabCacheTimers(tabId);
        }
    });

    return {
        tabs,
        activeTabId,
        activeTab,
        activeContent,
        activeContentVersion,
        activeContentLastWriter,
        activeHasProtectedBlocks,
        selectedTabIds,
        selectionAnchorId,
        activateTab,
        toggleTabSelection,
        rangeTabSelection,
        clearTabSelection,
        closeSelectedTabs,
        reorderTabs,
        renameTab,
        tabContents,
        currentSidebarView,
        hasUnsavedTabs,
        externalConflictPrompt,
        closeConfirmPrompt,
        saveRetryPrompt,
        createNewTab,
        openFileAtPath,
        openFilesAtPaths,
        openDocument,
        checkExternalFileStatus,
        confirmExternalReload,
        toggleTabSourceMode,
        toggleTabReadOnly,
        setTabReadOnly,
        saveActiveDocument,
        saveActiveDocumentAs,
        confirmSaveAsOnFailure,
        saveActiveDocumentAsPureGfm,
        updateActiveContent,
        saveCursorState,
        getCursorState,
        saveScrollState,
        getScrollState,
        getTabHistoryAvailability,
        clearTabHistory,
        undoTabHistory,
        redoTabHistory,
        setActiveTab,
        closeTab,
        closeTabsBatch,
        resolveCloseConfirm,
        toggleSidebar,
        refreshActiveTabStats,
        isTabContentBlank,
        pendingRenameTabId,
        requestRenameTab,
        consumeRenameRequest,
        closedNamedTabsStack,
        canRestoreClosedTab,
        restoreLastClosedTab,
        flushTabCacheNow,
        flushAllTabsCacheNow,
        restoreSessionFromCache,
        allowedDirectories,
        currentBrowseDirectory,
        accessibleParentDirectory,
        setBrowseDirectory,
        goToParentDirectory,
    };
});
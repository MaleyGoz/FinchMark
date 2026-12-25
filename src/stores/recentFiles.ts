// src/stores/recentFiles.ts — 最近文件状态、持久化与策略控制

import { defineStore } from "pinia";
import { ref } from "vue";

export const RECENT_FILES_LIMIT = 10;
const RECENT_FILES_STORAGE_KEY = "finchmark_recent_files";
const RECORD_HISTORY_STORAGE_KEY = "finchmark_record_recent_files";

export interface RecentFileItem {
    path: string;
    fileName: string;
    kind: "md" | "mdz";
    openedAt: number;
}

function isMacPlatform(): boolean {
    if (typeof navigator === "undefined") return false;
    return /mac|darwin/i.test(navigator.userAgent);
}

function normalizePathKey(filePath: string): string {
    const cleaned = filePath.trim().replace(/\\/g, "/");
    return isMacPlatform() ? cleaned : cleaned.toLowerCase();
}

function detectRecentKind(filePath: string): "md" | "mdz" | null {
    const lower = filePath.trim().toLowerCase();
    if (lower.endsWith(".mdz")) return "mdz";
    if (lower.endsWith(".md")) return "md";
    return null;
}

function extractFileName(filePath: string): string {
    const trimmed = filePath.trim();
    const parts = trimmed.split(/[/\\]/);
    return parts[parts.length - 1] || trimmed;
}

function readRecordHistoryFlag(): boolean {
    try {
        if (typeof localStorage === "undefined") return true;
        return localStorage.getItem(RECORD_HISTORY_STORAGE_KEY) !== "false";
    } catch {
        return true;
    }
}

function writeRecordHistoryFlag(enabled: boolean): void {
    try {
        if (typeof localStorage === "undefined") return;
        localStorage.setItem(RECORD_HISTORY_STORAGE_KEY, String(enabled));
    } catch {
        // 忽略本地存储异常
    }
}

function loadInitialRecentFiles(): RecentFileItem[] {
    try {
        if (typeof localStorage === "undefined") return [];
        const raw = localStorage.getItem(RECENT_FILES_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];

        return parsed
            .filter(
                (item): item is RecentFileItem =>
                    Boolean(item) &&
                    typeof item.path === "string" &&
                    item.path.trim().length > 0 &&
                    typeof item.fileName === "string" &&
                    (item.kind === "md" || item.kind === "mdz"),
            )
            .map((item) => ({
                path: item.path.trim(),
                fileName: item.fileName || extractFileName(item.path),
                kind: item.kind,
                openedAt: typeof item.openedAt === "number" ? item.openedAt : 0,
            }))
            .sort((a, b) => b.openedAt - a.openedAt)
            .slice(0, RECENT_FILES_LIMIT);
    } catch {
        return [];
    }
}

export const useRecentFilesStore = defineStore("recentFiles", () => {
    const recordHistory = ref<boolean>(readRecordHistoryFlag());
    const items = ref<RecentFileItem[]>(loadInitialRecentFiles());

    function persistItems() {
        try {
            if (typeof localStorage === "undefined") return;
            localStorage.setItem(
                RECENT_FILES_STORAGE_KEY,
                JSON.stringify(items.value.slice(0, RECENT_FILES_LIMIT)),
            );
        } catch {
            // 忽略本地存储异常
        }
    }

    // 记录已落盘的 .md / .mdz 文件（去重后置顶，最多保留 10 条）
    function recordFile(filePath: string | null | undefined) {
        if (!recordHistory.value || !filePath) return;
        const trimmed = filePath.trim();
        const kind = detectRecentKind(trimmed);
        if (!kind) return;

        const key = normalizePathKey(trimmed);
        const rest = items.value.filter((entry) => normalizePathKey(entry.path) !== key);

        items.value = [
            {
                path: trimmed,
                fileName: extractFileName(trimmed),
                kind,
                openedAt: Date.now(),
            },
            ...rest,
        ].slice(0, RECENT_FILES_LIMIT);

        persistItems();
    }

    // 重命名已落盘文件时更新路径并去重
    function renameFile(oldPath: string | null | undefined, newPath: string) {
        if (!oldPath || !newPath) return;
        const oldKey = normalizePathKey(oldPath);
        const nextKind = detectRecentKind(newPath);

        let matched = false;
        const mapped = items.value
            .map((entry) => {
                if (normalizePathKey(entry.path) !== oldKey) return entry;
                matched = true;
                if (!nextKind) return null;
                return {
                    ...entry,
                    path: newPath.trim(),
                    fileName: extractFileName(newPath),
                    kind: nextKind,
                };
            })
            .filter((entry): entry is RecentFileItem => entry !== null);

        if (!matched) {
            recordFile(newPath);
            return;
        }

        const seen = new Set<string>();
        items.value = mapped
            .filter((entry) => {
                const k = normalizePathKey(entry.path);
                if (seen.has(k)) return false;
                seen.add(k);
                return true;
            })
            .slice(0, RECENT_FILES_LIMIT);

        persistItems();
    }

    // 移除单条记录（点击失效文件时自动剔除）
    function removeFile(filePath: string) {
        const key = normalizePathKey(filePath);
        const next = items.value.filter((entry) => normalizePathKey(entry.path) !== key);
        if (next.length === items.value.length) return;
        items.value = next;
        persistItems();
    }

    // 一键清除全部历史
    function clearHistory() {
        items.value = [];
        try {
            if (typeof localStorage === "undefined") return;
            localStorage.removeItem(RECENT_FILES_STORAGE_KEY);
        } catch {
            // 忽略本地存储异常
        }
    }

    // 切换“记录历史”开关；关闭时立即清空已有历史
    function toggleRecordHistory() {
        const next = !recordHistory.value;
        recordHistory.value = next;
        writeRecordHistoryFlag(next);
        if (!next) {
            clearHistory();
        }
    }

    return {
        items,
        recordHistory,
        recordFile,
        renameFile,
        removeFile,
        clearHistory,
        toggleRecordHistory,
    };
});
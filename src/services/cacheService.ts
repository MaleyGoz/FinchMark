// src/services/cacheService.ts — 加密草稿缓存与会话恢复前端服务

import { invoke } from "@tauri-apps/api/core";
import { useSettingsStore } from "../stores/settings";

export interface DraftCachePayload {
    cacheId: string;
    tabId: string;
    fileName: string;
    filePath: string | null;
    kind: string;
    content: string;
    isDirty: boolean;
    isSourceMode: boolean;
    updatedAt: number;
    platform?: string;
}

export interface DraftCacheEntry {
    cacheId: string;
    updatedAt: number;
    payload: DraftCachePayload;
}

function hasTauriInvoke(): boolean {
    if (typeof window === "undefined") return false;
    const w = window as unknown as {
        __TAURI_INTERNALS__?: { invoke?: unknown };
        __TAURI__?: { core?: { invoke?: unknown } };
    };
    return Boolean(w.__TAURI_INTERNALS__?.invoke || w.__TAURI__?.core?.invoke);
}

// 获取当前平台标识（复用 settings store 中的平台识别，未初始化时安全兜底）
export function resolveCachePlatform(): string {
    try {
        const settingsStore = useSettingsStore();
        if (settingsStore.currentPlatform && settingsStore.currentPlatform !== "unknown") {
            return settingsStore.currentPlatform;
        }
        if (settingsStore.isMac) {
            return "macos";
        }
    } catch {
        // Store 尚未挂载时安全降级
    }

    if (typeof navigator !== "undefined") {
        const ua = navigator.userAgent.toLowerCase();
        if (ua.includes("mac")) return "macos";
        if (ua.includes("win")) return "windows";
        if (ua.includes("linux")) return "linux";
    }
    return "unknown";
}

// 校验是否为“正常标签/文档”：后缀仅允许 .md / .mdz（未命名允许无后缀草稿），且内容不含非法控制字符
export function isNormalCacheableDocument(params: {
    fileName: string;
    filePath: string | null;
    kind: string;
    content: string;
}): boolean {
    const { fileName, filePath, kind, content } = params;
    const targetName = filePath
        ? filePath.split(/[/\\]/).pop() || fileName
        : fileName;
    const lower = targetName.toLowerCase();
    const hasMd = lower.endsWith(".md");
    const hasMdz = lower.endsWith(".mdz");

    if (filePath && !hasMd && !hasMdz) {
        return false;
    }
    if (filePath && kind === "mdz" && !hasMdz) {
        return false;
    }
    if (filePath && kind === "md" && !hasMd) {
        return false;
    }

    // 异常格式拦截：除 \t \n \r 外出现低位控制字符视为非文本/损坏格式
    for (let i = 0; i < content.length; i++) {
        const code = content.charCodeAt(i);
        if (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) {
            return false;
        }
    }

    return true;
}

export const cacheService = {
    // 写入或更新单条加密缓存（异常格式直接跳过，不缓存）
    async upsertDraftCache(payload: DraftCachePayload): Promise<DraftCacheEntry | null> {
        if (!hasTauriInvoke()) return null;
        if (
            !isNormalCacheableDocument({
                fileName: payload.fileName,
                filePath: payload.filePath,
                kind: payload.kind,
                content: payload.content,
            })
        ) {
            return null;
        }

        try {
            return await invoke<DraftCacheEntry>("upsert_draft_cache", {
                payload: {
                    ...payload,
                    platform: payload.platform || resolveCachePlatform(),
                    updatedAt: payload.updatedAt || Date.now(),
                },
            });
        } catch {
            // 静默兜底，不打扰用户编辑
            return null;
        }
    },

    // 删除单条缓存
    async removeDraftCache(cacheId: string): Promise<boolean> {
        if (!cacheId || !hasTauriInvoke()) return false;
        try {
            await invoke("remove_draft_cache", { cacheId });
            return true;
        } catch {
            return false;
        }
    },

    // 清空全部草稿缓存
    async clearAllDraftCache(): Promise<boolean> {
        if (!hasTauriInvoke()) return false;
        try {
            await invoke("clear_all_draft_cache");
            return true;
        } catch {
            return false;
        }
    },

    // 读取并解密所有有效缓存项（损坏或异常格式在后端与前端双重过滤）
    async listDraftCaches(): Promise<DraftCacheEntry[]> {
        if (!hasTauriInvoke()) return [];
        try {
            const list = await invoke<DraftCacheEntry[]>("list_draft_caches");
            if (!Array.isArray(list)) return [];
            return list.filter(
                (item) =>
                    item &&
                    typeof item.cacheId === "string" &&
                    item.payload &&
                    isNormalCacheableDocument({
                        fileName: item.payload.fileName,
                        filePath: item.payload.filePath,
                        kind: item.payload.kind,
                        content: item.payload.content,
                    }),
            );
        } catch {
            return [];
        }
    },
};
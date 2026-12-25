// src/services/mdzService.ts — mdz 解压工作区、入口 md 映射与打包服务

import { invoke } from "@tauri-apps/api/core";

export interface MdzExtractResult {
    workDir: string;
    entryMdPath: string;
    entryMdRelative: string;
    entryMdDirRelative: string;
    assetsDirRelative: string | null;
    assetsDirPath: string | null;
    hasAssets: boolean;
    mdFileName: string;
}

export interface MdzWorkspaceInfo {
    workDir: string;
    entryMdRelative: string;
    entryMdPath: string;
    assetsDirRelative: string;
    assetsDirPath: string;
    mdFileName: string;
}

export interface MdzPackResult {
    outputPath: string;
    sizeBytes: number;
    entryCount: number;
}

export interface ActiveMdzWorkspace {
    externalPath: string;
    normalizedKey: string;
    workDir: string;
    entryMdPath: string;
    entryMdRelative: string;
    entryMdDirRelative: string;
    assetsDirRelative: string | null;
    assetsDirPath: string | null;
    hasAssets: boolean;
    mdFileName: string;
}

const workspaces = new Map<string, ActiveMdzWorkspace>();
const pendingOpens = new Map<string, Promise<ActiveMdzWorkspace>>();

function normalizePathKey(path: string): string {
    return path.trim().replace(/\\/g, "/").toLowerCase();
}

function detectSep(path: string): string {
    return path.includes("\\") ? "\\" : "/";
}

function getDirPath(filePath: string): string {
    const idx = Math.max(filePath.lastIndexOf("/"), filePath.lastIndexOf("\\"));
    if (idx <= 0) return "";
    return filePath.slice(0, idx);
}

function getBaseName(filePath: string): string {
    const clean = filePath.split(/[?#]/)[0];
    const idx = Math.max(clean.lastIndexOf("/"), clean.lastIndexOf("\\"));
    return idx >= 0 ? clean.slice(idx + 1) : clean;
}

function extractStem(fileName: string): string {
    const base = getBaseName(fileName);
    const dot = base.lastIndexOf(".");
    return dot > 0 ? base.slice(0, dot) : base;
}

function joinFsPath(base: string, ...parts: string[]): string {
    const sep = detectSep(base);
    let out = base.replace(/[\\/]+$/, "");
    for (const part of parts) {
        const cleaned = part
            .trim()
            .replace(/^[\\/]+|[\\/]+$/g, "")
            .replace(/[\\/]+/g, sep);
        if (!cleaned) continue;
        out += sep + cleaned;
    }
    return out;
}

function isMdzPath(path: string): boolean {
    return path.toLowerCase().endsWith(".mdz");
}

function toWorkspace(
    externalPath: string,
    result: MdzExtractResult | MdzWorkspaceInfo,
): ActiveMdzWorkspace {
    return {
        externalPath,
        normalizedKey: normalizePathKey(externalPath),
        workDir: result.workDir,
        entryMdPath: result.entryMdPath,
        entryMdRelative: result.entryMdRelative,
        entryMdDirRelative:
            "entryMdDirRelative" in result ? result.entryMdDirRelative : "",
        assetsDirRelative: result.assetsDirRelative ?? null,
        assetsDirPath: result.assetsDirPath ?? null,
        hasAssets: "hasAssets" in result ? result.hasAssets : Boolean(result.assetsDirRelative),
        mdFileName: result.mdFileName,
    };
}

async function extractWorkspace(externalPath: string): Promise<ActiveMdzWorkspace> {
    const result = await invoke<MdzExtractResult>("mdz_extract", {
        path: externalPath,
    });
    return toWorkspace(externalPath, result);
}

// 确保外部 .mdz 已解压，并返回对应工作区（同一路径并发打开会复用同一 Promise）
async function ensureWorkspace(externalPath: string): Promise<ActiveMdzWorkspace> {
    const key = normalizePathKey(externalPath);
    const existing = workspaces.get(key);
    if (existing) {
        return existing;
    }

    const pending = pendingOpens.get(key);
    if (pending) {
        return pending;
    }

    const task = (async () => {
        const ws = await extractWorkspace(externalPath);
        workspaces.set(key, ws);
        return ws;
    })();

    pendingOpens.set(key, task);
    try {
        return await task;
    } finally {
        pendingOpens.delete(key);
    }
}

// 重新从外部 .mdz 解压到新工作区，替换旧工作区并清理旧目录
async function reloadWorkspace(externalPath: string): Promise<ActiveMdzWorkspace> {
    const key = normalizePathKey(externalPath);
    const old = workspaces.get(key) ?? null;
    const next = await extractWorkspace(externalPath);
    workspaces.set(key, next);

    if (old && old.workDir !== next.workDir) {
        void invoke("mdz_cleanup", { workDir: old.workDir }).catch(() => { });
    }
    return next;
}

// 探测工作区里实际存在的资源目录，返回相对于 workDir 的路径（用 / 分隔）
async function detectAssetsRelative(
    ws: ActiveMdzWorkspace,
): Promise<string | null> {
    const stem = extractStem(ws.mdFileName);
    const prefix = ws.entryMdDirRelative
        .replace(/^\/+|\/+$/g, "")
        .replace(/\\/g, "/");

    const candidates: string[] = [];
    if (stem) candidates.push(`${stem}.assets`);
    candidates.push("assets", "images");

    for (const candidate of candidates) {
        const abs = joinFsPath(ws.workDir, prefix, candidate);
        try {
            const exists = await invoke<boolean>("directory_exists", {
                path: abs,
            });
            if (exists) {
                return prefix ? `${prefix}/${candidate}` : candidate;
            }
        } catch {
            // 忽略单次探测异常，继续下一个候选
        }
    }
    return null;
}

// 写入入口 md 后重新探测 assets 并打包回外部 .mdz
async function saveMdz(externalPath: string, content: string): Promise<void> {
    if (!isMdzPath(externalPath)) {
        throw new Error("saveMdz only accepts .mdz path");
    }

    const ws = await ensureWorkspace(externalPath);

    await invoke("save_file", {
        path: ws.entryMdPath,
        content,
    });

    const assetsRel = await detectAssetsRelative(ws);
    ws.assetsDirRelative = assetsRel;
    ws.assetsDirPath = assetsRel
        ? joinFsPath(ws.workDir, assetsRel)
        : null;
    ws.hasAssets = Boolean(assetsRel);

    await invoke<MdzPackResult>("mdz_pack", {
        workDir: ws.workDir,
        entryMdRelative: ws.entryMdRelative,
        assetsDirRelative: ws.assetsDirRelative,
        outputPath: externalPath,
    });
}

// 另存为 .mdz：
// - 若来自已有 mdz 工作区，复用其工作区资源打包到新路径，并迁移映射 key
// - 否则尝试解压已有目标；失败则新建工作区再写入、打包
async function saveMdzAs(
    targetExternalPath: string,
    content: string,
    sourceExternalPath?: string | null,
): Promise<void> {
    if (!isMdzPath(targetExternalPath)) {
        throw new Error("saveMdzAs only accepts .mdz path");
    }

    const targetKey = normalizePathKey(targetExternalPath);

    if (sourceExternalPath && isMdzPath(sourceExternalPath)) {
        const sourceKey = normalizePathKey(sourceExternalPath);
        if (sourceKey === targetKey) {
            await saveMdz(targetExternalPath, content);
            return;
        }

        const sourceWs = await ensureWorkspace(sourceExternalPath);
        await invoke("save_file", {
            path: sourceWs.entryMdPath,
            content,
        });

        const assetsRel = await detectAssetsRelative(sourceWs);
        sourceWs.assetsDirRelative = assetsRel;
        sourceWs.assetsDirPath = assetsRel
            ? joinFsPath(sourceWs.workDir, assetsRel)
            : null;
        sourceWs.hasAssets = Boolean(assetsRel);

        await invoke<MdzPackResult>("mdz_pack", {
            workDir: sourceWs.workDir,
            entryMdRelative: sourceWs.entryMdRelative,
            assetsDirRelative: sourceWs.assetsDirRelative,
            outputPath: targetExternalPath,
        });

        const oldTargetWs = workspaces.get(targetKey);
        if (oldTargetWs && oldTargetWs.workDir !== sourceWs.workDir) {
            void invoke("mdz_cleanup", { workDir: oldTargetWs.workDir }).catch(
                () => { },
            );
        }

        workspaces.delete(sourceKey);
        sourceWs.externalPath = targetExternalPath;
        sourceWs.normalizedKey = targetKey;
        workspaces.set(targetKey, sourceWs);
        return;
    }

    let ws = workspaces.get(targetKey);
    if (!ws) {
        try {
            ws = await ensureWorkspace(targetExternalPath);
        } catch {
            const baseName = extractStem(getBaseName(targetExternalPath));
            const info = await invoke<MdzWorkspaceInfo>(
                "mdz_create_workspace",
                { baseName },
            );
            ws = toWorkspace(targetExternalPath, info);
            workspaces.set(targetKey, ws);
        }
    }

    await invoke("save_file", {
        path: ws.entryMdPath,
        content,
    });

    const assetsRel = await detectAssetsRelative(ws);
    ws.assetsDirRelative = assetsRel;
    ws.assetsDirPath = assetsRel ? joinFsPath(ws.workDir, assetsRel) : null;
    ws.hasAssets = Boolean(assetsRel);

    await invoke<MdzPackResult>("mdz_pack", {
        workDir: ws.workDir,
        entryMdRelative: ws.entryMdRelative,
        assetsDirRelative: ws.assetsDirRelative,
        outputPath: targetExternalPath,
    });
}

// 确保外部 .mdz 已解压，返回可读写的入口 md 绝对路径；.md 原样返回
async function ensureEntryPath(filePath: string): Promise<string> {
    if (!filePath || !isMdzPath(filePath)) {
        return filePath;
    }
    const ws = await ensureWorkspace(filePath);
    return ws.entryMdPath;
}

// 同步解析可编辑路径（供 imageService / 渲染层映射基目录使用）
// 要求该 .mdz 已打开；未打开时原样返回
function resolveEditablePath(filePath: string): string {
    if (!filePath || !isMdzPath(filePath)) {
        return filePath;
    }
    const ws = workspaces.get(normalizePathKey(filePath));
    return ws ? ws.entryMdPath : filePath;
}

// 同步解析可编辑基目录（入口 md 所在目录）；.md 返回原目录
function resolveEditableDir(filePath: string): string {
    const editable = resolveEditablePath(filePath);
    return getDirPath(editable) || getDirPath(filePath);
}

function getWorkspaceInfo(externalPath: string): ActiveMdzWorkspace | null {
    return workspaces.get(normalizePathKey(externalPath)) ?? null;
}

// 关闭标签时释放工作区；.md 路径自动 no-op
async function releaseWorkspace(filePath: string | null | undefined): Promise<void> {
    if (!filePath || !isMdzPath(filePath)) {
        return;
    }
    const key = normalizePathKey(filePath);
    const ws = workspaces.get(key);
    if (!ws) {
        return;
    }
    workspaces.delete(key);
    try {
        await invoke("mdz_cleanup", { workDir: ws.workDir });
    } catch {
        // 清理失败不阻塞关闭；应用启动时 mdz_cleanup_stale_workspaces 会兜底
    }
}

// 外部 .mdz 重命名时同步工作区映射 key；目标不是 .mdz 时退回释放旧工作区
async function renameWorkspace(
    oldPath: string | null | undefined,
    newPath: string | null | undefined,
): Promise<void> {
    if (!oldPath || !isMdzPath(oldPath)) {
        return;
    }
    const oldKey = normalizePathKey(oldPath);
    const ws = workspaces.get(oldKey);
    if (!ws) {
        return;
    }

    if (!newPath || !isMdzPath(newPath)) {
        await releaseWorkspace(oldPath);
        return;
    }

    const newKey = normalizePathKey(newPath);
    if (oldKey === newKey) {
        return;
    }

    // 若目标 key 已有残留工作区，先释放，避免映射悬空
    const existingTarget = workspaces.get(newKey);
    if (existingTarget && existingTarget.workDir !== ws.workDir) {
        workspaces.delete(newKey);
        try {
            await invoke("mdz_cleanup", { workDir: existingTarget.workDir });
        } catch {
            // 忽略清理失败
        }
    }

    workspaces.delete(oldKey);
    ws.externalPath = newPath;
    ws.normalizedKey = newKey;
    workspaces.set(newKey, ws);
}

export const mdzService = {
    ensureWorkspace,
    reloadWorkspace,
    ensureEntryPath,
    resolveEditablePath,
    resolveEditableDir,
    saveMdz,
    saveMdzAs,
    getWorkspaceInfo,
    releaseWorkspace,
    renameWorkspace,
};

export default mdzService;
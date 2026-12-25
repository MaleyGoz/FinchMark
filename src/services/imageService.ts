// src/services/imageService.ts — 图片准入校验、目录决策、大文件/兼容提示与插入编排

import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { getDirectoryPath } from "./fileService";
import { mdzService } from "./mdzService";

// 50MB 阈值（按二进制字节计算，使用 1024 进制便于对齐常规文件体积）
export const LARGE_IMAGE_THRESHOLD_BYTES = 50 * 1024 * 1024;

export type ImageProcessingTier = "tier1" | "tier2" | "tier3";
// 兼容历史命名引用：stable -> tier1，risk -> tier2/tier3
export type ImageCompatibilityTier = "stable" | "risk" | ImageProcessingTier;

export type ImageRejectReason =
    | "unsupported_extension"
    | "empty_file"
    | "invalid_header"
    | "io_error";

export interface ImageFormatSpec {
    ext: string;
    mime: string;
    tier: ImageProcessingTier;
    /** 归一化格式键（如 .jpeg -> jpeg） */
    canonicalFormat: string;
}

export const MAX_SPECIAL_IMAGE_WIDTH = 1600;

// 第一梯队：跨端 WebView 原生直出（.jpeg 归并 jpeg 语义）
const TIER1_IMAGE_SPECS: Record<string, ImageFormatSpec> = {
    ".jpg": { ext: ".jpg", mime: "image/jpeg", tier: "tier1", canonicalFormat: "jpeg" },
    ".jpeg": { ext: ".jpeg", mime: "image/jpeg", tier: "tier1", canonicalFormat: "jpeg" },
    ".png": { ext: ".png", mime: "image/png", tier: "tier1", canonicalFormat: "png" },
    ".webp": { ext: ".webp", mime: "image/webp", tier: "tier1", canonicalFormat: "webp" },
    ".gif": { ext: ".gif", mime: "image/gif", tier: "tier1", canonicalFormat: "gif" },
    ".bmp": { ext: ".bmp", mime: "image/bmp", tier: "tier1", canonicalFormat: "bmp" },
    ".svg": { ext: ".svg", mime: "image/svg+xml", tier: "tier1", canonicalFormat: "svg" },
};

// 第二梯队：跨端易缺解码器格式（原生先试 -> 失败走 Rust 后端兜底转码）
const TIER2_IMAGE_SPECS: Record<string, ImageFormatSpec> = {
    ".heic": { ext: ".heic", mime: "image/heic", tier: "tier2", canonicalFormat: "heic" },
    ".heif": { ext: ".heif", mime: "image/heif", tier: "tier2", canonicalFormat: "heif" },
    ".avif": { ext: ".avif", mime: "image/avif", tier: "tier2", canonicalFormat: "avif" },
    ".jxl": { ext: ".jxl", mime: "image/jxl", tier: "tier2", canonicalFormat: "jxl" },
};

// 第三梯队：全量相机 RAW 格式（大文件提示 + 快出预览/转通用图 + 严控上限，不走常规重型兜底）
const TIER3_RAW_EXTENSIONS = [
    // 佳能 Canon
    ".crw", ".cr2", ".cr3",
    // 尼康 Nikon
    ".nef", ".nrw",
    // 索尼 Sony
    ".arw", ".sr2", ".srf",
    // 富士 Fujifilm
    ".raf",
    // 松下 Panasonic
    ".rw2",
    // 奥林巴斯 / OM SYSTEM
    ".orf",
    // 宾得 / 理光 Pentax / Ricoh
    ".pef", ".ptx",
    // 徕卡 Leica
    ".rwl",
    // 适马 Sigma
    ".x3f",
    // 哈苏 / 飞思 / 玛米亚 / 利图等中画幅
    ".3fr", ".fff", ".iiq", ".mef", ".mos",
    // 柯达 / 三星 / 美能达 / 爱普生 / 卡西欧等
    ".dcr", ".kdc", ".k25", ".srw", ".mrw", ".mdc", ".erf", ".bay",
    // 电影机 / 运动相机 / 航拍与通用 RAW
    ".dng", ".raw", ".rwz", ".r3d", ".braw", ".ari", ".gpr",
] as const;

const TIER3_IMAGE_SPECS: Record<string, ImageFormatSpec> = Object.fromEntries(
    TIER3_RAW_EXTENSIONS.map((ext) => [
        ext,
        {
            ext,
            mime: "application/octet-stream",
            tier: "tier3" as const,
            canonicalFormat: ext.slice(1),
        },
    ]),
);

export const ALL_ALLOWED_IMAGE_EXTENSIONS = [
    ...Object.keys(TIER1_IMAGE_SPECS),
    ...Object.keys(TIER2_IMAGE_SPECS),
    ...Object.keys(TIER3_IMAGE_SPECS),
];

export interface ValidatedImageMeta {
    sourcePath: string;
    fileName: string;
    ext: string;
    mime: string;
    tier: ImageCompatibilityTier;
    sizeBytes: number;
    isLargeFile: boolean;
    hoverHints: string[];
}

export interface ImageValidationResult {
    ok: boolean;
    meta?: ValidatedImageMeta;
    reason?: ImageRejectReason;
    message?: string;
}

export interface TargetImageFolderPlan {
    /** 写入 Markdown 的相对路径前缀（如 `<doc>.assets` 或 `./assets`） */
    relativeDir: string;
    /** 磁盘绝对目录路径（未保存草稿时为 null，先走草稿暂存） */
    absoluteDir: string | null;
    /** 是否走未命名草稿暂存流程 */
    isDraftCache: boolean;
}

export interface PreparedImageInsertion {
    markdownAlt: string;
    markdownPath: string;
    markdownSnippet: string;
    tier: ImageCompatibilityTier;
    sizeBytes: number;
    isLargeFile: boolean;
    hoverHints: string[];
    isDraftCache: boolean;
    draftCacheId?: string | null;
}

function hasTauriInvoke(): boolean {
    if (typeof window === "undefined") return false;
    const w = window as unknown as {
        __TAURI_INTERNALS__?: { invoke?: unknown };
        __TAURI__?: { core?: { invoke?: unknown } };
    };
    return Boolean(w.__TAURI_INTERNALS__?.invoke || w.__TAURI__?.core?.invoke);
}

// 提取小写扩展名（含前导点，如 ".png" / ".heic"，大小写不敏感）
export function extractImageExtension(filePathOrName: string): string {
    const clean = filePathOrName.split(/[?#]/)[0].trim();
    const base = clean.split(/[/\\]/).pop() || clean;
    const dotIdx = base.lastIndexOf(".");
    if (dotIdx <= 0) return "";
    return base.slice(dotIdx).trim().toLowerCase();
}

// 提取大写格式标签（如 ".heic" -> "HEIC"，无法识别时兜底返回 "IMAGE"）
export function extractCleanImageExtLabel(filePathOrName: string): string {
    const ext = extractImageExtension(filePathOrName).replace(/^\./, "").trim();
    return ext ? ext.toUpperCase() : "IMAGE";
}

// 规范化图片路径/URL 检索键（去 query/hash、统一斜杠、转小写）
export function normalizeImageLookupKey(raw: string): string {
    return raw.split(/[?#]/)[0].trim().replace(/\\/g, "/").toLowerCase();
}

// 提取图片路径/URL 的文件名检索键
export function extractImageBaseKey(raw: string): string {
    const clean = normalizeImageLookupKey(raw);
    const idx = clean.lastIndexOf("/");
    return idx >= 0 ? clean.slice(idx + 1) : clean;
}

// 提取基础文件名（不含扩展名）
export function extractFileStem(filePathOrName: string): string {
    const clean = filePathOrName.split(/[?#]/)[0].trim();
    const base = clean.split(/[/\\]/).pop() || clean;
    const dotIdx = base.lastIndexOf(".");
    return dotIdx > 0 ? base.slice(0, dotIdx) : base || "image";
}

// 将文档路径映射为实际可编辑磁盘路径（.mdz 映射为工作区入口 md，其余原样）
export function resolveEditableDocPath(filePath: string | null | undefined): string | null {
    if (!filePath) return null;
    return mdzService.resolveEditablePath(filePath);
}

// 查询三梯队格式归属（大小写不敏感；不在三档清单内即返回 null）
export function resolveImageFormatSpec(filePathOrName: string): ImageFormatSpec | null {
    const normalizedExt = extractImageExtension(filePathOrName).toLowerCase();
    if (!normalizedExt) return null;
    return (
        TIER1_IMAGE_SPECS[normalizedExt] ??
        TIER2_IMAGE_SPECS[normalizedExt] ??
        TIER3_IMAGE_SPECS[normalizedExt] ??
        null
    );
}

// 仅第二梯队（HEIC/HEIF/AVIF/JXL）与第三梯队（全量相机 RAW）属于“特殊图片”，第一梯队保持无菜单干净状态
export function isSpecialImageTarget(filePathOrName: string): boolean {
    const spec = resolveImageFormatSpec(filePathOrName);
    return spec?.tier === "tier2" || spec?.tier === "tier3";
}

// 根据图片路径/src/alt及可选已知体积解析悬停提示行
export function resolveImageHoverLinesFromSource(params: {
    sourceOrSrc: string;
    sizeBytes?: number | null;
    translate?: (key: string, named?: Record<string, unknown>) => string;
}): string[] {
    const spec = resolveImageFormatSpec(params.sourceOrSrc);
    const tier: ImageProcessingTier = spec?.tier ?? "tier1";
    const ext = spec?.ext ?? extractImageExtension(params.sourceOrSrc);
    return buildImageHoverHints({
        tier,
        ext,
        sizeBytes: params.sizeBytes,
        translate: params.translate,
    }).hoverHints;
}

// 格式化字节数为易读文案（如 52.4 MB）
export function formatFileSize(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

// 组装鼠标悬停提示文案（第二梯队兼容兜底提示 + 第三梯队 RAW 大文件提示 + >=50MB 大体积提示）
export function buildImageHoverHints(params: {
    tier: ImageCompatibilityTier;
    ext: string;
    sizeBytes?: number | null;
    translate?: (key: string, named?: Record<string, unknown>) => string;
}): { isLargeFile: boolean; hoverHints: string[] } {
    const sizeBytes = typeof params.sizeBytes === "number" ? params.sizeBytes : 0;
    const isLargeFile = sizeBytes >= LARGE_IMAGE_THRESHOLD_BYTES;
    const hoverHints: string[] = [];
    const cleanExt = params.ext.replace(/^\./, "").toUpperCase();
    const formattedSize = formatFileSize(sizeBytes);

    if (params.tier === "tier2" || params.tier === "risk") {
        hoverHints.push(
            params.translate
                ? params.translate("editor.imageCompatibilityRiskHover", { ext: cleanExt })
                : `${cleanExt} 格式在部分系统或视图下可能存在兼容性差异，无法正常显示`,
        );
    }

    if (params.tier === "tier3") {
        hoverHints.push(
            params.translate
                ? params.translate("editor.imageRawLargeFileHover", {
                    ext: cleanExt,
                    maxWidth: MAX_SPECIAL_IMAGE_WIDTH,
                })
                : `${cleanExt} 为相机 RAW 原片（大文件），体积较大，预览或加载可能较慢，建议转换为 JPG/PNG/WebP 或控制宽度不超过 ${MAX_SPECIAL_IMAGE_WIDTH}px`,
        );
    }

    if (isLargeFile) {
        hoverHints.push(
            params.translate
                ? params.translate("editor.imageLargeFileHover", { size: formattedSize })
                : `图片体积约 ${formattedSize}（≥ 50MB），加载或滚动时可能稍慢`,
        );
    }

    return { isLargeFile, hoverHints };
}

// 校验本地图片文件（后缀白名单 + 后端文件大小/文件头签名校验）
export async function validateLocalImageFile(
    sourcePath: string,
): Promise<ImageValidationResult> {
    const spec = resolveImageFormatSpec(sourcePath);
    if (!spec) {
        return {
            ok: false,
            reason: "unsupported_extension",
            message: "仅支持白名单内的常见图片格式，已跳过不支持的文件",
        };
    }

    const fileName = sourcePath.split(/[/\\]/).pop() || `image${spec.ext}`;

    if (!hasTauriInvoke()) {
        const { isLargeFile, hoverHints } = buildImageHoverHints({
            tier: spec.tier,
            ext: spec.ext,
            sizeBytes: 0,
        });
        return {
            ok: true,
            meta: {
                sourcePath,
                fileName,
                ext: spec.ext,
                mime: spec.mime,
                tier: spec.tier,
                sizeBytes: 0,
                isLargeFile,
                hoverHints,
            },
        };
    }

    try {
        // 建议在 file_ops.rs 中提供 inspect_image_file：{ exists, sizeBytes, headerValid }
        const info = await invoke<{
            exists?: boolean;
            sizeBytes?: number;
            size_bytes?: number;
            headerValid?: boolean;
            header_valid?: boolean;
        }>("inspect_image_file", { path: sourcePath, ext: spec.ext });

        const exists = info?.exists !== false;
        const sizeBytes = Number(info?.sizeBytes ?? info?.size_bytes ?? 0);
        const headerValid = info?.headerValid ?? info?.header_valid ?? true;

        if (!exists) {
            return {
                ok: false,
                reason: "io_error",
                message: `图片文件不存在：${fileName}`,
            };
        }

        if (sizeBytes <= 0) {
            return {
                ok: false,
                reason: "empty_file",
                message: `图片为空文件，已跳过：${fileName}`,
            };
        }

        if (!headerValid) {
            return {
                ok: false,
                reason: "invalid_header",
                message: `图片文件头校验未通过，已跳过：${fileName}`,
            };
        }

        const { isLargeFile, hoverHints } = buildImageHoverHints({
            tier: spec.tier,
            ext: spec.ext,
            sizeBytes,
        });

        return {
            ok: true,
            meta: {
                sourcePath,
                fileName,
                ext: spec.ext,
                mime: spec.mime,
                tier: spec.tier,
                sizeBytes,
                isLargeFile,
                hoverHints,
            },
        };
    } catch {
        // 后端尚未实现 inspect_image_file 时降级放行，避免阻塞前端联调
        const { isLargeFile, hoverHints } = buildImageHoverHints({
            tier: spec.tier,
            ext: spec.ext,
            sizeBytes: 0,
        });
        return {
            ok: true,
            meta: {
                sourcePath,
                fileName,
                ext: spec.ext,
                mime: spec.mime,
                tier: spec.tier,
                sizeBytes: 0,
                isLargeFile,
                hoverHints,
            },
        };
    }
}

// 扫描正文中所有本地相对路径图片的目录归属（用于判断多目录是否统一）
export function collectUnifiedRelativeImageDir(markdownContent: string): string | null {
    const matches = markdownContent.matchAll(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g);
    const dirs = new Set<string>();
    let localImageCount = 0;

    for (const m of matches) {
        const rawTarget = (m[1] || "").trim().replace(/^<|>$/g, "");
        if (!rawTarget) continue;
        if (/^(https?:|data:|blob:|file:|tauri:)/i.test(rawTarget)) continue;
        if (rawTarget.startsWith("/") || /^[a-zA-Z]:[/\\]/.test(rawTarget)) continue;

        localImageCount++;
        const normalized = rawTarget.replace(/\\/g, "/");
        const lastSlash = normalized.lastIndexOf("/");
        if (lastSlash <= 0) {
            dirs.add(".");
        } else {
            dirs.add(normalized.slice(0, lastSlash));
        }
    }

    if (localImageCount === 0 || dirs.size !== 1) {
        return null;
    }

    const [onlyDir] = Array.from(dirs);
    return onlyDir || null;
}

// 判断 Markdown 正文是否包含本地图片引用（用于保存时推荐 .mdz vs .md）
// 口径与 migrateDocumentImagesOnSave 一致：
// - 只扫描 Markdown ![...](...) 图片语法（不含 HTML <img>）
// - 不排除代码块/行内代码里的假图片（与 migrate 保持一致，避免推荐与迁移错位）
// - 排除 http/https/data/blob/mailto/# 等非文件 URI（网络图、内联 base64、锚点等不算本地图片）
export function hasLocalImageReferences(markdownContent: string): boolean {
    if (!markdownContent) return false;

    const imageLinkRegex =
        /!\[([^\]]*)\]\(\s*(?:<([^>\r\n]+)>|(.+?)(?:\s+"([^"]*)")?)\s*\)/g;
    const matches = Array.from(markdownContent.matchAll(imageLinkRegex));
    if (matches.length === 0) return false;

    for (const m of matches) {
        const rawTarget = (m[2] ?? m[3] ?? "").trim();
        if (!rawTarget) continue;
        if (isExternalOrNonFileUri(rawTarget)) continue;
        return true;
    }
    return false;
}

// 决策目标保存目录：
// - 未命名标签：暂存草稿缓存
// - 已命名标签：统一相对路径为 ./assets 或 assets 时沿用；否则默认 <文档名>.assets
export function planTargetImageFolder(params: {
    filePath: string | null;
    fileName: string;
    markdownContent: string;
    existingAssetsDir?: boolean;
}): TargetImageFolderPlan {
    if (!params.filePath) {
        return {
            relativeDir: "",
            absoluteDir: null,
            isDraftCache: true,
        };
    }

    const editablePath = resolveEditableDocPath(params.filePath) || params.filePath;
    const docDir = getDirectoryPath(editablePath);
    const sep = editablePath.includes("\\") ? "\\" : "/";
    const rawName = editablePath.split(/[/\\]/).pop() || params.fileName || "未命名";
    const docStem = extractFileStem(rawName);
    const defaultAssetsName = `${docStem}.assets`;

    const unifiedRelDir = collectUnifiedRelativeImageDir(params.markdownContent);
    const isGitHubUnified =
        unifiedRelDir === "./assets" || unifiedRelDir === "assets";

    if (isGitHubUnified || params.existingAssetsDir) {
        return {
            relativeDir: "./assets",
            absoluteDir: docDir ? `${docDir}${sep}assets` : null,
            isDraftCache: false,
        };
    }

    return {
        relativeDir: `./${defaultAssetsName}`,
        absoluteDir: docDir ? `${docDir}${sep}${defaultAssetsName}` : null,
        isDraftCache: false,
    };
}

// 弹出系统文件选择框选取本地图片（支持多选）
export async function pickLocalImages(): Promise<string[]> {
    const selected = await open({
        multiple: true,
        filters: [
            {
                name: "Images",
                extensions: ALL_ALLOWED_IMAGE_EXTENSIONS.map((ext) => ext.slice(1)),
            },
        ],
    });

    if (!selected) return [];
    const list = Array.isArray(selected) ? selected : [selected];
    return list.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

// 将校验通过的图片原样落盘（防同名冲突）或暂存草稿，生成 Markdown 片段
export async function prepareImageInsertion(params: {
    meta: ValidatedImageMeta;
    filePath: string | null;
    fileName: string;
    markdownContent: string;
    draftCacheId?: string;
}): Promise<PreparedImageInsertion | null> {
    const plan = await resolveTargetImageFolderPlan({
        filePath: params.filePath,
        fileName: params.fileName,
        markdownContent: params.markdownContent,
    });

    const altText = extractFileStem(params.meta.fileName);

    if (plan.isDraftCache || !plan.absoluteDir) {
        // 未命名标签阶段：先交由草稿缓存暂存，具体落盘等首次保存/另存为时统一处理
        let draftRefPath = params.meta.sourcePath;
        if (hasTauriInvoke() && params.draftCacheId) {
            try {
                const cachedPath = await invoke<string>("stage_draft_image", {
                    cacheId: params.draftCacheId,
                    sourcePath: params.meta.sourcePath,
                    fileName: params.meta.fileName,
                });
                if (typeof cachedPath === "string" && cachedPath.trim()) {
                    draftRefPath = cachedPath.trim();
                }
            } catch {
                // 后端未实现 stage_draft_image 时安全回退原路径预览，不阻断插入
            }
        }

        const safePath = draftRefPath.replace(/\\/g, "/");
        return {
            markdownAlt: altText,
            markdownPath: safePath,
            markdownSnippet: `![${altText}](${safePath})`,
            tier: params.meta.tier,
            sizeBytes: params.meta.sizeBytes,
            isLargeFile: params.meta.isLargeFile,
            hoverHints: params.meta.hoverHints,
            isDraftCache: true,
        };
    }

    const normalizeComparablePath = (p: string) =>
        p
            .trim()
            .replace(/^file:\/\//i, "")
            .replace(/\\/g, "/")
            .replace(/\/+$/, "")
            .toLowerCase();

    const sourceNormalized = normalizeComparablePath(params.meta.sourcePath);
    const sourceDirNormalized = sourceNormalized.includes("/")
        ? sourceNormalized.slice(0, sourceNormalized.lastIndexOf("/"))
        : "";
    const targetDirNormalized = normalizeComparablePath(plan.absoluteDir);
    const editablePath = resolveEditableDocPath(params.filePath) || params.filePath;
    const docDir = editablePath ? getDirectoryPath(editablePath) : null;
    const docDirNormalized = docDir ? normalizeComparablePath(docDir) : "";

    const isAlreadyInTargetDir =
        Boolean(sourceDirNormalized && targetDirNormalized) &&
        sourceDirNormalized === targetDirNormalized;
    const isUnderDocDir =
        Boolean(sourceDirNormalized && docDirNormalized) &&
        (sourceDirNormalized === docDirNormalized ||
            sourceDirNormalized.startsWith(`${docDirNormalized}/`));

    const relPrefix = plan.relativeDir.replace(/\/+$/, "");

    if (isAlreadyInTargetDir) {
        const existingFileName =
            params.meta.sourcePath.split(/[/\\]/).pop() || params.meta.fileName;
        const markdownPath = `${relPrefix}/${existingFileName}`;
        return {
            markdownAlt: extractFileStem(existingFileName),
            markdownPath,
            markdownSnippet: `![${extractFileStem(existingFileName)}](${markdownPath})`,
            tier: params.meta.tier,
            sizeBytes: params.meta.sizeBytes,
            isLargeFile: params.meta.isLargeFile,
            hoverHints: params.meta.hoverHints,
            isDraftCache: false,
        };
    }

    if (isUnderDocDir && docDir) {
        const rawSource = params.meta.sourcePath
            .trim()
            .replace(/^file:\/\//i, "")
            .replace(/\\/g, "/");
        const cleanDocDir = docDir.replace(/\\/g, "/").replace(/\/+$/, "");
        const relFromDoc = rawSource.toLowerCase().startsWith(`${cleanDocDir.toLowerCase()}/`)
            ? rawSource.slice(cleanDocDir.length + 1)
            : params.meta.fileName;
        const markdownPath = relFromDoc.startsWith("./")
            ? relFromDoc
            : `./${relFromDoc}`;
        return {
            markdownAlt: extractFileStem(params.meta.fileName),
            markdownPath,
            markdownSnippet: `![${extractFileStem(params.meta.fileName)}](${markdownPath})`,
            tier: params.meta.tier,
            sizeBytes: params.meta.sizeBytes,
            isLargeFile: params.meta.isLargeFile,
            hoverHints: params.meta.hoverHints,
            isDraftCache: false,
        };
    }

    let finalFileName = params.meta.fileName;
    if (hasTauriInvoke()) {
        try {
            // 建议在 file_ops.rs 中提供 copy_image_preserve_original：
            // 1) create_dir_all(targetDir)
            // 2) 若目标同名文件已存在，自动追加 -1 / -2 等序号避免覆盖
            // 3) 原字节复制（fs::copy），不做压缩与转码
            const savedName = await invoke<string>("copy_image_preserve_original", {
                sourcePath: params.meta.sourcePath,
                targetDir: plan.absoluteDir,
                fileName: params.meta.fileName,
            });
            if (typeof savedName === "string" && savedName.trim()) {
                finalFileName = savedName.trim();
            }
        } catch (error) {
            console.error("Failed to copy image into assets folder:", error);
            return null;
        }
    }

    const markdownPath = `${relPrefix}/${finalFileName}`;

    return {
        markdownAlt: extractFileStem(finalFileName),
        markdownPath,
        markdownSnippet: `![${extractFileStem(finalFileName)}](${markdownPath})`,
        tier: params.meta.tier,
        sizeBytes: params.meta.sizeBytes,
        isLargeFile: params.meta.isLargeFile,
        hoverHints: params.meta.hoverHints,
        isDraftCache: false,
    };
}

export interface MigratedImageResultItem {
    originalFileName: string;
    savedFileName: string;
    savedPath: string;
}

function isExternalOrNonFileUri(rawTarget: string): boolean {
    return /^(https?:|data:|blob:|mailto:|#)/i.test(rawTarget.trim());
}

function resolveSourceFilePathForMigration(
    rawLinkTarget: string,
    previousFilePath: string | null,
): string | null {
    const cleaned = rawLinkTarget.trim().replace(/^<|>$/g, "");
    if (!cleaned || isExternalOrNonFileUri(cleaned)) return null;

    // 去掉 file:// 或 asset:// 前缀（若存在）
    const withoutScheme = cleaned.replace(/^(file:\/\/|asset:\/\/localhost\/|tauri:\/\/localhost\/)/i, "");
    const decodedPath = decodeURIComponent(withoutScheme);

    // 绝对路径（Windows 盘符或 POSIX 根路径）
    if (/^[a-zA-Z]:[/\\]/.test(decodedPath) || decodedPath.startsWith("/")) {
        return decodedPath;
    }

    // 相对路径：结合原文档所在目录拼接
    const prevDir = getDirectoryPath(previousFilePath);
    if (!prevDir) return null;

    const sep = prevDir.includes("\\") ? "\\" : "/";
    const normalizedRel = decodedPath
        .replace(/^\.\/+/, "")
        .replace(/[/\\]+/g, sep);
    return `${prevDir}${sep}${normalizedRel}`;
}

// 在保存 / 另存为确定 targetFilePath 后，迁移正文中引用的本地图片并重写相对路径
export async function migrateDocumentImagesOnSave(params: {
    markdownContent: string;
    previousFilePath: string | null;
    targetFilePath: string;
    targetFileName: string;
}): Promise<{ content: string; migratedCount: number }> {
    const editablePreviousPath = resolveEditableDocPath(params.previousFilePath);
    const editableTargetPath =
        resolveEditableDocPath(params.targetFilePath) || params.targetFilePath;

    const plan = await resolveTargetImageFolderPlan({
        filePath: editableTargetPath,
        fileName: params.targetFileName,
        markdownContent: params.markdownContent,
    });

    if (plan.isDraftCache || !plan.absoluteDir || !hasTauriInvoke()) {
        return { content: params.markdownContent, migratedCount: 0 };
    }

    // 兼容 `<path with spaces>`、无空格路径、以及带空格且可选 `"title"` 的图片链接
    const imageLinkRegex =
        /!\[([^\]]*)\]\(\s*(?:<([^>\r\n]+)>|(.+?)(?:\s+"([^"]*)")?)\s*\)/g;
    const matches = Array.from(params.markdownContent.matchAll(imageLinkRegex));
    if (matches.length === 0) {
        return { content: params.markdownContent, migratedCount: 0 };
    }

    interface ParsedImageMatch {
        fullMatch: string;
        index: number;
        altText: string;
        rawTarget: string;
        titlePart: string;
        sourcePath: string | null;
        fileName: string;
        canMigrate: boolean;
    }

    const parsedMatches: ParsedImageMatch[] = [];
    const itemsToMigrate: Array<[string, string]> = [];
    // 记录每个待迁移项对应到 parsedMatches 的下标，确保即使后端跳过个别不存在文件也不会错位
    const migratableMatchIndices: number[] = [];

    for (const m of matches) {
        const fullMatch = m[0];
        const matchIndex = m.index ?? 0;
        const altText = m[1] ?? "";
        const rawTarget = (m[2] ?? m[3] ?? "").trim();
        const titleRaw = m[4];
        const titlePart = titleRaw !== undefined ? ` "${titleRaw}"` : "";

        const resolvedSource = resolveSourceFilePathForMigration(
            rawTarget,
            editablePreviousPath,
        );
        const cleanName =
            (resolvedSource || rawTarget)
                .split(/[?#]/)[0]
                .split(/[/\\]/)
                .pop() || "image.png";

        const canMigrate = Boolean(resolvedSource && resolveImageFormatSpec(cleanName));
        const currentIdx = parsedMatches.length;

        parsedMatches.push({
            fullMatch,
            index: matchIndex,
            altText,
            rawTarget,
            titlePart,
            sourcePath: resolvedSource,
            fileName: cleanName,
            canMigrate,
        });

        if (canMigrate && resolvedSource) {
            itemsToMigrate.push([resolvedSource, cleanName]);
            migratableMatchIndices.push(currentIdx);
        }
    }

    if (itemsToMigrate.length === 0) {
        return { content: params.markdownContent, migratedCount: 0 };
    }

    let migratedEntries: MigratedImageResultItem[] = [];
    try {
        migratedEntries = await invoke<MigratedImageResultItem[]>(
            "copy_images_for_migration",
            {
                items: itemsToMigrate,
                targetDir: plan.absoluteDir,
            },
        );
    } catch (error) {
        console.error("Failed to migrate document images on save:", error);
        return { content: params.markdownContent, migratedCount: 0 };
    }

    if (!Array.isArray(migratedEntries) || migratedEntries.length === 0) {
        return { content: params.markdownContent, migratedCount: 0 };
    }

    // 后端会跳过不存在的源文件，这里按 originalFileName + 出现顺序精确匹配，不让跳过项挤乱后续同名图
    const queuesByName = new Map<string, MigratedImageResultItem[]>();
    for (const entry of migratedEntries) {
        const key = entry.originalFileName.toLowerCase();
        const list = queuesByName.get(key) ?? [];
        list.push(entry);
        queuesByName.set(key, list);
    }

    const replacementByMatchIndex = new Map<number, string>();
    const relPrefix = plan.relativeDir.replace(/\/+$/, "");

    for (const matchIdx of migratableMatchIndices) {
        const item = parsedMatches[matchIdx];
        if (!item || !item.rawTarget || isExternalOrNonFileUri(item.rawTarget)) {
            continue;
        }
        const queue = queuesByName.get(item.fileName.toLowerCase());
        const nextEntry = queue?.shift();
        if (!nextEntry) {
            continue;
        }

        const nextRelPath = `${relPrefix}/${nextEntry.savedFileName}`;
        const safeRelPath = /\s/.test(nextRelPath) ? `<${nextRelPath}>` : nextRelPath;
        replacementByMatchIndex.set(
            matchIdx,
            `![${item.altText}](${safeRelPath}${item.titlePart})`,
        );
    }

    if (replacementByMatchIndex.size === 0) {
        return { content: params.markdownContent, migratedCount: 0 };
    }

    // 按原始字符串偏移量切片拼接，避免全文正则二次匹配导致同名片段误替换
    let cursor = 0;
    let output = "";
    let replacedCount = 0;

    for (let i = 0; i < parsedMatches.length; i++) {
        const current = parsedMatches[i];
        output += params.markdownContent.slice(cursor, current.index);
        const replacement = replacementByMatchIndex.get(i);
        if (replacement !== undefined) {
            output += replacement;
            replacedCount++;
        } else {
            output += current.fullMatch;
        }
        cursor = current.index + current.fullMatch.length;
    }
    output += params.markdownContent.slice(cursor);

    return {
        content: output,
        migratedCount: replacedCount,
    };
}

export interface ImageTranscodeFallbackResult {
    cachedPath: string;
    format: string;
    fromCache: boolean;
}

const memoryTranscodeCache = new Map<string, string>();
const inflightTranscodeTasks = new Map<string, Promise<string | null>>();

const MAX_TRANSCODE_CONCURRENCY = 4;
let activeTranscodeCount = 0;

interface QueuedTranscodeItem {
    run: () => void;
    priority: number;
    seq: number;
}

const pendingTranscodeQueue: QueuedTranscodeItem[] = [];
let transcodeSeqCounter = 0;

function pumpTranscodeQueue(): void {
    while (
        activeTranscodeCount < MAX_TRANSCODE_CONCURRENCY &&
        pendingTranscodeQueue.length > 0
    ) {
        pendingTranscodeQueue.sort((a, b) => {
            if (b.priority !== a.priority) return b.priority - a.priority;
            return a.seq - b.seq;
        });
        const next = pendingTranscodeQueue.shift();
        if (!next) break;
        activeTranscodeCount++;
        next.run();
    }
}

function enqueueTranscodeSlot(priority: number): Promise<void> {
    if (activeTranscodeCount < MAX_TRANSCODE_CONCURRENCY) {
        activeTranscodeCount++;
        return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
        pendingTranscodeQueue.push({
            run: resolve,
            priority,
            seq: ++transcodeSeqCounter,
        });
    });
}

function releaseTranscodeSlot(): void {
    activeTranscodeCount = Math.max(0, activeTranscodeCount - 1);
    pumpTranscodeQueue();
}

// 1080 档使用 800px，2160 及以上档使用 1600px
export function resolvePreviewMaxEdgeForDisplay(): 800 | 1600 {
    if (typeof window === "undefined") return 800;
    const screenW = window.screen?.width || 0;
    const screenH = window.screen?.height || 0;
    const dpr = window.devicePixelRatio || 1;
    const maxLogicalEdge = Math.max(screenW, screenH, window.innerWidth, window.innerHeight);
    const maxPhysicalEdge = Math.max(screenW * dpr, screenH * dpr);
    return maxLogicalEdge >= 2160 || maxPhysicalEdge >= 2160 ? 1600 : 800;
}

// 请求 Rust 后端对无法原生渲染的本地图片进行兜底转码（内存热缓存 + 并发去重 + 4 路并发队列）
export async function requestImageTranscodeFallback(
    sourceDiskPath: string,
    maxEdge?: number,
    options?: { priority?: number },
): Promise<string | null> {
    const cleanPath = sourceDiskPath
        .trim()
        .replace(/^file:\/\//i, "");
    if (!cleanPath || /^(https?:|data:|blob:|asset:|tauri:)/i.test(cleanPath)) {
        return null;
    }

    const effectiveMaxEdge = maxEdge ?? resolvePreviewMaxEdgeForDisplay();
    const priority = options?.priority ?? 0;
    const lookupKey = `${normalizeImageLookupKey(cleanPath)}::${effectiveMaxEdge}`;
    const cached = memoryTranscodeCache.get(lookupKey);
    if (cached) {
        return cached;
    }

    const existingTask = inflightTranscodeTasks.get(lookupKey);
    if (existingTask) {
        return existingTask;
    }

    if (!hasTauriInvoke()) {
        return null;
    }

    const task = (async () => {
        await enqueueTranscodeSlot(priority);
        try {
            const res = await invoke<ImageTranscodeFallbackResult>(
                "transcode_image_fallback",
                {
                    sourcePath: cleanPath,
                    maxEdge: effectiveMaxEdge,
                },
            );
            const targetPath = res?.cachedPath?.trim() || "";
            if (targetPath) {
                memoryTranscodeCache.set(lookupKey, targetPath);
                return targetPath;
            }
            return null;
        } catch {
            return null;
        } finally {
            releaseTranscodeSlot();
            inflightTranscodeTasks.delete(lookupKey);
        }
    })();

    inflightTranscodeTasks.set(lookupKey, task);
    return task;
}

// 异步解析目标图片目录：已命名文档先真实检测同级 <docDir>/assets 是否存在（meta.is_dir()）
export async function resolveTargetImageFolderPlan(params: {
    filePath: string | null;
    fileName: string;
    markdownContent: string;
}): Promise<TargetImageFolderPlan> {
    if (!params.filePath) {
        return planTargetImageFolder({
            filePath: null,
            fileName: params.fileName,
            markdownContent: params.markdownContent,
            existingAssetsDir: false,
        });
    }

    const editablePath = resolveEditableDocPath(params.filePath) || params.filePath;
    const docDir = getDirectoryPath(editablePath);
    const sep = editablePath.includes("\\") ? "\\" : "/";
    const hasExistingAssetsDir = docDir
        ? await (await import("./fileService")).fileService.directoryExists(
            `${docDir}${sep}assets`,
        )
        : false;

    return planTargetImageFolder({
        filePath: editablePath,
        fileName: params.fileName,
        markdownContent: params.markdownContent,
        existingAssetsDir: hasExistingAssetsDir,
    });
}

// 同步正文中指向 `<oldStem>.assets/` 的相对链接前缀为 `<newStem>.assets/`
export function rewriteOwnedAssetsLinksOnRename(
    markdownContent: string,
    oldStem: string,
    newStem: string,
): { content: string; replacedCount: number } {
    if (!markdownContent || !oldStem || !newStem || oldStem === newStem) {
        return { content: markdownContent, replacedCount: 0 };
    }
    if (oldStem.toLowerCase() === "assets" || newStem.toLowerCase() === "assets") {
        return { content: markdownContent, replacedCount: 0 };
    }

    const escapedOld = oldStem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const prefixRegex = new RegExp(
        `(!\\[[^\\]]*\\]\\(\\s*<?)(\\.\\/)?${escapedOld}\\.assets\\/`,
        "g",
    );

    let replacedCount = 0;
    const nextContent = markdownContent.replace(
        prefixRegex,
        (_match, imgPrefix: string, dotSlash?: string) => {
            replacedCount++;
            return `${imgPrefix}${dotSlash ?? "./"}${newStem}.assets/`;
        },
    );

    return { content: nextContent, replacedCount };
}

// 文档重命名时，仅重命名同级存在的软件专属 `<oldStem>.assets` 文件夹（跳过 GitHub 自有 assets/ 与同名冲突）
export async function syncOwnedAssetsFolderOnDocumentRename(params: {
    oldFilePath: string;
    newFilePath: string;
    markdownContent: string;
}): Promise<{
    renamedDir: boolean;
    content: string;
    replacedCount: number;
}> {
    // .mdz 外部重命名不处理外部同级 assets 目录，包内同步由保存时 mdz_pack 负责
    if (
        params.oldFilePath.toLowerCase().endsWith(".mdz") ||
        params.newFilePath.toLowerCase().endsWith(".mdz")
    ) {
        return { renamedDir: false, content: params.markdownContent, replacedCount: 0 };
    }

    const oldDir = getDirectoryPath(params.oldFilePath);
    const newDir = getDirectoryPath(params.newFilePath);
    if (!oldDir || !newDir) {
        return { renamedDir: false, content: params.markdownContent, replacedCount: 0 };
    }

    // 仅处理同级重命名；跨目录移动走既有迁移逻辑，避免误改跨目录结构
    const { normalizeDirectoryPath, fileService } = await import("./fileService");
    if (normalizeDirectoryPath(oldDir) !== normalizeDirectoryPath(newDir)) {
        return { renamedDir: false, content: params.markdownContent, replacedCount: 0 };
    }

    const oldFileName = params.oldFilePath.split(/[/\\]/).pop() || "";
    const newFileName = params.newFilePath.split(/[/\\]/).pop() || "";
    const oldStem = extractFileStem(oldFileName);
    const newStem = extractFileStem(newFileName);

    if (!oldStem || !newStem || oldStem === newStem) {
        return { renamedDir: false, content: params.markdownContent, replacedCount: 0 };
    }

    // 明确排除通用 assets 目录，只认 `<oldStem>.assets`
    if (oldStem.toLowerCase() === "assets" || newStem.toLowerCase() === "assets") {
        return { renamedDir: false, content: params.markdownContent, replacedCount: 0 };
    }

    const sep = oldDir.includes("\\") ? "\\" : "/";
    const oldAssetsDir = `${oldDir}${sep}${oldStem}.assets`;
    const newAssetsDir = `${oldDir}${sep}${newStem}.assets`;

    const oldExists = await fileService.directoryExists(oldAssetsDir);
    if (!oldExists) {
        return { renamedDir: false, content: params.markdownContent, replacedCount: 0 };
    }

    const newExists = await fileService.directoryExists(newAssetsDir);
    if (newExists) {
        // 目标专属目录已存在时不静默覆盖
        return { renamedDir: false, content: params.markdownContent, replacedCount: 0 };
    }

    const renamedOk = await fileService.renameDirectory(oldAssetsDir, newAssetsDir);
    if (!renamedOk) {
        return { renamedDir: false, content: params.markdownContent, replacedCount: 0 };
    }

    const rewritten = rewriteOwnedAssetsLinksOnRename(
        params.markdownContent,
        oldStem,
        newStem,
    );

    return {
        renamedDir: true,
        content: rewritten.content,
        replacedCount: rewritten.replacedCount,
    };
}
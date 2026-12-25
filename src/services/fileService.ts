// src/services/fileService.ts — 桌面文件读写、格式白名单与元数据服务

import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import { mdzService } from "./mdzService";

// 支持 .md / .markdown / .mdz 后缀
const SUPPORTED_EXTENSIONS = new Set(["md", "markdown", "mdz"]);

// Windows 保留设备名（不区分大小写，且带扩展名时前缀也受限）
const WINDOWS_RESERVED_NAMES = new Set([
    "con",
    "prn",
    "aux",
    "nul",
    "com1",
    "com2",
    "com3",
    "com4",
    "com5",
    "com6",
    "com7",
    "com8",
    "com9",
    "lpt1",
    "lpt2",
    "lpt3",
    "lpt4",
    "lpt5",
    "lpt6",
    "lpt7",
    "lpt8",
    "lpt9",
]);

// 三大 PC 桌面平台（Windows / macOS / Linux）均不安全的字符（含控制字符与路径分隔符）
// 补充 C1 控制字符区间 \u0080-\u009F
const INVALID_FILENAME_CHARS_RE = /[<>:"/\\|?*\u0000-\u001F\u007F-\u009F]/g;

// 不可见字符：零宽、双向控制、行/段分隔
const INVISIBLE_FILENAME_CHARS_RE =
    /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u2028\u2029]/g;

// 各种 Unicode 空白（NBSP、en/em space、全角空格等），统一折叠为半角空格
const UNICODE_WHITESPACE_RE = /[\u00A0\u2000-\u200A\u3000]/g;

// 单段文件名 UTF-8 字节上限（留 .md/.mdz 和 .assets 的余量）
// macOS APFS / Linux ext4 单段 255 bytes，这里预留 15 bytes 给扩展名与后缀
const MAX_FILENAME_BYTES = 240;

// 常见非文本首行（代码块围栏、分隔线、数学块起止、HTML 块起止）
const NON_TEXT_FIRST_LINE_RE = /^(```|~~~|---|\*\*\*|___|:::|\$\$|<\/?[a-zA-Z][^>]*>)\s*$/;

export interface LoadedFileResult {
    path: string;
    content: string;
    createdAt?: number | null;
    mtime?: number | null;
    isReadOnly?: boolean;
}

export interface FileMetaInfo {
    createdAt?: number | null;
    mtime?: number | null;
    isReadOnly?: boolean;
}

export interface SaveFileAsOptions {
    content?: string;
    fallbackName?: string;
    preferredKind?: "md" | "mdz" | "untitled";
    preferredDirectory?: string | null;
    platform?: string;
}

// 校验文件路径是否为受支持的 .md 或 .mdz
export function isSupportedDocumentPath(filePath: string): boolean {
    if (!filePath) return false;
    const cleanPath = filePath.split(/[?#]/)[0];
    const ext = cleanPath.split(".").pop()?.toLowerCase() ?? "";
    return SUPPORTED_EXTENSIONS.has(ext);
}

// 判断路径是否为 .mdz 打包文档
function isMdzDocumentPath(filePath: string): boolean {
    if (!filePath) return false;
    return filePath.split(/[?#]/)[0].toLowerCase().endsWith(".mdz");
}

// 获取路径所在目录（兼容 / 与 \）
export function getDirectoryPath(filePath: string | null | undefined): string | null {
    if (!filePath) return null;
    const idx = Math.max(filePath.lastIndexOf("/"), filePath.lastIndexOf("\\"));
    if (idx <= 0) return null;
    return filePath.slice(0, idx);
}

// 清洗单行 Markdown 文本，提取适合作为标题/文件名的片段
function extractCleanFirstLine(rawContent: string, fallbackName: string): string {
    const lines = rawContent.replace(/\r\n?/g, "\n").split("\n");
    for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (!trimmed) continue;
        if (NON_TEXT_FIRST_LINE_RE.test(trimmed)) {
            return fallbackName;
        }

        let cleaned = trimmed
            // 去除 ATX 标题井号
            .replace(/^#{1,6}\s+/, "")
            // 去除引用符号
            .replace(/^(>\s*)+/, "")
            // 去除任务列表与无序/有序列表前缀
            .replace(/^([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/, "")
            // 去除行内代码反引号
            .replace(/`+/g, "")
            // 去除常见行内强调 / 删除线符号
            .replace(/(\*\*|__|\*|_|~~)/g, "")
            // 将 Markdown 链接 [文本](url) 还原为文本
            .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
            .trim();

        if (cleaned) {
            return cleaned;
        }
    }

    return fallbackName;
}

// 将任意字符串合法化为符合 Windows / macOS / Linux 规范的基础文件名（不含扩展名）
// 处理：NFC 归一化 → 去零宽/双向/行分隔符 → Unicode 空白折叠 → 非法字符替换 →
//      折叠空白 → trim 首尾点/空白 → 字符数截断 → UTF-8 字节截断 →
//      空 → fallback → Windows 保留设备名按 stem 判断加后缀
export function sanitizeFileBaseName(
    rawInput: string,
    fallback = "未命名",
    maxChars = 48,
): string {
    // 1. Unicode NFC 归一化（macOS NFD 存的文件在 Windows 上的问题）
    let base = (rawInput ?? "").normalize("NFC");

    // 2. 删除不可见字符（零宽、双向控制、行/段分隔符）
    base = base.replace(INVISIBLE_FILENAME_CHARS_RE, "");

    // 3. Unicode 空白 → 半角空格
    base = base.replace(UNICODE_WHITESPACE_RE, " ");

    // 4. 替换 ASCII + C1 非法字符为空格
    base = base.replace(INVALID_FILENAME_CHARS_RE, " ");

    // 5. 折叠连续空白
    base = base.replace(/\s+/g, " ");

    // 6. trim 首尾空白与点（Windows 禁止尾部空格/点，macOS/Linux 避免首部点变隐藏文件）
    base = base.replace(/^[.\s]+|[.\s]+$/g, "").trim();

    // 7. 按字符数截断
    if (maxChars > 0) {
        const chars = Array.from(base);
        if (chars.length > maxChars) {
            base = chars
                .slice(0, maxChars)
                .join("")
                .replace(/^[.\s]+|[.\s]+$/g, "")
                .trim();
        }
    }

    // 8. 按 UTF-8 字节数截断（不切到多字节字符中间）
    if (base) {
        let bytes = 0;
        let cutAt = base.length;
        for (let i = 0; i < base.length; i++) {
            const code = base.codePointAt(i)!;
            const charBytes =
                code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4;
            if (bytes + charBytes > MAX_FILENAME_BYTES) {
                cutAt = i;
                break;
            }
            bytes += charBytes;
            if (code > 0xffff) i++; // 跳过 UTF-16 代理对的低半部分
        }
        if (cutAt < base.length) {
            base = base
                .slice(0, cutAt)
                .replace(/^[.\s]+|[.\s]+$/g, "")
                .trim();
        }
    }

    // 9. 空字符串 → fallback（fallback 可传 ""，供调用方检测"清理后为空"）
    if (!base) {
        base = fallback ?? "";
    }

    // 10. Windows 保留设备名：按第一个 . 之前的部分判断
    //     CON、CON.abc、con.md 都要处理（Windows 规则：stem = CON 即保留）
    if (base) {
        const stemForCheck = base.split(".")[0].toLowerCase();
        if (WINDOWS_RESERVED_NAMES.has(stemForCheck)) {
            base = `${base}_file`;
        }
    }

    return base;
}

// 从 fallback 名字里拆掉 .md/.markdown/.mdz 扩展名，便于作为 fallbackBase 使用
function stripExtensionForFallback(name: string): string {
    const lower = (name ?? "").toLowerCase();
    if (lower.endsWith(".mdz")) return name.slice(0, -4);
    if (lower.endsWith(".markdown")) return name.slice(0, -9);
    if (lower.endsWith(".md")) return name.slice(0, -3);
    return name ?? "";
}

// 规范化完整路径：目录部分不动，只规范化最后一段文件名
// - 已带 .md / .mdz 时尊重原扩展名
// - 未带时按 preferredKind 补
// - 清理后为空时 fallback 到 fallbackBaseName（传 tab.fileName 可保留“未命名 1”这种默认名）
export function sanitizePathFileName(
    fullPath: string,
    preferredKind?: "md" | "mdz" | "untitled",
    fallbackBaseName = "未命名",
): string {
    if (!fullPath) return fullPath;

    const lastSlashIndex = Math.max(
        fullPath.lastIndexOf("/"),
        fullPath.lastIndexOf("\\"),
    );
    const dirPart = lastSlashIndex >= 0 ? fullPath.slice(0, lastSlashIndex) : "";
    const separator = lastSlashIndex >= 0 ? fullPath[lastSlashIndex] : "";
    const fileName =
        lastSlashIndex >= 0 ? fullPath.slice(lastSlashIndex + 1) : fullPath;

    const lowerName = fileName.toLowerCase();
    let explicitExt: ".md" | ".markdown" | ".mdz" | null = null;
    let rawStem = fileName;
    if (lowerName.endsWith(".mdz")) {
        explicitExt = ".mdz";
        rawStem = fileName.slice(0, -4);
    } else if (lowerName.endsWith(".markdown")) {
        explicitExt = ".markdown";
        rawStem = fileName.slice(0, -9);
    } else if (lowerName.endsWith(".md")) {
        explicitExt = ".md";
        rawStem = fileName.slice(0, -3);
    }

    const cleanFallback =
        sanitizeFileBaseName(
            stripExtensionForFallback(fallbackBaseName || "未命名"),
            "未命名",
            48,
        ) || "未命名";

    const sanitizedStem = sanitizeFileBaseName(rawStem, cleanFallback, 48);
    const finalExt = explicitExt ?? resolveTargetExtension(preferredKind);

    if (dirPart || separator) {
        return `${dirPart}${separator}${sanitizedStem}${finalExt}`;
    }
    return `${sanitizedStem}${finalExt}`;
}

// 根据文档类型决定目标扩展名（默认 .md，加密包为 .mdz）
function resolveTargetExtension(preferredKind?: "md" | "mdz" | "untitled"): ".md" | ".mdz" {
    return preferredKind === "mdz" ? ".mdz" : ".md";
}

// 为建议名称或路径拼接目标扩展名，避免生成 .md.md / .mdz.md 等双后缀
export function ensureDocumentExtension(
    nameOrPath: string,
    preferredKind?: "md" | "mdz" | "untitled",
): string {
    const targetExt = resolveTargetExtension(preferredKind);
    const trimmed = nameOrPath.trim();
    if (!trimmed) {
        return `未命名${targetExt}`;
    }

    const lower = trimmed.toLowerCase();
    // 若已明确以受支持的 .md / .markdown / .mdz 结尾，尊重原有扩展名，不重复追加
    if (
        lower.endsWith(".md") ||
        lower.endsWith(".markdown") ||
        lower.endsWith(".mdz")
    ) {
        return trimmed;
    }

    // 清理尾部残留的孤立句点后再拼接扩展名
    const withoutTrailingDots = trimmed.replace(/\.+$/g, "").trim();
    const safeBase = withoutTrailingDots || "未命名";
    return `${safeBase}${targetExt}`;
}

// 根据文档内容生成合法的默认保存文件名（含扩展名）
export function buildSuggestedSaveFileName(params: {
    content: string;
    fallbackName?: string;
    preferredKind?: "md" | "mdz" | "untitled";
}): string {
    const fallbackBase = sanitizeFileBaseName(params.fallbackName || "未命名", "未命名", 48);
    const extracted = extractCleanFirstLine(params.content, fallbackBase);

    // 若首行本身已带 .md 或 .mdz 后缀，先拆出主干合法化，再补回对应后缀
    const lowerExtracted = extracted.toLowerCase();
    let explicitExt: ".md" | ".markdown" | ".mdz" | null = null;
    let rawStem = extracted;
    if (lowerExtracted.endsWith(".mdz")) {
        explicitExt = ".mdz";
        rawStem = extracted.slice(0, -4);
    } else if (lowerExtracted.endsWith(".markdown")) {
        explicitExt = ".markdown";
        rawStem = extracted.slice(0, -9);
    } else if (lowerExtracted.endsWith(".md")) {
        explicitExt = ".md";
        rawStem = extracted.slice(0, -3);
    }

    const sanitizedStem = sanitizeFileBaseName(rawStem, fallbackBase, 48);
    const finalExt = explicitExt ?? resolveTargetExtension(params.preferredKind);
    return `${sanitizedStem}${finalExt}`;
}

// 规范化后端 read_file 返回值（兼容 string 或对象结构）
function normalizeReadPayload(
    raw: unknown,
    fallbackMeta?: FileMetaInfo | null,
): { content: string; createdAt: number | null; mtime: number | null; isReadOnly: boolean } {
    const fallbackCreatedAt =
        typeof fallbackMeta?.createdAt === "number" ? fallbackMeta.createdAt : null;
    const fallbackMtime =
        typeof fallbackMeta?.mtime === "number" ? fallbackMeta.mtime : null;

    if (typeof raw === "string") {
        return {
            content: raw,
            createdAt: fallbackCreatedAt,
            mtime: fallbackMtime,
            isReadOnly: Boolean(fallbackMeta?.isReadOnly),
        };
    }

    if (raw && typeof raw === "object") {
        const obj = raw as {
            content?: unknown;
            createdAt?: unknown;
            created_at?: unknown;
            mtime?: unknown;
            isReadOnly?: unknown;
            is_read_only?: unknown;
        };
        if (typeof obj.content === "string") {
            const createdAt =
                typeof obj.createdAt === "number"
                    ? obj.createdAt
                    : typeof obj.created_at === "number"
                        ? obj.created_at
                        : fallbackCreatedAt;
            const mtime =
                typeof obj.mtime === "number"
                    ? obj.mtime
                    : fallbackMtime;
            const ro =
                typeof obj.isReadOnly === "boolean"
                    ? obj.isReadOnly
                    : typeof obj.is_read_only === "boolean"
                        ? obj.is_read_only
                        : Boolean(fallbackMeta?.isReadOnly);
            return { content: obj.content, createdAt, mtime, isReadOnly: ro };
        }
    }

    throw new Error("Invalid file content payload");
}

export const fileService = {
    // 检测指定路径是否为真实存在的文件夹（仅检查同级目录 meta.is_dir()）
    async directoryExists(dirPath: string): Promise<boolean> {
        if (!dirPath || !dirPath.trim()) return false;
        try {
            const exists = await invoke<boolean>("directory_exists", { path: dirPath });
            return Boolean(exists);
        } catch {
            return false;
        }
    },

    // 重命名磁盘文件夹
    async renameDirectory(oldPath: string, newPath: string): Promise<boolean> {
        if (!oldPath || !newPath) return false;
        try {
            await invoke("rename_directory", { oldPath, newPath });
            return true;
        } catch (error) {
            console.error("Failed to rename directory:", error);
            return false;
        }
    },

    // 获取文件元数据（用于外部修改检测与文件存在性检查）
    async getFileMetadata(path: string): Promise<FileMetaInfo | null> {
        if (!path || !isSupportedDocumentPath(path)) return null;
        try {
            const raw = await invoke<unknown>("get_file_metadata", { path });
            if (!raw || typeof raw !== "object") return null;
            const obj = raw as {
                createdAt?: unknown;
                created_at?: unknown;
                mtime?: unknown;
                isReadOnly?: unknown;
                is_read_only?: unknown;
            };
            const createdAt =
                typeof obj.createdAt === "number"
                    ? obj.createdAt
                    : typeof obj.created_at === "number"
                        ? obj.created_at
                        : null;
            return {
                createdAt,
                mtime: typeof obj.mtime === "number" ? obj.mtime : null,
                isReadOnly:
                    typeof obj.isReadOnly === "boolean"
                        ? obj.isReadOnly
                        : typeof obj.is_read_only === "boolean"
                            ? obj.is_read_only
                            : false,
            };
        } catch {
            return null;
        }
    },

    // 读取目录下的一级文件夹与 .md / .mdz 文件（已按文件夹、文件及字母排序）
    async listDirectory(dirPath: string): Promise<DirectoryEntryItem[]> {
        if (!dirPath) return [];
        const raw = await invoke<unknown>("list_directory_entries", { path: dirPath });
        if (!Array.isArray(raw)) return [];
        return raw
            .filter((item): item is DirectoryEntryItem => {
                if (!item || typeof item !== "object") return false;
                const obj = item as Record<string, unknown>;
                return (
                    typeof obj.name === "string" &&
                    typeof obj.path === "string" &&
                    typeof obj.isDir === "boolean" &&
                    (obj.kind === "dir" || obj.kind === "md" || obj.kind === "mdz")
                );
            });
    },

    // 按指定路径读取文件内容（供 openFileAtPath、重载、外部修改检查复用）
    async readFile(path: string): Promise<LoadedFileResult | null> {
        if (!isSupportedDocumentPath(path)) {
            throw new Error(`Unsupported file format: ${path}`);
        }
        const meta = await this.getFileMetadata(path);
        let readPath = path;
        if (isMdzDocumentPath(path)) {
            readPath = await mdzService.ensureEntryPath(path);
        }
        const raw = await invoke<unknown>("read_file", { path: readPath });
        const normalized = normalizeReadPayload(raw, meta);
        return {
            path,
            content: normalized.content,
            createdAt: normalized.createdAt,
            mtime: normalized.mtime,
            isReadOnly: normalized.isReadOnly,
        };
    },

    // 弹出原生对话框选择一个或多个 .md / .mdz 文件并读取（支持 Ctrl/Cmd 多选与 Shift 连选）
    async openFiles(): Promise<LoadedFileResult[]> {
        const selected = await open({
            multiple: true,
            filters: [
                {
                    name: "Markdown (.md, .markdown, .mdz)",
                    extensions: ["md", "markdown", "mdz"],
                },
            ],
        });

        if (!selected) {
            return [];
        }

        const rawPaths = Array.isArray(selected) ? selected : [selected];
        const uniquePaths: string[] = [];
        const seen = new Set<string>();

        for (const p of rawPaths) {
            if (typeof p !== "string") continue;
            const trimmed = p.trim();
            if (!trimmed || !isSupportedDocumentPath(trimmed)) continue;
            const key = trimmed.replace(/\\/g, "/").toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            uniquePaths.push(trimmed);
        }

        const results: LoadedFileResult[] = [];
        for (const filePath of uniquePaths) {
            try {
                const loaded = await this.readFile(filePath);
                if (loaded) {
                    results.push(loaded);
                }
            } catch (error) {
                console.error(`Failed to read file: ${filePath}`, error);
            }
        }

        return results;
    },

    // 保留单文件读取别名，兼容现有调用方
    async openFile(): Promise<LoadedFileResult | null> {
        const files = await this.openFiles();
        return files[0] ?? null;
    },

    // 保存内容到指定路径（异常上抛交由 store 区分无权限 / 不存在 / 冲突）
    async saveFile(path: string, content: string): Promise<boolean> {
        if (!path) return false;
        if (isMdzDocumentPath(path)) {
            await mdzService.saveMdz(path, content);
            return true;
        }
        await invoke("save_file", { path, content });
        return true;
    },

    // 弹出另存为对话框（支持默认文件名、推荐目录、平台适配与文档扩展名兜底）并写入文件
    async saveFileAs(
        content: string,
        options: Omit<SaveFileAsOptions, "content"> = {},
    ): Promise<string | null> {
        const suggestedFileName = buildSuggestedSaveFileName({
            content,
            fallbackName: options.fallbackName,
            preferredKind: options.preferredKind,
        });

        const isWin = options.platform === "windows";
        const sep = isWin ? "\\" : "/";
        const cleanDir = options.preferredDirectory
            ? options.preferredDirectory.replace(/[\\/]+$/, "")
            : "";

        const defaultPath = cleanDir
            ? `${cleanDir}${sep}${suggestedFileName}`
            : suggestedFileName;

        const targetExt = resolveTargetExtension(options.preferredKind).slice(1);
        const filterExtensions =
            targetExt === "mdz"
                ? ["mdz", "md", "markdown"]
                : ["md", "markdown", "mdz"];

        const targetPath = await save({
            defaultPath,
            filters: [
                {
                    name: "Markdown",
                    extensions: filterExtensions,
                },
            ],
        });

        if (!targetPath || typeof targetPath !== "string") {
            return null;
        }

        // 用户另存为对话框可能返回带首尾空格/非法字符的名字，统一走完整规范化
        const finalTargetPath = sanitizePathFileName(
            targetPath,
            options.preferredKind,
            options.fallbackName || "未命名",
        );
        if (isMdzDocumentPath(finalTargetPath)) {
            await mdzService.saveMdzAs(finalTargetPath, content);
        } else {
            await invoke("save_file", { path: finalTargetPath, content });
        }
        return finalTargetPath;
    },

    // 弹出 HTML 另存为对话框并写入 HTML 内容
    // htmlContent 支持两种形式：
    //   - string：直接写入
    //   - (targetPath) => string | Promise<string>：对话框返回路径后再计算最终内容
    //     用于"根据最终路径决定是否改写 HTML 里的图片引用"这类场景
    async saveHtmlFileAs(
        htmlContent: string | ((targetPath: string) => string | Promise<string>),
        options: {
            fallbackName?: string;
            preferredDirectory?: string | null;
            platform?: string;
        } = {},
    ): Promise<string | null> {
        // 默认文件名：清洗非法字符 → 拼接 .html
        const cleanBase =
            sanitizeFileBaseName(
                options.fallbackName || "未命名文档",
                "未命名文档",
                48,
            ) || "未命名文档";
        const suggestedFileName = `${cleanBase}.html`;

        const isWin = options.platform === "windows";
        const sep = isWin ? "\\" : "/";
        const cleanDir = options.preferredDirectory
            ? options.preferredDirectory.replace(/[\\/]+$/, "")
            : "";

        const defaultPath = cleanDir
            ? `${cleanDir}${sep}${suggestedFileName}`
            : suggestedFileName;

        const targetPath = await save({
            defaultPath,
            filters: [
                {
                    name: "HTML",
                    extensions: ["html"],
                },
            ],
        });

        if (!targetPath || typeof targetPath !== "string") {
            return null;
        }

        const finalContent =
            typeof htmlContent === "function"
                ? await htmlContent(targetPath)
                : htmlContent;

        // 用户选的路径直接采用，不再二次清洗（尊重对话框返回结果）
        await invoke("save_text_file", { path: targetPath, content: finalContent });
        return targetPath;
    },

    // 弹出 PDF 另存为对话框，返回目标路径（不写文件，写入由 Rust 完成）
    async savePdfFileAs(
        options: {
            fallbackName?: string;
            preferredDirectory?: string | null;
            platform?: string;
        } = {},
    ): Promise<string | null> {
        const cleanBase =
            sanitizeFileBaseName(
                options.fallbackName || "未命名文档",
                "未命名文档",
                48,
            ) || "未命名文档";
        const suggestedFileName = `${cleanBase}.pdf`;

        const isWin = options.platform === "windows";
        const sep = isWin ? "\\" : "/";
        const cleanDir = options.preferredDirectory
            ? options.preferredDirectory.replace(/[\\/]+$/, "")
            : "";

        const defaultPath = cleanDir
            ? `${cleanDir}${sep}${suggestedFileName}`
            : suggestedFileName;

        const targetPath = await save({
            defaultPath,
            filters: [
                {
                    name: "PDF",
                    extensions: ["pdf"],
                },
            ],
        });

        if (!targetPath || typeof targetPath !== "string") {
            return null;
        }

        return targetPath;
    },

    // 重命名磁盘文件
    async renameFile(oldPath: string, newPath: string): Promise<boolean> {
        try {
            await invoke("rename_file", { oldPath, newPath });
            if (isMdzDocumentPath(oldPath) || isMdzDocumentPath(newPath)) {
                await mdzService.renameWorkspace(oldPath, newPath);
            }
            return true;
        } catch (error) {
            console.error("Failed to rename file:", error);
            return false;
        }
    },

    // 在系统文件管理器中打开文件所在文件夹（尽量选中目标文件）
    async openContainingFolder(filePath: string): Promise<boolean> {
        if (!filePath || !isSupportedDocumentPath(filePath)) return false;
        try {
            await invoke("open_containing_folder", { path: filePath });
            return true;
        } catch (error) {
            console.error("Failed to open containing folder:", error);
            return false;
        }
    },
};

export interface DirectoryEntryItem {
    name: string;
    path: string;
    isDir: boolean;
    kind: "dir" | "md" | "mdz";
}

// 规范化目录路径（统一分隔符、去尾斜杠、统一大小写便于比对）
export function normalizeDirectoryPath(dirPath: string | null | undefined): string {
    if (!dirPath) return "";
    let normalized = dirPath.trim().replace(/\\/g, "/");
    // 保留盘符根如 "C:/" 或 UNIX 根 "/"
    if (/^[a-zA-Z]:\/+$/.test(normalized)) {
        normalized = normalized.slice(0, 2).toLowerCase() + "/";
        return normalized;
    }
    normalized = normalized.replace(/\/+$/, "");
    if (!normalized) return "/";
    if (/^[a-zA-Z]:/.test(normalized)) {
        normalized = normalized[0].toLowerCase() + normalized.slice(1);
    }
    return normalized;
}

// 判断 childDir 是否等于 parentDir 或为其子目录
export function isSameOrSubdirectory(targetDir: string, rootDir: string): boolean {
    const a = normalizeDirectoryPath(targetDir);
    const b = normalizeDirectoryPath(rootDir);
    if (!a || !b) return false;
    if (a === b) return true;
    const prefix = b.endsWith("/") ? b : `${b}/`;
    return a.startsWith(prefix);
}

// 获取目录名（用于顶部右侧展示）
export function getBaseFolderName(dirPath: string | null | undefined): string {
    if (!dirPath) return "";
    const cleaned = dirPath.replace(/[\\/]+$/, "");
    if (!cleaned) return "/";
    const idx = Math.max(cleaned.lastIndexOf("/"), cleaned.lastIndexOf("\\"));
    return idx >= 0 ? cleaned.slice(idx + 1) || cleaned : cleaned;
}
// src/export/exportPDF.ts
// FinchMark PDF 导出
// 分区 1：引擎切换开关
// 分区 2：i18n 读取
// 分区 3：图片路径辅助
// 分区 4：新方案 ferri-pdf（跨平台默认）
// 分区 5：Windows 备选方案 WebView2 PrintToPdf（可整段删除）
// 分区 6：对外入口

import { invoke } from "@tauri-apps/api/core";
import { platform } from "@tauri-apps/plugin-os";
import { buildPrintableHtml } from "./exportHTML";
import {
    fileService,
    getDirectoryPath,
} from "../services/fileService";
import { mdzService } from "../services/mdzService";
import { useDocumentStore } from "../stores/document";
import { useSettingsStore } from "../stores/settings";
import { emitToast } from "../composables/toast";

// ============================================================
// 分区 1：引擎切换开关（一行控制）
// ============================================================

// Windows 是否走旧方案：
//   保持 false = 全平台走新方案 ferri-pdf（默认）
//   改成 true  = Windows 走旧方案 WebView2 PrintToPdf（备选，用于对比测试）
const WINDOWS_USE_LEGACY_ENGINE = false;

// ============================================================
// 分区 2：i18n 读取
// ============================================================

// 从 Vue 全局读取 i18n 文案，失败时回退到 fallback
function resolvePdfText(
    key: string,
    fallback = "",
): string {
    const appRoot = document.querySelector<HTMLElement & { __vue_app__?: any }>("#app");
    const appT = appRoot?.__vue_app__?.config?.globalProperties?.$t;
    if (typeof appT === "function") {
        const res = appT(key);
        if (typeof res === "string" && res && res !== key) return res;
    }
    const globalT = (
        globalThis as {
            __VUE_I18N__?: { global?: { t?: (k: string) => string } };
        }
    ).__VUE_I18N__?.global?.t;
    if (typeof globalT === "function") {
        const res = globalT(key);
        if (typeof res === "string" && res && res !== key) return res;
    }
    return fallback;
}

// ============================================================
// 分区 3：图片路径辅助
// ============================================================

// 判断 src 是否为相对路径图片
function isRelativeImageSrc(src: string): boolean {
    if (!src) return false;
    const trimmed = src.trim();
    if (!trimmed) return false;
    if (/^(https?:|data:|blob:|file:|asset:|tauri:)/i.test(trimmed)) return false;
    if (trimmed.startsWith("/")) return false;
    if (/^[a-zA-Z]:[\\/]/.test(trimmed)) return false;
    return true;
}

// 从 HTML 中收集所有相对路径 img 的 src（去重）
function collectRelativeImageSrcs(html: string): string[] {
    const container = document.createElement("div");
    container.innerHTML = html;
    const imgs = Array.from(container.querySelectorAll("img"));
    const result: string[] = [];
    for (const img of imgs) {
        const src = img.getAttribute("src");
        if (src && isRelativeImageSrc(src)) result.push(src);
    }
    return Array.from(new Set(result));
}

// 把相对路径归一化（去掉 ./ ../ 前缀）
function normalizeRelativeForTarget(src: string): string {
    let s = src.trim();
    s = s.replace(/^(\.\/)+/, "");
    s = s.replace(/^(\.\.\/)+/, "");
    s = s.replace(/\.\.\//g, "");
    s = s.replace(/^[/\\]+/, "");
    return s;
}

// 拼接 baseDir 与 relPath 并处理 .. 归一化（越界返回 null）
function joinAndNormalize(baseDir: string, relPath: string): string | null {
    if (!baseDir) return null;
    const sep = baseDir.includes("\\") ? "\\" : "/";
    const baseParts = baseDir.replace(/[\\/]+$/, "").split(/[\\/]/);
    const relParts = relPath.trim().split(/[\\/]/);
    for (const part of relParts) {
        if (part === "." || part === "") continue;
        if (part === "..") {
            if (baseParts.length <= 1) return null;
            baseParts.pop();
        } else {
            baseParts.push(part);
        }
    }
    return baseParts.join(sep);
}


// ============================================================
// 分区 4：新方案（ferri-pdf，跨平台默认）
// ============================================================

// 用 ferri-pdf 导出 PDF（跨平台，A4 自动分页）
async function exportPdfViaFerriPdf(): Promise<void> {
    const docStore = useDocumentStore();
    const settingsStore = useSettingsStore();
    const tab = docStore.activeTab;

    if (!tab) {
        emitToast(resolvePdfText("export.exportHtmlNoDoc", "当前没有打开的文档"));
        return;
    }

    // 不带 CDN link：公式由 syncKatexMathmlForPdf 替换为 MathML，Mermaid 由 syncMermaidForPdf 重新渲染
    const rawHtml = await buildPrintableHtml();
    if (!rawHtml) return;

    const fallbackTitle = resolvePdfText("export.exportHtmlDefaultTitle", "未命名文档");
    const title = (tab.fileName || fallbackTitle).replace(/\.(md|mdz)$/i, "");

    const savedPath = await fileService.savePdfFileAs({
        fallbackName: title,
        platform: settingsStore.isMac ? "macos" : "windows",
    });
    if (!savedPath) return;

    // 计算 sourceBaseDir（供 ferri-pdf 从本地文件系统读取相对路径图片）
    const sourceDocPath = tab.filePath;
    let sourceBaseDir: string | null = null;
    if (sourceDocPath) {
        const isMdz = sourceDocPath.toLowerCase().endsWith(".mdz");
        if (isMdz) {
            const ws = mdzService.getWorkspaceInfo(sourceDocPath);
            if (ws) sourceBaseDir = getDirectoryPath(ws.entryMdPath);
        } else {
            sourceBaseDir = getDirectoryPath(sourceDocPath);
        }
    }

    try {
        await invoke("export_pdf", {
            htmlContent: rawHtml,
            outputPath: savedPath,
            baseDir: sourceBaseDir ?? "",
        });

        emitToast(resolvePdfText("export.exportPDFSuccess", "已导出 PDF"));
    } catch (error) {
        console.error("[pdf] ferri-pdf export failed:", error);
        emitToast(resolvePdfText("export.exportPDFError", "导出 PDF 失败"));
    }
}

// ============================================================
// 分区 5：Windows 备选方案（WebView2 PrintToPdf）
// 删除时整段删掉本分区即可
// ============================================================

// 准备临时目录：清理旧内容 + 写 HTML + 复制相对路径图片
async function prepareTempDirForPdf(
    html: string,
    sourceBaseDir: string | null,
): Promise<{ tempDir: string; htmlPath: string; failedCount: number }> {
    await invoke("cleanup_pdf_temp_dir").catch(() => { });
    const tempDir = await invoke<string>("get_pdf_temp_dir");

    const sep = tempDir.includes("\\") ? "\\" : "/";
    const htmlPath = `${tempDir}${sep}export.html`;
    await invoke("save_text_file", { path: htmlPath, content: html });

    let failedCount = 0;
    const relativeSrcs = collectRelativeImageSrcs(html);
    if (relativeSrcs.length > 0 && sourceBaseDir) {
        for (const src of relativeSrcs) {
            try {
                const sourceAbs = joinAndNormalize(sourceBaseDir, src);
                if (!sourceAbs) continue;
                const normalized = normalizeRelativeForTarget(src);
                const targetAbs = `${tempDir}${sep}${normalized.replace(/\//g, sep)}`;
                await invoke("copy_file_overwrite", {
                    sourcePath: sourceAbs,
                    targetPath: targetAbs,
                });
            } catch (error) {
                failedCount++;
                console.error(`[pdf] 复制图片失败: ${src}`, error);
            }
        }
    }

    return { tempDir, htmlPath, failedCount };
}

// 用 Rust WebView2 PrintToPdf 导出 PDF（Windows，备选方案）
async function exportPdfViaWindowsLegacy(): Promise<void> {
    const docStore = useDocumentStore();
    const settingsStore = useSettingsStore();
    const tab = docStore.activeTab;

    if (!tab) {
        emitToast(resolvePdfText("export.exportHtmlNoDoc", "当前没有打开的文档"));
        return;
    }

    // Windows legacy 走 WebView2 的 CDN 缓存，保留 CDN link
    const html = await buildPrintableHtml({ includeKatexCdn: true });
    if (!html) return;

    const fallbackTitle = resolvePdfText("export.exportHtmlDefaultTitle", "未命名文档");
    const title = (tab.fileName || fallbackTitle).replace(/\.(md|mdz)$/i, "");

    const savedPath = await fileService.savePdfFileAs({
        fallbackName: title,
        platform: settingsStore.isMac ? "macos" : "windows",
    });
    if (!savedPath) return;

    const sourceDocPath = tab.filePath;
    let sourceBaseDir: string | null = null;
    if (sourceDocPath) {
        const isMdz = sourceDocPath.toLowerCase().endsWith(".mdz");
        if (isMdz) {
            const ws = mdzService.getWorkspaceInfo(sourceDocPath);
            if (ws) sourceBaseDir = getDirectoryPath(ws.entryMdPath);
        } else {
            sourceBaseDir = getDirectoryPath(sourceDocPath);
        }
    }

    try {
        const { htmlPath, failedCount } = await prepareTempDirForPdf(html, sourceBaseDir);

        await invoke("export_pdf_windows", {
            htmlPath,
            outputPath: savedPath,
        });

        await invoke("cleanup_pdf_temp_dir").catch(() => { });

        if (failedCount > 0) {
            emitToast(
                resolvePdfText(
                    "export.exportHtmlPartialImageFailed",
                    `导出成功，但有 ${failedCount} 张图片复制失败`,
                ).replace("{count}", String(failedCount)),
            );
            return;
        }

        emitToast(resolvePdfText("export.exportPDFSuccess", "已导出 PDF"));
    } catch (error) {
        console.error("[pdf] legacy export failed:", error);
        await invoke("cleanup_pdf_temp_dir").catch(() => { });
        emitToast(resolvePdfText("export.exportPDFError", "导出 PDF 失败"));
    }
}

// ============================================================
// 分区 6：对外入口
// ============================================================

// 导出当前文档为 PDF（默认全平台 ferri-pdf；Windows 可切换到 WebView2 备选方案）
export async function exportCurrentDocToPdf(): Promise<void> {
    let plat: string | null = null;
    try {
        plat = platform();
    } catch {
        plat = null;
    }

    // Windows 且开关打开 → 走旧方案
    if (plat === "windows" && WINDOWS_USE_LEGACY_ENGINE) {
        return exportPdfViaWindowsLegacy();
    }

    // 其它情况 → ferri-pdf（跨平台默认）
    return exportPdfViaFerriPdf();
}
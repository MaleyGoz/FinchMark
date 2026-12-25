// src/services/clipboardService.ts — 剪贴板双向读写与格式转换服务

import { invoke } from "@tauri-apps/api/core";
import { readText, writeText } from "@tauri-apps/plugin-clipboard-manager";
import {
    extractFileStem,
    prepareImageInsertion,
    resolveImageFormatSpec,
    validateLocalImageFile,
} from "./imageService";

export interface ClipboardPayload {
    text: string;
    html: string;
    markdown: string;
}

const hasTauriInternals = (): boolean =>
    typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export function normalizeClipboardLineEndings(raw: string): string {
    return typeof raw === "string" ? raw.replace(/\r\n/g, "\n") : "";
}

export function splitPlainTextLines(raw: string): string[] {
    return normalizeClipboardLineEndings(raw).split("\n");
}

export async function readClipboardPayload(): Promise<ClipboardPayload> {
    if (hasTauriInternals()) {
        try {
            const payload = await invoke<ClipboardPayload>("read_clipboard_payload");
            return {
                text: normalizeClipboardLineEndings(payload?.text ?? ""),
                html: typeof payload?.html === "string" ? payload.html : "",
                markdown: typeof payload?.markdown === "string" ? payload.markdown : "",
            };
        } catch {
            // 异常时回退到插件与浏览器 API
        }
    }

    const text = await readPlainText();
    return { text, html: "", markdown: "" };
}

export async function readHtmlText(): Promise<string> {
    const payload = await readClipboardPayload();
    if (payload.html) return payload.html;

    if (typeof navigator !== "undefined" && navigator.clipboard?.read) {
        try {
            const items = await navigator.clipboard.read();
            for (const item of items) {
                if (item.types.includes("text/html")) {
                    const blob = await item.getType("text/html");
                    const html = await blob.text();
                    if (html) return html;
                }
            }
        } catch {
            // 非富文本或读取受限时回退为空，走纯文本逻辑
        }
    }
    return "";
}

export async function readPlainText(): Promise<string> {
    if (hasTauriInternals()) {
        try {
            const text = await invoke<string>("read_clipboard_plain_text");
            return normalizeClipboardLineEndings(text);
        } catch {
            try {
                const text = await readText();
                return normalizeClipboardLineEndings(text);
            } catch {
                // 异常时回退到浏览器剪贴板 API
            }
        }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        return normalizeClipboardLineEndings(text);
    }

    return "";
}

export async function writePlainText(text: string): Promise<boolean> {
    if (hasTauriInternals()) {
        try {
            await writeText(text);
            return true;
        } catch {
            // 异常时回退到浏览器剪贴板 API
        }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
    }

    return false;
}

export function htmlFragmentToMarkdown(html: string): string {
    if (!html || typeof document === "undefined") return "";

    const root = document.createElement("div");
    root.innerHTML = html;

    const convertInline = (node: Node): string => {
        if (node.nodeType === Node.TEXT_NODE) {
            return (node.textContent ?? "").replace(/\u00a0/g, " ");
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return "";
        const el = node as HTMLElement;
        const tag = el.tagName.toLowerCase();
        const inner = Array.from(el.childNodes).map(convertInline).join("");

        if (tag === "br") return "\n";
        if (tag === "code" && !el.closest("pre")) {
            const cleanCode = inner.replace(/`/g, "");
            return `\`${cleanCode}\``;
        }
        if (tag === "strong" || tag === "b") {
            const trimmed = inner.trim();
            return trimmed ? `**${trimmed}**` : "";
        }
        if (tag === "em" || tag === "i") {
            const trimmed = inner.trim();
            return trimmed ? `*${trimmed}*` : "";
        }
        if (tag === "del" || tag === "s" || tag === "strike") {
            const trimmed = inner.trim();
            return trimmed ? `~~${trimmed}~~` : "";
        }
        if (tag === "a") {
            const href = el.getAttribute("href")?.trim();
            return href ? `[${inner.trim() || href}](${href})` : inner;
        }
        return inner;
    };

    const convertBlock = (node: Node, listIndent = ""): string[] => {
        if (node.nodeType === Node.TEXT_NODE) {
            const t = (node.textContent ?? "").trim();
            return t ? [`${listIndent}${t}`] : [];
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return [];
        const el = node as HTMLElement;
        const tag = el.tagName.toLowerCase();

        if (/^h[1-6]$/.test(tag)) {
            const level = Number(tag[1]);
            const text = convertInline(el).trim();
            return text ? [`${"#".repeat(level)} ${text}`] : [];
        }
        if (tag === "p") {
            const text = convertInline(el).trim();
            return text ? [`${listIndent}${text}`] : [];
        }
        if (tag === "blockquote") {
            const innerLines = Array.from(el.childNodes).flatMap((child) =>
                convertBlock(child, ""),
            );
            return innerLines.length > 0
                ? innerLines.map((l) => `${listIndent}> ${l}`)
                : [];
        }
        if (tag === "pre") {
            const codeEl = el.querySelector("code");
            const langMatch = (codeEl?.className ?? "").match(/language-([\w-]+)/);
            const lang = langMatch ? langMatch[1] : "";
            const codeText = normalizeClipboardLineEndings(
                codeEl?.textContent ?? el.textContent ?? "",
            );
            return [`${listIndent}\`\`\`${lang}\n${codeText}\n${listIndent}\`\`\``];
        }
        if (tag === "ul" || tag === "ol") {
            const isOrdered = tag === "ol";
            const startAttr = Number(el.getAttribute("start") ?? "1");
            const startIndex =
                Number.isFinite(startAttr) && startAttr > 0 ? startAttr : 1;
            const items = Array.from(el.children).filter(
                (child) => child.tagName.toLowerCase() === "li",
            );
            const result: string[] = [];
            items.forEach((li, idx) => {
                const marker = isOrdered ? `${startIndex + idx}. ` : "- ";
                const prefix = `${listIndent}${marker}`;
                const childBlocks: string[] = [];
                const inlineParts: string[] = [];

                Array.from(li.childNodes).forEach((child) => {
                    const childTag =
                        child.nodeType === Node.ELEMENT_NODE
                            ? (child as HTMLElement).tagName.toLowerCase()
                            : "";
                    if (childTag === "ul" || childTag === "ol") {
                        childBlocks.push(...convertBlock(child, `${listIndent}  `));
                    } else if (childTag === "p") {
                        const pText = convertInline(child).trim();
                        if (pText) inlineParts.push(pText);
                    } else {
                        const part = convertInline(child);
                        if (part) inlineParts.push(part);
                    }
                });

                const headText = inlineParts.join("").replace(/\s+/g, " ").trim();
                if (headText) {
                    result.push(`${prefix}${headText}`);
                }
                result.push(...childBlocks);
            });
            return result;
        }

        const blocks: string[] = [];
        let inlineBuf = "";
        const flushInline = () => {
            const trimmed = inlineBuf.trim();
            if (trimmed) blocks.push(`${listIndent}${trimmed}`);
            inlineBuf = "";
        };

        for (const child of Array.from(el.childNodes)) {
            if (child.nodeType === Node.ELEMENT_NODE) {
                const cTag = (child as HTMLElement).tagName.toLowerCase();
                const isBlockTag = [
                    "div",
                    "p",
                    "h1",
                    "h2",
                    "h3",
                    "h4",
                    "h5",
                    "h6",
                    "ul",
                    "ol",
                    "blockquote",
                    "pre",
                    "hr",
                    "table",
                ].includes(cTag);
                if (isBlockTag) {
                    flushInline();
                    blocks.push(...convertBlock(child, listIndent));
                    continue;
                }
            }
            inlineBuf += convertInline(child);
        }
        flushInline();
        return blocks;
    };

    const allBlocks = Array.from(root.childNodes).flatMap((n) =>
        convertBlock(n, ""),
    );
    return allBlocks.join("\n\n");
}

export function prepareMarkdownForPaste(raw: string): string {
    const lf = normalizeClipboardLineEndings(raw);
    const lines = lf.split("\n");
    const out: string[] = [];
    let inFence = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        if (/^[ \t]*(`{3,}|~{3,})/.test(line)) {
            inFence = !inFence;
            out.push(line);
            continue;
        }

        if (inFence) {
            out.push(line);
            continue;
        }

        out.push(line);

        const nextLine = i + 1 < lines.length ? lines[i + 1] : null;
        const nextTrimmed = nextLine !== null ? nextLine.trim() : "";
        const isListOrQuoteOrHeading = (s: string) =>
            /^(#{1,6}\s|[-*+]\s|\d+[.)]\s|>\s)/.test(s);

        if (
            nextLine !== null &&
            trimmed.length > 0 &&
            nextTrimmed.length > 0 &&
            !isListOrQuoteOrHeading(trimmed) &&
            !isListOrQuoteOrHeading(nextTrimmed)
        ) {
            out.push("");
        }
    }

    return out.join("\n");
}

export async function resolvePasteContent(options?: {
    preferRichMarkdown?: boolean;
    imageContext?: ClipboardImageInsertContext;
}): Promise<{
    mode: "markdown" | "html" | "plainText" | "image" | "empty";
    markdown: string;
    html: string;
    plainText: string;
    imagePath?: string;
    skippedImages?: number;
}> {
    const preferRichMarkdown = options?.preferRichMarkdown ?? true;

    if (!preferRichMarkdown) {
        const plainText = await readPlainText();
        if (!plainText) {
            return { mode: "empty", markdown: "", html: "", plainText: "" };
        }
        return {
            mode: "plainText",
            markdown: "",
            html: "",
            plainText,
        };
    }

    const payload = await readClipboardPayload();
    const rawMarkdown = payload.markdown;
    const rawHtml = payload.html;
    const plainText = payload.text || (await readPlainText());

    // 优先级：text/markdown > text/html > text/plain
    // 来自 FinchMark 自己复制（Ctrl+C / 工具栏 / 右键）的剪贴板会带 text/markdown 自定义格式，
    // 直接走 markdown 源码路径 —— 完美还原 Stack、Alert、公式、Mermaid、图片相对路径、表格等全部结构，
    // 不需要走 HTML 反解析或 materializeHtmlImagesForPaste。
    if (rawMarkdown) {
        return {
            mode: "markdown",
            markdown: rawMarkdown,
            html: "",
            plainText,
        };
    }

    if (rawHtml) {
        // 来自 FinchMark 自己复制的 HTML（ProseMirror DOMSerializer 序列化 + data-finch-clipboard 标记）：
        // 直接走 HTML 解析路径（由 exposedActions.paste 里的 PmDOMParser 接手），
        // 不经过 materializeHtmlImagesForPaste（会误删相对路径的本地图片）
        // 也不经过 htmlFragmentToMarkdown（不处理 <img> 和 <table>）。
        if (rawHtml.includes("data-finch-clipboard")) {
            return {
                mode: "html",
                markdown: "",
                html: rawHtml,
                plainText,
                skippedImages: 0,
            };
        }

        const { html: processedHtml, skippedCount } =
            await materializeHtmlImagesForPaste(rawHtml, options?.imageContext);
        const mdFromHtml = htmlFragmentToMarkdown(processedHtml);
        if (mdFromHtml) {
            return {
                mode: "markdown",
                markdown: mdFromHtml,
                html: processedHtml,
                plainText,
                skippedImages: skippedCount,
            };
        }
        return {
            mode: "html",
            markdown: "",
            html: processedHtml,
            plainText,
            skippedImages: skippedCount,
        };
    }

    if (plainText) {
        const imagePath = await resolveClipboardLocalImagePath(plainText);
        if (imagePath) {
            return {
                mode: "image",
                markdown: "",
                html: "",
                plainText,
                imagePath,
            };
        }

        const networkUrl = resolveClipboardNetworkImageUrl(plainText);
        if (networkUrl) {
            const alt = buildNetworkImageAlt(networkUrl);
            const safeUrl = /\s/.test(networkUrl) ? `<${networkUrl}>` : networkUrl;
            return {
                mode: "markdown",
                markdown: `![${alt}](${safeUrl})`,
                html: "",
                plainText,
            };
        }

        return {
            mode: "markdown",
            markdown: prepareMarkdownForPaste(plainText),
            html: "",
            plainText,
        };
    }

    return { mode: "empty", markdown: "", html: "", plainText: "" };
}

export interface ClipboardImageInsertContext {
    filePath: string | null;
    fileName: string;
    markdownContent: string;
    draftCacheId?: string;
}

function isHttpOrHttpsUrl(raw: string): boolean {
    return /^https?:\/\//i.test(raw.trim());
}

function normalizeLocalCandidatePath(rawSrc: string): string | null {
    const trimmed = rawSrc.trim().replace(/^<|>$/g, "");
    if (!trimmed || isHttpOrHttpsUrl(trimmed) || /^data:|^blob:/i.test(trimmed)) {
        return null;
    }
    const withoutScheme = trimmed.replace(
        /^(file:\/\/|asset:\/\/localhost\/|tauri:\/\/localhost\/)/i,
        "",
    );
    try {
        return decodeURIComponent(withoutScheme);
    } catch {
        return withoutScheme;
    }
}

export async function resolveClipboardLocalImagePath(
    rawTextOrPath: string,
): Promise<string | null> {
    const lines = normalizeClipboardLineEndings(rawTextOrPath)
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    if (lines.length !== 1) return null;

    const candidate = normalizeLocalCandidatePath(lines[0]);
    if (!candidate || !resolveImageFormatSpec(candidate)) {
        return null;
    }

    const check = await validateLocalImageFile(candidate);
    return check.ok && check.meta ? check.meta.sourcePath : null;
}

const KNOWN_NETWORK_IMAGE_EXT_RE =
    /\.(jpe?g|png|webp|gif|bmp|svg|heic|heif|avif|jxl)(?:$|[?#])/i;

export function isSupportedNetworkImageUrl(rawTextOrUrl: string): boolean {
    const trimmed = rawTextOrUrl.trim().replace(/^<|>$/g, "");
    if (!trimmed || !isHttpOrHttpsUrl(trimmed)) return false;

    try {
        const parsed = new URL(trimmed);
        const targetForExt = `${parsed.pathname}${parsed.search}`;
        if (
            resolveImageFormatSpec(parsed.pathname) ||
            KNOWN_NETWORK_IMAGE_EXT_RE.test(targetForExt)
        ) {
            return true;
        }
        const formatParam = parsed.searchParams.get("format") || parsed.searchParams.get("fm");
        if (formatParam && resolveImageFormatSpec(`x.${formatParam}`)) {
            return true;
        }
        return false;
    } catch {
        return KNOWN_NETWORK_IMAGE_EXT_RE.test(trimmed);
    }
}

export function resolveClipboardNetworkImageUrl(rawTextOrUrl: string): string | null {
    const lines = normalizeClipboardLineEndings(rawTextOrUrl)
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    if (lines.length !== 1) return null;

    const cleaned = lines[0].replace(/^<|>$/g, "");
    if (!isSupportedNetworkImageUrl(cleaned)) return null;
    return cleaned;
}

export function buildNetworkImageAlt(url: string): string {
    try {
        const parsed = new URL(url);
        const lastSeg = parsed.pathname.split("/").filter(Boolean).pop() || "";
        const stem = extractFileStem(lastSeg);
        return stem && stem !== "image" ? stem : "图片";
    } catch {
        return "图片";
    }
}

export async function materializeHtmlImagesForPaste(
    html: string,
    ctx?: ClipboardImageInsertContext,
): Promise<{ html: string; skippedCount: number }> {
    if (!html || typeof document === "undefined" || !ctx) {
        return { html, skippedCount: 0 };
    }

    const container = document.createElement("div");
    container.innerHTML = html;
    const imgs = Array.from(container.querySelectorAll("img"));
    if (imgs.length === 0) {
        return { html, skippedCount: 0 };
    }

    let skippedCount = 0;

    for (const img of imgs) {
        const rawSrc = (img.getAttribute("src") || "").trim();
        const alt = (img.getAttribute("alt") || "").trim();

        if (!rawSrc) {
            img.remove();
            skippedCount++;
            continue;
        }

        // 网络图片链接保持原样，不强行下载
        if (isHttpOrHttpsUrl(rawSrc)) {
            continue;
        }

        // 显式拦截 Base64 内联图片，不走 Base64
        if (/^data:image\//i.test(rawSrc)) {
            img.remove();
            skippedCount++;
            continue;
        }

        const localPath = normalizeLocalCandidatePath(rawSrc);
        if (!localPath) {
            img.remove();
            skippedCount++;
            continue;
        }

        const validation = await validateLocalImageFile(localPath);
        if (!validation.ok || !validation.meta) {
            img.remove();
            skippedCount++;
            continue;
        }

        const prepared = await prepareImageInsertion({
            meta: validation.meta,
            filePath: ctx.filePath,
            fileName: ctx.fileName,
            markdownContent: ctx.markdownContent,
            draftCacheId: ctx.draftCacheId,
        });

        if (!prepared) {
            img.remove();
            skippedCount++;
            continue;
        }

        img.setAttribute("src", prepared.markdownPath);
        if (!alt) {
            img.setAttribute("alt", prepared.markdownAlt || extractFileStem(localPath));
        }
    }

    return {
        html: container.innerHTML,
        skippedCount,
    };
}
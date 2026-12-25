// src/export/exportHTML.ts
// FinchMark HTML 导出服务（DOM 克隆路线）
// 从编辑器 DOM 克隆并清理，不做二次渲染；仅对克隆拿不到的内容做特殊处理。

// ============================================================
// 分区 1：import
// ============================================================

import type { EditorView } from "@milkdown/kit/prose/view";
import { invoke } from "@tauri-apps/api/core";
import { LanguageDescription, type LanguageSupport } from "@codemirror/language";
import { languages } from "@codemirror/language-data";
import { highlightTree } from "@lezer/highlight";
import mermaid from "mermaid";

import {
    fileService,
    getDirectoryPath,
    normalizeDirectoryPath,
} from "../services/fileService";
import { mdzService } from "../services/mdzService";
import { useDocumentStore } from "../stores/document";
import { useSettingsStore } from "../stores/settings";
import { emitToast } from "../composables/toast";
import { lightCodeHighlightStyle } from "../markdown/extensions/codeBlock";
import exportCss from "./export.css?raw";
import copyIconSvg from "../assets/ui-icons/toolbar/copy.svg?raw";
import checkmarkIconSvg from "../assets/ui-icons/common/checkmark.svg?raw";

// ============================================================
// 分区 2：全局 view 注册器与 i18n 读取
// ============================================================

type ViewGetter = () => EditorView | null;
let activeViewGetter: ViewGetter | null = null;

// 注册/清空当前活动编辑器 view 的 getter
export function registerHtmlExportViewGetter(getter: ViewGetter | null): void {
    activeViewGetter = getter;
}

// 读取当前活动编辑器 view
function getActivePmView(): EditorView | null {
    return activeViewGetter?.() ?? null;
}

// 从 Vue 全局读取 i18n 文案，支持 {param} 插值，失败时回退到 fallback
function resolveExportText(
    key: string,
    params?: Record<string, string | number>,
    fallback = "",
): string {
    const appRoot = document.querySelector<HTMLElement & { __vue_app__?: any }>("#app");
    const appT = appRoot?.__vue_app__?.config?.globalProperties?.$t;

    let raw: string | null = null;

    if (typeof appT === "function") {
        const res = appT(key, params);
        if (typeof res === "string" && res && res !== key) {
            raw = res;
        }
    }

    if (raw === null) {
        const globalT = (
            globalThis as {
                __VUE_I18N__?: { global?: { t?: (k: string, p?: any) => string } };
            }
        ).__VUE_I18N__?.global?.t;
        if (typeof globalT === "function") {
            const res = globalT(key, params);
            if (typeof res === "string" && res && res !== key) {
                raw = res;
            }
        }
    }

    if (raw === null) {
        raw = fallback || key;
    }

    if (params) {
        raw = raw.replace(/\{(\w+)\}/g, (_, name) => {
            const val = params[name];
            return val === undefined ? `{${name}}` : String(val);
        });
    }

    return raw;
}

// ============================================================
// 分区 3：HTML 拼装
// ============================================================

// 对 HTML 特殊字符做转义
function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// 拼装完整 HTML 文档（可选注入 KaTeX CDN link、内联样式与复制脚本）
function buildFullHtml(
    bodyHtml: string,
    title: string,
    includeKatexCdn = true,
): string {
    const copyLabel = resolveExportText("editor.copy", undefined, "复制");
    const copiedLabel = resolveExportText("editor.copied", undefined, "已复制");
    const copyLabelJson = JSON.stringify(copyLabel);
    const copiedLabelJson = JSON.stringify(copiedLabel);

    const katexLinkTag = includeKatexCdn
        ? '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css">\n'
        : '';

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
${katexLinkTag}<style>${exportCss}${collectHighlightCss()}</style>
</head>
<body>
<article class="finch-export">${bodyHtml}</article>
<script>
(function () {
  var COPY_LABEL = ${copyLabelJson};
  var COPIED_LABEL = ${copiedLabelJson};

  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!(target instanceof Element)) return;
    var btn = target.closest('.finch-code-copy-btn');
    if (!btn) return;

    var block = btn.closest('.milkdown-code-block');
    if (!block) return;

    var lines = block.querySelectorAll('.cm-content .cm-line');
    var text;
    if (lines.length > 0) {
      text = Array.prototype.map.call(lines, function (l) {
        return l.textContent || '';
      }).join('\\n');
    } else {
      var codeEl = block.querySelector('.milkdown-code-block-placeholder code');
      text = codeEl ? (codeEl.textContent || '') : '';
    }

    var done = function () {
      btn.classList.add('is-copied');
      btn.setAttribute('aria-label', COPIED_LABEL);
      clearTimeout(btn.__finchCopyTimer);
      btn.__finchCopyTimer = setTimeout(function () {
        btn.classList.remove('is-copied');
        btn.setAttribute('aria-label', COPY_LABEL);
      }, 3000);
    };

    var fallback = function () {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (_) {}
      ta.remove();
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
  });
})();
</script>
</body>
</html>`;
}

// ============================================================
// 分区 4：图片路径处理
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

// 从 HTML 中收集所有 img 的 src（去重）
function collectImageSrcs(html: string): string[] {
    const container = document.createElement("div");
    container.innerHTML = html;
    const imgs = Array.from(container.querySelectorAll("img"));
    const result: string[] = [];
    for (const img of imgs) {
        const src = img.getAttribute("src");
        if (src) result.push(src);
    }
    return Array.from(new Set(result));
}

// 把相对路径归一化为目标文件夹下的相对路径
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

// 把 HTML 中所有相对路径 img 的 src 改写到 {filesDirName}/ 下
function rewriteImageSrcsForRelocated(
    html: string,
    filesDirName: string,
): string {
    const container = document.createElement("div");
    container.innerHTML = html;
    for (const img of container.querySelectorAll("img")) {
        const src = img.getAttribute("src");
        if (!src) continue;
        if (!isRelativeImageSrc(src)) continue;
        const normalized = normalizeRelativeForTarget(src);
        img.setAttribute("src", `${filesDirName}/${normalized}`);
    }
    return container.innerHTML;
}

// ============================================================
// 分区 5：克隆拿不到的特殊处理
// ============================================================

// 用 light theme 重新渲染 Mermaid SVG（深色模式下专用）
async function renderMermaidLightSvg(source: string): Promise<string | null> {
    const renderId = `finch-export-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    try {
        const result = await mermaid.render(renderId, source);
        const svg = result?.svg || "";
        if (!svg || svg.length < 100) return null;
        return svg;
    } catch {
        return null;
    } finally {
        document.getElementById(renderId)?.remove();
        document.getElementById(`d${renderId}`)?.remove();
    }
}

// 把 Mermaid 的 shadowRoot SVG 拷到克隆节点；深色模式改用 light theme 重新渲染
async function syncMermaidToLight(origin: HTMLElement, clone: HTMLElement): Promise<void> {
    const originPreviews = origin.querySelectorAll<HTMLElement>(".finch-mermaid-preview");
    const clonePreviews = clone.querySelectorAll<HTMLElement>(".finch-mermaid-preview");
    if (originPreviews.length !== clonePreviews.length) return;

    const isDark = document.documentElement.classList.contains("dark");

    if (isDark) {
        mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            theme: "default",
        });
    }

    try {
        for (let i = 0; i < originPreviews.length; i++) {
            const originEl = originPreviews[i];
            const cloneEl = clonePreviews[i];
            if (!cloneEl) continue;

            const source = originEl.getAttribute("data-finch-mermaid-source") || "";
            let svgString: string | null = null;

            if (!isDark) {
                const svgEl = originEl.shadowRoot?.querySelector("svg") ?? null;
                if (svgEl) svgString = svgEl.outerHTML;
            } else if (source) {
                svgString = await renderMermaidLightSvg(source);
            }

            cloneEl.innerHTML = "";
            if (svgString) {
                const temp = document.createElement("div");
                temp.innerHTML = svgString;
                const svg = temp.querySelector("svg");
                if (svg) {
                    cloneEl.appendChild(svg);
                    continue;
                }
            }

            const pre = document.createElement("pre");
            pre.className = "mermaid-fallback";
            pre.textContent = source;
            cloneEl.appendChild(pre);
        }
    } finally {
        if (isDark) {
            mermaid.initialize({
                startOnLoad: false,
                securityLevel: "strict",
                theme: "dark",
            });
        }
    }
}

// ============================================================
// 分区 5.5：PDF 专用 Mermaid 渲染（避开 foreignObject + 中文字体）
// ============================================================

// PDF 里 Mermaid 的 font-family：中文字体放最前
// 原因：ferri-pdf 的 SVG <text> 不做跨 family 字形 fallback，
//      列表第一个命中字体若无目标字符字形就输出 tofu

const PDF_MERMAID_FONT_FAMILY =
    '"Microsoft YaHei", "PingFang SC", "Hiragino Sans GB", "Source Han Sans SC", "Noto Sans SC", "Source Han Sans CN", sans-serif';

// PDF 专用 Mermaid 渲染缓存：source -> SVG
// 注意：改动下方 renderMermaidForPdf 里 mermaid.initialize 配置时，
//      必须同时清空此缓存（否则会用旧配置下的 SVG）
const pdfMermaidCache = new Map<string, string>();

// 用 PDF 专用配置渲染单个 Mermaid 图：
//   - 顶层 htmlLabels: false → 全局开关，所有图种（含 state/mindmap）都输出 <text>
//     而不是 <foreignObject>（ferri-pdf 的 SVG 渲染器跳过 foreignObject）
//   - themeVariables.fontFamily → 中文字体放最前（ferri-pdf 的 SVG <text> 不做
//     跨 family 字形 fallback，列表第一个命中字体若无目标字符字形就输出 tofu）
//   - theme: default → PDF 固定浅色（与 HTML 导出一致）
async function renderMermaidForPdf(source: string): Promise<string | null> {
    const cached = pdfMermaidCache.get(source);
    if (cached) return cached;

    const renderId = `finch-pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    try {
        mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            theme: "default",
            htmlLabels: false,
            fontFamily: PDF_MERMAID_FONT_FAMILY,
            themeVariables: { fontFamily: PDF_MERMAID_FONT_FAMILY },
        });
        const result = await mermaid.render(renderId, source);
        const svg = result?.svg || "";
        if (!svg || svg.length < 100) return null;

        // 保留实验 6 的 filter 剥离（性能关键）
        const cleanedSvg = svg
            .replace(/<filter\b[^>]*>[\s\S]*?<\/filter>/gi, "")
            .replace(/\sfilter="url\([^)]*\)"/gi, "")
            .replace(/filter:\s*drop-shadow\((?:[^()]|\([^()]*\))*\)\s*;?/gi, "")
            .replace(/filter:\s*url\([^)]*\)\s*;?/gi, "");
        const fixedSvg = fixMermaidTextAnchor(cleanedSvg);

        pdfMermaidCache.set(source, fixedSvg);
        return fixedSvg;
    } catch (e) {
        console.warn("[pdf-mermaid] render failed:", e);
        return null;
    } finally {
        document.getElementById(renderId)?.remove();
        document.getElementById(`d${renderId}`)?.remove();
    }
}

// 修复 htmlLabels:false 下文字水平偏移问题。
// 两类结构需要区分：
//   1. stateDiagram / flowchart / classDiagram：居中偏移在 g.label 及其祖先链的
//      transform（translate(-tx, ...)），但 <text> 忘了 text-anchor="middle"
//      → 需要把 text_x 设为 -accTx 并设 text-anchor=middle
//   2. gitGraph 的 branch-label（main / feat/login）：transform 的 tx 是「文字左起点
//      落点」，Mermaid 原样生成已经正确布局，text-anchor=start 就是预期状态
//      → 绝不能修，否则文字被搬到矩形外
// 已带 text-anchor=middle 的 text（如 edgeLabel）原样跳过，避免二次加工。
function fixMermaidTextAnchor(svgString: string): string {
    const container = document.createElement("div");
    container.innerHTML = svgString;
    const svg = container.querySelector("svg");
    if (!svg) return svgString;

    svg.querySelectorAll("g.label").forEach((g) => {
        const cls = g.getAttribute("class") || "";
        // gitGraph 的 branch-label 已经是正确布局，跳过
        if (cls.includes("branch-label")) return;

        const gEl = g as SVGGElement;
        const texts = Array.from(gEl.querySelectorAll("text"));
        if (texts.length === 0) return;

        // 累加 g.label → 祖先链 → node/edgeLabel 之间的 tx
        let accTx = 0;
        let cur: Element | null = gEl;
        while (cur && cur !== svg) {
            const c = cur.getAttribute("class") || "";
            if (c.includes("node") || c.includes("edgeLabel")) break;
            const tr = cur.getAttribute("transform") || "";
            const m = tr.match(/translate\(\s*(-?[\d.]+)(?:[,\s]+(-?[\d.]+))?\s*\)/);
            if (m) accTx += parseFloat(m[1]);
            cur = cur.parentElement;
        }
        const textX = -accTx;

        texts.forEach((t) => {
            const textEl = t as SVGTextElement;
            const anchor = textEl.getAttribute("text-anchor") || "";
            const cssAnchor = textEl.style.textAnchor;
            if (anchor === "middle" || cssAnchor === "middle") return;

            textEl.setAttribute("x", String(textX));
            textEl.setAttribute("text-anchor", "middle");

            textEl.querySelectorAll("tspan").forEach((ts) => {
                if (ts.hasAttribute("x")) ts.setAttribute("x", String(textX));
            });
        });
    });

    return new XMLSerializer().serializeToString(svg);
}

// PDF 专用：每个 Mermaid 图都用 PDF 配置强制重新渲染
async function syncMermaidForPdf(origin: HTMLElement, clone: HTMLElement): Promise<void> {
    const originPreviews = origin.querySelectorAll<HTMLElement>(".finch-mermaid-preview");
    const clonePreviews = clone.querySelectorAll<HTMLElement>(".finch-mermaid-preview");
    if (originPreviews.length !== clonePreviews.length) return;

    try {
        for (let i = 0; i < originPreviews.length; i++) {
            const originEl = originPreviews[i];
            const cloneEl = clonePreviews[i];
            if (!cloneEl) continue;

            const source = originEl.getAttribute("data-finch-mermaid-source") || "";
            const svgString = source ? await renderMermaidForPdf(source) : null;

            cloneEl.innerHTML = "";
            if (svgString) {
                const temp = document.createElement("div");
                temp.innerHTML = svgString;
                const svg = temp.querySelector("svg");
                if (svg) {
                    cloneEl.appendChild(svg);
                    continue;
                }
            }

            const pre = document.createElement("pre");
            pre.className = "mermaid-fallback";
            pre.textContent = source;
            cloneEl.appendChild(pre);
        }
    } finally {
        const isDark = document.documentElement.classList.contains("dark");
        mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            theme: isDark ? "dark" : "default",
        });
    }
}

// ============================================================
// 分区 5.6：PDF 专用 KaTeX → MathML 替换
// ============================================================
//
// KaTeX 的视觉输出（.katex-html）依赖 .vlist 表格 + relative top + overflow 溢出，
// ferri-pdf 对这套布局支持不完整（table-cell height 语义、overflow 处理有缺陷）。
//
// KaTeX 已经在 .katex-mathml 里提供了完整的 MathML 语义结构
// （mfrac/msup/msqrt/munderover 等），ferri-pdf 有原生 MathML 布局引擎
// （layout/mathml/），能正确渲染分式、上标、根号、上下限。
//
// 做法：PDF 导出时把 .katex 替换成内部的 <math>，显式设置 display: inline math /
// block math（ferri-pdf 的 UA 样式表里没有 <math> 默认 display，需要显式声明），
// 并删除 <annotation>（TeX 源码注解，不删会被 ferri-pdf 当文本叠加渲染）。
async function syncKatexMathmlForPdf(
    origin: HTMLElement,
    clone: HTMLElement,
): Promise<void> {
    const originKatex = origin.querySelectorAll<HTMLElement>(".katex");
    const cloneKatex = clone.querySelectorAll<HTMLElement>(".katex");
    if (originKatex.length !== cloneKatex.length) {
        console.warn(
            "[pdf-katex] katex count mismatch:",
            originKatex.length,
            cloneKatex.length,
        );
        return;
    }

    for (let i = 0; i < cloneKatex.length; i++) {
        const cloneEl = cloneKatex[i];
        if (!cloneEl) continue;

        const math = cloneEl.querySelector(
            ".katex-mathml > math",
        ) as HTMLElement | null;
        if (!math) {
            console.warn("[pdf-katex] no <math> in .katex-mathml");
            continue;
        }

        // 删除 <annotation>（TeX 源码注解），否则 ferri-pdf 会当作文本叠加上去
        math.querySelectorAll("annotation, annotation-xml").forEach((el) => el.remove());

        // 判断行内 vs 块级：看 .katex 是否在 .fm-math-block-node 里
        const isBlock = Boolean(cloneEl.closest(".fm-math-block-node"));

        // 给 <math> 显式设置 font-family：
        //   - Cambria Math（Windows 内置）：带 OpenType MATH 表 → 括号 stretch、∑ largeop、
        //     完整数学符号（π、∑、√、±、≤ 等）
        //   - STIX Two Math / Latin Modern Math：备选（用户可能装了，风格更接近 Computer Modern）
        //   - math / serif：最终兜底
        // 同时必须显式设置 display: inline math / block math（UA 样式表无 <math> 默认值）
        const mathFontFamily =
            '"Cambria Math", "STIX Two Math", "Latin Modern Math", math, serif';
        math.setAttribute(
            "style",
            isBlock
                ? `display: block math; font-family: ${mathFontFamily};`
                : `display: inline math; font-family: ${mathFontFamily};`,
        );
        math.removeAttribute("class");

        cloneEl.replaceWith(math);
    }
}

// 把 img 的 src 从 asset:// 恢复成 data-raw-src 中的原始相对路径
function restoreImageSrcs(clone: HTMLElement): void {
    clone.querySelectorAll<HTMLImageElement>("img").forEach(img => {
        const raw = img.getAttribute("data-raw-src");
        if (raw) {
            img.setAttribute("src", raw);
        }
    });
}

// ============================================================
// 分区 6：编辑器态清理
// ============================================================

// 清理克隆 DOM 中的编辑器态残留（隐藏源码、控件、状态类、无关属性）
function cleanupEditorArtifacts(root: HTMLElement): void {
    const hiddenSelectors = [
        ".fm-math-raw-hidden",
        ".fm-math-fence-hidden",
        ".finch-alert-marker-paragraph",
        ".finch-stack-marker-raw",
        ".finch-mermaid-source-hidden",
    ];
    for (const sel of hiddenSelectors) {
        root.querySelectorAll(sel).forEach(el => el.remove());
    }

    root.querySelectorAll("code").forEach(code => {
        if (
            code.children.length === 0 &&
            (code.textContent || "").trim() === "" &&
            !code.className
        ) {
            code.remove();
        }
    });

    const cursorHelpers = [
        ".fm-math-inline-tail-anchor",
        ".fm-math-inline-tail",
        ".finch-stack-caret-anchor",
    ];
    for (const sel of cursorHelpers) {
        root.querySelectorAll(sel).forEach(el => el.remove());
    }

    const uiControls = [
        ".milkdown-code-block .tools",
        ".milkdown-block-handle",
        ".image-wrapper .operation",
        ".finch-image-center-error",
        ".finch-image-center-loading",
        ".cm-layer",
        ".cm-announced",
        ".cm-foldGutter",
        ".prosemirror-virtual-cursor",
    ];
    for (const sel of uiControls) {
        root.querySelectorAll(sel).forEach(el => el.remove());
    }

    root.querySelectorAll(".cm-gutterElement").forEach(el => {
        const htmlEl = el as HTMLElement;
        if (
            htmlEl.style.visibility === "hidden" ||
            htmlEl.style.display === "none"
        ) {
            htmlEl.remove();
        }
    });

    root.querySelectorAll(".cm-gutters").forEach(el => {
        const htmlEl = el as HTMLElement;
        htmlEl.style.removeProperty("min-height");
        htmlEl.style.removeProperty("position");
    });

    root.classList.remove("ProseMirror-focused", "ProseMirror-hideselection");
    root.querySelectorAll("*").forEach(el => {
        el.classList.remove(
            "ProseMirror-selectednode",
            "ProseMirror-separator",
            "finch-focus-block",
            "finch-placeholder",
            "finch-placeholder-title",
            "finch-composing-h1",
            "finch-search-match-other",
            "finch-search-match-current",
            "finch-search-match-line",
            "fm-atomic-selected",
            "cm-activeLine",
            "cm-activeLineGutter",
            "cm-lineWrapping",
        );
    });

    root.querySelectorAll("*").forEach(el => {
        el.removeAttribute("contenteditable");
        el.removeAttribute("aria-hidden");
        el.removeAttribute("tabindex");

        const attrsToRemove: string[] = [];
        for (const attr of Array.from(el.attributes)) {
            const n = attr.name.toLowerCase();
            if (n.startsWith("data-finch-math")) attrsToRemove.push(attr.name);
            else if (n.startsWith("data-finch-mermaid")) attrsToRemove.push(attr.name);
            else if (n === "data-raw-src" || n === "data-disk-path" || n === "data-src") attrsToRemove.push(attr.name);
            else if (n === "data-finch-transcoded" || n === "data-finch-transcoding-pending" || n === "data-finch-render-failed") attrsToRemove.push(attr.name);
            else if (n === "data-render-failed") attrsToRemove.push(attr.name);
        }
        attrsToRemove.forEach(a => el.removeAttribute(a));
    });

    root.querySelectorAll(".image-wrapper").forEach(w => {
        const el = w as HTMLElement;
        el.classList.remove("finch-image-render-failed", "finch-image-transcoding");
        el.removeAttribute("data-render-failed");
        el.style.minHeight = "";
    });
    root.querySelectorAll<HTMLImageElement>("img").forEach(img => {
        img.classList.remove("ProseMirror-separator");
        img.style.minHeight = "";
    });

    root.querySelectorAll("input.caption-input").forEach(input => {
        const value = (input as HTMLInputElement).value?.trim() || "";
        if (value) {
            const captionDiv = document.createElement("div");
            captionDiv.className = "image-caption";
            captionDiv.textContent = value;
            input.replaceWith(captionDiv);
        } else {
            input.remove();
        }
    });

    root.querySelectorAll(".milkdown-list-item-block").forEach(block => {
        const li = block.querySelector(":scope > li.list-item");
        if (li && block.children.length === 1) {
            block.replaceWith(li);
        }
    });

    root.removeAttribute("contenteditable");
    root.removeAttribute("translate");
    root.removeAttribute("spellcheck");
}

// ============================================================
// 分区 7：代码块高亮（lezer）与工具区重建
// ============================================================

// 去掉 SVG 字符串里的 XML/DOCTYPE 声明
function sanitizeSvgString(raw: string): string {
    return raw
        .replace(/<\?xml[\s\S]*?\?>/gi, "")
        .replace(/<!DOCTYPE[^>]*>/gi, "")
        .trim();
}

// 把 highlightTree 产出的高亮区间按行切片为 HTML 字符串
function renderHighlightedLines(
    sourceText: string,
    ranges: Array<{ from: number; to: number; classes: string }>,
): string[] {
    const lines = sourceText.split("\n");
    const result: string[] = [];
    let lineStart = 0;

    for (let li = 0; li < lines.length; li++) {
        const lineText = lines[li];
        const lineEnd = lineStart + lineText.length;
        let lineHtml = "";
        let cursor = lineStart;

        for (const r of ranges) {
            if (r.to <= lineStart) continue;
            if (r.from >= lineEnd) break;
            const from = Math.max(r.from, lineStart);
            const to = Math.min(r.to, lineEnd);
            if (from > cursor) {
                lineHtml += escapeHtml(sourceText.slice(cursor, from));
            }
            if (to > from) {
                lineHtml += `<span class="${r.classes}">${escapeHtml(sourceText.slice(from, to))}</span>`;
            }
            cursor = Math.max(cursor, to);
        }
        if (cursor < lineEnd) {
            lineHtml += escapeHtml(sourceText.slice(cursor, lineEnd));
        }
        result.push(lineHtml);
        lineStart = lineEnd + 1;
    }
    return result;
}

// 从 HighlightStyle 的 StyleModule 抽取 CSS 规则（供导出 <style> 使用）
function collectHighlightCss(): string {
    const mod = (lightCodeHighlightStyle as any)?.module;
    if (mod && typeof mod.getRules === "function") {
        return mod.getRules();
    }
    return "";
}

// 语言包加载缓存：规范名 → Promise<LanguageSupport | null>
const langSupportCache = new Map<string, Promise<LanguageSupport | null>>();

// 按语言名动态加载 LanguageSupport（大小写不敏感，命中别名表）
async function getLanguageSupport(langName: string): Promise<LanguageSupport | null> {
    if (!langName) return null;

    const desc = LanguageDescription.matchLanguageName(languages, langName, true);
    if (!desc) return null;

    const cached = langSupportCache.get(desc.name);
    if (cached) return cached;

    const promise = desc.load().catch(() => null);
    langSupportCache.set(desc.name, promise);
    return promise;
}

// 用 lezer + HighlightStyle 高亮一段代码，返回按行的 HTML 数组
async function highlightCodeBlockLines(
    langName: string,
    sourceText: string,
): Promise<string[]> {
    const lines = sourceText.split("\n");
    const fallbackLines = lines.map((l) => escapeHtml(l));
    if (!langName) return fallbackLines;

    try {
        const support = await getLanguageSupport(langName);
        if (!support) return fallbackLines;

        const tree = support.language.parser.parse(sourceText);
        const ranges: Array<{ from: number; to: number; classes: string }> = [];
        highlightTree(tree, lightCodeHighlightStyle, (from, to, classes) => {
            if (from < to && classes) {
                ranges.push({ from, to, classes });
            }
        });
        if (ranges.length === 0) return fallbackLines;
        return renderHighlightedLines(sourceText, ranges);
    } catch {
        return fallbackLines;
    }
}

// 所有代码块统一从 doc 拿全文 + lezer 高亮，生成 CM 同款 DOM 结构
async function syncCodeBlocksFromDoc(cloneRoot: HTMLElement, doc: any): Promise<void> {
    const docBlocks: Array<{ language: string; text: string }> = [];
    doc.descendants((node: any) => {
        if (node.type.name !== "code_block") return;
        const lang = String(node.attrs.language ?? "").toLowerCase();
        if (lang === "mermaid" || lang === "math" || lang === "latex") return;
        docBlocks.push({
            language: String(node.attrs.language ?? "").trim(),
            text: node.textContent,
        });
    });

    const domBlocks = cloneRoot.querySelectorAll<HTMLElement>(".milkdown-code-block");
    const count = Math.min(domBlocks.length, docBlocks.length);

    const tasks: Array<Promise<void>> = [];

    for (let i = 0; i < count; i++) {
        const el = domBlocks[i];
        const info = docBlocks[i];

        if (info.language) {
            el.setAttribute("data-language", info.language);
        }

        tasks.push((async () => {
            const lineHtmls = await highlightCodeBlockLines(info.language, info.text);

            const host = document.createElement("div");
            host.className = "codemirror-host";

            const cmEditor = document.createElement("div");
            cmEditor.className = "cm-editor";

            const scroller = document.createElement("div");
            scroller.className = "cm-scroller";

            const content = document.createElement("div");
            content.className = "cm-content finch-placeholder-lines";
            content.setAttribute("role", "textbox");
            content.setAttribute("aria-multiline", "true");
            if (info.language) {
                content.setAttribute("data-language", info.language);
            }

            const totalLines = lineHtmls.length;
            const digits = Math.max(2, String(totalLines).length);
            content.style.setProperty("--finch-ln-digits", String(digits));

            lineHtmls.forEach((lineHtml, lineIdx) => {
                const lineEl = document.createElement("div");
                lineEl.className = "cm-line";

                const numEl = document.createElement("span");
                numEl.className = "finch-line-num";
                numEl.textContent = String(lineIdx + 1);

                const textEl = document.createElement("span");
                textEl.className = "finch-line-text";
                textEl.innerHTML = lineHtml || "<br>";

                lineEl.appendChild(numEl);
                lineEl.appendChild(textEl);
                content.appendChild(lineEl);
            });

            scroller.appendChild(content);
            cmEditor.appendChild(scroller);
            host.appendChild(cmEditor);

            el.innerHTML = "";
            el.appendChild(host);
        })());
    }

    await Promise.all(tasks);
}

// 给每个代码块重建右上角常驻工具区（语言标签 + 可选复制按钮）
// PDF 导出传 includeCopyButton=false：ferri-pdf 对 @media print 的 display:none 处理不可靠，
// 直接不生成复制按钮最确定；HTML 导出保持默认 true（浏览器里复制按钮可用）。
function rebuildCodeBlockTools(
    root: HTMLElement,
    includeCopyButton = true,
): void {
    const copyLabel = includeCopyButton
        ? resolveExportText("editor.copy", undefined, "复制")
        : "";

    root.querySelectorAll<HTMLElement>(".milkdown-code-block").forEach(block => {
        const cmContent = block.querySelector<HTMLElement>(".cm-content");
        const lang = (
            block.getAttribute("data-language") ||
            cmContent?.getAttribute("data-language") ||
            ""
        ).trim();

        const tools = document.createElement("div");
        tools.className = "tools finch-code-tools";

        if (lang) {
            const langSpan = document.createElement("span");
            langSpan.className = "finch-code-lang";
            langSpan.textContent = lang;
            tools.appendChild(langSpan);
        }

        if (includeCopyButton) {
            const copyBtn = document.createElement("button");
            copyBtn.type = "button";
            copyBtn.className = "finch-code-copy-btn";
            copyBtn.setAttribute("aria-label", copyLabel);
            copyBtn.innerHTML =
                `<span class="finch-copy-icon">${sanitizeSvgString(copyIconSvg)}</span>` +
                `<span class="finch-check-icon">${sanitizeSvgString(checkmarkIconSvg)}</span>`;

            tools.appendChild(copyBtn);
        }

        if (tools.childNodes.length > 0) {
            block.insertBefore(tools, block.firstChild);
        }
    });
}

// ============================================================
// 分区 8：脚注语义转换
// ============================================================

// 把脚注的 sup/dl 转成与编辑器一致的结构：原标签保留，文末 <section class="footnotes">
function transformFootnotes(html: string): string {
    const container = document.createElement("div");
    container.innerHTML = html;

    const dls = Array.from(
        container.querySelectorAll('dl[data-type="footnote_definition"]'),
    ) as HTMLElement[];

    const labelInfo = new Map<string, { index: number; ddEl: HTMLElement }>();
    let nextIndex = 1;

    for (const dl of dls) {
        let label = (dl.getAttribute("data-label") ?? "").trim();
        if (!label) {
            const dt = dl.querySelector("dt");
            label = (dt?.textContent ?? "").trim();
        }
        if (!label) continue;
        if (labelInfo.has(label)) continue;

        const dd = dl.querySelector("dd") as HTMLElement | null;
        if (!dd) continue;

        labelInfo.set(label, { index: nextIndex++, ddEl: dd });
    }

    const refsByLabel = new Map<string, HTMLElement[]>();
    container
        .querySelectorAll('sup[data-type="footnote_reference"]')
        .forEach(sup => {
            const label = (
                sup.getAttribute("data-label") ?? sup.textContent ?? ""
            ).trim();
            if (!label) return;
            if (!labelInfo.has(label)) return;
            const list = refsByLabel.get(label) ?? [];
            list.push(sup as HTMLElement);
            refsByLabel.set(label, list);
        });

    for (const [label, refs] of refsByLabel) {
        const info = labelInfo.get(label)!;
        const isMulti = refs.length > 1;

        refs.forEach((refEl, refIdx) => {
            const refId = isMulti
                ? `fnref-${info.index}-${refIdx + 1}`
                : `fnref-${info.index}`;

            const newSup = document.createElement("sup");
            newSup.className = "footnote-ref";
            newSup.id = refId;

            const a = document.createElement("a");
            a.href = `#fn-${info.index}`;
            a.textContent = `[${label}]`;
            newSup.appendChild(a);

            refEl.replaceWith(newSup);
        });
    }

    if (labelInfo.size === 0) return container.innerHTML;

    const processed = new Set<string>();

    for (const dl of dls) {
        let label = (dl.getAttribute("data-label") ?? "").trim();
        if (!label) {
            const dt = dl.querySelector("dt");
            label = (dt?.textContent ?? "").trim();
        }
        const info = label ? labelInfo.get(label) : undefined;
        if (!label || !info || processed.has(label)) {
            dl.remove();
            continue;
        }
        processed.add(label);

        const dir = dl.getAttribute("dir");

        const item = document.createElement("div");
        item.className = "footnote-item";
        item.id = `fn-${info.index}`;
        if (dir) item.setAttribute("dir", dir);

        const labelSpan = document.createElement("span");
        labelSpan.className = "footnote-label";
        labelSpan.textContent = `[${label}]: `;
        item.appendChild(labelSpan);

        const contentSpan = document.createElement("span");
        contentSpan.className = "footnote-content";

        const ddClone = info.ddEl.cloneNode(true) as HTMLElement;
        ddClone.querySelectorAll("p").forEach(p => {
            const frag = document.createDocumentFragment();
            while (p.firstChild) frag.appendChild(p.firstChild);
            p.replaceWith(frag);
        });
        while (ddClone.firstChild) {
            contentSpan.appendChild(ddClone.firstChild);
        }
        item.appendChild(contentSpan);

        const refs = refsByLabel.get(label) ?? [];
        if (refs.length > 0) {
            const isMulti = refs.length > 1;
            refs.forEach((_, refIdx) => {
                const backLink = document.createElement("a");
                backLink.className = "footnote-backref";
                backLink.href = isMulti
                    ? `#fnref-${info.index}-${refIdx + 1}`
                    : `#fnref-${info.index}`;
                backLink.textContent = isMulti ? `↩${refIdx + 1}` : "↩";
                item.appendChild(document.createTextNode(" "));
                item.appendChild(backLink);
            });
        }

        dl.replaceWith(item);
    }

    return container.innerHTML;
}

// ============================================================
// 分区 9：安全过滤
// ============================================================

const DENIED_TAGS_TO_CLEAR = new Set([
    "script", "iframe", "object", "embed", "noscript",
]);

// 判断 URL 是否为危险协议
function isDangerousUrl(value: string): boolean {
    const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, "").trim().toLowerCase();
    if (cleaned.startsWith("data:")) {
        return !cleaned.startsWith("data:image/");
    }
    return /^(?:javascript|vbscript|file|blob):/i.test(cleaned);
}

// 安全过滤：清掉危险标签、on* 事件属性、危险协议链接
function filterHtml(html: string): string {
    const container = document.createElement("div");
    container.innerHTML = html;

    container.querySelectorAll("*").forEach(el => {
        if (el.closest("svg")) return;

        const tag = el.tagName.toLowerCase();
        if (DENIED_TAGS_TO_CLEAR.has(tag)) {
            el.textContent = "";
            return;
        }

        for (const attr of Array.from(el.attributes)) {
            const name = attr.name.toLowerCase();
            if (name.startsWith("on")) {
                el.removeAttribute(attr.name);
                continue;
            }
            if (name === "href" || name === "src") {
                if (attr.value && isDangerousUrl(attr.value)) {
                    el.removeAttribute(attr.name);
                }
            }
        }
    });

    return container.innerHTML;
}

// ============================================================
// 分区 10：主入口
// ============================================================

// 构建可打印的完整 HTML（供 PDF 导出使用；保留 asset:// 图片路径，不写文件）
// options.includeKatexCdn：
//   默认 false —— 公式已由 syncKatexMathmlForPdf 替换为 MathML，不需要 CDN
//   true —— Windows legacy（WebView2）备选方案保留 CDN link 走系统缓存
export async function buildPrintableHtml(
    options: { includeKatexCdn?: boolean } = {},
): Promise<string | null> {
    const docStore = useDocumentStore();
    const tab = docStore.activeTab;

    if (!tab) {
        emitToast(
            resolveExportText(
                "export.exportHtmlNoDoc",
                undefined,
                "当前没有打开的文档",
            ),
        );
        return null;
    }

    const view = getActivePmView();
    if (!view || view.isDestroyed) {
        emitToast(
            resolveExportText(
                "export.exportHtmlEditorNotReady",
                undefined,
                "编辑器未就绪，无法导出",
            ),
        );
        return null;
    }

    const originDom = view.dom as HTMLElement;
    const cloneRoot = originDom.cloneNode(true) as HTMLElement;

    // PDF 导出走专用 Mermaid 渲染（避开 foreignObject + 中文字体）
    await syncMermaidForPdf(originDom, cloneRoot);
    await syncKatexMathmlForPdf(originDom, cloneRoot);
    restoreImageSrcs(cloneRoot);

    cleanupEditorArtifacts(cloneRoot);

    await syncCodeBlocksFromDoc(cloneRoot, view.state.doc);

    rebuildCodeBlockTools(cloneRoot, false);

    let bodyHtml = cloneRoot.outerHTML;
    bodyHtml = transformFootnotes(bodyHtml);
    bodyHtml = filterHtml(bodyHtml);

    const fallbackTitle = resolveExportText(
        "export.exportHtmlDefaultTitle",
        undefined,
        "未命名文档",
    );
    const title = (tab.fileName || fallbackTitle).replace(/\.(md|mdz)$/i, "");

    return buildFullHtml(bodyHtml, title, options.includeKatexCdn ?? false);
}

// 导出当前文档为 HTML（弹出保存对话框 + 复制图片资源）
export async function exportCurrentDocToHtml(): Promise<void> {
    try {
        const docStore = useDocumentStore();
        const settingsStore = useSettingsStore();
        const tab = docStore.activeTab;

        if (!tab) {
            emitToast(
                resolveExportText(
                    "export.exportHtmlNoDoc",
                    undefined,
                    "当前没有打开的文档",
                ),
            );
            return;
        }

        const view = getActivePmView();
        if (!view || view.isDestroyed) {
            emitToast(
                resolveExportText(
                    "export.exportHtmlEditorNotReady",
                    undefined,
                    "编辑器未就绪，无法导出",
                ),
            );
            return;
        }

        const originDom = view.dom as HTMLElement;
        const cloneRoot = originDom.cloneNode(true) as HTMLElement;

        await syncMermaidToLight(originDom, cloneRoot);
        restoreImageSrcs(cloneRoot);

        cleanupEditorArtifacts(cloneRoot);

        await syncCodeBlocksFromDoc(cloneRoot, view.state.doc);

        rebuildCodeBlockTools(cloneRoot);

        let bodyHtml = cloneRoot.outerHTML;
        bodyHtml = transformFootnotes(bodyHtml);

        bodyHtml = filterHtml(bodyHtml);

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

        const relativeSrcs = collectImageSrcs(bodyHtml).filter(isRelativeImageSrc);

        const fallbackTitle = resolveExportText(
            "export.exportHtmlDefaultTitle",
            undefined,
            "未命名文档",
        );
        const title = (tab.fileName || fallbackTitle).replace(/\.(md|mdz)$/i, "");

        const savedPath = await fileService.saveHtmlFileAs(
            (targetPath) => {
                const htmlDir = getDirectoryPath(targetPath);
                const htmlFileName = targetPath.split(/[\\/]/).pop() || "export.html";
                const filesDirName = htmlFileName.replace(/\.html?$/i, "") + "_files";

                const isSameDir =
                    Boolean(htmlDir) &&
                    Boolean(sourceBaseDir) &&
                    normalizeDirectoryPath(htmlDir) === normalizeDirectoryPath(sourceBaseDir);

                let finalBodyHtml = bodyHtml;
                if (!isSameDir && relativeSrcs.length > 0) {
                    finalBodyHtml = rewriteImageSrcsForRelocated(bodyHtml, filesDirName);
                }

                return buildFullHtml(finalBodyHtml, title);
            },
            {
                fallbackName: title,
                platform: settingsStore.isMac ? "macos" : "windows",
            },
        );

        if (!savedPath) return;

        if (sourceBaseDir && relativeSrcs.length > 0) {
            const htmlDir = getDirectoryPath(savedPath);
            const htmlFileName = savedPath.split(/[\\/]/).pop() || "export.html";
            const filesDirName = htmlFileName.replace(/\.html?$/i, "") + "_files";
            const isSameDir =
                Boolean(htmlDir) &&
                normalizeDirectoryPath(htmlDir) === normalizeDirectoryPath(sourceBaseDir);

            if (!isSameDir && htmlDir) {
                const sep = savedPath.includes("\\") ? "\\" : "/";
                const filesDirAbs = htmlDir + sep + filesDirName;

                let failedCount = 0;
                for (const src of relativeSrcs) {
                    try {
                        const sourceAbs = joinAndNormalize(sourceBaseDir, src);
                        if (!sourceAbs) continue;
                        const normalized = normalizeRelativeForTarget(src);
                        const targetAbs = filesDirAbs + sep + normalized.replace(/\//g, sep);
                        await invoke("copy_file_overwrite", {
                            sourcePath: sourceAbs,
                            targetPath: targetAbs,
                        });
                    } catch (error) {
                        failedCount++;
                        console.error(`[html-export] 复制图片失败: ${src}`, error);
                    }
                }

                if (failedCount > 0) {
                    emitToast(
                        resolveExportText(
                            "export.exportHtmlPartialImageFailed",
                            { count: failedCount },
                            `导出成功，但有 ${failedCount} 张图片复制失败`,
                        ),
                    );
                    return;
                }
            }
        }

        emitToast(
            resolveExportText(
                "export.exportHtmlSuccess",
                undefined,
                "已导出 HTML",
            ),
        );
    } catch (error) {
        console.error("[html-export] failed:", error);
        emitToast(
            resolveExportText(
                "export.exportHtmlError",
                undefined,
                "导出 HTML 失败",
            ),
        );
    }
}
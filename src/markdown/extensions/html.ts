// src/markdown/extensions/html.ts
// FinchMark HTML 扩展（v2.0 · 甜点基线）：
// 聚焦 GitHub 高频轻量标记（kbd / br / sub / sup / ins / del / s / u / mark / details+summary / 受控 img / 简单 div / 轻量 span）
// 非法或危险标记直接保留原样纯文本展示，不吞噬、不崩溃，且不干扰 math 扩展与文档原有排版

import { $prose } from "@milkdown/kit/utils";
import { Plugin, PluginKey } from "@milkdown/kit/prose/state";
import { Decoration, DecorationSet } from "@milkdown/kit/prose/view";

export type HtmlTagPolicy = "allow" | "delegate" | "deny";

export interface HtmlSanitizeConfig {
    allowedTags: readonly string[];
    delegatedTags?: readonly string[];
    deniedTags: readonly string[];
    allowedAttributesByTag: Record<string, readonly string[]>;
    allowedUrlProtocols: readonly string[];
}

export interface HtmlPluginOptions {
    /** 是否在可视化视图中清理危险标签/事件属性/危险协议 */
    sanitizeDom?: boolean;
    /** 是否增强白名单 HTML 节点（隐藏合法标签字面量、渲染中间文本样式、渲染 <br> 与 <details>/<summary> 静态展开标题） */
    enhanceWhitelist?: boolean;
}

const STYLE_ID = "finch-html-extension-style-v2";
const htmlExtensionPluginKey = new PluginKey("finch-html-extension-plugin");

/**
 * v2.0 允许标签（白名单）
 */
export const ALLOWED_HTML_TAGS = [
    "kbd",
    "u",
    "sub",
    "sup",
    "del",
    "s",
    "ins",
    "mark",
    "br",
    "details",
    "summary",
    "div",
    "span",
    "img",
] as const;

/**
 * 交由标准 Markdown 或既有扩展处理的标签
 */
export const DELEGATED_HTML_TAGS = [
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "p",
    "blockquote",
    "pre",
    "code",
    "ul",
    "ol",
    "li",
    "a",
    "hr",
    "table",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "th",
    "td",
    "math",
    "svg",
] as const;

/**
 * v2.0 明确禁止或过滤的标签（遇到时直接按纯文本/原样保留，不渲染增强）
 */
export const DENIED_HTML_TAGS = [
    "script",
    "noscript",
    "iframe",
    "object",
    "embed",
    "applet",
    "portal",
    "form",
    "input",
    "button",
    "textarea",
    "select",
    "option",
    "optgroup",
    "label",
    "fieldset",
    "legend",
    "output",
    "style",
    "link",
    "meta",
    "base",
    "audio",
    "video",
    "source",
    "track",
    "canvas",
] as const;

export const ALLOWED_ATTRIBUTES_BY_TAG: Record<string, readonly string[]> = {
    img: ["src", "alt", "title", "width", "height"],
    div: ["align"],
    details: ["open"],
    summary: [],
    kbd: [],
    u: [],
    sub: [],
    sup: [],
    del: [],
    s: [],
    ins: [],
    mark: [],
    br: [],
    span: [],
};

export const ALLOWED_URL_PROTOCOLS = ["https:", "http:", "mailto:"] as const;

export const DEFAULT_HTML_SANITIZE_CONFIG: HtmlSanitizeConfig = {
    allowedTags: ALLOWED_HTML_TAGS,
    delegatedTags: DELEGATED_HTML_TAGS,
    deniedTags: DENIED_HTML_TAGS,
    allowedAttributesByTag: ALLOWED_ATTRIBUTES_BY_TAG,
    allowedUrlProtocols: ALLOWED_URL_PROTOCOLS,
};

const ALLOWED_TAG_SET = new Set<string>(ALLOWED_HTML_TAGS);
const DELEGATED_TAG_SET = new Set<string>(DELEGATED_HTML_TAGS);
const DENIED_TAG_SET = new Set<string>(DENIED_HTML_TAGS);

const EVENT_HANDLER_ATTR_RE = /^on[a-z0-9_-]*$/i;
const DANGEROUS_PROTOCOL_RE = /^(?:javascript|vbscript|data|file|blob):/i;
const SAFE_RELATIVE_URL_RE = /^(?:\.\/|\.\.\/|\/|#)[^\s]*$/;
const SAFE_DIMENSION_RE = /^(?:[1-9]\d{0,3}(?:px|%)?|100%)$/i;
const HTML_COMMENT_RE = /<!--[\s\S]*?-->/g;
const RAW_TAG_RE = /^<(\/?)\s*([a-z0-9-]+)([^>]*)>$/i;
const ATTR_PAIR_RE = /([a-z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/gi;
const BR_TAG_RE = /^<br\s*\/?>$/i;
const SUMMARY_INNER_RE = /<summary\b[^>]*>([\s\S]*?)<\/summary>/i;

const INLINE_STYLED_TAGS = new Set(["kbd", "u", "sub", "sup", "del", "s", "ins", "mark", "span"]);

export function normalizeHtmlTagName(tagName: string): string {
    return String(tagName ?? "").trim().toLowerCase();
}

export function getHtmlTagPolicy(tagName: string): HtmlTagPolicy {
    const normalized = normalizeHtmlTagName(tagName);
    if (!normalized) return "deny";
    if (DENIED_TAG_SET.has(normalized)) return "deny";
    if (ALLOWED_TAG_SET.has(normalized)) return "allow";
    if (DELEGATED_TAG_SET.has(normalized)) return "delegate";
    return "deny";
}

export function isAllowedHtmlTag(tagName: string): boolean {
    return ALLOWED_TAG_SET.has(normalizeHtmlTagName(tagName));
}

export function isDeniedHtmlTag(tagName: string): boolean {
    return DENIED_TAG_SET.has(normalizeHtmlTagName(tagName));
}

export function isSafeHtmlUrl(url: string): boolean {
    if (typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed) return false;

    const stripped = trimmed.replace(/[\u0000-\u001F\u007F]+/g, "");
    if (DANGEROUS_PROTOCOL_RE.test(stripped)) {
        return false;
    }

    if (SAFE_RELATIVE_URL_RE.test(stripped)) {
        return true;
    }

    try {
        const parsed = new URL(stripped);
        return (ALLOWED_URL_PROTOCOLS as readonly string[]).includes(
            parsed.protocol.toLowerCase(),
        );
    } catch {
        return false;
    }
}

function sanitizeHtmlDimension(rawValue: string): string | null {
    const trimmed = rawValue.trim();
    if (!SAFE_DIMENSION_RE.test(trimmed)) {
        return null;
    }
    if (trimmed.endsWith("%")) {
        const pct = Number.parseInt(trimmed.slice(0, -1), 10);
        return pct >= 1 && pct <= 100 ? `${pct}%` : null;
    }
    const numeric = Number.parseInt(trimmed.replace(/px$/i, ""), 10);
    return numeric >= 1 && numeric <= 4096 ? String(numeric) : null;
}

export function sanitizeHtmlAttributes(
    tagName: string,
    attrs: Record<string, string>,
): Record<string, string> {
    const normalizedTag = normalizeHtmlTagName(tagName);
    if (!isAllowedHtmlTag(normalizedTag) || !attrs || typeof attrs !== "object") {
        return {};
    }

    const allowedForTag = new Set<string>(
        ALLOWED_ATTRIBUTES_BY_TAG[normalizedTag] ?? [],
    );
    const sanitized: Record<string, string> = {};

    for (const [rawKey, rawValue] of Object.entries(attrs)) {
        const key = String(rawKey ?? "").trim().toLowerCase();
        if (!key || EVENT_HANDLER_ATTR_RE.test(key) || key === "style") {
            continue;
        }
        if (!allowedForTag.has(key)) {
            continue;
        }

        const valueStr = String(rawValue ?? "");

        if (key === "src") {
            if (isSafeHtmlUrl(valueStr)) {
                sanitized.src = valueStr.trim();
            }
            continue;
        }

        if (key === "width" || key === "height") {
            const safeDim = sanitizeHtmlDimension(valueStr);
            if (safeDim !== null) {
                sanitized[key] = safeDim;
            }
            continue;
        }

        if (key === "align") {
            const alignVal = valueStr.trim().toLowerCase();
            if (["left", "center", "right", "justify"].includes(alignVal)) {
                sanitized.align = alignVal;
            }
            continue;
        }

        if (key === "open") {
            sanitized.open = "";
            continue;
        }

        sanitized[key] = valueStr;
    }

    return sanitized;
}

export function stripHtmlComments(htmlOrMarkdown: string): string {
    if (typeof htmlOrMarkdown !== "string") return "";
    return htmlOrMarkdown.replace(HTML_COMMENT_RE, "");
}

function ensureHtmlExtensionStyles(): void {
    if (typeof document === "undefined") return;
    try {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement("style");
        style.id = STYLE_ID;
        style.textContent = `
            .ProseMirror .finch-html-tag-hidden {
                display: none !important;
            }

            /* 仅在同行内无 hardbreak 时触发纯行内换行，不产生额外缩进与块级空隙 */
            .ProseMirror .finch-html-inline-break::after {
                content: "\\A";
                white-space: pre;
            }

            /* kbd 快捷键：与正文水平基线对齐 */
            .ProseMirror .finch-html-inner-kbd {
                display: inline-block;
                vertical-align: -0.06em;
                line-height: 1.2;
                font-family: var(--finch-font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace);
                font-size: 0.84em;
                padding: 1px 6px;
                margin: 0 1px;
                border: 1px solid rgba(128, 128, 128, 0.28);
                border-bottom-width: 2px;
                border-radius: 4px;
                background: rgba(128, 128, 128, 0.08);
            }

            .ProseMirror .finch-html-inner-u {
                text-decoration: underline;
                text-underline-offset: 2px;
            }

            .ProseMirror .finch-html-inner-ins {
                text-decoration: underline;
                text-underline-offset: 2px;
                background: rgba(34, 197, 94, 0.14);
                border-radius: 2px;
            }

            .ProseMirror .finch-html-inner-del,
            .ProseMirror .finch-html-inner-s {
                text-decoration: line-through;
                opacity: 0.78;
            }

            .ProseMirror .finch-html-inner-mark {
                background: rgba(250, 204, 21, 0.36);
                border-radius: 2px;
                padding: 0 2px;
            }

            .ProseMirror .finch-html-inner-sub {
                font-size: 0.75em;
                vertical-align: sub;
            }

            .ProseMirror .finch-html-inner-sup {
                font-size: 0.75em;
                vertical-align: super;
            }

            .ProseMirror .finch-html-inner-span {
                border-radius: 2px;
            }

            /* details / summary：默认展开、纯静态不可点击，不改动下方内容流排版 */
            .ProseMirror .finch-html-summary-bar {
                display: flex;
                align-items: center;
                gap: 6px;
                margin: 4px 0;
                padding: 4px 10px;
                border-radius: 5px;
                border-left: 2px solid rgba(128, 128, 128, 0.35);
                font-weight: 600;
                font-size: 0.92em;
                line-height: 1.4;
                user-select: none;
                pointer-events: none;
                cursor: default;
                background: rgba(128, 128, 128, 0.07);
            }
        `;

        document.head.appendChild(style);
    } catch {
        // 样式注入失败时静默降级
    }
}

interface HtmlTokenInfo {
    isClosing: boolean;
    tagName: string;
    isSelfClosing: boolean;
    isBr: boolean;
    isValidAllowed: boolean;
}

function getNodeRawHtmlText(node: any): string {
    if (!node) return "";
    if (typeof node.attrs?.value === "string") return node.attrs.value;
    if (typeof node.attrs?.html === "string") return node.attrs.html;
    if (typeof node.textContent === "string") return node.textContent;
    return "";
}

function isHtmlLikeNode(node: any): boolean {
    if (!node) return false;
    const typeName = String(node.type?.name ?? "");
    return (
        typeName === "html" ||
        typeName === "html_inline" ||
        typeName === "html_block" ||
        typeof node.attrs?.value === "string"
    );
}

function isHardBreakNode(node: any): boolean {
    if (!node) return false;
    const typeName = String(node.type?.name ?? "");
    return typeName === "hardbreak" || typeName === "hard_break";
}

function parseRawAttributes(rawAttrSegment: string): Record<string, string> {
    const attrs: Record<string, string> = {};
    if (!rawAttrSegment.trim()) return attrs;

    const cleaned = rawAttrSegment.replace(/\/\s*$/, "");
    for (const match of cleaned.matchAll(ATTR_PAIR_RE)) {
        const key = normalizeHtmlTagName(match[1] ?? "");
        if (!key) continue;
        const val = match[2] ?? match[3] ?? match[4] ?? "";
        attrs[key] = val;
    }
    return attrs;
}

function parseRawHtmlToken(raw: string): HtmlTokenInfo | null {
    const trimmed = String(raw ?? "").trim();
    if (!trimmed) return null;

    if (BR_TAG_RE.test(trimmed)) {
        return {
            isClosing: false,
            tagName: "br",
            isSelfClosing: true,
            isBr: true,
            isValidAllowed: true,
        };
    }

    const match = trimmed.match(RAW_TAG_RE);
    if (!match) return null;

    const isClosing = match[1] === "/";
    const tagName = normalizeHtmlTagName(match[2]);
    const attrSegment = match[3] ?? "";

    if (!isAllowedHtmlTag(tagName)) {
        return {
            isClosing,
            tagName,
            isSelfClosing: !isClosing && /\/\s*$/.test(attrSegment),
            isBr: false,
            isValidAllowed: false,
        };
    }

    if (isClosing) {
        return {
            isClosing: true,
            tagName,
            isSelfClosing: false,
            isBr: false,
            isValidAllowed: true,
        };
    }

    const isSelfClosing = /\/\s*$/.test(attrSegment) || tagName === "img";
    const rawAttrs = parseRawAttributes(attrSegment);

    for (const k of Object.keys(rawAttrs)) {
        if (EVENT_HANDLER_ATTR_RE.test(k) || k === "style") {
            return {
                isClosing: false,
                tagName,
                isSelfClosing,
                isBr: false,
                isValidAllowed: false,
            };
        }
    }

    if (tagName === "img" && rawAttrs.src && !isSafeHtmlUrl(rawAttrs.src)) {
        return {
            isClosing: false,
            tagName,
            isSelfClosing: true,
            isBr: false,
            isValidAllowed: false,
        };
    }

    return {
        isClosing: false,
        tagName,
        isSelfClosing,
        isBr: false,
        isValidAllowed: true,
    };
}

function extractSummaryTitle(raw: string): string | null {
    const trimmed = String(raw ?? "").trim();
    if (!trimmed) return null;

    const match = trimmed.match(SUMMARY_INNER_RE);
    if (match) {
        return match[1].replace(/<[^>]+>/g, "").trim() || "详情";
    }
    if (/^<details\b[^>]*>$/i.test(trimmed)) {
        return "详情";
    }
    return null;
}

function buildHtmlDecorations(doc: any, enhanceWhitelist: boolean): DecorationSet {
    if (!enhanceWhitelist || !doc) return DecorationSet.empty;

    try {
        const decorations: Decoration[] = [];

        doc.descendants((node: any, pos: number) => {
            if (!node?.isTextblock || !node.content?.size) return;

            const children: Array<{ child: any; from: number; to: number }> = [];
            node.content.forEach((child: any, offset: number) => {
                const from = pos + 1 + offset;
                children.push({ child, from, to: from + child.nodeSize });
            });

            const htmlTokens: Array<{
                from: number;
                to: number;
                info: HtmlTokenInfo;
            }> = [];

            for (let i = 0; i < children.length; i++) {
                const { child, from: childFrom, to: childTo } = children[i];
                if (!isHtmlLikeNode(child)) continue;

                const rawChild = getNodeRawHtmlText(child);

                // 1. <details> / <summary>：隐藏原始标签，渲染默认展开、不可点击的静态摘要条
                const summaryTitle = extractSummaryTitle(rawChild);
                if (summaryTitle && typeof document !== "undefined") {
                    decorations.push(
                        Decoration.node(childFrom, childTo, {
                            class: "finch-html-tag-hidden",
                        }),
                    );

                    const bar = document.createElement("div");
                    bar.className = "finch-html-summary-bar";
                    bar.contentEditable = "false";
                    bar.setAttribute("aria-expanded", "true");

                    const arrow = document.createElement("span");
                    arrow.textContent = "▾";

                    const textSpan = document.createElement("span");
                    textSpan.textContent = summaryTitle;

                    bar.append(arrow, textSpan);
                    decorations.push(
                        Decoration.widget(childTo, bar, {
                            side: 1,
                            key: `finch-html-summary-${childFrom}`,
                        }),
                    );
                    continue;
                }

                // 2. 单个 HTML 标签节点：仅对合法白名单标签隐藏字面量；非法标签保持原样纯文本可见
                const parsed = parseRawHtmlToken(rawChild);
                if (!parsed || !parsed.isValidAllowed) continue;

                htmlTokens.push({ from: childFrom, to: childTo, info: parsed });
                decorations.push(
                    Decoration.node(childFrom, childTo, {
                        class: "finch-html-tag-hidden",
                    }),
                );

                // 3. <br> 换行：若后面紧跟的不是 Milkdown 已生成的 hardbreak，则补一个纯行内换行符，保证左右对齐
                if (parsed.isBr && typeof document !== "undefined") {
                    const nextSibling = children[i + 1]?.child;
                    if (!isHardBreakNode(nextSibling)) {
                        const brEl = document.createElement("span");
                        brEl.className = "finch-html-inline-break";
                        brEl.contentEditable = "false";
                        decorations.push(
                            Decoration.widget(childTo, brEl, {
                                side: 1,
                                key: `finch-html-br-${childFrom}`,
                            }),
                        );
                    }
                }
            }

            // 4. 为成对合法行内标签之间的内容施加轻量样式
            const pairStack: Array<{ tagName: string; afterPos: number }> = [];

            for (const token of htmlTokens) {
                const { isClosing, tagName, isSelfClosing, isBr } = token.info;
                if (isSelfClosing || isBr || !INLINE_STYLED_TAGS.has(tagName)) continue;

                if (!isClosing) {
                    pairStack.push({ tagName, afterPos: token.to });
                } else {
                    const idx = [...pairStack]
                        .map((item) => item.tagName)
                        .lastIndexOf(tagName);
                    if (idx !== -1) {
                        const opened = pairStack[idx];
                        pairStack.splice(idx);

                        if (token.from > opened.afterPos) {
                            decorations.push(
                                Decoration.inline(opened.afterPos, token.from, {
                                    class: `finch-html-inner-${opened.tagName}`,
                                }),
                            );
                        }
                    }
                }
            }
        });

        return DecorationSet.create(doc, decorations);
    } catch {
        return DecorationSet.empty;
    }
}

function isInsideMathExtensionDom(el: Element): boolean {
    return Boolean(
        el.closest(
            "[data-finch-math], .fm-math-inline-node, .fm-math-block-node, .katex, .finch-math-editor",
        ),
    );
}

function sanitizeRenderedDomRoot(root: HTMLElement): void {
    if (!root) return;
    try {
        const allElements = root.querySelectorAll<HTMLElement>("*");
        allElements.forEach((el) => {
            if (isInsideMathExtensionDom(el)) return;

            const tag = normalizeHtmlTagName(el.tagName);

            for (const attr of Array.from(el.attributes)) {
                const name = attr.name.toLowerCase();
                if (EVENT_HANDLER_ATTR_RE.test(name) || name === "style") {
                    el.removeAttribute(attr.name);
                } else if (
                    (name === "href" || name === "src") &&
                    attr.value &&
                    !isSafeHtmlUrl(attr.value)
                ) {
                    el.removeAttribute(attr.name);
                }
            }

            if (tag === "img") {
                const rawWidth = el.getAttribute("width");
                if (rawWidth !== null && sanitizeHtmlDimension(rawWidth) === null) {
                    el.removeAttribute("width");
                }
                const rawHeight = el.getAttribute("height");
                if (rawHeight !== null && sanitizeHtmlDimension(rawHeight) === null) {
                    el.removeAttribute("height");
                }
            }

            if (tag === "div" && el.hasAttribute("align")) {
                const alignVal = (el.getAttribute("align") ?? "").trim().toLowerCase();
                if (!["left", "center", "right", "justify"].includes(alignVal)) {
                    el.removeAttribute("align");
                }
            }

            if (
                isDeniedHtmlTag(tag) &&
                ["script", "iframe", "object", "embed", "style"].includes(tag)
            ) {
                el.textContent = "";
            }
        });
    } catch {
        // 清理 DOM 时遇到异常不抛出，防止崩溃
    }
}

export function createHtmlPlugin(options: HtmlPluginOptions = {}) {
    const sanitizeDom = options.sanitizeDom ?? true;
    const enhanceWhitelist = options.enhanceWhitelist ?? true;

    if (enhanceWhitelist) {
        ensureHtmlExtensionStyles();
    }

    return $prose(() => {
        return new Plugin({
            key: htmlExtensionPluginKey,

            view(editorView) {
                if (sanitizeDom) {
                    sanitizeRenderedDomRoot(editorView.dom);
                }
                return {
                    update(view, prevState) {
                        if (sanitizeDom && !view.state.doc.eq(prevState.doc)) {
                            sanitizeRenderedDomRoot(view.dom);
                        }
                    },
                };
            },

            props: {
                decorations(state) {
                    return buildHtmlDecorations(state.doc, enhanceWhitelist);
                },
            },
        });
    });
}
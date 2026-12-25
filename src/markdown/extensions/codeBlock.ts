// src/markdown/extensions/codeBlock.ts
// 优化 Milkdown 代码块：右上角框内悬浮按钮组（语言选择器 + 复制按钮）、上下对称留白、复制按钮 i18n 文案、语言选择器不裁切、行号槽位修正与高对比度主题

import { $prose } from "@milkdown/kit/utils";
import { Plugin, PluginKey } from "@milkdown/kit/prose/state";
import type { EditorView as PmEditorView } from "@milkdown/kit/prose/view";
import { Compartment, StateEffect, RangeSetBuilder, type Extension, Prec } from "@codemirror/state";
import { EditorView as CmEditorView, Decoration, ViewPlugin, type ViewUpdate, type DecorationSet } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import copyIconSvg from "../../assets/ui-icons/toolbar/copy.svg?raw";
import checkmarkIconSvg from "../../assets/ui-icons/common/checkmark.svg?raw";

const STYLE_ID = "finch-code-block-enhanced-style";
const codeBlockPluginKey = new PluginKey("finch-code-block-enhanced-plugin");
const COPY_RESET_DELAY_MS = 3000;

const cmHighlightCompartment = new Compartment();
const cmWrappingCompartment = new Compartment();
const mountedCmViews = new WeakSet<CmEditorView>();

// 浅色主题高亮样式（借鉴 VS Code Light+：蓝/紫控制与关键字、棕红字符串、深绿注释、深青/靛蓝类型与函数）
export const lightCodeHighlightStyle = HighlightStyle.define([
    { tag: [tags.keyword, tags.modifier, tags.operatorKeyword, tags.moduleKeyword], color: "#0000ff" },
    { tag: [tags.controlKeyword], color: "#af00db" },
    { tag: [tags.string, tags.special(tags.string), tags.docString], color: "#a31515" },
    { tag: [tags.regexp, tags.escape], color: "#811f3f" },
    { tag: [tags.number, tags.integer, tags.float, tags.bool, tags.null], color: "#098658" },
    { tag: [tags.comment, tags.lineComment, tags.blockComment, tags.docComment], color: "#008000e6" },
    { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.function(tags.definition(tags.variableName)), tags.labelName], color: "#795e26" },
    { tag: [tags.typeName, tags.className, tags.namespace], color: "#267f99" },
    { tag: [tags.propertyName, tags.attributeName, tags.definition(tags.propertyName)], color: "#001080" },
    { tag: [tags.variableName, tags.definition(tags.variableName), tags.local(tags.variableName), tags.self], color: "#001080" },
    { tag: [tags.operator, tags.punctuation, tags.bracket, tags.compareOperator, tags.arithmeticOperator, tags.logicOperator, tags.bitwiseOperator], color: "#000000" },
    { tag: [tags.tagName, tags.angleBracket], color: "#800000" },
    { tag: [tags.meta, tags.annotation, tags.processingInstruction], color: "#795e26" },
    { tag: [tags.heading], color: "#0000ff", fontWeight: "700" },
    { tag: [tags.emphasis], fontStyle: "italic" },
    { tag: [tags.strong], fontWeight: "700" },
    { tag: [tags.link], color: "#0000ff", textDecoration: "underline" },
    { tag: [tags.invalid], color: "#e51400", textDecoration: "wavy underline" },
]);

// 深色主题高亮样式（借鉴 VS Code Dark+：亮蓝关键字、紫粉控制流、橙褐字符串、绿注释、青色类型、鹅黄函数、天蓝变量）
export const darkCodeHighlightStyle = HighlightStyle.define([
    { tag: [tags.keyword, tags.modifier, tags.operatorKeyword, tags.moduleKeyword], color: "#569cd6" },
    { tag: [tags.controlKeyword], color: "#c586c0" },
    { tag: [tags.string, tags.special(tags.string), tags.docString], color: "#ce9178" },
    { tag: [tags.regexp, tags.escape], color: "#d16969" },
    { tag: [tags.number, tags.integer, tags.float, tags.bool, tags.null], color: "#b5cea8" },
    { tag: [tags.comment, tags.lineComment, tags.blockComment, tags.docComment], color: "#6a9955e6" },
    { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.function(tags.definition(tags.variableName)), tags.labelName], color: "#dcdcaa" },
    { tag: [tags.typeName, tags.className, tags.namespace], color: "#4ec9b0" },
    { tag: [tags.propertyName, tags.attributeName, tags.definition(tags.propertyName)], color: "#9cdcfe" },
    { tag: [tags.variableName, tags.definition(tags.variableName), tags.local(tags.variableName), tags.self], color: "#9cdcfe" },
    { tag: [tags.operator, tags.punctuation, tags.bracket, tags.compareOperator, tags.arithmeticOperator, tags.logicOperator, tags.bitwiseOperator], color: "#d4d4d4" },
    { tag: [tags.tagName, tags.angleBracket], color: "#569cd6" },
    { tag: [tags.meta, tags.annotation, tags.processingInstruction], color: "#dcdcaa" },
    { tag: [tags.heading], color: "#569cd6", fontWeight: "700" },
    { tag: [tags.emphasis], fontStyle: "italic" },
    { tag: [tags.strong], fontWeight: "700" },
    { tag: [tags.link], color: "#3794ff", textDecoration: "underline" },
    { tag: [tags.invalid], color: "#f48771", textDecoration: "wavy underline" },
]);

function isDarkThemeActive(rootEl?: HTMLElement): boolean {
    if (typeof document !== "undefined" && document.documentElement.classList.contains("dark")) {
        return true;
    }
    return Boolean(rootEl?.closest(".dark"));
}

const FAKE_ALERT_MARKER_RE = /\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/gi;

const pseudoAlertResetPlugin = ViewPlugin.fromClass(
    class {
        decorations: DecorationSet;
        constructor(view: CmEditorView) {
            this.decorations = this.buildDecorations(view);
        }
        update(update: ViewUpdate) {
            if (update.docChanged || update.viewportChanged) {
                this.decorations = this.buildDecorations(update.view);
            }
        }
        buildDecorations(view: CmEditorView): DecorationSet {
            const builder = new RangeSetBuilder<Decoration>();
            for (const { from, to } of view.visibleRanges) {
                const text = view.state.doc.sliceString(from, to);
                FAKE_ALERT_MARKER_RE.lastIndex = 0;
                let match: RegExpExecArray | null;
                while ((match = FAKE_ALERT_MARKER_RE.exec(text)) !== null) {
                    const start = from + match.index;
                    const end = start + match[0].length;
                    builder.add(
                        start,
                        end,
                        Decoration.mark({ class: "finch-pseudo-alert-marker" }),
                    );
                }
            }
            return builder.finish();
        }
    },
    {
        decorations: (v) => v.decorations,
    },
);

function getActiveHighlightExtension(isDark: boolean): Extension {
    // 高亮样式用 Prec.highest，同时挂载伪 Alert 样式重置插件
    return [
        Prec.highest(syntaxHighlighting(isDark ? darkCodeHighlightStyle : lightCodeHighlightStyle)),
        pseudoAlertResetPlugin,
    ];
}

function syncCodeMirrorOfficialHighlighting(rootEl: HTMLElement): void {
    const isDark = isDarkThemeActive(rootEl);
    const nextExt = getActiveHighlightExtension(isDark);

    rootEl.querySelectorAll<HTMLElement>(".milkdown-code-block .cm-editor").forEach((cmDom) => {
        const cmView = CmEditorView.findFromDOM(cmDom);
        if (!cmView) return;

        try {
            if (!mountedCmViews.has(cmView)) {
                cmView.dispatch({
                    effects: StateEffect.appendConfig.of([
                        cmHighlightCompartment.of(nextExt),
                        cmWrappingCompartment.of(CmEditorView.lineWrapping),
                    ]),
                });
                mountedCmViews.add(cmView);
            } else {
                cmView.dispatch({
                    effects: [
                        cmHighlightCompartment.reconfigure(nextExt),
                        cmWrappingCompartment.reconfigure(CmEditorView.lineWrapping),
                    ],
                });
            }
        } catch {
            // 编辑器销毁或状态过渡期安全跳过
        }
    });
}

function resolveCopyText(key: "editor.copy" | "editor.copied"): string {
    const fallback = key === "editor.copied" ? "Copied" : "Copy";
    if (typeof document === "undefined") return fallback;

    const appRoot = document.querySelector<HTMLElement & { __vue_app__?: any }>("#app");
    const appT = appRoot?.__vue_app__?.config?.globalProperties?.$t;
    if (typeof appT === "function") {
        const res = appT(key);
        if (typeof res === "string" && res && res !== key) {
            return res;
        }
    }

    const globalT = (globalThis as { __VUE_I18N__?: { global?: { t?: (k: string) => string } } })
        .__VUE_I18N__?.global?.t;
    if (typeof globalT === "function") {
        const res = globalT(key);
        if (typeof res === "string" && res && res !== key) {
            return res;
        }
    }

    return fallback;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
    if (!text) return false;
    try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // 回退到 execCommand
    }

    try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.top = "-9999px";
        textarea.style.left = "-9999px";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand("copy");
        textarea.remove();
        return ok;
    } catch {
        return false;
    }
}

function extractCodeBlockText(blockEl: HTMLElement): string {
    const cmLines = blockEl.querySelectorAll<HTMLElement>(".cm-content .cm-line");
    if (cmLines.length > 0) {
        return Array.from(cmLines)
            .map((line) => line.textContent ?? "")
            .join("\n");
    }
    const cmContent = blockEl.querySelector<HTMLElement>(".cm-content");
    return cmContent?.textContent ?? "";
}

function ensureCodeBlockStyles(): void {
    if (typeof document === "undefined") return;

    const cssText = `
        .ProseMirror .milkdown-code-block {
            position: relative !important;
            background-color: #f3f5f8 !important;
            border: 1px solid #e2e8f0 !important;
            border-radius: 10px !important;
            padding: 10px 0 !important;
            overflow: visible !important;
            transition: border-color 0.16s ease, box-shadow 0.16s ease;
            font-family: 'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, Monaco, 'Courier New', monospace, 'PingFang SC', 'Microsoft YaHei' !important;
            font-size: 14px !important;
            line-height: 1.6 !important;
        }

        .dark .ProseMirror .milkdown-code-block {
            background-color: #1b1e24 !important;
            border-color: #2e3440 !important;
        }

        .ProseMirror .milkdown-code-block:hover {
            border-color: #cbd5e1 !important;
        }

        .dark .ProseMirror .milkdown-code-block:hover {
            border-color: #3f4756 !important;
        }

        .ProseMirror .milkdown-code-block .codemirror-host,
        .ProseMirror .milkdown-code-block .cm-editor,
        .ProseMirror .milkdown-code-block .cm-scroller,
        .ProseMirror .milkdown-code-block .cm-content {
            background: transparent !important;
            background-color: transparent !important;
            font-family: inherit !important;
            font-weight: 400 !important; 
        }

        .ProseMirror .milkdown-code-block .codemirror-host,
        .ProseMirror .milkdown-code-block .cm-editor,
        .ProseMirror .milkdown-code-block .cm-scroller,
        .ProseMirror .milkdown-code-block .cm-content,
        .ProseMirror .milkdown-code-block .cm-gutters {
            margin-top: 0 !important;
            margin-bottom: 0 !important;
            padding-top: 0 !important;
            padding-bottom: 0 !important;
        }

        .ProseMirror .milkdown-code-block .tools {
            position: absolute !important;
            top: 20px !important;
            right: 8px !important;
            left: auto !important;
            z-index: 30 !important;
            display: inline-flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: flex-end !important;
            gap: 4px !important;
            height: 0 !important;
            min-height: 0 !important;
            max-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            background: transparent !important;
            background-color: transparent !important;
            overflow: visible !important;
            pointer-events: none !important;
            font-family: system-ui, -apple-system, sans-serif !important;
            font-weight: normal !important;
        }

        .ProseMirror .milkdown-code-block .tools > * {
            display: inline-flex !important;
            flex-direction: row !important;
            align-items: center !important;
            gap: 6px !important;
            pointer-events: auto !important;
        }

        .ProseMirror .milkdown-code-block .tools .language-picker,
        .ProseMirror .milkdown-code-block .tools-button-group .copy-button,
        .ProseMirror .milkdown-code-block .finch-code-copy-btn {
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.15s ease, background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
        }

        .ProseMirror .milkdown-code-block:hover .tools .language-picker,
        .ProseMirror .milkdown-code-block:hover .tools-button-group .copy-button,
        .ProseMirror .milkdown-code-block:hover .finch-code-copy-btn,
        .ProseMirror .milkdown-code-block .tools .language-picker:focus-within,
        .ProseMirror .milkdown-code-block .tools-button-group .copy-button:focus-visible,
        .ProseMirror .milkdown-code-block .finch-code-copy-btn:focus-visible,
        .ProseMirror .milkdown-code-block .tools-button-group .copy-button.is-copied,
        .ProseMirror .milkdown-code-block .finch-code-copy-btn.is-copied {
            opacity: 1;
            pointer-events: auto;
        }

        .ProseMirror .milkdown-code-block .language-button,
        .ProseMirror .milkdown-code-block .tools-button-group .copy-button,
        .ProseMirror .milkdown-code-block .finch-code-copy-btn {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 4px !important;
            width: auto !important;
            min-width: fit-content !important;
            height: 28px !important;
            margin: 0 !important;
            padding: 0 10px !important;
            border: none !important;
            border-radius: 6px !important;
            font-size: 12px !important;
            font-weight: 500 !important;
            line-height: 1 !important;
            white-space: nowrap !important;
            background-color: transparent !important;
            color: #1e293b !important;
        }

        .dark .ProseMirror .milkdown-code-block .language-button,
        .dark .ProseMirror .milkdown-code-block .tools-button-group .copy-button,
        .dark .ProseMirror .milkdown-code-block .finch-code-copy-btn {
            background-color: transparent !important;
            color: #f1f5f9 !important;
        }

        .ProseMirror .milkdown-code-block .language-button {
            margin-right: 0px !important; 
        }

        .ProseMirror .milkdown-code-block .language-button .expand-icon,
        .ProseMirror .milkdown-code-block .language-button .milkdown-icon,
        .ProseMirror .milkdown-code-block .language-button svg {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 14px !important;
            height: 14px !important;
            margin: 0 !important;
            padding: 0 !important;
            background: transparent !important;
            color: currentColor !important;
        }

        .finch-lang-dropdown-floating {
            position: fixed !important;
            z-index: 9999 !important;
            overflow: visible !important;
            box-sizing: border-box !important;
            font-family: var(--finch-font-ui) !important;
            background: var(--finch-bg-popover, #ffffff) !important;
            border: 1px solid var(--finch-border-popover, #e5e7eb) !important;
            border-radius: 10px !important;
            box-shadow:
                0 12px 32px rgba(0, 0, 0, 0.14),
                0 2px 8px rgba(0, 0, 0, 0.06) !important;
            color: var(--finch-text-main, #1f2937) !important;
            padding: 0 !important;
        }

        .finch-lang-dropdown-floating.finch-lang-scroll-self {
            overflow-x: hidden !important;
            overflow-y: auto !important;
        }

        .finch-lang-dropdown-floating .finch-lang-scroll-target {
            overflow-x: hidden !important;
            overflow-y: auto !important;
            box-sizing: border-box !important;
        }

        /* 搜索区：与 FinchMark 弹窗一致的内边距 + 分隔线 */
        .finch-lang-dropdown-floating .search-box,
        .finch-lang-dropdown-floating .search-box:focus,
        .finch-lang-dropdown-floating .search-box:focus-within,
        .finch-lang-dropdown-floating .search-box:focus-visible {
            position: relative !important;
            padding: 8px !important;
            margin: 0 !important;
            border: 0 !important;
            border-bottom: 1px solid var(--finch-border-subtle, #e5e7eb) !important;
            border-radius: 0 !important;
            background: transparent !important;
            outline: none !important;
            box-shadow: none !important;
        }

        .finch-lang-dropdown-floating .search-box .search-icon {
            position: absolute !important;
            left: 16px !important;
            top: 50% !important;
            transform: translateY(-50%) !important;
            width: 16px !important;
            height: 16px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            color: var(--finch-text-muted, #9ca3af) !important;
            pointer-events: none !important;
        }

        .finch-lang-dropdown-floating .search-box .search-icon svg {
            width: 16px !important;
            height: 16px !important;
        }

        .finch-lang-dropdown-floating .search-box .search-input {
            display: block !important;
            width: 100% !important;
            height: 32px !important;
            padding: 0 30px !important;
            margin: 0 !important;
            border: 1px solid var(--finch-border-subtle, #e5e7eb) !important;
            border-radius: 6px !important;
            background: var(--finch-bg-subtle, #f9fafb) !important;
            color: var(--finch-text-main, #1f2937) !important;
            font-family: var(--finch-font-ui) !important;
            font-size: 13px !important;
            line-height: 1 !important;
            outline: none !important;
            box-sizing: border-box !important;
        }

        .finch-lang-dropdown-floating .search-box .search-input::placeholder {
            color: var(--finch-text-muted, #9ca3af) !important;
            opacity: 1 !important;
        }

        .finch-lang-dropdown-floating .search-box .search-input:focus {
            border-color: var(--finch-primary, #db2274) !important;
            background: var(--finch-bg-editor, #ffffff) !important;
            box-shadow: none !important;
            outline: none !important;
        }

        .finch-lang-dropdown-floating .search-box .clear-icon {
            position: absolute !important;
            right: 14px !important;
            top: 50% !important;
            transform: translateY(-50%) !important;
            width: 18px !important;
            height: 18px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            color: var(--finch-text-muted, #9ca3af) !important;
            cursor: pointer !important;
        }

        .finch-lang-dropdown-floating .search-box .clear-icon.hidden {
            display: none !important;
        }

        .finch-lang-dropdown-floating .search-box .clear-icon svg {
            width: 14px !important;
            height: 14px !important;
        }

        /* 列表项 */
        .finch-lang-dropdown-floating .language-list {
            margin: 0 !important;
            padding: 4px !important;
            list-style: none !important;
            background: transparent !important;
        }

        .finch-lang-dropdown-floating .language-list .language-list-item {
            display: block !important;
            width: 100% !important;
            padding: 6px 10px !important;
            margin: 0 !important;
            border-radius: 6px !important;
            color: var(--finch-text-main, #1f2937) !important;
            font-family: var(--finch-font-ui) !important;
            font-size: 13px !important;
            line-height: 1.4 !important;
            text-align: left !important;
            cursor: pointer !important;
            background: transparent !important;
            outline: none !important;
            box-sizing: border-box !important;
            transition: background-color 0.12s ease, color 0.12s ease !important;
        }

        .finch-lang-dropdown-floating .language-list .language-list-item:hover,
        .finch-lang-dropdown-floating .language-list .language-list-item:focus {
            background: color-mix(in srgb, var(--finch-text-main, #1f2937) 10%, transparent) !important;
        }

        .finch-lang-dropdown-floating .language-list .language-list-item[aria-selected="true"] {
            background: var(--finch-primary-light, rgba(219, 34, 116, 0.1)) !important;
            color: var(--finch-primary, #db2274) !important;
            font-weight: 500 !important;
        }

        .ProseMirror .milkdown-code-block .finch-code-copy-btn.is-copied,
        .ProseMirror .milkdown-code-block .tools-button-group .copy-button.is-copied,
        .dark .ProseMirror .milkdown-code-block .finch-code-copy-btn.is-copied,
        .dark .ProseMirror .milkdown-code-block .tools-button-group .copy-button.is-copied {
            color: var(--finch-primary, #db2274) !important;
            border-color: color-mix(in srgb, var(--finch-primary, #db2274) 35%, transparent) !important;
        }

        .ProseMirror .milkdown-code-block .finch-code-copy-text {
            display: inline-block;
            color: currentColor !important;
            white-space: nowrap;
            line-height: 1;
        }

        .ProseMirror .milkdown-code-block .finch-code-copy-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 20px;
            height: 20px;
            line-height: 0;
            color: currentColor;
        }

        .ProseMirror .milkdown-code-block .finch-code-copy-icon svg {
            width: 100%;
            height: 100%;
            display: block;
            transform: scale(1.4);
        }

        .ProseMirror .milkdown-code-block .tools-button-group .copy-button,
        .ProseMirror .milkdown-code-block .finch-code-copy-btn {
            padding: 0 !important;
            width: 32px !important;
            min-width: 32px !important;
            height: 32px !important;
        }

        .ProseMirror .milkdown-code-block .cm-foldGutter {
            display: none !important;
            width: 0 !important;
            min-width: 0 !important;
            pointer-events: none !important;
        }

        .ProseMirror .milkdown-code-block .cm-gutters,
        .ProseMirror .milkdown-code-block .cm-gutter,
        .ProseMirror .milkdown-code-block .cm-gutterElement,
        .ProseMirror .milkdown-code-block .cm-gutterElement.cm-activeLineGutter,
        .ProseMirror .milkdown-code-block .cm-lineNumbers .cm-activeLineGutter,
        .ProseMirror .milkdown-code-block .cm-foldGutter .cm-activeLineGutter,
        .ProseMirror .milkdown-code-block .cm-line.cm-activeLine,
        .ProseMirror .milkdown-code-block .cm-activeLine {
            background: transparent !important;
            background-color: transparent !important;
            font-family: inherit !important;
            font-weight: 400 !important;
        }

        .ProseMirror .milkdown-code-block .cm-lineNumbers {
            border-right: 1px solid rgba(15, 23, 42, 0.08) !important;
            margin-right: 10px !important;
            padding-right: 6px !important;
            color: #94a3b8 !important; 
            font-size: 13px !important; 
        }

        .dark .ProseMirror .milkdown-code-block .cm-lineNumbers {
            border-right-color: rgba(241, 245, 249, 0.08) !important;
            color: #64748b !important;
        }

        .ProseMirror .milkdown-code-block .cm-gutterElement.cm-activeLineGutter {
            color: var(--finch-primary, #db2274) !important;
        }

        .ProseMirror .milkdown-code-block .cm-scroller {
            overflow-x: hidden !important;
            font-family: inherit !important;
        }

        .ProseMirror .milkdown-code-block .cm-content {
            color: #000000 !important;
            caret-color: var(--finch-primary, #db2274);
            white-space: pre-wrap !important;
            word-break: break-word !important;
            overflow-wrap: anywhere !important;
            font-family: inherit !important;
        }

        /* 👇 新增：浅色模式下的选区背景优化（清透的浅天蓝，不遮挡高亮） */
        html:not(.dark) .ProseMirror .milkdown-code-block .cm-selectionBackground {
            background-color: #C9DCF5 !important;
        }
        html:not(.dark) .ProseMirror .milkdown-code-block .cm-content ::selection {
            background-color: #C9DCF5 !important;
            color: inherit !important;
        }
        html:not(.dark) .ProseMirror .milkdown-code-block .cm-content::selection {
            background-color: #C9DCF5 !important;
            color: inherit !important;
        }

        /* 👇 新增：深色模式下的选区背景优化（VS Code Dark+ 默认的选中色） */
        .dark .ProseMirror .milkdown-code-block .cm-selectionBackground {
            background-color: #264f78 !important;
        }
        .dark .ProseMirror .milkdown-code-block .cm-content ::selection {
            background-color: #264f78 !important;
        }
        .dark .ProseMirror .milkdown-code-block .cm-content::selection {
            background-color: #264f78 !important;
        }

        html:not(.dark) .ProseMirror .milkdown-code-block .cm-editor,
        html:not(.dark) .ProseMirror .milkdown-code-block .cm-scroller,
        html:not(.dark) .ProseMirror .milkdown-code-block .cm-content,
        html:not(.dark) .ProseMirror .milkdown-code-block .cm-line,
        html:not(.dark) .ProseMirror .milkdown-code-block .cm-content span {
            opacity: 1 !important;
            filter: none !important;
        }

        .dark .ProseMirror .milkdown-code-block .cm-content {
            color: #d4d4d4 !important;
        }

        .ProseMirror .milkdown-code-block .cm-line {
            color: inherit;
            white-space: pre-wrap !important;
            word-break: break-word !important;
            overflow-wrap: anywhere !important;
            font-family: inherit !important;
        }

        .ProseMirror .milkdown-code-block .finch-pseudo-alert-marker,
        .ProseMirror .milkdown-code-block .finch-pseudo-alert-marker * {
            color: inherit !important;
            text-decoration: none !important;
        }

        .ProseMirror .milkdown-code-block,
        .ProseMirror .milkdown-code-block * {
            opacity: 1 !important;
            filter: none !important;
            -webkit-font-smoothing: auto !important;
        }

        html:not(.dark) .ProseMirror .milkdown-code-block {
            background-color: #f7f9fc !important; 
        }
        html:not(.dark) .ProseMirror .milkdown-code-block .cm-content {
            color: #1a1a1a !important; 
        }
    `;

    let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
    if (!style) {
        style = document.createElement("style");
        style.id = STYLE_ID;
        document.head.appendChild(style);
    }
    if (style.textContent !== cssText) {
        style.textContent = cssText;
    }
}

function repairLineNumbersAndCopyButtons(
    rootEl: HTMLElement,
    copiedBlocks: WeakSet<HTMLElement>,
    resetTimers: WeakMap<HTMLElement, number>,
): void {
    const codeBlocks = rootEl.querySelectorAll<HTMLElement>(".milkdown-code-block");
    const copyText = resolveCopyText("editor.copy");
    const copiedText = resolveCopyText("editor.copied");

    codeBlocks.forEach((blockEl) => {
        blockEl.querySelectorAll<HTMLElement>(".cm-foldGutter, .cm-foldGutter .cm-gutterElement").forEach((foldEl) => {
            if (foldEl.hasAttribute("title")) {
                foldEl.removeAttribute("title");
            }
        });

        const lineNumbersGutter = blockEl.querySelector<HTMLElement>(".cm-lineNumbers");
        const cmLines = blockEl.querySelectorAll<HTMLElement>(".cm-content .cm-line");
        if (lineNumbersGutter && cmLines.length > 0) {
            const gutterElements = Array.from(
                lineNumbersGutter.querySelectorAll<HTMLElement>(".cm-gutterElement"),
            );
            gutterElements.forEach((el) => {
                el.style.display = "";
            });

            if (gutterElements.length > cmLines.length) {
                const extraCount = gutterElements.length - cmLines.length;
                for (let i = 0; i < extraCount; i++) {
                    const candidate = gutterElements[i];
                    if (candidate && !candidate.classList.contains("cm-activeLineGutter")) {
                        candidate.style.display = "none";
                    }
                }
            }
        }

        const toolsGroup =
            blockEl.querySelector<HTMLElement>(".tools-button-group") ??
            blockEl.querySelector<HTMLElement>(".tools");

        let copyBtn = blockEl.querySelector<HTMLButtonElement>(
            ".copy-button, .finch-code-copy-btn",
        );

        if (!copyBtn && toolsGroup) {
            copyBtn = document.createElement("button");
            copyBtn.type = "button";
            copyBtn.className = "copy-button finch-code-copy-btn";
            toolsGroup.appendChild(copyBtn);
        }

        if (copyBtn) {
            const isCopied = copiedBlocks.has(blockEl);
            const labelText = isCopied ? copiedText : copyText;

            if (copyBtn.dataset.finchBound !== "true") {
                copyBtn.dataset.finchBound = "true";
                copyBtn.addEventListener("click", async (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();

                    const codeText = extractCodeBlockText(blockEl);
                    const ok = await copyTextToClipboard(codeText);
                    if (!ok) return;

                    copiedBlocks.add(blockEl);
                    const prevTimer = resetTimers.get(blockEl);
                    if (prevTimer !== undefined) {
                        window.clearTimeout(prevTimer);
                    }

                    const timerId = window.setTimeout(() => {
                        copiedBlocks.delete(blockEl);
                        resetTimers.delete(blockEl);
                        if (copyBtn && copyBtn.isConnected) {
                            renderCopyButtonContent(
                                copyBtn,
                                false,
                                resolveCopyText("editor.copy"),
                            );
                        }
                    }, COPY_RESET_DELAY_MS);

                    resetTimers.set(blockEl, timerId);
                    if (copyBtn) {
                        renderCopyButtonContent(
                            copyBtn,
                            true,
                            resolveCopyText("editor.copied"),
                        );
                    }
                });
            }

            if (
                copyBtn.dataset.finchRenderedCopied !== String(isCopied) ||
                copyBtn.dataset.finchRenderedLabel !== labelText
            ) {
                renderCopyButtonContent(copyBtn, isCopied, labelText);
            }
        }
    });
}

function sanitizeSvgString(raw: string): string {
    return raw
        .replace(/<\?xml[\s\S]*?\?>/gi, "")
        .replace(/<!DOCTYPE[^>]*>/gi, "")
        .trim();
}

function renderCopyButtonContent(
    button: HTMLButtonElement,
    isCopied: boolean,
    label: string,
): void {
    button.classList.toggle("is-copied", isCopied);
    button.setAttribute("aria-label", label);
    button.dataset.finchRenderedCopied = String(isCopied);
    button.dataset.finchRenderedLabel = label;

    const iconHost = document.createElement("span");
    iconHost.className = "finch-code-copy-icon";
    iconHost.setAttribute("aria-hidden", "true");
    iconHost.innerHTML = sanitizeSvgString(
        isCopied ? checkmarkIconSvg : copyIconSvg,
    );
    button.replaceChildren(iconHost);
}

function findLanguagePopupEl(blockEl: HTMLElement, btnEl: HTMLElement): HTMLElement | null {
    const pickerEl = blockEl.querySelector<HTMLElement>(".language-picker");
    if (!pickerEl) return null;

    const children = Array.from(pickerEl.children).filter(
        (el): el is HTMLElement => el instanceof HTMLElement && el !== btnEl && !el.contains(btnEl),
    );

    for (const el of children) {
        const style = window.getComputedStyle(el);
        const isVisible =
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            parseFloat(style.opacity || "1") > 0;
        if (isVisible) {
            return el;
        }
    }
    return null;
}

function resolveEditorCardBottom(blockEl: HTMLElement, rootEl: HTMLElement): number {
    const cardEl =
        blockEl.closest<HTMLElement>(".finch-markdown") ??
        blockEl.closest<HTMLElement>(".ProseMirror") ??
        rootEl;
    const rect = cardEl.getBoundingClientRect();
    return Math.min(window.innerHeight, rect.bottom);
}

function findInnerScrollList(popupEl: HTMLElement): HTMLElement | null {
    const candidates = Array.from(
        popupEl.querySelectorAll<HTMLElement>('ul, [role="listbox"], div'),
    );
    for (const el of candidates) {
        if (el === popupEl) continue;
        if (el.querySelector("input")) continue;
        const hasItems = el.querySelectorAll('[role="option"], li, button').length >= 2;
        if (hasItems) {
            return el;
        }
    }
    return null;
}

function syncLanguagePopups(rootEl: HTMLElement): void {
    if (typeof window === "undefined") return;
    const viewportMargin = 8;
    const bottomGap = 2;
    const gap = 6;

    // 调试变量 2：最大高度（按需直接改这个数值）
    const maxPopupHeight = 500;
    const minHeight = 80;

    rootEl.querySelectorAll<HTMLElement>(".milkdown-code-block").forEach((blockEl) => {
        const btnEl = blockEl.querySelector<HTMLElement>(".language-button");
        if (!btnEl) return;

        const popupEl = findLanguagePopupEl(blockEl, btnEl);
        if (!popupEl) return;

        popupEl.classList.add("finch-lang-dropdown-floating");

        const btnRect = btnEl.getBoundingClientRect();
        const popupRect = popupEl.getBoundingClientRect();
        const popupWidth = popupRect.width || popupEl.offsetWidth || 220;

        // 弹窗在语言选择按钮正下方，水平中心对齐
        const btnCenterX = btnRect.left + btnRect.width / 2;
        let left = btnCenterX - popupWidth / 2;
        if (left + popupWidth > window.innerWidth - viewportMargin) {
            left = window.innerWidth - popupWidth - viewportMargin;
        }
        if (left < viewportMargin) {
            left = viewportMargin;
        }

        // 计算可用的上下空间
        const cardBottom = resolveEditorCardBottom(blockEl, rootEl);
        const viewportBottom = window.innerHeight - viewportMargin;
        // 向下边界 = 卡片底 与 视口底 的较小者（不出卡片也不出视口）
        const bottomBoundary = Math.min(cardBottom, viewportBottom) - bottomGap;
        const spaceBelow = Math.max(0, bottomBoundary - (btnRect.bottom + gap));
        const spaceAbove = Math.max(0, btnRect.top - gap - viewportMargin);

        // 期望高度：优先用弹窗已渲染高度；首次显示时 height 可能为 0，用兜底 260
        const existingPopupHeight = popupRect.height || 0;
        const desiredHeight = Math.min(
            maxPopupHeight,
            Math.max(260, existingPopupHeight || 0),
        );

        // 智能翻转：下方空间不足期望高度的一半（阈值上限 200）且上方空间更大 → 向上弹出
        const threshold = Math.min(desiredHeight * 0.5, 200);
        const shouldDropUp = spaceBelow < threshold && spaceAbove > spaceBelow;

        let topValue: number | null = null;
        let bottomValue: number | null = null;
        let finalMaxHeight: number;

        if (shouldDropUp) {
            // 向上：用 bottom 定位（不依赖弹窗高度，稳定）
            bottomValue = window.innerHeight - btnRect.top + gap;
            finalMaxHeight = Math.min(spaceAbove, maxPopupHeight);
        } else {
            topValue = btnRect.bottom + gap;
            finalMaxHeight = Math.min(spaceBelow, maxPopupHeight);
        }
        finalMaxHeight = Math.max(minHeight, finalMaxHeight);

        popupEl.style.position = "fixed";
        popupEl.style.left = `${Math.round(left)}px`;
        popupEl.style.top = topValue !== null ? `${Math.round(topValue)}px` : "auto";
        popupEl.style.bottom =
            bottomValue !== null ? `${Math.round(bottomValue)}px` : "auto";
        popupEl.style.right = "auto";

        const innerListEl = findInnerScrollList(popupEl);
        if (innerListEl) {
            popupEl.classList.remove("finch-lang-scroll-self");
            popupEl.classList.remove("global-scrollbar-compact");
            popupEl.style.maxHeight = "none";
            popupEl.style.overflowX = "visible";
            popupEl.style.overflowY = "visible";

            const popupTop = popupEl.getBoundingClientRect().top || (topValue ?? 0);
            const listTop = innerListEl.getBoundingClientRect().top || popupTop;
            const headerOffset = Math.max(0, listTop - popupTop);
            const innerMaxHeight = Math.max(
                60,
                Math.round(finalMaxHeight - headerOffset),
            );

            innerListEl.classList.add(
                "finch-lang-scroll-target",
                "global-scrollbar-compact",
            );
            innerListEl.style.maxHeight = `${innerMaxHeight}px`;
            innerListEl.style.overflowX = "hidden";
            innerListEl.style.overflowY = "auto";
        } else {
            popupEl.classList.add(
                "finch-lang-scroll-self",
                "global-scrollbar-compact",
            );
            popupEl.style.maxHeight = `${Math.round(finalMaxHeight)}px`;
            popupEl.style.overflowX = "hidden";
            popupEl.style.overflowY = "auto";
        }
    });
}

function triggerCodeMirrorMeasure(view: PmEditorView): void {
    if (view.isDestroyed) return;
    requestAnimationFrame(() => {
        if (view.isDestroyed) return;
        view.dom.querySelectorAll<HTMLElement>(".milkdown-code-block .cm-editor").forEach((cmEl) => {
            cmEl.dispatchEvent(new Event("resize"));
        });
    });
}

export function createCodeBlockPlugin() {
    ensureCodeBlockStyles();

    return $prose(() => {
        const copiedBlocks = new WeakSet<HTMLElement>();
        const resetTimers = new WeakMap<HTMLElement, number>();
        let rafId: number | null = null;
        let observer: MutationObserver | null = null;

        const scheduleSync = (view: PmEditorView) => {
            if (rafId !== null) return;
            rafId = requestAnimationFrame(() => {
                rafId = null;
                if (view.isDestroyed) return;
                repairLineNumbersAndCopyButtons(view.dom, copiedBlocks, resetTimers);
                syncCodeMirrorOfficialHighlighting(view.dom);
                syncLanguagePopups(view.dom);
            });
        };

        return new Plugin({
            key: codeBlockPluginKey,
            view(view) {
                scheduleSync(view);
                triggerCodeMirrorMeasure(view);

                const handleResize = () => {
                    if (!view.isDestroyed) {
                        syncLanguagePopups(view.dom);
                    }
                };

                window.addEventListener("resize", handleResize, { passive: true });

                let themeObserver: MutationObserver | null = null;

                if (typeof MutationObserver !== "undefined") {
                    observer = new MutationObserver(() => {
                        scheduleSync(view);
                    });
                    observer.observe(view.dom, {
                        childList: true,
                        subtree: true,
                    });

                    themeObserver = new MutationObserver(() => {
                        if (!view.isDestroyed) {
                            syncCodeMirrorOfficialHighlighting(view.dom);
                        }
                    });
                    themeObserver.observe(document.documentElement, {
                        attributes: true,
                        attributeFilter: ["class"],
                    });
                }

                return {
                    update(updatedView, prevState) {
                        if (!updatedView.state.doc.eq(prevState.doc)) {
                            scheduleSync(updatedView);
                            triggerCodeMirrorMeasure(updatedView);
                        } else {
                            scheduleSync(updatedView);
                        }
                    },
                    destroy() {
                        window.removeEventListener("resize", handleResize);
                        if (rafId !== null) {
                            cancelAnimationFrame(rafId);
                            rafId = null;
                        }
                        observer?.disconnect();
                        observer = null;
                        themeObserver?.disconnect();
                        themeObserver = null;
                    },
                };
            },
        });
    });
}
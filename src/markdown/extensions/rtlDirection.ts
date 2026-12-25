// src/markdown/extensions/rtlDirection.ts
// 可视化编辑区的 RTL 自动方向判定。
// 按块独立判定：段落/标题/列表正文/引用段落/单元格段落/图注；
// 整个列表统一方向；引用容器跟随正文方向；空段落继承前一块方向；
// 代码/公式/Mermaid/URL/inlineCode/Stack 前缀/Alert 标记/脚注标号等强制 LTR 且跳过判定。
// 源码视图、UI 外壳、菜单、弹窗全部保持 LTR，不在本插件管理范围内。

import { $prose } from "@milkdown/kit/utils";
import { Plugin, PluginKey } from "@milkdown/kit/prose/state";
import { Decoration, DecorationSet } from "@milkdown/kit/prose/view";
import type { Node as ProseMirrorNode } from "@milkdown/kit/prose/model";

const rtlDirectionPluginKey = new PluginKey("finch-rtl-direction");

// ================= 强方向字符判定 =================

const RTL_RANGES: ReadonlyArray<readonly [number, number]> = [
    [0x0590, 0x05ff], // Hebrew
    [0x0600, 0x06ff], // Arabic
    [0x0700, 0x074f], // Syriac
    [0x0750, 0x077f], // Arabic Supplement
    [0x0780, 0x07bf], // Thaana
    [0x07c0, 0x07ff], // NKo
    [0x0800, 0x083f], // Samaritan
    [0x0840, 0x085f], // Mandaic
    [0x08a0, 0x08ff], // Arabic Extended-A
    [0xfb1d, 0xfb4f], // Hebrew presentation
    [0xfb50, 0xfdff], // Arabic presentation A
    [0xfe70, 0xfeff], // Arabic presentation B
];

const LTR_RANGES: ReadonlyArray<readonly [number, number]> = [
    [0x0041, 0x005a], // A-Z
    [0x0061, 0x007a], // a-z
    [0x00c0, 0x02af], // Latin extended
    [0x0370, 0x03ff], // Greek
    [0x0400, 0x04ff], // Cyrillic
    [0x3000, 0x30ff], // CJK punctuation + Kana
    [0x4e00, 0x9fff], // CJK Unified
    [0xac00, 0xd7af], // Hangul
];

function inRanges(code: number, ranges: ReadonlyArray<readonly [number, number]>): boolean {
    for (const [a, b] of ranges) {
        if (code >= a && code <= b) return true;
    }
    return false;
}

function isRtlStrong(code: number): boolean {
    // 阿拉伯语数字（Indic digits）是中性，不算 RTL 强字符
    if ((code >= 0x0660 && code <= 0x0669) || (code >= 0x06f0 && code <= 0x06f9)) {
        return false;
    }
    return inRanges(code, RTL_RANGES);
}

function isLtrStrong(code: number): boolean {
    return inRanges(code, LTR_RANGES);
}

function firstStrongDir(text: string): "ltr" | "rtl" | null {
    for (const ch of text) {
        const code = ch.codePointAt(0)!;
        if (isRtlStrong(code)) return "rtl";
        if (isLtrStrong(code)) return "ltr";
    }
    return null;
}

// ================= 文本清洗与方向检测 =================

const STACK_PREFIX_RE = /^\(stack(?::x)?\)[ \t]?/;
const ALERT_MARKER_LINE_RE =
    /^[ \t]*\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*$/i;
const INLINE_MATH_RE = /\$[^$\n]+\$/g;
const DISPLAY_MATH_RE = /\$\$[\s\S]*?\$\$/g;

function resolveTextblockDirection(node: ProseMirrorNode): "ltr" | "rtl" | null {
    const segments: Array<{ text: string; skip: boolean }> = [];

    node.descendants((child) => {
        if (!child.isText) return true;
        const text = child.text ?? "";
        if (!text) return true;

        const marks = child.marks ?? [];
        const isInlineCode = marks.some(
            (m) =>
                m.type.name === "inlineCode" ||
                m.type.name === "code_inline" ||
                m.type.name === "code",
        );

        segments.push({ text, skip: isInlineCode });
        return true;
    });

    if (segments.length === 0) return null;

    let combined = "";
    for (const seg of segments) {
        combined += seg.skip ? " ".repeat(seg.text.length) : seg.text;
    }

    // 跳过 Stack 前缀
    const stackMatch = combined.match(STACK_PREFIX_RE);
    if (stackMatch) {
        combined =
            " ".repeat(stackMatch[0].length) + combined.slice(stackMatch[0].length);
    }

    // 跳过 Alert 标记行（整段就是标记，或首行是标记）
    const firstLine = combined.split(/\r?\n/, 1)[0].trim();
    if (ALERT_MARKER_LINE_RE.test(firstLine)) {
        if (combined.trim() === firstLine) return null;
        combined =
            " ".repeat(firstLine.length) + combined.slice(firstLine.length);
    }

    // 跳过公式
    combined = combined.replace(DISPLAY_MATH_RE, (m) => " ".repeat(m.length));
    combined = combined.replace(INLINE_MATH_RE, (m) => " ".repeat(m.length));

    return firstStrongDir(combined);
}

function resolveListDirection(listNode: ProseMirrorNode): "ltr" | "rtl" {
    const firstItem = listNode.firstChild;
    if (!firstItem) return "ltr";

    let found: "ltr" | "rtl" | null = null;
    firstItem.descendants((child) => {
        if (found !== null) return false;
        if (child.type.name === "paragraph" || child.type.name === "heading") {
            const dir = resolveTextblockDirection(child);
            if (dir !== null) {
                found = dir;
                return false;
            }
        }
        return true;
    });

    return found ?? "ltr";
}

function resolveBlockquoteDirection(blockquoteNode: ProseMirrorNode): "ltr" | "rtl" {
    let startIndex = 0;
    const firstChild = blockquoteNode.firstChild;
    if (firstChild && firstChild.isTextblock) {
        const text = firstChild.textContent ?? "";
        const firstLine = text.split(/\r?\n/, 1)[0].trim();
        if (ALERT_MARKER_LINE_RE.test(firstLine)) {
            startIndex = 1;
        }
    }

    for (let i = startIndex; i < blockquoteNode.childCount; i++) {
        const child = blockquoteNode.child(i);
        if (child.isTextblock) {
            const dir = resolveTextblockDirection(child);
            if (dir !== null) return dir;
        } else if (
            child.type.name === "bullet_list" ||
            child.type.name === "ordered_list"
        ) {
            return resolveListDirection(child);
        }
    }

    return "ltr";
}

function isAlertMarkerParagraph(node: ProseMirrorNode): boolean {
    if (!node.isTextblock) return false;
    const text = node.textContent ?? "";
    const firstLine = text.split(/\r?\n/, 1)[0].trim();
    return ALERT_MARKER_LINE_RE.test(firstLine);
}

function isFootnoteDefinitionNode(node: ProseMirrorNode): boolean {
    const name = node.type.name;
    return (
        name === "dl" ||
        name === "footnote_definition" ||
        name === "footnoteDefinition"
    );
}

function resolveFootnoteGroupDirection(doc: ProseMirrorNode): "ltr" | "rtl" {
    let result: "ltr" | "rtl" | null = null;
    doc.descendants((node) => {
        if (result !== null) return false;
        if (!isFootnoteDefinitionNode(node)) return true;

        node.descendants((child) => {
            if (result !== null) return false;
            if (child.type.name === "dt") return false;
            if (child.isTextblock) {
                const dir = resolveTextblockDirection(child);
                if (dir !== null) {
                    result = dir;
                    return false;
                }
            }
            return true;
        });
        return false;
    });
    return result ?? "ltr";
}

// ================= 插件 =================

export function createRtlDirectionPlugin() {
    return $prose(
        () =>
            new Plugin({
                key: rtlDirectionPluginKey,
                props: {
                    decorations(state) {
                        const decos: Decoration[] = [];
                        const { doc } = state;
                        let lastDir: "ltr" | "rtl" = "ltr";
                        const footnoteGroupDir = resolveFootnoteGroupDirection(doc);

                        doc.descendants((node, pos) => {
                            const name = node.type.name;

                            if (isFootnoteDefinitionNode(node)) {
                                decos.push(
                                    Decoration.node(pos, pos + node.nodeSize, {
                                        dir: footnoteGroupDir,
                                    }),
                                );
                                return true;
                            }

                            if (
                                name === "bullet_list" ||
                                name === "ordered_list"
                            ) {
                                const dir = resolveListDirection(node);
                                decos.push(
                                    Decoration.node(pos, pos + node.nodeSize, {
                                        dir,
                                    }),
                                );
                                lastDir = dir;
                                return false; // 不深入，内部段落继承列表方向
                            }

                            if (name === "blockquote") {
                                const dir = resolveBlockquoteDirection(node);
                                decos.push(
                                    Decoration.node(pos, pos + node.nodeSize, {
                                        dir,
                                    }),
                                );
                                lastDir = dir;
                                return true; // 深入，内部段落独立处理
                            }

                            if (name === "code_block") {
                                lastDir = "ltr";
                                return false;
                            }

                            if (name === "paragraph" || name === "heading") {
                                if (isAlertMarkerParagraph(node)) {
                                    decos.push(
                                        Decoration.node(
                                            pos,
                                            pos + node.nodeSize,
                                            { dir: "ltr" },
                                        ),
                                    );
                                    return false;
                                }

                                const dir = resolveTextblockDirection(node);
                                if (dir === null) {
                                    // 空段落继承前一个块方向
                                    decos.push(
                                        Decoration.node(
                                            pos,
                                            pos + node.nodeSize,
                                            { dir: lastDir },
                                        ),
                                    );
                                } else {
                                    decos.push(
                                        Decoration.node(
                                            pos,
                                            pos + node.nodeSize,
                                            { dir },
                                        ),
                                    );
                                    lastDir = dir;
                                }
                                return false;
                            }

                            return true;
                        });

                        return DecorationSet.create(doc, decos);
                    },
                },
            }),
    );
}
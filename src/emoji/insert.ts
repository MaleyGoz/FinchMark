/* src/emoji/insert.ts — Emoji 光标处插入、空格与标点衔接及历史记录 */

import { recordRecentEmoji } from "./store";

/**
 * 编辑器选区与上下文信息（与具体编辑器实现解耦）
 */
export interface EmojiInsertContext {
    /** 当前文档或段落文本 */
    text: string;
    /** 选区起始偏移 */
    selectionStart: number;
    /** 选区结束偏移 */
    selectionEnd: number;
    /** 可视化当前块中光标/选区前的纯文本 */
    beforeText?: string;
    /** 可视化当前块中光标/选区后的纯文本 */
    afterText?: string;
    /** 中文与 Emoji 之间是否增加空格（默认 true） */
    spaceAroundChinese?: boolean;
    /** 英文/数字与 Emoji 之间是否增加空格（默认 true） */
    spaceAroundLatin?: boolean;
    /** 是否记录到最近使用（默认 true） */
    recordHistory?: boolean;
}
/**
 * 插入计算结果
 */
export interface EmojiInsertResult {
    /** 实际插入位置偏移（有选区时落在选区末尾，绝不覆盖被选中文字） */
    insertAt: number;
    /** 最终插入的文本片段（含必要的衔接空格） */
    insertText: string;
    /** 插入后的完整文本 */
    nextText: string;
    /** 插入后折叠到 Emoji 末尾的光标位置 */
    nextCursor: number;
}

/**
 * 通用文本容器写入接口（用于对接 textarea / input / 自定义编辑器适配器）
 */
export interface EmojiTextTarget {
    getValue: () => string;
    setValue: (nextValue: string, selectionStart: number, selectionEnd: number) => void;
    focus?: () => void;
}

const CJK_REGEX = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const LATIN_OR_DIGIT_REGEX = /[A-Za-z0-9_]/;
const WHITESPACE_REGEX = /\s/u;
const OPENING_PUNCT_REGEX = /[([{"“‘「『《【〈]/u;
const CLOSING_PUNCT_REGEX = /[)\]}”’」』》】〉、，。！？；：.,!?;:]/u;

function isChineseChar(ch: string): boolean {
    return Boolean(ch) && CJK_REGEX.test(ch);
}

function isLatinOrDigitChar(ch: string): boolean {
    return Boolean(ch) && LATIN_OR_DIGIT_REGEX.test(ch);
}

function isWhitespaceChar(ch: string): boolean {
    return Boolean(ch) && WHITESPACE_REGEX.test(ch);
}

function getPrevChar(text: string, index: number): string {
    if (index <= 0) return "";
    const chars = Array.from(text.slice(0, index));
    return chars[chars.length - 1] ?? "";
}

function getNextChar(text: string, index: number): string {
    if (index >= text.length) return "";
    const chars = Array.from(text.slice(index));
    return chars[0] ?? "";
}

/**
 * 计算在光标/选区末尾插入 Emoji 的文本与衔接空格（绝不覆盖被选中文字）
 */
export function buildEmojiInsertion(emoji: string, context: EmojiInsertContext): EmojiInsertResult {
    const cleanEmoji = emoji.trim();
    const { text } = context;
    const start = Math.max(0, Math.min(context.selectionStart, text.length));
    const end = Math.max(start, Math.min(context.selectionEnd, text.length));

    // 无论是否有选区，均锚定在 end 处插入，保证不覆盖被选中的文字
    const insertAt = end;
    const spaceAroundChinese = context.spaceAroundChinese ?? true;
    const spaceAroundLatin = context.spaceAroundLatin ?? true;

    const prevChar = getPrevChar(text, insertAt);
    const nextChar = getNextChar(text, insertAt);

    let prefixSpace = "";
    let suffixSpace = "";

    // 左侧衔接：前一个字符非空白、非开括号，且为中文或英文/数字时补一个空格
    if (prevChar && !isWhitespaceChar(prevChar) && !OPENING_PUNCT_REGEX.test(prevChar)) {
        if (
            (spaceAroundChinese && isChineseChar(prevChar)) ||
            (spaceAroundLatin && isLatinOrDigitChar(prevChar))
        ) {
            prefixSpace = " ";
        }
    }

    // 右侧衔接：后一个字符非空白、非闭括号/标点，且为中文或英文/数字时补一个空格
    if (nextChar && !isWhitespaceChar(nextChar) && !CLOSING_PUNCT_REGEX.test(nextChar)) {
        if (
            (spaceAroundChinese && isChineseChar(nextChar)) ||
            (spaceAroundLatin && isLatinOrDigitChar(nextChar))
        ) {
            suffixSpace = " ";
        }
    }

    const insertText = `${prefixSpace}${cleanEmoji}${suffixSpace}`;
    const nextText = `${text.slice(0, insertAt)}${insertText}${text.slice(insertAt)}`;
    const nextCursor = insertAt + insertText.length;

    return {
        insertAt,
        insertText,
        nextText,
        nextCursor,
    };
}

/**
 * 执行 Emoji 插入并更新最近使用记录
 */
export function insertEmoji(
    emoji: string,
    context: EmojiInsertContext,
    target?: EmojiTextTarget,
): EmojiInsertResult {
    const result = buildEmojiInsertion(emoji, context);

    if (target) {
        target.setValue(result.nextText, result.nextCursor, result.nextCursor);
        target.focus?.();
    }

    if (context.recordHistory !== false && result.insertText.trim().length > 0) {
        recordRecentEmoji(emoji);
    }

    return result;
}
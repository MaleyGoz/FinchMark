// src/stores/wordStats.ts — 编辑器字词统计、混排求和与标签刷新接口（单文件收敛）

import { isBlankMarkdown } from "../markdown";

export interface DocumentStats {
    /** 总字符数（不含空白字符，所有语言统一口径） */
    charCount: number;
    /** 字/词总数（中日韩等单字文字按字累加 + 空格分词语言按词累加，底部状态栏与阅读时间均以此为准） */
    wordCount: number;
    /** 块数 */
    blocks: number;
    /** 行数 */
    lines: number;
    /** 预计阅读时间（分钟，向上取整，最少 1 分钟；空文档为 0） */
    readingTime: number;
}

export type StatsUnitBaseKey = "char" | "word" | "block" | "line" | "hour" | "minute";

/**
 * 根据数量返回对应的 i18n 键名（n === 1 返回单数 key，其余含 0 返回复数 key）
 * 配合语言文件里的 statusBar.{char|chars, word|words, block|blocks, line|lines, hour|hours, minute|minutes} 使用
 */
export function pickUnitKey(baseKey: StatsUnitBaseKey, n: number): string {
    return n === 1 ? baseKey : `${baseKey}s`;
}

/**
 * 格式化预计阅读时长（依赖外部传入的 i18n 翻译函数 t，对应 statusBar.hour / hours / minute / minutes）：
 * - 小于 60 分钟：显示 `x 分钟` / `x minutes`
 * - 刚好整数小时（60 的整数倍）：只显示 `x 小时` / `x hours`
 * - 大于 60 分钟且非整数倍：显示 `x 小时 y 分钟` / `x hours y minutes`
 */
export function formatReadingDuration(
    totalMinutes: number,
    t: (key: string) => string,
): string {
    const mins = Math.max(0, Math.floor(totalMinutes));
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;

    if (hours === 0) {
        const mUnit = t(`statusBar.${pickUnitKey("minute", remMins)}`);
        return `${remMins} ${mUnit}`;
    }

    const hUnit = t(`statusBar.${pickUnitKey("hour", hours)}`);
    if (remMins === 0) {
        return `${hours} ${hUnit}`;
    }

    const mUnit = t(`statusBar.${pickUnitKey("minute", remMins)}`);
    return `${hours} ${hUnit} ${remMins} ${mUnit}`;
}

// ================= 轻量文本清洗与统计计算 =================

/** 剥离常见 Markdown 标记，保留可视化可见文本 */
function extractVisibleText(markdown: string): string {
    if (!markdown) return "";

    return markdown
        .replace(/```[^\n]*\n([\s\S]*?)```/g, "$1")
        .replace(/`([^`\n]+)`/g, "$1")
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/^\s{0,3}(?:#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/gm, "")
        .replace(/(\*\*|__|\*|_|~~)/g, "")
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, "");
}

/** 统计“字符”数量（不含空白字符，所有语言统一口径） */
function countVisibleChars(visibleText: string): number {
    const compacted = visibleText.replace(/\s+/g, "");
    return Array.from(compacted).length;
}

/**
 * 统计“字/词”混排总数（符合人类直觉的跨语言求和）：
 * - 中日韩、泰文、老挝文、高棉文、缅甸文等无空格分隔文字：按单字逐个累加
 * - 英文、拉丁语系、西里尔语系、阿拉伯语系及数字（含内部连字符/撇号如 well-known、don't）：按整词累加
 */
function countMixedWords(visibleText: string): number {
    const trimmed = visibleText.trim();
    if (!trimmed) return 0;

    // 匹配规则：
    // 分支 1：无空格连续书写的表意/音节文字单字（CJK 汉字、日文假名、韩文音节、泰文等）
    // 分支 2：其余字母/数字构成的连续词元（允许单词内部包含 - 或 ' ’）
    const tokenRegex =
        /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]|[^\s\p{P}\p{S}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]+(?:[-'’][^\s\p{P}\p{S}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]+)*/gu;

    const matches = trimmed.match(tokenRegex);
    return matches ? matches.length : 0;
}

/** 统计块数（按空行分隔的非空块计算，空文档返回 0） */
function countBlocks(markdown: string): number {
    if (isBlankMarkdown(markdown)) return 0;
    const normalized = markdown.replace(/\r\n?/g, "\n").trim();
    if (!normalized) return 0;
    return normalized.split(/\n\s*\n+/).filter((b) => b.trim().length > 0).length;
}

/** 统计行数（完全为空返回 0） */
function countLines(markdown: string): number {
    if (!markdown) return 0;
    return markdown.replace(/\r\n?/g, "\n").split("\n").length;
}

/** 计算预计阅读时间（分钟，统一按每分钟 250 字/词估算，最少 1 分钟；空文档为 0） */
function estimateReadingTime(wordCount: number): number {
    if (wordCount <= 0) return 0;
    return Math.max(1, Math.ceil(wordCount / 250));
}

export function computeDocumentStats(content: string): DocumentStats {
    const visibleText = extractVisibleText(content ?? "");
    const charCount = countVisibleChars(visibleText);
    const wordCount = countMixedWords(visibleText);
    const blocks = countBlocks(content ?? "");
    const lines = countLines(content ?? "");
    const readingTime = estimateReadingTime(wordCount);

    return {
        charCount,
        wordCount,
        blocks,
        lines,
        readingTime,
    };
}

// ================= 标签级统计缓存与刷新接口 =================

const tabStatsMap = new Map<string, DocumentStats>();

/** 刷新并缓存指定标签的统计数据 */
export function refreshTabStats(
    tabId: string,
    content: string,
): DocumentStats {
    const stats = computeDocumentStats(content);
    tabStatsMap.set(tabId, stats);
    return stats;
}

/** 获取指定标签已缓存的统计数据（未缓存时按空内容返回） */
export function getTabStats(tabId: string | null | undefined): DocumentStats {
    if (!tabId) {
        return computeDocumentStats("");
    }
    return tabStatsMap.get(tabId) ?? computeDocumentStats("");
}

/** 关闭标签时清理对应统计缓存 */
export function clearTabStats(tabId: string): void {
    tabStatsMap.delete(tabId);
}
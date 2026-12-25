/* src/emoji/recommend.ts — 基于可视化光标上下文与角色数据的 Emoji 智能推荐 */

import { emojiData, type EmojiLanguageData } from "./data";
import { scoreEmojiEntry, splitSearchTerms } from "./search";
import type { EmojiRoleId } from "./categories";
import {
    selectedRoleId,
    weightedRecentEmojis,
} from "./store";

export const MAX_RECOMMEND_COUNT = 8;
export const MAX_CONTEXT_CHARS = 60;

export interface EmojiRecommendContext {
    /** 当前文档或段落文本 */
    text?: string;
    /** 光标位置偏移（兼容旧调用方） */
    cursorOffset?: number;
    /** 选区起始偏移 */
    selectionStart?: number;
    /** 选区结束偏移 */
    selectionEnd?: number;
    /** 可视化当前块中光标/选区前的纯文本 */
    beforeText?: string;
    /** 可视化当前块中光标/选区后的纯文本 */
    afterText?: string;
    /** 显式传入的上下文片段（优先级高于自动提取） */
    contextText?: string;
    /** 当前角色 ID */
    roleId?: EmojiRoleId;
    /** 目标语言代码 */
    locale?: string;
}

export interface EmojiRecommendationItem {
    emoji: string;
    name: string;
    score: number;
    source: "context-before" | "context-after" | "role-recent";
}

export interface ExtractedVisualContext {
    before: string;
    after: string;
}

/**
 * 提取可视化上下文中的光标前文本与光标后文本
 */
export function extractVisualContextParts(
    context?: EmojiRecommendContext | null,
): ExtractedVisualContext {
    if (!context) return { before: "", after: "" };

    // 1. 清洗 Markdown 符号（图片、链接、粗体等），只保留纯文本，防止正则卡死
    const stripMarkdown = (text: string) => {
        return text
            .replace(/!\[.*?\]\(.*?\)/g, " ") // 去掉图片
            .replace(/\[(.*?)\]\(.*?\)/g, "$1") // 链接只留文字
            .replace(/[*_~`>#+=|-]/g, " ") // 去掉常见 markdown 标记
            .replace(/\s+/g, " ") // 压缩空白
            .trim();
    };

    let beforeRaw = "";
    let afterRaw = "";

    if (typeof context.beforeText === "string" || typeof context.afterText === "string") {
        beforeRaw = stripMarkdown(context.beforeText ?? "");
        afterRaw = stripMarkdown(context.afterText ?? "");
    } else {
        const fullText = context.text ?? context.contextText ?? "";
        if (!fullText) return { before: "", after: "" };

        // 极端防护：如果传入一整篇几十万的文档，取光标附近的一小段即可，防止卡顿
        const fallbackPos = context.cursorOffset ?? fullText.length;
        const start = Math.max(0, Math.min(context.selectionStart ?? fallbackPos, fullText.length));
        const end = Math.max(start, Math.min(context.selectionEnd ?? context.cursorOffset ?? start, fullText.length));

        // 只在光标附近截取，避免正则去跑几十万字
        const sliceStart = Math.max(0, start - 200);
        const sliceEnd = Math.min(fullText.length, end + 200);
        const snippet = fullText.slice(sliceStart, sliceEnd);

        const beforeSlice = stripMarkdown(fullText.slice(Math.max(0, start - 100), start));
        const afterSlice = stripMarkdown(fullText.slice(end, Math.min(fullText.length, end + 100)));

        beforeRaw = beforeSlice;
        afterRaw = afterSlice;
    }

    // 2. 最终截取限制（防止超长字符串往下传）
    return {
        before: Array.from(beforeRaw).slice(-MAX_CONTEXT_CHARS).join(""),
        after: Array.from(afterRaw).slice(0, MAX_CONTEXT_CHARS).join(""),
    };
}

/**
 * 兼容旧导出的摘要提取函数
 */
export function extractContextSnippet(
    context?: EmojiRecommendContext | null,
    maxChars = MAX_CONTEXT_CHARS,
): string {
    const { before, after } = extractVisualContextParts(context);
    const combined = `${before} ${after}`.trim();
    if (!combined) return "";
    return Array.from(combined).slice(-maxChars).join("");
}

function resolveDict(_locale?: string): EmojiLanguageData {
    // 全量合并所有语言的数据集
    const merged: EmojiLanguageData = {};
    for (const lang of Object.keys(emojiData)) {
        const dict = emojiData[lang];
        for (const emoji of Object.keys(dict)) {
            if (!merged[emoji]) {
                merged[emoji] = [...dict[emoji]]; // 复制当前语言的词条
            } else {
                // 如果该 emoji 在其它语言里也有，合并关键词（去重）
                const existing = new Set(merged[emoji]);
                for (const kw of dict[emoji]) {
                    if (!existing.has(kw)) {
                        merged[emoji].push(kw);
                        existing.add(kw);
                    }
                }
            }
        }
    }
    return merged;
}

/**
 * 将单侧文本拆分为“越靠近光标越靠前”的候选词条（保留顺序与近光标优先级）
 * @param sideText 文本片段
 * @param direction "before" 表示文本末尾最靠近光标；"after" 表示文本开头最靠近光标
 */
function buildProximityTerms(sideText: string, direction: "before" | "after"): string[] {
    // 1. 只保留全语种字母、数字和空格
    const rawText = sideText.replace(/[^\p{L}\p{N}\s]/gu, " ");
    const cleaned = rawText.trim();
    if (!cleaned) return [];

    // 2. 停用词过滤（过滤全球常见的无意义高频虚词）
    const STOP_WORDS = new Set([
        "的", "了", "在", "是", "和", "就", "不", "有", "这", "那", "也", "很", "到", "说", "要", "于", "具", "及",
        "the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "to", "of", "in", "on", "at", "for", "with", "by", "it", "this", "that"
    ]);

    const baseTokens = splitSearchTerms(cleaned);
    const orderedTokens = direction === "before" ? [...baseTokens].reverse() : baseTokens;

    const result: string[] = [];
    const seen = new Set<string>();

    const pushTerm = (raw: string) => {
        const term = raw.trim().toLowerCase();
        if (!term || seen.has(term) || STOP_WORDS.has(term)) return;

        // 性能优化：一旦凑够 12 个有效词，立刻中断后续所有匹配计算
        if (result.length >= 12) return;

        seen.add(term);
        result.push(term);
    };

    for (let t = 0; t < orderedTokens.length; t++) {
        if (result.length >= 12) break;

        const token = orderedTokens[t];
        // 英文/数字词直接加入
        if (/^[a-z0-9_+-]+$/i.test(token)) {
            pushTerm(token);
            continue;
        }

        // 提取任何 Unicode 文字片段（兼容中文、日文、韩文、俄文等）
        const textRuns = token.match(/[\p{L}\p{M}]+/gu) ?? [];
        const runs = direction === "before" ? [...textRuns].reverse() : textRuns;

        for (let r = 0; r < runs.length; r++) {
            if (result.length >= 12) break;

            const run = runs[r];
            const chars = Array.from(run);

            // 过滤单字（单字噪音太大），但只要连续文字超过1个字，就生成双字词
            if (chars.length < 2) continue;

            if (direction === "before") {
                // 靠近光标末尾优先
                for (let i = chars.length - 1; i >= 1; i--) {
                    pushTerm(`${chars[i - 1]}${chars[i]}`);
                    if (result.length >= 12) break;
                }
            } else {
                // 靠近光标开头优先
                for (let i = 0; i < chars.length - 1; i++) {
                    pushTerm(`${chars[i]}${chars[i + 1]}`);
                    if (result.length >= 12) break;
                }
            }
        }
    }

    return result;
}

/**
 * 按词条顺序依次匹配最相关的 Emoji，保持先后顺序与近光标优先级
 */
function collectOrderedMatchesForTerms(
    terms: readonly string[],
    dict: EmojiLanguageData,
    source: "context-before" | "context-after",
    alreadyPicked: Set<string>,
    maxPick: number,
): EmojiRecommendationItem[] {
    if (terms.length === 0 || maxPick <= 0) return [];

    const allKeys = Object.keys(dict);
    const candidates: { emoji: string; name: string; score: number }[] = [];

    // 遍历所有词，把能匹配到的所有 Emoji 全部收集起来
    for (let termIdx = 0; termIdx < terms.length; termIdx++) {
        const term = terms[termIdx];

        for (const emoji of allKeys) {
            if (alreadyPicked.has(emoji)) continue;
            const { score, name } = scoreEmojiEntry(emoji, [term], dict);
            if (score <= 0) continue;

            // 近光标词条权重略高于更远词条
            const proximityBonus = Math.max(0.5, 1 - termIdx * 0.06);
            const weightedScore = Number((score * proximityBonus).toFixed(2));

            candidates.push({ emoji, name, score: weightedScore });
        }
    }

    // 根据分数从高到低排序，分数只用于排序
    candidates.sort((a, b) => b.score - a.score);

    const picked: EmojiRecommendationItem[] = [];

    // 取分数最高的，只要没超过 maxPick 限制就继续拿
    for (const match of candidates) {
        if (picked.length >= maxPick) break;
        if (alreadyPicked.has(match.emoji)) continue;

        alreadyPicked.add(match.emoji);
        picked.push({
            emoji: match.emoji,
            name: match.name,
            score: match.score,
            source,
        });
    }

    return picked;
}

/**
 * 生成最多 8 个推荐 Emoji：
 * 1. 先看光标前文字（近光标优先，保留先后顺序）
 * 2. 再看光标后文字（近光标优先，保留先后顺序）
 */
export function recommendEmojis(
    context?: EmojiRecommendContext | null,
    limit = MAX_RECOMMEND_COUNT,
): EmojiRecommendationItem[] {
    const safeLimit = Math.max(0, Math.min(limit, MAX_RECOMMEND_COUNT));
    if (safeLimit === 0) return [];

    const dict = resolveDict(context?.locale);
    const { before, after } = extractVisualContextParts(context);

    const pickedSet = new Set<string>();
    const recommendations: EmojiRecommendationItem[] = [];

    // 1. 光标前优先（最多占 5 个）
    const beforeTerms = buildProximityTerms(before, "before");
    const beforeItems = collectOrderedMatchesForTerms(
        beforeTerms,
        dict,
        "context-before",
        pickedSet,
        Math.min(safeLimit, 5),
    );
    recommendations.push(...beforeItems);

    // 2. 光标后次之
    if (recommendations.length < safeLimit) {
        const afterTerms = buildProximityTerms(after, "after");
        const afterItems = collectOrderedMatchesForTerms(
            afterTerms,
            dict,
            "context-after",
            pickedSet,
            safeLimit - recommendations.length,
        );
        recommendations.push(...afterItems);
    }

    // 彻底移除 recent 兜底！找不到就直接返回空，保持推荐纯净
    return recommendations.slice(0, safeLimit);
}
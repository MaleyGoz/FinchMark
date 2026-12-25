/* src/emoji/search.ts — Emoji 全库关键词搜索与打分 */

import { emojiData, emojiLanguages, type EmojiLanguageData } from "./data";

export interface EmojiSearchMatch {
    /** Emoji 字符 */
    emoji: string;
    /** 该语言下的标准名称（关键词数组首位） */
    name: string;
    /** 该语言下的完整关键词列表 */
    keywords: readonly string[];
    /** 命中得分（越高越相关） */
    score: number;
    /** 实际命中的语言代码 */
    locale: string;
}

export interface EmojiSearchOptions {
    /** 目标语言代码，例如 "zh-CN"、"en-US" */
    locale?: string;
    /** 最大返回数量（不传则返回全部匹配项） */
    limit?: number;
    /** 最低得分阈值，默认 1 */
    minScore?: number;
}

function resolveLanguageDatasets(preferredLocale?: string): Array<{ locale: string; dict: EmojiLanguageData }> {
    const orderedLocales: string[] = [];
    const pushUnique = (loc?: string) => {
        if (loc && emojiData[loc] && !orderedLocales.includes(loc)) {
            orderedLocales.push(loc);
        }
    };

    pushUnique(preferredLocale);
    pushUnique("zh-CN");
    pushUnique("en-US");
    for (const loc of emojiLanguages) {
        pushUnique(loc);
    }

    return orderedLocales.map((locale) => ({
        locale,
        dict: emojiData[locale],
    }));
}

function normalizeQuery(text: string): string {
    return text.trim().toLowerCase();
}

export function splitSearchTerms(query: string): string[] {
    return query
        .split(/[\s,，、/|]+/u)
        .map((part) => normalizeQuery(part))
        .filter((part) => part.length > 0);
}

/**
 * 计算单个词条（term）在某个 Emoji 的关键词数组中的得分
 */
export function scoreKeywordList(term: string, keywords: readonly string[]): number {
    if (!term || keywords.length === 0) {
        return 0;
    }

    let bestScore = 0;

    for (let i = 0; i < keywords.length; i += 1) {
        const rawKw = keywords[i];
        if (!rawKw) continue;
        const kw = rawKw.toLowerCase();
        const isPrimaryName = i === 0;
        const positionFactor = isPrimaryName ? 1 : Math.max(0.35, 1 - (i - 1) * 0.08);

        let tokenScore = 0;
        if (kw === term) {
            // 完全相等永远是最高分
            tokenScore = isPrimaryName ? 100 : 72;
        } else if (kw.startsWith(term)) {
            // 以词开头：如果 term 是英文，这符合英文构词法；如果是中文，开头往往意味着增加修饰（如“图片记录”），相关性有衰减
            const isCJK = /[\u4e00-\u9fa5]/.test(term);
            tokenScore = isPrimaryName
                ? (isCJK ? 75 : 82)
                : (isCJK ? 50 : 56);
        } else if (kw.endsWith(term)) {
            // 以词结尾：中文里“装框图片”是核心词“图片”加上修饰，语义极强
            const isCJK = /[\u4e00-\u9fa5]/.test(term);
            tokenScore = isPrimaryName
                ? (isCJK ? 85 : 70)
                : (isCJK ? 62 : 48);
        } else if (kw.includes(term)) {
            // 只是包含
            tokenScore = isPrimaryName ? 55 : 38;
        }

        if (tokenScore > 0) {
            const finalScore = tokenScore * positionFactor;
            if (finalScore > bestScore) {
                bestScore = finalScore;
            }
        }
    }

    return bestScore;
}

/**
 * 在指定语言词典中，为单个 Emoji 计算多词查询得分
 */
export function scoreEmojiEntry(
    emoji: string,
    terms: readonly string[],
    dict: EmojiLanguageData,
): { score: number; name: string; keywords: readonly string[] } {
    const keywords = dict[emoji] ?? [];
    const name = keywords[0] ?? emoji;

    if (terms.length === 0) {
        return { score: 0, name, keywords };
    }

    let totalScore = 0;
    let matchedTerms = 0;

    for (const term of terms) {
        if (emoji === term) {
            totalScore += 120;
            matchedTerms += 1;
            continue;
        }
        const s = scoreKeywordList(term, keywords);
        if (s > 0) {
            totalScore += s;
            matchedTerms += 1;
        }
    }

    if (matchedTerms === 0) {
        return { score: 0, name, keywords };
    }

    // 多词查询时，覆盖更多查询词给予额外加成
    if (terms.length > 1 && matchedTerms === terms.length) {
        totalScore *= 1.25;
    }

    return {
        score: Number(totalScore.toFixed(2)),
        name,
        keywords,
    };
}

/**
 * 全库搜索 Emoji（不受当前角色限制）
 */
export function searchEmojis(query: string, options: EmojiSearchOptions = {}): EmojiSearchMatch[] {
    const terms = splitSearchTerms(query);
    if (terms.length === 0) {
        return [];
    }

    const minScore = options.minScore ?? 1;
    const candidates = resolveLanguageDatasets(options.locale);
    if (candidates.length === 0) {
        return [];
    }

    // 收集全库所有出现过的 Emoji 键
    const allEmojiKeys = new Set<string>();
    for (const { dict } of candidates) {
        for (const key of Object.keys(dict)) {
            allEmojiKeys.add(key);
        }
    }

    const results: EmojiSearchMatch[] = [];

    for (const emoji of allEmojiKeys) {
        let chosen: EmojiSearchMatch | null = null;

        for (const { locale, dict } of candidates) {
            if (!(emoji in dict)) continue;
            const { score, name, keywords } = scoreEmojiEntry(emoji, terms, dict);
            if (score >= minScore) {
                chosen = {
                    emoji,
                    name,
                    keywords,
                    score,
                    locale,
                };
                break;
            }
        }

        if (chosen) {
            results.push(chosen);
        }
    }

    results.sort((a, b) => {
        if (b.score !== a.score) {
            return b.score - a.score;
        }
        return a.name.localeCompare(b.name);
    });

    if (typeof options.limit === "number" && options.limit >= 0) {
        return results.slice(0, options.limit);
    }

    return results;
}

/**
 * 获取单个 Emoji 在指定语言下的展示名称（未命中时回退至默认语言或字符本身）
 */
export function getEmojiDisplayName(emoji: string, locale?: string): string {
    const candidates = resolveLanguageDatasets(locale);
    for (const { dict } of candidates) {
        const list = dict[emoji];
        if (list && list.length > 0 && list[0]) {
            return list[0];
        }
    }
    return emoji;
}
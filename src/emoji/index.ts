/* src/emoji/index.ts — Emoji 模块统一出口 */

export { emojiRoles, type EmojiRoleId } from "./categories";

export {
    emojiData,
    emojiLanguages,
    type EmojiLanguageData,
} from "./data";

export {
    selectedRoleId,
    weightedRecentEmojis,
    recentEmojiChars,
    setEmojiRole,
    recordRecentEmoji,
    clearRecentEmojis,
    type RecentEmojiRecord,
    type WeightedRecentEmoji,
} from "./store";

export {
    searchEmojis,
    getEmojiDisplayName,
    splitSearchTerms,
    scoreKeywordList,
    scoreEmojiEntry,
    type EmojiSearchMatch,
    type EmojiSearchOptions,
} from "./search";

export {
    recommendEmojis,
    extractContextSnippet,
    MAX_RECOMMEND_COUNT,
    type EmojiRecommendContext,
    type EmojiRecommendationItem,
} from "./recommend";

export {
    buildEmojiInsertion,
    insertEmoji,
    type EmojiInsertContext,
    type EmojiInsertResult,
    type EmojiTextTarget,
} from "./insert";

export {
    default as EmojiPicker,
    type PickerAnchorRect,
} from "./EmojiPicker.vue";
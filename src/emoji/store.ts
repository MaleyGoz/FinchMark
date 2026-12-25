/* src/emoji/store.ts — Emoji 角色与最近使用状态管理 */

import { ref, computed, watch } from "vue";
import type { EmojiRoleId } from "./categories";

const STORAGE_KEY = "finchmark.emoji.store.v1";
const MAX_RECENT_COUNT = 30;
const VALID_ROLE_IDS: readonly EmojiRoleId[] = [
    "default",
    "technical",
    "business",
    "marketing",
    "education",
    "medical",
];

/**
 * 单条最近使用 Emoji 记录
 */
export interface RecentEmojiRecord {
    /** Emoji 字符 */
    emoji: string;
    /** 累计使用次数 */
    count: number;
    /** 最近一次使用时间戳（毫秒） */
    lastUsedAt: number;
    /** 顺序序号（越大越靠近期望，每次使用递增） */
    order: number;
}

/**
 * 导出给 EmojiPicker 使用的带权重记录
 */
export interface WeightedRecentEmoji extends RecentEmojiRecord {
    /** 综合权重分（用于排序） */
    weight: number;
}

interface PersistedEmojiStore {
    selectedRoleId: EmojiRoleId;
    recentList: RecentEmojiRecord[];
    sequence: number;
}

function isValidRoleId(value: unknown): value is EmojiRoleId {
    return typeof value === "string" && (VALID_ROLE_IDS as readonly string[]).includes(value);
}

function loadPersistedState(): PersistedEmojiStore {
    const fallback: PersistedEmojiStore = {
        selectedRoleId: "default",
        recentList: [],
        sequence: 0,
    };

    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return fallback;
        }

        const parsed = JSON.parse(raw) as Partial<PersistedEmojiStore>;
        const selectedRoleId = isValidRoleId(parsed.selectedRoleId)
            ? parsed.selectedRoleId
            : "default";

        const rawList = Array.isArray(parsed.recentList) ? parsed.recentList : [];
        const seen = new Set<string>();
        const recentList: RecentEmojiRecord[] = [];

        for (const item of rawList) {
            if (
                item &&
                typeof item.emoji === "string" &&
                item.emoji.length > 0 &&
                !seen.has(item.emoji)
            ) {
                seen.add(item.emoji);
                recentList.push({
                    emoji: item.emoji,
                    count: typeof item.count === "number" && item.count > 0 ? Math.floor(item.count) : 1,
                    lastUsedAt: typeof item.lastUsedAt === "number" ? item.lastUsedAt : Date.now(),
                    order: typeof item.order === "number" ? item.order : 0,
                });
            }
            if (recentList.length >= MAX_RECENT_COUNT) {
                break;
            }
        }

        const maxOrder = recentList.reduce((max, entry) => Math.max(max, entry.order), 0);
        const sequence =
            typeof parsed.sequence === "number" && parsed.sequence >= maxOrder
                ? parsed.sequence
                : maxOrder;

        return {
            selectedRoleId,
            recentList,
            sequence,
        };
    } catch {
        return fallback;
    }
}

function savePersistedState(state: PersistedEmojiStore): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        // 忽略存储配额或隐私模式异常
    }
}

/**
 * 计算单条记录的权重：
 * - 频次权重（对数平滑，避免单一高频表情永久霸榜）
 * - 顺序权重（越新使用的 order 越大，保证最新操作有明显加成）
 */
function calculateWeight(record: RecentEmojiRecord, latestOrder: number): number {
    const frequencyScore = Math.log2(record.count + 1) * 10;
    const orderGap = Math.max(0, latestOrder - record.order);
    const recencyScore = Math.max(0, 20 - orderGap * 0.65);
    return Number((frequencyScore + recencyScore).toFixed(2));
}

const initialState = loadPersistedState();

/** 当前选中的角色 ID */
export const selectedRoleId = ref<EmojiRoleId>(initialState.selectedRoleId);

/** 原始最近使用列表（按最近使用顺序排列，最多 30 个） */
const recentRecords = ref<RecentEmojiRecord[]>(initialState.recentList);

/** 递增序号，用于追踪精确使用顺序 */
let orderSequence = initialState.sequence;

/**
 * 导出给 EmojiPicker 使用的已按权重降序排列的最近 Emoji 数组（最多 30 个）
 */
export const weightedRecentEmojis = computed<WeightedRecentEmoji[]>(() => {
    const list = recentRecords.value;
    if (list.length === 0) {
        return [];
    }

    const latestOrder = list.reduce((max, item) => Math.max(max, item.order), 0);

    return list
        .map((item) => ({
            ...item,
            weight: calculateWeight(item, latestOrder),
        }))
        .sort((a, b) => {
            if (b.weight !== a.weight) {
                return b.weight - a.weight;
            }
            return b.order - a.order;
        });
});

/**
 * 纯 Emoji 字符数组（按权重排序，方便网格直接遍历）
 */
export const recentEmojiChars = computed<string[]>(() =>
    weightedRecentEmojis.value.map((item) => item.emoji),
);

/**
 * 切换当前激活的角色
 */
export function setEmojiRole(roleId: EmojiRoleId): void {
    if (!isValidRoleId(roleId)) {
        return;
    }
    selectedRoleId.value = roleId;
}

/**
 * 记录一次 Emoji 使用：
 * - 更新顺序与使用次数
 * - 移至最近列表首位
 * - 超过 30 个时裁剪最旧记录
 */
export function recordRecentEmoji(emoji: string): void {
    const trimmed = emoji.trim();
    if (!trimmed) {
        return;
    }

    const now = Date.now();
    orderSequence += 1;

    const existing = recentRecords.value.find((item) => item.emoji === trimmed);
    const updatedItem: RecentEmojiRecord = existing
        ? {
            emoji: trimmed,
            count: existing.count + 1,
            lastUsedAt: now,
            order: orderSequence,
        }
        : {
            emoji: trimmed,
            count: 1,
            lastUsedAt: now,
            order: orderSequence,
        };

    const nextList = [
        updatedItem,
        ...recentRecords.value.filter((item) => item.emoji !== trimmed),
    ].slice(0, MAX_RECENT_COUNT);

    recentRecords.value = nextList;
}

/**
 * 清空最近使用记录
 */
export function clearRecentEmojis(): void {
    recentRecords.value = [];
    orderSequence = 0;
}

watch(
    [selectedRoleId, recentRecords],
    () => {
        savePersistedState({
            selectedRoleId: selectedRoleId.value,
            recentList: recentRecords.value,
            sequence: orderSequence,
        });
    },
    { deep: true },
);
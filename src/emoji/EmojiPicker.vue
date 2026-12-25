<!-- src/emoji/EmojiPicker.vue — Emoji 选择器 UI -->

<template>
  <div
    ref="pickerRef"
    :style="floatingStyle"
    class="w-[360px] max-w-[calc(100vw-16px)] max-h-[calc(100vh-16px)] bg-white dark:bg-[#252526] border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl flex flex-col overflow-hidden select-none"
    role="dialog"
    aria-label="Emoji Picker"
  >
    <!-- 1. 顶部搜索框 -->
    <div
      class="px-2.5 py-2 border-b border-gray-200 dark:border-gray-700 shrink-0"
    >
      <div class="relative flex items-center">
        <SearchIcon
          class="absolute left-2.5 w-4 h-4 text-gray-400 pointer-events-none"
        />
        <input
          ref="searchInputRef"
          v-model="searchQuery"
          type="text"
          :placeholder="t('emoji.ui.searchPlaceholder')"
          class="w-full h-8 pl-8 pr-7 text-[13px] bg-gray-50 dark:bg-[#1e1e1e] border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:border-[#db2274] dark:focus:border-[#db2274] text-gray-700 dark:text-gray-200 transition-colors"
          @keydown.esc.stop="emit('close')"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="absolute right-1.5 w-5 h-5 flex items-center justify-center rounded text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200/60 dark:hover:bg-gray-700/60 transition-colors"
          @click="searchQuery = ''"
        >
          <ClearSearchIcon class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>

    <!-- 2. 推荐（最多 8 个） -->
    <div v-if="!isSearching" class="px-2.5 pt-3 pb-1.5 shrink-0">
      <span
        class="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block leading-tight"
      >
        {{ t("emoji.ui.recommended") }}
      </span>
      <div class="grid grid-cols-8 gap-0.5">
        <Tooltip
          v-for="item in smartRecommendations"
          :key="item.emoji"
          :content="getEmojiDisplayName(item.emoji, activeLocale)"
          placement="top"
          :delay="250"
        >
          <button
            type="button"
            class="w-full h-9 flex items-center justify-center text-[19px] leading-none rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            @click="handleSelect(item.emoji)"
          >
            {{ item.emoji }}
          </button>
        </Tooltip>
      </div>
    </div>

    <!-- 3. 最近使用（按权重排序） -->
    <div
      v-if="!isSearching && recentEmojis.length > 0"
      class="px-2.5 pt-1 pb-2 shrink-0"
    >
      <span
        class="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block leading-tight"
      >
        {{ t("emoji.ui.recently") }}
      </span>
      <div class="grid grid-cols-8 gap-0.5">
        <Tooltip
          v-for="emoji in visibleRecentEmojis"
          :key="emoji"
          :content="getEmojiDisplayName(emoji, activeLocale)"
          placement="top"
          :delay="250"
        >
          <button
            type="button"
            class="w-full h-9 flex items-center justify-center text-[19px] leading-none rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            @click="handleSelect(emoji)"
          >
            {{ emoji }}
          </button>
        </Tooltip>
      </div>
    </div>

    <!-- 4. 分类选项卡栏（放大 Tab 按钮，单行切换） -->
    <div
      v-if="!isSearching"
      role="tablist"
      class="flex items-center justify-between px-2 py-1.5 bg-gray-50/80 dark:bg-[#202022] border-y border-gray-200 dark:border-gray-700 shrink-0"
    >
      <Tooltip
        v-for="(cat, idx) in currentRoleCategories"
        :key="cat.id"
        :content="resolveCategoryLabel(cat.nameKey)"
        placement="top"
        :delay="250"
      >
        <button
          type="button"
          role="tab"
          :aria-selected="activeCategoryId === cat.id"
          class="relative w-10 h-10 flex items-center justify-center rounded-lg transition-all group"
          :class="
            activeCategoryId === cat.id
              ? 'bg-white dark:bg-gray-700 shadow-sm ring-1 ring-gray-200/70 dark:ring-gray-600/60'
              : 'hover:bg-white/70 dark:hover:bg-gray-700/40'
          "
          @click="activeCategoryId = cat.id"
        >
          <span
            class="text-[20px] leading-none grayscale transition-all duration-150"
            :class="
              activeCategoryId === cat.id
                ? 'opacity-100 scale-105'
                : 'opacity-55 group-hover:opacity-85'
            "
          >
            {{ getCategoryTabIcon(cat.emojis, idx) }}
          </span>
          <span
            v-if="activeCategoryId === cat.id"
            class="absolute bottom-1 w-4 h-0.5 bg-[#db2274] rounded-full"
          />
        </button>
      </Tooltip>
    </div>

    <!-- 5. Emoji 网格区 -->
    <div
      class="overflow-y-auto px-2.5 pt-2 pb-1.5 custom-scrollbar shrink-0"
      :style="{ height: `${gridHeight}px` }"
    >
      <template v-if="isSearching">
        <div
          v-if="searchResults.length === 0"
          class="h-full flex items-center justify-center text-xs text-gray-400"
        >
          {{ t("emoji.ui.noResults") }}
        </div>
        <div v-else class="grid grid-cols-8 gap-0.5">
          <Tooltip
            v-for="match in searchResults"
            :key="match.emoji"
            :content="getEmojiDisplayName(match.emoji, activeLocale)"
            placement="top"
            :delay="250"
          >
            <button
              type="button"
              class="w-9 h-9 flex items-center justify-center text-[19px] leading-none rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              @click="handleSelect(match.emoji)"
            >
              {{ match.emoji }}
            </button>
          </Tooltip>
        </div>
      </template>

      <template v-else>
        <div class="grid grid-cols-8 gap-0.5">
          <Tooltip
            v-for="emoji in currentCategoryEmojis"
            :key="emoji"
            :content="getEmojiDisplayName(emoji, activeLocale)"
            placement="top"
            :delay="250"
          >
            <button
              type="button"
              class="w-9 h-9 flex items-center justify-center text-[19px] leading-none rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              @click="handleSelect(emoji)"
            >
              {{ emoji }}
            </button>
          </Tooltip>
        </div>
      </template>
    </div>

    <!-- 6. 底部角色筛选入口（点击向上弹出角色菜单） -->
    <div
      class="relative px-2.5 py-2 border-t border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-[#202022] shrink-0"
    >
      <Transition name="role-pop">
        <div
          v-if="roleMenuOpen"
          class="absolute left-2 right-2 bottom-[calc(100%+6px)] z-30 bg-white dark:bg-[#2a2a2c] border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-1 max-h-[340px] overflow-y-auto custom-scrollbar"
          role="menu"
        >
          <button
            v-for="role in emojiRoles"
            :key="role.id"
            type="button"
            role="menuitemradio"
            :aria-checked="selectedRoleId === role.id"
            class="w-full px-3 py-1.5 text-left flex flex-col gap-0.5 transition-colors"
            :class="
              selectedRoleId === role.id
                ? 'bg-[#db2274]/10 text-[#db2274] dark:text-[#ff5ca1]'
                : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700/70'
            "
            @click="handleSelectRole(role.id)"
          >
            <div class="flex items-center justify-between text-xs font-medium">
              <span>{{ resolveRoleLabel(role.nameKey) }}</span>
              <CheckmarkIcon
                v-if="selectedRoleId === role.id"
                class="w-3.5 h-3.5 text-[#db2274] dark:text-[#ff5ca1] shrink-0"
              />
            </div>
            <span
              class="text-[11px] text-gray-400 dark:text-gray-400 line-clamp-1"
            >
              {{ resolveRoleDesc(role.descriptionKey) }}
            </span>
          </button>
        </div>
      </Transition>

      <button
        type="button"
        class="w-full h-8 px-2 rounded-md flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-700/60 transition-colors"
        :aria-expanded="roleMenuOpen"
        @click.stop="roleMenuOpen = !roleMenuOpen"
      >
        <span class="flex items-center gap-1.5 truncate">
          <span class="text-gray-500 dark:text-gray-400">
            {{ currentRoleLabel }}
          </span>
        </span>
        <span
          class="w-4 h-4 flex items-center justify-center text-gray-400 shrink-0"
        >
          <ChevronDownIcon v-if="roleMenuOpen" class="w-3.5 h-3.5" />
          <ChevronUpIcon v-else class="w-3.5 h-3.5" />
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  nextTick,
  type CSSProperties,
} from "vue";
import { useI18n } from "vue-i18n";
import Tooltip from "../components/widgets/Tooltip.vue";
import SearchIcon from "/src/assets/ui-icons/topbar/search.svg";
import ClearSearchIcon from "/src/assets/ui-icons/editor/closeSmall.svg";
import ChevronUpIcon from "/src/assets/ui-icons/common/chevronUp.svg";
import ChevronDownIcon from "/src/assets/ui-icons/common/chevronDown.svg";
import CheckmarkIcon from "/src/assets/ui-icons/common/checkmark.svg";

import { emojiRoles, type EmojiRoleId } from "./categories";
import {
  selectedRoleId,
  recentEmojiChars,
  setEmojiRole,
  recordRecentEmoji,
} from "./store";
import { searchEmojis, getEmojiDisplayName } from "./search";
import { recommendEmojis, MAX_RECOMMEND_COUNT } from "./recommend";
import {
  buildEmojiInsertion,
  type EmojiInsertContext,
  type EmojiInsertResult,
} from "./insert";

export interface PickerAnchorRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const props = withDefaults(
  defineProps<{
    mode?: "cursor" | "toolbar";
    anchorRect?: PickerAnchorRect | null;
    locale?: string;
    insertContext?: EmojiInsertContext | null;
    autoRecordRecent?: boolean;
  }>(),
  {
    mode: "toolbar",
    anchorRect: null,
    locale: undefined,
    insertContext: null,
    autoRecordRecent: true,
  },
);

const emit = defineEmits<{
  (e: "select", emoji: string, insertion?: EmojiInsertResult): void;
  (e: "close"): void;
}>();

const { t, locale: i18nLocale } = useI18n();

const pickerRef = ref<HTMLElement | null>(null);
const searchInputRef = ref<HTMLInputElement | null>(null);
const searchQuery = ref("");
const roleMenuOpen = ref(false);
const activeCategoryId = ref<string>("status");
const clampedPosition = ref<{ left: number; top: number } | null>(null);

const activeLocale = computed(
  () => props.locale || i18nLocale.value || "zh-CN",
);

const isSearching = computed(() => searchQuery.value.trim().length > 0);

const currentRole = computed(
  () => emojiRoles.find((r) => r.id === selectedRoleId.value) ?? emojiRoles[0],
);

const currentRoleCategories = computed(() => currentRole.value.categories);

watch(
  currentRoleCategories,
  (cats) => {
    if (!cats.some((c) => c.id === activeCategoryId.value)) {
      activeCategoryId.value = cats[0]?.id ?? "status";
    }
  },
  { immediate: true },
);

const currentCategoryEmojis = computed(() => {
  const cat =
    currentRoleCategories.value.find((c) => c.id === activeCategoryId.value) ??
    currentRoleCategories.value[0];
  return cat ? cat.emojis : [];
});

// 自适应高度：找到当前角色下 Emoji 数量最多的分类，算出需要的行数
const gridHeight = computed(() => {
  let maxEmojiCount = 0;
  for (const cat of currentRoleCategories.value) {
    if (cat.emojis.length > maxEmojiCount) {
      maxEmojiCount = cat.emojis.length;
    }
  }

  // 如果没数据，给个默认高度 (比如 3 行 = 134px)
  if (maxEmojiCount === 0) return 134;

  // 固定 8 列，计算需要多少行（向上取整）
  const rows = Math.ceil(maxEmojiCount / 8);

  // 每个按钮高 36px (w-9 h-9)，加上底部的 gap-0.5 (2px)，每行约 38px
  // 再加上容器自带的上下 padding (pt-2 pb-1.5 共 8+6=14px)
  return rows * 38 + 14;
});

const smartRecommendations = computed(() => {
  const ctx = {
    text: props.insertContext?.text,
    cursorOffset: props.insertContext?.selectionEnd,
    beforeText: props.insertContext?.beforeText,
    afterText: props.insertContext?.afterText,
    locale: activeLocale.value,
    roleId: selectedRoleId.value,
  };
  //   console.groupCollapsed("[emoji] recommend ctx");
  //   console.log("props.insertContext =", props.insertContext);
  //   console.log("recommend ctx =", ctx);
  const result = recommendEmojis(ctx, MAX_RECOMMEND_COUNT);
  //   console.log("result =", result);
  //   console.groupEnd();
  return result;
});

const recentEmojis = computed(() => recentEmojiChars.value);
const visibleRecentEmojis = computed(() => recentEmojis.value.slice(0, 8));

const searchResults = computed(() => {
  if (!isSearching.value) return [];
  return searchEmojis(searchQuery.value, {
    locale: activeLocale.value,
    limit: 64,
  });
});

function normalizeI18nKey(keyPath: string): string {
  return keyPath.startsWith("emoji.") ? keyPath : `emoji.${keyPath}`;
}

function resolveRoleLabel(nameKey: string): string {
  return t(normalizeI18nKey(nameKey));
}

function resolveRoleDesc(descKey: string): string {
  return t(normalizeI18nKey(descKey));
}

function resolveCategoryLabel(nameKey: string): string {
  return t(normalizeI18nKey(nameKey));
}

const currentRoleLabel = computed(() =>
  resolveRoleLabel(currentRole.value.nameKey),
);

const fallbackTabIcons = ["💡", "📁", "🚀", "📅", "💬", "🏠", "🌿", "🎨"];

function getCategoryTabIcon(emojis: readonly string[], index: number): string {
  return emojis[0] ?? fallbackTabIcons[index] ?? "✨";
}

function handleSelectRole(roleId: EmojiRoleId): void {
  setEmojiRole(roleId);
  roleMenuOpen.value = false;
}

function handleSelect(emoji: string): void {
  if (props.autoRecordRecent) {
    recordRecentEmoji(emoji);
  }

  let insertion: EmojiInsertResult | undefined;
  if (props.insertContext) {
    insertion = buildEmojiInsertion(emoji, {
      ...props.insertContext,
      recordHistory: false,
    });
  }

  emit("select", emoji, insertion);
}

async function updateViewportPosition(): Promise<void> {
  if (!props.anchorRect) {
    clampedPosition.value = null;
    return;
  }

  await nextTick();
  const el = pickerRef.value;
  if (!el) return;

  const margin = 8;
  const gap = 6;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = el.offsetWidth || 360;
  const height = el.offsetHeight || 380;

  let left = props.anchorRect.left;
  if (left + width > vw - margin) {
    left = vw - margin - width;
  }
  if (left < margin) {
    left = margin;
  }

  let top = props.anchorRect.bottom + gap;
  if (top + height > vh - margin) {
    const aboveTop = props.anchorRect.top - gap - height;
    top =
      aboveTop >= margin ? aboveTop : Math.max(margin, vh - margin - height);
  }
  if (top < margin) {
    top = margin;
  }

  clampedPosition.value = {
    left: Math.round(left),
    top: Math.round(top),
  };
}

const floatingStyle = computed<CSSProperties>(() => {
  if (!clampedPosition.value) return {};
  return {
    position: "fixed",
    left: `${clampedPosition.value.left}px`,
    top: `${clampedPosition.value.top}px`,
    zIndex: 50,
  };
});

function handleOutsideClick(event: MouseEvent): void {
  const target = event.target as Node | null;
  if (!target) return;
  if (pickerRef.value && !pickerRef.value.contains(target)) {
    roleMenuOpen.value = false;
    emit("close");
  }
}

watch(
  () => props.anchorRect,
  () => {
    void updateViewportPosition();
  },
  { deep: true, immediate: true },
);

onMounted(() => {
  void nextTick(() => {
    searchInputRef.value?.focus();
    void updateViewportPosition();
  });
  window.addEventListener("resize", updateViewportPosition);
  document.addEventListener("mousedown", handleOutsideClick);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", updateViewportPosition);
  document.removeEventListener("mousedown", handleOutsideClick);
});
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 4px;
}
.dark .custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #475569;
}

.role-pop-enter-active,
.role-pop-leave-active {
  transition:
    opacity 0.14s ease,
    transform 0.14s ease;
}
.role-pop-enter-from,
.role-pop-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
</style>

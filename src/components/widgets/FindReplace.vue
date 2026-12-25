<!-- src/components/widgets/FindReplace.vue — 悬浮查找替换框 -->

<template>
  <Transition name="find-replace-fade">
    <div
      v-if="visible"
      ref="panelRef"
      class="find-replace-panel fixed z-[900] flex flex-col gap-1.5 p-1.5 rounded-lg border shadow-lg select-none bg-popover border-popover-border text-text-main"
      :style="panelStyle"
      @keydown="handlePanelKeydown"
    >
      <!-- 第一行：查找输入框 + 选项开关（Aa / ab / .*） + 上下导航 + 关闭 -->
      <div class="flex items-center gap-1.5">
        <div
          class="flex items-center h-7 px-1.5 rounded border transition-colors bg-editor-bg border-subtle-border focus-within:border-primary"
        >
          <input
            ref="findInputRef"
            v-model="queryText"
            type="text"
            class="w-44 bg-transparent text-xs text-text-main placeholder:text-text-muted focus:outline-none pr-1"
            :placeholder="`${$t('editor.find')} (${getShortcutLabel('open-find')})`"
            @input="emitSearchState"
          />

          <div class="flex items-center gap-0.5 shrink-0">
            <!-- 区分大小写 Aa -->
            <Tooltip :content="$t('editor.matchCase')" placement="bottom">
              <button
                type="button"
                class="find-replace-icon-button w-6 h-6 rounded flex items-center justify-center transition-colors"
                :class="
                  caseSensitive
                    ? 'is-active bg-primary/10 text-primary font-medium'
                    : 'text-text-main hover:bg-black/5 dark:hover:bg-white/10'
                "
                @click="toggleCaseSensitive"
              >
                <MatchCaseIcon class="w-5 h-5" />
              </button>
            </Tooltip>

            <!-- 全字匹配 ab -->
            <Tooltip :content="$t('editor.matchWholeWord')" placement="bottom">
              <button
                type="button"
                class="find-replace-icon-button w-6 h-6 rounded flex items-center justify-center transition-colors"
                :class="
                  wholeWord
                    ? 'is-active bg-primary/10 text-primary font-medium'
                    : 'text-text-main hover:bg-black/5 dark:hover:bg-white/10'
                "
                @click="toggleWholeWord"
              >
                <MatchWholeWordIcon class="w-5 h-5" />
              </button>
            </Tooltip>

            <!-- 正则表达式 .* -->
            <Tooltip
              :content="$t('editor.useRegularExpression')"
              placement="bottom"
            >
              <button
                type="button"
                class="find-replace-icon-button w-6 h-6 rounded flex items-center justify-center transition-colors"
                :class="
                  useRegex
                    ? 'is-active bg-primary/10 text-primary font-medium'
                    : 'text-text-main hover:bg-black/5 dark:hover:bg-white/10'
                "
                @click="toggleUseRegex"
              >
                <RegularExpressionIcon class="w-5 h-5" />
              </button>
            </Tooltip>
          </div>
        </div>

        <!-- 上一个 / 下一个匹配项 -->
        <div class="flex items-center gap-0.5 shrink-0">
          <Tooltip
            :content="$t('editor.previous')"
            :shortcut="'Shift + Enter'"
            placement="bottom"
          >
            <button
              type="button"
              class="find-replace-icon-button w-6 h-6 rounded flex items-center justify-center transition-colors disabled:opacity-60 disabled:pointer-events-none text-text-main hover:bg-black/5 dark:hover:bg-white/10"
              :disabled="totalMatches === 0"
              @click="emit('find-previous')"
            >
              <ArrowUpIcon class="w-5 h-5" />
            </button>
          </Tooltip>

          <Tooltip
            :content="$t('editor.next')"
            :shortcut="'Enter'"
            placement="bottom"
          >
            <button
              type="button"
              class="find-replace-icon-button w-6 h-6 rounded flex items-center justify-center transition-colors disabled:opacity-40 disabled:pointer-events-none text-text-main hover:bg-black/5 dark:hover:bg-white/10"
              :disabled="totalMatches === 0"
              @click="emit('find-next')"
            >
              <ArrowDownIcon class="w-5 h-5" />
            </button>
          </Tooltip>
        </div>

        <!-- 右上角关闭按钮 -->
        <div class="ml-auto shrink-0">
          <Tooltip
            :content="$t('editor.close')"
            :shortcut="'Esc'"
            placement="bottom"
          >
            <button
              type="button"
              class="find-replace-icon-button w-6 h-6 rounded flex items-center justify-center transition-colors text-text-main hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
              @click="closePanel"
            >
              <CloseSmallIcon class="w-5 h-5" />
            </button>
          </Tooltip>
        </div>
      </div>

      <!-- 第二行：替换输入框 + 替换 / 全部替换按钮 + 紧跟其后的搜索结果（自适应宽度） -->
      <div class="flex items-center gap-1.5">
        <div
          class="flex items-center h-7 px-1.5 rounded border transition-colors bg-editor-bg border-subtle-border focus-within:border-primary"
        >
          <input
            ref="replaceInputRef"
            v-model="replaceText"
            type="text"
            class="w-44 bg-transparent text-xs text-text-main placeholder:text-text-muted focus:outline-none pr-1"
            :placeholder="`${$t('editor.replace')} (${getShortcutLabel('open-replace')})`"
            @input="emitSearchState"
          />
        </div>

        <div class="flex items-center gap-0.5 shrink-0">
          <Tooltip :content="$t('editor.replace')" placement="bottom">
            <button
              type="button"
              class="find-replace-icon-button w-6 h-6 rounded flex items-center justify-center transition-colors disabled:opacity-40 disabled:pointer-events-none text-text-main hover:bg-black/5 dark:hover:bg-white/10"
              :disabled="totalMatches === 0"
              @click="emit('replace-current', replaceText)"
            >
              <ReplaceIcon class="w-5 h-5" />
            </button>
          </Tooltip>

          <Tooltip :content="$t('editor.replaceAll')" placement="bottom">
            <button
              type="button"
              class="find-replace-icon-button w-6 h-6 rounded flex items-center justify-center transition-colors disabled:opacity-40 disabled:pointer-events-none text-text-main hover:bg-black/5 dark:hover:bg-white/10"
              :disabled="totalMatches === 0"
              @click="emit('replace-all', replaceText)"
            >
              <ReplaceAllIcon class="w-5 h-5" />
            </button>
          </Tooltip>
        </div>

        <!-- 第二行右侧：搜索结果计数（按语言梯度设最小宽度，超出自适应） -->
        <span
          class="text-right text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 pr-1"
          :class="totalMatches > 0 ? 'text-text-secondary' : 'text-text-muted'"
          :style="{ minWidth: `${minResultWidth}px` }"
        >
          {{ resultLabel }}
        </span>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from "vue";
import { useI18n } from "vue-i18n";
import Tooltip from "./Tooltip.vue";
import { getShortcutLabel } from "../../composables/shortcut";
import MatchCaseIcon from "../../assets/ui-icons/editor/matchCase.svg";
import MatchWholeWordIcon from "../../assets/ui-icons/editor/matchWholeWord.svg";
import RegularExpressionIcon from "../../assets/ui-icons/editor/regularExpression.svg";
import ArrowUpIcon from "../../assets/ui-icons/editor/arrowUp.svg";
import ArrowDownIcon from "../../assets/ui-icons/editor/arrowDown.svg";
import CloseSmallIcon from "../../assets/ui-icons/editor/closeSmall.svg";
import ReplaceIcon from "../../assets/ui-icons/editor/replace.svg";
import ReplaceAllIcon from "../../assets/ui-icons/editor/replaceAll.svg";

export interface FindReplaceQuery {
  query: string;
  replace: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  useRegex: boolean;
}

const props = withDefaults(
  defineProps<{
    visible: boolean;
    initialReplaceMode?: boolean;
    initialQuery?: string;
    queryTrigger?: number;
    currentMatchIndex?: number;
    totalMatches?: number;
    topOffset?: number;
    rightOffset?: number;
  }>(),
  {
    initialReplaceMode: true,
    initialQuery: "",
    queryTrigger: 0,
    currentMatchIndex: -1,
    totalMatches: 0,
    topOffset: 44,
    rightOffset: 20,
  },
);

const emit = defineEmits<{
  (e: "update:visible", value: boolean): void;
  (e: "query-change", payload: FindReplaceQuery): void;
  (e: "find-next"): void;
  (e: "find-previous"): void;
  (e: "replace-current", replaceValue: string): void;
  (e: "replace-all", replaceValue: string): void;
  (e: "close"): void;
}>();

const { t, locale } = useI18n();

const panelRef = ref<HTMLElement | null>(null);
const findInputRef = ref<HTMLInputElement | null>(null);
const replaceInputRef = ref<HTMLInputElement | null>(null);

const RESULT_TIER_WIDTH = {
  A: 130,
  B: 150,
  C: 180,
} as const;

const LOCALE_RESULT_TIER: Record<string, keyof typeof RESULT_TIER_WIDTH> = {
  "zh-CN": "A",
  "zh-TW": "A",
  ja: "A",
  ko: "A",
  "en-US": "A",

  de: "B",
  nl: "B",
  tr: "B",
  hi: "B",
  th: "B",
  fa: "B",
  ar: "B",
  id: "B",

  it: "C",
  ru: "C",
  vi: "C",
  pl: "C",
  es: "C",
  "pt-BR": "C",
  fr: "C",
};

const minResultWidth = computed(() => {
  const tier = LOCALE_RESULT_TIER[locale.value] ?? "B";
  return RESULT_TIER_WIDTH[tier];
});

const queryText = ref("");
const replaceText = ref("");
const caseSensitive = ref(false);
const wholeWord = ref(false);
const useRegex = ref(false);

const panelStyle = computed(() => ({
  top: `${props.topOffset}px`,
  right: `${props.rightOffset}px`,
}));

const resultLabel = computed(() => {
  if (!queryText.value || props.totalMatches <= 0) {
    return `${t("editor.searchResults")} 0`;
  }

  const activeIndex =
    props.currentMatchIndex >= 0
      ? Math.min(props.currentMatchIndex + 1, props.totalMatches)
      : 1;

  return `${t("editor.searchResults")} ${activeIndex} / ${props.totalMatches}`;
});

function applySelection(input: HTMLInputElement, selectAll: boolean) {
  if (!selectAll || input.value.length === 0) return;
  input.select();
  input.setSelectionRange(0, input.value.length);
}

function focusAndSelectInput(input: HTMLInputElement | null, selectAll = true) {
  if (!input) return;

  input.focus({ preventScroll: true });
  applySelection(input, selectAll);

  requestAnimationFrame(() => {
    if (document.activeElement !== input) {
      input.focus({ preventScroll: true });
    }
    if (document.activeElement === input) {
      applySelection(input, selectAll);
    }
  });

  setTimeout(() => {
    if (document.activeElement !== input) {
      input.focus({ preventScroll: true });
    }
    if (document.activeElement === input) {
      applySelection(input, selectAll);
    }
  }, 0);
}

function emitSearchState() {
  emit("query-change", {
    query: queryText.value,
    replace: replaceText.value,
    caseSensitive: caseSensitive.value,
    wholeWord: wholeWord.value,
    useRegex: useRegex.value,
  });
}

function toggleCaseSensitive() {
  caseSensitive.value = !caseSensitive.value;
  emitSearchState();
}

function toggleWholeWord() {
  wholeWord.value = !wholeWord.value;
  emitSearchState();
}

function toggleUseRegex() {
  useRegex.value = !useRegex.value;
  emitSearchState();
}

function closePanel() {
  emit("update:visible", false);
  emit("close");
}

function handlePanelKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closePanel();
    return;
  }

  if (event.key === "Enter") {
    const isReplaceFocused = document.activeElement === replaceInputRef.value;

    if (isReplaceFocused && !event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      emit("replace-current", replaceText.value);
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (event.shiftKey) {
      emit("find-previous");
    } else {
      emit("find-next");
    }
  }
}

const applyInitialQueryIfNeeded = () => {
  if (props.initialQuery) {
    queryText.value = props.initialQuery;
  }
};

watch(
  () => props.visible,
  async (nowVisible) => {
    if (!nowVisible) return;

    applyInitialQueryIfNeeded();

    await nextTick();

    if (props.initialReplaceMode) {
      focusAndSelectInput(replaceInputRef.value, true);
    } else {
      focusAndSelectInput(findInputRef.value, true);
    }

    emitSearchState();
  },
);

watch(
  () => props.queryTrigger,
  async (trigger) => {
    if (!trigger || !props.visible || !props.initialQuery) return;
    queryText.value = props.initialQuery;
    await nextTick();
    if (props.initialReplaceMode) {
      focusAndSelectInput(replaceInputRef.value, true);
    } else {
      focusAndSelectInput(findInputRef.value, true);
    }
    emitSearchState();
  },
);

watch(
  () => props.initialReplaceMode,
  async (focusReplace) => {
    if (!props.visible) return;

    await nextTick();

    if (focusReplace) {
      focusAndSelectInput(replaceInputRef.value, true);
    } else {
      focusAndSelectInput(findInputRef.value, true);
    }
  },
);

defineExpose({
  setQueryText: (nextQuery: string, emitChange = false) => {
    queryText.value = nextQuery;
    if (emitChange) {
      emitSearchState();
    }
  },

  focusFindInput: async (selectAll = true) => {
    await nextTick();
    focusAndSelectInput(findInputRef.value, selectAll);
  },

  focusReplaceInput: async (selectAll = true) => {
    await nextTick();
    focusAndSelectInput(replaceInputRef.value, selectAll);
  },
});
</script>

<style scoped>
/* ================= 面板过渡动画 ================= */

.find-replace-fade-enter-active,
.find-replace-fade-leave-active {
  transition:
    opacity 0.14s ease,
    transform 0.14s ease;
}

.find-replace-fade-enter-from,
.find-replace-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>

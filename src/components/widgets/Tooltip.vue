<!-- src/components/widgets/Tooltip.vue — 悬浮提示 -->

<template>
  <!-- 触发区域 -->
  <div
    ref="triggerRef"
    class="inline-flex min-w-0 max-w-full"
    :class="attrs.class"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
    @mousedown="handleMouseDown"
  >
    <slot />
  </div>

  <!-- 提示框本体：使用 Teleport 挂载到 body 防止被父元素裁剪 -->
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="isVisible"
        ref="tooltipRef"
        class="fixed z-[9999] text-xs rounded-lg shadow-lg border pointer-events-none bg-popover border-popover-border text-text-main box-border"
        :class="
          isTabVariant
            ? 'w-fit px-3.5 py-2.5'
            : [
                isMultiLine ? 'px-3 py-2 max-w-[260px]' : 'px-2.5 py-1.5',
                !isMultiLine && maxWidthClass,
              ]
        "
        :style="mergedTooltipStyle"
      >
        <!-- 标签专属：第一行冲突高亮提示（有才显示），第二行完整路径 -->
        <div v-if="isTabVariant" class="flex flex-col gap-1 min-w-0 max-w-full">
          <div
            v-if="tabConflictText"
            class="text-xs font-semibold leading-snug break-words"
            :class="tabConflictColorClass"
            style="overflow-wrap: anywhere"
          >
            {{ tabConflictText }}
          </div>
          <div
            v-if="tabPathText"
            class="text-xs font-normal text-text-main leading-relaxed break-words"
            style="overflow-wrap: anywhere"
          >
            {{ tabPathText }}
          </div>
        </div>

        <!-- 场景 A：多行精细化卡片（第一行为主标题，后续为灰度说明） -->
        <div v-else-if="isMultiLine" class="flex flex-col">
          <div class="flex items-baseline justify-between gap-4">
            <span
              class="font-semibold text-gray-600 dark:text-white leading-snug"
            >
              {{ parsedContent.title }}
            </span>

            <span
              v-if="shortcut || hint"
              class="text-text-muted font-mono text-xs shrink-0 leading-none translate-y-[-0.5px]"
              :class="{ 'finch-shortcut': shortcut }"
            >
              {{ shortcut || hint }}
            </span>
          </div>

          <p
            class="mt-1 text-[11px] text-text-secondary leading-relaxed whitespace-pre-wrap"
          >
            {{ parsedContent.description }}
          </p>
        </div>

        <!-- 场景 B：单行经典模式（保持绝对水平对齐） -->
        <div v-else class="flex items-baseline justify-between gap-4">
          <span
            class="whitespace-pre-wrap break-all leading-none font-medium text-gray-600 dark:text-white"
          >
            {{ content }}
          </span>

          <span
            v-if="shortcut || hint"
            class="text-text-muted font-mono text-xs shrink-0 leading-none translate-y-[-0.5px]"
            :class="{ 'finch-shortcut': shortcut }"
          >
            {{ shortcut || hint }}
          </span>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, useAttrs } from "vue";
import { useSettingsStore } from "../../stores/settings";

defineOptions({
  inheritAttrs: false,
});

const attrs = useAttrs();

const props = withDefaults(
  defineProps<{
    content: string; // 提示文字 (支持 \n 换行区分标题与描述)
    shortcut?: string; // 快捷键 (如 Ctrl+S)
    hint?: string; // 辅助提示 (如 LaTeX、Mermaid、$x+y$)
    placement?: "top" | "bottom" | "left" | "right"; // 默认自动判断
    delay?: number; // 默认 400ms 延迟，防误触
    disabled?: boolean; // 是否禁用
    variant?: "default" | "tab"; // 默认通用样式；"tab" 为标签专属样式
    maxWidth?: number; // 标签模式期望最大宽度（px），严格受软件窗口宽度限制
    tone?: "default" | "warning" | "danger" | "info"; // 标签冲突/状态高亮色调
  }>(),
  {
    variant: "default",
    maxWidth: 400,
    tone: "warning",
  },
);

const VIEWPORT_MARGIN = 12;

const triggerRef = ref<HTMLElement | null>(null);
const tooltipRef = ref<HTMLElement | null>(null);
const isVisible = ref(false);

// 位置与尺寸状态
const tooltipStyle = ref({ top: "0px", left: "0px" });
const tabEffectiveMaxWidth = ref<number>(props.maxWidth);
let showTimer: ReturnType<typeof setTimeout> | null = null;

const settingsStore = useSettingsStore();

const isTabVariant = computed(() => props.variant === "tab");

// 判断是否为多行文本（通用模式）
const isMultiLine = computed(() => props.content.includes("\n"));

// 拆分多行文本为：第一行标题 + 剩余行描述（通用模式）
const parsedContent = computed(() => {
  const lines = props.content.split("\n");
  return {
    title: lines[0] || "",
    description: lines.slice(1).join("\n"),
  };
});

// 单行模式下：长路径用较宽的 max-width，短文本用较窄的（通用模式）
const maxWidthClass = computed(() => {
  return props.content.length > 30 ? "max-w-[320px]" : "max-w-[200px]";
});

// 标签模式：1 行时仅完整路径；2 行及以上时第 1 行为冲突提示，第 2 行为完整路径
const tabParsed = computed(() => {
  const nonEmpty = props.content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (nonEmpty.length === 0) {
    return { conflict: "", path: "" };
  }
  if (nonEmpty.length === 1) {
    return { conflict: "", path: nonEmpty[0] };
  }
  return {
    conflict: nonEmpty[0],
    path: nonEmpty.slice(1).join("\n"),
  };
});

const tabConflictText = computed(() => tabParsed.value.conflict);
const tabPathText = computed(() => tabParsed.value.path);

const tabConflictColorClass = computed(() => {
  switch (props.tone) {
    case "danger":
    case "warning":
      return "text-amber-600 dark:text-amber-400";
    case "info":
      return "text-sky-600 dark:text-sky-400";
    default:
      return "text-amber-600 dark:text-amber-400";
  }
});

const mergedTooltipStyle = computed(() => {
  if (!isTabVariant.value) {
    return tooltipStyle.value;
  }
  return {
    ...tooltipStyle.value,
    maxWidth: `${tabEffectiveMaxWidth.value}px`,
  };
});

function clearShowTimer() {
  if (showTimer !== null) {
    clearTimeout(showTimer);
    showTimer = null;
  }
}

const handleMouseEnter = () => {
  if (props.disabled) return;
  if (isTabVariant.value && !tabConflictText.value && !tabPathText.value)
    return;
  clearShowTimer();
  showTimer = setTimeout(() => {
    isVisible.value = true;
  }, props.delay ?? 400);
};

const handleMouseLeave = () => {
  clearShowTimer();
  isVisible.value = false;
};

const handleMouseDown = () => {
  isVisible.value = false;
  clearShowTimer();
};

// 核心逻辑：计算 Tooltip 位置（防止截断，标签模式严格限制在软件窗口内）
watch(isVisible, async (visible) => {
  if (!visible || !triggerRef.value) return;

  const winW = window.innerWidth;
  const winH = window.innerHeight;

  if (isTabVariant.value) {
    tabEffectiveMaxWidth.value = Math.max(
      140,
      Math.min(props.maxWidth, winW - VIEWPORT_MARGIN * 2),
    );
  }

  // 等一帧让 DOM 渲染出来获取宽高
  await new Promise((resolve) => requestAnimationFrame(resolve));
  if (!tooltipRef.value) return;

  const triggerRect = triggerRef.value.getBoundingClientRect();
  const tooltipRect = tooltipRef.value.getBoundingClientRect();

  // 1. 决定方向
  let finalPlacement = props.placement;
  if (!finalPlacement) {
    finalPlacement =
      triggerRect.top > tooltipRect.height + 10 ? "top" : "bottom";
  }

  // 2. 计算居中坐标
  let top = 0;
  let left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;

  if (finalPlacement === "top") {
    top = triggerRect.top - tooltipRect.height - 8;
  } else {
    top = triggerRect.bottom + 8;
  }

  // 3. 边缘防溢出保护（X轴与Y轴）
  const margin = isTabVariant.value ? VIEWPORT_MARGIN : 8;
  if (left < margin) left = margin;
  if (left + tooltipRect.width > winW - margin) {
    left = Math.max(margin, winW - margin - tooltipRect.width);
  }

  if (isTabVariant.value) {
    if (top < VIEWPORT_MARGIN) top = VIEWPORT_MARGIN;
    if (top + tooltipRect.height > winH - VIEWPORT_MARGIN) {
      top = Math.max(
        VIEWPORT_MARGIN,
        winH - VIEWPORT_MARGIN - tooltipRect.height,
      );
    }
  }

  tooltipStyle.value = {
    top: `${top}px`,
    left: `${left}px`,
  };
});

onBeforeUnmount(() => {
  clearShowTimer();
});
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

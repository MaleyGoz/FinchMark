<!-- src/components/widgets/ImageHoverTip.vue — 图片兼容风险与 50MB 大体积悬停提示 -->
<template>
  <Transition name="hover-tip-fade">
    <div
      v-if="visible && lines.length > 0"
      class="fixed z-50 pointer-events-none"
      :style="{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }"
    >
      <div
        ref="cardRef"
        class="rounded-lg bg-white dark:bg-neutral-900 shadow-sm border border-primary/20 overflow-hidden"
        :style="{
          width: cardWidth ? `${cardWidth}px` : 'max-content',
          maxWidth: `${maxCardWidth}px`,
        }"
      >
        <div
          class="px-3 py-1.5 text-[11px] font-medium text-left text-primary bg-primary/10 leading-relaxed break-words whitespace-normal space-y-0.5"
        >
          <div v-for="(line, idx) in lines" :key="idx">
            {{ line }}
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted, onBeforeUnmount } from "vue";

export interface ImageHoverTipShowPayload {
  lines: string[];
  anchorRect?: {
    left: number;
    top: number;
    bottom: number;
    right: number;
    width?: number;
  } | null;
  clientX?: number;
  clientY?: number;
}

const visible = ref(false);
const lines = ref<string[]>([]);
const position = ref({ x: 0, y: 0 });
const cardRef = ref<HTMLElement | null>(null);
const cardWidth = ref<number | null>(null);
const maxCardWidth = ref<number>(360);
let hideTimer: number | null = null;

const clearHideTimer = () => {
  if (hideTimer !== null) {
    window.clearTimeout(hideTimer);
    hideTimer = null;
  }
};

const computePosition = (
  payload: ImageHoverTipShowPayload,
  el: HTMLElement | null,
) => {
  const margin = 8;
  const inset = 6;
  const minReadableWidth = 160;
  const viewportMax = Math.max(
    minReadableWidth,
    window.innerWidth - margin * 2,
  );

  let targetMaxWidth = Math.min(360, viewportMax);
  if (payload.anchorRect) {
    const rectWidth =
      typeof payload.anchorRect.width === "number" &&
      payload.anchorRect.width > 0
        ? payload.anchorRect.width
        : Math.max(0, payload.anchorRect.right - payload.anchorRect.left);
    if (rectWidth > 0) {
      const halfImageWidth = rectWidth * 0.5;
      targetMaxWidth = Math.max(
        minReadableWidth,
        Math.min(halfImageWidth, viewportMax),
      );
    }
  }
  maxCardWidth.value = Math.round(targetMaxWidth);

  const measuredWidth = el?.offsetWidth ?? targetMaxWidth;
  const tipWidth = Math.min(measuredWidth, targetMaxWidth);
  const tipHeight = el?.offsetHeight ?? 32;

  let baseLeft: number;
  let baseTop: number;

  if (payload.anchorRect) {
    // 悬浮在图片内部右上角：右边缘向内留 inset，顶边向内留 inset
    baseLeft = payload.anchorRect.right - tipWidth - inset;
    baseTop = payload.anchorRect.top + inset;
  } else {
    baseLeft = (payload.clientX ?? margin) - tipWidth;
    baseTop = (payload.clientY ?? margin) + inset;
  }

  // 若下方空间不足，向上贴近图片顶边或视口内调整
  if (baseTop + tipHeight > window.innerHeight - margin) {
    baseTop = window.innerHeight - margin - tipHeight;
  }

  const clampedLeft = Math.max(
    margin,
    Math.min(baseLeft, window.innerWidth - tipWidth - margin),
  );
  const clampedTop = Math.max(margin, baseTop);

  return { x: clampedLeft, y: clampedTop };
};

const showTip = async (payload: ImageHoverTipShowPayload) => {
  clearHideTimer();
  const cleanLines = (payload.lines ?? []).map((s) => s.trim()).filter(Boolean);
  if (cleanLines.length === 0) {
    hideTipNow();
    return;
  }

  lines.value = cleanLines;
  cardWidth.value = null;
  visible.value = true;

  await nextTick();
  const el = cardRef.value;
  const initialPos = computePosition(payload, el);
  position.value = initialPos;

  await nextTick();
  if (el) {
    const actualWidth = Math.min(el.offsetWidth, maxCardWidth.value);
    cardWidth.value = actualWidth;
    position.value = computePosition(payload, el);
  }
};

const hideTipNow = () => {
  clearHideTimer();
  visible.value = false;
  lines.value = [];
  cardWidth.value = null;
};

const scheduleHideTip = () => {
  clearHideTimer();
  hideTimer = window.setTimeout(() => {
    hideTipNow();
  }, 80);
};

const handleShowEvent = (event: Event) => {
  const customEvent = event as CustomEvent<ImageHoverTipShowPayload>;
  if (customEvent.detail) {
    void showTip(customEvent.detail);
  }
};

const handleHideEvent = () => {
  scheduleHideTip();
};

const handleHideImmediateEvent = () => {
  hideTipNow();
};

onMounted(() => {
  window.addEventListener("finchmark:image-hover-show", handleShowEvent);
  window.addEventListener("finchmark:image-hover-hide", handleHideEvent);
  window.addEventListener(
    "finchmark:image-hover-hide-now",
    handleHideImmediateEvent,
  );
});

onBeforeUnmount(() => {
  clearHideTimer();
  window.removeEventListener("finchmark:image-hover-show", handleShowEvent);
  window.removeEventListener("finchmark:image-hover-hide", handleHideEvent);
  window.removeEventListener(
    "finchmark:image-hover-hide-now",
    handleHideImmediateEvent,
  );
});
</script>

<style scoped>
.hover-tip-fade-enter-active,
.hover-tip-fade-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.hover-tip-fade-enter-from,
.hover-tip-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>

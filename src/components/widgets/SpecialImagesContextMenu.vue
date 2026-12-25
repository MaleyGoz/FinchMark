<!-- src/components/widgets/SpecialImagesContextMenu.vue — 第二/第三梯队特殊图片右键菜单 -->

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      ref="menuRef"
      class="fixed z-[10000] min-w-[216px] py-1 rounded-lg border border-popover-border bg-popover shadow-xl text-text-main select-none"
      :style="menuStyle"
      @click.stop
      @contextmenu.prevent.stop
    >
      <!-- 1. 转换为 JPG（单张） -->
      <button
        type="button"
        :disabled="busy || !canConvertToJpg"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('convertToJpg')"
      >
        <span>{{
          $t("editor.specialImageMenu.convertToJpg", "转换为 JPG")
        }}</span>
        <span
          v-if="targetExtLabel"
          class="text-[11px] text-text-secondary/70 uppercase"
        >
          {{ targetExtLabel }}
        </span>
      </button>

      <!-- 2. 转换为 PNG（单张） -->
      <button
        type="button"
        :disabled="busy || !canConvertToPng"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('convertToPng')"
      >
        <span>{{
          $t("editor.specialImageMenu.convertToPng", "转换为 PNG")
        }}</span>
        <span class="text-[11px] text-text-secondary/70">PNG</span>
      </button>

      <!-- 3. 压缩图片（单张，最大宽度 1600px） -->
      <button
        type="button"
        :disabled="busy || !canCompressSingle"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('compressSingle')"
      >
        <span>{{
          $t("editor.specialImageMenu.compressImage", "压缩图片")
        }}</span>
        <span class="text-[11px] text-text-secondary/70">≤1600px</span>
      </button>

      <!-- 水平分割线 -->
      <div class="my-1 border-t border-subtle-border/70" />

      <!-- 4. 转换所有异常图片（批量） -->
      <button
        type="button"
        :disabled="busy || !canConvertAllFailed"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('convertAllFailed')"
      >
        <span>{{
          $t("editor.specialImageMenu.convertAllFailed", "转换所有异常图片")
        }}</span>
      </button>

      <!-- 5. 压缩所有图片（批量） -->
      <button
        type="button"
        :disabled="busy || !canCompressAll"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('compressAll')"
      >
        <span>{{
          $t("editor.specialImageMenu.compressAll", "压缩所有图片")
        }}</span>
      </button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";

export type SpecialImageMenuAction =
  | "convertToJpg"
  | "convertToPng"
  | "compressSingle"
  | "convertAllFailed"
  | "compressAll";

const props = withDefaults(
  defineProps<{
    visible: boolean;
    x: number;
    y: number;
    targetExtLabel?: string;
    busy?: boolean;
    canConvertToJpg?: boolean;
    canConvertToPng?: boolean;
    canCompressSingle?: boolean;
    canConvertAllFailed?: boolean;
    canCompressAll?: boolean;
  }>(),
  {
    targetExtLabel: "",
    busy: false,
    canConvertToJpg: true,
    canConvertToPng: true,
    canCompressSingle: true,
    canConvertAllFailed: true,
    canCompressAll: true,
  },
);

const emit = defineEmits<{
  "update:visible": [value: boolean];
  action: [action: SpecialImageMenuAction];
}>();

const menuRef = ref<HTMLElement | null>(null);

const clampedPosition = ref({
  left: "0px",
  top: "0px",
});

const menuStyle = computed(() => ({
  left: clampedPosition.value.left,
  top: clampedPosition.value.top,
}));

const updatePosition = async () => {
  if (!props.visible) return;

  clampedPosition.value = {
    left: `${props.x}px`,
    top: `${props.y}px`,
  };

  await nextTick();

  const el = menuRef.value;
  if (!el) return;

  const margin = 8;
  const rect = el.getBoundingClientRect();
  let nextLeft = props.x;
  let nextTop = props.y;

  if (nextLeft + rect.width > window.innerWidth - margin) {
    nextLeft = Math.max(margin, props.x - rect.width);
  }
  if (nextTop + rect.height > window.innerHeight - margin) {
    nextTop = Math.max(margin, props.y - rect.height);
  }

  nextLeft = Math.max(
    margin,
    Math.min(nextLeft, window.innerWidth - rect.width - margin),
  );
  nextTop = Math.max(
    margin,
    Math.min(nextTop, window.innerHeight - rect.height - margin),
  );

  clampedPosition.value = {
    left: `${Math.round(nextLeft)}px`,
    top: `${Math.round(nextTop)}px`,
  };
};

const closeMenu = () => {
  if (props.visible) {
    emit("update:visible", false);
  }
};

const handleAction = (action: SpecialImageMenuAction) => {
  if (props.busy) return;
  closeMenu();
  emit("action", action);
};

const handlePointerDownOutside = (event: PointerEvent) => {
  if (!props.visible) return;
  const target = event.target as Node | null;
  if (target && menuRef.value?.contains(target)) return;
  closeMenu();
};

const handleKeyDown = (event: KeyboardEvent) => {
  if (!props.visible) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeMenu();
  }
};

watch(
  () => [props.visible, props.x, props.y],
  ([isVisible]) => {
    if (isVisible) {
      void updatePosition();
    }
  },
);

onMounted(() => {
  window.addEventListener("pointerdown", handlePointerDownOutside, true);
  window.addEventListener("keydown", handleKeyDown, true);
  window.addEventListener("resize", closeMenu);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", handlePointerDownOutside, true);
  window.removeEventListener("keydown", handleKeyDown, true);
  window.removeEventListener("resize", closeMenu);
});
</script>

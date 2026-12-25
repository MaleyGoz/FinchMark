<!-- src/components/widgets/EditorContextMenu.vue — 编辑器右键菜单 -->

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      ref="menuRef"
      class="fixed z-[10000] min-w-[208px] py-1 rounded-lg border border-popover-border bg-popover shadow-xl text-text-main select-none"
      :style="menuStyle"
      @click.stop
      @contextmenu.prevent.stop
    >
      <!-- 1. 撤销 -->
      <button
        type="button"
        :disabled="!canUndo"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('undo')"
      >
        <span>{{ $t("editor.contextMenuUndo") }}</span>
        <span class="text-[11px] text-text-secondary/70 finch-shortcut">{{
          getShortcutLabel("format-undo")
        }}</span>
      </button>

      <!-- 2. 重做 -->
      <button
        type="button"
        :disabled="!canRedo"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('redo')"
      >
        <span>{{ $t("editor.contextMenuRedo") }}</span>
        <span class="text-[11px] text-text-secondary/70 finch-shortcut">{{
          getShortcutLabel("format-redo")
        }}</span>
      </button>

      <!-- 分割线 1 -->
      <div class="my-1 border-t border-subtle-border/70" />

      <!-- 3. 剪切 -->
      <button
        type="button"
        :disabled="!canCut"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('cut')"
      >
        <span>{{ $t("editor.contextMenuCut") }}</span>
        <span class="text-[11px] text-text-secondary/70 finch-shortcut">{{
          getShortcutLabel("clipboard-cut")
        }}</span>
      </button>

      <!-- 4. 复制 -->
      <button
        type="button"
        :disabled="!canCopy"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('copy')"
      >
        <span>{{ $t("editor.contextMenuCopy") }}</span>
        <span class="text-[11px] text-text-secondary/70 finch-shortcut">{{
          getShortcutLabel("clipboard-copy")
        }}</span>
      </button>

      <!-- 5. 粘贴 -->
      <button
        type="button"
        :disabled="!canPaste"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('paste')"
      >
        <span>{{ $t("editor.contextMenuPaste") }}</span>
        <span class="text-[11px] text-text-secondary/70 finch-shortcut">{{
          getShortcutLabel("clipboard-paste")
        }}</span>
      </button>

      <!-- 6. 粘贴为纯文本 -->
      <button
        type="button"
        :disabled="!canPaste"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('pasteAsPlainText')"
      >
        <span>{{ $t("editor.contextMenuPasteAsPlainText") }}</span>
        <span class="text-[11px] text-text-secondary/70 finch-shortcut">{{
          getShortcutLabel("clipboard-paste-plain")
        }}</span>
      </button>

      <!-- 7. 删除 -->
      <button
        type="button"
        :disabled="!effectiveCanDelete"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('delete')"
      >
        <span>{{ $t("editor.contextMenuDelete") }}</span>
      </button>

      <!-- 分割线 2 -->
      <div class="my-1 border-t border-subtle-border/70" />

      <!-- 8. 全选 -->
      <button
        type="button"
        :disabled="!canSelectAll"
        class="w-full flex items-center justify-between gap-6 px-3 py-1.5 text-xs transition-colors disabled:opacity-40 disabled:cursor-auto enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
        @click="handleAction('selectAll')"
      >
        <span>{{ $t("editor.contextMenuSelectAll") }}</span>
        <span class="text-[11px] text-text-secondary/70 finch-shortcut">{{
          getShortcutLabel("clipboard-select-all")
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
import { getShortcutLabel } from "../../composables/shortcut";

export type EditorContextMenuAction =
  | "undo"
  | "redo"
  | "cut"
  | "copy"
  | "paste"
  | "pasteAsPlainText"
  | "delete"
  | "selectAll";

const props = withDefaults(
  defineProps<{
    visible: boolean;
    x: number;
    y: number;
    canUndo?: boolean;
    canRedo?: boolean;
    canCut?: boolean;
    canCopy?: boolean;
    canPaste?: boolean;
    canPasteAsPlainText?: boolean;
    canDelete?: boolean;
    canSelectAll?: boolean;
    tableMultiCellSelected?: boolean;
  }>(),
  {
    canUndo: false,
    canRedo: false,
    canCut: false,
    canCopy: false,
    canPaste: false,
    canPasteAsPlainText: false,
    canDelete: false,
    canSelectAll: false,
    tableMultiCellSelected: false,
  },
);

const effectiveCanDelete = computed(
  () => Boolean(props.canDelete) && !props.tableMultiCellSelected,
);

const emit = defineEmits<{
  "update:visible": [value: boolean];
  action: [action: EditorContextMenuAction];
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

const handleAction = (action: EditorContextMenuAction) => {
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

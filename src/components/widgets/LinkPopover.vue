<!-- src/components/widgets/LinkPopover.vue -->
<template>
  <Teleport to="body">
    <div
      v-if="visible"
      ref="popoverRef"
      class="fixed z-[10010] w-[360px] rounded-xl border border-popover-border bg-popover p-2 shadow-xl text-text-main"
      :style="popoverStyle"
      @pointerdown.stop
      @mousedown.stop
      @keydown="handleKeydown"
    >
      <div class="flex items-center gap-2">
        <input
          ref="textInputRef"
          v-model="displayText"
          type="text"
          :placeholder="$t('editor.displayText')"
          class="min-w-0 flex-1 rounded-lg border border-subtle-border bg-editor-bg px-2.5 py-1.5 text-xs text-text-main placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
        />
        <input
          ref="urlInputRef"
          v-model="url"
          type="text"
          :placeholder="$t('editor.URL')"
          class="min-w-0 flex-[3] rounded-lg border border-subtle-border bg-editor-bg px-2.5 py-1.5 text-xs text-text-main placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
        />
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted, onBeforeUnmount } from "vue";
import {
  registerLinkDialogListener,
  type LinkDialogRequest,
} from "../../composables/toolbarActions";

const visible = ref(false);
const displayText = ref("");
const url = ref("");
const popoverRef = ref<HTMLElement | null>(null);
const textInputRef = ref<HTMLInputElement | null>(null);
const urlInputRef = ref<HTMLInputElement | null>(null);

const popoverStyle = ref<Record<string, string>>({
  left: "16px",
  top: "16px",
});

let currentRequest: LinkDialogRequest | null = null;
let isOpening = false;
let isClosing = false;

const positionPopover = async (anchorRect: LinkDialogRequest["anchorRect"]) => {
  await nextTick();
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  const popup = popoverRef.value;
  const width = popup?.offsetWidth ?? 360;
  const height = popup?.offsetHeight ?? 50;
  const margin = 8;

  let left = anchorRect ? anchorRect.left : window.innerWidth / 2 - width / 2;
  let top = anchorRect
    ? anchorRect.bottom + 6
    : window.innerHeight / 2 - height / 2;

  if (top + height > window.innerHeight - margin && anchorRect) {
    top = anchorRect.top - height - 6;
  }

  left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));
  top = Math.max(margin, Math.min(top, window.innerHeight - height - margin));

  popoverStyle.value = {
    left: `${left}px`,
    top: `${top}px`,
  };
};

const handleOpenRequest = async (req: LinkDialogRequest) => {
  isOpening = true;
  isClosing = false;
  currentRequest = req;
  displayText.value = req.selectedText;
  url.value = req.initialHref;
  visible.value = true;

  await positionPopover(req.anchorRect);

  const targetInput =
    req.focusTarget === "url" ? urlInputRef.value : textInputRef.value;
  targetInput?.focus();
  targetInput?.select();

  requestAnimationFrame(() => {
    isOpening = false;
  });
};

// 窗口消失即保存：有有效链接则提交插入，无链接则仅关闭并还焦
const dismissAndCommit = () => {
  if (!visible.value || isOpening || isClosing) return;
  isClosing = true;

  const trimmedUrl = url.value.trim();
  const payload = {
    text: displayText.value.trim() || trimmedUrl,
    url: trimmedUrl,
  };
  const onConfirm = currentRequest?.onConfirm;
  const onCancel = currentRequest?.onCancel;

  visible.value = false;
  currentRequest = null;

  if (trimmedUrl) {
    onConfirm?.(payload);
  } else {
    onCancel?.();
  }

  isClosing = false;
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape" || (event.key === "Enter" && !event.isComposing)) {
    event.preventDefault();
    event.stopPropagation();
    dismissAndCommit();
  }
};

const handleDocumentPointerDown = (event: PointerEvent) => {
  if (!visible.value || isOpening) return;
  const target = event.target as Node | null;
  if (target && !popoverRef.value?.contains(target)) {
    dismissAndCommit();
  }
};

const handleWindowBlur = () => {
  dismissAndCommit();
};

onMounted(() => {
  registerLinkDialogListener(handleOpenRequest);
  document.addEventListener("pointerdown", handleDocumentPointerDown, true);
  window.addEventListener("blur", handleWindowBlur);
});

onBeforeUnmount(() => {
  registerLinkDialogListener(null);
  document.removeEventListener("pointerdown", handleDocumentPointerDown, true);
  window.removeEventListener("blur", handleWindowBlur);
});
</script>

<!-- src/components/widgets/Toast.vue — 编辑区正文版心上方自动消失提示 -->

<template>
  <Transition name="toast-fade">
    <div
      v-if="isVisible && message"
      class="absolute top-4 left-0 right-0 z-50 px-4 sm:px-6 md:px-8 flex justify-center pointer-events-none"
    >
      <div
        class="w-fit max-w-[min(900px,100%)] rounded-lg bg-white dark:bg-neutral-900 shadow-sm border border-primary/20 overflow-hidden"
      >
        <div
          class="px-4 py-2 text-[11px] font-medium text-center text-primary bg-primary/10 leading-relaxed"
        >
          {{ message }}
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";

export interface ToastPayload {
  message: string;
  duration?: number;
}

const isVisible = ref(false);
const message = ref("");
let hideTimer: number | null = null;

const clearHideTimer = () => {
  if (hideTimer !== null) {
    window.clearTimeout(hideTimer);
    hideTimer = null;
  }
};

const showToast = (payload: ToastPayload) => {
  if (!payload?.message) return;
  message.value = payload.message;
  isVisible.value = true;

  clearHideTimer();
  const duration = payload.duration ?? 2500;
  hideTimer = window.setTimeout(() => {
    isVisible.value = false;
    hideTimer = null;
  }, duration);
};

const handleToastEvent = (event: Event) => {
  const customEvent = event as CustomEvent<ToastPayload>;
  if (customEvent.detail) {
    showToast(customEvent.detail);
  }
};

onMounted(() => {
  window.addEventListener("finch:toast", handleToastEvent);
});

onUnmounted(() => {
  clearHideTimer();
  window.removeEventListener("finch:toast", handleToastEvent);
});
</script>

<style scoped>
.toast-fade-enter-active,
.toast-fade-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>

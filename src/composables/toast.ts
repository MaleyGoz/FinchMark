// src/composables/toast.ts — 全局轻量 Toast 触发辅助

export function emitToast(message: string, duration = 2500) {
    if (!message) return;
    window.dispatchEvent(
        new CustomEvent("finch:toast", {
            detail: { message, duration },
        }),
    );
}
// src/composables/windowControls.ts
import { getCurrentWindow } from "@tauri-apps/api/window";
import { ref, onMounted, onUnmounted } from "vue";
import { useDocumentStore } from "../stores/document";

export function useWindowControls() {
    const appWindow = getCurrentWindow();
    const docStore = useDocumentStore();

    // 记录当前窗口是否最大化（用于未来切换按钮图标）
    const isMaximized = ref(false);

    // 检查当前最大化状态
    const checkMaximizedState = async () => {
        isMaximized.value = await appWindow.isMaximized();
    };

    // 最小化
    const minimize = async () => {
        await appWindow.minimize();
    };

    // 最大化 / 还原
    const toggleMaximize = async () => {
        await appWindow.toggleMaximize();
        await checkMaximizedState();
    };

    // 关闭窗口前先刷写当前打开标签的最新缓存
    const close = async () => {
        try {
            await docStore.flushAllTabsCacheNow();
        } catch (error) {
            console.warn("Failed to flush tab cache before closing window:", error);
        }
        await appWindow.close();
    };

    // 监听窗口变化，实时更新状态
    let unlisten: (() => void) | undefined;

    onMounted(async () => {
        await checkMaximizedState();
        // 监听窗口大小改变（比如用户双击标题栏最大化）
        unlisten = await appWindow.onResized(async () => {
            await checkMaximizedState();
        });
    });

    onUnmounted(() => {
        if (unlisten) unlisten();
    });

    return {
        isMaximized,
        minimize,
        toggleMaximize,
        close,
    };
}
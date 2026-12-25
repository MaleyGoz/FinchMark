// src/composables/smartDropdown.ts
import { ref, onMounted, onUnmounted } from 'vue';

export function useSmartDropdown(delay = 200) {
    // 控制菜单是否展开
    const isOpen = ref(false);
    // 定时器句柄
    let closeTimer: ReturnType<typeof setTimeout> | null = null;
    // 用于外部点击检测的 ref
    const dropdownRef = ref<HTMLElement | null>(null);

    // 清除定时器
    const clearCloseTimer = () => {
        if (closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = null;
        }
    };

    // 立即打开菜单
    const openMenu = () => {
        clearCloseTimer();
        isOpen.value = true;
    };

    // 延迟关闭菜单（时间容错）
    const closeMenu = () => {
        clearCloseTimer();
        closeTimer = setTimeout(() => {
            isOpen.value = false;
        }, delay);
    };

    // 切换菜单状态（用于点击操作）
    const toggleMenu = () => {
        if (isOpen.value) {
            clearCloseTimer();
            isOpen.value = false;
        } else {
            openMenu();
        }
    };

    // 强制关闭（用于路由跳转或某些特殊操作）
    const forceClose = () => {
        clearCloseTimer();
        isOpen.value = false;
    };

    // ================= 交互事件绑定 =================

    // 鼠标进入触发器或菜单区域
    const handleMouseEnter = () => {
        openMenu();
    };

    // 鼠标离开触发器或菜单区域
    const handleMouseLeave = () => {
        closeMenu();
    };

    // ================= 外部点击关闭逻辑 =================
    // 对于点击弹出的面板（如 Emoji Picker），点击外部必须关闭
    const handleClickOutside = (event: MouseEvent) => {
        if (isOpen.value && dropdownRef.value && !dropdownRef.value.contains(event.target as Node)) {
            forceClose();
        }
    };

    onMounted(() => {
        document.addEventListener('mousedown', handleClickOutside);
    });

    onUnmounted(() => {
        document.removeEventListener('mousedown', handleClickOutside);
        clearCloseTimer();
    });

    return {
        isOpen,
        dropdownRef,
        openMenu,
        closeMenu,
        toggleMenu,
        forceClose,
        handleMouseEnter,
        handleMouseLeave,
    };
}
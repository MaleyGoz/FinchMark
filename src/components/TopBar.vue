<!-- src/components/TopBar.vue — 顶部栏 -->

<template>
  <header
    class="relative z-50 flex items-center h-[40px] w-full bg-app-bg select-none border-b border-subtle-border/80 transition-colors"
    @mousedown="handleTopbarMouseDown"
    @dblclick="handleTopbarDoubleClick"
  >
    <!-- ================= 1. macOS 上由系统红绿灯提供窗口控制，不再自绘 ================= -->

    <!-- ================= 2. 左侧：全局功能按钮 ================= -->
    <div
      ref="quickActionsRef"
      class="relative flex items-center h-full flex-shrink-0 gap-1 z-20"
      :class="settingsStore.isMac ? 'pl-[100px] pr-0' : 'px-2'"
    >
      <!-- 菜单 -->
      <div
        class="relative flex items-center h-full z-50 overflow-visible"
        ref="menuRef"
      >
        <Tooltip :content="$t('topbar.menu')" placement="bottom">
          <button
            class="w-8 h-8 rounded flex items-center justify-center text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            @click.stop="toggleMenuDropdown"
            @contextmenu.prevent.stop="openQuickActionsMenu"
          >
            <MenuIcon class="w-6 h-6" />
          </button>
        </Tooltip>

        <!-- 菜单面板 -->
        <div
          v-show="isMenuOpen"
          class="absolute top-[100%] left-0 z-[10000] overflow-visible"
        >
          <div class="mt-2">
            <MenuPanel
              @close="isMenuOpen = false"
              @open-settings="openSettings"
            />
          </div>
        </div>
      </div>

      <!-- 保存：无激活标签、只读、或既不脏且原文件未丢失时置灰 -->
      <Tooltip
        v-if="settingsStore.topbarQuickActions.save"
        :content="$t('topbar.save')"
        :shortcut="getShortcutLabel('save-active-document')"
        placement="bottom"
      >
        <button
          :disabled="
            !docStore.activeTab ||
            docStore.activeTab.isReadOnly ||
            (!docStore.activeTab.isDirty && !docStore.activeTab.isFileMissing)
          "
          class="save-btn w-8 h-8 rounded flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-auto enabled:text-text-secondary enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
          @click.stop="docStore.saveActiveDocument()"
          @contextmenu.prevent.stop="openQuickActionsMenu"
        >
          <SaveIcon class="w-5 h-5" />
        </button>
      </Tooltip>

      <!-- 撤销 -->
      <Tooltip
        v-if="settingsStore.topbarQuickActions.undo"
        :content="$t('topbar.undo')"
        :shortcut="getShortcutLabel('format-undo')"
        placement="bottom"
      >
        <button
          :disabled="!canUndo"
          class="w-8 h-8 rounded flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-auto enabled:text-text-secondary enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
          @click.stop="triggerUndo"
          @contextmenu.prevent.stop="openQuickActionsMenu"
        >
          <UndoIcon class="w-4 h-4" />
        </button>
      </Tooltip>

      <!-- 重做 -->
      <Tooltip
        v-if="settingsStore.topbarQuickActions.redo"
        :content="$t('topbar.redo')"
        :shortcut="getShortcutLabel('format-redo')"
        placement="bottom"
      >
        <button
          :disabled="!canRedo"
          class="w-8 h-8 rounded flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-auto enabled:text-text-secondary enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10"
          @click.stop="triggerRedo"
          @contextmenu.prevent.stop="openQuickActionsMenu"
        >
          <RedoIcon class="w-4 h-4" />
        </button>
      </Tooltip>

      <!-- 搜索 -->
      <Tooltip
        v-if="settingsStore.topbarQuickActions.search"
        :content="$t('topbar.search')"
        :shortcut="getShortcutLabel('open-find')"
        placement="bottom"
      >
        <button
          class="w-8 h-8 rounded flex items-center justify-center text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          @click.stop="openFindReplace"
          @contextmenu.prevent.stop="openQuickActionsMenu"
        >
          <SearchIcon class="w-4 h-4" />
        </button>
      </Tooltip>

      <!-- 顶部栏快捷功能设置菜单 -->
      <div
        v-if="isQuickActionsMenuOpen"
        ref="quickActionsMenuRef"
        class="absolute z-[10000] w-[160px] py-1 rounded-lg border border-popover-border bg-popover shadow-xl text-text-main"
        :style="quickActionsMenuStyle"
        @click.stop
        @contextmenu.prevent
      >
        <!-- 标题 -->
        <div
          class="px-3 pt-2 pb-1.5 text-[11px] font-medium tracking-wide text-text-secondary/60 border-b border-subtle-border/60 mb-1 cursor-default"
        >
          {{ $t("topbar.quickActionsTitle") }}
        </div>

        <!-- 保存快捷按钮显隐开关 -->
        <button
          class="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          @click="toggleTopbarQuickAction('save')"
        >
          <span>{{ $t("topbar.save") }}</span>
          <CheckmarkIcon
            v-if="settingsStore.topbarQuickActions.save"
            class="w-3.5 h-3.5 shrink-0"
          />
        </button>

        <!-- 撤销 -->
        <button
          class="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          @click="toggleTopbarQuickAction('undo')"
        >
          <span>{{ $t("topbar.undo") }}</span>
          <CheckmarkIcon
            v-if="settingsStore.topbarQuickActions.undo"
            class="w-3.5 h-3.5 shrink-0"
          />
        </button>

        <!-- 重做 -->
        <button
          class="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          @click="toggleTopbarQuickAction('redo')"
        >
          <span>{{ $t("topbar.redo") }}</span>
          <CheckmarkIcon
            v-if="settingsStore.topbarQuickActions.redo"
            class="w-3.5 h-3.5 shrink-0"
          />
        </button>

        <!-- 搜索 -->
        <button
          class="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          @click="toggleTopbarQuickAction('search')"
        >
          <span>{{ $t("topbar.search") }}</span>
          <CheckmarkIcon
            v-if="settingsStore.topbarQuickActions.search"
            class="w-3.5 h-3.5 shrink-0"
          />
        </button>
      </div>
    </div>

    <!-- ================= 3. 中间：标签栏组件 ================= -->
    <div
      class="h-full min-w-0"
      :style="{
        flex: `1 1 ${TABBAR_BASIS}px`,
        minWidth: `${TABBAR_MIN_WIDTH}px`,
      }"
    >
      <Tabbar v-if="settingsStore.activeWorkspace === 'editor'" />
    </div>

    <!-- ================= 4. 右侧：工具栏（固定和隐藏状态）================= -->
    <div
      v-if="
        settingsStore.toolbarMode === 'pinned' ||
        settingsStore.toolbarMode === 'hidden'
      "
      class="h-full min-w-0"
      :style="
        settingsStore.toolbarMode === 'pinned'
          ? {
              flex: `0 2 ${toolbarMaxWidth}px`,
              minWidth: `${TOOLBAR_MIN_WIDTH}px`,
            }
          : {
              flex: '0 0 48px',
              minWidth: '48px',
            }
      "
      :class="
        settingsStore.isMac
          ? settingsStore.toolbarMode === 'hidden'
            ? 'mr-4'
            : 'mr-4'
          : settingsStore.toolbarMode === 'hidden'
            ? 'mr-1'
            : 'mr-1'
      "
    >
      <Toolbar />
    </div>

    <!-- ================= 5. Windows / Linux 窗口控制 ================= -->
    <div
      v-if="!settingsStore.isMac"
      class="flex h-full flex-shrink-0 z-20 text-text-secondary"
    >
      <!-- 最小化 -->
      <button
        class="w-11 h-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition-colors"
        @click.stop="minimize"
      >
        <svg class="w-3.5 h-3.5" viewBox="0 0 12 12">
          <path d="M2 6h8" stroke="currentColor" stroke-width="1" />
        </svg>
      </button>

      <!-- 最大化 -->
      <button
        class="w-11 h-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition-colors"
        @click.stop="toggleMaximize"
      >
        <svg class="w-3.5 h-3.5" viewBox="0 0 12 12">
          <rect
            x="2"
            y="2"
            width="8"
            height="8"
            fill="none"
            stroke="currentColor"
            stroke-width="1"
          />
        </svg>
      </button>

      <!-- 关闭 -->
      <button
        class="w-11 h-full hover:bg-[#FF5F56] hover:text-white flex items-center justify-center transition-colors"
        @click.stop="close"
      >
        <svg class="w-3.5 h-3.5" viewBox="0 0 12 12">
          <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1" />
        </svg>
      </button>
    </div>

    <!-- 统一设置弹窗 -->
    <SettingsModal
      v-model="isSettingsModalOpen"
      :initial-section="settingsInitialSection"
    />
  </header>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from "vue";
import { useDocumentStore } from "../stores/document.ts";
import { useSettingsStore } from "../stores/settings.ts";
import { useWindowControls } from "../composables/windowControls";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useSmartDropdown } from "../composables/smartDropdown";
import { getShortcutLabel } from "../composables/shortcut";

// UI 组件
import Tooltip from "./widgets/Tooltip.vue";
import MenuPanel from "./widgets/MenuPanel.vue";
import SettingsModal from "./widgets/SettingsModal.vue";
import Tabbar from "./Tabbar.vue";
import Toolbar from "./Toolbar.vue";

// SVG 图标
import MenuIcon from "../assets/ui-icons/topbar/menu.svg";
import SaveIcon from "../assets/ui-icons/topbar/save.svg";
import UndoIcon from "../assets/ui-icons/topbar/undo.svg";
import RedoIcon from "../assets/ui-icons/topbar/redo.svg";
import SearchIcon from "../assets/ui-icons/topbar/search.svg";
import CheckmarkIcon from "../assets/ui-icons/common/checkmark.svg";

// ================= 顶部栏宽度参数 =================

// 标签栏
const TABBAR_MIN_WIDTH = 200;
const TABBAR_BASIS = 240;

// 固定模式工具栏
const TOOLBAR_MIN_WIDTH = 130;
const TOOLBAR_MAX_WIDTH = 430;
const NOTEBOOK_TOOLBAR_MAX_WIDTH = 620;

const docStore = useDocumentStore();
const settingsStore = useSettingsStore();
// 根据工作模式动态设置工具栏最大宽度
const toolbarMaxWidth = computed(() =>
  settingsStore.activeWorkspace === "notebook"
    ? NOTEBOOK_TOOLBAR_MAX_WIDTH
    : TOOLBAR_MAX_WIDTH,
);

// ================= 统一设置弹窗 =================
type SettingsSection =
  | "language"
  | "appearance"
  | "topbar"
  | "toolbar"
  | "shortcuts"
  | "guide"
  | "introduction"
  | "privacy"
  | "licenses";

const isSettingsModalOpen = ref(false);

// 默认页面
const settingsInitialSection = ref<SettingsSection>("language");

// 打开统一设置弹窗
const openSettings = (section: SettingsSection) => {
  settingsInitialSection.value = section;
  isSettingsModalOpen.value = true;
};

const { minimize, toggleMaximize, close } = useWindowControls();

// ================= 顶部栏全局拖拽与双击处理 =================
let dragStartX = 0;
let dragStartY = 0;
let isMouseDownForDrag = false;

// 判断点击区域是否不可拖拽
const isNonDraggableTarget = (target: HTMLElement) => {
  return Boolean(
    target.closest("button") ||
    target.closest("input") ||
    target.closest("[data-active-tab]") ||
    target.closest(".global-scrollbar-compact") ||
    target.closest("[data-no-drag]"),
  );
};

const handleTopbarMouseDown = (e: MouseEvent) => {
  if (e.buttons !== 1) return;
  const target = e.target as HTMLElement;
  if (isNonDraggableTarget(target)) return;

  // 记录按下位置，准备拖拽
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  isMouseDownForDrag = true;

  window.addEventListener("mousemove", handleTopbarMouseMove);
  window.addEventListener("mouseup", handleTopbarMouseUp);
};

const handleTopbarMouseMove = (e: MouseEvent) => {
  if (!isMouseDownForDrag) return;

  // 鼠标移动超过 3px 才算拖拽，防止误触吃掉双击事件
  const dx = Math.abs(e.clientX - dragStartX);
  const dy = Math.abs(e.clientY - dragStartY);

  if (dx > 3 || dy > 3) {
    isMouseDownForDrag = false; // 开始拖拽，终止状态
    getCurrentWindow().startDragging().catch(console.error);
    cleanupDragListeners();
  }
};

const handleTopbarMouseUp = () => {
  isMouseDownForDrag = false;
  cleanupDragListeners();
};

const cleanupDragListeners = () => {
  window.removeEventListener("mousemove", handleTopbarMouseMove);
  window.removeEventListener("mouseup", handleTopbarMouseUp);
};

// 双击最大化
const handleTopbarDoubleClick = (e: MouseEvent) => {
  const target = e.target as HTMLElement;
  if (isNonDraggableTarget(target)) return;

  // 避免双重 toggle：
  // - Windows/Linux：data-tauri-drag-region 内双击 → Windows DwmDefWindowProc 对
  //   连续两次 WM_NCLBUTTONDOWN/HTCAPTION 识别为双击 titlebar，系统会 toggle maximize
  // - macOS：titleBarStyle Overlay 下前 28px 属于系统 titlebar 区域 → 系统双击 zoom
  if (!settingsStore.isMac && target.closest("[data-tauri-drag-region]")) {
    return;
  }
  if (settingsStore.isMac && e.clientY <= 28) {
    return;
  }

  toggleMaximize();
};

// 菜单面板
const {
  isOpen: isMenuOpen,
  dropdownRef: menuRef,
  toggleMenu: toggleMenuDropdown,
} = useSmartDropdown(200);

// ================= 顶部栏快捷功能菜单 =================
const quickActionsRef = ref<HTMLElement | null>(null);

const {
  isOpen: isQuickActionsMenuOpen,
  dropdownRef: quickActionsMenuRef,
  openMenu: openQuickActionsMenuDropdown,
  forceClose: closeQuickActionsMenu,
} = useSmartDropdown(200);

// 菜单位置
const quickActionsMenuStyle = ref({
  left: "0px",
  top: "0px",
});

// 打开快捷功能菜单
const openQuickActionsMenu = (event: MouseEvent) => {
  isMenuOpen.value = false;

  const menuWidth = 160;
  const menuHeight = 200;
  const margin = 8;
  const offset = 4;

  let left = event.clientX;
  let top = event.clientY + offset;

  // 右侧空间不足时向左展开
  if (left + menuWidth > window.innerWidth - margin) {
    left = window.innerWidth - menuWidth - margin;
  }

  // 下方空间不足时向上展开
  if (top + menuHeight > window.innerHeight - margin) {
    top = event.clientY - menuHeight - offset;
  }

  // 防止菜单超出窗口边缘
  left = Math.max(margin, left);
  top = Math.max(margin, top);

  quickActionsMenuStyle.value = {
    left: `${left}px`,
    top: `${top}px`,
  };

  openQuickActionsMenuDropdown();
};
// 打开查找面板（已打开时再次点击会聚焦并全选查找输入框）
const openFindReplace = () => {
  window.dispatchEvent(
    new CustomEvent("finchmark:find-replace", {
      detail: { mode: "find" },
    }),
  );
};

// ================= 撤销与重做 =================

const isCurrentTabReadOnly = computed(() =>
  Boolean(docStore.activeTab?.isReadOnly),
);

const canUndo = computed(() => {
  if (
    !docStore.activeTab ||
    !docStore.activeTabId ||
    isCurrentTabReadOnly.value
  ) {
    return false;
  }
  const storeHist = docStore.getTabHistoryAvailability(docStore.activeTabId);
  return storeHist.canUndo;
});

const canRedo = computed(() => {
  if (
    !docStore.activeTab ||
    !docStore.activeTabId ||
    isCurrentTabReadOnly.value
  ) {
    return false;
  }
  const storeHist = docStore.getTabHistoryAvailability(docStore.activeTabId);
  return storeHist.canRedo;
});

const syncTopbarHistoryFromStore = () => {
  docStore.getTabHistoryAvailability(docStore.activeTabId);
};

watch(
  () => [
    docStore.activeTabId,
    docStore.activeContent,
    docStore.activeTab?.isReadOnly,
  ],
  () => {
    syncTopbarHistoryFromStore();
  },
  { immediate: true },
);

const handleSourceHistoryChange = (_event: Event) => {
  syncTopbarHistoryFromStore();
};

const handleMarkdownHistoryChange = (_event: Event) => {
  syncTopbarHistoryFromStore();
};

// 触发当前激活编辑器的撤销
const triggerUndo = () => {
  if (!canUndo.value) return;
  window.dispatchEvent(new CustomEvent("finchmark:editor-undo"));
  syncTopbarHistoryFromStore();
};

// 触发当前激活编辑器的重做
const triggerRedo = () => {
  if (!canRedo.value || !docStore.activeTab || !docStore.activeTabId) return;
  window.dispatchEvent(new CustomEvent("finchmark:editor-redo"));
  syncTopbarHistoryFromStore();
};

// 切换快捷功能显示状态
const toggleTopbarQuickAction = (key: "save" | "undo" | "redo" | "search") => {
  settingsStore.setTopbarQuickAction(
    key,
    !settingsStore.topbarQuickActions[key],
  );
};

// 点击菜单外部关闭
const handleQuickActionsOutside = (event: PointerEvent) => {
  if (!isQuickActionsMenuOpen.value) return;

  const target = event.target;

  if (
    target instanceof Node &&
    quickActionsRef.value &&
    !quickActionsRef.value.contains(target)
  ) {
    closeQuickActionsMenu();
  }
};

// ESC 快捷键关闭面板
const handleEscape = (event: KeyboardEvent) => {
  if (event.key !== "Escape") return;

  // 优先关闭顶部栏快捷功能菜单
  if (isQuickActionsMenuOpen.value) {
    event.stopPropagation();
    closeQuickActionsMenu();
    return;
  }

  // 再关闭菜单面板
  if (isMenuOpen.value) {
    event.stopPropagation();
    isMenuOpen.value = false;
    return;
  }

  // 再关闭统一设置弹窗
  if (isSettingsModalOpen.value) {
    event.stopPropagation();
    isSettingsModalOpen.value = false;
  }
};

onMounted(() => {
  window.addEventListener("keydown", handleEscape);
  window.addEventListener(
    "finchmark:source-history-change",
    handleSourceHistoryChange,
  );
  window.addEventListener(
    "finchmark:markdown-history-change",
    handleMarkdownHistoryChange,
  );
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleEscape);
  window.removeEventListener(
    "finchmark:source-history-change",
    handleSourceHistoryChange,
  );
  window.removeEventListener(
    "finchmark:markdown-history-change",
    handleMarkdownHistoryChange,
  );
});
</script>

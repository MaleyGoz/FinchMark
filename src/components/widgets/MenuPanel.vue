<!-- src/components/widgets/MenuPanel.vue — 菜单面板 -->

<template>
  <!-- 菜单卡片主体：紧凑最小宽度 + 随多语言内容自适应 + 视口防溢出 -->
  <div
    class="bg-white dark:bg-[#252526] border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl w-fit min-w-[240px] max-w-[calc(100vw-16px)] p-3"
  >
    <!-- ================= 1. 文件操作组 ================= -->
    <div class="flex flex-col gap-0.5">
      <!-- 新建 -->
      <button
        type="button"
        @click="handleMenuAction(() => docStore.createNewTab())"
        class="w-full flex justify-between items-center gap-6 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 transition-colors"
      >
        <div class="flex items-center gap-3 min-w-0">
          <NewIcon class="w-5 h-5 shrink-0" />
          <span class="whitespace-nowrap">{{ $t("menu.new") }}</span>
        </div>
        <span
          class="text-xs text-gray-400 whitespace-nowrap shrink-0 finch-shortcut"
        >
          {{ getShortcutLabel("create-new-tab") }}
        </span>
      </button>

      <!-- 打开 -->
      <button
        type="button"
        @click="handleMenuAction(() => docStore.openDocument())"
        class="w-full flex justify-between items-center gap-6 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 transition-colors"
      >
        <div class="flex items-center gap-3 min-w-0">
          <OpenIcon class="w-5 h-5 shrink-0" />
          <span class="whitespace-nowrap">{{ $t("menu.open") }}</span>
        </div>
        <span
          class="text-xs text-gray-400 whitespace-nowrap shrink-0 finch-shortcut"
        >
          {{ getShortcutLabel("open-document") }}
        </span>
      </button>

      <!-- 最近文件 -->
      <div
        ref="recentMenuRef"
        class="relative"
        @mouseenter="openRecentMenu"
        @mouseleave="closeRecentMenu"
      >
        <button
          type="button"
          @click.stop="toggleRecentMenu"
          class="w-full flex justify-between items-center gap-6 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 transition-colors"
        >
          <div class="flex items-center gap-3 min-w-0">
            <RecentIcon class="w-5 h-5 shrink-0" />
            <span class="whitespace-nowrap">{{ $t("menu.recent") }}</span>
          </div>
          <ChevronRightIcon
            class="w-5 h-5 text-gray-700 dark:text-gray-200 shrink-0"
          />
        </button>

        <!-- 最近文件浮动二级菜单：主菜单 p-3（12px）+ left-[calc(100%+14px)] 形成外边缘 2px 间隔 -->
        <div
          v-if="isRecentOpen"
          @click.stop
          class="absolute top-0 left-[calc(100%+14px)] z-[10001] w-fit min-w-[220px] max-w-[320px] py-1 rounded-lg border border-popover-border bg-popover shadow-xl flex flex-col"
        >
          <div
            v-if="recentFilesStore.items.length === 0"
            class="min-h-8 py-1.5 px-3 flex items-center text-xs text-text-muted whitespace-nowrap"
          >
            {{ $t("menu.recentEmpty") }}
          </div>

          <div
            v-else
            class="overflow-y-auto global-scrollbar-compact flex flex-col"
            :style="{ maxHeight: `${recentListMaxHeight}px` }"
          >
            <Tooltip
              v-for="item in recentFilesStore.items"
              :key="item.path"
              :content="item.path"
              placement="right"
              class="w-full"
            >
              <button
                type="button"
                @click="handleOpenRecentItem(item)"
                class="w-full min-h-8 py-1.5 px-3 flex items-center gap-2 rounded-lg text-left text-xs text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <MarkdownZipIcon
                  v-if="item.kind === 'mdz'"
                  class="w-4 h-4 shrink-0"
                />
                <MarkdownIcon v-else class="w-4 h-4 shrink-0" />
                <span class="truncate min-w-0 flex-1">{{ item.fileName }}</span>
              </button>
            </Tooltip>
          </div>

          <div class="my-1 border-t border-subtle-border"></div>

          <!-- 记录历史开关：右侧显示或隐藏 checkmark.svg -->
          <button
            type="button"
            @click="recentFilesStore.toggleRecordHistory()"
            class="w-full min-h-8 py-1.5 px-3 flex items-center justify-between gap-4 rounded-lg text-left text-xs text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <span class="whitespace-nowrap">{{
              $t("menu.recordHistory")
            }}</span>
            <CheckmarkIcon
              v-if="recentFilesStore.recordHistory"
              class="w-3.5 h-3.5 shrink-0"
            />
          </button>

          <!-- 一键清除历史 -->
          <button
            type="button"
            :disabled="recentFilesStore.items.length === 0"
            @click="recentFilesStore.clearHistory()"
            class="w-full min-h-8 py-1.5 px-3 flex items-center justify-between gap-4 rounded-lg text-left text-xs transition-colors"
            :class="
              recentFilesStore.items.length > 0
                ? 'text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer'
                : 'text-text-muted opacity-50 cursor-default'
            "
          >
            <span class="whitespace-nowrap">{{ $t("menu.clearHistory") }}</span>
          </button>
        </div>
      </div>

      <!-- 保存 -->
      <button
        type="button"
        :disabled="
          !docStore.activeTab ||
          docStore.activeTab.isReadOnly ||
          (!docStore.activeTab.isDirty && !docStore.activeTab.isFileMissing)
        "
        @click="handleMenuAction(() => docStore.saveActiveDocument())"
        class="w-full flex justify-between items-center gap-6 px-3 py-2 rounded-lg text-sm text-gray-700 dark:text-gray-200 transition-colors disabled:opacity-40 disabled:cursor-default enabled:hover:bg-gray-100 dark:enabled:hover:bg-gray-800"
      >
        <div class="flex items-center gap-3 min-w-0">
          <SaveIcon class="w-5 h-5 shrink-0" />
          <span class="whitespace-nowrap">{{ $t("menu.save") }}</span>
        </div>
        <span
          class="text-xs text-gray-400 whitespace-nowrap shrink-0 finch-shortcut"
        >
          {{ getShortcutLabel("save-active-document") }}
        </span>
      </button>

      <!-- 另存为 -->
      <button
        type="button"
        :disabled="!docStore.activeTab"
        @click="handleMenuAction(() => docStore.saveActiveDocumentAs())"
        class="w-full flex justify-between items-center gap-6 px-3 py-2 rounded-lg text-sm text-gray-700 dark:text-gray-200 transition-colors disabled:opacity-40 disabled:cursor-default enabled:hover:bg-gray-100 dark:enabled:hover:bg-gray-800"
      >
        <div class="flex items-center gap-3 min-w-0">
          <SaveIcon class="w-5 h-5 shrink-0" />
          <span class="whitespace-nowrap">{{ $t("menu.saveAs") }}</span>
        </div>
        <span
          class="text-xs text-gray-400 whitespace-nowrap shrink-0 finch-shortcut"
        >
          {{ getShortcutLabel("save-active-document-as") }}
        </span>
      </button>

      <!-- 导出为PDF -->
      <button
        type="button"
        @click="handleMenuAction(() => exportCurrentDocToPdf())"
        class="w-full flex justify-between items-center gap-6 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 transition-colors"
      >
        <div class="flex items-center gap-3 min-w-0">
          <ExportIcon class="w-5 h-5 shrink-0" />
          <span class="whitespace-nowrap">{{ $t("menu.exportPdf") }}</span>
        </div>
        <span
          class="text-xs text-gray-400 whitespace-nowrap shrink-0 finch-shortcut"
        >
          {{ getShortcutLabel("export-pdf") }}
        </span>
      </button>

      <!-- 导出为HTML -->
      <button
        type="button"
        @click="handleMenuAction(() => exportCurrentDocToHtml())"
        class="w-full flex justify-between items-center gap-6 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 transition-colors"
      >
        <div class="flex items-center gap-3 min-w-0">
          <ExportIcon class="w-5 h-5 shrink-0" />
          <span class="whitespace-nowrap">{{ $t("menu.exportHtml") }}</span>
        </div>
      </button>
    </div>

    <div class="h-px bg-gray-100 dark:bg-gray-700 my-2"></div>

    <!-- ================= 2. 设置与信息组 ================= -->
    <div class="flex flex-col gap-0.5">
      <!-- 设置 -->
      <button
        type="button"
        @click="handleMenuAction(() => emit('open-settings', 'language'))"
        class="w-full flex justify-between items-center gap-6 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 transition-colors"
      >
        <div class="flex items-center gap-3 min-w-0">
          <SettingsIcon class="w-5 h-5 shrink-0" />
          <span class="whitespace-nowrap">{{
            $t("settings.groupSettings")
          }}</span>
        </div>
        <span
          class="text-xs text-gray-400 whitespace-nowrap shrink-0 finch-shortcut"
        >
          {{ getShortcutLabel("open-settings") }}
        </span>
      </button>

      <!-- 帮助 -->
      <button
        type="button"
        @click="handleMenuAction(() => emit('open-settings', 'shortcuts'))"
        class="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 transition-colors"
      >
        <HelpIcon class="w-5 h-5 shrink-0" />
        <span class="whitespace-nowrap">{{ $t("settings.groupHelp") }}</span>
      </button>

      <!-- 关于 FinchMark -->
      <button
        type="button"
        @click="handleMenuAction(() => emit('open-settings', 'introduction'))"
        class="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 transition-colors"
      >
        <AboutFinchMarkIcon class="w-5 h-5 shrink-0" />
        <span class="whitespace-nowrap">{{ $t("settings.groupAbout") }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
// ================= 状态管理 =================
import { useDocumentStore } from "../../stores/document.ts";
import { useSettingsStore } from "../../stores/settings.ts";
import {
  useRecentFilesStore,
  type RecentFileItem,
} from "../../stores/recentFiles.ts";
import { useSmartDropdown } from "../../composables/smartDropdown";
import { getShortcutLabel } from "../../composables/shortcut";
import { fileService } from "../../services/fileService.ts";
import { exportCurrentDocToHtml, exportCurrentDocToPdf } from "../../export";
import { nextTick, onMounted, onUnmounted, ref, watch } from "vue";
// ================= 组件 =================
import Tooltip from "./Tooltip.vue";

// ================= 图标引入区 =================
import NewIcon from "../../assets/ui-icons/common/new.svg";
import OpenIcon from "../../assets/ui-icons/topbar/open.svg";
import RecentIcon from "../../assets/ui-icons/topbar/recent.svg";
import ChevronRightIcon from "../../assets/ui-icons/common/chevronRight.svg";
import SaveIcon from "../../assets/ui-icons/topbar/save.svg";
import ExportIcon from "../../assets/ui-icons/topbar/export.svg";
import CheckmarkIcon from "../../assets/ui-icons/common/checkmark.svg";
import MarkdownIcon from "../../assets/ui-icons/fileTypes/markdown.svg";
import MarkdownZipIcon from "../../assets/ui-icons/fileTypes/markdownZIP.svg";
import SettingsIcon from "../../assets/ui-icons/settings/settings.svg";
import HelpIcon from "../../assets/ui-icons/settings/help.svg";
import AboutFinchMarkIcon from "../../assets/ui-icons/settings/about.svg";

const docStore = useDocumentStore();
const settingsStore = useSettingsStore();
const recentFilesStore = useRecentFilesStore();

// ================= 设置弹窗页面类型 =================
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

// ================= 组件事件 =================
const emit = defineEmits<{
  (e: "close"): void;
  (e: "open-settings", section: SettingsSection): void;
}>();

// 普通菜单操作：执行前关闭菜单
const handleMenuAction = (action?: () => unknown) => {
  emit("close");
  if (action) void action();
};

// 最近文件浮动二级菜单：100ms 延迟关闭容错
const {
  isOpen: isRecentOpen,
  dropdownRef: recentMenuRef,
  openMenu: openRecentMenu,
  closeMenu: closeRecentMenu,
  toggleMenu: toggleRecentMenu,
  forceClose: forceCloseRecentMenu,
} = useSmartDropdown(100);

const handleOpenRecentItem = async (item: RecentFileItem) => {
  const meta = await fileService.getFileMetadata(item.path);
  if (!meta) {
    recentFilesStore.removeFile(item.path);
    return;
  }
  forceCloseRecentMenu();
  emit("close");
  await docStore.openFileAtPath(item.path);
};

// 默认给足容纳 10 条记录（约 320px）的空间，高窗口下不裁切
const recentListMaxHeight = ref(340);

const updateRecentListMaxHeight = async () => {
  if (!isRecentOpen.value) return;
  await nextTick();

  const triggerEl = recentMenuRef.value;
  const rect = triggerEl?.getBoundingClientRect();
  const top = rect ? rect.top : 80;
  const viewportMargin = 16;
  // 预留二级菜单上下 padding、分隔线以及“记录历史 / 清除历史”两行高度（约 88px）
  const footerReservedHeight = 88;
  const available =
    window.innerHeight - top - viewportMargin - footerReservedHeight;

  // 至少保留 2 行高度（约 64px），窗口充足时上限设为 420px
  recentListMaxHeight.value = Math.max(64, Math.min(420, available));
};

watch(isRecentOpen, (open) => {
  if (open) {
    void updateRecentListMaxHeight();
  }
});

onMounted(() => {
  window.addEventListener("resize", updateRecentListMaxHeight);
});

onUnmounted(() => {
  window.removeEventListener("resize", updateRecentListMaxHeight);
});
</script>

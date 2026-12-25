<!-- src/components/StatusBar.vue — 状态栏 -->

<template>
  <div
    class="relative h-[26px] bg-panel-bg text-[12px] text-text-muted select-none border-t border-subtle-border w-full"
  >
    <!-- ================= 左侧：文档导航 + 工作区切换 ================= -->
    <div class="absolute left-1 top-0 h-full flex items-center z-10 min-w-0">
      <!-- ================= 大纲视图按钮 ================= -->
      <Tooltip
        v-if="settingsStore.activeWorkspace === 'editor'"
        :content="$t('statusBar.outline')"
        :shortcut="getShortcutLabel('show-outline-view')"
        placement="top"
      >
        <button
          @click="docStore.toggleSidebar('outline')"
          class="h-[25px] px-3 shrink-0 flex items-center justify-center rounded-md transition-colors"
          :class="
            docStore.currentSidebarView === 'outline'
              ? 'bg-primary/10 text-primary font-medium'
              : 'hover:bg-black/5 dark:hover:bg-white/10 text-text-secondary'
          "
        >
          <OutlineIcon class="w-4 h-4" />
        </button>
      </Tooltip>

      <!-- ================= 当前目录视图按钮（仅编辑器工作区显示） ================= -->
      <Tooltip
        v-if="settingsStore.activeWorkspace === 'editor'"
        :content="$t('statusBar.folder')"
        :shortcut="getShortcutLabel('show-folder-view')"
        placement="top"
      >
        <button
          @click="docStore.toggleSidebar('folder')"
          class="h-[25px] px-3 shrink-0 flex items-center justify-center rounded-md transition-colors"
          :class="
            docStore.currentSidebarView === 'folder'
              ? 'bg-primary/10 text-primary font-medium'
              : 'hover:bg-black/5 dark:hover:bg-white/10 text-text-secondary'
          "
        >
          <FolderIcon class="w-4 h-4" />
        </button>
      </Tooltip>

      <!-- 文档导航与工作区切换分割线 -->
      <!-- <div class="w-px h-3 bg-subtle-border mx-1 shrink-0"></div> -->

      <!-- ================= 工作区分段切换器 ================= -->
      <!-- <div
        class="inline-flex items-center gap-0.5 p-[2px] rounded-lg bg-black/5 dark:bg-white/5 shrink-0"
      > -->
      <!-- 编辑器工作区 -->
      <!-- <Tooltip
          :content="`${$t('statusBar.editor')}\n${$t('statusBar.editorDescription')}`"
          placement="top"
        >
          <button
            @click="settingsStore.setWorkspace('editor')"
            class="h-[21px] px-2 flex items-center justify-center gap-1.5 rounded-md shrink-0 transition-all duration-150"
            :class="
              settingsStore.activeWorkspace === 'editor'
                ? 'bg-panel-bg text-primary shadow-sm font-medium'
                : 'text-text-secondary hover:text-text-main'
            "
          >
            <EditorWorkspaceIcon class="w-4 h-4 shrink-0" />
            <span>{{ $t("statusBar.editor") }}</span>
          </button>
        </Tooltip> -->

      <!-- 笔记本工作区 -->
      <!-- <Tooltip
          :content="`${$t('statusBar.notebook')}\n${$t('statusBar.notebookDescription')}`"
          placement="top"
        >
          <button
            @click="settingsStore.setWorkspace('notebook')"
            class="h-[21px] px-2 flex items-center justify-center gap-1.5 rounded-md shrink-0 transition-all duration-150"
            :class="
              settingsStore.activeWorkspace === 'notebook'
                ? 'bg-panel-bg text-primary shadow-sm font-medium'
                : 'text-text-secondary hover:text-text-main'
            "
          >
            <NotebookWorkspaceIcon class="w-4 h-4 shrink-0" />
            <span>{{ $t("statusBar.notebook") }}</span>
          </button>
        </Tooltip> -->
      <!-- </div> -->
    </div>

    <!-- ================= 中间：字符统计 ================= -->
    <div
      class="absolute left-1/2 top-0 -translate-x-1/2 h-full flex items-center z-20"
      ref="wordCountRef"
    >
      <Tooltip :content="$t('statusBar.wordCountTitle')" placement="top">
        <button
          @click="toggleWordCount"
          class="h-[25px] px-3 flex items-center gap-1 rounded-md shrink-0 transition-colors"
          :class="
            isWordCountOpen
              ? 'bg-primary/10 text-primary font-medium'
              : 'hover:bg-black/5 dark:hover:bg-white/10 text-text-secondary'
          "
        >
          <span dir="auto">
            {{ stats.wordCount }}
            {{ $t(`statusBar.${pickUnitKey("word", stats.wordCount)}`) }}
          </span>
        </button>
      </Tooltip>

      <!-- 字数统计详细数据弹窗（向上弹出） -->
      <div
        v-show="isWordCountOpen"
        class="absolute bottom-[100%] left-1/2 -translate-x-1/2 z-50 mb-1"
      >
        <div
          class="bg-popover border border-popover-border rounded-xl shadow-xl w-[220px] p-3.5 text-text-main text-xs"
        >
          <!-- 1. 顶部小标题 -->
          <!-- <div
            class="flex items-center justify-center pb-2 mb-2.5 border-b border-subtle-border"
          >
            <span class="font-medium text-text-main text-[11px] tracking-wider">
              {{ $t("statusBar.wordCountTitle") }}
            </span>
          </div> -->

          <!-- 2. 核心数据四宫格（字符、字/词、块、行） -->
          <div class="grid grid-cols-2 gap-2 mb-2.5">
            <!-- 字符 -->
            <div
              class="bg-black/5 dark:bg-white/5 rounded-lg p-2 flex flex-col items-center justify-center"
            >
              <span class="text-base font-semibold text-text-main font-mono">
                {{ stats.charCount }}
              </span>
              <span dir="auto" class="text-[10px] text-text-muted mt-0.5">
                {{ $t(`statusBar.${pickUnitKey("char", stats.charCount)}`) }}
              </span>
            </div>

            <!-- 字 -->
            <div
              class="bg-black/5 dark:bg-white/5 rounded-lg p-2 flex flex-col items-center justify-center"
            >
              <span class="text-base font-semibold text-text-main font-mono">
                {{ stats.wordCount }}
              </span>
              <span dir="auto" class="text-[10px] text-text-muted mt-0.5">
                {{ $t(`statusBar.${pickUnitKey("word", stats.wordCount)}`) }}
              </span>
            </div>

            <!-- 行 -->
            <div
              class="bg-black/5 dark:bg-white/5 rounded-lg p-2 flex flex-col items-center justify-center"
            >
              <span class="text-base font-semibold text-text-main font-mono">
                {{ stats.lines }}
              </span>
              <span dir="auto" class="text-[10px] text-text-muted mt-0.5">
                {{ $t(`statusBar.${pickUnitKey("line", stats.lines)}`) }}
              </span>
            </div>

            <!-- 块 -->
            <div
              class="bg-black/5 dark:bg-white/5 rounded-lg p-2 flex flex-col items-center justify-center"
            >
              <span class="text-base font-semibold text-text-main font-mono">
                {{ stats.blocks }}
              </span>
              <span dir="auto" class="text-[10px] text-text-muted mt-0.5">
                {{ $t(`statusBar.${pickUnitKey("block", stats.blocks)}`) }}
              </span>
            </div>
          </div>

          <!-- 3. 预计阅读时间卡片 -->
          <div
            dir="auto"
            class="bg-primary/10 text-primary rounded-lg p-2 flex flex-col items-center justify-center text-center mb-2.5"
          >
            <span class="text-base font-semibold font-mono">
              {{ formatReadingDuration(stats.readingTime, t) }}
            </span>
            <span dir="auto" class="text-[10px] opacity-80 mt-0.5">
              {{ $t("statusBar.readingTime") }}
            </span>
          </div>

          <!-- 4. 底部文件时间元数据 -->
          <div
            class="flex flex-col gap-1 text-[10px] text-text-muted pt-2 border-t border-subtle-border"
          >
            <div class="flex justify-between items-center">
              <span>{{ $t("statusBar.createdAt") }}</span>
              <span class="font-mono">
                {{ formatTime(docStore.activeTab?.createdAt) }}
              </span>
            </div>

            <div class="flex justify-between items-center">
              <span>{{ $t("statusBar.modifiedAt") }}</span>
              <span class="font-mono">
                {{ formatTime(docStore.activeTab?.modifiedAt) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ================= 右侧：视图与模式控制 ================= -->
    <div class="absolute right-1 top-0 h-full flex items-center z-10 shrink-0">
      <!-- 1. 只读/编辑模式（标签级） -->
      <Tooltip
        :content="
          isReadOnly
            ? $t('statusBar.tooltipUnlock')
            : $t('statusBar.tooltipLock')
        "
        placement="top"
      >
        <button
          @click="docStore.toggleTabReadOnly()"
          class="h-[25px] w-9 shrink-0 flex items-center justify-center transition-colors border-l border-subtle-border"
          :class="
            isReadOnly
              ? 'text-primary bg-primary/10 font-medium'
              : 'hover:bg-black/5 dark:hover:bg-white/10 text-text-secondary'
          "
        >
          <component
            :is="isReadOnly ? ReadOnlyModeIcon : EditModeIcon"
            class="w-4 h-4"
          />
        </button>
      </Tooltip>

      <!-- 2. 专注模式（全局会话态） -->
      <Tooltip :content="$t('statusBar.tooltipFocusMode')" placement="top">
        <button
          @click="settingsStore.toggleFocusMode()"
          class="h-[25px] w-9 shrink-0 flex items-center justify-center transition-colors border-l border-subtle-border"
          :class="
            settingsStore.isFocusMode
              ? 'text-primary bg-primary/10 font-medium'
              : 'hover:bg-black/5 dark:hover:bg-white/10 text-text-secondary'
          "
        >
          <FocusModeIcon class="w-4 h-4" />
        </button>
      </Tooltip>

      <!-- 3. 打字机模式（全局会话态） -->
      <Tooltip :content="$t('statusBar.tooltipTypewriterMode')" placement="top">
        <button
          @click="settingsStore.toggleTypewriterMode()"
          class="h-[25px] w-9 shrink-0 flex items-center justify-center transition-colors border-l border-subtle-border"
          :class="
            settingsStore.isTypewriterMode
              ? 'text-primary bg-primary/10 font-medium'
              : 'hover:bg-black/5 dark:hover:bg-white/10 text-text-secondary'
          "
        >
          <TypewriterModeIcon class="w-4 h-4" />
        </button>
      </Tooltip>

      <!-- 4. 源代码模式（标签级） -->
      <Tooltip
        :content="
          isSourceMode
            ? $t('statusBar.tooltipSourceExit')
            : $t('statusBar.tooltipSourceEnter')
        "
        :shortcut="getShortcutLabel('toggle-source-mode')"
        placement="top"
      >
        <button
          @click="docStore.toggleTabSourceMode()"
          class="h-[25px] px-3 shrink-0 flex items-center gap-1.5 transition-colors border-l border-subtle-border"
          :class="
            isSourceMode
              ? 'text-primary bg-primary/10 font-medium'
              : 'hover:bg-black/5 dark:hover:bg-white/10 text-text-secondary'
          "
        >
          <SourceModeIcon class="w-3.5 h-3.5" />
          <span>
            {{
              isSourceMode
                ? $t("statusBar.exitSourceMode")
                : $t("statusBar.sourceMode")
            }}
          </span>
        </button>
      </Tooltip>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useDocumentStore } from "../stores/document.ts";
import { useSettingsStore } from "../stores/settings.ts";
import {
  computeDocumentStats,
  formatReadingDuration,
  pickUnitKey,
  refreshTabStats,
} from "../stores/wordStats.ts";
import { useSmartDropdown } from "../composables/smartDropdown";
import { useI18n } from "vue-i18n";
import { getShortcutLabel } from "../composables/shortcut.ts";
// UI 组件
import Tooltip from "./widgets/Tooltip.vue";

// 基础图标
import OutlineIcon from "../assets/ui-icons/statusBar/outline.svg";
import FolderIcon from "../assets/ui-icons/statusBar/folder.svg";

// 工作区图标
import EditorWorkspaceIcon from "../assets/ui-icons/statusBar/editor.svg";
import NotebookWorkspaceIcon from "../assets/ui-icons/statusBar/notebook.svg";

// 模式图标
import EditModeIcon from "../assets/ui-icons/statusBar/editMode.svg";
import ReadOnlyModeIcon from "../assets/ui-icons/statusBar/readOnlyMode.svg";
import FocusModeIcon from "../assets/ui-icons/statusBar/focusMode.svg";
import TypewriterModeIcon from "../assets/ui-icons/statusBar/typewriterMode.svg";
import SourceModeIcon from "../assets/ui-icons/statusBar/sourceMode.svg";

const docStore = useDocumentStore();
const settingsStore = useSettingsStore();
const { t } = useI18n();

const isReadOnly = computed(() => Boolean(docStore.activeTab?.isReadOnly));
const isSourceMode = computed(() => Boolean(docStore.activeTab?.isSourceMode));

// ================= 字数统计逻辑 =================
const stats = computed(() => {
  // 显式读取版本与正文，确保编辑或切标签时立即重算
  void docStore.activeContentVersion;

  const tabId = docStore.activeTabId;
  const content = tabId ? (docStore.tabContents[tabId] ?? "") : "";

  if (!tabId) {
    return computeDocumentStats("");
  }

  return refreshTabStats(tabId, content);
});

// ================= 字数统计下拉 =================
const {
  isOpen: isWordCountOpen,
  dropdownRef: wordCountRef,
  toggleMenu: toggleWordCount,
} = useSmartDropdown(200);

// 时间格式化函数
const formatTime = (timestamp: number | null | undefined) => {
  if (!timestamp) return t("statusBar.notSaved");

  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day} ${hours}:${minutes}`;
};
</script>

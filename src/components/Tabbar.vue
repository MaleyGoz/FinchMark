<!-- src/components/Tabbar.vue — 标签栏 -->

<template>
  <!-- 中间：多标签区域 -->
  <div
    ref="tabAreaRef"
    class="flex-[1_1_240px] min-w-0 flex items-center h-full px-2 gap-1 z-10"
  >
    <!-- 标签显示区域 -->
    <div
      ref="tabListRef"
      class="relative flex-none min-w-0 flex items-center h-full overflow-hidden"
      :class="{ 'pointer-events-none': isDragging }"
      :style="{
        width: `${visibleTabItems.length * tabWidth + Math.max(0, visibleTabItems.length - 1) * 4}px`,
      }"
    >
      <TransitionGroup
        name="finch-tab"
        tag="div"
        class="flex items-center h-full gap-1 w-full"
      >
        <!-- 只渲染当前可见的标签 -->
        <div
          v-for="item in visibleTabItems"
          :key="item.tab.id"
          :data-tab-id="item.tab.id"
          :data-active-tab="docStore.activeTabId === item.tab.id"
          class="group relative flex items-center h-8 px-3 rounded-md text-[12px] cursor-pointer transition-colors shrink-0"
          :style="[
            {
              width: `${tabWidth}px`,
              flex: `0 0 ${tabWidth}px`,
            },
            docStore.activeTabId === item.tab.id
              ? {
                  borderColor: 'var(--finch-border-subtle)',
                }
              : {},
          ]"
          :class="[
            isDragging && draggingTabId === item.tab.id
              ? 'opacity-0 pointer-events-none'
              : docStore.activeTabId === item.tab.id
                ? 'bg-editor-bg shadow-sm text-text-main font-medium border border-subtle-border/60'
                : 'text-text-main hover:bg-black/5 dark:hover:bg-white/10',
          ]"
          @mouseenter="hoveredTabId = item.tab.id"
          @mouseleave="if (hoveredTabId === item.tab.id) hoveredTabId = null;"
          @pointerdown="onTabPointerDown(item.tab.id, item.index, $event)"
          @click.stop="handleTabClick(item.tab.id, $event)"
          @mousedown="onTabMouseDown($event, item.tab.id)"
          @contextmenu="openTabContextMenu($event, item.tab.id)"
        >
          <!-- 标签名 / 原地重命名输入框 -->
          <div class="flex-1 min-w-0 overflow-hidden">
            <input
              v-if="renamingTabId === item.tab.id"
              ref="renameInputRef"
              v-model="renameDraft"
              type="text"
              class="w-full h-5 px-1 text-[12px] rounded bg-white dark:bg-gray-900 text-text-main border border-primary outline-none"
              @click.stop
              @mousedown.stop
              @keydown.enter.stop.prevent="
                commitInlineRename(item.tab.id, true)
              "
              @keydown.esc.stop.prevent="cancelInlineRename"
              @blur="commitInlineRename(item.tab.id, false)"
            />
            <Tooltip
              v-else
              variant="tab"
              :max-width="420"
              :tone="
                item.tab.isFileMissing
                  ? 'danger'
                  : item.tab.isExternallyModified
                    ? 'warning'
                    : 'default'
              "
              :content="getTabTooltipContent(item.tab)"
              placement="bottom"
            >
              <span
                class="block w-full truncate"
                :class="{
                  'text-amber-600 dark:text-amber-400':
                    item.tab.isExternallyModified || item.tab.isFileMissing,
                }"
              >
                {{ item.tab.fileName }}
              </span>
            </Tooltip>
          </div>

          <!-- 右侧单一容器：脏标记与关闭按钮严格互斥 -->
          <div
            class="flex items-center justify-center w-4 h-4 flex-shrink-0 ml-1"
          >
            <Tooltip
              v-if="shouldShowCloseAction(item.tab)"
              :content="$t('topbar.closeTab')"
              :shortcut="getShortcutLabel('close-active-tab')"
              placement="bottom"
            >
              <button
                type="button"
                class="w-4 h-4 rounded-sm flex items-center justify-center text-text-muted hover:text-text-main hover:bg-black/10 dark:hover:bg-white/20 transition-colors"
                @click.stop="closeTabWithCheck(item.tab.id)"
              >
                <svg
                  class="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </Tooltip>

            <span
              v-else-if="item.tab.isDirty"
              class="w-4 h-4 flex items-center justify-center text-primary text-lg leading-none select-none pointer-events-none"
            >
              •
            </span>
          </div>

          <!-- 相邻两个标签都未激活时显示分隔线 -->
          <div
            v-if="
              item.index < docStore.tabs.length - 1 &&
              visibleTabItems.some((next) => next.index === item.index + 1) &&
              docStore.activeTabId !== item.tab.id &&
              docStore.activeTabId !== docStore.tabs[item.index + 1].id
            "
            class="absolute -right-[2.5px] top-1/2 -translate-y-1/2 w-px h-4 bg-gray-300 dark:bg-white/15 pointer-events-none"
          ></div>
        </div>
      </TransitionGroup>

      <!-- 选中横线 overlay（按选区连续段绘制，段与段之间无缝） -->
      <div
        v-for="seg in selectedSegments"
        :key="`${seg.startIndex}-${seg.endIndex}`"
        class="absolute bottom-0 h-[2px] rounded-full bg-primary pointer-events-none"
        :style="{ left: `${seg.left}px`, width: `${seg.width}px` }"
      ></div>
    </div>

    <!-- More tabs -->
    <div v-if="hasTabOverflow" ref="tabsMenuRef" class="relative flex-shrink-0">
      <Tooltip :content="$t('topbar.menu') + ' - All Tabs'" placement="bottom">
        <button
          class="w-8 h-8 rounded-md flex items-center justify-center text-text-secondary/70 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          @click.stop="isTabsMenuOpen = !isTabsMenuOpen"
        >
          <MoreTabsIcon class="w-5 h-5" />
        </button>
      </Tooltip>

      <!-- 全部标签下拉列表 -->
      <div
        v-if="isTabsMenuOpen"
        class="absolute top-full right-0 mt-2 w-64 max-h-80 overflow-y-auto global-scrollbar-compact rounded-lg border border-subtle-border bg-app-bg shadow-xl z-[9999] py-1"
        @click.stop
      >
        <button
          v-for="tab in docStore.tabs"
          :key="tab.id"
          class="w-full flex items-center gap-2 px-3 py-2 text-left text-xs transition-colors"
          :class="
            docStore.activeTabId === tab.id
              ? 'bg-black/5 dark:bg-white/10 text-text-main'
              : 'text-text-secondary hover:bg-black/5 dark:hover:bg-white/10'
          "
          @click="selectTabFromMenu(tab.id)"
        >
          <!-- 有文件路径时显示完整路径 Tooltip -->
          <Tooltip
            v-if="tab.filePath"
            class="flex-1 min-w-0"
            :content="tab.filePath"
            placement="bottom"
          >
            <span class="block w-full min-w-0 truncate">
              {{ tab.fileName }}
            </span>
          </Tooltip>

          <!-- 没有文件路径时直接显示文件名 -->
          <span v-else class="block flex-1 min-w-0 truncate">
            {{ tab.fileName }}
          </span>

          <!-- 未保存状态 -->
          <span
            v-if="tab.isDirty"
            class="text-primary text-base leading-none flex-shrink-0"
          >
            •
          </span>

          <!-- 当前激活标签 -->
          <CheckmarkIcon
            v-if="docStore.activeTabId === tab.id"
            class="w-3.5 h-3.5 text-primary flex-shrink-0"
          />
        </button>
      </div>
    </div>

    <!-- 新建标签 -->
    <Tooltip
      class="flex-shrink-0"
      :content="$t('topbar.newTab')"
      :shortcut="getShortcutLabel('create-new-tab')"
      placement="bottom"
    >
      <button
        class="w-8 h-8 rounded-md flex items-center justify-center text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        @click.stop="createNewTab"
      >
        <NewIcon class="w-5 h-5" />
      </button>
    </Tooltip>

    <!-- 标签右键菜单 -->
    <div
      v-if="isContextMenuOpen"
      ref="contextMenuRef"
      class="fixed z-[10000] w-max min-w-[180px] py-1 rounded-lg border border-popover-border bg-popover shadow-xl"
      :style="{
        left: `${contextMenuPosition.x}px`,
        top: `${contextMenuPosition.y}px`,
      }"
      @click.stop
    >
      <!-- 1. 关闭组 -->
      <button
        type="button"
        class="w-full min-h-8 py-1.5 px-3 flex items-center justify-between gap-6 rounded-lg text-left text-xs text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        @click="closeContextTargetTab"
      >
        <span class="whitespace-nowrap">{{ contextCloseLabel }}</span>
        <span
          class="text-[11px] text-text-muted whitespace-nowrap shrink-0 finch-shortcut"
        >
          {{ getShortcutLabel("close-active-tab") }}
        </span>
      </button>

      <button
        type="button"
        :disabled="!canCloseOtherTabs"
        class="w-full min-h-8 py-1.5 px-3 flex items-center justify-between gap-6 rounded-lg text-left text-xs transition-colors"
        :class="
          canCloseOtherTabs
            ? 'text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer'
            : 'text-text-muted opacity-50 cursor-default'
        "
        @click="closeOtherTabs"
      >
        <span class="whitespace-nowrap">{{ $t("topbar.closeOtherTabs") }}</span>
      </button>

      <button
        type="button"
        :disabled="!canCloseTabsToRight"
        class="w-full min-h-8 py-1.5 px-3 flex items-center justify-between gap-6 rounded-lg text-left text-xs transition-colors"
        :class="
          canCloseTabsToRight
            ? 'text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer'
            : 'text-text-muted opacity-50 cursor-default'
        "
        @click="closeTabsToRight"
      >
        <span class="whitespace-nowrap">{{
          $t("topbar.closeTabsToRight")
        }}</span>
      </button>

      <button
        type="button"
        :disabled="!canCloseAllTabs"
        class="w-full min-h-8 py-1.5 px-3 flex items-center justify-between gap-6 rounded-lg text-left text-xs transition-colors"
        :class="
          canCloseAllTabs
            ? 'text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer'
            : 'text-text-muted opacity-50 cursor-default'
        "
        @click="closeAllTabs"
      >
        <span class="whitespace-nowrap">{{ $t("topbar.closeAllTabs") }}</span>
      </button>

      <!-- 分隔线 -->
      <div class="my-1 border-t border-subtle-border"></div>

      <!-- 2. 重命名 -->
      <button
        type="button"
        class="w-full min-h-8 py-1.5 px-3 flex items-center justify-between gap-6 rounded-lg text-left text-xs text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        @click="renameContextTargetTab"
      >
        <span class="whitespace-nowrap">{{ $t("topbar.rename") }}</span>
        <span
          class="text-[11px] text-text-muted whitespace-nowrap shrink-0 finch-shortcut"
        >
          {{ getShortcutLabel("rename-active-tab") }}
        </span>
      </button>

      <!-- 分隔线 -->
      <div class="my-1 border-t border-subtle-border"></div>

      <!-- 3. 打开所在文件夹 -->
      <button
        type="button"
        :disabled="!canOpenContainingFolder"
        class="w-full min-h-8 py-1.5 px-3 flex items-center justify-between gap-6 rounded-lg text-left text-xs transition-colors"
        :class="
          canOpenContainingFolder
            ? 'text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer'
            : 'text-text-muted opacity-50 cursor-default'
        "
        @click="openContextContainingFolder"
      >
        <span class="whitespace-nowrap">{{
          $t("topbar.openContainingFolder")
        }}</span>
      </button>

      <!-- 分隔线 -->
      <div class="my-1 border-t border-subtle-border"></div>

      <!-- 4. 恢复已关闭标签 -->
      <button
        type="button"
        :disabled="!docStore.canRestoreClosedTab"
        class="w-full min-h-8 py-1.5 px-3 flex items-center justify-between gap-6 rounded-lg text-left text-xs transition-colors"
        :class="
          docStore.canRestoreClosedTab
            ? 'text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer'
            : 'text-text-muted opacity-50 cursor-default'
        "
        @click="restoreClosedTabFromMenu"
      >
        <span class="whitespace-nowrap">{{
          $t("topbar.restoreClosedTab")
        }}</span>
        <span
          class="text-[11px] text-text-muted whitespace-nowrap shrink-0 finch-shortcut"
        >
          {{ getShortcutLabel("restore-closed-tab") }}
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
// ============================================================
// 分区 1：依赖导入
// ============================================================
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
const { t } = useI18n();
import { useDocumentStore } from "../stores/document.ts";
import { useSettingsStore } from "../stores/settings.ts";
import { getShortcutLabel } from "../composables/shortcut";
import {
  fileService,
  getDirectoryPath,
  sanitizeFileBaseName,
} from "../services/fileService.ts";

// UI 组件
import Tooltip from "./widgets/Tooltip.vue";

// SVG 图标
import MoreTabsIcon from "../assets/ui-icons/topbar/moreTabs.svg";
import NewIcon from "../assets/ui-icons/common/new.svg";
import CheckmarkIcon from "../assets/ui-icons/common/checkmark.svg";

// ============================================================
// 分区 2：store 与基础状态
// ============================================================
// Pinia store 实例
const docStore = useDocumentStore();
const settingsStore = useSettingsStore();

// 标签栏外层区域引用
const tabAreaRef = ref<HTMLElement | null>(null);

// 标签列表容器引用（用于稳定槽位中线计算）
const tabListRef = ref<HTMLElement | null>(null);

// 标签区域实际可用宽度
const tabsAreaWidth = ref(0);

// 当前统一标签宽度
const tabWidth = ref(180);

// 当前最多可见标签数量
const visibleCapacity = ref(1);

// 是否显示 More tabs 溢出按钮
const hasTabOverflow = ref(false);

// More tabs 下拉菜单容器引用
const tabsMenuRef = ref<HTMLElement | null>(null);

// More tabs 下拉菜单是否打开
const isTabsMenuOpen = ref(false);

// 标签右键菜单容器引用
const contextMenuRef = ref<HTMLElement | null>(null);

// 标签右键菜单是否打开
const isContextMenuOpen = ref(false);

// 右键菜单目标标签 ID（用于判断菜单项可用性）
const contextTargetTabId = ref<string | null>(null);

// 右键菜单屏幕坐标
const contextMenuPosition = ref({ x: 0, y: 0 });

// 当前右键打开的标签 ID
const contextMenuTabId = ref<string | null>(null);

// 当前鼠标悬停的标签 ID
const hoveredTabId = ref<string | null>(null);

// 拖拽态（供 visibleTabItems 停用 active 替换 + 渲染透明度）
const isDragging = ref(false);

// 当前正在被拖拽的标签 ID
const draggingTabId = ref<string | null>(null);

// 是否刚刚发生过拖拽（用于吞掉拖拽后紧跟的 click）
const justDragged = ref(false);

// 标签宽度极值
const TAB_MIN_WIDTH = 100;
const TAB_MAX_WIDTH = 180;

// 固定按钮尺寸 / 间距
const BUTTON_WIDTH = 32;
const GAP = 4;
const HORIZONTAL_PADDING = 56;

// 标签栏尺寸变化的 ResizeObserver
let tabAreaResizeObserver: ResizeObserver | null = null;

// 标签布局计算 rAF 句柄
let layoutFrame = 0;

// ============================================================
// 分区 3：右键菜单计算与操作
// ============================================================
// 当前右键标签在 tabs 数组中的索引
const contextMenuTabIndex = computed(() =>
  docStore.tabs.findIndex((tab) => tab.id === contextMenuTabId.value),
);

// 是否可以"关闭其他标签"
const canCloseOtherTabs = computed(
  () => docStore.tabs.length > 1 && contextMenuTabIndex.value !== -1,
);

// 是否可以"关闭右侧标签"
const canCloseTabsToRight = computed(
  () =>
    contextMenuTabIndex.value !== -1 &&
    contextMenuTabIndex.value < docStore.tabs.length - 1,
);

// 当前右键选中的标签对象
const contextTargetTab = computed(
  () => docStore.tabs.find((tab) => tab.id === contextMenuTabId.value) ?? null,
);

// 是否可以"关闭全部标签"
const canCloseAllTabs = computed(() => docStore.tabs.length > 1);

// 是否可以"打开所在文件夹"
const canOpenContainingFolder = computed(() => {
  const tab = contextTargetTab.value;
  if (!tab || !tab.filePath || tab.isFileMissing) return false;
  return Boolean(getDirectoryPath(tab.filePath));
});

// 右键菜单第一项文字（选区 > 1 时显示 "关闭标签(N)"）
const contextCloseLabel = computed(() => {
  const id = contextMenuTabId.value;
  if (
    id &&
    docStore.selectedTabIds.has(id) &&
    docStore.selectedTabIds.size > 1
  ) {
    return `${t("topbar.closeTab")}(${docStore.selectedTabIds.size})`;
  }
  return t("topbar.closeTab");
});

// 关闭右键菜单
const closeContextMenu = () => {
  isContextMenuOpen.value = false;
  contextMenuTabId.value = null;
  contextTargetTabId.value = null;
};

// 打开标签右键菜单
const openTabContextMenu = (event: MouseEvent, id: string) => {
  event.preventDefault();
  event.stopPropagation();

  // 右键未选中的 tab 时清空选区（Chrome 行为）
  if (!docStore.selectedTabIds.has(id)) {
    docStore.clearTabSelection();
  }

  const menuWidth = 200;
  const menuHeight = 160;
  const padding = 8;
  const x = Math.min(event.clientX, window.innerWidth - menuWidth - padding);
  const y = Math.min(event.clientY, window.innerHeight - menuHeight - padding);
  isTabsMenuOpen.value = false;

  contextMenuTabId.value = id;
  contextTargetTabId.value = id;
  contextMenuPosition.value = {
    x: Math.max(padding, x),
    y: Math.max(padding, y),
  };

  isContextMenuOpen.value = true;
};

// 关闭右键目标标签（选区 > 1 且它在选区内时关整个选区）
const closeContextTargetTab = () => {
  const id = contextMenuTabId.value;
  const closeMultiple = Boolean(
    id && docStore.selectedTabIds.has(id) && docStore.selectedTabIds.size > 1,
  );
  closeContextMenu();
  if (closeMultiple) {
    void docStore.closeSelectedTabs();
  } else if (id) {
    closeTabWithCheck(id);
  }
};

// 关闭其他标签（保留右键目标）
const closeOtherTabs = () => {
  const targetId = contextMenuTabId.value;
  if (!targetId) return;
  const ids = docStore.tabs
    .filter((tab) => tab.id !== targetId)
    .map((tab) => tab.id);
  closeContextMenu();
  void docStore.closeTabsBatch(ids);
};

// 关闭右键目标右侧的全部标签
const closeTabsToRight = () => {
  const index = contextMenuTabIndex.value;
  if (index === -1) return;
  const ids = docStore.tabs.slice(index + 1).map((tab) => tab.id);
  closeContextMenu();
  void docStore.closeTabsBatch(ids);
};

// 关闭全部标签
const closeAllTabs = () => {
  const ids = docStore.tabs.map((tab) => tab.id);
  closeContextMenu();
  void docStore.closeTabsBatch(ids);
};

// 打开右键目标所在文件夹
async function openContextContainingFolder() {
  const tab = contextTargetTab.value;
  closeContextMenu();
  if (!tab?.filePath || tab.isFileMissing) return;
  const dir = getDirectoryPath(tab.filePath);
  if (!dir) return;
  await fileService.openContainingFolder(tab.filePath);
}

// 从右键菜单恢复最近关闭的标签
const restoreClosedTabFromMenu = () => {
  closeContextMenu();
  void docStore.restoreLastClosedTab();
};

// ============================================================
// 分区 4：标签内联重命名
// ============================================================
// 正在重命名的标签 ID
const renamingTabId = ref<string | null>(null);

// 重命名草稿
const renameDraft = ref("");

// 重命名输入框引用
const renameInputRef = ref<HTMLInputElement | null>(null);

// 是否正在提交重命名（防抖）
const isCommittingRename = ref(false);

// 进入内联重命名编辑态并聚焦/全选
async function startInlineRename(tabId: string) {
  const targetTab = docStore.tabs.find((t) => t.id === tabId);
  if (!targetTab) return;
  isCommittingRename.value = false;
  renamingTabId.value = tabId;
  renameDraft.value = targetTab.fileName;

  await nextTick();
  const inputEl = Array.isArray(renameInputRef.value)
    ? renameInputRef.value[0]
    : renameInputRef.value;
  inputEl?.focus();
  inputEl?.select();
}

// 提交内联重命名（Enter 或失焦触发）
async function commitInlineRename(tabId: string, fromEnter = false) {
  if (isCommittingRename.value) return;
  if (renamingTabId.value !== tabId) return;

  const nextName = renameDraft.value;
  isCommittingRename.value = true;
  try {
    const rawStem = nextName.normalize("NFC").trim();
    const lower = rawStem.toLowerCase();
    const stemOnly = lower.endsWith(".mdz")
      ? rawStem.slice(0, -4)
      : lower.endsWith(".md")
        ? rawStem.slice(0, -3)
        : rawStem;
    const cleanedCheck = sanitizeFileBaseName(stemOnly, "", 48);

    if (!cleanedCheck) {
      // 非法输入：Enter 保持编辑态重选，失焦时静默退出
      if (fromEnter) {
        await nextTick();
        const inputEl = Array.isArray(renameInputRef.value)
          ? renameInputRef.value[0]
          : renameInputRef.value;
        inputEl?.focus();
        inputEl?.select();
      } else {
        renamingTabId.value = null;
      }
      return;
    }

    await docStore.renameTab(tabId, nextName);
    renamingTabId.value = null;
  } finally {
    isCommittingRename.value = false;
  }
}

// 取消内联重命名
function cancelInlineRename() {
  renamingTabId.value = null;
  renameDraft.value = "";
}

// 从右键菜单触发重命名
async function renameContextTargetTab() {
  const targetId =
    contextTargetTabId.value ?? contextMenuTabId.value ?? docStore.activeTabId;
  closeContextMenu();
  if (!targetId) return;
  await startInlineRename(targetId);
}

// ============================================================
// 分区 5：标签布局与可见性计算
// ============================================================
// 判断标签是否处于激活状态
function isActiveTab(tab: (typeof docStore.tabs)[number]): boolean {
  return docStore.activeTabId === tab.id;
}

// 判断标签是否为"全新空白未命名标签"
function isFreshBlankUntitledTab(tab: (typeof docStore.tabs)[number]): boolean {
  return !tab.filePath && docStore.isTabContentBlank(tab.id);
}

// 根据状态决定显示关闭按钮还是脏标记
function shouldShowCloseAction(tab: (typeof docStore.tabs)[number]): boolean {
  const isHovered = hoveredTabId.value === tab.id;
  if (isActiveTab(tab)) {
    if (isFreshBlankUntitledTab(tab)) return true;
    if (tab.isDirty) return isHovered;
    return true;
  }
  return isHovered;
}

// 重算标签宽度 / 可见容量 / 溢出状态
const updateTabLayout = () => {
  if (layoutFrame) {
    cancelAnimationFrame(layoutFrame);
  }
  layoutFrame = requestAnimationFrame(() => {
    const area = tabAreaRef.value;
    if (!area) return;

    const widthWithoutMore =
      area.clientWidth - HORIZONTAL_PADDING - BUTTON_WIDTH - GAP;
    const capacityWithoutMore = Math.max(
      1,
      Math.floor((widthWithoutMore + GAP) / (TAB_MIN_WIDTH + GAP)),
    );
    const overflowed = docStore.tabs.length > capacityWithoutMore;
    hasTabOverflow.value = overflowed;

    if (!overflowed) {
      isTabsMenuOpen.value = false;
    }

    tabsAreaWidth.value = Math.max(
      0,
      widthWithoutMore - (overflowed ? BUTTON_WIDTH + GAP : 0),
    );
    visibleCapacity.value = Math.max(
      1,
      Math.floor((tabsAreaWidth.value + GAP) / (TAB_MIN_WIDTH + GAP)),
    );

    const visibleCount = Math.min(docStore.tabs.length, visibleCapacity.value);
    if (visibleCount > 0) {
      const calculatedWidth =
        (tabsAreaWidth.value - (visibleCount - 1) * GAP) / visibleCount;
      tabWidth.value = Math.min(
        TAB_MAX_WIDTH,
        Math.max(TAB_MIN_WIDTH, calculatedWidth),
      );
    } else {
      tabWidth.value = TAB_MAX_WIDTH;
    }
  });
};

// 计算当前应显示的标签列表（溢出时用 active 替换末尾；拖拽中停用该替换，只显示前 capacity 个）
const visibleTabItems = computed(() => {
  const tabs = docStore.tabs;
  const capacity = visibleCapacity.value;

  if (tabs.length <= capacity) {
    return tabs.map((tab, index) => ({ tab, index }));
  }
  // 拖拽中：停用 active 替换，只显示前 capacity 个（B3）
  if (isDragging.value) {
    return tabs.slice(0, capacity).map((tab, index) => ({ tab, index }));
  }

  const firstTabs = tabs.slice(0, capacity - 1);
  const activeIndex = tabs.findIndex((tab) => tab.id === docStore.activeTabId);
  if (activeIndex === -1) {
    return firstTabs.map((tab, index) => ({ tab, index }));
  }
  if (activeIndex < capacity) {
    return tabs.slice(0, capacity).map((tab, index) => ({ tab, index }));
  }
  const result = [
    ...firstTabs.map((tab, index) => ({ tab, index })),
    { tab: tabs[activeIndex], index: activeIndex },
  ];
  return result.sort((a, b) => a.index - b.index);
});

// ============================================================
// 分区 6：选中横线分段计算
// ============================================================
// 将选区合并为连续段，每段两端缩进 4px、段间无缝
const selectedSegments = computed<
  Array<{
    startIndex: number;
    endIndex: number;
    left: number;
    width: number;
  }>
>(() => {
  const selected = docStore.selectedTabIds;
  // 选区含 activeTab；size <= 1 时只有 activeTab 本身，不画横线
  if (selected.size <= 1) return [];

  const items = visibleTabItems.value;
  if (items.length === 0) return [];

  const INDENT = 4;
  const tw = tabWidth.value;
  const segs: Array<{
    startIndex: number;
    endIndex: number;
    left: number;
    width: number;
  }> = [];

  let segStart = -1;
  // 收尾当前连续段并计算几何位置
  const flush = (endIdx: number) => {
    if (segStart === -1 || endIdx < segStart) {
      segStart = -1;
      return;
    }
    const left = segStart * (tw + GAP) + INDENT;
    const right = endIdx * (tw + GAP) + tw - INDENT;
    segs.push({
      startIndex: segStart,
      endIndex: endIdx,
      left,
      width: Math.max(0, right - left),
    });
    segStart = -1;
  };

  for (let i = 0; i < items.length; i++) {
    const isSel = selected.has(items[i].tab.id);
    if (isSel) {
      if (segStart === -1) segStart = i;
    } else if (segStart !== -1) {
      flush(i - 1);
    }
  }
  if (segStart !== -1) flush(items.length - 1);

  return segs;
});

// ============================================================
// 分区 7：标签点击交互与 More tabs
// ============================================================

// 创建新标签
const createNewTab = () => {
  isTabsMenuOpen.value = false;
  docStore.createNewTab();
};

// 从 More tabs 下拉菜单切换标签
const selectTabFromMenu = (id: string) => {
  docStore.setActiveTab(id);
  isTabsMenuOpen.value = false;
};

// 关闭标签（交给 store 判断脏状态）
const closeTabWithCheck = (id: string) => {
  docStore.closeTab(id);
};

// 构造标签 hover Tooltip 文本（含冲突/丢失提示）
const getTabTooltipContent = (tab: (typeof docStore.tabs)[number]) => {
  let base = tab.filePath || tab.fileName;

  if (tab.isFileMissing && tab.filePath) {
    const lastSlashIndex = Math.max(
      tab.filePath.lastIndexOf("/"),
      tab.filePath.lastIndexOf("\\"),
    );
    const separator = lastSlashIndex >= 0 ? tab.filePath[lastSlashIndex] : "/";
    const dirPath =
      lastSlashIndex >= 0 ? tab.filePath.slice(0, lastSlashIndex) : "";
    base = dirPath ? `${dirPath}${separator}${tab.fileName}` : tab.fileName;
  }

  const notices: string[] = [];
  if (tab.isExternallyModified) notices.push(t("document.conflictTooltip"));
  if (tab.isFileMissing) notices.push(t("document.missingTooltip"));
  if (notices.length === 0) return base;
  return `${notices.join(" · ")}\n${base}`;
};

// 点击标签：按修饰键分流到 store 的选区/激活 action
const handleTabClick = (id: string, e: MouseEvent) => {
  // 拖拽刚结束时，紧跟的 click 被吞掉
  if (justDragged.value) {
    justDragged.value = false;
    return;
  }
  const isMod = settingsStore.isMac ? e.metaKey : e.ctrlKey;
  if (e.shiftKey) {
    const visibleIds = visibleTabItems.value.map((v) => v.tab.id);
    docStore.rangeTabSelection(id, visibleIds);
  } else if (isMod) {
    docStore.toggleTabSelection(id);
  } else {
    docStore.activateTab(id);
  }
};

// 标签 mousedown 统一处理：左键阻止 focus（修 focus outline 黑框），中键关标签
function onTabMouseDown(e: MouseEvent, tabId: string) {
  if (e.button === 1) {
    // 中键：关标签
    e.preventDefault();
    e.stopPropagation();
    closeTabWithCheck(tabId);
    return;
  }
  if (e.button === 0) {
    // 左键：阻止 focus（不阻止 click 事件，click 仍是独立事件）
    // 这是 focus outline 黑框的根治（之前两个 @mousedown 冲突导致 .prevent 被覆盖）
    e.preventDefault();
  }
}

// ============================================================
// 分区 8：标签拖拽排序（重构 · 参照 Chrome 体验 · 只针对可见标签）
// ============================================================
// 启动拖拽所需最小位移（px）
const DRAG_THRESHOLD_PX = 4;

// 交换之间的最小间隔（ms），略大于 200ms transition
const STEP_INTERVAL_MS = 220;

// 拖拽起始时的逻辑索引
let dragFromIndex = -1;

// pointerdown 时记录的光标起始 X
let dragStartX = 0;
let dragStartY = 0;

// pointermove 时记录的最新光标 X（拖拽仅横向）
let dragCurrentClientX = 0;

// 拖拽时光标相对标签左边缘的偏移
let dragGrabOffsetX = 0;

// 拖拽时标签固定的 top 坐标（Y 始终固定，不随光标移动）
let dragStartTop = 0;

// follower 元素（跟随槽位的标签克隆）
let dragFollowerEl: HTMLElement | null = null;

// 拖拽期 rAF 句柄（保留用于 cleanup）
let dragRafId: number | null = null;

// 交换节流定时器
let dragStepTimer: number | null = null;

// 上次交换时间戳（performance.now()）
let lastStepAt = 0;

// 拖拽前的 tabs 顺序快照（Escape 恢复用）
let dragOriginalOrder: string[] | null = null;

// 根据 tabId 查找对应的 DOM 元素
function findTabEl(tabId: string): HTMLElement | null {
  if (!tabAreaRef.value) return null;
  return tabAreaRef.value.querySelector<HTMLElement>(
    `[data-tab-id="${tabId}"]`,
  );
}

// 克隆被拖标签为 fixed follower（强制激活样式，因为 activateTab 后 Vue 还没 flush）
function createFollower(tabId: string): HTMLElement | null {
  const tabEl = findTabEl(tabId);
  if (!tabEl) return null;
  const rect = tabEl.getBoundingClientRect();
  const clone = tabEl.cloneNode(true) as HTMLElement;
  clone.removeAttribute("data-tab-id");
  clone.removeAttribute("data-active-tab");
  // 移除原标签隐藏类，避免 follower 也透明
  clone.classList.remove("opacity-0", "pointer-events-none");

  // 强制激活样式：beginDrag 里 activateTab 是同步 store 更新，
  // 但 Vue DOM 更新是异步的，此刻 clone 拿到的可能还是非激活样式
  clone.classList.remove(
    "text-text-muted",
    "hover:bg-black/5",
    "dark:hover:bg-white/10",
  );
  clone.classList.add(
    "bg-editor-bg",
    "shadow-sm",
    "text-text-main",
    "font-medium",
    "border",
  );
  // 用 inline 写 borderColor，避开 color-mix oklab 解析问题
  clone.style.borderColor = "var(--finch-border-subtle)";

  clone.style.position = "fixed";
  clone.style.width = `${rect.width}px`;
  clone.style.height = `${rect.height}px`;
  clone.style.left = "0";
  clone.style.top = "0";
  clone.style.margin = "0";
  clone.style.zIndex = "9998";
  clone.style.pointerEvents = "none";
  clone.style.willChange = "left";
  clone.style.transition = "none";
  document.body.appendChild(clone);
  return clone;
}

// 根据光标 X 计算目标槽位 index（越过相邻槽位中线才算切换）
function getTargetIndex(cursorX: number): number {
  const items = visibleTabItems.value;
  const listEl = tabListRef.value;
  if (!listEl || items.length === 0) return dragFromIndex;
  const listLeft = listEl.getBoundingClientRect().left;
  const stride = tabWidth.value + GAP;
  if (stride <= 0) return dragFromIndex;
  const k = Math.floor((cursorX - listLeft + GAP / 2) / stride);
  return Math.max(0, Math.min(items.length - 1, k));
}

// 清理拖拽期的所有副作用（先状态后 follower，合并到同一帧；主动 blur 兜底 focus outline）
function cleanupDrag() {
  if (dragRafId !== null) {
    cancelAnimationFrame(dragRafId);
    dragRafId = null;
  }
  if (dragStepTimer !== null) {
    clearTimeout(dragStepTimer);
    dragStepTimer = null;
  }
  document.removeEventListener("pointermove", onDragPointerMove);
  document.removeEventListener("pointerup", onDragPointerUp);
  document.removeEventListener("pointercancel", onDragCancel);
  window.removeEventListener("blur", onDragCancel);
  document.body.style.cursor = "";

  // 兜底：若焦点在标签元素或其子元素上，主动失焦（防止 focus outline 残留）
  if (document.activeElement instanceof HTMLElement) {
    const active = document.activeElement;
    if (active.closest("[data-tab-id]")) {
      active.blur();
    }
  }

  isDragging.value = false;
  draggingTabId.value = null;
  dragFromIndex = -1;
  dragStartX = 0;
  dragStartY = 0;
  dragCurrentClientX = 0;
  dragGrabOffsetX = 0;
  dragStartTop = 0;
  lastStepAt = 0;
  dragOriginalOrder = null;

  const follower = dragFollowerEl;
  dragFollowerEl = null;
  if (follower) {
    queueMicrotask(() => follower.remove());
  }
}

// 恢复拖拽前的 tabs 顺序（Escape / blur / pointercancel）
function restoreOriginalOrder() {
  if (!dragOriginalOrder) return;
  const currentById = new Map(docStore.tabs.map((t) => [t.id, t]));
  const nextTabs: typeof docStore.tabs = [];
  for (const id of dragOriginalOrder) {
    const t = currentById.get(id);
    if (t) nextTabs.push(t);
  }
  for (const t of docStore.tabs) {
    if (!dragOriginalOrder.includes(t.id)) nextTabs.push(t);
  }
  docStore.tabs.splice(0, docStore.tabs.length, ...nextTabs);
}

// 拖拽取消（pointercancel 或 window blur）
const onDragCancel = () => {
  restoreOriginalOrder();
  cleanupDrag();
  justDragged.value = false;
};

// 进入拖拽态：激活被拖标签（Chrome 行为）+ 清空选区 + 记录原顺序 + 创建 follower
function beginDrag(clientX: number) {
  if (!draggingTabId.value) return;
  isDragging.value = true;
  justDragged.value = true;
  dragCurrentClientX = clientX;

  // Chrome 行为：拖拽时激活被拖标签（activateTab 触发 watch → 清空选区 + 锚点=新 active）
  docStore.activateTab(draggingTabId.value);
  docStore.clearTabSelection();

  dragOriginalOrder = docStore.tabs.map((t) => t.id);

  dragFollowerEl = createFollower(draggingTabId.value);
  if (dragFollowerEl && tabListRef.value) {
    const listLeft = tabListRef.value.getBoundingClientRect().left;
    const slotLeft = listLeft + dragFromIndex * (tabWidth.value + GAP);
    dragFollowerEl.style.left = `${slotLeft}px`;
    dragFollowerEl.style.top = `${dragStartTop}px`;
  }
  document.body.style.cursor = "grabbing";
}

// rAF 节流：仅更新 follower 位置（每帧最多一次，流畅跟手）
const runDragFrame = () => {
  dragRafId = null;
  if (!isDragging.value) return;

  if (dragFollowerEl) {
    dragFollowerEl.style.left = `${dragCurrentClientX - dragGrabOffsetX}px`;
    dragFollowerEl.style.top = `${dragStartTop}px`;
  }
};

// 实时重排：只做交换判定 + reorderTabs（follower 位置由 runDragFrame rAF 更新）
function maybeReorder(clientX: number) {
  if (!isDragging.value || dragFromIndex < 0) return;
  const floatWidth = dragFollowerEl?.offsetWidth ?? tabWidth.value;
  const floatCenterX = clientX - dragGrabOffsetX + floatWidth / 2;
  const desired = getTargetIndex(floatCenterX);
  if (desired === dragFromIndex) return;

  const now = performance.now();
  const sinceLast = now - lastStepAt;
  if (sinceLast < STEP_INTERVAL_MS) {
    if (dragStepTimer === null) {
      dragStepTimer = window.setTimeout(() => {
        dragStepTimer = null;
        maybeReorder(dragCurrentClientX);
      }, STEP_INTERVAL_MS - sinceLast);
    }
    return;
  }

  lastStepAt = now;

  if (desired > dragFromIndex) {
    docStore.reorderTabs(dragFromIndex, dragFromIndex + 2);
    dragFromIndex++;
  } else {
    docStore.reorderTabs(dragFromIndex, dragFromIndex - 1);
    dragFromIndex--;
  }

  // 不再碰 follower（runDragFrame 负责跟光标），避免双来源冲突

  // 还有余量，延迟走下一格
  if (desired !== dragFromIndex) {
    if (dragStepTimer !== null) clearTimeout(dragStepTimer);
    dragStepTimer = window.setTimeout(() => {
      dragStepTimer = null;
      maybeReorder(dragCurrentClientX);
    }, STEP_INTERVAL_MS);
  }
}

// pointermove：首次超过阈值启动拖拽；拖拽中只检查交换（follower 位置由 maybeReorder 对齐槽位）
const onDragPointerMove = (ev: PointerEvent) => {
  dragCurrentClientX = ev.clientX;

  if (!isDragging.value) {
    const dx = ev.clientX - dragStartX;
    const dy = ev.clientY - dragStartY;
    if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    beginDrag(ev.clientX);
    return;
  }

  // follower 位置：rAF 节流更新（流畅跟随光标）
  if (dragRafId === null) {
    dragRafId = requestAnimationFrame(runDragFrame);
  }

  // 交换判定：220ms 节流
  maybeReorder(dragCurrentClientX);
};

// 拖拽松手：立即移除 pointermove 监听（避免 200ms 内再触发覆盖 transition 目标）→ follower 200ms 滑到目标槽位
const onDragPointerUp = (ev: PointerEvent) => {
  // 立即移除 pointermove 监听（避免 200ms transition 期间光标微动覆盖 left）
  document.removeEventListener("pointermove", onDragPointerMove);

  if (!isDragging.value) {
    justDragged.value = false;
    cleanupDrag();
    return;
  }
  if (dragRafId !== null) {
    cancelAnimationFrame(dragRafId);
    dragRafId = null;
  }
  if (dragStepTimer !== null) {
    clearTimeout(dragStepTimer);
    dragStepTimer = null;
  }

  const floatWidth = dragFollowerEl?.offsetWidth ?? tabWidth.value;
  const floatCenterX = ev.clientX - dragGrabOffsetX + floatWidth / 2;
  const target = getTargetIndex(floatCenterX);

  if (target !== dragFromIndex) {
    const toIndex = target > dragFromIndex ? target + 1 : target;
    docStore.reorderTabs(dragFromIndex, toIndex);
    dragFromIndex = target;
  }

  // follower 用 100ms 短 transition 滑到目标槽位（短过渡使"往回"不明显）
  if (dragFollowerEl && tabListRef.value) {
    const listLeft = tabListRef.value.getBoundingClientRect().left;
    const slotLeft = listLeft + dragFromIndex * (tabWidth.value + GAP);
    dragFollowerEl.style.transition = "left 100ms cubic-bezier(0.2, 0, 0, 1)";
    void dragFollowerEl.offsetWidth;
    dragFollowerEl.style.left = `${slotLeft}px`;

    window.setTimeout(() => {
      cleanupDrag();
      setTimeout(() => {
        justDragged.value = false;
      }, 0);
    }, 100);
  } else {
    cleanupDrag();
    setTimeout(() => {
      justDragged.value = false;
    }, 0);
  }
};

const onTabPointerDown = (tabId: string, index: number, e: PointerEvent) => {
  if (e.button !== 0) return;

  const target = e.target as HTMLElement | null;
  if (!target) return;
  // 关闭按钮 / 输入框内不启动拖拽
  if (target.closest("button, input")) return;
  // More tabs 下拉菜单内不启动拖拽
  if (target.closest(".global-scrollbar-compact")) return;

  // 注意：这里不能 activateTab —— 否则 Ctrl/Cmd+点击、Shift+点击会被强制清空选区
  // 拖拽激活放在 beginDrag（真正进入拖拽态时）—— 符合 Chrome 行为
  justDragged.value = false;

  const tabEl = findTabEl(tabId);
  const rect = tabEl?.getBoundingClientRect();

  draggingTabId.value = tabId;
  dragFromIndex = index;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  dragCurrentClientX = e.clientX;
  dragGrabOffsetX = rect ? e.clientX - rect.left : 0;
  dragStartTop = rect?.top ?? 0;

  document.addEventListener("pointermove", onDragPointerMove);
  document.addEventListener("pointerup", onDragPointerUp);
  document.addEventListener("pointercancel", onDragCancel);
  window.addEventListener("blur", onDragCancel);
};

// ============================================================
// 分区 9：全局事件（外部点击 / 键盘）
// ============================================================
// 点击 Tabbar 外部清空选区，并关闭菜单
const handleDocumentPointerDown = (event: PointerEvent) => {
  const target = event.target as Node | null;

  if (
    target &&
    tabAreaRef.value &&
    !tabAreaRef.value.contains(target) &&
    docStore.selectedTabIds.size > 0
  ) {
    docStore.clearTabSelection();
  }

  if (isTabsMenuOpen.value && target && !tabsMenuRef.value?.contains(target)) {
    isTabsMenuOpen.value = false;
  }

  if (
    isContextMenuOpen.value &&
    target &&
    !contextMenuRef.value?.contains(target)
  ) {
    closeContextMenu();
  }
};

// Escape：优先取消拖拽，其次取消重命名，最后关闭菜单
const handleDocumentKeydown = (event: KeyboardEvent) => {
  if (event.key !== "Escape") return;

  if (isDragging.value) {
    restoreOriginalOrder();
    cleanupDrag();
    justDragged.value = false;
    return;
  }
  if (renamingTabId.value) {
    cancelInlineRename();
    return;
  }
  isTabsMenuOpen.value = false;
  closeContextMenu();
};

// ============================================================
// 分区 10：生命周期与响应式监听
// ============================================================
// 挂载后：初次布局、监听尺寸变化、注册全局事件
onMounted(() => {
  updateTabLayout();

  if (tabAreaRef.value) {
    tabAreaResizeObserver = new ResizeObserver(() => {
      updateTabLayout();
    });
    tabAreaResizeObserver.observe(tabAreaRef.value);
  }

  document.addEventListener("pointerdown", handleDocumentPointerDown);
  document.addEventListener("keydown", handleDocumentKeydown);
});

// 外部发起重命名请求（F2）时进入内联重命名
watch(
  () => docStore.pendingRenameTabId,
  (targetId) => {
    if (!targetId) return;
    docStore.consumeRenameRequest(targetId);
    void startInlineRename(targetId);
  },
);

// 标签数量变化时重新计算布局
watch(
  () => docStore.tabs.length,
  () => {
    updateTabLayout();
  },
  { flush: "post" },
);

// 卸载时清理所有监听与拖拽状态
onBeforeUnmount(() => {
  tabAreaResizeObserver?.disconnect();
  tabAreaResizeObserver = null;

  document.removeEventListener("pointerdown", handleDocumentPointerDown);
  document.removeEventListener("keydown", handleDocumentKeydown);

  cleanupDrag();

  if (layoutFrame) {
    cancelAnimationFrame(layoutFrame);
  }
});
</script>

<style scoped>
/* 标签交换时平滑滑动让位（Chrome FLIP 体验） */
.finch-tab-move {
  transition: transform 200ms cubic-bezier(0.2, 0, 0, 1) !important;
}

/* 禁止标签及其子元素显示浏览器默认焦点 outline（松手瞬间的黑框/白框） */
[data-tab-id],
[data-tab-id]:focus,
[data-tab-id]:focus-visible,
[data-tab-id] *:focus,
[data-tab-id] *:focus-visible {
  outline: none !important;
}

/* 激活标签全部视觉属性用 !important 兜底，绕开 Tailwind border 类的 currentColor 默认值 + color-mix 解析问题 */
[data-tab-id][data-active-tab="true"] {
  border: 1px solid var(--finch-border-subtle) !important;
  background-color: var(--finch-bg-editor) !important;
  color: var(--finch-text-main) !important;
  font-weight: 500 !important;
  box-shadow:
    0 1px 3px 0 rgba(0, 0, 0, 0.1),
    0 1px 2px -1px rgba(0, 0, 0, 0.1) !important;
}

/* 强制 tab 的 transition 只包含 color / background-color（避免 Tailwind transition 类里的 border-color 过渡产生中间帧） */
[data-tab-id] {
  transition-property: color, background-color !important;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1) !important;
  transition-duration: 150ms !important;
}
</style>

<!-- src/components/Toolbar.vue — 工具栏 -->

<template>
  <!-- 工具栏容器 -->
  <div
    ref="toolbarContainerRef"
    class="min-w-0 pointer-events-none"
    :class="
      settingsStore.toolbarMode === 'floating'
        ? 'absolute top-1 left-1/2 -translate-x-1/2 z-50 flex justify-center'
        : 'flex items-center justify-end h-full w-full'
    "
    :style="
      floatingMode
        ? { width: `${toolbarWidth}px`, maxWidth: 'calc(100% - 2rem)' }
        : undefined
    "
  >
    <!-- 工具栏主体 -->
    <div
      @contextmenu.prevent="openToolbarContextMenu"
      class="flex items-center shrink-0 pointer-events-auto"
      :class="[
        floatingMode
          ? 'h-[52px] px-3 gap-3 bg-popover border border-popover-border rounded-xl shadow-xl'
          : 'h-10 px-2 gap-2',
        isToolbarTransitionDisabled || isWidthExpansionTransitionDisabled
          ? 'transition-none'
          : 'transition-all',
      ]"
      :style="{ width: 'fit-content', maxWidth: `${toolbarWidth}px` }"
    >
      <!-- ================= 左侧区：工具分组 ================= -->
      <template v-if="settingsStore.toolbarMode !== 'hidden'">
        <template v-for="group in visibleToolbarItems" :key="group.id">
          <!-- More Tabs 迁移出来的独立命令 -->
          <Tooltip
            v-if="group.kind === 'command'"
            :content="$t(group.labelKey)"
            :shortcut="group.items[0]?.shortcut?.()"
            :hint="
              group.items[0]?.shortcut?.() ? undefined : group.items[0]?.hint
            "
            placement="bottom"
          >
            <button
              class="flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              :class="floatingMode ? 'w-10 h-10' : 'w-8 h-8'"
              @click.stop="
                group.items[0] &&
                void runAction(group.items[0].id as any, { closeMenus: true })
              "
            >
              <component
                :is="group.icon"
                :class="floatingMode ? 'w-7 h-7' : 'w-6 h-6'"
              />
            </button>
          </Tooltip>
          <!-- 表格：独立按钮 -->
          <div
            v-else-if="group.kind === 'table'"
            class="relative flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors group"
            :class="floatingMode ? 'w-10 h-10' : 'w-8 h-8'"
            :ref="setTableMenuTriggerRef"
            @mouseenter="handleTableMouseEnter"
            @mouseleave="handleTableMouseLeave"
          >
            <Tooltip :content="$t(group.labelKey)" placement="bottom">
              <button
                class="w-full h-full flex items-center justify-center"
                @click.stop="toggleTableMenu"
              >
                <img
                  :src="TableUrl"
                  :class="floatingMode ? 'w-7 h-7' : 'w-6 h-6'"
                  class="object-contain"
                  alt="表格"
                />
              </button>
            </Tooltip>

            <!-- 表格选择面板 -->
            <TablePicker
              placement="bottom"
              :trigger="tableMenuRef"
              :visible="isTableMenuOpen"
              @select="onTableSelect"
              @mouseenter="handleTableMouseEnter"
              @mouseleave="handleTableMouseLeave"
            />
          </div>

          <!-- 图片：独立按钮 -->
          <Tooltip
            v-else-if="group.kind === 'image'"
            :content="$t(group.labelKey)"
            :shortcut="getShortcutLabel('insert-image')"
            placement="bottom"
          >
            <button
              class="flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              :class="floatingMode ? 'w-10 h-10' : 'w-8 h-8'"
              @click.stop="
                void runAction('image', {
                  closeMenus: true,
                  docContext: {
                    filePath: docStore.activeTab?.filePath ?? null,
                    fileName: docStore.activeTab?.fileName ?? '未命名文档',
                    markdownContent: docStore.activeContent ?? '',
                    draftCacheId: docStore.activeTab?.id,
                  },
                })
              "
            >
              <img
                :src="PictureUrl"
                :class="floatingMode ? 'w-7 h-7' : 'w-6 h-6'"
                class="object-contain"
                alt="图片"
              />
            </button>
          </Tooltip>

          <!-- 普通分组按钮 -->
          <div
            v-else
            :ref="(el) => setGroupMenuTriggerRef(group.id, el)"
            class="toolbar-group-menu relative flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            :class="floatingMode ? 'w-10 h-10' : 'w-8 h-8'"
            @pointerdown.stop
            @click.stop="toggleGroupMenu(group.id)"
          >
            <Tooltip :content="$t(group.labelKey)" placement="bottom">
              <button
                class="w-full h-full flex items-center justify-center"
                @click.stop="toggleGroupMenu(group.id)"
              >
                <span
                  v-if="group.iconSvg"
                  class="flex items-center justify-center [&>svg]:block [&>svg]:w-full [&>svg]:h-full"
                  :class="[
                    floatingMode ? 'w-7 h-7' : 'w-6 h-6',
                    getAlertColorClass(group.alertType),
                  ]"
                  v-html="group.iconSvg"
                ></span>

                <component
                  v-else-if="group.icon"
                  :is="group.icon"
                  :class="floatingMode ? 'w-7 h-7' : 'w-6 h-6'"
                />
              </button>
            </Tooltip>

            <!-- 分组下拉菜单 -->
            <div
              v-show="activeGroupMenu === group.id"
              :ref="(el) => setGroupMenuPopupRef(group.id, el)"
              class="absolute top-[100%] z-[9999]"
              :style="groupMenuPopupStyles[group.id]"
              @pointerdown.stop
              @click.stop
            >
              <div class="pt-1">
                <div
                  class="bg-popover border border-popover-border rounded-xl shadow-xl w-max min-w-[220px] py-1.5 text-text-main whitespace-nowrap max-h-[70vh] min-[700px]:max-h-none overflow-y-auto global-scrollbar-compact"
                >
                  <template v-for="item in group.items" :key="item.id">
                    <!-- 分隔线 -->
                    <div
                      v-if="item.kind === 'separator'"
                      class="h-px bg-subtle-border my-1"
                    ></div>

                    <!-- 菜单命令 -->
                    <button
                      v-else
                      class="w-full flex justify-between items-center px-4 py-2 hover:bg-black/5 dark:hover:bg-white/10 transition-colors gap-6"
                      :class="item.id === 'stackList' ? 'text-text-main' : ''"
                      @mousedown.prevent="
                        item.id === 'stackList' ||
                        CLIPBOARD_TOOLBAR_ACTIONS.has(item.id as any)
                      "
                      @click.stop="handleGroupItemClick(item)"
                    >
                      <div class="flex items-center gap-2 text-xs">
                        <span
                          v-if="item.iconSvg"
                          class="w-4 h-4 shrink-0 flex items-center justify-center [&>svg]:block [&>svg]:w-full [&>svg]:h-full"
                          :class="getAlertColorClass(item.alertType)"
                          v-html="item.iconSvg"
                        ></span>

                        <img
                          v-else-if="item.image"
                          :src="item.image"
                          class="w-4 h-4 shrink-0 object-contain"
                          alt=""
                        />

                        <component
                          v-else-if="item.icon"
                          :is="item.icon"
                          class="w-4 h-4 shrink-0"
                        />

                        <span>{{ $t(item.labelKey) }}</span>
                      </div>

                      <span
                        v-if="item.shortcut || item.hint"
                        class="text-[11px] text-text-muted font-mono"
                        :class="{ 'finch-shortcut': item.shortcut }"
                      >
                        {{ item.shortcut ? item.shortcut() : item.hint }}
                      </span>
                    </button>
                  </template>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- ================= More Tabs：唯一收纳入口 ================= -->
        <div
          v-if="overflowToolbarItems.length > 0"
          class="relative flex flex-col items-center justify-center -ml-3 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors group"
          :class="floatingMode ? 'w-10 h-10' : 'w-8 h-8'"
          ref="moreMenuRef"
          @mouseenter="handleMoreMouseEnter"
          @mouseleave="handleMoreMouseLeave"
        >
          <Tooltip :content="$t('toolbar.moreTools')" placement="bottom">
            <button
              class="w-full h-full flex items-center justify-center"
              @click.stop="toggleMoreMenu"
            >
              <component
                :is="isMoreMenuOpen ? ChevronUpIcon : ChevronDownIcon"
                :class="floatingMode ? 'w-4 h-4' : 'w-[15px] h-[15px]'"
                class="text-text-secondary opacity-50"
              />
            </button>
          </Tooltip>

          <!-- More Tabs 下拉菜单 -->
          <div
            v-show="isMoreMenuOpen"
            class="absolute top-[100%] left-1/2 -translate-x-1/2 z-[9999]"
          >
            <div class="pt-1">
              <div
                class="toolbar-overlay-scrollbar bg-popover border border-popover-border rounded-xl shadow-xl w-max min-w-[220px] py-1.5 text-text-main whitespace-nowrap max-h-[calc(100vh_-_5rem)] overflow-y-auto"
              >
                <!-- 响应式收纳内容：按分组展开，不显示分组入口 -->
                <template v-if="overflowToolbarItems.length">
                  <!-- 工具栏显性按钮 -->
                  <template
                    v-for="group in overflowToolbarItems"
                    :key="group.id"
                  >
                    <!-- 图片 -->
                    <button
                      v-if="group.kind === 'image'"
                      class="w-full flex justify-between items-center px-4 py-2 hover:bg-black/5 dark:hover:bg-white/10 transition-colors gap-6"
                      @click.stop="
                        isMoreMenuOpen = false;
                        void runAction('image', {
                          closeMenus: true,
                          docContext: {
                            filePath: docStore.activeTab?.filePath ?? null,
                            fileName:
                              docStore.activeTab?.fileName ?? '未命名文档',
                            markdownContent: docStore.activeContent ?? '',
                            draftCacheId: docStore.activeTab?.id,
                          },
                        });
                      "
                    >
                      <div class="flex items-center gap-2 text-xs">
                        <img
                          :src="PictureUrl"
                          class="w-4 h-4 shrink-0 object-contain"
                          alt=""
                        />
                        <span>{{ $t(group.labelKey) }}</span>
                      </div>
                    </button>

                    <!-- 表格 -->
                    <div
                      v-else-if="group.kind === 'table'"
                      :ref="setOverflowTableTriggerRef"
                      @mouseenter="openOverflowTableMenu"
                      @mouseleave="scheduleCloseOverflowTableMenu"
                    >
                      <button
                        class="w-full flex justify-between items-center px-4 py-2 hover:bg-black/5 dark:hover:bg-white/10 transition-colors gap-6"
                        @click.stop="toggleOverflowTableMenu"
                      >
                        <div class="flex items-center gap-2 text-xs">
                          <img
                            :src="TableUrl"
                            class="w-4 h-4 shrink-0 object-contain"
                            alt=""
                          />
                          <span>{{ $t(group.labelKey) }}</span>
                        </div>
                      </button>
                    </div>

                    <!-- 普通分组：手风琴 -->
                    <div v-else-if="!group.kind || group.kind === 'group'">
                      <!-- 手风琴标题 -->
                      <button
                        class="w-full flex items-center justify-between px-4 py-2 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                        @click.stop="toggleOverflowGroup(group.id)"
                      >
                        <div class="flex items-center gap-2 text-xs">
                          <component
                            v-if="group.icon"
                            :is="group.icon"
                            class="w-4 h-4 shrink-0"
                          />

                          <span>{{ $t(group.labelKey) }}</span>
                        </div>

                        <component
                          :is="
                            activeOverflowGroup === group.id
                              ? ChevronUpIcon
                              : ChevronDownIcon
                          "
                          class="w-3.5 h-3.5 text-text-muted"
                        />
                      </button>

                      <!-- 手风琴内容 -->
                      <div v-if="activeOverflowGroup === group.id">
                        <template
                          v-for="item in group.items.filter(
                            (item) => item.kind !== 'separator',
                          )"
                          :key="item.id"
                        >
                          <button
                            class="w-full flex justify-between items-center pl-7 pr-4 py-2 hover:bg-black/5 dark:hover:bg-white/10 transition-colors gap-6"
                            @mousedown.prevent="
                              item.id === 'stackList' ||
                              CLIPBOARD_TOOLBAR_ACTIONS.has(item.id as any)
                            "
                            @click.stop="handleMoreItemClick(item)"
                          >
                            <div class="flex items-center gap-2 text-xs">
                              <span
                                v-if="item.iconSvg"
                                class="w-4 h-4 shrink-0 flex items-center justify-center [&>svg]:block [&>svg]:w-full [&>svg]:h-full"
                                :class="getAlertColorClass(item.alertType)"
                                v-html="item.iconSvg"
                              ></span>

                              <img
                                v-else-if="item.image"
                                :src="item.image"
                                class="w-4 h-4 shrink-0 object-contain"
                                alt=""
                              />

                              <component
                                v-else-if="item.icon"
                                :is="item.icon"
                                class="w-4 h-4 shrink-0"
                              />

                              <span>{{ $t(item.labelKey) }}</span>
                            </div>

                            <span
                              v-if="item.shortcut || item.hint"
                              class="text-[11px] text-text-muted font-mono"
                              :class="{ 'finch-shortcut': item.shortcut }"
                            >
                              {{ item.shortcut ? item.shortcut() : item.hint }}
                            </span>
                          </button>
                        </template>
                      </div>
                    </div>

                    <!-- 独立命令：不参与手风琴 -->
                    <div v-else-if="group.kind === 'command'">
                      <button
                        class="w-full flex justify-between items-center px-4 py-2 hover:bg-black/5 dark:hover:bg-white/10 transition-colors gap-6"
                        @click.stop="handleMoreItemClick(group.items[0])"
                      >
                        <div class="flex items-center gap-2 text-xs">
                          <component
                            v-if="group.icon"
                            :is="group.icon"
                            class="w-4 h-4 shrink-0"
                          />
                          <span>{{ $t(group.labelKey) }}</span>
                        </div>

                        <span
                          v-if="
                            group.items[0]?.shortcut || group.items[0]?.hint
                          "
                          class="text-[11px] text-text-muted font-mono"
                          :class="{
                            'finch-shortcut': group.items[0]?.shortcut,
                          }"
                        >
                          {{
                            group.items[0]?.shortcut
                              ? group.items[0].shortcut()
                              : group.items[0]?.hint
                          }}
                        </span>
                      </button>
                    </div>
                  </template>
                </template>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- ================= 右侧区：Emoji ================= -->
      <div class="flex items-center gap-1.5 shrink-0">
        <!-- 分割线：hidden 模式不显示 -->
        <div
          v-if="settingsStore.toolbarMode !== 'hidden'"
          class="w-px bg-subtle-border/80 shrink-0"
          :class="floatingMode ? 'h-8' : 'h-6'"
          role="separator"
        ></div>

        <!-- Emoji Picker 入口 -->
        <div
          class="relative flex items-center justify-center group"
          :class="floatingMode ? 'w-10 h-10' : 'w-8 h-8'"
          ref="emojiMenuRef"
          @contextmenu.prevent.stop="openToolbarContextMenu"
        >
          <Tooltip
            :content="$t('toolbar.emojiPanel')"
            :shortcut="getShortcutLabel('open-emoji-picker')"
            placement="bottom"
          >
            <button
              class="flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              :class="floatingMode ? 'w-10 h-10' : 'w-8 h-8'"
              @click.stop="toggleEmojiMenu"
            >
              <span
                :class="floatingMode ? 'text-[26px]' : 'text-[22px]'"
                class="leading-none block"
              >
                😊
              </span>
            </button>
          </Tooltip>

          <!-- Emoji Picker：Teleport 到 body，防止被父容器裁剪 -->
          <Teleport to="body">
            <div
              v-show="isEmojiMenuOpen"
              ref="emojiPopupRef"
              class="fixed z-[9999]"
              :style="emojiPopupStyle"
              @pointerdown.stop
              @mousedown.stop
              @click.stop
            >
              <EmojiPicker
                mode="toolbar"
                :locale="settingsStore.language"
                :insert-context="emojiInsertContext"
                @select="onEmojiSelect"
                @close="forceCloseEmojiMenu"
              />
            </div>
          </Teleport>
        </div>
      </div>
    </div>
  </div>

  <!-- More Tabs 表格二级菜单 -->
  <TablePicker
    placement="left"
    :trigger="overflowTableTriggerRef"
    :visible="isOverflowTableMenuOpen"
    @select="onTableSelect"
    @mouseenter="openOverflowTableMenu"
    @mouseleave="scheduleCloseOverflowTableMenu"
  />

  <!-- 工具栏右键菜单 -->
  <Teleport to="body">
    <div
      v-if="isToolbarContextMenuOpen"
      ref="toolbarContextMenuRef"
      class="fixed z-[10000] w-[160px] py-1 rounded-lg border border-popover-border bg-popover shadow-xl text-text-main"
      :style="{
        left: `${toolbarContextMenuPosition.x}px`,
        top: `${toolbarContextMenuPosition.y}px`,
      }"
      @click.stop
    >
      <!-- 悬浮 -->
      <button
        class="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        @click="selectToolbarMode('floating')"
      >
        <span>{{ $t("toolbar.toolbarFloating") }}</span>
        <CheckmarkIcon
          v-if="settingsStore.toolbarMode === 'floating'"
          class="w-3.5 h-3.5 shrink-0"
        />
      </button>

      <!-- 固定 -->
      <button
        class="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        @click="selectToolbarMode('pinned')"
      >
        <span>{{ $t("toolbar.toolbarPinned") }}</span>
        <CheckmarkIcon
          v-if="settingsStore.toolbarMode === 'pinned'"
          class="w-3.5 h-3.5 shrink-0"
        />
      </button>

      <!-- 隐藏 -->
      <button
        class="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        @click="selectToolbarMode('hidden')"
      >
        <span>{{ $t("toolbar.toolbarHidden") }}</span>
        <CheckmarkIcon
          v-if="settingsStore.toolbarMode === 'hidden'"
          class="w-3.5 h-3.5 shrink-0"
        />
      </button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
  type Component,
} from "vue";

import { useSettingsStore } from "../stores/settings.ts";
import { useDocumentStore } from "../stores/document.ts";
import { useSmartDropdown } from "../composables/smartDropdown.ts";
import { getShortcutLabel } from "../composables/shortcut";
import CheckmarkIcon from "../assets/ui-icons/common/checkmark.svg";
import {
  ALERT_STYLES,
  type AlertType,
} from "../markdown/extensions/quoteAlerts";
// 组件
import Tooltip from "./widgets/Tooltip.vue";
import TablePicker from "./widgets/TablePicker.vue";
import {
  EmojiPicker,
  buildEmojiInsertion,
  type EmojiInsertContext,
} from "../emoji";

// 工具栏图标
import PasteIcon from "../assets/ui-icons/toolbar/paste.svg";
import TextBoldIcon from "../assets/ui-icons/toolbar/textBold.svg";
import TextItalicIcon from "../assets/ui-icons/toolbar/textItalic.svg";
import TextStrikethroughIcon from "../assets/ui-icons/toolbar/textStrikethrough.svg";
import InlineCodeIcon from "../assets/ui-icons/toolbar/inlineCode.svg";
import ClearFormattingIcon from "../assets/ui-icons/toolbar/clearFormatting.svg";

import H1Icon from "../assets/ui-icons/toolbar/h1.svg";
import H2Icon from "../assets/ui-icons/toolbar/h2.svg";
import H3Icon from "../assets/ui-icons/toolbar/h3.svg";
import H4Icon from "../assets/ui-icons/toolbar/h4.svg";

import UnorderedListIcon from "../assets/ui-icons/toolbar/unorderedList.svg";
import OrderedListIcon from "../assets/ui-icons/toolbar/orderedList.svg";
import TaskListIcon from "../assets/ui-icons/toolbar/taskList.svg";
import LinkIcon from "../assets/ui-icons/toolbar/link.svg";

import PictureUrl from "../assets/ui-icons/toolbar/picture.svg?url";
import TableUrl from "../assets/ui-icons/toolbar/table.svg?url";

import BlockquoteIcon from "../assets/ui-icons/toolbar/blockquote.svg";
import CodeBlockIcon from "../assets/ui-icons/toolbar/codeBlock.svg";
import StackListIcon from "../assets/ui-icons/toolbar/stackList.svg";
import ThematicBreakIcon from "../assets/ui-icons/toolbar/thematicBreak.svg";

import MathIcon from "../assets/ui-icons/toolbar/math.svg";
import MathBlockIcon from "../assets/ui-icons/toolbar/mathBlock.svg";
import FlowchartIcon from "../assets/ui-icons/toolbar/flowchart.svg";

import CutIcon from "../assets/ui-icons/toolbar/cut.svg";
import CopyIcon from "../assets/ui-icons/toolbar/copy.svg";
import PasteAsPlainTextIcon from "../assets/ui-icons/toolbar/pasteAsPlainText.svg";

import ChevronDownIcon from "../assets/ui-icons/common/chevronDown.svg";
import ChevronUpIcon from "../assets/ui-icons/common/chevronUp.svg";

// 工具栏实现
import { useToolbarActions } from "../composables/toolbarActions.ts";

const { runAction } = useToolbarActions();

const CLIPBOARD_TOOLBAR_ACTIONS = new Set<
  "paste" | "pasteAsPlainText" | "copy" | "cut"
>(["paste", "pasteAsPlainText", "copy", "cut"]);

const handleStackListClick = () => {
  runAction("stackList", { closeMenus: true });
};

const handleClipboardToolbarAction = (
  actionId: "paste" | "pasteAsPlainText" | "copy" | "cut",
) => {
  void runAction(actionId, { closeMenus: true });
};

const docStore = useDocumentStore();
const settingsStore = useSettingsStore();

// ================= 类型定义 =================

interface ToolbarMenuItem {
  id: string;
  labelKey: string;
  icon?: Component;
  image?: string;
  shortcut?: () => string;
  hint?: string;
  kind?: "separator" | "group";
  items?: ToolbarMenuItem[];
  iconSvg?: string;
  alertType?: AlertType;
}

interface ToolbarGroup {
  id: string;
  labelKey: string;
  icon?: Component;
  iconSvg?: string;
  alertType?: AlertType;
  kind?: "group" | "image" | "table" | "command";
  items: ToolbarMenuItem[];
}

// ================= 工具栏右键菜单 =================

const toolbarContextMenuRef = ref<HTMLElement | null>(null);
const isToolbarContextMenuOpen = ref(false);

const toolbarContextMenuPosition = ref({
  x: 0,
  y: 0,
});

const openToolbarContextMenu = (event: MouseEvent) => {
  event.preventDefault();
  event.stopPropagation();

  const menuWidth = 160;
  const menuHeight = 128;
  const padding = 8;

  const x = Math.min(event.clientX, window.innerWidth - menuWidth - padding);
  const y = Math.min(event.clientY, window.innerHeight - menuHeight - padding);

  toolbarContextMenuPosition.value = {
    x: Math.max(padding, x),
    y: Math.max(padding, y),
  };

  isToolbarContextMenuOpen.value = true;
};

const closeToolbarContextMenu = () => {
  isToolbarContextMenuOpen.value = false;
};

const selectToolbarMode = (mode: "floating" | "pinned" | "hidden") => {
  settingsStore.setToolbarMode(mode);
  closeToolbarContextMenu();
};

const handleToolbarContextMenuPointerDown = (event: PointerEvent) => {
  const target = event.target as Node | null;

  if (
    isToolbarContextMenuOpen.value &&
    target &&
    !toolbarContextMenuRef.value?.contains(target)
  ) {
    closeToolbarContextMenu();
  }
};

const handleToolbarContextMenuKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape") {
    closeToolbarContextMenu();
    activeGroupMenu.value = null;
  }
};

// 当前是否为悬浮模式
const floatingMode = computed(() => settingsStore.toolbarMode === "floating");

// ================= 分组菜单 =================

const activeGroupMenu = ref<string | null>(null);

// 分组菜单触发按钮与弹窗 DOM
const groupMenuTriggerRefs = new Map<string, HTMLElement>();
const groupMenuPopupRefs = new Map<string, HTMLElement>();

// 各分组菜单的水平位置
const groupMenuPopupStyles = ref<
  Record<string, { left: string; transform: string }>
>({});

const setGroupMenuTriggerRef = (groupId: string, el: unknown) => {
  if (el instanceof HTMLElement) {
    groupMenuTriggerRefs.set(groupId, el);
  } else {
    groupMenuTriggerRefs.delete(groupId);
  }
};

const setGroupMenuPopupRef = (groupId: string, el: unknown) => {
  if (el instanceof HTMLElement) {
    groupMenuPopupRefs.set(groupId, el);
  } else {
    groupMenuPopupRefs.delete(groupId);
  }
};

// 根据触发按钮和弹窗实际尺寸计算位置
const updateGroupMenuPosition = async () => {
  const groupId = activeGroupMenu.value;
  if (!groupId) return;

  await nextTick();

  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

  const trigger = groupMenuTriggerRefs.get(groupId);
  const popup = groupMenuPopupRefs.get(groupId);

  if (!trigger || !popup) return;

  const triggerRect = trigger.getBoundingClientRect();
  const popupRect = popup.getBoundingClientRect();

  const windowWidth = window.innerWidth;
  const margin = 8;

  // 默认在触发按钮正下方居中
  let left = triggerRect.left + triggerRect.width / 2 - popupRect.width / 2;

  // 左右边缘保护
  left = Math.max(
    margin,
    Math.min(left, windowWidth - popupRect.width - margin),
  );

  // 转换为相对于触发按钮的坐标
  groupMenuPopupStyles.value = {
    ...groupMenuPopupStyles.value,
    [groupId]: {
      left: `${left - triggerRect.left}px`,
      transform: "none",
    },
  };
};

const toggleGroupMenu = (groupId: string) => {
  if (activeGroupMenu.value === groupId) {
    activeGroupMenu.value = null;
    return;
  }

  activeGroupMenu.value = groupId;
  updateGroupMenuPosition();
};

const FORMAT_TOOLBAR_ACTIONS = new Set<
  | "bold"
  | "italic"
  | "strikethrough"
  | "link"
  | "inlineCode"
  | "clearFormatting"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "unorderedList"
  | "orderedList"
  | "taskList"
  | "blockquote"
  | "alert-note"
  | "alert-tip"
  | "alert-important"
  | "alert-warning"
  | "alert-caution"
  | "codeBlock"
  | "inlineMath"
  | "mathBlock"
  | "mermaid"
  | "thematicBreak"
>([
  "bold",
  "italic",
  "strikethrough",
  "link",
  "inlineCode",
  "clearFormatting",
  "h1",
  "h2",
  "h3",
  "h4",
  "unorderedList",
  "orderedList",
  "taskList",
  "blockquote",
  "alert-note",
  "alert-tip",
  "alert-important",
  "alert-warning",
  "alert-caution",
  "codeBlock",
  "inlineMath",
  "mathBlock",
  "mermaid",
  "thematicBreak",
]);

const handleGroupItemClick = (item: ToolbarMenuItem) => {
  if (item.id === "stackList") {
    activeGroupMenu.value = null;
    handleStackListClick();
    return;
  }

  if (
    item.id === "paste" ||
    item.id === "pasteAsPlainText" ||
    item.id === "copy" ||
    item.id === "cut"
  ) {
    activeGroupMenu.value = null;
    handleClipboardToolbarAction(item.id);
    return;
  }

  if (FORMAT_TOOLBAR_ACTIONS.has(item.id as any)) {
    activeGroupMenu.value = null;
    void runAction(item.id as any, { closeMenus: true });
  }
};

// ================= 工具栏模式切换动画控制 =================

const isToolbarTransitionDisabled = ref(false);

let transitionFrame1: number | null = null;
let transitionFrame2: number | null = null;

// 只在 hidden 和 pinned 之间切换时，临时关闭过渡
watch(
  () => settingsStore.toolbarMode,
  (newMode, oldMode) => {
    if (transitionFrame1 !== null) {
      cancelAnimationFrame(transitionFrame1);
      transitionFrame1 = null;
    }

    if (transitionFrame2 !== null) {
      cancelAnimationFrame(transitionFrame2);
      transitionFrame2 = null;
    }

    const isTargetSwitch =
      (oldMode === "hidden" && newMode === "pinned") ||
      (oldMode === "pinned" && newMode === "hidden");

    if (!isTargetSwitch) {
      isToolbarTransitionDisabled.value = false;
      return;
    }

    isToolbarTransitionDisabled.value = true;

    transitionFrame1 = requestAnimationFrame(() => {
      transitionFrame1 = null;

      transitionFrame2 = requestAnimationFrame(() => {
        transitionFrame2 = null;
        isToolbarTransitionDisabled.value = false;
      });
    });
  },
);

// ================= 工具栏分组配置 =================

// 数组顺序即工具栏显示顺序。
// 空间不足时，从数组末尾开始按整个分组收纳。
const toolbarItems: ToolbarGroup[] = [
  // 1. 粘贴分组
  {
    id: "pasteGroup",
    labelKey: "toolbar.pasteGroup",
    icon: PasteIcon as unknown as Component,
    items: [
      {
        id: "paste",
        labelKey: "toolbar.paste",
        icon: PasteIcon as unknown as Component,
        shortcut: () => getShortcutLabel("clipboard-paste"),
      },
      {
        id: "pasteAsPlainText",
        labelKey: "toolbar.pasteAsPlainText",
        icon: PasteAsPlainTextIcon as unknown as Component,
        shortcut: () => getShortcutLabel("clipboard-paste-plain"),
      },
      {
        id: "copy",
        labelKey: "toolbar.copy",
        icon: CopyIcon as unknown as Component,
        shortcut: () => getShortcutLabel("clipboard-copy"),
      },
      {
        id: "cut",
        labelKey: "toolbar.cut",
        icon: CutIcon as unknown as Component,
        shortcut: () => getShortcutLabel("clipboard-cut"),
      },
    ],
  },

  // 2. 格式分组
  {
    id: "formatGroup",
    labelKey: "toolbar.formatGroup",
    icon: TextBoldIcon as unknown as Component,
    items: [
      {
        id: "bold",
        labelKey: "toolbar.bold",
        icon: TextBoldIcon as unknown as Component,
        shortcut: () => getShortcutLabel("format-bold"),
      },
      {
        id: "italic",
        labelKey: "toolbar.italic",
        icon: TextItalicIcon as unknown as Component,
        shortcut: () => getShortcutLabel("format-italic"),
      },
      {
        id: "strikethrough",
        labelKey: "toolbar.strikethrough",
        icon: TextStrikethroughIcon as unknown as Component,
        hint: "~~A~~",
      },
      {
        id: "link",
        labelKey: "toolbar.link",
        icon: LinkIcon as unknown as Component,
        shortcut: () => getShortcutLabel("format-link"),
      },
      {
        id: "inlineCode",
        labelKey: "toolbar.inlineCode",
        icon: InlineCodeIcon as unknown as Component,
        hint: "`code`",
      },
      {
        id: "formatSeparator",
        labelKey: "",
        kind: "separator",
      },
      {
        id: "clearFormatting",
        labelKey: "toolbar.clearFormatting",
        icon: ClearFormattingIcon as unknown as Component,
        shortcut: () => getShortcutLabel("format-clear"),
      },
    ],
  },

  // 3. 标题分组
  {
    id: "headingGroup",
    labelKey: "toolbar.headingGroup",
    icon: H1Icon as unknown as Component,
    items: [
      {
        id: "h1",
        labelKey: "toolbar.h1",
        icon: H1Icon as unknown as Component,
        shortcut: () => getShortcutLabel("format-h1"),
      },
      {
        id: "h2",
        labelKey: "toolbar.h2",
        icon: H2Icon as unknown as Component,
        shortcut: () => getShortcutLabel("format-h2"),
      },
      {
        id: "h3",
        labelKey: "toolbar.h3",
        icon: H3Icon as unknown as Component,
        shortcut: () => getShortcutLabel("format-h3"),
      },
      {
        id: "h4",
        labelKey: "toolbar.h4",
        icon: H4Icon as unknown as Component,
        shortcut: () => getShortcutLabel("format-h4"),
      },
    ],
  },

  // 4. 列表分组
  {
    id: "listGroup",
    labelKey: "toolbar.listGroup",
    icon: UnorderedListIcon as unknown as Component,
    items: [
      {
        id: "unorderedList",
        labelKey: "toolbar.unorderedList",
        icon: UnorderedListIcon as unknown as Component,
        shortcut: () => getShortcutLabel("format-unordered-list"),
      },
      {
        id: "orderedList",
        labelKey: "toolbar.orderedList",
        icon: OrderedListIcon as unknown as Component,
        shortcut: () => getShortcutLabel("format-ordered-list"),
      },
    ],
  },

  // 5. 清单分组
  {
    id: "taskGroup",
    labelKey: "toolbar.taskGroup",
    icon: TaskListIcon as unknown as Component,
    items: [
      {
        id: "taskList",
        labelKey: "toolbar.taskList",
        icon: TaskListIcon as unknown as Component,
        hint: "- [ ]",
      },
      {
        id: "stackList",
        labelKey: "toolbar.stackList",
        icon: StackListIcon as unknown as Component,
        hint: "LIFO",
      },
    ],
  },

  // 6. 引用分组：普通引用 + GitHub Alerts
  {
    id: "quoteGroup",
    labelKey: "toolbar.quoteGroup",
    icon: BlockquoteIcon as unknown as Component,
    items: [
      {
        id: "blockquote",
        labelKey: "toolbar.blockquote",
        icon: BlockquoteIcon as unknown as Component,
        shortcut: () => getShortcutLabel("format-blockquote"),
      },
      {
        id: "alertSeparator",
        labelKey: "",
        kind: "separator",
      },
      {
        id: "alert-note",
        labelKey: "editor.note",
        iconSvg: ALERT_STYLES.note.iconSvg,
        alertType: "note",
      },
      {
        id: "alert-tip",
        labelKey: "editor.tip",
        iconSvg: ALERT_STYLES.tip.iconSvg,
        alertType: "tip",
      },
      {
        id: "alert-important",
        labelKey: "editor.important",
        iconSvg: ALERT_STYLES.important.iconSvg,
        alertType: "important",
      },
      {
        id: "alert-warning",
        labelKey: "editor.warning",
        iconSvg: ALERT_STYLES.warning.iconSvg,
        alertType: "warning",
      },
      {
        id: "alert-caution",
        labelKey: "editor.caution",
        iconSvg: ALERT_STYLES.caution.iconSvg,
        alertType: "caution",
      },
    ],
  },

  // 7. 图片按钮
  {
    id: "image",
    labelKey: "toolbar.image",
    kind: "image",
    items: [],
  },

  // 8. 表格按钮
  {
    id: "table",
    labelKey: "toolbar.table",
    kind: "table",
    items: [],
  },
];

// More Tabs 下拉菜单中始终存在的工具。

const moreMenuItems: ToolbarMenuItem[] = [
  {
    id: "codeBlock",
    labelKey: "toolbar.codeBlock",
    icon: CodeBlockIcon as unknown as Component,
    shortcut: () => getShortcutLabel("insert-code-block"),
  },
  {
    id: "inlineMath",
    labelKey: "toolbar.inlineMath",
    icon: MathIcon as unknown as Component,
    hint: "$x+y$",
  },
  {
    id: "mathBlock",
    labelKey: "toolbar.mathBlock",
    icon: MathBlockIcon as unknown as Component,
    shortcut: () => getShortcutLabel("insert-math-block"),
  },
  {
    id: "mermaid",
    labelKey: "toolbar.mermaid",
    icon: FlowchartIcon as unknown as Component,
    hint: "Mermaid",
  },
  {
    id: "thematicBreak",
    labelKey: "toolbar.thematicBreak",
    icon: ThematicBreakIcon as unknown as Component,
    hint: "---",
  },
];

const getAlertColorClass = (type?: AlertType) => {
  switch (type) {
    case "note":
      return "text-[#0969da] dark:text-[#58a6ff]";
    case "tip":
      return "text-[#1a7f37] dark:text-[#3fb950]";
    case "important":
      return "text-[#8250df] dark:text-[#bc8cff]";
    case "caution":
      return "text-[#cf222e] dark:text-[#f85149]";
    case "warning":
      return "text-[#9a6700] dark:text-[#d4a72c]";
    default:
      return "";
  }
};

// ================= 智能收纳队列 =================
const adaptiveToolbarItems: ToolbarGroup[] = [
  ...toolbarItems.slice(1),

  ...moreMenuItems.map((item) => ({
    id: item.id,
    labelKey: item.labelKey,
    icon: item.icon,
    kind: "command" as const,
    items: [item],
  })),
];

// ================= 工具栏响应式宽度 =================

const toolbarContainerRef = ref<HTMLElement | null>(null);

// 固定模式：沿用原来的宽度
const availableWidth = ref(860);

// 悬浮模式：单独记录正文版心宽度
const floatingAvailableWidth = ref(900);

let resizeObserver: ResizeObserver | null = null;

// 窗口变宽时禁用工具栏宽度过渡
const isWidthExpansionTransitionDisabled = ref(false);

let widthTransitionFrame1: number | null = null;
let widthTransitionFrame2: number | null = null;

watch(
  () =>
    floatingMode.value ? floatingAvailableWidth.value : availableWidth.value,
  (newWidth, oldWidth) => {
    if (widthTransitionFrame1 !== null) {
      cancelAnimationFrame(widthTransitionFrame1);
      widthTransitionFrame1 = null;
    }

    if (widthTransitionFrame2 !== null) {
      cancelAnimationFrame(widthTransitionFrame2);
      widthTransitionFrame2 = null;
    }

    // 窗口变窄：恢复原来的平滑过渡
    if (newWidth <= oldWidth) {
      isWidthExpansionTransitionDisabled.value = false;
      return;
    }

    // 窗口变宽：暂时关闭过渡
    isWidthExpansionTransitionDisabled.value = true;

    widthTransitionFrame1 = requestAnimationFrame(() => {
      widthTransitionFrame1 = null;

      widthTransitionFrame2 = requestAnimationFrame(() => {
        widthTransitionFrame2 = null;
        isWidthExpansionTransitionDisabled.value = false;
      });
    });
  },
);

// 固定模式保持原来的 860px 上限。
// 悬浮模式跟随正文版心，最大宽度 900px。
const toolbarWidth = computed(() => {
  if (floatingMode.value) {
    return Math.min(900, Math.max(0, floatingAvailableWidth.value));
  }

  return Math.min(860, Math.max(0, availableWidth.value));
});

// 根据模式计算中间区域可见项目数量。
// 左侧粘贴分组与右侧 Emoji 始终固定，不参与收纳。
const maxVisibleOptionalItems = computed(() => {
  const totalItems = adaptiveToolbarItems.length;

  if (floatingMode.value) {
    // 不显示 More Tools 时的最大可见数量
    const maxWithoutMore = Math.floor((toolbarWidth.value - 59) / 52) - 1;

    if (maxWithoutMore >= totalItems) {
      return totalItems;
    }

    // 预留 More Tools 按钮空间
    return Math.max(
      0,
      Math.min(totalItems, Math.floor((toolbarWidth.value - 107) / 52) - 1),
    );
  }

  // 固定模式：预留左右固定按钮及 More Tools 的空间
  return Math.max(
    0,
    Math.min(totalItems, Math.floor((toolbarWidth.value - 83) / 40) - 1),
  );
});

// 当前模式使用的智能收纳队列
const activeToolbarItems = computed(() => adaptiveToolbarItems);

// 左侧固定粘贴分组 + 中间可见项目
const visibleToolbarItems = computed(() => [
  toolbarItems[0],
  ...activeToolbarItems.value.slice(0, maxVisibleOptionalItems.value),
]);

// 收纳到 More Tools 的项目
const overflowToolbarItems = computed(() =>
  activeToolbarItems.value.slice(maxVisibleOptionalItems.value),
);

// ================= 生命周期与宽度监听 =================

onMounted(() => {
  window.addEventListener("resize", updateEmojiPopupPosition);
  window.addEventListener("scroll", updateEmojiPopupPosition, true);

  window.addEventListener("resize", updateGroupMenuPosition);
  window.addEventListener("scroll", updateGroupMenuPosition, true);

  document.addEventListener("pointerdown", handleToolbarContextMenuPointerDown);
  document.addEventListener("keydown", handleToolbarContextMenuKeydown);
  document.addEventListener("pointerdown", handleGroupMenuPointerDown);
  document.addEventListener("pointerdown", handleEmojiOutsidePointerDown);

  // 根据工具栏模式选择宽度监听目标
  const toolbarArea = floatingMode.value
    ? toolbarContainerRef.value?.parentElement?.querySelector<HTMLElement>(
        ".milkdown-container",
      )
    : toolbarContainerRef.value?.parentElement;

  if (!toolbarArea) return;

  const updateWidth = () => {
    if (floatingMode.value) {
      floatingAvailableWidth.value = toolbarArea.clientWidth;
    } else {
      availableWidth.value = toolbarArea.clientWidth;
    }
  };

  updateWidth();

  resizeObserver = new ResizeObserver(updateWidth);
  resizeObserver.observe(toolbarArea);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", updateEmojiPopupPosition);
  window.removeEventListener("scroll", updateEmojiPopupPosition, true);

  clearOverflowTableCloseTimer();

  window.removeEventListener("resize", updateGroupMenuPosition);
  window.removeEventListener("scroll", updateGroupMenuPosition, true);

  document.removeEventListener(
    "pointerdown",
    handleToolbarContextMenuPointerDown,
  );
  document.removeEventListener("keydown", handleToolbarContextMenuKeydown);
  document.removeEventListener("pointerdown", handleGroupMenuPointerDown);
  document.removeEventListener("pointerdown", handleEmojiOutsidePointerDown);

  resizeObserver?.disconnect();
  resizeObserver = null;

  if (transitionFrame1 !== null) {
    cancelAnimationFrame(transitionFrame1);
  }

  if (transitionFrame2 !== null) {
    cancelAnimationFrame(transitionFrame2);
  }

  if (widthTransitionFrame1 !== null) {
    cancelAnimationFrame(widthTransitionFrame1);
  }

  if (widthTransitionFrame2 !== null) {
    cancelAnimationFrame(widthTransitionFrame2);
  }
});

// 分组菜单点击外部关闭
const handleGroupMenuPointerDown = (event: PointerEvent) => {
  if (!activeGroupMenu.value) return;

  const target = event.target as HTMLElement | null;

  if (!target?.closest(".toolbar-group-menu")) {
    activeGroupMenu.value = null;
  }
};

// ================= More Tabs 下拉菜单 =================

const {
  isOpen: isMoreMenuOpen,
  dropdownRef: moreMenuRef,
  toggleMenu: toggleMoreMenu,
  handleMouseEnter: handleMoreMouseEnter,
  handleMouseLeave: handleMoreMouseLeave,
} = useSmartDropdown(100);

// More Tools 手风琴：同一时间只展开一个分组
const activeOverflowGroup = ref<string | null>(null);

const toggleOverflowGroup = (groupId: string) => {
  activeOverflowGroup.value =
    activeOverflowGroup.value === groupId ? null : groupId;
};

// More Tabs 中点击 stackList 与剪贴板命令时，仅在可视化视图下生效
const handleMoreItemClick = (item: ToolbarMenuItem) => {
  if (item.id === "stackList") {
    isMoreMenuOpen.value = false;
    handleStackListClick();
    return;
  }

  if (
    item.id === "paste" ||
    item.id === "pasteAsPlainText" ||
    item.id === "copy" ||
    item.id === "cut"
  ) {
    isMoreMenuOpen.value = false;
    handleClipboardToolbarAction(item.id);
    return;
  }

  if (FORMAT_TOOLBAR_ACTIONS.has(item.id as any)) {
    isMoreMenuOpen.value = false;
    void runAction(item.id as any, { closeMenus: true });
  }
};

// ================= TablePicker 下拉菜单 =================

// More Tabs 二级菜单
const isOverflowTableMenuOpen = ref(false);
const overflowTableTriggerRef = ref<HTMLElement | null>(null);

let overflowTableCloseTimer: ReturnType<typeof setTimeout> | null = null;

const setOverflowTableTriggerRef = (el: unknown) => {
  overflowTableTriggerRef.value = el instanceof HTMLElement ? el : null;
};

const clearOverflowTableCloseTimer = () => {
  if (overflowTableCloseTimer !== null) {
    clearTimeout(overflowTableCloseTimer);
    overflowTableCloseTimer = null;
  }
};

// 打开 More Tabs 二级菜单
const openOverflowTableMenu = () => {
  activeGroupMenu.value = null;
  clearOverflowTableCloseTimer();
  handleMoreMouseEnter();
  isOverflowTableMenuOpen.value = true;
};

// 延迟关闭，允许鼠标移动到二级菜单
const scheduleCloseOverflowTableMenu = () => {
  clearOverflowTableCloseTimer();

  overflowTableCloseTimer = setTimeout(() => {
    isOverflowTableMenuOpen.value = false;
    overflowTableCloseTimer = null;
  }, 100);
};

// 点击切换 More Tabs 二级菜单
const toggleOverflowTableMenu = () => {
  if (isOverflowTableMenuOpen.value) {
    clearOverflowTableCloseTimer();
    isOverflowTableMenuOpen.value = false;
  } else {
    openOverflowTableMenu();
  }
};

// 一级菜单关闭时，同时关闭二级菜单
watch(isMoreMenuOpen, (isOpen) => {
  if (!isOpen) {
    clearOverflowTableCloseTimer();
    isOverflowTableMenuOpen.value = false;
  }
});

// 普通工具栏表格菜单
const {
  isOpen: isTableMenuOpen,
  dropdownRef: tableMenuRef,
  toggleMenu: toggleTableMenu,
  handleMouseEnter: handleTableMouseEnter,
  handleMouseLeave: handleTableMouseLeave,
  forceClose: forceCloseTableMenu,
} = useSmartDropdown(100);

// 获取普通工具栏表格按钮的真实 DOM
const setTableMenuTriggerRef = (el: unknown) => {
  tableMenuRef.value = el instanceof HTMLElement ? el : null;
};

// 统一处理表格选择
const onTableSelect = (rows: number, cols: number) => {
  void runAction("table", { rows, cols, closeMenus: true });

  forceCloseTableMenu();
  clearOverflowTableCloseTimer();
  isOverflowTableMenuOpen.value = false;
  isMoreMenuOpen.value = false;
};

// ================= Emoji Picker =================

const {
  isOpen: isEmojiMenuOpen,
  dropdownRef: emojiMenuRef,
  toggleMenu: toggleEmojiMenu,
  handleMouseEnter: handleEmojiMouseEnter,
  handleMouseLeave: handleEmojiMouseLeave,
  forceClose: forceCloseEmojiMenu,
} = useSmartDropdown(100);

// Emoji Picker 弹窗定位
const emojiPopupRef = ref<HTMLElement | null>(null);

const emojiPopupStyle = ref({
  top: "0px",
  left: "0px",
});

// 根据触发按钮和弹窗实际尺寸计算位置
const updateEmojiPopupPosition = async () => {
  if (!isEmojiMenuOpen.value || !emojiMenuRef.value) return;

  await nextTick();

  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

  if (!emojiPopupRef.value || !emojiMenuRef.value) return;

  const triggerRect = emojiMenuRef.value.getBoundingClientRect();
  const popupRect = emojiPopupRef.value.getBoundingClientRect();

  const windowWidth = window.innerWidth;
  const margin = 8;

  // 默认在入口正下方居中
  let left = triggerRect.left + triggerRect.width / 2 - popupRect.width / 2;

  // 左右边缘保护
  left = Math.max(
    margin,
    Math.min(left, windowWidth - popupRect.width - margin),
  );

  emojiPopupStyle.value = {
    top: `${triggerRect.bottom + 8}px`,
    left: `${left}px`,
  };
};

// 弹窗打开后重新计算位置
watch(isEmojiMenuOpen, (isOpen) => {
  if (isOpen) {
    updateEmojiPopupPosition();
  }
});

// 动态向 EditorMarkdown 获取当前真实光标上下文
const emojiInsertContext = ref<EmojiInsertContext | null>(null);

// 弹窗打开时，触发事件去拉取最新上下文
watch(isEmojiMenuOpen, (isOpen) => {
  if (isOpen) {
    // 1. 派发请求，让 EditorMarkdown 去拿数据
    const event = new CustomEvent("finchmark:request-emoji-context", {
      detail: {
        callback: (ctx: EmojiInsertContext) => {
          emojiInsertContext.value = ctx;
        },
      },
    });
    window.dispatchEvent(event);
  }
});

// 处理 Emoji 选择
const onEmojiSelect = (emoji: string) => {
  if (!emojiInsertContext.value) return; // 如果没有上下文，不处理

  const plan = buildEmojiInsertion(emoji, {
    ...emojiInsertContext.value,
    recordHistory: true,
  });
  if (plan.insertText) {
    window.dispatchEvent(
      new CustomEvent("finchmark:insert-emoji", {
        detail: {
          emoji,
          insertText: plan.insertText,
          source: "toolbar" as const,
        },
      }),
    );
  }
  forceCloseEmojiMenu();
};

const handleEmojiOutsidePointerDown = (event: PointerEvent) => {
  if (!isEmojiMenuOpen.value) return;
  const target = event.target as Node | null;
  if (!target) return;
  if (
    emojiMenuRef.value?.contains(target) ||
    emojiPopupRef.value?.contains(target)
  ) {
    return;
  }
  forceCloseEmojiMenu();
};
</script>

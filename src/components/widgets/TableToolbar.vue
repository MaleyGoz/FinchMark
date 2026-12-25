<!-- src/components/widgets/TableToolbar.vue — 当前表格左上方快捷工具栏 -->
<template>
  <div
    v-if="isVisible"
    ref="toolbarRef"
    class="fixed z-[9995] flex items-center gap-1 px-2 py-1 rounded-[10px] border select-none transition-opacity duration-150"
    :style="toolbarStyle"
    @mousedown.prevent.stop
    @click.stop
  >
    <!-- 1~3：列对齐按钮（整列为最小单位，使用全局 Tooltip） -->
    <Tooltip :content="t('editor.tableAlignLeft')">
      <button
        type="button"
        class="finch-table-btn"
        :aria-label="t('editor.tableAlignLeft')"
        @click="handleAction('alignLeft')"
      >
        <component :is="AlignLeftIcon" class="w-4 h-4 finch-table-icon" />
      </button>
    </Tooltip>

    <Tooltip :content="t('editor.tableAlignCenter')">
      <button
        type="button"
        class="finch-table-btn"
        :aria-label="t('editor.tableAlignCenter')"
        @click="handleAction('alignCenter')"
      >
        <component :is="AlignCenterIcon" class="w-4 h-4 finch-table-icon" />
      </button>
    </Tooltip>

    <Tooltip :content="t('editor.tableAlignRight')">
      <button
        type="button"
        class="finch-table-btn"
        :aria-label="t('editor.tableAlignRight')"
        @click="handleAction('alignRight')"
      >
        <component :is="AlignRightIcon" class="w-4 h-4 finch-table-icon" />
      </button>
    </Tooltip>

    <div class="finch-table-divider" />

    <!-- 4：插入分组（图标 + 文字 + 智能 chevronUp / chevronDown） -->
    <div class="relative">
      <button
        type="button"
        class="finch-table-group-btn"
        :class="{ 'is-open': activeGroup === 'insert' }"
        :aria-expanded="activeGroup === 'insert'"
        @click="toggleGroup('insert')"
      >
        <component :is="InsertRowBelowIcon" class="w-4 h-4 finch-table-icon" />
        <span class="finch-table-group-label">{{
          t("editor.tableGroupInsert")
        }}</span>
        <component
          :is="
            menuOpenUpward && activeGroup === 'insert'
              ? ChevronUpIcon
              : ChevronDownIcon
          "
          class="w-3.5 h-3.5 finch-table-chevron"
        />
      </button>

      <div
        v-if="activeGroup === 'insert'"
        ref="menuRef"
        class="finch-table-menu"
        :style="dropdownPositionStyle"
      >
        <button
          type="button"
          class="finch-table-menu-item"
          @click="handleAction('insertRowBelow')"
        >
          <component
            :is="InsertRowBelowIcon"
            class="w-4 h-4 finch-table-icon"
          />
          <span class="flex-1 text-left">{{
            t("editor.tableInsertRowBelow")
          }}</span>
          <span class="finch-table-shortcut finch-shortcut">{{
            getShortcutLabel("table-insert-row-below")
          }}</span>
        </button>
        <button
          type="button"
          class="finch-table-menu-item"
          @click="handleAction('insertRowAbove')"
        >
          <component
            :is="InsertRowAboveIcon"
            class="w-4 h-4 finch-table-icon"
          />
          <span>{{ t("editor.tableInsertRowAbove") }}</span>
        </button>

        <button
          type="button"
          class="finch-table-menu-item"
          @click="handleAction('insertColumnLeft')"
        >
          <component
            :is="InsertColumnLeftIcon"
            class="w-4 h-4 finch-table-icon"
          />
          <span>{{ t("editor.tableInsertColumnLeft") }}</span>
        </button>
        <button
          type="button"
          class="finch-table-menu-item"
          @click="handleAction('insertColumnRight')"
        >
          <component
            :is="InsertColumnRightIcon"
            class="w-4 h-4 finch-table-icon"
          />
          <span>{{ t("editor.tableInsertColumnRight") }}</span>
        </button>
      </div>
    </div>

    <!-- 5：移动分组（图标 + 文字 + 智能 chevronUp / chevronDown） -->
    <div class="relative">
      <button
        type="button"
        class="finch-table-group-btn"
        :class="{ 'is-open': activeGroup === 'move' }"
        :aria-expanded="activeGroup === 'move'"
        @click="toggleGroup('move')"
      >
        <component :is="ArrowMoveIcon" class="w-4 h-4 finch-table-icon" />
        <span class="finch-table-group-label">{{
          t("editor.tableGroupMove")
        }}</span>
        <component
          :is="
            menuOpenUpward && activeGroup === 'move'
              ? ChevronUpIcon
              : ChevronDownIcon
          "
          class="w-3.5 h-3.5 finch-table-chevron"
        />
      </button>

      <div
        v-if="activeGroup === 'move'"
        ref="menuRef"
        class="finch-table-menu"
        :style="dropdownPositionStyle"
      >
        <button
          type="button"
          class="finch-table-menu-item"
          @click="handleAction('moveRowUp')"
        >
          <component :is="MoveRowUpIcon" class="w-4 h-4 finch-table-icon" />
          <span class="flex-1 text-left">{{ t("editor.tableMoveRowUp") }}</span>
          <span class="finch-table-shortcut finch-shortcut">{{
            getShortcutLabel("table-move-row-up")
          }}</span>
        </button>
        <button
          type="button"
          class="finch-table-menu-item"
          @click="handleAction('moveRowDown')"
        >
          <component :is="MoveRowDownIcon" class="w-4 h-4 finch-table-icon" />
          <span class="flex-1 text-left">{{
            t("editor.tableMoveRowDown")
          }}</span>
          <span class="finch-table-shortcut finch-shortcut">{{
            getShortcutLabel("table-move-row-down")
          }}</span>
        </button>
        <button
          type="button"
          class="finch-table-menu-item"
          @click="handleAction('moveColumnLeft')"
        >
          <component
            :is="MoveColumnLeftIcon"
            class="w-4 h-4 finch-table-icon"
          />
          <span class="flex-1 text-left">{{
            t("editor.tableMoveColumnLeft")
          }}</span>
          <span class="finch-table-shortcut finch-shortcut">{{
            getShortcutLabel("table-move-column-left")
          }}</span>
        </button>
        <button
          type="button"
          class="finch-table-menu-item"
          @click="handleAction('moveColumnRight')"
        >
          <component
            :is="MoveColumnRightIcon"
            class="w-4 h-4 finch-table-icon"
          />
          <span class="flex-1 text-left">{{
            t("editor.tableMoveColumnRight")
          }}</span>
          <span class="finch-table-shortcut finch-shortcut">{{
            getShortcutLabel("table-move-column-right")
          }}</span>
        </button>
      </div>
    </div>

    <!-- 6：删除分组（图标 + 文字 + 智能 chevronUp / chevronDown） -->
    <div class="relative">
      <button
        type="button"
        class="finch-table-group-btn is-danger"
        :class="{ 'is-open': activeGroup === 'delete' }"
        :aria-expanded="activeGroup === 'delete'"
        @click="toggleGroup('delete')"
      >
        <component :is="DeleteIcon" class="w-4 h-4 finch-table-icon" />
        <span class="finch-table-group-label">{{
          t("editor.tableGroupDelete")
        }}</span>
        <component
          :is="
            menuOpenUpward && activeGroup === 'delete'
              ? ChevronUpIcon
              : ChevronDownIcon
          "
          class="w-3.5 h-3.5 finch-table-chevron"
        />
      </button>

      <div
        v-if="activeGroup === 'delete'"
        ref="menuRef"
        class="finch-table-menu"
        :style="dropdownPositionStyle"
      >
        <button
          type="button"
          class="finch-table-menu-item is-danger"
          @click="handleAction('deleteColumn')"
        >
          <component :is="DeleteColumnIcon" class="w-4 h-4 finch-table-icon" />
          <span>{{ t("editor.tableDeleteColumn") }}</span>
        </button>
        <button
          type="button"
          class="finch-table-menu-item is-danger"
          @click="handleAction('deleteRow')"
        >
          <component :is="DeleteRowIcon" class="w-4 h-4 finch-table-icon" />
          <span>{{ t("editor.tableDeleteRow") }}</span>
        </button>
        <div class="finch-table-menu-divider" />
        <button
          type="button"
          class="finch-table-menu-item is-danger"
          @click="handleAction('deleteTable')"
        >
          <component :is="DeleteIcon" class="w-4 h-4 finch-table-icon" />
          <span>{{ t("editor.tableDeleteTable") }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import type { EditorView } from "@milkdown/kit/prose/view";
import { getShortcutLabel } from "../../composables/shortcut";
import {
  isCursorInTable,
  runTableAction,
  type TableActionId,
} from "../../composables/tableActions.ts";
import Tooltip from "./Tooltip.vue";

import AlignLeftIcon from "../../assets/ui-icons/table/alignLeft.svg";
import AlignCenterIcon from "../../assets/ui-icons/table/alignCenter.svg";
import AlignRightIcon from "../../assets/ui-icons/table/alignRight.svg";
import InsertRowAboveIcon from "../../assets/ui-icons/table/insertRowAbove.svg";
import InsertRowBelowIcon from "../../assets/ui-icons/table/insertRowBelow.svg";
import InsertColumnLeftIcon from "../../assets/ui-icons/table/insertColumnLeft.svg";
import InsertColumnRightIcon from "../../assets/ui-icons/table/insertColumnRight.svg";
import MoveRowUpIcon from "../../assets/ui-icons/table/moveRowUp.svg";
import MoveRowDownIcon from "../../assets/ui-icons/table/moveRowDown.svg";
import MoveColumnLeftIcon from "../../assets/ui-icons/table/moveColumnLeft.svg";
import MoveColumnRightIcon from "../../assets/ui-icons/table/moveColumnRight.svg";
import DeleteColumnIcon from "../../assets/ui-icons/table/deleteColumn.svg";
import DeleteRowIcon from "../../assets/ui-icons/table/deleteRow.svg";
import DeleteIcon from "../../assets/ui-icons/table/delete.svg";
import ArrowMoveIcon from "../../assets/ui-icons/table/arrowMove.svg";
import ChevronUpIcon from "../../assets/ui-icons/common/chevronUp.svg";
import ChevronDownIcon from "../../assets/ui-icons/common/chevronDown.svg";

type GroupId = "insert" | "move" | "delete" | null;

const props = withDefaults(
  defineProps<{
    getView: () => EditorView | null;
    rootEl?: HTMLElement | null;
    disabled?: boolean;
    isDark?: boolean;
  }>(),
  {
    rootEl: null,
    disabled: false,
    isDark: false,
  },
);

const { t } = useI18n();
const toolbarRef = ref<HTMLElement | null>(null);
const menuRef = ref<HTMLElement | null>(null);
const isVisible = ref(false);
const activeGroup = ref<GroupId>(null);
const menuOpenUpward = ref(false);
const menuHorizontalOffset = ref(0);

const dropdownPositionStyle = computed(() => {
  const verticalStyle = menuOpenUpward.value
    ? { bottom: "calc(100% + 6px)", top: "auto" }
    : { top: "calc(100% + 6px)", bottom: "auto" };

  return {
    ...verticalStyle,
    left: "50%",
    right: "auto",
    transform: `translateX(calc(-50% + ${menuHorizontalOffset.value}px))`,
  };
});

const positionCoords = ref({
  top: 0,
  left: 0,
});

const toolbarStyle = computed(() => {
  const dark =
    props.isDark || document.documentElement.classList.contains("dark");
  return {
    top: `${positionCoords.value.top}px`,
    left: `${positionCoords.value.left}px`,
    backgroundColor: dark ? "var(--finch-bg-toolbar)" : "#ffffff",
    borderColor: "var(--finch-border-subtle)",
    color: "var(--finch-text-main)",
    boxShadow: dark
      ? "0 10px 28px rgba(0, 0, 0, 0.45)"
      : "0 8px 24px rgba(0, 0, 0, 0.12)",
  };
});

const syncDropdownPosition = async () => {
  menuHorizontalOffset.value = 0;
  menuOpenUpward.value = false;
  if (!activeGroup.value) return;

  await nextTick();
  const menuEl = menuRef.value;
  if (!menuEl) return;

  const margin = 8;
  const gap = 6;
  const toolbarRect = toolbarRef.value?.getBoundingClientRect();
  const initialRect = menuEl.getBoundingClientRect();

  // 1. 上下方向防截断
  if (toolbarRect) {
    const spaceBelow = window.innerHeight - toolbarRect.bottom - gap - margin;
    const spaceAbove = toolbarRect.top - gap - margin;
    menuOpenUpward.value =
      spaceBelow < initialRect.height && spaceAbove > spaceBelow;
  }

  await nextTick();
  const centeredRect = menuEl.getBoundingClientRect();

  // 2. 居中后若超出屏幕左右安全边距，按实际溢出像素回拉
  let offset = 0;
  if (centeredRect.right > window.innerWidth - margin) {
    offset -= centeredRect.right - (window.innerWidth - margin);
  }
  if (centeredRect.left + offset < margin) {
    offset += margin - (centeredRect.left + offset);
  }
  menuHorizontalOffset.value = offset;
};

/**
 * 定位到当前焦点所在表格的右上方（与表格右边缘对齐），并智能决定下拉分组菜单向上或向下展开
 */
const updateToolbarPosition = async (tableEl: HTMLElement | null) => {
  if (!tableEl) {
    isVisible.value = false;
    activeGroup.value = null;
    return;
  }

  isVisible.value = true;
  await nextTick();

  const toolbarEl = toolbarRef.value;
  if (!toolbarEl) return;

  const tableRect = tableEl.getBoundingClientRect();
  const toolbarRect = toolbarEl.getBoundingClientRect();
  const margin = 8;
  const gap = 6;
  const toolbarW = toolbarRect.width || 360;
  const toolbarH = toolbarRect.height || 36;

  // 优先放在表格右上方；若上方空间不足则贴在表格顶部内侧上方夹紧
  let top = tableRect.top - toolbarH - gap;
  if (top < margin) {
    top = Math.min(
      window.innerHeight - toolbarH - margin,
      Math.max(margin, tableRect.top + gap),
    );
  }

  // 与表格右边缘对齐，同时保证不超出视口左右边界
  const desiredRightAlignedLeft = tableRect.right - toolbarW;
  const maxLeft = window.innerWidth - toolbarW - margin;
  const left = Math.max(margin, Math.min(desiredRightAlignedLeft, maxLeft));

  positionCoords.value = { top, left };

  // 根据工具栏下方剩余空间智能切换下拉方向（chevronDown / chevronUp）
  const estimatedMenuHeight = 210;
  const spaceBelow = window.innerHeight - (top + toolbarH + gap) - margin;
  const spaceAbove = top - gap - margin;
  menuOpenUpward.value =
    spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow;
};

const resolveTableFromNode = (
  node: Node | null | undefined,
): HTMLElement | null => {
  if (!node) return null;
  const el = node instanceof HTMLElement ? node : node.parentElement;
  const table = (el?.closest("table") as HTMLElement | null) ?? null;
  if (!table) return null;
  if (props.rootEl && !props.rootEl.contains(table)) return null;
  return table;
};

const resolveActiveTableElement = (
  view: EditorView | null,
): HTMLElement | null => {
  const domSel = window.getSelection();
  const fromDomSel =
    resolveTableFromNode(domSel?.anchorNode) ??
    resolveTableFromNode(domSel?.focusNode);
  if (fromDomSel) return fromDomSel;

  const fromActive = resolveTableFromNode(document.activeElement);
  if (fromActive) return fromActive;

  if (view && !view.isDestroyed) {
    const { $from } = view.state.selection;
    for (let d = $from.depth; d > 0; d--) {
      if ($from.node(d).type.name === "table") {
        const dom = view.nodeDOM($from.before(d));
        if (dom instanceof HTMLElement) {
          return dom.tagName === "TABLE"
            ? dom
            : (dom.querySelector("table") as HTMLElement | null);
        }
      }
    }
  }

  return null;
};

/**
 * 同步当前表格焦点与显示状态（在 IME 组字期跳过高频重算）
 */
const syncTableToolbarState = () => {
  if (props.disabled) {
    isVisible.value = false;
    activeGroup.value = null;
    return;
  }

  const view = props.getView();
  if (view && !view.isDestroyed && view.composing) {
    return;
  }

  const tableEl = resolveActiveTableElement(view);
  if (!tableEl) {
    isVisible.value = false;
    activeGroup.value = null;
    return;
  }

  void updateToolbarPosition(tableEl);
};

const toggleGroup = (group: Exclude<GroupId, null>) => {
  if (activeGroup.value === group) {
    activeGroup.value = null;
    menuHorizontalOffset.value = 0;
    return;
  }
  activeGroup.value = group;
  void syncDropdownPosition();
};

const handleAction = async (actionId: TableActionId) => {
  const view = props.getView();
  activeGroup.value = null;

  // 如果处于 IME 组字期，先尝试结束 IME 再执行动作。
  // 原因：toolbar 的 @mousedown.prevent.stop 阻止了焦点转移，
  // compositionend 不会自动触发，view.composing 可能一直是 true，
  // 导致 canRunTableAction 里的 composing 检查静默失败。
  if (view && !view.isDestroyed && view.composing) {
    try {
      // blur → 焦点回到 toolbar 按钮 → 再 focus 回 view，
      // 浏览器会走一次 compositionend；
      // 同时用一个微任务/短延时给浏览器时间清理 composing 状态。
      (document.activeElement as HTMLElement | null)?.blur?.();
      await new Promise((resolve) => setTimeout(resolve, 0));
    } catch {
      // 忽略：仍尝试继续执行动作
    }
  }

  runTableAction(view, actionId);

  requestAnimationFrame(() => {
    syncTableToolbarState();
  });
};

const handleDocumentClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null;
  if (toolbarRef.value && target && toolbarRef.value.contains(target)) {
    return;
  }
  activeGroup.value = null;
  syncTableToolbarState();
};

const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === "Escape" && activeGroup.value) {
    activeGroup.value = null;
    return;
  }
  requestAnimationFrame(() => {
    syncTableToolbarState();
  });
};

const handleViewportChange = () => {
  if (!isVisible.value) return;
  syncTableToolbarState();
};

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) {
      isVisible.value = false;
      activeGroup.value = null;
    } else {
      syncTableToolbarState();
    }
  },
);

onMounted(() => {
  document.addEventListener("click", handleDocumentClick, true);
  document.addEventListener("keyup", handleKeyDown, true);
  window.addEventListener("resize", handleViewportChange);
  window.addEventListener("scroll", handleViewportChange, true);
  syncTableToolbarState();
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleDocumentClick, true);
  document.removeEventListener("keyup", handleKeyDown, true);
  window.removeEventListener("resize", handleViewportChange);
  window.removeEventListener("scroll", handleViewportChange, true);
});

defineExpose({
  refresh: syncTableToolbarState,
});
</script>

<style scoped>
.finch-table-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  color: var(--finch-text-main);
  background: transparent;
  transition: background-color 0.15s ease;
}

.finch-table-btn:hover {
  background-color: rgba(107, 114, 128, 0.12);
}

.finch-table-group-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  color: var(--finch-text-main);
  background: transparent;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.finch-table-group-btn:hover,
.finch-table-group-btn.is-open {
  background-color: rgba(107, 114, 128, 0.12);
}

.finch-table-group-btn.is-danger:hover,
.finch-table-group-btn.is-danger.is-open {
  color: #dc2626;
  background-color: rgba(220, 38, 38, 0.08);
}

.finch-table-group-label {
  line-height: 1;
  white-space: nowrap;
  flex-shrink: 0;
}

.finch-table-chevron {
  opacity: 0.7;
  transition: transform 0.15s ease;
}

.finch-table-divider {
  width: 1px;
  height: 16px;
  margin: 0 2px;
  background-color: var(--finch-border-subtle);
}

.finch-table-menu {
  position: absolute;
  min-width: 0;
  width: max-content;
  max-width: calc(100vw - 16px);
  padding: 4px;
  border-radius: 8px;
  border: 1px solid var(--finch-border-popover);
  background-color: var(--finch-bg-popover);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.16);
  z-index: 9996;
}

.finch-table-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border-radius: 6px;
  font-size: 12px;
  white-space: nowrap;
  color: var(--finch-text-main);
  background: transparent;
  transition: background-color 0.15s ease;
}

.finch-table-menu-item > span:not(.finch-table-shortcut) {
  white-space: nowrap;
  flex-shrink: 0;
}

.finch-table-menu-item:hover {
  background-color: rgba(107, 114, 128, 0.12);
}

.finch-table-menu-item.is-danger {
  color: #dc2626;
}

.finch-table-menu-item.is-danger:hover {
  background-color: rgba(220, 38, 38, 0.08);
}

.finch-table-shortcut {
  margin-left: 12px;
  font-size: 12px;
  line-height: 1;
  color: var(--finch-text-muted);
  font-family: var(--finch-font-mono);
}

.finch-table-menu-divider {
  height: 1px;
  margin: 4px 0;
  background-color: var(--finch-border-subtle);
}

.finch-table-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: currentColor;
}
</style>

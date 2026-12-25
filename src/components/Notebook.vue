<!-- src/components/Notebook.vue — 笔记本模式双侧栏 -->

<template>
  <div
    class="h-full shrink-0 flex border-r border-subtle-border bg-panel-bg overflow-hidden select-none"
  >
    <!-- ================= 左侧：笔记本与分区导航 ================= -->
    <div
      class="shrink-0 flex flex-col min-h-0 overflow-hidden border-r border-subtle-border"
      :style="{ width: `${notebookSidebarWidth}px` }"
    >
      <!-- 顶部：折叠侧边栏 & 新建按钮 -->
      <div class="h-11 shrink-0 flex items-center justify-between px-3">
        <Tooltip
          :content="
            isSidebarCollapsed
              ? $t('notebook.expandSidebar')
              : $t('notebook.collapseSidebar')
          "
          placement="bottom"
        >
          <button
            type="button"
            class="w-7 h-7 shrink-0 rounded-md flex items-center justify-center text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            @click="toggleSidebarCollapse"
          >
            <CollapseSidebarIcon
              class="w-[17px] h-[17px] transition-transform duration-150"
              :class="{ 'rotate-180': isSidebarCollapsed }"
            />
          </button>
        </Tooltip>

        <!-- 新建按钮及下拉菜单 -->
        <div ref="createMenuRef" class="relative">
          <button
            type="button"
            class="w-7 h-7 shrink-0 rounded-md flex items-center justify-center text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            @click.stop="toggleCreateMenu"
          >
            <NewIcon class="w-[17px] h-[17px]" />
          </button>

          <div
            v-if="isCreateMenuOpen"
            class="absolute top-[calc(100%+4px)] right-0 z-30 w-max p-1 rounded-lg border border-popover-border bg-popover shadow-xl global-scrollbar-compact"
            @click.stop
          >
            <template v-for="item in createMenuItems" :key="item.action">
              <div
                v-if="item.dividerBefore"
                class="my-1 border-t border-subtle-border"
              />
              <button
                type="button"
                class="w-full h-[30px] px-2.5 rounded-md flex items-center justify-start text-left text-[12.5px] text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-main transition-colors"
                @click="handleCreateAction(item.action)"
              >
                <span class="whitespace-nowrap">{{ $t(item.labelKey) }}</span>
              </button>
            </template>
          </div>
        </div>
      </div>

      <!-- 笔记本导航区域 -->
      <div
        class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2 pb-2 space-y-1 global-scrollbar"
        @contextmenu.prevent="openBlankContextMenu($event)"
      >
        <div v-for="notebook in notebooks" :key="notebook.id">
          <!-- 笔记本行 -->
          <div
            class="h-8 px-2 rounded-md flex items-center gap-[7px] text-[13px] font-medium text-text-main hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors"
            @click="notebook.expanded = !notebook.expanded"
            @contextmenu.stop
          >
            <component
              :is="notebook.expanded ? ChevronDownIcon : ChevronRightIcon"
              class="w-3 h-3 opacity-65 shrink-0"
            />
            <svg
              class="w-[22px] h-[22px] shrink-0"
              viewBox="3.5 2.5 17 19"
              fill="none"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <!-- 内部填充：自定义笔记本颜色 -->
              <rect
                x="5.5"
                y="3.5"
                width="14"
                height="17"
                rx="3.5"
                stroke="none"
                :fill="resolveColor(notebook.color)"
              />
              <!-- 内部横线：白色主题用白色，深色主题用深色 -->
              <path class="notebook-icon-lines" d="M9 9H15.5M9 13H14" />
              <!-- 外框与左侧装订线：自定义笔记本颜色 -->
              <rect
                x="5.5"
                y="3.5"
                width="14"
                height="17"
                rx="3.5"
                fill="none"
                :stroke="resolveColor(notebook.color)"
              />
              <path
                d="M4.5 7.5H6.5M4.5 12H6.5M4.5 16.5H6.5"
                :stroke="resolveColor(notebook.color)"
              />
            </svg>
            <span class="truncate">{{ notebook.name }}</span>
          </div>

          <!-- 笔记本展开内容 -->
          <div
            v-if="notebook.expanded"
            class="ml-3 mt-0.5 pl-2 border-l border-subtle-border space-y-0.5"
          >
            <!-- 根级分区 -->
            <div
              v-for="section in notebook.sections"
              :key="section.id"
              class="h-[34px] px-2 rounded-md flex items-center gap-[9px] text-[12.5px] text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-main cursor-default transition-colors"
              @contextmenu.stop
            >
              <SectionTagIcon :color="resolveColor(section.color)" />
              <span class="truncate">{{ section.name }}</span>
            </div>

            <!-- 分区组 -->
            <div v-for="group in notebook.groups" :key="group.id" class="pt-1">
              <div
                class="h-8 px-2 flex items-center gap-2 text-[12px] font-medium text-text-secondary cursor-pointer"
                @click="group.expanded = !group.expanded"
                @contextmenu.stop
              >
                <component
                  :is="group.expanded ? ChevronDownIcon : ChevronRightIcon"
                  class="w-3 h-3 opacity-65 shrink-0"
                />
                <span class="truncate">{{ group.name }}</span>
              </div>

              <div
                v-if="group.expanded"
                class="ml-4 mt-0.5 pl-2 border-l border-subtle-border space-y-0.5"
              >
                <div
                  v-for="section in group.sections"
                  :key="section.id"
                  class="h-[34px] px-2 rounded-md flex items-center gap-[9px] text-[12.5px] text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-main cursor-default transition-colors"
                  @contextmenu.stop
                >
                  <SectionTagIcon :color="resolveColor(section.color)" />
                  <span class="truncate">{{ section.name }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部：大纲视图 -->
      <div class="shrink-0 border-t border-subtle-border">
        <div
          class="h-9 px-3 flex items-center gap-2 text-text-secondary cursor-pointer"
          @click="isOutlineExpanded = !isOutlineExpanded"
        >
          <component
            :is="isOutlineExpanded ? ChevronDownIcon : ChevronRightIcon"
            class="w-3 h-3 opacity-65 shrink-0"
          />
          <span class="text-[12px] font-medium">
            {{ $t("statusBar.outline") }}
          </span>
        </div>

        <div v-if="isOutlineExpanded" class="px-3 pb-3">
          <div class="h-7 px-2 flex items-center text-[12px] text-text-muted">
            暂无标题
          </div>
        </div>
      </div>
    </div>

    <!-- 左侧栏拖拽分隔线 -->
    <div
      class="notebook-resize-handle"
      @mousedown="startResize($event, 'notebook')"
    />

    <!-- ================= 右侧：页面与子页面 ================= -->
    <div
      class="shrink-0 flex flex-col min-h-0 overflow-hidden border-r-2 border-app-border"
      :style="{
        width: `${pageSidebarWidth}px`,
        backgroundColor: 'var(--finch-canvas-bg)',
      }"
    >
      <!-- 顶部：页面操作 -->
      <div class="h-11 shrink-0 flex items-center justify-between px-3">
        <!-- 左侧：新建页 -->
        <button
          type="button"
          class="h-7 px-2.5 shrink-0 rounded-md border border-app-border flex items-center gap-[7px] text-[12px] text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-main transition-colors"
        >
          <NewPageIcon class="w-[17px] h-[17px] shrink-0" />
          <span>{{ $t("notebook.newPage") }}</span>
        </button>

        <!-- 右侧：排序 -->
        <div ref="sortMenuRef" class="relative">
          <button
            type="button"
            class="w-7 h-7 shrink-0 rounded-md flex items-center justify-center text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            @click.stop="toggleSortMenu"
          >
            <SortIcon class="w-[17px] h-[17px]" />
          </button>

          <div
            v-if="isSortMenuOpen"
            class="absolute top-[calc(100%+4px)] right-0 z-30 w-max p-1 rounded-lg border border-popover-border bg-popover shadow-xl global-scrollbar-compact"
            @click.stop
          >
            <button
              v-for="option in sortOptions"
              :key="option.mode"
              type="button"
              class="w-full h-[30px] px-2.5 rounded-md flex items-center justify-start text-left text-[12.5px] transition-colors"
              :class="
                sortMode === option.mode
                  ? 'bg-primary-light text-primary font-medium'
                  : 'text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-main'
              "
              @click="selectSortMode(option.mode)"
            >
              <span class="whitespace-nowrap">{{ $t(option.labelKey) }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 页面列表 -->
      <div
        class="flex-1 min-h-0 overflow-y-auto px-2 pb-2 global-scrollbar"
        @contextmenu.prevent="openPageBlankContextMenu($event)"
      >
        <!-- 当前页面 -->
        <div
          class="h-9 px-[9px] rounded-md flex items-center text-[12.5px] font-medium bg-primary-light text-primary cursor-default"
          @contextmenu.stop
        >
          <span class="truncate">项目计划</span>
        </div>

        <!-- 子页面 -->
        <div class="ml-5 mt-1 pl-2 border-l border-subtle-border space-y-0.5">
          <div
            class="h-9 px-[9px] rounded-md flex items-center text-[12.5px] text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-main cursor-default transition-colors"
            @contextmenu.stop
          >
            <span class="truncate">需求分析</span>
          </div>

          <div
            class="h-9 px-[9px] rounded-md flex items-center text-[12.5px] text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-main cursor-default transition-colors"
            @contextmenu.stop
          >
            <span class="truncate">开发安排</span>
          </div>
        </div>

        <!-- 其他页面 -->
        <div
          class="mt-1 h-9 px-[9px] rounded-md flex items-center text-[12.5px] text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-main cursor-default transition-colors"
          @contextmenu.stop
        >
          <span class="truncate">会议记录</span>
        </div>

        <div
          class="mt-1 h-9 px-[9px] rounded-md flex items-center text-[12.5px] text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-main cursor-default transition-colors"
          @contextmenu.stop
        >
          <span class="truncate">参考资料</span>
        </div>
      </div>
    </div>

    <!-- 右侧栏拖拽分隔线 -->
    <div
      class="notebook-resize-handle"
      @mousedown="startResize($event, 'page')"
    />

    <!-- 页面空白区域右键菜单 -->
    <div
      v-if="isPageBlankContextMenuOpen"
      ref="pageBlankContextMenuRef"
      class="fixed z-[10000] w-max py-1 rounded-lg border border-popover-border bg-popover shadow-xl"
      :style="pageBlankContextMenuStyle"
      @click.stop
      @contextmenu.prevent
    >
      <button
        type="button"
        class="w-full min-h-8 py-1.5 px-3 flex items-center justify-center rounded-lg text-center text-xs text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        @click="handleNewPageAction"
      >
        <span class="whitespace-nowrap">{{ $t("notebook.newPage") }}</span>
      </button>
    </div>

    <!-- 导航栏空白区域右键菜单 -->
    <div
      v-if="isBlankContextMenuOpen"
      ref="blankContextMenuRef"
      class="fixed z-[10000] w-max p-1 rounded-lg border border-popover-border bg-popover shadow-xl global-scrollbar-compact"
      :style="blankContextMenuStyle"
      @click.stop
      @contextmenu.prevent
    >
      <template v-for="item in createMenuItems" :key="item.action">
        <div
          v-if="item.dividerBefore"
          class="my-1 border-t border-subtle-border"
        />
        <button
          type="button"
          class="w-full h-[30px] px-2.5 rounded-md flex items-center justify-start text-left text-[12.5px] text-text-secondary hover:bg-black/5 dark:hover:bg-white/10 hover:text-text-main transition-colors"
          @click="handleCreateAction(item.action)"
        >
          <span class="whitespace-nowrap">{{ $t(item.labelKey) }}</span>
        </button>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  defineComponent,
  h,
  nextTick,
  ref,
  onMounted,
  onBeforeUnmount,
} from "vue";
import Tooltip from "./widgets/Tooltip.vue";
import CollapseSidebarIcon from "../assets/ui-icons/notebook/collapseSidebar.svg";
import NewIcon from "../assets/ui-icons/common/new.svg";
import ChevronDownIcon from "../assets/ui-icons/common/chevronDown.svg";
import ChevronRightIcon from "../assets/ui-icons/common/chevronRight.svg";
import NewPageIcon from "../assets/ui-icons/notebook/newPage.svg";
import SortIcon from "../assets/ui-icons/notebook/sort.svg";

// ================= 内联分区标签图标 =================

const SectionTagIcon = defineComponent({
  props: {
    color: { type: String, required: true },
  },
  setup(props) {
    return () =>
      h(
        "svg",
        {
          class: "w-[6px] h-[18px] shrink-0",
          viewBox: "0 0 6 18",
          fill: "none",
          "aria-hidden": "true",
        },
        [
          h("path", {
            d: "M6 0H5.5C2 0 0 2 0 6V12C0 16 2 18 5.5 18H6V0Z",
            fill: props.color,
          }),
        ],
      );
  },
});

// ================= 笔记本 / 分区颜色 =================

const colorPalette: Record<string, string> = {
  blue: "#004e8c",
  yellow: "#fabd14",
  green: "#0f893e",
  red: "#e81123",
  purple: "#ac008c",
  teal: "#00b6c1",
  orange: "#f7630d",
  magenta: "#d40078",
  blueMist: "#0063af",
  purpleMist: "#5b2d90",
  brown: "#c6a477",
  lime: "#7ec500",
  apple: "#00ac56",
  cyan: "#0099bb",
  redPencil: "#c10051",
  silver: "#84939a",
};

function resolveColor(color: string | null) {
  return color ? (colorPalette[color] ?? "#ACACAC") : "#ACACAC";
}

// ================= 侧栏折叠 & 新建菜单 =================

type CreateActionType =
  | "newSection"
  | "newSectionGroup"
  | "newNotebook"
  | "openNotebook";

const createMenuItems: Array<{
  action: CreateActionType;
  labelKey: string;
  dividerBefore?: boolean;
}> = [
  { action: "newSection", labelKey: "notebook.newSection" },
  { action: "newSectionGroup", labelKey: "notebook.newSectionGroup" },
  { action: "newNotebook", labelKey: "notebook.newNotebook" },
  {
    action: "openNotebook",
    labelKey: "notebook.openNotebook",
    dividerBefore: true,
  },
];

const isSidebarCollapsed = ref(false);
const isOutlineExpanded = ref(true);
const isCreateMenuOpen = ref(false);
const createMenuRef = ref<HTMLElement | null>(null);

const isBlankContextMenuOpen = ref(false);
const blankContextMenuRef = ref<HTMLElement | null>(null);
const blankContextMenuStyle = ref({ left: "0px", top: "0px" });

type PageSortMode = "none" | "alphabetical" | "createdAt" | "updatedAt";

const sortOptions: Array<{ mode: PageSortMode; labelKey: string }> = [
  { mode: "none", labelKey: "notebook.sortNone" },
  { mode: "alphabetical", labelKey: "notebook.sortAlphabetical" },
  { mode: "createdAt", labelKey: "notebook.sortCreatedAt" },
  { mode: "updatedAt", labelKey: "notebook.sortUpdatedAt" },
];

const sortMode = ref<PageSortMode>("none");
const isSortMenuOpen = ref(false);
const sortMenuRef = ref<HTMLElement | null>(null);

const isPageBlankContextMenuOpen = ref(false);
const pageBlankContextMenuRef = ref<HTMLElement | null>(null);
const pageBlankContextMenuStyle = ref({ left: "0px", top: "0px" });

const emit = defineEmits<{
  (e: "toggle-collapse", collapsed: boolean): void;
  (e: "create-action", action: CreateActionType): void;
  (e: "new-page"): void;
  (e: "sort-change", mode: PageSortMode): void;
}>();

function closeMenus() {
  isCreateMenuOpen.value = false;
  isSortMenuOpen.value = false;
  isBlankContextMenuOpen.value = false;
  isPageBlankContextMenuOpen.value = false;
}

function toggleSidebarCollapse() {
  isSidebarCollapsed.value = !isSidebarCollapsed.value;
  closeMenus();
  emit("toggle-collapse", isSidebarCollapsed.value);
}

function toggleCreateMenu() {
  const nextState = !isCreateMenuOpen.value;
  closeMenus();
  isCreateMenuOpen.value = nextState;
}

function toggleSortMenu() {
  const nextState = !isSortMenuOpen.value;
  closeMenus();
  isSortMenuOpen.value = nextState;
}

function selectSortMode(mode: PageSortMode) {
  sortMode.value = mode;
  closeMenus();
  emit("sort-change", mode);
}

async function openBlankContextMenu(event: MouseEvent) {
  closeMenus();
  isBlankContextMenuOpen.value = true;

  await nextTick();

  const margin = 8;
  const rect = blankContextMenuRef.value?.getBoundingClientRect();
  const menuWidth = rect?.width ?? 160;
  const menuHeight = rect?.height ?? 142;

  const left = Math.min(
    Math.max(margin, event.clientX),
    window.innerWidth - menuWidth - margin,
  );
  const top = Math.min(
    Math.max(margin, event.clientY),
    window.innerHeight - menuHeight - margin,
  );

  blankContextMenuStyle.value = { left: `${left}px`, top: `${top}px` };
}

function openPageBlankContextMenu(event: MouseEvent) {
  closeMenus();

  const menuWidth = 148;
  const menuHeight = 40;
  const margin = 8;

  const left = Math.min(
    Math.max(margin, event.clientX),
    window.innerWidth - menuWidth - margin,
  );
  const top = Math.min(
    Math.max(margin, event.clientY),
    window.innerHeight - menuHeight - margin,
  );

  pageBlankContextMenuStyle.value = { left: `${left}px`, top: `${top}px` };
  isPageBlankContextMenuOpen.value = true;
}

function handleNewPageAction() {
  closeMenus();
  emit("new-page");
}

function handleCreateAction(action: CreateActionType) {
  closeMenus();
  emit("create-action", action);
}

function handleDocumentClick(event: MouseEvent) {
  const target = event.target;
  if (!(target instanceof Node)) return;

  if (
    isCreateMenuOpen.value &&
    createMenuRef.value &&
    !createMenuRef.value.contains(target)
  ) {
    isCreateMenuOpen.value = false;
  }

  if (
    isSortMenuOpen.value &&
    sortMenuRef.value &&
    !sortMenuRef.value.contains(target)
  ) {
    isSortMenuOpen.value = false;
  }

  if (
    isBlankContextMenuOpen.value &&
    blankContextMenuRef.value &&
    !blankContextMenuRef.value.contains(target)
  ) {
    isBlankContextMenuOpen.value = false;
  }

  if (
    isPageBlankContextMenuOpen.value &&
    pageBlankContextMenuRef.value &&
    !pageBlankContextMenuRef.value.contains(target)
  ) {
    isPageBlankContextMenuOpen.value = false;
  }
}

function handleEscapeKey(event: KeyboardEvent) {
  if (
    event.key === "Escape" &&
    (isCreateMenuOpen.value ||
      isSortMenuOpen.value ||
      isBlankContextMenuOpen.value ||
      isPageBlankContextMenuOpen.value)
  ) {
    event.stopPropagation();
    closeMenus();
  }
}

onMounted(() => {
  window.addEventListener("click", handleDocumentClick);
  window.addEventListener("keydown", handleEscapeKey);
});

// ================= 笔记本 / 分区 / 分区组示例数据 =================

interface SectionItem {
  id: string;
  name: string;
  color: string | null;
}

interface SectionGroupItem {
  id: string;
  name: string;
  expanded: boolean;
  sections: SectionItem[];
}

interface NotebookItem {
  id: string;
  name: string;
  color: string | null;
  expanded: boolean;
  sections: SectionItem[];
  groups: SectionGroupItem[];
}

const notebooks = ref<NotebookItem[]>([
  {
    id: "nb-sample-1",
    name: "生活",
    color: "blue",
    expanded: true,
    sections: [
      { id: "sec-sample-1", name: "示例分区 1", color: "blue" },
      { id: "sec-sample-2", name: "示例分区 2", color: "yellow" },
    ],
    groups: [
      {
        id: "grp-sample-1",
        name: "其它",
        expanded: true,
        sections: [
          { id: "sec-sample-3", name: "示例分区 3", color: "green" },
          { id: "sec-sample-4", name: "示例分区 4", color: "orange" },
        ],
      },
    ],
  },
  {
    id: "nb-sample-2",
    name: "生活",
    color: "purple",
    expanded: false,
    sections: [],
    groups: [],
  },
]);

// ================= 侧栏宽度与拖拽 =================

const SIDEBAR_MIN_WIDTH = 150;
const SIDEBAR_MAX_WIDTH = 500;
const notebookSidebarWidth = ref(180);
const pageSidebarWidth = ref(260);

type SidebarType = "notebook" | "page";

let resizingSidebar: SidebarType | null = null;
let startX = 0;
let startWidth = 0;

function startResize(event: MouseEvent, sidebar: SidebarType) {
  if (event.button !== 0) return;

  resizingSidebar = sidebar;
  startX = event.clientX;
  startWidth =
    sidebar === "notebook"
      ? notebookSidebarWidth.value
      : pageSidebarWidth.value;

  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";

  window.addEventListener("mousemove", handleResize);
  window.addEventListener("mouseup", stopResize);
}

function handleResize(event: MouseEvent) {
  if (!resizingSidebar) return;

  const newWidth = Math.min(
    SIDEBAR_MAX_WIDTH,
    Math.max(SIDEBAR_MIN_WIDTH, startWidth + (event.clientX - startX)),
  );

  if (resizingSidebar === "notebook") {
    notebookSidebarWidth.value = newWidth;
  } else {
    pageSidebarWidth.value = newWidth;
  }
}

function stopResize() {
  resizingSidebar = null;
  document.body.style.cursor = "";
  document.body.style.userSelect = "";

  window.removeEventListener("mousemove", handleResize);
  window.removeEventListener("mouseup", stopResize);
}

onBeforeUnmount(() => {
  window.removeEventListener("click", handleDocumentClick);
  window.removeEventListener("keydown", handleEscapeKey);
  stopResize();
});
</script>

<style scoped>
/* 拖拽分隔线 */
.notebook-resize-handle {
  position: relative;
  z-index: 5;
  flex: 0 0 4px;
  width: 4px;
  height: 100%;
  margin-left: -2px;
  margin-right: -2px;
  cursor: col-resize;
  background: transparent;
  transition: background-color 0.15s ease;
}

.notebook-resize-handle:hover,
.notebook-resize-handle:active {
  background: var(--color-primary);
}

/* 笔记本图标内部两条横线：白色主题用白色，深色主题用深色 */
.notebook-icon-lines {
  stroke: #ffffff;
}

/* :global(.dark) .notebook-icon-lines {
  stroke: #1f2328;
} */
</style>

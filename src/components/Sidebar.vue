<!-- src/components/Sidebar.vue — 侧边栏，文件树与目录导航 -->

<template>
  <aside
    class="w-[260px] h-full bg-panel-bg border-r border-subtle-border flex flex-col select-none overflow-hidden"
  >
    <!-- 大纲视图 -->
    <template v-if="docStore.currentSidebarView === 'outline'">
      <div
        class="h-9 px-3 border-b border-subtle-border flex items-center gap-2 text-xs font-medium text-text-main shrink-0"
      >
        <OutlineIcon class="w-4 h-4 shrink-0 text-text-secondary" />
        <span class="truncate">{{ $t("sidebar.outline") }}</span>
      </div>

      <div class="flex-1 overflow-y-auto py-1.5 flex flex-col">
        <div
          v-if="outlineItems.length === 0"
          class="px-3 py-6 text-xs text-text-secondary text-center"
        >
          {{ $t("sidebar.emptyOutline") }}
        </div>

        <template v-else>
          <Tooltip
            v-for="item in visibleOutlineItems"
            :key="item.id"
            :content="item.text"
            :disabled="!item.text"
            class="w-full"
          >
            <div
              :style="{ paddingLeft: `${(item.level - 1) * 14 + 8}px` }"
              class="w-full pr-3 flex items-center gap-1 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <button
                v-if="outlineHasChildrenMap[item.id]"
                type="button"
                @click.stop="toggleOutlineCollapse(item.id)"
                class="w-4 h-4 rounded flex items-center justify-center shrink-0 text-text-secondary hover:text-text-main hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                <ChevronRightIcon
                  v-if="collapsedOutlineIds.has(item.id)"
                  class="w-3 h-3"
                />
                <ChevronDownIcon v-else class="w-3 h-3" />
              </button>
              <span v-else class="w-4 h-4 shrink-0" aria-hidden="true" />

              <button
                type="button"
                @click="handleOutlineClick(item)"
                class="flex-1 min-w-0 py-1.5 flex items-center text-left text-xs text-text-main"
              >
                <span class="truncate min-w-0">{{ item.text }}</span>
              </button>
            </div>
          </Tooltip>
        </template>
      </div>
    </template>

    <!-- 当前目录视图 -->
    <template v-else-if="docStore.currentSidebarView === 'folder'">
      <!-- 顶部栏：左侧返回上级圆角矩形按钮，右侧当前文件夹名（超长截断） -->
      <div
        class="h-9 px-2.5 border-b border-subtle-border flex items-center justify-between gap-2 shrink-0"
      >
        <Tooltip
          :content="docStore.accessibleParentDirectory ?? ''"
          :disabled="!docStore.accessibleParentDirectory"
          class="shrink-0"
        >
          <button
            type="button"
            :disabled="!docStore.accessibleParentDirectory"
            @click="docStore.goToParentDirectory()"
            class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors shrink-0 disabled:opacity-40 disabled:cursor-default disabled:bg-transparent disabled:border-subtle-border enabled:bg-popover enabled:border-subtle-border enabled:text-text-main enabled:hover:bg-black/5 enabled:dark:hover:bg-white/10"
          >
            <span class="text-xs leading-none">↑</span>
            <span>{{ $t("sidebar.parentDirectory") }}</span>
          </button>
        </Tooltip>

        <Tooltip
          :content="docStore.currentBrowseDirectory ?? ''"
          :disabled="!docStore.currentBrowseDirectory"
          class="min-w-0 flex-1 flex justify-end"
        >
          <div
            v-if="docStore.currentBrowseDirectory"
            class="inline-flex items-center justify-end gap-1.5 min-w-0 max-w-full"
          >
            <FolderMacIcon
              v-if="settingsStore.isMac"
              class="w-4 h-4 shrink-0"
            />
            <FolderWinIcon v-else class="w-4 h-4 shrink-0" />
            <span
              class="text-xs text-text-secondary truncate min-w-0 text-right"
            >
              {{ currentFolderLabel }}
            </span>
          </div>
        </Tooltip>
      </div>

      <!-- 目录条目列表：严格一行一项，文件夹在前、文件在后，按字母排序，仅显示文件夹与 .md / .mdz -->
      <div class="flex-1 overflow-y-auto py-1 flex flex-col">
        <div
          v-if="!docStore.currentBrowseDirectory"
          class="px-3 py-6 text-xs text-text-secondary text-center"
        >
          {{ $t("sidebar.noFolder") }}
        </div>

        <template v-else>
          <Tooltip
            v-for="entry in entries"
            :key="entry.path"
            :content="entry.path"
            :disabled="!entry.path"
            class="w-full"
          >
            <button
              type="button"
              @click="handleEntryClick(entry)"
              class="w-full px-3 py-1.5 flex items-center gap-2 text-left text-xs text-text-main hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <template v-if="entry.isDir">
                <FolderMacIcon
                  v-if="settingsStore.isMac"
                  class="w-4 h-4 shrink-0"
                />
                <FolderWinIcon v-else class="w-4 h-4 shrink-0" />
              </template>
              <template v-else-if="entry.kind === 'mdz'">
                <MarkdownZipIcon class="w-4 h-4 shrink-0" />
              </template>
              <template v-else>
                <MarkdownIcon class="w-4 h-4 shrink-0" />
              </template>

              <span class="truncate min-w-0">{{ entry.name }}</span>
            </button>
          </Tooltip>
        </template>
      </div>
    </template>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useDocumentStore } from "../stores/document.ts";
import { useSettingsStore } from "../stores/settings.ts";
import {
  fileService,
  getBaseFolderName,
  type DirectoryEntryItem,
} from "../services/fileService.ts";
import {
  extractMarkdownOutline,
  buildOutlineCursorState,
  triggerMarkdownOutlineJump,
  type OutlineItem,
} from "../composables/outline.ts";
import Tooltip from "./widgets/Tooltip.vue";
import OutlineIcon from "../assets/ui-icons/sidebar/outline.svg";
import ChevronDownIcon from "../assets/ui-icons/common/chevronDown.svg";
import ChevronRightIcon from "../assets/ui-icons/common/chevronRight.svg";
import FolderMacIcon from "../assets/ui-icons/sidebar/folderMac.svg";
import FolderWinIcon from "../assets/ui-icons/sidebar/folderWin.svg";
import MarkdownIcon from "../assets/ui-icons/fileTypes/markdown.svg";
import MarkdownZipIcon from "../assets/ui-icons/fileTypes/markdownZIP.svg";

const docStore = useDocumentStore();
const settingsStore = useSettingsStore();

const entries = ref<DirectoryEntryItem[]>([]);

const collapsedOutlineIds = ref<Set<string>>(new Set());

const outlineItems = computed<OutlineItem[]>(() => {
  if (docStore.currentSidebarView !== "outline") return [];
  return extractMarkdownOutline(docStore.activeContent ?? "");
});

const outlineHasChildrenMap = computed<Record<string, boolean>>(() => {
  const map: Record<string, boolean> = {};
  const list = outlineItems.value;
  for (let i = 0; i < list.length; i++) {
    const current = list[i];
    const next = list[i + 1];
    map[current.id] = Boolean(next && next.level > current.level);
  }
  return map;
});

const visibleOutlineItems = computed<OutlineItem[]>(() => {
  const list = outlineItems.value;
  const collapsed = collapsedOutlineIds.value;
  const result: OutlineItem[] = [];
  let skipUntilLevel: number | null = null;

  for (const item of list) {
    if (skipUntilLevel !== null) {
      if (item.level > skipUntilLevel) {
        continue;
      }
      skipUntilLevel = null;
    }

    result.push(item);

    if (outlineHasChildrenMap.value[item.id] && collapsed.has(item.id)) {
      skipUntilLevel = item.level;
    }
  }

  return result;
});

function toggleOutlineCollapse(itemId: string) {
  const next = new Set(collapsedOutlineIds.value);
  if (next.has(itemId)) {
    next.delete(itemId);
  } else {
    next.add(itemId);
  }
  collapsedOutlineIds.value = next;
}

function handleOutlineClick(item: OutlineItem) {
  const tabId = docStore.activeTabId;
  if (!tabId) return;
  const rawContent = docStore.activeContent ?? "";
  const cursorState = buildOutlineCursorState(rawContent, item);
  docStore.saveCursorState(tabId, cursorState);
  triggerMarkdownOutlineJump(cursorState);
}

const currentFolderLabel = computed(() => {
  return getBaseFolderName(docStore.currentBrowseDirectory);
});

async function loadEntries(dirPath: string | null) {
  if (!dirPath || docStore.currentSidebarView !== "folder") {
    entries.value = [];
    return;
  }
  try {
    entries.value = await fileService.listDirectory(dirPath);
  } catch (error) {
    console.error("读取当前目录失败:", error);
    entries.value = [];
  }
}

watch(outlineItems, (items) => {
  if (collapsedOutlineIds.value.size === 0) return;
  const validIds = new Set(items.map((entry) => entry.id));
  const next = new Set(
    Array.from(collapsedOutlineIds.value).filter((id) => validIds.has(id)),
  );
  if (next.size !== collapsedOutlineIds.value.size) {
    collapsedOutlineIds.value = next;
  }
});

watch(
  [() => docStore.currentBrowseDirectory, () => docStore.currentSidebarView],
  ([dirPath]) => {
    void loadEntries(dirPath);
  },
  { immediate: true },
);

async function handleEntryClick(entry: DirectoryEntryItem) {
  if (entry.isDir) {
    docStore.setBrowseDirectory(entry.path);
    return;
  }
  await docStore.openFileAtPath(entry.path);
}
</script>

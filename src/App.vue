<!-- src/App.vue — 应用根组件，编排整体布局 -->

<template>
  <!-- 使用全局语义化背景色：外框架底色 bg-app-bg -->
  <div
    class="h-screen w-screen flex flex-col overflow-hidden select-none bg-app-bg text-text-main"
    :class="{
      'platform-mac': settingsStore.isMac,
      'platform-win': !settingsStore.isMac,
    }"
  >
    <!-- 顶部栏 -->
    <TopBar />

    <!-- 中间区域 -->
    <div class="flex flex-1 overflow-hidden relative">
      <!-- 编辑器模式：普通侧边栏 -->
      <Sidebar
        v-if="
          settingsStore.activeWorkspace === 'editor' &&
          docStore.currentSidebarView
        "
      />

      <!-- 笔记本模式：笔记本侧边栏 -->
      <Notebook v-if="settingsStore.activeWorkspace === 'notebook'" />

      <!-- 主内容区：两个工作区共用 -->
      <main
        class="relative z-0 flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-editor-bg"
      >
        <!-- 编辑器 -->
        <Editor v-if="docStore.activeTab" @ready="showMainWindow" />
      </main>
    </div>

    <!-- 底部状态栏 -->
    <StatusBar />

    <!-- 外部修改冲突确认弹窗 -->
    <div
      v-if="docStore.externalConflictPrompt"
      class="fixed inset-0 z-[10010] flex items-center justify-center bg-black/40 p-4"
    >
      <div
        class="w-full max-w-md rounded-xl border border-subtle-border bg-popover p-5 shadow-2xl"
      >
        <h3 class="text-sm font-semibold text-text-main leading-snug">
          <span class="mr-1.5 font-medium text-amber-600 dark:text-amber-400">
            {{ docStore.externalConflictPrompt.fileName }}
          </span>
          <span>
            {{
              $t("document.externalModifiedTitle", {
                name: "",
              }).trim()
            }}
          </span>
        </h3>
        <p class="mt-2 text-xs text-text-secondary leading-relaxed">
          {{ $t("document.externalModifiedDesc") }}
        </p>
        <div class="mt-5 flex justify-end gap-2">
          <button
            type="button"
            autofocus
            class="px-3 py-1.5 text-xs font-medium rounded-lg bg-primary text-white hover:opacity-90 transition-opacity cursor-pointer"
            @click="
              docStore.confirmExternalReload(
                docStore.externalConflictPrompt.tabId,
                false,
              )
            "
          >
            {{ $t("document.keepCurrentBtn") }}
          </button>
          <button
            type="button"
            class="px-3 py-1.5 text-xs font-medium rounded-lg border border-subtle-border bg-transparent text-text-main hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            @click="
              docStore.confirmExternalReload(
                docStore.externalConflictPrompt.tabId,
                true,
              )
            "
          >
            {{ $t("document.reloadBtn") }}
          </button>
        </div>
      </div>
    </div>

    <!-- 关闭标签确认弹窗 -->
    <div
      v-if="docStore.closeConfirmPrompt"
      class="fixed inset-0 z-[10010] flex items-center justify-center bg-black/40 p-4"
    >
      <div
        class="w-full max-w-md rounded-xl border border-subtle-border bg-popover p-5 shadow-2xl"
      >
        <h3 class="text-sm font-semibold text-text-main leading-snug">
          <span>{{ closeConfirmParts.prefix }}</span>
          <span
            class="mx-1.5 font-medium"
            :class="
              isClosingMissingOrConflict
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-primary'
            "
          >
            {{ docStore.closeConfirmPrompt.fileName }}
          </span>
          <span>{{ closeConfirmParts.suffix }}</span>
        </h3>
        <div class="mt-5 flex justify-end gap-2">
          <button
            type="button"
            class="px-3 py-1.5 text-xs rounded-lg border border-subtle-border text-text-main hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            @click="
              docStore.resolveCloseConfirm(
                docStore.closeConfirmPrompt.tabId,
                'cancel',
              )
            "
          >
            {{ $t("modal.cancelBtn") }}
          </button>
          <button
            type="button"
            class="px-3 py-1.5 text-xs rounded-lg border border-subtle-border text-text-main hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            @click="
              docStore.resolveCloseConfirm(
                docStore.closeConfirmPrompt.tabId,
                'discard',
              )
            "
          >
            {{ $t("document.discardBtn") }}
          </button>
          <button
            type="button"
            class="px-3 py-1.5 text-xs rounded-lg bg-primary text-white hover:opacity-90 transition-opacity cursor-pointer"
            @click="
              docStore.resolveCloseConfirm(
                docStore.closeConfirmPrompt.tabId,
                'save',
              )
            "
          >
            {{ $t("document.saveBtn") }}
          </button>
        </div>
      </div>
    </div>

    <!-- 保存失败引导另存为弹窗 -->
    <div
      v-if="docStore.saveRetryPrompt"
      class="fixed inset-0 z-[10010] flex items-center justify-center bg-black/40 p-4"
    >
      <div
        class="w-full max-w-md rounded-xl border border-subtle-border bg-popover p-5 shadow-2xl"
      >
        <h3 class="text-sm font-semibold text-text-main">
          {{
            $t("document.saveFailedTitle", {
              name: docStore.saveRetryPrompt.fileName,
            })
          }}
        </h3>
        <p class="mt-2 text-xs text-text-secondary break-all leading-relaxed">
          {{ docStore.saveRetryPrompt.reason }}
        </p>
        <div class="mt-5 flex justify-end gap-2">
          <button
            class="px-3 py-1.5 text-xs rounded-lg border border-subtle-border text-text-main hover:bg-black/5 dark:hover:bg-white/10"
            @click="
              docStore.confirmSaveAsOnFailure(
                docStore.saveRetryPrompt.tabId,
                false,
              )
            "
          >
            {{ $t("modal.cancelBtn") }}
          </button>
          <button
            class="px-3 py-1.5 text-xs rounded-lg bg-primary text-white hover:opacity-90"
            @click="
              docStore.confirmSaveAsOnFailure(
                docStore.saveRetryPrompt.tabId,
                true,
              )
            "
          >
            {{ $t("document.saveAsBtn") }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useDocumentStore } from "./stores/document.ts";
import { useSettingsStore } from "./stores/settings.ts";
import { installShortcutManager } from "./composables/shortcut.ts";
import { installMacosMenuBridge } from "./composables/macosMenu.ts";
import { resolveImageFormatSpec } from "./services/imageService.ts";

import TopBar from "./components/TopBar.vue";
import Sidebar from "./components/Sidebar.vue";
import Notebook from "./components/Notebook.vue";
import StatusBar from "./components/StatusBar.vue";
import Editor from "./components/Editor.vue";

const docStore = useDocumentStore();
const settingsStore = useSettingsStore();
const { t, locale } = useI18n();

// 判断当前待确认关闭的标签是否属于原文件丢失
const isClosingMissingFile = computed(() => {
  const prompt = docStore.closeConfirmPrompt;
  if (!prompt) return false;
  return Boolean(
    docStore.tabs.find((t) => t.id === prompt.tabId)?.isFileMissing,
  );
});

// 判断当前关闭的标签是否存在原文件丢失或外部修改
const isClosingMissingOrConflict = computed(() => {
  const prompt = docStore.closeConfirmPrompt;
  if (!prompt) return false;
  const tab = docStore.tabs.find((t) => t.id === prompt.tabId);
  return Boolean(tab?.isFileMissing || tab?.isExternallyModified);
});

// 将关闭确认标题按文件名拆分前后缀，保留前后间隔并兼容多语言模板
const closeConfirmParts = computed(() => {
  const prompt = docStore.closeConfirmPrompt;
  if (!prompt) return { prefix: "", suffix: "" };
  const marker = "__TAB_NAME_MARKER__";
  const key = isClosingMissingFile.value
    ? "document.closeMissingTitle"
    : "document.closeUnsavedTitle";
  const rendered = t(key, { name: marker });
  const idx = rendered.indexOf(marker);
  if (idx === -1) {
    return { prefix: rendered, suffix: "" };
  }
  return {
    prefix: rendered.slice(0, idx).trimEnd(),
    suffix: rendered.slice(idx + marker.length).trimStart(),
  };
});

let unlistenCloseRequested: (() => void) | null = null;
let unlistenDragDrop: (() => void) | null = null;
let unlistenOpenFiles: (() => void) | null = null;
let uninstallShortcutManager: (() => void) | null = null;
let uninstallMacosMenu: (() => void) | null = null;

// 显示主窗口
const showMainWindow = async () => {
  try {
    await getCurrentWindow().show();
  } catch (error) {
    console.error("显示主窗口失败:", error);
  }
};

// 窗口切回前台时检查已打开文件的外部修改与存在状态
let isCheckingExternalOnFocus = false;
async function handleWindowFocusCheck() {
  if (isCheckingExternalOnFocus || docStore.externalConflictPrompt) return;
  isCheckingExternalOnFocus = true;
  try {
    for (const tab of docStore.tabs) {
      if (!tab.filePath) continue;
      const res = await docStore.checkExternalFileStatus(tab, {
        promptOnDirty: !docStore.externalConflictPrompt,
        reloadClean: true,
      });
      if (res.status === "conflict") {
        break;
      }
    }
  } finally {
    isCheckingExternalOnFocus = false;
  }
}

// 软件启动时的初始化逻辑
onMounted(async () => {
  uninstallShortcutManager = installShortcutManager();
  try {
    await docStore.restoreSessionFromCache();
  } catch (error) {
    console.error("恢复草稿会话失败:", error);
  }

  try {
    await settingsStore.initPlatform();
  } catch (error) {
    console.error("平台初始化失败:", error);
  }

  try {
    uninstallMacosMenu = await installMacosMenuBridge({ t, locale });
  } catch (error) {
    console.error("初始化 macOS 原生菜单桥接失败:", error);
  }

  // 监听运行期间由系统关联/右键/二次启动传入的文件
  try {
    unlistenOpenFiles = await listen<string[]>(
      "finchmark:open-files",
      async (event) => {
        if (!Array.isArray(event.payload) || event.payload.length === 0) return;
        await docStore.openFilesAtPaths(event.payload);
      },
    );
  } catch (error) {
    console.error("注册外部文件打开监听失败:", error);
  }

  // 拉取启动时由系统传入的文件（Windows 命令行参数 / macOS Opened）
  try {
    const pendingFiles = await invoke<string[]>("consume_pending_open_files");
    if (Array.isArray(pendingFiles) && pendingFiles.length > 0) {
      await docStore.openFilesAtPaths(pendingFiles);
    }
  } catch (error) {
    console.error("获取启动时传入的外部文件失败:", error);
  }

  // 没有任何有效缓存且无已打开标签时，新建空白标签兜底
  if (docStore.tabs.length === 0) {
    docStore.createNewTab();
  }

  try {
    unlistenDragDrop = await getCurrentWindow().onDragDropEvent((event) => {
      if (event.payload.type !== "drop") return;
      const droppedPaths = Array.isArray(event.payload.paths)
        ? event.payload.paths.filter(
            (p): p is string => typeof p === "string" && p.trim().length > 0,
          )
        : [];
      if (droppedPaths.length === 0) return;

      const activeTab = docStore.activeTab;
      const canInsertImageInVisual =
        Boolean(activeTab) &&
        !activeTab?.isSourceMode &&
        !activeTab?.isReadOnly &&
        settingsStore.activeWorkspace === "editor";

      const imagePaths: string[] = [];
      const docPaths: string[] = [];

      for (const rawPath of droppedPaths) {
        const trimmed = rawPath.trim();
        if (canInsertImageInVisual && resolveImageFormatSpec(trimmed)) {
          imagePaths.push(trimmed);
        } else {
          docPaths.push(trimmed);
        }
      }

      if (docPaths.length > 0) {
        void docStore.openFilesAtPaths(docPaths);
      }

      if (imagePaths.length > 0) {
        window.dispatchEvent(
          new CustomEvent("finchmark:tauri-drop-images", {
            detail: { paths: imagePaths },
          }),
        );
      }
    });
  } catch (error) {
    console.error("注册文件拖拽监听失败:", error);
  }

  window.addEventListener("focus", handleWindowFocusCheck);
  window.addEventListener("blur", handleWindowBlurFlush);
});

// 窗口失焦时尝试将当前激活标签的最新草稿刷入加密缓存（签名相同会自动跳过）
function handleWindowBlurFlush() {
  if (docStore.activeTabId) {
    try {
      localStorage.setItem("finch_last_active_tab_id", docStore.activeTabId);
    } catch {
      // 忽略存储不可用异常
    }
    void docStore.flushTabCacheNow(docStore.activeTabId);
  }
}

onBeforeUnmount(() => {
  uninstallMacosMenu?.();
  uninstallMacosMenu = null;

  unlistenOpenFiles?.();
  unlistenOpenFiles = null;

  uninstallShortcutManager?.();
  uninstallShortcutManager = null;

  window.removeEventListener("focus", handleWindowFocusCheck);
  window.removeEventListener("blur", handleWindowBlurFlush);
  if (docStore.activeTabId) {
    void docStore.flushTabCacheNow(docStore.activeTabId);
  }
  unlistenCloseRequested?.();
  unlistenCloseRequested = null;
  unlistenDragDrop?.();
  unlistenDragDrop = null;
});
</script>

<style>
/* 兜底确保根节点撑满窗口且无滚动条 */
html,
body,
#app {
  height: 100%;
  margin: 0;
  overflow: hidden;
}
</style>

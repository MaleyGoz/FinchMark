<!-- src/components/widgets/SettingsModal.vue — 统一设置弹窗 -->

<template>
  <Teleport to="body">
    <Transition name="settings-modal">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-[100] flex items-center justify-center p-6"
        style="background-color: rgba(0, 0, 0, 0.38)"
        @click.self="closeModal"
        @keydown.esc="closeModal"
      >
        <!-- 弹窗主体 -->
        <div
          class="flex w-full max-w-[900px] h-[min(640px,calc(100vh-48px))] overflow-hidden rounded-2xl border shadow-2xl"
          style="
            background-color: var(--finch-bg-popover);
            border-color: var(--finch-border-popover);
            color: var(--finch-text-main);
            font-family: var(--finch-font-ui);
          "
          role="dialog"
          aria-modal="true"
          aria-label="FinchMark"
        >
          <!-- ================= 左侧导航 ================= -->
          <aside
            class="w-[210px] min-h-0 shrink-0 flex flex-col overflow-hidden border-r p-4"
            style="
              background-color: var(--finch-bg-panel);
              border-color: var(--finch-border-popover);
            "
          >
            <!-- 品牌 -->
            <div class="flex items-center gap-2 px-2 pt-1 pb-6 shrink-0">
              <img
                :src="AppIcon"
                alt="FinchMark"
                class="w-7 h-7 shrink-0 object-contain rounded-lg"
              />
              <span class="text-sm font-semibold tracking-tight">
                FinchMark
              </span>
            </div>

            <!-- 导航分组 -->
            <nav
              class="flex-1 min-h-0 overflow-y-auto global-scrollbar-compact flex flex-col gap-5 pr-0.5"
            >
              <section v-for="group in navigationGroups" :key="group.key">
                <h3
                  class="px-2 mb-2 text-[11px] font-semibold tracking-wider"
                  style="color: var(--finch-text-muted)"
                >
                  {{ $t(group.labelKey) }}
                </h3>

                <div class="flex flex-col gap-1">
                  <button
                    v-for="item in group.items"
                    :key="item.id"
                    type="button"
                    @click="activeSection = item.id"
                    class="w-full h-9 flex items-center gap-2.5 px-2.5 rounded-lg text-[13px] text-left transition-colors"
                    :style="
                      activeSection === item.id
                        ? {
                            backgroundColor: 'var(--finch-primary-light)',
                            color: 'var(--finch-primary)',
                            fontWeight: '600',
                          }
                        : {
                            backgroundColor: 'transparent',
                            color: 'var(--finch-text-secondary)',
                          }
                    "
                    :aria-current="
                      activeSection === item.id ? 'page' : undefined
                    "
                    @mouseenter="
                      activeSection !== item.id &&
                      ((
                        $event.currentTarget as HTMLElement
                      ).style.backgroundColor = 'var(--finch-bg-subtle)')
                    "
                    @mouseleave="
                      activeSection !== item.id &&
                      ((
                        $event.currentTarget as HTMLElement
                      ).style.backgroundColor = 'transparent')
                    "
                  >
                    <component :is="item.icon" class="w-4 h-4 shrink-0" />

                    <span class="truncate">
                      {{ $t(item.labelKey) }}
                    </span>
                  </button>
                </div>
              </section>
            </nav>

            <!-- 底部：双层检查更新区（第一层默认隐藏，第二层左版本号 + 右单按钮） -->
            <div
              class="mt-auto pt-3 border-t flex flex-col gap-2 shrink-0"
              style="border-color: var(--finch-border-popover)"
            >
              <!-- 第一层：状态 / 结果 / 失败超链接 -->
              <div
                v-if="updateStatus !== 'idle'"
                class="min-w-0 text-[11px] leading-snug"
                :style="{
                  color:
                    updateStatus === 'error'
                      ? '#dc2626'
                      : updateStatus === 'update'
                        ? 'var(--finch-primary)'
                        : 'var(--finch-text-muted)',
                }"
              >
                <template v-if="updateStatus === 'loading'">
                  {{ $t("settings.updatesPanel.checkingMessage") }}
                </template>
                <template v-else-if="updateStatus === 'latest'">
                  {{ $t("settings.updatesPanel.upToDateMessage") }}
                </template>
                <template v-else-if="updateStatus === 'update'">
                  {{
                    $t("settings.updatesPanel.updateAvailableMessage", {
                      version: latestVersion,
                    })
                  }}
                </template>
                <template v-else-if="updateStatus === 'error'">
                  <span>{{
                    $t("settings.updatesPanel.checkFailedPrefix")
                  }}</span>
                  <span class="mx-1 opacity-60">·</span>
                  <a
                    :href="RELEASES_URL"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="underline-offset-2 hover:underline"
                    :style="{
                      color: activeTheme === 'dark' ? '#58a6ff' : '#0969da',
                    }"
                  >
                    {{ $t("settings.updatesPanel.openReleasesLink") }}
                  </a>
                </template>
              </div>

              <!-- 第二层：左侧版本号 + 右侧单按钮 -->
              <div class="flex items-center justify-between gap-2 min-w-0">
                <span
                  class="text-xs font-medium tabular-nums leading-tight shrink-0"
                  style="color: var(--finch-text-secondary)"
                >
                  v{{ currentVersion }}
                </span>

                <button
                  type="button"
                  :disabled="updateStatus === 'loading'"
                  @click="handleSidebarUpdateAction"
                  class="min-w-0 max-w-[124px] px-2.5 py-1 rounded-md text-xs font-medium leading-tight text-center truncate transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  :style="
                    updateStatus === 'update'
                      ? {
                          backgroundColor: 'var(--finch-primary)',
                          color: '#ffffff',
                        }
                      : {
                          backgroundColor: 'var(--finch-bg-subtle)',
                          color: 'var(--finch-text-main)',
                        }
                  "
                >
                  {{ updateButtonLabel }}
                </button>
              </div>
            </div>
          </aside>

          <!-- ================= 右侧内容 ================= -->
          <main class="flex-1 min-w-0 flex flex-col">
            <!-- 页面标题 -->
            <header
              class="h-[56px] shrink-0 flex items-center justify-between px-6 border-b"
              style="border-color: var(--finch-border-popover)"
            >
              <h2 class="text-base font-semibold">
                {{ currentPageTitle }}
              </h2>

              <button
                type="button"
                @click="closeModal"
                class="w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
                style="color: var(--finch-text-muted)"
                aria-label="Close"
                @mouseenter="
                  ($event.currentTarget as HTMLElement).style.backgroundColor =
                    'var(--finch-bg-subtle)'
                "
                @mouseleave="
                  ($event.currentTarget as HTMLElement).style.backgroundColor =
                    'transparent'
                "
              >
                <svg
                  class="w-4 h-4"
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
            </header>

            <!-- 右侧独立滚动区域 -->
            <div
              class="flex-1 min-h-0 overflow-y-auto global-scrollbar-compact"
            >
              <div class="p-6">
                <!-- ================= 语言 ================= -->
                <section v-if="activeSection === 'language'">
                  <div class="grid grid-cols-3 gap-2">
                    <button
                      v-for="lang in languages"
                      :key="lang.code"
                      type="button"
                      @click="changeLanguage(lang.code)"
                      class="h-9 flex items-center justify-between gap-1 px-2.5 rounded-lg border text-[13px] transition-colors"
                      :style="
                        getOptionStyle(settingsStore.language === lang.code)
                      "
                      :aria-pressed="settingsStore.language === lang.code"
                    >
                      <span class="truncate">{{ lang.name }}</span>

                      <svg
                        v-if="settingsStore.language === lang.code"
                        class="w-3.5 h-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <path d="m5 12 4 4L19 6" />
                      </svg>
                    </button>
                  </div>
                </section>

                <!-- ================= 外观主题 ================= -->
                <section
                  v-else-if="activeSection === 'appearance'"
                  class="flex flex-col min-h-full"
                >
                  <!-- 软件主题 -->
                  <div class="mb-5">
                    <div class="grid grid-cols-3 gap-3">
                      <button
                        v-for="item in themeOptions"
                        :key="item.value"
                        type="button"
                        @click="settingsStore.setTheme(item.value)"
                        class="group rounded-xl border p-2.5 text-left transition-all"
                        :style="
                          getOptionStyle(settingsStore.theme === item.value)
                        "
                        :aria-pressed="settingsStore.theme === item.value"
                      >
                        <!-- 主题预览：只展示正文版心 -->
                        <div
                          class="h-[68px] mb-3 flex items-center justify-center"
                        >
                          <div
                            class="h-full aspect-[4/3] rounded-lg border shadow-sm overflow-hidden flex"
                            :style="{
                              borderColor:
                                item.value === 'dark'
                                  ? 'rgba(255,255,255,0.12)'
                                  : 'rgba(0,0,0,0.08)',
                            }"
                          >
                            <template v-if="item.value === 'system'">
                              <!-- 浅色版心 -->
                              <div
                                class="w-1/2 h-full p-2"
                                style="background-color: #ffffff"
                              >
                                <div
                                  class="w-3/4 h-1.5 rounded-full mb-2"
                                  style="background-color: #777"
                                ></div>
                                <div
                                  class="w-full h-1 rounded-full mb-1.5"
                                  style="background-color: #ddd"
                                ></div>
                                <div
                                  class="w-2/3 h-1 rounded-full"
                                  style="background-color: #ddd"
                                ></div>
                              </div>

                              <!-- 深色版心 -->
                              <div
                                class="w-1/2 h-full p-2"
                                style="background-color: #1e1e1e"
                              >
                                <div
                                  class="w-3/4 h-1.5 rounded-full mb-2"
                                  style="background-color: #aaa"
                                ></div>
                                <div
                                  class="w-full h-1 rounded-full mb-1.5"
                                  style="background-color: #555"
                                ></div>
                                <div
                                  class="w-2/3 h-1 rounded-full"
                                  style="background-color: #555"
                                ></div>
                              </div>
                            </template>

                            <template v-else>
                              <div
                                class="w-full h-full p-2"
                                :style="{
                                  backgroundColor:
                                    item.value === 'light'
                                      ? '#ffffff'
                                      : '#1e1e1e',
                                }"
                              >
                                <div
                                  class="w-3/4 h-1.5 rounded-full mb-2"
                                  :style="{
                                    backgroundColor:
                                      item.value === 'light'
                                        ? '#777777'
                                        : '#aaaaaa',
                                  }"
                                ></div>
                                <div
                                  class="w-full h-1 rounded-full mb-1.5"
                                  :style="{
                                    backgroundColor:
                                      item.value === 'light'
                                        ? '#dddddd'
                                        : '#555555',
                                  }"
                                ></div>
                                <div
                                  class="w-4/5 h-1 rounded-full"
                                  :style="{
                                    backgroundColor:
                                      item.value === 'light'
                                        ? '#dddddd'
                                        : '#555555',
                                  }"
                                ></div>
                              </div>
                            </template>
                          </div>
                        </div>

                        <!-- 主题名称：图标与文字居中 -->
                        <div
                          class="flex items-center justify-center gap-2 px-1"
                        >
                          <component :is="item.icon" class="w-4 h-4 shrink-0" />
                          <span class="text-[13px] font-medium">
                            {{ $t(item.labelKey) }}
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div
                    class="h-px mb-5"
                    style="background-color: var(--finch-border-popover)"
                  ></div>

                  <!-- 编辑器背景 -->
                  <div>
                    <div class="flex items-center justify-between mb-3">
                      <h3 class="text-sm font-semibold">
                        {{ $t("settings.editorBackground") }}
                      </h3>

                      <span
                        class="text-xs px-2.5 py-1 rounded-md"
                        style="
                          color: var(--finch-text-muted);
                          background-color: var(--finch-bg-subtle);
                        "
                      >
                        {{
                          activeTheme === "light"
                            ? $t("settings.light")
                            : $t("settings.dark")
                        }}
                      </span>
                    </div>

                    <!-- 推荐预设 -->
                    <div class="grid grid-cols-4 gap-2.5 mb-4">
                      <button
                        v-for="item in activePresets"
                        :key="item.id"
                        type="button"
                        @click="handlePresetChange(activeTheme, item.id)"
                        class="min-w-0 rounded-xl border p-2 text-left transition-all"
                        :style="
                          getSelectedPreset(activeTheme) === item.id
                            ? {
                                borderColor: 'var(--finch-primary)',
                                backgroundColor: 'var(--finch-primary-light)',
                              }
                            : {
                                borderColor: 'var(--finch-border-popover)',
                                backgroundColor: 'transparent',
                              }
                        "
                        :aria-pressed="
                          getSelectedPreset(activeTheme) === item.id
                        "
                      >
                        <!-- 配色预览：外围画布缩短，正文版心保持 4:3 -->
                        <div
                          class="w-[82%] mx-auto h-[58px] rounded-lg flex items-center justify-center p-2 mb-2"
                          :style="{ backgroundColor: item.canvas }"
                        >
                          <!-- 正文版心 -->
                          <div
                            class="h-full aspect-[4/3] shrink-0 rounded-md border shadow-sm p-2"
                            :style="{
                              backgroundColor: item.markdown,
                              borderColor:
                                activeTheme === 'dark'
                                  ? 'rgba(255,255,255,0.12)'
                                  : 'rgba(0,0,0,0.08)',
                            }"
                          >
                            <div
                              class="w-3/4 h-1.5 rounded-full mb-1.5"
                              :style="{
                                backgroundColor:
                                  activeTheme === 'dark'
                                    ? '#999999'
                                    : '#666666',
                                opacity: 0.65,
                              }"
                            ></div>
                            <div
                              class="w-full h-1 rounded-full mb-1"
                              :style="{
                                backgroundColor:
                                  activeTheme === 'dark'
                                    ? '#777777'
                                    : '#aaaaaa',
                                opacity: 0.45,
                              }"
                            ></div>
                            <div
                              class="w-4/5 h-1 rounded-full"
                              :style="{
                                backgroundColor:
                                  activeTheme === 'dark'
                                    ? '#777777'
                                    : '#aaaaaa',
                                opacity: 0.45,
                              }"
                            ></div>
                          </div>
                        </div>

                        <!-- 预设名称：居中，不显示勾选图标 -->
                        <div class="flex items-center justify-center px-1">
                          <span
                            class="text-xs font-medium truncate"
                            :style="{
                              color:
                                getSelectedPreset(activeTheme) === item.id
                                  ? 'var(--finch-primary)'
                                  : 'var(--finch-text-main)',
                            }"
                          >
                            {{ $t(item.nameKey) }}
                          </span>
                        </div>
                      </button>
                    </div>

                    <!-- 自定义颜色 -->
                    <div
                      class="rounded-xl border px-4 py-3"
                      style="
                        background-color: var(--finch-bg-subtle);
                        border-color: var(--finch-border-popover);
                      "
                    >
                      <div class="mb-2">
                        <h4
                          class="text-[13px] font-semibold"
                          style="color: var(--finch-text-main)"
                        >
                          {{ $t("settings.customColors") }}
                        </h4>
                      </div>

                      <div class="flex flex-col">
                        <!-- 正文版心 -->
                        <label
                          class="min-w-0 flex items-center justify-between gap-3 py-2 cursor-pointer"
                        >
                          <span class="text-[13px]">
                            {{ $t("settings.markdownBackground") }}
                          </span>

                          <span class="flex items-center gap-2 shrink-0">
                            <span
                              class="text-[11px] tabular-nums"
                              style="color: var(--finch-text-secondary)"
                            >
                              {{ currentMarkdownColor.toUpperCase() }}
                            </span>

                            <span
                              class="relative block w-8 h-8 shrink-0 rounded-lg border overflow-hidden"
                              :style="{
                                backgroundColor: currentMarkdownColor,
                                borderColor: 'var(--finch-border-app)',
                              }"
                            >
                              <input
                                type="color"
                                :value="currentMarkdownColor"
                                @input="
                                  handleMarkdownColorChange(activeTheme, $event)
                                "
                                class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />
                            </span>
                          </span>
                        </label>

                        <div
                          class="h-px"
                          style="background-color: var(--finch-border-popover)"
                        ></div>

                        <!-- 外围画布 -->
                        <label
                          class="min-w-0 flex items-center justify-between gap-3 py-2 cursor-pointer"
                        >
                          <span class="text-[13px]">
                            {{ $t("settings.canvasBackground") }}
                          </span>

                          <span class="flex items-center gap-2 shrink-0">
                            <span
                              class="text-[11px] tabular-nums"
                              style="color: var(--finch-text-secondary)"
                            >
                              {{ currentCanvasColor.toUpperCase() }}
                            </span>

                            <span
                              class="relative block w-8 h-8 shrink-0 rounded-lg border overflow-hidden"
                              :style="{
                                backgroundColor: currentCanvasColor,
                                borderColor: 'var(--finch-border-app)',
                              }"
                            >
                              <input
                                type="color"
                                :value="currentCanvasColor"
                                @input="
                                  handleCanvasColorChange(activeTheme, $event)
                                "
                                class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />
                            </span>
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <!-- 外观子页面右下角：恢复默认（已是默认时置灰不可点） -->
                  <div class="mt-auto pt-14 -mb-3 flex justify-end">
                    <button
                      type="button"
                      :disabled="isDefaultAppearance"
                      @click="resetAppearance"
                      class="text-xs py-1 rounded-md transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                      :style="{
                        color: 'var(--finch-text-muted)',
                      }"
                      @mouseenter="
                        !isDefaultAppearance &&
                        (($event.currentTarget as HTMLElement).style.color =
                          'var(--finch-text-main)')
                      "
                      @mouseleave="
                        ($event.currentTarget as HTMLElement).style.color =
                          'var(--finch-text-muted)'
                      "
                    >
                      {{ $t("settings.resetAppearance") }}
                    </button>
                  </div>
                </section>

                <!-- ================= 顶部栏设置 ================= -->
                <section
                  v-else-if="activeSection === 'topbar'"
                  class="flex flex-col"
                >
                  <div
                    v-for="item in topbarOptions"
                    :key="item.key"
                    class="min-h-[52px] flex items-center justify-between gap-4 border-b last:border-b-0"
                    style="border-color: var(--finch-border-popover)"
                  >
                    <!-- 功能名称 -->
                    <span class="text-[13px] font-medium">
                      {{ $t(item.labelKey) }}
                    </span>

                    <!-- 胶囊开关 -->
                    <button
                      type="button"
                      role="switch"
                      :aria-checked="settingsStore.topbarQuickActions[item.key]"
                      :aria-label="$t(item.labelKey)"
                      @click="
                        settingsStore.setTopbarQuickAction(
                          item.key,
                          !settingsStore.topbarQuickActions[item.key],
                        )
                      "
                      class="relative w-10 h-[22px] shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--finch-primary)]/40 focus-visible:ring-offset-2"
                      :style="{
                        backgroundColor: settingsStore.topbarQuickActions[
                          item.key
                        ]
                          ? 'var(--finch-primary)'
                          : 'var(--finch-border-popover)',
                      }"
                    >
                      <span
                        class="absolute top-[3px] left-[3px] w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200"
                        :style="{
                          transform: settingsStore.topbarQuickActions[item.key]
                            ? 'translateX(18px)'
                            : 'translateX(0)',
                        }"
                      ></span>
                    </button>
                  </div>
                </section>

                <!-- ================= 工具栏显示 ================= -->
                <section v-else-if="activeSection === 'toolbar'">
                  <div class="grid grid-cols-3 gap-3">
                    <button
                      v-for="item in toolbarOptions"
                      :key="item.value"
                      type="button"
                      @click="settingsStore.setToolbarMode(item.value)"
                      class="rounded-xl border p-2.5 text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--finch-primary)]/50"
                      :style="
                        getOptionStyle(settingsStore.toolbarMode === item.value)
                      "
                      :aria-pressed="settingsStore.toolbarMode === item.value"
                    >
                      <div
                        class="h-[88px] mb-2.5 flex items-center justify-center"
                      >
                        <component
                          :is="item.icon"
                          class="h-full w-auto max-w-full"
                        />
                      </div>

                      <div class="flex items-center justify-center px-1">
                        <span class="text-[13px] font-medium truncate">
                          {{ $t(item.labelKey) }}
                        </span>
                      </div>
                    </button>
                  </div>
                </section>

                <!-- ================= 开源协议 ================= -->
                <section
                  v-else-if="activeSection === 'licenses'"
                  class="min-h-[300px]"
                >
                  <div
                    class="rounded-xl border p-5"
                    style="
                      background-color: var(--finch-bg-subtle);
                      border-color: var(--finch-border-popover);
                    "
                  >
                    <!-- 协议名称 -->
                    <div class="flex items-center justify-between mb-5">
                      <h3 class="text-sm font-semibold">MIT License</h3>
                    </div>

                    <!-- 协议正文 -->
                    <div
                      class="font-mono text-[12px] leading-[1.85] break-words select-text"
                      style="color: var(--finch-text-secondary)"
                    >
                      <p class="mb-4">Copyright (c) 2026 MaleGoz</p>

                      <p class="mb-4">
                        Permission is hereby granted, free of charge, to any
                        person obtaining a copy of this software and associated
                        documentation files (the "Software"), to deal in the
                        Software without restriction, including without
                        limitation the rights to use, copy, modify, merge,
                        publish, distribute, sublicense, and/or sell copies of
                        the Software, and to permit persons to whom the Software
                        is furnished to do so, subject to the following
                        conditions:
                      </p>

                      <p class="mb-4">
                        The above copyright notice and this permission notice
                        shall be included in all copies or substantial portions
                        of the Software.
                      </p>

                      <p class="mb-4">
                        THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF
                        ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED
                        TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
                        PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT
                        SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
                        CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
                        OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR
                        IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
                        DEALINGS IN THE SOFTWARE.
                      </p>
                    </div>
                  </div>
                </section>

                <!-- ================= 隐私与安全 ================= -->
                <section
                  v-else-if="activeSection === 'privacy'"
                  class="min-h-[300px]"
                >
                  <!-- 隐私理念 -->
                  <p
                    class="text-[13px] leading-6 mb-6"
                    style="color: var(--finch-text-secondary)"
                  >
                    {{ $t("settings.intro") }}
                  </p>

                  <!-- 隐私保护项目 -->
                  <div class="flex flex-col gap-3">
                    <!-- 本地存储与加密 -->
                    <div
                      class="flex gap-3 rounded-xl border p-4"
                      style="
                        background-color: var(--finch-bg-subtle);
                        border-color: var(--finch-border-popover);
                      "
                    >
                      <div class="min-w-0 pt-0.5">
                        <h3 class="text-[13px] font-semibold mb-1">
                          {{ $t("settings.localTitle") }}
                        </h3>

                        <p
                          class="text-xs leading-[1.7]"
                          style="color: var(--finch-text-secondary)"
                        >
                          {{ $t("settings.localDesc") }}
                        </p>
                      </div>
                    </div>

                    <!-- 无遥测与追踪 -->
                    <div
                      class="flex gap-3 rounded-xl border p-4"
                      style="
                        background-color: var(--finch-bg-subtle);
                        border-color: var(--finch-border-popover);
                      "
                    >
                      <div class="min-w-0 pt-0.5">
                        <h3 class="text-[13px] font-semibold mb-1">
                          {{ $t("settings.telemetryTitle") }}
                        </h3>

                        <p
                          class="text-xs leading-[1.7]"
                          style="color: var(--finch-text-secondary)"
                        >
                          {{ $t("settings.telemetryDesc") }}
                        </p>
                      </div>
                    </div>

                    <!-- 网络连接 -->
                    <div
                      class="flex gap-3 rounded-xl border p-4"
                      style="
                        background-color: var(--finch-bg-subtle);
                        border-color: var(--finch-border-popover);
                      "
                    >
                      <div class="min-w-0 pt-0.5">
                        <h3 class="text-[13px] font-semibold mb-1">
                          {{ $t("settings.networkTitle") }}
                        </h3>

                        <p
                          class="text-xs leading-[1.7]"
                          style="color: var(--finch-text-secondary)"
                        >
                          {{ $t("settings.networkDesc") }}
                        </p>
                      </div>
                    </div>

                    <!-- 会话恢复 -->
                    <div
                      class="flex gap-3 rounded-xl border p-4"
                      style="
                        background-color: var(--finch-bg-subtle);
                        border-color: var(--finch-border-popover);
                      "
                    >
                      <div class="min-w-0 pt-0.5">
                        <h3 class="text-[13px] font-semibold mb-1">
                          {{ $t("settings.sessionTitle") }}
                        </h3>

                        <p
                          class="text-xs leading-[1.7]"
                          style="color: var(--finch-text-secondary)"
                        >
                          {{ $t("settings.sessionDesc") }}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                <!-- ================= 快捷键 ================= -->
                <section v-else-if="activeSection === 'shortcuts'">
                  <div class="flex flex-col gap-6">
                    <div
                      v-for="category in shortcutCategories"
                      :key="category.id"
                    >
                      <h3 class="text-sm font-semibold mb-2">
                        {{ $t(category.labelKey) }}
                      </h3>

                      <div class="grid grid-cols-2 gap-2">
                        <div
                          v-for="row in category.rows"
                          :key="row.key"
                          class="flex items-start justify-between gap-3 px-2.5 py-2 rounded-lg border text-[13px]"
                          :class="row.wide ? 'col-span-2' : ''"
                          style="
                            background-color: transparent;
                            border-color: var(--finch-border-popover);
                          "
                        >
                          <span class="min-w-0 break-words">{{
                            $t(row.labelKey)
                          }}</span>

                          <span
                            class="font-mono text-xs shrink-0 whitespace-nowrap"
                            :class="{ 'finch-shortcut': row.shortcutId }"
                            style="color: var(--finch-text-muted)"
                          >
                            {{ getShortcutDisplayText(row) }}
                          </span>
                        </div>
                      </div>

                      <p
                        v-if="category.hintKey"
                        class="text-xs mt-1.5 px-1"
                        style="color: var(--finch-text-muted)"
                      >
                        {{ $t(category.hintKey) }}
                      </p>
                    </div>
                  </div>
                </section>

                <!-- ================= 功能指南 ================= -->
                <section
                  v-else-if="activeSection === 'guide'"
                  class="min-h-[300px]"
                >
                  <!-- 导语 -->
                  <p
                    class="text-[13px] leading-6 mb-6"
                    style="color: var(--finch-text-secondary)"
                  >
                    {{ $t("settings.guidePanel.subtitle") }}
                  </p>

                  <!-- 功能卡片列表 -->
                  <div class="flex flex-col gap-3">
                    <div
                      v-for="card in guideCards"
                      :key="card.key"
                      class="flex gap-3 rounded-xl border p-4"
                      style="
                        background-color: var(--finch-bg-subtle);
                        border-color: var(--finch-border-popover);
                      "
                    >
                      <div class="min-w-0 pt-0.5">
                        <h3 class="text-[13px] font-semibold mb-1">
                          {{ $t(card.titleKey) }}
                        </h3>

                        <p
                          class="text-xs leading-[1.7] m-0"
                          style="color: var(--finch-text-secondary)"
                        >
                          {{ $t(card.descKey) }}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                <!-- ================= 软件介绍 ================= -->
                <section
                  v-else-if="activeSection === 'introduction'"
                  class="flex flex-col"
                >
                  <!-- 模块一：Hero -->
                  <div
                    class="text-center pb-5 mb-5 border-b"
                    style="border-color: var(--finch-border-popover)"
                  >
                    <h1 class="text-xl font-bold tracking-tight mb-1.5">
                      {{ $t("settings.introductionContent.heroTitle") }}
                    </h1>
                    <p
                      class="text-[13px] leading-relaxed m-0"
                      style="color: var(--finch-text-secondary)"
                    >
                      {{ $t("settings.introductionContent.heroSubtitle") }}
                    </p>
                  </div>

                  <!-- 模块二：为什么存在 -->
                  <div class="mb-6">
                    <h3 class="text-sm font-semibold mb-2.5">
                      {{ $t("settings.introductionContent.whyTitle") }}
                    </h3>

                    <div
                      class="rounded-xl border p-4 flex flex-col gap-3"
                      style="
                        background-color: var(--finch-bg-subtle);
                        border-color: var(--finch-border-popover);
                      "
                    >
                      <div
                        class="text-sm leading-[1.8] flex flex-col gap-3"
                        style="color: var(--finch-text-main)"
                      >
                        <p class="m-0">
                          {{ $t("settings.introductionContent.whyP1") }}
                        </p>
                        <p class="m-0">
                          {{ $t("settings.introductionContent.whyP2") }}
                        </p>
                        <p class="m-0">
                          {{ $t("settings.introductionContent.whyP3") }}
                        </p>
                        <p class="m-0">
                          {{ $t("settings.introductionContent.whyP4") }}
                        </p>
                        <p class="m-0">
                          {{ $t("settings.introductionContent.whyP5") }}
                        </p>
                      </div>

                      <!-- 引用块：纯正 Markdown 风格（无双引号、斜体引文、底部对齐） -->
                      <blockquote
                        class="m-0 pl-4 py-0.5 flex items-end justify-between gap-4 border-l-[3px]"
                        style="border-color: var(--finch-text-muted)"
                      >
                        <p
                          class="text-sm leading-[1.8] italic m-0"
                          style="color: var(--finch-text-secondary)"
                        >
                          {{ $t("settings.introductionContent.whyQuote") }}
                        </p>

                        <cite
                          class="text-xs not-italic shrink-0 whitespace-nowrap leading-[1.8]"
                          style="color: var(--finch-text-muted)"
                        >
                          {{
                            $t("settings.introductionContent.whyQuoteAuthor")
                          }}
                        </cite>
                      </blockquote>

                      <p
                        class="text-sm font-semibold leading-[1.8] m-0"
                        style="color: var(--finch-text-main)"
                      >
                        {{ $t("settings.introductionContent.whyClosing") }}
                      </p>
                    </div>
                  </div>

                  <!-- 模块三：产品特色 -->
                  <div class="mb-6">
                    <h3 class="text-sm font-semibold mb-2.5">
                      {{ $t("settings.introductionContent.featuresTitle") }}
                    </h3>

                    <div class="grid grid-cols-2 gap-2.5">
                      <div
                        v-for="index in 6"
                        :key="index"
                        class="rounded-xl border p-3"
                        style="
                          background-color: var(--finch-bg-subtle);
                          border-color: var(--finch-border-popover);
                        "
                      >
                        <h4 class="text-[13px] font-semibold mb-1 mt-0">
                          {{
                            $t(
                              `settings.introductionContent.feature${index}Title`,
                            )
                          }}
                        </h4>
                        <p
                          class="text-xs leading-[1.65] m-0"
                          style="color: var(--finch-text-secondary)"
                        >
                          {{
                            $t(
                              `settings.introductionContent.feature${index}Desc`,
                            )
                          }}
                        </p>
                      </div>
                    </div>
                  </div>

                  <!-- 模块四：开发者与项目信息 -->
                  <div
                    class="rounded-xl border p-3 flex flex-col gap-2"
                    style="
                      background-color: var(--finch-bg-subtle);
                      border-color: var(--finch-border-popover);
                    "
                  >
                    <p
                      class="text-[13px] leading-[1.7] m-0"
                      style="color: var(--finch-text-main)"
                    >
                      {{ $t("settings.introductionContent.author") }}
                    </p>

                    <p
                      class="text-[13px] leading-[1.7] m-0"
                      style="color: var(--finch-text-secondary)"
                    >
                      {{ $t("settings.introductionContent.techStack") }}
                    </p>

                    <p
                      class="text-[13px] leading-[1.7] m-0"
                      style="color: var(--finch-text-secondary)"
                    >
                      <span>{{
                        $t("settings.introductionContent.projectUrlLabel")
                      }}</span>
                      <a
                        href="https://github.com/MaleyGoz/FinchMark"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="break-all hover:underline"
                        :style="{
                          color: activeTheme === 'dark' ? '#58a6ff' : '#0969da',
                        }"
                      >
                        https://github.com/MaleyGoz/FinchMark
                      </a>
                    </p>
                  </div>
                </section>

                <!-- ================= 其他页面 ================= -->
                <section v-else class="min-h-[300px]">
                  <slot :name="activeSection" />
                </section>
              </div>
            </div>
          </main>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { getVersion } from "@tauri-apps/api/app";
import { useI18n } from "vue-i18n";

import { useSettingsStore } from "../../stores/settings";
import { getShortcutLabel, type ShortcutId } from "../../composables/shortcut";

// ================= 品牌图标 =================
import AppIcon from "../../assets/icon-win.png";

// ================= 设置导航图标 =================
import LanguageIcon from "../../assets/ui-icons/settings/language.svg";
import AppearanceIcon from "../../assets/ui-icons/settings/appearance.svg";
import ToolbarIcon from "../../assets/ui-icons/settings/toolbar.svg";
import KeyboardIcon from "../../assets/ui-icons/settings/keyboard.svg";
import DocumentationIcon from "../../assets/ui-icons/settings/documentation.svg";
import AboutIcon from "../../assets/ui-icons/settings/about.svg";
import PrivacyIcon from "../../assets/ui-icons/settings/privacy.svg";
import LicenseIcon from "../../assets/ui-icons/settings/license.svg";

// ================= 主题图标 =================
import SunIcon from "../../assets/ui-icons/settings/sun.svg";
import MoonIcon from "../../assets/ui-icons/settings/moon.svg";
import SystemIcon from "../../assets/ui-icons/settings/system.svg";
import TopToolbarIcon from "../../assets/ui-icons/settings/topToolbar.svg";
import FloatingToolbarIcon from "../../assets/ui-icons/settings/floatingToolbar.svg";
import HiddenToolbarIcon from "../../assets/ui-icons/settings/hiddenToolbar.svg"; // ================= Props / Emits =================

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

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    initialSection?: SettingsSection;
  }>(),
  {
    initialSection: "language",
  },
);

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
  (e: "close"): void;
}>();

const settingsStore = useSettingsStore();
const { locale, t } = useI18n();

// ================= 页面状态 =================

// 保留弹窗打开期间的页面切换状态
const activeSection = ref<SettingsSection>(props.initialSection);

// 由 Store 请求打开时暂存目标分区，避免 modelValue 打开监听把分区覆盖回默认语言页
let pendingOpenSection: SettingsSection | null = null;

const normalizeSettingsSection = (section: string): SettingsSection => {
  if (section === "updates") return "introduction";
  const validSections: SettingsSection[] = [
    "language",
    "appearance",
    "topbar",
    "toolbar",
    "shortcuts",
    "guide",
    "introduction",
    "privacy",
    "licenses",
  ];
  return validSections.includes(section as SettingsSection)
    ? (section as SettingsSection)
    : "language";
};

// 每次打开弹窗时，进入外部指定的初始页面；关闭时中止并重置更新状态
watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      if (pendingOpenSection) {
        activeSection.value = pendingOpenSection;
        pendingOpenSection = null;
      } else {
        activeSection.value = normalizeSettingsSection(props.initialSection);
      }
    } else {
      resetUpdateState();
    }
  },
);

// 外部指定页面发生变化时，同步更新
watch(
  () => props.initialSection,
  (section) => {
    activeSection.value = normalizeSettingsSection(section);
  },
);

// 响应 Store 发起的打开设置请求（如 Ctrl/Cmd + , 快捷键或菜单触发）：按请求的分区打开
watch(
  () => settingsStore.pendingSettingsSection,
  (section) => {
    if (!section) return;
    const target = normalizeSettingsSection(section);
    settingsStore.consumeOpenSettingsRequest();
    activeSection.value = target;
    if (!props.modelValue) {
      pendingOpenSection = target;
      emit("update:modelValue", true);
    } else {
      pendingOpenSection = null;
    }
  },
);

const closeModal = () => {
  emit("update:modelValue", false);
  emit("close");
};

// ================= 功能指南卡片 =================

const guideCards = [
  {
    key: "dualMode",
    titleKey: "settings.guidePanel.dualModeTitle",
    descKey: "settings.guidePanel.dualModeDesc",
  },
  {
    key: "tabs",
    titleKey: "settings.guidePanel.tabsTitle",
    descKey: "settings.guidePanel.tabsDesc",
  },
  {
    key: "formats",
    titleKey: "settings.guidePanel.formatsTitle",
    descKey: "settings.guidePanel.formatsDesc",
  },
  {
    key: "images",
    titleKey: "settings.guidePanel.imagesTitle",
    descKey: "settings.guidePanel.imagesDesc",
  },
  {
    key: "clipboard",
    titleKey: "settings.guidePanel.clipboardTitle",
    descKey: "settings.guidePanel.clipboardDesc",
  },
  {
    key: "extensions",
    titleKey: "settings.guidePanel.extensionsTitle",
    descKey: "settings.guidePanel.extensionsDesc",
  },
  {
    key: "exportPrint",
    titleKey: "settings.guidePanel.exportPrintTitle",
    descKey: "settings.guidePanel.exportPrintDesc",
  },
  {
    key: "stackList",
    titleKey: "settings.guidePanel.stackListTitle",
    descKey: "settings.guidePanel.stackListDesc",
  },
  {
    key: "emoji",
    titleKey: "settings.guidePanel.emojiTitle",
    descKey: "settings.guidePanel.emojiDesc",
  },
  {
    key: "rtl",
    titleKey: "settings.guidePanel.rtlTitle",
    descKey: "settings.guidePanel.rtlDesc",
  },
] as const;

// 当前页面标题
const navigationGroups = [
  {
    key: "settings",
    labelKey: "settings.groupSettings",
    items: [
      {
        id: "language" as const,
        labelKey: "settings.language",
        icon: LanguageIcon,
      },
      {
        id: "appearance" as const,
        labelKey: "settings.appearance",
        icon: AppearanceIcon,
      },
      {
        id: "topbar" as const,
        labelKey: "settings.topbar",
        icon: ToolbarIcon,
      },
      {
        id: "toolbar" as const,
        labelKey: "settings.toolbar",
        icon: ToolbarIcon,
      },
    ],
  },
  {
    key: "help",
    labelKey: "settings.groupHelp",
    items: [
      {
        id: "shortcuts" as const,
        labelKey: "settings.shortcuts",
        icon: KeyboardIcon,
      },
      {
        id: "guide" as const,
        labelKey: "settings.guidePanel.title",
        icon: DocumentationIcon,
      },
    ],
  },
  {
    key: "about",
    labelKey: "settings.groupAbout",
    items: [
      {
        id: "introduction" as const,
        labelKey: "settings.introduction",
        icon: AboutIcon,
      },
      {
        id: "privacy" as const,
        labelKey: "settings.privacy",
        icon: PrivacyIcon,
      },
      {
        id: "licenses" as const,
        labelKey: "settings.licenses",
        icon: LicenseIcon,
      },
    ],
  },
];

// ================= 快捷键面板数据 =================

interface ShortcutRow {
  key: string;
  labelKey: string;
  shortcutId?: ShortcutId;
  staticText?: { win: string; mac: string };
  /** 在 2 栏网格中横跨两格（独占一行） */
  wide?: boolean;
}

interface ShortcutCategory {
  id: string;
  labelKey: string;
  hintKey?: string;
  rows: ShortcutRow[];
}

const shortcutCategories: ShortcutCategory[] = [
  {
    id: "fileAndTabs",
    labelKey: "settings.shortcutsPanel.categoryFileAndTabs",
    rows: [
      {
        key: "new-tab",
        labelKey: "topbar.newTab",
        shortcutId: "create-new-tab",
      },
      { key: "open", labelKey: "menu.open", shortcutId: "open-document" },
      {
        key: "save",
        labelKey: "menu.save",
        shortcutId: "save-active-document",
      },
      {
        key: "save-as",
        labelKey: "menu.saveAs",
        shortcutId: "save-active-document-as",
      },
      {
        key: "close",
        labelKey: "topbar.closeTab",
        shortcutId: "close-active-tab",
      },
      {
        key: "restore",
        labelKey: "topbar.restoreClosedTab",
        shortcutId: "restore-closed-tab",
      },
      {
        key: "switch-next",
        labelKey: "settings.shortcutsPanel.switchNextTab",
        shortcutId: "switch-next-tab",
      },
      {
        key: "rename",
        labelKey: "topbar.rename",
        shortcutId: "rename-active-tab",
      },
      {
        key: "export-pdf",
        labelKey: "menu.exportPdf",
        shortcutId: "export-pdf",
      },
    ],
  },
  {
    id: "view",
    labelKey: "settings.shortcutsPanel.categoryView",
    rows: [
      {
        key: "outline",
        labelKey: "statusBar.outline",
        shortcutId: "show-outline-view",
      },
      {
        key: "folder",
        labelKey: "statusBar.folder",
        shortcutId: "show-folder-view",
      },
      {
        key: "source-mode",
        labelKey: "statusBar.sourceMode",
        shortcutId: "toggle-source-mode",
      },
    ],
  },
  {
    id: "generalEdit",
    labelKey: "settings.shortcutsPanel.categoryGeneralEdit",
    rows: [
      {
        key: "undo",
        labelKey: "editor.contextMenuUndo",
        shortcutId: "format-undo",
      },
      {
        key: "redo",
        labelKey: "editor.contextMenuRedo",
        shortcutId: "format-redo",
      },
      { key: "copy", labelKey: "toolbar.copy", shortcutId: "clipboard-copy" },
      { key: "cut", labelKey: "toolbar.cut", shortcutId: "clipboard-cut" },
      {
        key: "paste",
        labelKey: "toolbar.paste",
        shortcutId: "clipboard-paste",
      },
      {
        key: "paste-plain",
        labelKey: "toolbar.pasteAsPlainText",
        shortcutId: "clipboard-paste-plain",
      },
      {
        key: "select-all",
        labelKey: "editor.contextMenuSelectAll",
        shortcutId: "clipboard-select-all",
      },
      { key: "find", labelKey: "editor.find", shortcutId: "open-find" },
      {
        key: "replace",
        labelKey: "editor.replace",
        shortcutId: "open-replace",
      },
    ],
  },
  {
    id: "textFormat",
    labelKey: "settings.shortcutsPanel.categoryTextFormat",
    rows: [
      { key: "bold", labelKey: "toolbar.bold", shortcutId: "format-bold" },
      {
        key: "italic",
        labelKey: "toolbar.italic",
        shortcutId: "format-italic",
      },
      { key: "link", labelKey: "toolbar.link", shortcutId: "format-link" },
      {
        key: "clear",
        labelKey: "toolbar.clearFormatting",
        shortcutId: "format-clear",
      },
      {
        key: "headings",
        labelKey: "settings.shortcutsPanel.headings",
        staticText: { win: "Ctrl+1 / 2 / 3 / 4", mac: "⌘1 / 2 / 3 / 4" },
      },
    ],
  },
  {
    id: "insertElements",
    labelKey: "settings.shortcutsPanel.categoryInsertElements",
    rows: [
      {
        key: "unordered",
        labelKey: "toolbar.unorderedList",
        shortcutId: "format-unordered-list",
      },
      {
        key: "ordered",
        labelKey: "toolbar.orderedList",
        shortcutId: "format-ordered-list",
      },
      {
        key: "task",
        labelKey: "toolbar.taskList",
        shortcutId: "format-task-list",
      },
      {
        key: "blockquote",
        labelKey: "toolbar.blockquote",
        shortcutId: "format-blockquote",
      },
      {
        key: "math-block",
        labelKey: "toolbar.mathBlock",
        shortcutId: "insert-math-block",
      },
      {
        key: "code-block",
        labelKey: "toolbar.codeBlock",
        shortcutId: "insert-code-block",
      },
      { key: "image", labelKey: "toolbar.image", shortcutId: "insert-image" },
      {
        key: "emoji",
        labelKey: "toolbar.emojiPanel",
        shortcutId: "open-emoji-picker",
      },
    ],
  },
  {
    id: "table",
    labelKey: "settings.shortcutsPanel.categoryTable",
    hintKey: "settings.shortcutsPanel.tableHint",
    rows: [
      {
        key: "row-below",
        labelKey: "editor.tableInsertRowBelow",
        shortcutId: "table-insert-row-below",
      },
      {
        key: "row-up",
        labelKey: "editor.tableMoveRowUp",
        shortcutId: "table-move-row-up",
      },
      {
        key: "row-down",
        labelKey: "editor.tableMoveRowDown",
        shortcutId: "table-move-row-down",
      },
      {
        key: "col-left",
        labelKey: "editor.tableMoveColumnLeft",
        shortcutId: "table-move-column-left",
      },
      {
        key: "col-right",
        labelKey: "editor.tableMoveColumnRight",
        shortcutId: "table-move-column-right",
      },
    ],
  },
  {
    id: "other",
    labelKey: "settings.shortcutsPanel.categoryOther",
    rows: [
      {
        key: "settings",
        labelKey: "settings.groupSettings",
        shortcutId: "open-settings",
      },
      {
        key: "quit",
        labelKey: "settings.shortcutsPanel.quitApp",
        staticText: { win: "Alt+F4", mac: "⌘Q" },
      },
      {
        key: "close-overlay",
        labelKey: "settings.shortcutsPanel.closeOverlay",
        staticText: { win: "Esc", mac: "Esc" },
        wide: true,
      },
    ],
  },
];

const getShortcutDisplayText = (row: ShortcutRow): string => {
  if (row.shortcutId) {
    return getShortcutLabel(row.shortcutId);
  }
  if (row.staticText) {
    return settingsStore.isMac ? row.staticText.mac : row.staticText.win;
  }
  return "";
};

const currentPageTitle = computed(() => {
  for (const group of navigationGroups) {
    const item = group.items.find((entry) => entry.id === activeSection.value);

    if (item) return t(item.labelKey);
  }

  return "FinchMark";
});

// ================= 语言设置 =================

const languages = [
  { code: "en-US", name: "English" },
  { code: "zh-CN", name: "简体中文" },
  { code: "zh-TW", name: "繁體中文" },
  { code: "hi", name: "हिन्दी" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "ar", name: "العربية" },
  { code: "ru", name: "Русский" },
  { code: "pt-BR", name: "Português" },
  { code: "de", name: "Deutsch" },
  { code: "ja", name: "日本語" },
  { code: "tr", name: "Türkçe" },
  { code: "vi", name: "Tiếng Việt" },
  { code: "ko", name: "한국어" },
  { code: "it", name: "Italiano" },
  { code: "th", name: "ไทย" },
  { code: "id", name: "Bahasa Indonesia" },
  { code: "pl", name: "Polski" },
  { code: "nl", name: "Nederlands" },
  { code: "fa", name: "فارسی" },
];

const changeLanguage = (langCode: string) => {
  settingsStore.setLanguage(langCode);
  locale.value = langCode;
};

// ================= 外观主题 =================

type ThemeMode = "light" | "dark";

const activeTheme = ref<ThemeMode>("light");

let themeObserver: MutationObserver | null = null;

const updateActiveTheme = () => {
  activeTheme.value = document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
};

const handleExternalCheckUpdates = () => {
  activeSection.value = "introduction";
  if (!props.modelValue) {
    emit("update:modelValue", true);
  }
  void checkForUpdates();
};

onMounted(async () => {
  updateActiveTheme();

  themeObserver = new MutationObserver(updateActiveTheme);

  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  window.addEventListener(
    "finchmark:check-updates",
    handleExternalCheckUpdates,
  );

  try {
    currentVersion.value = await getVersion();
  } catch (err) {
    console.warn("[Updates] Failed to read app version:", err);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener(
    "finchmark:check-updates",
    handleExternalCheckUpdates,
  );
  themeObserver?.disconnect();
  themeObserver = null;
  abortUpdateCheck();
});

// ================= 通用选项样式 =================

const getOptionStyle = (selected: boolean) => {
  return selected
    ? {
        borderColor: "var(--finch-primary)",
        backgroundColor: "var(--finch-primary-light)",
        color: "var(--finch-primary)",
        fontWeight: "600",
      }
    : {
        borderColor: "var(--finch-border-popover)",
        backgroundColor: "transparent",
        color: "var(--finch-text-secondary)",
      };
};

const themeOptions = [
  { value: "light" as const, labelKey: "settings.light", icon: SunIcon },
  { value: "dark" as const, labelKey: "settings.dark", icon: MoonIcon },
  { value: "system" as const, labelKey: "settings.system", icon: SystemIcon },
];

const toolbarOptions = [
  {
    value: "pinned" as const,
    labelKey: "toolbar.toolbarPinned",
    icon: TopToolbarIcon,
  },
  {
    value: "floating" as const,
    labelKey: "toolbar.toolbarFloating",
    icon: FloatingToolbarIcon,
  },
  {
    value: "hidden" as const,
    labelKey: "toolbar.toolbarHidden",
    icon: HiddenToolbarIcon,
  },
];

// ================= 顶部栏快捷功能 =================
const topbarOptions = [
  {
    key: "save",
    labelKey: "topbar.save",
  },
  {
    key: "undo",
    labelKey: "topbar.undo",
  },
  {
    key: "redo",
    labelKey: "topbar.redo",
  },
  {
    key: "search",
    labelKey: "topbar.search",
  },
] as const;

// ================= 颜色预设 =================

interface ColorPreset {
  id: string;
  markdown: string;
  canvas: string;
  nameKey: string;
}

const lightPresets: ColorPreset[] = [
  {
    id: "classic",
    markdown: "#ffffff",
    canvas: "#f0f2f5",
    nameKey: "settings.presets.classic",
  },
  {
    id: "warm",
    markdown: "#fcfaf7",
    canvas: "#f2efe9",
    nameKey: "settings.presets.warm",
  },
  {
    id: "minimal",
    markdown: "#f8f9fa",
    canvas: "#f8f9fa",
    nameKey: "settings.presets.minimal",
  },
  {
    id: "cool",
    markdown: "#fafbfd",
    canvas: "#eef1f6",
    nameKey: "settings.presets.cool",
  },
];

const darkPresets: ColorPreset[] = [
  {
    id: "graphite",
    markdown: "#1e1e1e",
    canvas: "#161616",
    nameKey: "settings.presets.graphite",
  },
  {
    id: "midnight",
    markdown: "#161b22",
    canvas: "#0f1318",
    nameKey: "settings.presets.midnight",
  },
  {
    id: "warmDark",
    markdown: "#211f1e",
    canvas: "#171615",
    nameKey: "settings.presets.warmDark",
  },
  {
    id: "immersive",
    markdown: "#1c1c1e",
    canvas: "#19191b",
    nameKey: "settings.presets.immersive",
  },
];

const activePresets = computed(() =>
  activeTheme.value === "light" ? lightPresets : darkPresets,
);

// 当前主题对应的颜色
const currentMarkdownColor = computed(() =>
  activeTheme.value === "light"
    ? settingsStore.markdownBackgroundLight
    : settingsStore.markdownBackgroundDark,
);

const currentCanvasColor = computed(() =>
  activeTheme.value === "light"
    ? settingsStore.canvasBackgroundLight
    : settingsStore.canvasBackgroundDark,
);

// 获取匹配的预设
const getSelectedPreset = (mode: ThemeMode): string => {
  const presets = mode === "light" ? lightPresets : darkPresets;

  const markdown =
    mode === "light"
      ? settingsStore.markdownBackgroundLight
      : settingsStore.markdownBackgroundDark;

  const canvas =
    mode === "light"
      ? settingsStore.canvasBackgroundLight
      : settingsStore.canvasBackgroundDark;

  const matchedPreset = presets.find(
    (item) =>
      item.markdown.toLowerCase() === markdown.toLowerCase() &&
      item.canvas.toLowerCase() === canvas.toLowerCase(),
  );

  return matchedPreset?.id ?? "custom";
};

// 应用推荐配色
const handlePresetChange = (mode: ThemeMode, presetId: string) => {
  const presets = mode === "light" ? lightPresets : darkPresets;
  const preset = presets.find((item) => item.id === presetId);

  if (!preset) return;

  settingsStore.setMarkdownBackground(mode, preset.markdown);
  settingsStore.setCanvasBackground(mode, preset.canvas);
};

// 自定义正文版心背景
const handleMarkdownColorChange = (mode: ThemeMode, event: Event) => {
  const color = (event.target as HTMLInputElement).value;
  settingsStore.setMarkdownBackground(mode, color);
};

// 自定义外围画布背景
const handleCanvasColorChange = (mode: ThemeMode, event: Event) => {
  const color = (event.target as HTMLInputElement).value;
  settingsStore.setCanvasBackground(mode, color);
};

// 外观默认状态判断与重置
const defaultLightPreset = lightPresets[0];
const defaultDarkPreset = darkPresets[0];

const isDefaultAppearance = computed(() => {
  return (
    settingsStore.theme === "system" &&
    settingsStore.markdownBackgroundLight.toLowerCase() ===
      defaultLightPreset.markdown.toLowerCase() &&
    settingsStore.canvasBackgroundLight.toLowerCase() ===
      defaultLightPreset.canvas.toLowerCase() &&
    settingsStore.markdownBackgroundDark.toLowerCase() ===
      defaultDarkPreset.markdown.toLowerCase() &&
    settingsStore.canvasBackgroundDark.toLowerCase() ===
      defaultDarkPreset.canvas.toLowerCase()
  );
});

const resetAppearance = () => {
  if (isDefaultAppearance.value) return;
  settingsStore.setTheme("system");
  settingsStore.setMarkdownBackground("light", defaultLightPreset.markdown);
  settingsStore.setCanvasBackground("light", defaultLightPreset.canvas);
  settingsStore.setMarkdownBackground("dark", defaultDarkPreset.markdown);
  settingsStore.setCanvasBackground("dark", defaultDarkPreset.canvas);
};

// ================= 检查更新 =================

type UpdateStatus = "idle" | "loading" | "latest" | "update" | "error";

const RELEASES_URL = "https://github.com/MaleyGoz/FinchMark/releases";
const GITHUB_LATEST_API =
  "https://api.github.com/repos/MaleyGoz/FinchMark/releases/latest";

const currentVersion = ref("0.0.0");
const updateStatus = ref<UpdateStatus>("idle");
const latestVersion = ref("");
const latestReleaseUrl = ref(RELEASES_URL);

const updateButtonLabel = computed(() => {
  switch (updateStatus.value) {
    case "loading":
      return t("settings.updatesPanel.checkingButton");
    case "update":
      return t("settings.updatesPanel.downloadButton");
    case "error":
      return t("settings.updatesPanel.retryButton");
    default:
      return t("settings.updatesPanel.checkButton");
  }
});

const handleSidebarUpdateAction = () => {
  if (updateStatus.value === "update") {
    window.open(latestReleaseUrl.value, "_blank", "noopener,noreferrer");
    return;
  }
  void checkForUpdates();
};

let updateAbortController: AbortController | null = null;
let updateTimeoutId: number | null = null;

const abortUpdateCheck = () => {
  if (updateTimeoutId !== null) {
    window.clearTimeout(updateTimeoutId);
    updateTimeoutId = null;
  }
  if (updateAbortController) {
    updateAbortController.abort();
    updateAbortController = null;
  }
};

const resetUpdateState = () => {
  abortUpdateCheck();
  updateStatus.value = "idle";
  latestVersion.value = "";
  latestReleaseUrl.value = RELEASES_URL;
};

const parseSemver = (version: string): number[] =>
  version
    .trim()
    .replace(/^v/i, "")
    .split("-")[0]
    .split(".")
    .map((part) => parseInt(part, 10) || 0);

const compareSemver = (a: string, b: string): number => {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
};

const checkForUpdates = async () => {
  abortUpdateCheck();

  const controller = new AbortController();
  updateAbortController = controller;
  updateStatus.value = "loading";

  updateTimeoutId = window.setTimeout(() => {
    controller.abort();
  }, 8000);

  try {
    const response = await fetch(GITHUB_LATEST_API, {
      signal: controller.signal,
      headers: {
        Accept: "application/vnd.github+json",
      },
    });

    // 若本次请求已被后续操作中止或重置，直接忽略返回结果
    if (updateAbortController !== controller) return;

    if (!response.ok) {
      console.warn("[Updates] GitHub API returned:", response.status);
      updateStatus.value = "error";
      return;
    }

    const data = await response.json();
    if (updateAbortController !== controller) return;

    const tag = typeof data?.tag_name === "string" ? data.tag_name : "";
    if (!tag) {
      updateStatus.value = "error";
      return;
    }

    if (compareSemver(tag, currentVersion.value) > 0) {
      latestVersion.value = tag;
      latestReleaseUrl.value =
        typeof data?.html_url === "string" && data.html_url
          ? data.html_url
          : RELEASES_URL;
      updateStatus.value = "update";
    } else {
      updateStatus.value = "latest";
    }
  } catch (err) {
    // 用户离开页面、关闭弹窗或重新点击触发的主动中止，不报错
    if (updateAbortController !== controller) return;
    console.warn("[Updates] Check failed:", err);
    updateStatus.value = "error";
  } finally {
    if (updateAbortController === controller) {
      if (updateTimeoutId !== null) {
        window.clearTimeout(updateTimeoutId);
        updateTimeoutId = null;
      }
      updateAbortController = null;
    }
    window.dispatchEvent(new CustomEvent("finchmark:check-updates-done"));
  }
};
</script>

<style scoped>
.settings-modal-enter-active,
.settings-modal-leave-active {
  transition: opacity 0.18s ease;
}

.settings-modal-enter-active > div,
.settings-modal-leave-active > div {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.settings-modal-enter-from,
.settings-modal-leave-to {
  opacity: 0;
}

.settings-modal-enter-from > div,
.settings-modal-leave-to > div {
  opacity: 0;
  transform: translateY(8px) scale(0.99);
}
</style>

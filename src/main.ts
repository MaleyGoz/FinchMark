// src/main.ts — 应用入口，创建实例并挂载

import { createApp } from "vue";
import { createPinia } from "pinia";
import { createI18n } from "vue-i18n";
import "./style.css";
import App from "./App.vue";
import {
    installWindowFocusGuard,
    vNoFocusSteal,
} from "./composables/editorFocusGuard";
import { installShortcutManager } from "./composables/shortcut.ts";

// 引入语言包（20 种）
import ar from "./locales/ar";
import de from "./locales/de";
import es from "./locales/es";
import fa from "./locales/fa";
import fr from "./locales/fr";
import hi from "./locales/hi";
import id from "./locales/id";
import it from "./locales/it";
import ja from "./locales/ja";
import ko from "./locales/ko";
import nl from "./locales/nl";
import pl from "./locales/pl";
import ptBR from "./locales/pt-BR";
import ru from "./locales/ru";
import th from "./locales/th";
import tr from "./locales/tr";
import vi from "./locales/vi";
import zhTW from "./locales/zh-TW";
import enUS from "./locales/en-US";
import zhCN from "./locales/zh-CN";

// ============================================================
// 语言包注册表
// ============================================================

const MESSAGES = {
    ar: ar,
    de: de,
    es: es,
    fa: fa,
    fr: fr,
    hi: hi,
    id: id,
    it: it,
    ja: ja,
    ko: ko,
    nl: nl,
    pl: pl,
    "pt-BR": ptBR,
    ru: ru,
    th: th,
    tr: tr,
    vi: vi,
    "zh-TW": zhTW,
    "en-US": enUS,
    "zh-CN": zhCN,
} as const;

type SupportedLocale = keyof typeof MESSAGES;
const SUPPORTED_LOCALES = Object.keys(MESSAGES) as SupportedLocale[];

// 完全匹配某个支持的语言码（大小写不敏感）
function findExactLocale(tag: string): SupportedLocale | null {
    const lower = tag.toLowerCase();
    for (const k of SUPPORTED_LOCALES) {
        if (k.toLowerCase() === lower) return k;
    }
    return null;
}

// 判断字符串是否是受支持的语言码
function isSupportedLocale(value: string | null | undefined): value is SupportedLocale {
    if (!value) return false;
    return findExactLocale(value) !== null;
}

// 把一个 BCP 47 语言标签匹配到最合适的语言包（含方言回退链）
//
// 回退规则：
//   - zh-Hans-* / zh-CN / zh-SG / zh-MY / 纯 zh       → zh-CN
//   - zh-Hant-* / zh-TW / zh-HK / zh-MO                → zh-TW
//   - pt-* / pt                                        → pt-BR
//   - en-* / en                                        → en-US
//   - 其他：按主语言标签（xx 或 xx-YY 的 xx）精确匹配  → 对应包
//   - 都失败                                           → null（外层继续尝试下一个）
function matchLocale(tag: string): SupportedLocale | null {
    if (!tag) return null;
    const normalized = tag.trim().toLowerCase();
    if (!normalized) return null;

    // 1. 完全匹配
    const exact = findExactLocale(normalized);
    if (exact) return exact;

    // 2. 中文家族回退
    if (normalized === "zh" || normalized.startsWith("zh-")) {
        const isTraditional =
            normalized.includes("hant") ||
            normalized.includes("-tw") ||
            normalized.includes("-hk") ||
            normalized.includes("-mo");
        if (isTraditional) return "zh-TW";
        // zh-Hans / zh-CN / zh-SG / zh-MY / 纯 zh / 未知变体
        return "zh-CN";
    }

    // 3. 葡萄牙语家族回退（唯一语言包 pt-BR）
    if (normalized === "pt" || normalized.startsWith("pt-")) {
        return "pt-BR";
    }

    // 4. 英语家族回退
    if (normalized === "en" || normalized.startsWith("en-")) {
        return "en-US";
    }

    // 5. 其它语言：按主语言标签匹配（ja-JP → ja，de-AT → de，es-419 → es）
    const primary = normalized.split("-")[0];
    return findExactLocale(primary);
}

// 从系统语言列表（navigator.languages，按用户偏好排序）逐个匹配
// 全部失败时返回 null，由外层做最终兜底
function detectSystemLocale(): SupportedLocale | null {
    if (typeof navigator === "undefined") return null;

    const list: readonly string[] =
        navigator.languages && navigator.languages.length > 0
            ? navigator.languages
            : navigator.language
                ? [navigator.language]
                : [];

    for (const tag of list) {
        const matched = matchLocale(tag);
        if (matched) return matched;
    }
    return null;
}

// 读 localStorage（异常安全，如隐私模式/被禁用）
function readSavedLanguage(): string | null {
    try {
        return localStorage.getItem("finchmark_language");
    } catch (error) {
        console.warn("读取语言设置失败:", error);
        return null;
    }
}

// 最终决策顺序：
//   1. localStorage 有值且有效 → 用
//   2. localStorage 无效/缺失 → 系统语言检测（按 navigator.languages 优先级）
//   3. 系统检测失败 → en-US 兜底
function resolveInitialLocale(): SupportedLocale {
    const saved = readSavedLanguage();
    if (isSupportedLocale(saved)) {
        return saved;
    }
    const system = detectSystemLocale();
    if (system) return system;
    return "en-US";
}

const initialLanguage = resolveInitialLocale();

// 同步 <html lang> 属性（屏幕阅读器 / 浏览器翻译 / 字体选择用）
// 不设 dir，保持 LTR；完整 RTL 支持留 v2
document.documentElement.lang = initialLanguage;

// 标记 macOS 平台 —— 用于快捷键符号的 letter-spacing 视觉微调（仅 macOS 生效）
if (
    typeof navigator !== "undefined" &&
    /Mac/i.test(navigator.platform || navigator.userAgent || "")
) {
    document.documentElement.classList.add("finch-mac");
}

const i18n = createI18n({
    legacy: false,
    locale: initialLanguage,
    fallbackLocale: "en-US",
    messages: MESSAGES,
});

const app = createApp(App);

app.use(createPinia());
app.use(i18n); // 挂载 i18n
app.directive("no-focus-steal", vNoFocusSteal);
app.mount("#app");

// 初始化全局快捷键管理与窗口切回安全回焦护卫
installShortcutManager();
installWindowFocusGuard();

// 全局屏蔽 WebView 默认右键菜单
document.addEventListener("contextmenu", (event) => {
    event.preventDefault();
});
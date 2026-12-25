/**
 * src/markdown/extensions/antiEscape.ts
 *
 * 扩展语法“防转义”统一治理模块。
 *
 * 背景与目的：
 * 当可视化编辑器（Milkdown / Crepe）将文档序列化为 Markdown，或文本流转进入 Store
 * 并进行规范化时，序列化器有时会把自定义扩展语法中的关键标点（如 `[`、`]`、`-`）
 * 加上多余的反斜杠转义（例如 `\[!NOTE]`）。虽然部分渲染器在解析时可能兼容，
 * 但一旦写入 Store、草稿缓存或落盘保存，就会污染源码与导出文本。
 *
 * 本模块集中维护已登记扩展的“反转义 / 语法还原”规则，遵循以下原则：
 * 1. 按 GitHub Alerts 规范，`NOTE`、`TIP`、`IMPORTANT`、`WARNING`、`CAUTION` 大小写不敏感，
 *    反转义时保留原有大小写，不强制改写大小写。
 * 2. 精确匹配 Stack 清单语法（如 `(stack) 未完成Stack清单`、`(stack:x) 已完成Stack清单`），
 *    并补回 Milkdown / CommonMark 解析段落时 trim 掉的空 Stack 项尾空格。
 * 3. 先跳过围栏代码块（``` 或 ~~~，含更长围栏嵌套与反引号 info string 边界判断），
 *    避免误改教程/代码示例中的转义写法。
 * 4. 保持幂等性：多次调用 `applyExtensionAntiEscape` 产生相同结果，便于在序列化出站与
 *    Store 入站处安全衔接。
 */

// 匹配行首可选空白 + 多级引用前缀（如 `> `、`> > `）后被错误转义的 Alert 标记（大小写不敏感）
const ALERT_MARKER_RE =
    /^([ \t]*>(?:[ \t]*>)*[ \t]*)\\\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i;

// 匹配整行恰好是 "(stack)" 或 "(stack:x)"（无尾空格，可带行尾 \r）。
// Milkdown / CommonMark 解析段落时会 trim 段落首尾空白，导致空 Stack 项
// "(stack) "（8 字符）被 trim 成 "(stack)"（7 字符）：
// - 序列化后与内存 baseline 不一致 → 误判 dirty
// - stackList 的 decorations 正则不再匹配 → 徽章不渲染
// 这里把裸行 "(stack)" / "(stack:x)" 补回尾空格，还原为规范 8 / 10 字符。
const BARE_STACK_LINE_RE = /^\(stack(?::x)?\)\r?$/;

// 匹配围栏代码块起始/结束行特征（至少 3 个连续 ` 或 ~）
const FENCE_OPEN_RE = /^[ \t]*(`{3,}|~{3,})(.*)$/;

/**
 * 对单行非代码块文本执行已登记扩展的反转义还原。
 */
function unescapeLine(line: string): string {
    let next = line;

    // 还原 GitHub Alert 标记：`> \[!NOTE]` -> `> [!NOTE]`，保留引用前缀与原大小写
    if (ALERT_MARKER_RE.test(next)) {
        next = next.replace(ALERT_MARKER_RE, "$1[!$2]");
    }

    // 补回被 Milkdown / CommonMark trim 掉的 Stack 项尾空格（保留可能的行尾 \r）
    if (BARE_STACK_LINE_RE.test(next)) {
        next = next.replace(/^(\(stack(?::x)?\))(\r?)$/, "$1 $2");
    }

    return next;
}

/**
 * 跳过围栏代码块后，对 Markdown 正文执行扩展反转义。
 *
 * - 进入围栏：行首出现 3 个及以上 ` 或 ~（反引号围栏若 info string 含 ` 则按 CommonMark 规则不开启围栏）。
 * - 退出围栏：围栏内遇到同字符且长度不少于起始围栏、且其后仅为空白的行。
 * - 围栏内部行原样返回，不做反转义处理。
 */
export function applyExtensionAntiEscape(markdown: string): string {
    if (!markdown) return markdown;

    const lines = markdown.split("\n");
    let fenceChar: "`" | "~" | null = null;
    let fenceLen = 0;

    const out = lines.map((line) => {
        const openMatch = line.match(FENCE_OPEN_RE);

        // 当前不在围栏代码块内：判断是否进入新的围栏代码块
        if (fenceChar === null) {
            if (openMatch) {
                const marker = openMatch[1];
                const info = openMatch[2] ?? "";
                const ch = marker[0] as "`" | "~";

                // CommonMark 规定反引号围栏的信息串（info string）中不允许出现反引号
                if (ch === "`" && info.includes("`")) {
                    return unescapeLine(line);
                }

                fenceChar = ch;
                fenceLen = marker.length;
            }
            return unescapeLine(line);
        }

        // 当前处于围栏代码块内：仅当遇到同类型、长度 >= 起始围栏且尾部无非空白字符时闭合
        if (openMatch) {
            const marker = openMatch[1];
            const restAfterMarker = line.slice(line.indexOf(marker) + marker.length);
            if (
                marker[0] === fenceChar &&
                marker.length >= fenceLen &&
                restAfterMarker.trim() === ""
            ) {
                fenceChar = null;
                fenceLen = 0;
            }
        }

        return line;
    });

    return out.join("\n");
}
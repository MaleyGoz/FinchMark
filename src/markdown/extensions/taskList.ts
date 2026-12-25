// src/markdown/extensions/taskList.ts
// FinchMark 任务列表（Checklist）纯样式优化：
// 仅当前已完成项显示绿色圆形 + 白色 SVG 对勾，且仅自身当前行文字变弱（不污染母任务与子任务）

import { $prose } from "@milkdown/kit/utils";
import { Plugin, PluginKey } from "@milkdown/kit/prose/state";

const STYLE_ID = "finch-task-list-style";
const taskListPluginKey = new PluginKey("finch-task-list-plugin");

const CHECKED_CIRCLE_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='10' fill='%2316a34a'/%3E%3Cpath d='M7.2 12.3L10.4 15.5L17.1 8.6' fill='none' stroke='%23ffffff' stroke-width='2.3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`;

const UNCHECKED_CIRCLE_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='9.5' fill='none' stroke='%239ca3af' stroke-width='1.8'/%3E%3C/svg%3E")`;

function ensureTaskListStyles(): void {
    if (typeof document === "undefined") return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        /* 仅隐藏任务列表（.checked / .unchecked）默认方形 SVG，保留无序列表小圆点等其他 label 图标 */
        .ProseMirror .milkdown-list-item-block li.list-item > .label-wrapper .milkdown-icon.label.checked > svg,
        .ProseMirror .milkdown-list-item-block li.list-item > .label-wrapper .milkdown-icon.label.unchecked > svg {
            opacity: 0 !important;
            visibility: hidden !important;
        }

        .ProseMirror .milkdown-list-item-block li.list-item > .label-wrapper .milkdown-icon.label {
            position: relative;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background-repeat: no-repeat;
            background-position: center;
            background-size: 20px 20px;
            box-shadow: none !important;
            transition: background-image 0.16s ease, filter 0.16s ease;
        }

        /* 未完成：圆形框 */
        .ProseMirror .milkdown-list-item-block li.list-item > .label-wrapper .milkdown-icon.label.unchecked {
            background-image: ${UNCHECKED_CIRCLE_SVG};
        }

        .ProseMirror .milkdown-list-item-block li.list-item > .label-wrapper .milkdown-icon.label.unchecked:hover {
            filter: brightness(0.85);
        }

        /* 已完成：绿色圆 + 白色勾 */
        .ProseMirror .milkdown-list-item-block li.list-item > .label-wrapper .milkdown-icon.label.checked {
            background-image: ${CHECKED_CIRCLE_SVG};
            border-radius: 9999px;
            box-shadow: none !important;
        }

        /* 仅当前 li 自身勾选时，弱化当前任务段落文字，不向子列表继承，也不向上污染母任务 */
        .ProseMirror li.list-item:has(> .label-wrapper .milkdown-icon.label.checked) > .children > .content-dom > p,
        .ProseMirror li.list-item:has(> .label-wrapper .milkdown-icon.label.checked) > .children > p {
            color: color-mix(in srgb, currentColor 70%, transparent) !important;
            transition: color 0.16s ease;
        }
    `;

    document.head.appendChild(style);
}

export function createTaskListPlugin() {
    ensureTaskListStyles();

    return $prose(
        () =>
            new Plugin({
                key: taskListPluginKey,
            }),
    );
}
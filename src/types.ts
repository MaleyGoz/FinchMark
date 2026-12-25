// src/types.ts — 全局类型定义

import type { CursorState, ScrollState } from "./markdown/cursorBridge";

// 文档载体类型：未命名草稿、普通 Markdown、或 .mdz 包文件
export type DocumentKind = "untitled" | "md" | "mdz";

// 常见读写/保存错误类型
export type DocumentErrorKind =
    | "none"
    | "permission_denied"
    | "file_missing"
    | "externally_modified"
    | "decrypt_failed"
    | "io_error";

// 文档标签页状态定义
export interface DocumentTab {
    // 标签唯一标识符 (UUID)
    id: string;
    // 标签显示名称
    fileName: string;
    // 文件绝对路径，未保存为 null
    filePath: string | null;
    // 文档载体类型
    kind: DocumentKind;
    // 是否有未保存修改
    isDirty: boolean;
    // 标签级只读状态
    isReadOnly: boolean;
    // 标签级源码视图状态
    isSourceMode: boolean;
    // 新建空白标签欢迎提示开关
    showWelcomePlaceholder: boolean;
    // 磁盘文件是否丢失或不可达
    isFileMissing: boolean;
    // 文件是否在外部被修改
    isExternallyModified: boolean;
    // 最后已知文件修改时间戳 (ms)
    lastKnownMtime: number | null;
    // 是否加密或属于加密包
    isEncrypted: boolean;
    // 未命名标签加密缓存 ID
    cacheId: string | null;
    // 最近一次写入加密缓存时间戳 (ms)
    lastCachedAt: number | null;
    // 最近一次读写/保存错误类型
    lastError: DocumentErrorKind;
    // 跨视图共享光标状态
    cursorState: CursorState | null;
    // 源码与可视化视图独立滚动比例
    scrollStates: {
        source: ScrollState;
        markdown: ScrollState;
    };
    // 文件创建时间戳 (ms)
    createdAt: number | null;
    // 文件最后修改时间戳 (ms)
    modifiedAt: number | null;
}

// 侧边栏当前激活视图类型
export type SidebarView = "outline" | "recent" | "folder" | null;

// Rust 后端返回的文件元数据
export interface FileMetadata {
    path: string;
    fileName: string;
    fileSize: number;
    mtime: number;
    isReadOnly: boolean;
}
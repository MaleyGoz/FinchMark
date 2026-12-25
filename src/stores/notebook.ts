// src/stores/notebook.ts — 定义 Notebook 相关 TypeScript 类型、Pinia 状态、计算属性和状态操作



// ================= Notebook 基础类型 =================

// 分区颜色
export type SectionColor =
    | "blue"
    | "yellow"
    | "green"
    | "red"
    | "purple"
    | "teal"
    | "orange"
    | "magenta"
    | "blueMist"
    | "purpleMist"
    | "brown"
    | "lime"
    | "apple"
    | "cyan"
    | "redPencil"
    | "silver"
    | null;

// 页面排序方式
export type PageSortMode =
    | "custom"
    | "createdAt"
    | "updatedAt"
    | "name";

// 笔记本加密状态
export type NotebookEncryptionStatus =
    | "unencrypted"
    | "encrypted";

// ================= 笔记本 =================

export interface Notebook {
    id: string;
    name: string;
    iconColor: string;

    sortOrder: number;

    // 数据库加密状态
    encryptionStatus: NotebookEncryptionStatus;

    createdAt: number;
    updatedAt: number;
}

// ================= 笔记本运行时状态 =================

// 仅前端运行时使用，不作为数据库持久化字段
export interface NotebookRuntime {
    // 加密笔记本当前是否已解锁
    isLocked: boolean;
}

// ================= 分区组 =================

export interface SectionGroup {
    id: string;
    notebookId: string;
    name: string;

    createdAt: number;
    updatedAt: number;
}

// ================= 分区 =================

export interface Section {
    id: string;
    notebookId: string;

    // null = 笔记本根级分区
    // 有值 = 属于对应分区组
    groupId: string | null;

    name: string;
    color: SectionColor;

    sortOrder: number;

    createdAt: number;
    updatedAt: number;
}

// ================= 页面及子页面 =================

// 页面基础信息
export interface Page {
    id: string;
    sectionId: string;

    // 页面标题，同时也是 Markdown 第一行 H1 的内容
    title: string;

    // null = 普通页面
    // 有值 = 子页面，指向父页面 ID
    parentPageId: string | null;

    sortOrder: number;

    createdAt: number;
    updatedAt: number;
}

// 页面完整内容
// 列表加载时不必读取所有页面正文，打开页面后再单独读取
export interface PageDocument extends Page {
    // 原始 Markdown 正文
    content: string;
}

// ================= 页面运行时信息 =================

// 仅前端运行时使用，不作为数据库持久化字段
export interface PageRuntime {
    // 从 Markdown 正文第一行解析出的 H1 内容
    firstLineContent: string;

    integrityStatus: PageIntegrityStatus;
}

// 页面完整信息 + 运行时信息
export type PageWithRuntime = Page & PageRuntime;

// 页面完整文档 + 运行时信息
export type PageDocumentWithRuntime = PageDocument & PageRuntime;

// 页面完整性状态
export type PageIntegrityStatus =
    | "normal"
    | "checking"
    | "missing-h1"
    | "title-mismatch"
    | "invalid-title"
    | "metadata-conflict";

// src/markdown/types.ts — 自研 Markdown 引擎共享类型定义

/**
 * 块级节点分类：
 * - 'gfm'：符合标准 GFM、可在可视化模式下自由编辑的块
 * - 'protected'：超出 GFM 规范或高风险异构块（如复杂 HTML、公式、YAML 等），
 *   可视化模式下块级只读、支持整体拖拽调序、保存时原封不动透传
 */
export type MarkdownNodeType = 'gfm' | 'protected';

/**
 * 受保护异构块的子类别（便于 UI 提示与导出/剥离处理）
 */
export type ProtectedBlockKind =
    | 'yaml-frontmatter'
    | 'math-block'
    | 'html-block'
    | 'alert-block'
    | 'other';

/**
 * 换行符标准类型
 */
export type LineEnding = '\n' | '\r\n';

/**
 * 混合文档中的单个块级节点
 */
export interface MarkdownNode {
    /** 节点唯一标识（用于块拖拽排序、增量比对与状态追踪） */
    id: string;
    /** 可编辑 GFM 块 或 只读受保护块 */
    type: MarkdownNodeType;
    /** 原始 Markdown 片段（精确切片，绝不 trim，保证高保真与原样透传） */
    raw: string;
    /** @deprecated 纯文本摘要已废弃，请直接使用 raw，保留仅为兼容旧代码 */
    text?: string;
    /** 块级交互权限与元信息 */
    meta?: {
        /** 受保护块具体类型（当 type === 'protected' 时使用） */
        protectedKind?: ProtectedBlockKind;
        /** 是否允许在可视化层整体拖拽调序（默认 true） */
        draggable?: boolean;
        /** 源码起止偏移（精确位置，用于源码视图定位与增量对照） */
        startOffset?: number;
        endOffset?: number;
        /** 额外扩展元信息 */
        extra?: Record<string, unknown>;
    };
}

/**
 * 混合文档结构（由 parser / document 模块维护）
 */
export interface MarkdownDocument {
    /** 文档模型协议版本 */
    version: number;
    /** 有序块级节点列表 */
    nodes: MarkdownNode[];
    /** 文档级换行符风格（默认 '\n'） */
    lineEnding?: LineEnding;
    /** 是否包含受保护异构块（用于提示用户当前文档含扩展语法） */
    hasProtectedBlocks?: boolean;
}

/**
 * 规范化（Normalize）配置项：
 * 围绕“纯文本整洁”与“幂等性”收敛规则
 */
export interface NormalizeOptions {
    /** 输出换行符，默认 '\n' */
    lineEnding?: LineEnding;
    /**
     * 允许的最大连续纯空行数。
     * 默认 1（即最多保留一个空行，表现为连续最多两个 \n）。
     * 注意：不处理 <br /> 标签，由 UI/Milkdown 自行维护。
     */
    maxConsecutiveBlankLines?: number;
    /** 是否在文末保留单一换行符，默认 true */
    trailingNewline?: boolean;
}

/**
 * 序列化（Serialize）配置项：
 * 强调往返保真与幂等性：serialize(serialize(x)) === serialize(x)
 */
export interface SerializeOptions extends NormalizeOptions {
    /** 是否优先保留节点原始片段口径，默认 true */
    preserveRaw?: boolean;
    /** 是否剥离超出 GFM 规范的异构块（用于“另存为纯 GFM 副本”） */
    stripProtectedBlocks?: boolean;
}

/**
 * 文档解析与分类结果
 */
export interface ParseResult {
    document: MarkdownDocument;
    /** 是否有受保护块被识别出来 */
    hasProtectedBlocks: boolean;
}
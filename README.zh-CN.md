<p align="center">
  <img src="./README.assets/logo.png" alt="FinchMark Logo" width="96" />
</p>

<h1 align="center">FinchMark</h1>

<p align="center">
  <strong>跨平台 Markdown 编辑器 — 比记事本丰富，比 Word 简单，恰到好处。</strong>
</p>

<p align="center">
  <a href="./README.md">English</a> · <a href="./README.zh-CN.md">简体中文</a> · <a href="https://github.com/MaleyGoz/FinchMark/releases/latest">下载</a>
</p>

<p align="center">
  <img src="./README.assets/Demo/Demo-zh_CN.gif" alt="FinchMark 演示" width="800" />
</p>

<p align="center">
  <img src="./README.assets/screenshot-win-zh-CN.png" alt="FinchMark Windows 预览" width="800" />
  <br />
  <sub>Windows 界面预览</sub>
</p>

<p align="center">
  <img src="./README.assets/screenshot-mac-zh-CN.png" alt="FinchMark macOS 预览" width="800" />
  <br />
  <sub>macOS 界面预览</sub>
</p>

---

## 为什么存在

市面上已经有很多优秀的 Markdown 编辑器——Typora、MarkText、Obsidian、Notion 等，以及成熟的 Office 办公生态。它们各有所长，没有必要仅仅为了开发一款“更好的 Markdown 编辑器”而加入这场竞争。

但距离 John Gruber 提出 Markdown 已经二十多年，它早已广泛应用于技术文档、网页、知识库和 AI 工作流等领域，却依然面临一个问题：对于普通用户来说，仍然有一定的使用门槛。

`**加粗**`、`# 标题`、`> 引用`，这些符号构成了它的语法体系，也成为许多人使用它的门槛。真正缺少的，是一个足够通用、简单易用，同时兼顾普通用户与专业用户的编辑器。

于是，答案变得清晰：**让符号隐于无形，让内容表达回归直觉。**

为此，我设计了直观易用的可视化编辑界面，让初学者也能轻松上手。同时，丰富的快捷键、标记语法输入与源码编辑模式，让熟练用户也能高效编辑。

> Markdown 格式语法的首要设计目标，是尽可能做到易读。
> — John Gruber

FinchMark 希望延续这份初衷，让 Markdown 更易编辑。

## 产品特色

* **丰富的编辑体验**：工具栏、选区快捷工具栏、快捷键、智能 Emoji 推荐、多格式复制粘贴
* **灵活的编辑模式**：大纲视图、当前目录、只读模式、专注模式、打字机模式、源码编辑模式
* **高效的标签管理**：多标签、拖拽打开、多选、连续选择、拖拽排序
* **安全与会话恢复**：本地 AES-256-GCM 加密缓存，崩溃断电自动恢复，文件冲突弹窗提示
* **图片与文档格式**：HEIF、AVIF、JXL 图片渲染与 RAW 预览，`.mdz` 打包，PDF 与 HTML 导出
* **Stack 清单**：LIFO 待办清单，用于开发备忘和持续任务

## 下载与使用

前往 [Releases](https://github.com/MaleyGoz/FinchMark/releases) 下载对应平台的安装包即可使用。

### 安装指南

* **Windows**：下载 `.exe` 或 `.msi` 安装包，双击运行完成安装。
* **macOS**：下载 `.dmg` 文件，打开后将 **FinchMark** 拖入 `Applications`（应用程序）文件夹。
  > **首次打开提醒**：本项目暂未进行 Apple 开发者签名，首次启动时若提示“已损坏”或“无法验证开发者”，属系统正常拦截。可任选以下方式处理：
  > 1. **系统设置**：前往 **系统设置 → 隐私与安全性**，在安全提示处点击 **仍要打开**。
  > 2. **终端修复**：打开终端执行以下命令（输入密码时无回显，输入后回车）：
  >    ```bash
  >    sudo xattr -cr /Applications/FinchMark.app
  >    ```

详细使用说明（如 `.mdz` 打包、Stack 清单、RTL 支持、快捷键等）请查看应用内 **功能指南**。

## 隐私与安全

FinchMark 遵循 local-first 和 privacy-first 设计理念：无遥测、无行为追踪，缓存与会话状态仅保存在本地并采用 AES-256-GCM 加密。

## 关于项目

* **开发者**：MaleyGoz
* **技术栈**：TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown
* **项目地址**：[https://github.com/MaleyGoz/FinchMark](https://github.com/MaleyGoz/FinchMark)
* **开源协议**：MIT
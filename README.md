<p align="center">
  <img src="./README.assets/logo.png" alt="FinchMark Logo" width="96" />
</p>

<h1 align="center">FinchMark</h1>

<p align="center">
  <strong>Cross-Platform Markdown Editor — Richer than Notepad, simpler than Word — just right.</strong>
</p>

<p align="center">
  <a href="./README.md">English</a> · <a href="./README.zh-CN.md">简体中文</a> · <a href="https://github.com/MaleyGoz/FinchMark/releases/latest">Download</a>
</p>

<p align="center">
  <img src="./README.assets/Demo/Demo.gif" alt="FinchMark Demo" width="800" />
</p>

<p align="center">
  <img src="./README.assets/screenshot-win-en-US.png" alt="FinchMark Windows Preview" width="800" />
  <br />
  <sub>Windows UI Preview</sub>
</p>

<p align="center">
  <img src="./README.assets/screenshot-mac-en-US.png" alt="FinchMark macOS Preview" width="800" />
  <br />
  <sub>macOS UI Preview</sub>
</p>

---

## Why It Exists

There are already many excellent Markdown editors — Typora, MarkText, Obsidian, and Notion — alongside mature office suites. Each has its own strengths, so there is no need to join the race just to build another “better Markdown editor.”

More than two decades after John Gruber introduced Markdown, it has become widely used in technical documentation, websites, knowledge bases, and AI workflows. Yet one problem remains: it still has a learning curve for everyday users.

`**Bold**`, `# Heading`, `> Blockquote` — these symbols form the syntax of Markdown, but they can also get in the way for many people. What is truly missing is a versatile, easy-to-use editor designed for both everyday and power users.

The answer is simple: **less syntax, more writing.**

So I built a clean visual interface where beginners can start writing right away. For power users, full keyboard shortcuts, Markdown syntax input, and a source mode keep everything fast.

> The overriding design goal for Markdown’s formatting syntax is to make it as readable as possible.
> — John Gruber

FinchMark carries this vision forward — making Markdown just as easy to write.

## Key Features

* **Rich Editing Experience**: Toolbar, floating selection toolbar, keyboard shortcuts, smart emoji suggestions, multi-format copy & paste
* **Flexible Editing Modes**: Outline view, directory tree, read-only mode, focus mode, typewriter mode, source editing mode
* **Efficient Tab Management**: Multiple tabs, drag-and-drop to open, multi-selection, range selection, drag-and-drop reordering
* **Security & Session Recovery**: Local AES-256-GCM encrypted cache, automatic recovery after crashes or power loss, file conflict prompts
* **Image & Document Formats**: HEIF, AVIF, and JXL image rendering with RAW preview, `.mdz` packaging, PDF and HTML export
* **Stack List**: LIFO to-do list for dev notes and ongoing tasks

## Download & Usage

Head to [Releases](https://github.com/MaleyGoz/FinchMark/releases) to download the installer for your platform.

### Installation

- **Windows**: Download the `.exe` or `.msi` installer and double-click to complete installation.
- **macOS**: Download the `.dmg` file, open it, and drag **FinchMark** into the `Applications` folder.
  > **First-launch note**: This project is not currently signed with an Apple Developer certificate. If macOS reports that the app is damaged or cannot verify the developer on first launch, that is a standard security block. Use either option below:
  > 1. **System Settings**: Go to **System Settings → Privacy & Security**, then click **Open Anyway** next to the security prompt.
  > 2. **Terminal fix**: Open Terminal and run the following command (input is hidden while typing your password; press Enter to confirm):
  >    ```bash
  >    sudo xattr -cr /Applications/FinchMark.app
  >    ```

For detailed usage notes (such as `.mdz` packaging, Stack lists, RTL support, and shortcuts), see the in-app **Feature Guide**.

## Privacy & Security

FinchMark follows a local-first, privacy-first design philosophy: no telemetry, no behavioral tracking, and local cache/session storage protected with AES-256-GCM encryption.

## About

* **Developer**: MaleyGoz
* **Tech Stack**: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown
* **Project URL**: [https://github.com/MaleyGoz/FinchMark](https://github.com/MaleyGoz/FinchMark)
* **License**: MIT
// src/locales/en-US.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "Menu",
        save: "Save",
        undo: "Undo",
        redo: "Redo",
        search: "Search",
        newTab: "New Tab",
        newTabName: "Untitled",
        closeTab: "Close Tab",
        closeOtherTabs: "Close Other Tabs",
        closeTabsToRight: "Close Tabs to the Right",
        closeAllTabs: "Close All Tabs",
        restoreClosedTab: "Reopen Closed Tab",
        openContainingFolder: "Open File Location",
        rename: "Rename",
        quickActionsTitle: "Show Quick Actions",

    },
    menu: {
        new: "New",
        open: "Open",
        recent: "Recent",
        save: "Save",
        saveAs: "Save As",
        exportPdf: "Export as PDF",
        exportHtml: "Export as HTML",
        settings: "Settings",
        help: "Help",
        about: "About FinchMark",

        // recent
        recentEmpty: "No recent files",
        recordHistory: "Record History",
        clearHistory: "Clear History",

        macOSMenu: {
            file: "File",
            edit: "Edit",
            window: "Window",
            minimize: "Minimize",
            zoom: "Zoom",
            closeWindow: "Close Window",
            hide: "Hide",
            hideOthers: "Hide Others",
            showAll: "Show All",
            quit: "Quit",
        },
    },

    settings: {
        // Navigation groups
        groupSettings: "Settings",
        groupHelp: "Help",
        groupAbout: "About FinchMark",

        // Settings
        language: "Language",
        appearance: "Appearance",
        topbar: "Topbar",
        toolbar: "Toolbar",

        // Help
        shortcuts: "Keyboard Shortcuts",
        guide: "Feature Guide",

        // About
        introduction: "Introduction",
        privacy: "Privacy & Security",
        licenses: "Licenses",
        updates: "Check for Updates",

        // Appearance
        light: "Light",
        dark: "Dark",
        system: "System",
        editorBackground: "Editor Background",
        customColors: "Custom Colors",
        markdownBackground: "Document Area",
        canvasBackground: "Canvas Area",
        resetAppearance: "Reset to Default",
        presets: {
            classic: "Classic Paper",
            warm: "Warm Reading",
            minimal: "Minimal Seamless",
            cool: "Cool Blue Gray",
            graphite: "Classic Graphite",
            midnight: "Midnight Blue",
            warmDark: "Warm Charcoal",
            immersive: "Immersive Dark"
        },

        // Shortcuts
        shortcutsPanel: {
            categoryFileAndTabs: "File & Tabs",
            categoryView: "View",
            categoryGeneralEdit: "General Editing",
            categoryTextFormat: "Text Formatting",
            categoryInsertElements: "Insert Elements",
            categoryTable: "Table Operations",
            categoryOther: "Other",
            switchNextTab: "Switch to Next Tab",
            headings: "Headings H1 / H2 / H3 / H4",
            tableHint: "Active when cursor is inside a table",
            quitApp: "Quit Application",
            closeOverlay: "Close Find / Menu / Edit Popover",
        },

        // Feature Guide
        guidePanel: {
            title: "Feature Guide",
            subtitle: "A quick overview of FinchMark's core workflows, format strategies, and extensions.",
            dualModeTitle: "Dual-Mode Editing",
            dualModeDesc: "Switch seamlessly between visual (WYSIWYG) and source code modes via shortcuts or the </> button in the bottom bar. The visual interface hides all Markdown syntax symbols—even on the active line—while letting experienced users type Markdown syntax for instant rendering or use the toolbar and shortcuts. Source mode offers full text control.",
            formatsTitle: ".md & .mdz Formats",
            formatsDesc: "In FinchMark, .mdz uses a bundled document-and-assets definition—essentially a ZIP archive containing the .md file and its sibling \"document-name.assets\" image folder, openable with any archive tool. Saving routes by content: documents without images default to .md, while unnamed documents with images default to .mdz (you can also switch to .md manually).",
            imagesDesc: "Insert images via drag-and-drop, the toolbar button, keyboard shortcuts, or direct clipboard paste. Beyond native rendering for standard formats, AVIF, HEIF/HEIC, and JXL are supported (native decoding first with automatic transcode caching on fallback), along with preview and conversion for large files from select camera RAW formats.\n\nIn .md mode, existing image folders (such as in a GitHub README) are reused; otherwise images are saved to a sibling \"document-name.assets\" folder by default. Conversion and compression preserve originals, never overwrite existing assets, auto-rename duplicates, and isolate errors so a single bad image never blocks the document.",
            clipboardTitle: "Copy & Paste",
            clipboardDesc: "Copying writes text/plain, text/html, and text/markdown simultaneously so the target app picks what it needs: plain-text targets (Notepad, chat boxes) strip extra formatting marks while keeping lists, checkboxes, quotes, code fences, and image links; rich-text editors (Word, Notion) keep semantic formatting. Pasting is just as compatible: content copied from other editors or browsers, or pasted directly as Markdown source, keeps its formatting or is converted into Markdown structure.",
            stackListTitle: "Stack List",
            stackListDesc: "A LIFO to-do list for dev notes and ongoing tasks using (stack) / (stack:x) markers rendered as clickable badges. Pressing Enter inserts a new item above (splitting mid-line carries trailing text up); pressing Enter on an empty item, using the shortcut, or clicking normal content below exits the list. Markers inside code blocks, blockquotes, tables, math blocks, Mermaid, headings, or wrapped in inline code are ignored.",
            emojiTitle: "Smart Emoji",
            emojiDesc: "Open with Ctrl + E or the Emoji button on the right side of the toolbar. Offers context-aware suggestions based on your selection or nearby text, plus keyword search and category browsing for quick insertion.",
            extensionsTitle: "Markdown Syntax & Extensions",
            extensionsDesc: "Uses a permissive rendering layer supporting LaTeX math, Mermaid diagrams, tables, GitHub Alerts, footnotes, and controlled HTML extensions (kbd, br, sub, sup, ins, del, s, u, mark, details/summary, controlled img, and lightweight div/span). Invalid or unsafe markup stays intact as plain text without crashing, swallowing content, or disrupting math and document layout.",
            exportPrintTitle: "Export & Print",
            exportPrintDesc: "PDF and HTML exports always use a light background for consistent sharing and printing (dark mode is strictly a UI setting). To avoid inconsistent native printing across platforms, FinchMark has no built-in print dialog; Ctrl/Cmd+P exports directly to PDF so you can print from any PDF viewer.",
            tabsTitle: "Tabs & Multi-Doc",
            tabsDesc: "Open multiple documents at once or drag files in to open them. Tabs support multi-select, range select, and drag reordering, with conflict prompts when external modifications collide to help prevent accidental overwrites.",
            rtlTitle: "RTL Text Support",
            rtlDesc: "Automatically detects right-to-left (RTL) content such as Arabic, Persian, and Hebrew, with no configuration required. Each paragraph, heading, list, blockquote, and table cell determines its direction independently and aligns right, so mixed-language content in the same document does not interfere with one another. The UI, menus, dialogs, and source code view always remain LTR, and machine content such as code, math, diagrams, and links will not be skewed by RTL context.",
        },

        // Software Introduction
        introductionContent: {
            heroTitle: "Cross-Platform Markdown Editor",
            heroSubtitle: "Richer than Notepad, simpler than Word — just right.",
            whyTitle: "Why It Exists",
            whyP1: "There are already many excellent Markdown editors — Typora, MarkText, Obsidian, and Notion — alongside mature office suites. Each has its own strengths, so there is no need to join the race just to build another “better Markdown editor.”",
            whyP2: "More than two decades after John Gruber introduced Markdown, it has become widely used in technical documentation, websites, knowledge bases, and AI workflows. Yet one problem remains: it still has a learning curve for everyday users.",
            whyP3: "**Bold**, # Heading, > Blockquote — these symbols form the syntax of Markdown, but they can also get in the way for many people. What is truly missing is a versatile, easy-to-use editor designed for both everyday and power users.",
            whyP4: "The answer is simple: less syntax, more writing.",
            whyP5: "So I built a clean visual interface where beginners can start writing right away. For power users, full keyboard shortcuts, Markdown syntax input, and a source mode keep everything fast.",
            whyQuote: "The overriding design goal for Markdown’s formatting syntax is to make it as readable as possible.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark carries this vision forward — making Markdown just as easy to write.",
            featuresTitle: "Key Features",
            feature1Title: "Rich Editing Experience",
            feature1Desc: "Toolbar, floating selection toolbar, keyboard shortcuts, smart emoji suggestions, multi-format copy & paste",
            feature2Title: "Flexible Editing Modes",
            feature2Desc: "Outline view, directory tree, read-only mode, focus mode, typewriter mode, source editing mode",
            feature3Title: "Efficient Tab Management",
            feature3Desc: "Multiple tabs, drag-and-drop to open, multi-selection, range selection, drag-and-drop reordering",
            feature4Title: "Security & Session Recovery",
            feature4Desc: "Local AES-256-GCM encrypted cache, automatic recovery after crashes or power loss, file conflict prompts",
            feature5Title: "Image & Document Formats",
            feature5Desc: "HEIF, AVIF, and JXL image rendering with RAW preview, .mdz packaging, PDF and HTML export",
            feature6Title: "Stack List",
            feature6Desc: "LIFO to-do list for dev notes and ongoing tasks",
            author: "Developer: MaleyGoz",
            techStack: "Tech Stack: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "Project URL: ",
        },

        // Check for Updates
        updatesPanel: {
            checkButton: "Check",
            checkingButton: "Checking…",
            retryButton: "Retry",
            downloadButton: "Download",
            checkingMessage: "Checking…",
            upToDateMessage: "Up to date",
            updateAvailableMessage: "New: {version}",
            checkFailedPrefix: "Failed",
            openReleasesLink: "Releases",
        },

        // Privacy & Security
        intro: "FinchMark adheres to a local-first and privacy-first design philosophy. Your data remains entirely under your control.",
        localTitle: "Local Storage & Encryption",
        localDesc: "All cached data, tab contents, session states, and settings are stored locally and secured with AES-256-GCM encryption.",
        telemetryTitle: "No Telemetry & Tracking",
        telemetryDesc: "We do not collect or upload your file contents, usage habits, or device information. There is no background telemetry or behavioral tracking.",
        networkTitle: "Network Connections",
        networkDesc: "Except for connecting to the GitHub API when checking for updates, and the possibility that remote resources in the document may generate network requests, this tool will not actively initiate any other network requests.",
        sessionTitle: "Session Recovery",
        sessionDesc: "Automatically encrypts and caches all open regular small file tabs, allowing you to restore your previous work session after unexpected exits or system interruptions.",
    },



    toolbar: {
        toolbarFloating: "Floating Toolbar",
        toolbarHidden: "Hide Toolbar",
        toolbarPinned: "Pin to Top",

        // Group entries
        pasteGroup: "Paste",
        formatGroup: "Formatting",
        headingGroup: "Headings",
        listGroup: "Lists",
        taskGroup: "Task Lists",
        quoteGroup: "Blockquotes",
        moreTools: "More",

        // Paste group
        paste: "Paste",
        pasteAsPlainText: "Paste as Plain Text",
        copy: "Copy",
        cut: "Cut",

        // Formatting group
        bold: "Bold",
        italic: "Italic",
        strikethrough: "Strikethrough",
        link: "Link",
        inlineCode: "Inline Code",
        clearFormatting: "Clear Formatting",

        // Heading group
        h1: "Heading 1",
        h2: "Heading 2",
        h3: "Heading 3",
        h4: "Heading 4",

        // List group
        unorderedList: "Bullet List",
        orderedList: "Ordered List",

        // Task list group
        taskList: "Task List",
        stackList: "Stack List",

        // Standalone buttons
        image: "Image",
        table: "Table",

        // More group
        blockquote: "Blockquote",
        codeBlock: "Code Block",
        inlineMath: "Inline Math",
        mathBlock: "Math Block",
        mermaid: "Mermaid Diagram",
        thematicBreak: "Horizontal Rule",

        // Emoji
        emojiPanel: "Emoji",
        insertEmoji: "Insert {emoji}"
    },

    editor: {
        welcomeTitle: "📝 Welcome to FinchMark",
        readOnlyModeToast: "Read-only mode is on. Editing is disabled. To edit, click the 🔒 button in the bottom-right corner.",
        focusModeToast: "Focus mode is on. To exit, click the 🎯 button in the bottom-right corner.",
        typewriterModeToast: "Typewriter mode is on. To exit, click the ⌨️ button in the bottom-right corner.",
        sourceCodeModeToast: "Source code mode is on. To exit, click the </> button in the bottom-right corner.",

        // Alerts
        note: "Note",
        tip: "Tip",
        important: "Important",
        caution: "Caution",
        warning: "Warning",

        // Find
        find: "Find",
        replace: "Replace",
        replaceAll: "Replace All",
        next: "Next Match",
        previous: "Previous Match",
        matchCase: "Match Case",
        matchWholeWord: "Match Whole Word",
        useRegularExpression: "Use Regular Expression",
        close: "Close",
        toggleReplace: "Toggle Replace",
        noResults: "No Results",
        searchResults: "Match Results: ",

        // Context Menu
        contextMenuUndo: "Undo",
        contextMenuRedo: "Redo",
        contextMenuCut: "Cut",
        contextMenuCopy: "Copy",
        contextMenuPaste: "Paste",
        contextMenuPasteAsPlainText: "Paste as Plain Text",
        contextMenuDelete: "Delete",
        contextMenuSelectAll: "Select All",

        // table
        tableGroupInsert: "Insert",
        tableGroupMove: "Move",
        tableGroupDelete: "Delete",
        tableAlignLeft: "Align Left",
        tableAlignCenter: "Align Center",
        tableAlignRight: "Align Right",
        tableInsertRowAbove: "Insert Row Above",
        tableInsertRowBelow: "Insert Row Below",
        tableInsertColumnLeft: "Insert Column Left",
        tableInsertColumnRight: "Insert Column Right",
        tableMoveRowUp: "Move Row Up",
        tableMoveRowDown: "Move Row Down",
        tableMoveColumnLeft: "Move Column Left",
        tableMoveColumnRight: "Move Column Right",
        tableDeleteRow: "Delete Row",
        tableDeleteColumn: "Delete Column",
        tableDeleteTable: "Delete Table",

        // Other
        inlineMathEmptyState: "LaTeX Formula",
        mathBlockEmptyState: "Click to edit LaTeX formula",
        inputLatex: "Input LaTeX formula",
        mermaidEmptyState: "Click to edit Mermaid diagram",
        inputMermaid: "Input Mermaid diagram code",
        imageCompatibilityRiskHover: "{ext} may have compatibility differences on some systems or views and fail to render properly",
        imageRawLargeFileHover: "{ext} is a camera RAW file (large file) and may load or preview slowly; consider converting to JPG/PNG/WebP or keeping width within {maxWidth}px",
        imageLargeFileHover: "Image size is about {size} (≥ 50MB); loading or scrolling may be slower",
        imageCaption: "Caption",
        imagePlaceholder: "Add a caption…",
        convertLinkToImage: "Convert to Image",
        imageRenderFailed: "{ext} image can't be displayed. Please convert it to JPG and insert it again.",
        specialImageMenu: {
            convertToJpg: "Convert to JPG",
            convertToPng: "Convert to PNG",
            compressImage: "Compress Image",
            convertAllFailed: "Convert All Failed Images",
            compressAll: "Compress All Images",
        },
        specialImageSavedToast: "Saved {fileName} and updated link (original kept)",
        specialImageNeedSavedDocToast: "Please save the document before converting or compressing images",
        specialImageActionFailedToast: "Image conversion or compression failed; original kept",
        specialImageBatchSummaryToast: "Done: {converted} converted, {skipped} skipped, {failed} failed",

        copied: "Copied",
        copy: "Copy",

        // URL
        displayText: "Display Text",
        URL: "URL",
    },

    modal: {
        okBtn: "OK",
        cancelBtn: "Cancel",
        shortcutHint: " + Enter to confirm",
        syntaxError: "Syntax error, please check and try again"
    },

    document: {
        closeUnsavedTitle: "Save changes to {name} before closing?",
        closeMissingTitle: "The original file {name} no longer exists. Would you like to save it as a new file before closing?",
        saveBtn: "Save",
        discardBtn: "Discard",

        externalModifiedTitle: "{name} has been modified externally. Reload from disk?",
        externalModifiedDesc: "The current document has unsaved changes. Reloading will overwrite the in-memory edits.",
        reloadBtn: "Reload",
        keepCurrentBtn: "Keep Current",
        conflictTooltip: "Modified externally on disk",

        saveFailedTitle: "Failed to save {name}. Save as?",
        saveAsBtn: "Save As",
        missingTooltip: "Original file missing or directory not found",

        openFailedTitle: "Failed to open {name}"
    },

    statusBar: {
        // Sidebar Tooltips
        editor: "Editor Mode",
        editorDescription: "Edit Markdown documents",
        notebook: "Notebook Mode",
        notebookDescription: "Organize and manage notes",
        outline: "Outline",
        folder: "Current Folder",

        // Word count / stats
        wordCountTitle: "Word Count",
        char: "character",
        chars: "characters",
        word: "word",
        words: "words",
        block: "block",
        blocks: "blocks",
        line: "line",
        lines: "lines",
        hour: "hour",
        hours: "hours",
        minute: "minute",
        minutes: "minutes",
        readingTime: "Estimated reading time",
        saved: "Saved",
        unsaved: "Unsaved",
        createdAt: "Created",
        modifiedAt: "Modified",
        notSaved: "Not saved yet",

        // 模式切换文案
        editMode: "Edit Mode",
        readOnlyMode: "Read-only",
        focusMode: "Focus Mode",
        typewriterMode: "Typewriter Mode",
        sourceMode: "Source Code",
        exitSourceMode: "Exit Source View",

        // Tooltip 提示文案
        tooltipLock: "Lock Document (Read-only)\nPrevent accidental edits for safe reading.",
        tooltipUnlock: "Unlock Document (Editable)\nRestore document to editable state.",
        tooltipFocusMode: "Focus Mode\nDim surrounding text and highlight current paragraph.",
        tooltipTypewriterMode: "Typewriter Mode\nKeep current typing line vertically centered on screen.",
        tooltipSourceEnter: "Source Code Mode\nView and edit raw Markdown syntax directly.",
        tooltipSourceExit: "Exit Source Mode\nClick to switch back to rich text view.",
        tooltipWordCount: "Word Count"
    },
    sidebar: {
        outline: "Outline",
        recent: "Recent",
        folder: "Folder",
        parentDirectory: "Parent Directory",
        emptyOutline: "No outline",
        noFolder: "Not saved",
    },

    emoji: {
        ui: {
            searchPlaceholder: "Search Emoji",
            recommended: "Recommended",
            recently: "Recent",
            noResults: "No matching Emoji",
            role: "Role",
        },
        role: {
            default: "General",
            technical: "Technology & Engineering",
            business: "Business & Management",
            marketing: "Marketing & Communications",
            education: "Education & Research",
            medical: "Medical & Healthcare",
        },
        roleDescription: {
            default: "For everyday notes, personal journals, lists, and general work",
            technical: "For developers, engineers, IT professionals, and technical researchers",
            business: "For project managers, business leaders, administrators, HR, finance, and legal professionals",
            marketing: "For marketers, sales professionals, brand strategists, content creators, and designers",
            education: "For students, teachers, trainers, academic researchers, and knowledge workers",
            medical: "For doctors, nurses, pharmacists, medical researchers, and healthcare professionals",
        },
        category: {
            status: "Status & Alerts",

            default: {
                documents: "Documents & Organization",
                tasks: "Tasks & Progress",
                schedule: "Time & Schedule",
                communication: "Communication & Collaboration",
                daily: "Daily Life",
                nature: "Nature & Travel",
                creativity: "Creativity & Hobbies",
            },
            technical: {
                development: "Development & Coding",
                devices: "Systems & Devices",
                engineering: "Engineering & Building",
                debugging: "Debugging & Troubleshooting",
                network: "Networking & Connectivity",
                security: "Security & Permissions",
                release: "Versions & Releases",
            },
            business: {
                projects: "Projects & Goals",
                meetings: "Meetings & Scheduling",
                documents: "Documents & Workflows",
                finance: "Finance & Budgeting",
                compliance: "Contracts & Compliance",
                team: "Teams & Human Resources",
                operations: "Operations & Logistics",
            },
            marketing: {
                branding: "Branding & Communications",
                design: "Creativity & Design",
                content: "Content & Writing",
                promotion: "Marketing & Promotion",
                sales: "Customers & Sales",
                analytics: "Analytics & Growth",
                media: "Photography & Media",
            },
            education: {
                learning: "Learning & Courses",
                teaching: "Teaching & Classrooms",
                knowledge: "Knowledge & Notes",
                research: "Research & Experiments",
                science: "Mathematics & Science",
                achievements: "Achievements & Assessment",
                thinking: "Thinking & Exploration",
            },
            medical: {
                diagnosis: "Diagnosis & Symptoms",
                treatment: "Medical Care & Treatment",
                medication: "Medication & Prescriptions",
                anatomy: "Human Body & Anatomy",
                examination: "Tests & Health Metrics",
                wellness: "Health & Wellness",
                protection: "Medical Research & Protection",
            },
        },
    },

    export: {
        exportHtmlSuccess: 'HTML exported',
        exportHtmlError: 'Failed to export HTML',
        exportHtmlNoDoc: 'No document open',
        exportHtmlEditorNotReady: 'Editor not ready — cannot export',
        exportHtmlPartialImageFailed: 'Exported, but {count} images failed to copy',
        exportHtmlDefaultTitle: 'Untitled Document',
        exportPDFSuccess: 'Exported PDF',
        exportPDFError: 'Failed to export PDF',
    },

    notebook: {
        collapseSidebar: "Collapse Sidebar",
        expandSidebar: "Expand Sidebar",
        newSection: "New Section",
        newSectionGroup: "New Section Group",
        newNotebook: "New Notebook",
        openNotebook: "Open Notebook",
        newPage: "New Page",
        sortNone: "None",
        sortAlphabetical: "Alphabetical",
        sortCreatedAt: "Date Created",
        sortUpdatedAt: "Date Modified",
    }
}
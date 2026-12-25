// src/locales/zh-CN.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "菜单",
        save: "保存",
        undo: "撤销",
        redo: "重做",
        search: "搜索",
        newTab: "新建标签",
        newTabName: "未命名",
        closeTab: "关闭标签",
        closeOtherTabs: "关闭其他标签",
        closeTabsToRight: "关闭右侧标签",
        closeAllTabs: "关闭全部标签",
        restoreClosedTab: "恢复已关闭标签",
        openContainingFolder: "打开所在文件夹",
        rename: "重命名",
        quickActionsTitle: "显示快捷功能",
    },
    menu: {
        new: "新建",
        open: "打开",
        recent: "最近文件",
        save: "保存",
        saveAs: "另存为",
        exportPdf: "导出为 PDF",
        exportHtml: "导出为 HTML",
        settings: "设置",
        help: "帮助",
        about: "关于 FinchMark",

        // 最近文件
        recentEmpty: "暂无最近文件",
        recordHistory: "记录历史",
        clearHistory: "清除历史",

        macOSMenu: {
            file: "文件",
            edit: "编辑",
            window: "窗口",
            minimize: "最小化",
            zoom: "缩放",
            closeWindow: "关闭窗口",
            hide: "隐藏",
            hideOthers: "隐藏其他",
            showAll: "全部显示",
            quit: "退出",
        },
    },

    settings: {
        // 导航分组
        groupSettings: "设置",
        groupHelp: "帮助",
        groupAbout: "关于 FinchMark",

        // 设置
        language: "语言",
        appearance: "外观",
        topbar: "顶部栏",
        toolbar: "工具栏",

        // 帮助
        shortcuts: "快捷键",
        guide: "功能说明",

        // 关于
        introduction: "软件介绍",
        privacy: "隐私与安全",
        licenses: "开源协议",
        updates: "检查更新",

        // 外观主题
        light: "浅色",
        dark: "深色",
        system: "跟随系统",
        editorBackground: "编辑区背景",
        customColors: "自定义颜色",
        markdownBackground: "正文版心",
        canvasBackground: "外围画布",
        resetAppearance: "恢复默认",
        presets: {
            classic: "经典清爽纸感",
            warm: "暖调护眼书卷",
            minimal: "极简无界一体化",
            cool: "清冷科技灰蓝",
            graphite: "经典石墨层次",
            midnight: "午夜静谧深蓝",
            warmDark: "暖炭夜间阅读",
            immersive: "低反差沉浸暗色",
        },

        // 快捷键
        shortcutsPanel: {
            categoryFileAndTabs: "文件与标签",
            categoryView: "视图",
            categoryGeneralEdit: "通用编辑",
            categoryTextFormat: "文本格式",
            categoryInsertElements: "插入元素",
            categoryTable: "表格操作",
            categoryOther: "其他",
            switchNextTab: "切换到下一个标签",
            headings: "标题 H1 / H2 / H3 / H4",
            tableHint: "光标位于表格内时生效",
            quitApp: "关闭软件",
            closeOverlay: "关闭查找框 / 关闭菜单 / 取消编辑浮层",
        },

        // 功能指南
        guidePanel: {
            title: "功能说明",
            subtitle: "快速了解 FinchMark 的核心工作流、格式策略与扩展能力。",
            dualModeTitle: "双模式编辑",
            dualModeDesc: "支持可视化（所见即所得）与源代码双模式切换，可通过快捷键或底部栏 </> 按钮随时切入；可视化界面全程隐藏 Markdown 语法符号（光标所在行也不暴露），既可通过工具栏插入修改，也支持老手直接输入 Markdown 语法即时渲染；源码模式则提供完整文本掌控。",
            formatsTitle: ".md 与 .mdz 格式",
            formatsDesc: "FinchMark 中的 .mdz 采用文档与资源打包定义，本质为 .md 文档与同级“文档名.assets”图片目录的 ZIP 压缩包，任意压缩工具均可打开。保存规则按内容分流：不含图片的文档默认存为 .md，含图片的未命名文档默认存为 .mdz（也可手动切换为 .md）。",
            imagesTitle: "图片处理",
            imagesDesc: "支持拖拽插入、工具栏按钮、快捷键以及剪贴板直接粘贴插入。除常规格式原生直出外，还支持 AVIF、HEIF/HEIC、JXL 等格式（优先原生渲染、失败自动转码缓存），以及部分相机 RAW 大文件预览与转换。\n\n.md 模式下若已有图片目录（如 GitHub README）则沿用原目录，否则默认保存到同级“文档名.assets”；转换与压缩默认保留原图、不覆盖已有资产、重名自动避让，且单图异常不阻塞整篇。",
            clipboardTitle: "复制与粘贴",
            clipboardDesc: "复制时同时写入 text/plain、text/html、text/markdown 三种格式，由目标软件按需取用：纯文本场景（记事本、聊天框）去掉多余格式符号，但保留列表、勾选、引用、代码围栏、图片链接等必要结构；富文本编辑器（Word、Notion）保留语义排版。粘贴时同样兼容：从其他编辑器或浏览器复制、直接贴入 Markdown 源码，格式会保留，或转换为 Markdown 结构。",
            stackListTitle: "Stack 清单",
            stackListDesc: "面向开发备忘与持续任务的 LIFO 待办清单，使用 (stack) / (stack:x) 标记并渲染为可点击徽章；在当前项按回车会向上新建条目（行中拆分带入后文），空项回车、快捷键或点击下方普通区域可退出；代码块、引用、表格、公式、Mermaid、标题及反引号包裹的行首前缀均不识别。",
            emojiTitle: "智能 Emoji",
            emojiDesc: "通过 Ctrl + E 或工具栏右侧 Emoji 按钮唤起，支持结合选区或光标附近上下文智能推荐，并提供关键词搜索与分类浏览，方便快速插入。",
            extensionsTitle: "Markdown 语法与扩展",
            extensionsDesc: "渲染层采用宽进兼容策略，支持 LaTeX 数学公式、Mermaid 流程图、表格、GitHub Alerts、脚注及受控 HTML 扩展（kbd、br、sub、sup、ins、del、s、u、mark、details/summary、受控 img 与轻量 div/span）；非法或危险标记原样保留为纯文本，不崩溃、不吞噬内容，也不干扰公式与整体排版。",
            exportPrintTitle: "导出与打印",
            exportPrintDesc: "导出 PDF 与 HTML 始终采用浅色背景，确保分享与打印效果一致（深色模式仅属于软件界面）。为避免跨平台原生打印体验不一，FinchMark 未内置打印功能；按 Ctrl/Cmd+P 将直接导出 PDF，您可通过任意 PDF 阅读器完成打印。",
            tabsTitle: "标签与多文档",
            tabsDesc: "支持同时打开多个文档，可从外部拖入文件直接打开；标签支持多选、连选与拖拽排序。当外部修改引发文件冲突时会弹窗提示，降低误覆盖风险。",
            rtlTitle: "RTL 文本支持",
            rtlDesc: "自动识别阿拉伯语、波斯语、希伯来语等从右到左（RTL）内容，无需任何设置。每个段落、标题、列表、引用与表格单元格均独立判定方向并右起显示，同一文档内多语言混排互不影响。界面、菜单、弹窗与源码视图始终保持 LTR，代码、公式、图表与链接等机器内容不会被 RTL 上下文带偏。",
        },

        // 软件介绍
        introductionContent: {
            heroTitle: "跨平台 Markdown 编辑器",
            heroSubtitle: "比记事本丰富，比 Word 简单，恰到好处。",
            whyTitle: "为什么存在",
            whyP1: "市面上已经有很多优秀的 Markdown 编辑器——Typora、MarkText、Obsidian、Notion 等，以及成熟的 Office 办公生态。它们各有所长，没有必要仅仅为了开发一款“更好的 Markdown 编辑器”而加入这场竞争。",
            whyP2: "但距离 John Gruber 提出 Markdown 已经二十多年，它早已广泛应用于技术文档、网页、知识库和 AI 工作流等领域，却依然面临一个问题：对于普通用户来说，仍然有一定的使用门槛。",
            whyP3: "**加粗**、# 标题、> 引用，这些符号构成了它的语法体系，也成为许多人使用它的门槛。真正缺少的，是一个足够通用、简单易用，同时兼顾普通用户与专业用户的编辑器。",
            whyP4: "于是，答案变得清晰：让符号隐于无形，让内容表达回归直觉。",
            whyP5: "为此，我设计了直观易用的可视化编辑界面，让初学者也能轻松上手。同时，丰富的快捷键、标记语法输入与源码编辑模式，让熟练用户也能高效编辑。",
            whyQuote: "Markdown 格式语法的首要设计目标，是尽可能做到易读。",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark 希望延续这份初衷，让 Markdown 更易编辑。",
            featuresTitle: "产品特色",
            feature1Title: "丰富的编辑体验",
            feature1Desc: "工具栏、选区快捷工具栏、快捷键、智能 Emoji 推荐、多格式复制粘贴",
            feature2Title: "灵活的编辑模式",
            feature2Desc: "大纲视图、当前目录、只读模式、专注模式、打字机模式、源码编辑模式",
            feature3Title: "高效的标签管理",
            feature3Desc: "多标签、拖拽打开、多选、连续选择、拖拽排序",
            feature4Title: "安全与会话恢复",
            feature4Desc: "本地 AES-256-GCM 加密缓存，崩溃断电自动恢复，文件冲突弹窗提示",
            feature5Title: "图片与文档格式",
            feature5Desc: "HEIF、AVIF、JXL 图片渲染与 RAW 预览，.mdz 打包，PDF 与 HTML 导出",
            feature6Title: "Stack 清单",
            feature6Desc: "LIFO 待办清单，用于开发备忘和持续任务",
            author: "开发者：MaleyGoz",
            techStack: "技术栈：TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "项目地址：",
        },

        // 检查更新
        updatesPanel: {
            checkButton: "检查更新",
            checkingButton: "检查中…",
            retryButton: "重试",
            downloadButton: "前往下载",
            checkingMessage: "正在检查更新…",
            upToDateMessage: "已是最新版本",
            updateAvailableMessage: "发现新版本 {version}",
            checkFailedPrefix: "检查失败",
            openReleasesLink: "打开发布页",
        },

        // 隐私与安全
        intro: "FinchMark 坚持本地存储、隐私优先的设计理念，你的数据始终由自己掌控。",
        localTitle: "本地存储与加密",
        localDesc: "所有缓存数据、标签内容、会话状态及软件设置均存储于本地，并采用 AES-256-GCM 加密保护。",
        telemetryTitle: "无遥测与追踪",
        telemetryDesc: "不收集、不上传用户文件内容、使用习惯或设备信息，不包含后台遥测及行为追踪。",
        networkTitle: "网络连接",
        networkDesc: "除了在检查更新时需连接 GitHub API，以及文档中的远程资源可能产生网络请求外，本工具不会主动发起任何其他网络请求。",
        sessionTitle: "会话恢复",
        sessionDesc: "自动加密缓存所有打开的普通小文件标签，异常退出或系统意外中断后，可恢复此前的工作会话。",
    },

    toolbar: {
        toolbarFloating: "悬浮工具栏",
        toolbarHidden: "隐藏工具栏",
        toolbarPinned: "固定到顶部",

        // 分组入口
        pasteGroup: "粘贴",
        formatGroup: "格式",
        headingGroup: "标题",
        listGroup: "列表",
        taskGroup: "清单",
        quoteGroup: "引用",
        moreTools: "更多",

        // 粘贴分组
        paste: "粘贴",
        pasteAsPlainText: "粘贴为纯文本",
        copy: "复制",
        cut: "剪切",

        // 格式分组
        bold: "加粗",
        italic: "斜体",
        strikethrough: "删除线",
        link: "超链接",
        inlineCode: "行内代码",
        clearFormatting: "清除格式",

        // 标题分组
        h1: "一级标题",
        h2: "二级标题",
        h3: "三级标题",
        h4: "四级标题",

        // 列表分组
        unorderedList: "无序列表",
        orderedList: "有序列表",

        // 清单分组
        taskList: "任务清单",
        stackList: "Stack 清单",

        // 独立按钮
        image: "图片",
        table: "表格",

        // 更多分组
        blockquote: "引用块",
        codeBlock: "代码块",
        inlineMath: "行内公式",
        mathBlock: "公式块",
        mermaid: "流程图",
        thematicBreak: "水平分割线",

        // Emoji
        emojiPanel: "表情",
        insertEmoji: "插入 {emoji}"
    },

    editor: {
        welcomeTitle: "📝 欢迎使用 FinchMark",
        readOnlyModeToast: "当前为只读模式，无法编辑；如需编辑，请点击右下角的 🔒 按钮。",
        focusModeToast: "当前为专注模式，如需退出，请点击右下角的 🎯 按钮。",
        typewriterModeToast: "当前为打字机模式，如需退出，请点击右下角的 ⌨️ 按钮。",
        sourceCodeModeToast: "当前为源代码模式，如需退出，请点击右下角的 </> 按钮。",

        // Alerts
        note: "提醒",
        tip: "建议",
        important: "重要",
        caution: "注意",
        warning: "警告",

        // Find
        find: "查找",
        replace: "替换",
        replaceAll: "全部替换",
        next: "下一个匹配项",
        previous: "上一个匹配项",
        matchCase: "区分大小写",
        matchWholeWord: "全字匹配",
        useRegularExpression: "使用正则表达式",
        close: "关闭",
        toggleReplace: "切换替换",
        noResults: "无结果",
        searchResults: "匹配结果: ",

        // 编辑区右键菜单
        contextMenuUndo: "撤销",
        contextMenuRedo: "重做",
        contextMenuCut: "剪切",
        contextMenuCopy: "复制",
        contextMenuPaste: "粘贴",
        contextMenuPasteAsPlainText: "粘贴为纯文本",
        contextMenuDelete: "删除",
        contextMenuSelectAll: "全选",

        // 表格
        tableGroupInsert: "插入",
        tableGroupMove: "移动",
        tableGroupDelete: "删除",
        tableAlignLeft: "左对齐",
        tableAlignCenter: "居中",
        tableAlignRight: "右对齐",
        tableInsertRowAbove: "上方插入行",
        tableInsertRowBelow: "下方插入行",
        tableInsertColumnLeft: "左侧插入列",
        tableInsertColumnRight: "右侧插入列",
        tableMoveRowUp: "上移该行",
        tableMoveRowDown: "下移该行",
        tableMoveColumnLeft: "左移该列",
        tableMoveColumnRight: "右移该列",
        tableDeleteRow: "删除行",
        tableDeleteColumn: "删除列",
        tableDeleteTable: "删除表格",

        // 其它
        inlineMathEmptyState: "LaTeX 公式",
        mathBlockEmptyState: "点击编辑 LaTeX 公式",
        inputLatex: "输入 LaTeX 公式",
        mermaidEmptyState: "点击编辑 Mermaid 图",
        inputMermaid: "输入 Mermaid 代码",
        imageCompatibilityRiskHover: "{ext} 格式在部分系统或视图下可能存在兼容性差异，无法正常显示",
        imageRawLargeFileHover: "{ext} 为相机 RAW 大文件，加载或预览可能较慢；建议转换为 JPG/PNG/WebP 或将宽度控制在 {maxWidth}px 以内",
        imageLargeFileHover: "图片体积约 {size}（≥ 50MB），加载或滚动时可能稍慢",
        imageCaption: "图注",
        imagePlaceholder: "添加图注…",
        convertLinkToImage: "转为图片",
        imageRenderFailed: "{ext} 图片无法显示，请转换成 JPG 后重新插入",
        specialImageMenu: {
            convertToJpg: "转换为 JPG",
            convertToPng: "转换为 PNG",
            compressImage: "压缩图片",
            convertAllFailed: "转换所有异常图片",
            compressAll: "压缩所有图片",
        },
        specialImageSavedToast: "已生成 {fileName} 并更新引用（保留原图）",
        specialImageNeedSavedDocToast: "请先保存当前文档后再执行转换或压缩",
        specialImageActionFailedToast: "图片转换或压缩失败，已保留原图",
        specialImageBatchSummaryToast: "处理完成：成功 {converted} 张，跳过 {skipped} 张，失败 {failed} 张",

        copied: "已复制",
        copy: "复制",

        // 超链接
        displayText: "显示文本",
        URL: "链接地址",
    },

    modal: {
        okBtn: "确定",
        cancelBtn: "取消",
        shortcutHint: " + Enter 确定",
        syntaxError: "语法错误，请检查后重试",
    },

    document: {
        closeUnsavedTitle: "关闭前是否保存 {name} 更改？",
        closeMissingTitle: "{name}原文件已不存在，是否另存为后关闭？",
        saveBtn: "保存",
        discardBtn: "丢弃",

        externalModifiedTitle: "{name} 已被外部程序修改，是否重新加载磁盘版本？",
        externalModifiedDesc: "当前文档存在未保存更改，重新加载会覆盖内存中的编辑内容。",
        reloadBtn: "重新加载",
        keepCurrentBtn: "保留当前修改",
        conflictTooltip: "已被外部程序修改",

        saveFailedTitle: "{name} 保存失败，是否另存为？",
        saveAsBtn: "另存为",
        missingTooltip: "原文件或目录不存在",

        openFailedTitle: "打开文件{name}失败"
    },

    statusBar: {
        // 侧边栏 Tooltip
        editor: "编辑器模式",
        editorDescription: "Markdown 文档编辑",
        notebook: "笔记本模式",
        notebookDescription: "组织和管理笔记",
        outline: "大纲",
        folder: "当前目录",

        // 字符统计
        wordCountTitle: "字数统计",
        char: "字符",
        chars: "字符",
        word: "字",
        words: "字",
        block: "块",
        blocks: "块",
        line: "行",
        lines: "行",
        hour: "小时",
        hours: "小时",
        minute: "分钟",
        minutes: "分钟",
        readingTime: "预计阅读时间",
        saved: "已保存",
        unsaved: "未保存",
        createdAt: "创建时间",
        modifiedAt: "修改时间",
        notSaved: "尚未保存",

        // 模式切换文案
        editMode: "编辑模式",
        readOnlyMode: "只读模式",
        focusMode: "专注模式",
        typewriterMode: "打字机模式",
        sourceMode: "源代码",
        exitSourceMode: "退出源码视图",

        // Tooltip 提示文案
        tooltipLock: "锁定文档（只读模式）\n防止意外修改，适合安全阅读与校对",
        tooltipUnlock: "解除锁定（编辑模式）\n当前可自由输入和修改文档内容",
        tooltipFocusMode: "专注模式\n暗化周边区域，仅高亮当前段落，减少视觉干扰",
        tooltipTypewriterMode: "打字机模式\n输入时当前行始终保持在屏幕正中央，无需频繁上下看",
        tooltipSourceEnter: "源代码模式\n查看并直接编辑原始 Markdown 标记语言",
        tooltipSourceExit: "退出源码模式\n点击切回所见即所得富文本视图",
        tooltipWordCount: "字数统计"
    },
    sidebar: {
        outline: "大纲",
        recent: "最近",
        folder: "文件夹",
        parentDirectory: "返回上级目录",
        emptyOutline: "暂无大纲",
        noFolder: "未保存",
    },

    emoji: {
        ui: {
            searchPlaceholder: "搜索 Emoji",
            recommended: "推荐",
            recently: "最近使用",
            noResults: "未找到相关 Emoji",
            role: "角色",
        },
        role: {
            default: "默认",
            technical: "技术与研发",
            business: "商务与管理",
            marketing: "市场与传播",
            education: "教育与研究",
            medical: "医疗与健康",
        },
        roleDescription: {
            default: "适合日常记录、个人笔记、生活清单与轻量工作",
            technical: "适合程序员、工程师、IT 运维与技术研发人员",
            business: "适合项目管理、企业管理、行政、人事、财务与法务人员",
            marketing: "适合市场营销、销售、品牌推广、内容创作与设计人员",
            education: "适合学生、教师、培训人员、学术研究人员与知识整理者",
            medical: "适合医生、护士、药师、医学研究人员与健康管理人员",
        },
        category: {
            status: "状态与提示",

            default: {
                documents: "文档与整理",
                tasks: "任务与进度",
                schedule: "时间与日程",
                communication: "沟通与协作",
                daily: "生活与日常",
                nature: "自然与出行",
                creativity: "创意与兴趣",
            },
            technical: {
                development: "开发与代码",
                devices: "系统与设备",
                engineering: "工程与构建",
                debugging: "调试与故障",
                network: "网络与连接",
                security: "安全与权限",
                release: "版本与发布",
            },
            business: {
                projects: "项目与目标",
                meetings: "会议与日程",
                documents: "文档与流程",
                finance: "财务与预算",
                compliance: "合同与合规",
                team: "团队与人事",
                operations: "运营与物流",
            },
            marketing: {
                branding: "品牌与传播",
                design: "创意与设计",
                content: "内容与写作",
                promotion: "营销与推广",
                sales: "客户与销售",
                analytics: "数据与增长",
                media: "影像与媒体",
            },
            education: {
                learning: "学习与课程",
                teaching: "教学与课堂",
                knowledge: "知识与笔记",
                research: "研究与实验",
                science: "数学与科学",
                achievements: "成果与评估",
                thinking: "思考与探索",
            },
            medical: {
                diagnosis: "诊断与症状",
                treatment: "医疗与诊疗",
                medication: "药物与用药",
                anatomy: "人体与器官",
                examination: "检查与指标",
                wellness: "健康与生活",
                protection: "医学研究与防护",
            },
        },
    },

    export: {
        exportHtmlSuccess: '已导出 HTML',
        exportHtmlError: '导出 HTML 失败',
        exportHtmlNoDoc: '当前没有打开的文档',
        exportHtmlEditorNotReady: '编辑器未就绪，无法导出',
        exportHtmlPartialImageFailed: '导出成功，但有 {count} 张图片复制失败',
        exportHtmlDefaultTitle: '未命名文档',
        exportPDFSuccess: '已导出 PDF',
        exportPDFError: '导出 PDF 失败',
    },

    notebook: {
        collapseSidebar: "折叠侧边栏",
        expandSidebar: "展开侧边栏",
        newSection: "新建分区",
        newSectionGroup: "新建分区组",
        newNotebook: "新建笔记本",
        openNotebook: "打开笔记本",
        newPage: "添加页",
        sortNone: "无",
        sortAlphabetical: "按字母排序",
        sortCreatedAt: "创建日期",
        sortUpdatedAt: "修改日期",
    }
}


// src/locales/zh-TW.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "選單",
        save: "儲存",
        undo: "復原",
        redo: "重做",
        search: "搜尋",
        newTab: "新增分頁",
        newTabName: "未命名",
        closeTab: "關閉分頁",
        closeOtherTabs: "關閉其他分頁",
        closeTabsToRight: "關閉右側分頁",
        closeAllTabs: "關閉所有分頁",
        restoreClosedTab: "重新開啟已關閉的分頁",
        openContainingFolder: "開啟所在資料夾",
        rename: "重新命名",
        quickActionsTitle: "顯示快速動作",
    },
    menu: {
        new: "新增",
        open: "開啟",
        recent: "最近檔案",
        save: "儲存",
        saveAs: "另存新檔",
        exportPdf: "匯出為 PDF",
        exportHtml: "匯出為 HTML",
        settings: "設定",
        help: "說明",
        about: "關於 FinchMark",

        // 最近檔案
        recentEmpty: "沒有最近的檔案",
        recordHistory: "記錄歷史紀錄",
        clearHistory: "清除歷史紀錄",

        macOSMenu: {
            file: "檔案",
            edit: "編輯",
            window: "視窗",
            minimize: "最小化",
            zoom: "縮放",
            closeWindow: "關閉視窗",
            hide: "隱藏",
            hideOthers: "隱藏其他",
            showAll: "全部顯示",
            quit: "結束",
        },
    },

    settings: {
        // 導覽群組
        groupSettings: "設定",
        groupHelp: "說明",
        groupAbout: "關於 FinchMark",

        // 設定
        language: "語言",
        appearance: "外觀",
        topbar: "頂部列",
        toolbar: "工具列",

        // 說明
        shortcuts: "鍵盤快速鍵",
        guide: "功能指南",

        // 關於
        introduction: "軟體介紹",
        privacy: "隱私與安全性",
        licenses: "授權條款",
        updates: "檢查更新",

        // 外觀主題
        light: "淺色",
        dark: "深色",
        system: "跟隨系統",
        editorBackground: "編輯區背景",
        customColors: "自訂色彩",
        markdownBackground: "文件區域",
        canvasBackground: "畫布區域",
        resetAppearance: "重設為預設值",
        presets: {
            classic: "經典紙感",
            warm: "暖調護眼",
            minimal: "極簡無縫",
            cool: "冷冽藍灰",
            graphite: "經典石墨",
            midnight: "午夜深藍",
            warmDark: "暖炭暗色",
            immersive: "沉浸暗色",
        },

        // 快速鍵
        shortcutsPanel: {
            categoryFileAndTabs: "檔案與分頁",
            categoryView: "檢視",
            categoryGeneralEdit: "一般編輯",
            categoryTextFormat: "文字格式",
            categoryInsertElements: "插入元素",
            categoryTable: "表格操作",
            categoryOther: "其他",
            switchNextTab: "切換至下一個分頁",
            headings: "標題 H1 / H2 / H3 / H4",
            tableHint: "游標位於表格內時生效",
            quitApp: "結束應用程式",
            closeOverlay: "關閉搜尋列 / 選單 / 編輯彈出視窗",
        },

        // 功能指南
        guidePanel: {
            title: "功能指南",
            subtitle: "快速了解 FinchMark 的核心工作流程、格式策略與擴充能力。",
            dualModeTitle: "雙模式編輯",
            dualModeDesc: "可透過快速鍵或底部列的 </> 按鈕，在視覺化（所見即所得）與原始碼模式之間無縫切換。視覺化介面會隱藏所有 Markdown 語法符號（即使在游標所在行也不例外），既能讓老手直接輸入 Markdown 語法即時渲染，也能透過工具列與快速鍵操作；原始碼模式則提供完整的文字掌控。",
            formatsTitle: ".md 與 .mdz 格式",
            formatsDesc: "在 FinchMark 中，.mdz 採用文件與資源打包定義，本質上是包含 .md 檔案與同層「文件名稱.assets」圖片資料夾的 ZIP 壓縮檔，任何壓縮工具都能開啟。儲存會依內容分流：不含圖片的文件預設存為 .md，含圖片的未命名文件預設存為 .mdz（也可手動切換為 .md）。",
            imagesTitle: "圖片處理",
            imagesDesc: "支援拖曳插入、工具列按鈕、快速鍵，或直接從剪貼簿貼上。除了一般格式的原生渲染外，也支援 AVIF、HEIF/HEIC 與 JXL（優先原生解碼，失敗時自動轉碼快取），以及部分相機 RAW 大檔案的預覽與轉換。\n\n在 .md 模式下，若已有圖片資料夾（例如 GitHub README）會沿用原有目錄；否則預設存到同層「文件名稱.assets」資料夾。轉換與壓縮會保留原檔、不會覆蓋既有資源、重名時自動重新命名，並隔離錯誤，避免單一損壞圖片阻斷整份文件。",
            clipboardTitle: "複製與貼上",
            clipboardDesc: "複製時會同時寫入 text/plain、text/html 與 text/markdown，讓目標應用程式依需求取用：純文字情境（記事本、聊天室）會移除多餘格式符號，但保留清單、核取方塊、引言、程式碼區塊與圖片連結；富文本編輯器（Word、Notion）則保留語意排版。貼上同樣相容：從其他編輯器或瀏覽器複製，或直接貼上 Markdown 原始碼，都會保留格式或轉換為 Markdown 結構。",
            stackListTitle: "Stack 清單",
            stackListDesc: "適用於開發筆記與進行中任務的 LIFO 待辦清單，使用 (stack) / (stack:x) 標記並渲染為可點擊徽章。在目前項目按 Enter 會在上方新增項目（行中拆分會將後方文字帶入）；在空白項目按 Enter、使用快速鍵或點擊下方一般內容即可離開清單。程式碼區塊、引言、表格、數學區塊、Mermaid、標題或行內程式碼包裹的標記皆會略過。",
            emojiTitle: "智慧 Emoji",
            emojiDesc: "按 Ctrl + E 或點擊工具列右側的 Emoji 按鈕即可開啟。可依選取範圍或鄰近文字提供情境建議，並支援關鍵字搜尋與分類瀏覽，方便快速插入。",
            extensionsTitle: "Markdown 語法與擴充",
            extensionsDesc: "採用寬容的渲染層，支援 LaTeX 數學式、Mermaid 圖表、表格、GitHub Alerts、註腳，以及受控的 HTML 擴充（kbd、br、sub、sup、ins、del、s、u、mark、details/summary、受控 img 與輕量 div/span）。無效或不安全的標記會原封不動保留為純文字，不會崩潰、吞掉內容，也不會干擾數學式與版面配置。",
            exportPrintTitle: "匯出與列印",
            exportPrintDesc: "匯出 PDF 與 HTML 一律使用淺色背景，確保分享與列印效果一致（深色模式僅限介面設定）。為避免跨平台原生列印體驗不一致，FinchMark 未內建列印對話方塊；按 Ctrl/Cmd+P 會直接匯出 PDF，您可再透過任一 PDF 檢視器列印。",
            tabsTitle: "分頁與多文件",
            tabsDesc: "可同時開啟多份文件，或直接拖曳檔案進來開啟。分頁支援多選、區間選取與拖曳排序，當外部修改發生衝突時會跳出提示，降低誤覆蓋風險。",
            rtlTitle: "RTL 文字支援",
            rtlDesc: "自動偵測阿拉伯文、波斯文、希伯來文等由右至左（RTL）內容，無需設定。每個段落、標題、清單、引言與表格儲存格都會獨立判斷方向並靠右對齊，同一份文件中的多語混排互不干擾。介面、選單、對話方塊與原始碼檢視永遠維持 LTR，程式碼、數學式、圖表與連結等機器內容也不會被 RTL 情境帶偏。",
        },

        // 軟體介紹
        introductionContent: {
            heroTitle: "跨平台 Markdown 編輯器",
            heroSubtitle: "比記事本豐富，比 Word 簡單，恰到好處。",
            whyTitle: "為什麼存在",
            whyP1: "市面上已有許多優秀的 Markdown 編輯器——Typora、MarkText、Obsidian 與 Notion，以及成熟的文書套裝軟體。它們各有優勢，沒必要只是為了再做一套「更好的 Markdown 編輯器」而加入戰局。",
            whyP2: "自 John Gruber 提出 Markdown 至今已逾二十年，它廣泛應用於技術文件、網站、知識庫與 AI 工作流，但對一般使用者來說，仍存在一定的學習門檻。",
            whyP3: "**粗體**、# 標題、> 引言——這些符號組成了 Markdown 的語法，卻也可能成為許多人的阻礙。真正缺少的，是一款兼顧一般使用者與進階使用者的好用編輯器。",
            whyP4: "答案很簡單：少一點語法，多一點書寫。",
            whyP5: "因此我打造了乾淨的視覺化介面，讓新手能立刻動筆；對進階使用者而言，完整的快速鍵、Markdown 語法輸入與原始碼模式也能維持高效率。",
            whyQuote: "Markdown 格式化語法的首要設計目標，是盡可能提升可讀性。",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark 延續這份初衷，讓 Markdown 寫起來更輕鬆。",
            featuresTitle: "主要特色",
            feature1Title: "豐富的編輯體驗",
            feature1Desc: "工具列、浮動選取工具列、鍵盤快速鍵、智慧 Emoji 建議、多格式複製與貼上",
            feature2Title: "彈性的編輯模式",
            feature2Desc: "大綱檢視、目錄樹、唯讀模式、專注模式、打字機模式、原始碼編輯模式",
            feature3Title: "高效的分頁管理",
            feature3Desc: "多分頁、拖曳開啟、多選、區間選取、拖曳排序",
            feature4Title: "安全性與工作階段復原",
            feature4Desc: "本機 AES-256-GCM 加密快取、當機或斷電後自動復原、檔案衝突提示",
            feature5Title: "圖片與文件格式",
            feature5Desc: "HEIF、AVIF 與 JXL 圖片渲染與 RAW 預覽、.mdz 打包、PDF 與 HTML 匯出",
            feature6Title: "Stack 清單",
            feature6Desc: "適用於開發筆記與進行中任務的 LIFO 待辦清單",
            author: "開發者：MaleyGoz",
            techStack: "技術棧：TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "專案網址：",
        },

        // 檢查更新
        updatesPanel: {
            checkButton: "檢查更新",
            checkingButton: "檢查中…",
            retryButton: "重試",
            downloadButton: "下載",
            checkingMessage: "檢查中…",
            upToDateMessage: "已是最新版本",
            updateAvailableMessage: "新版本：{version}",
            checkFailedPrefix: "檢查失敗",
            openReleasesLink: "發行版本",
        },

        // 隱私與安全性
        intro: "FinchMark 秉持本機優先與隱私優先的設計理念，您的資料始終由您完全掌控。",
        localTitle: "本機儲存與加密",
        localDesc: "所有快取資料、分頁內容、工作階段狀態與設定皆儲存在本機，並以 AES-256-GCM 加密保護。",
        telemetryTitle: "無遙測與追蹤",
        telemetryDesc: "我們不會收集或上傳您的檔案內容、使用習慣或裝置資訊，也沒有背景遙測或行為追蹤。",
        networkTitle: "網路連線",
        networkDesc: "除了檢查更新時連線至 GitHub API，以及文件中的遠端資源可能觸發網路請求外，本工具不會主動發起其他網路連線。",
        sessionTitle: "工作階段復原",
        sessionDesc: "自動加密快取所有開啟的一般小型檔案分頁，讓您在非預期結束或系統中斷後仍可還原先前的工作階段。",
    },

    toolbar: {
        toolbarFloating: "浮動工具列",
        toolbarHidden: "隱藏工具列",
        toolbarPinned: "固定在頂部",

        // 群組入口
        pasteGroup: "貼上",
        formatGroup: "格式",
        headingGroup: "標題",
        listGroup: "清單",
        taskGroup: "待辦清單",
        quoteGroup: "引言",
        moreTools: "更多",

        // 貼上群組
        paste: "貼上",
        pasteAsPlainText: "貼上為純文字",
        copy: "複製",
        cut: "剪下",

        // 格式群組
        bold: "粗體",
        italic: "斜體",
        strikethrough: "刪除線",
        link: "連結",
        inlineCode: "行內程式碼",
        clearFormatting: "清除格式",

        // 標題群組
        h1: "標題 1",
        h2: "標題 2",
        h3: "標題 3",
        h4: "標題 4",

        // 清單群組
        unorderedList: "項目符號清單",
        orderedList: "編號清單",

        // 待辦清單群組
        taskList: "待辦清單",
        stackList: "Stack 清單",

        // 獨立按鈕
        image: "圖片",
        table: "表格",

        // 更多群組
        blockquote: "引言區塊",
        codeBlock: "程式碼區塊",
        inlineMath: "行內數學式",
        mathBlock: "數學區塊",
        mermaid: "Mermaid 圖表",
        thematicBreak: "水平分隔線",

        // Emoji
        emojiPanel: "Emoji",
        insertEmoji: "插入 {emoji}"
    },

    editor: {
        welcomeTitle: "📝 歡迎使用 FinchMark",
        readOnlyModeToast: "唯讀模式已啟用，無法編輯。若要編輯，請點擊右下角的 🔒 按鈕。",
        focusModeToast: "專注模式已啟用。若要離開，請點擊右下角的 🎯 按鈕。",
        typewriterModeToast: "打字機模式已啟用。若要離開，請點擊右下角的 ⌨️ 按鈕。",
        sourceCodeModeToast: "原始碼模式已啟用。若要離開，請點擊右下角的 </> 按鈕。",

        // 提示區塊
        note: "附註",
        tip: "提示",
        important: "重要",
        caution: "注意",
        warning: "警告",

        // 尋找
        find: "尋找",
        replace: "取代",
        replaceAll: "全部取代",
        next: "下一個符合項目",
        previous: "上一個符合項目",
        matchCase: "大小寫相符",
        matchWholeWord: "全字拼寫相符",
        useRegularExpression: "使用正規表示式",
        close: "關閉",
        toggleReplace: "切換取代",
        noResults: "沒有符合的結果",
        searchResults: "符合結果：",

        // 右鍵選單
        contextMenuUndo: "復原",
        contextMenuRedo: "重做",
        contextMenuCut: "剪下",
        contextMenuCopy: "複製",
        contextMenuPaste: "貼上",
        contextMenuPasteAsPlainText: "貼上為純文字",
        contextMenuDelete: "刪除",
        contextMenuSelectAll: "全選",

        // 表格
        tableGroupInsert: "插入",
        tableGroupMove: "移動",
        tableGroupDelete: "刪除",
        tableAlignLeft: "靠左對齊",
        tableAlignCenter: "置中對齊",
        tableAlignRight: "靠右對齊",
        tableInsertRowAbove: "在上方插入列",
        tableInsertRowBelow: "在下方插入列",
        tableInsertColumnLeft: "在左側插入欄",
        tableInsertColumnRight: "在右側插入欄",
        tableMoveRowUp: "上移列",
        tableMoveRowDown: "下移列",
        tableMoveColumnLeft: "左移欄",
        tableMoveColumnRight: "右移欄",
        tableDeleteRow: "刪除列",
        tableDeleteColumn: "刪除欄",
        tableDeleteTable: "刪除表格",

        // 其他
        inlineMathEmptyState: "LaTeX 數學式",
        mathBlockEmptyState: "點擊編輯 LaTeX 數學式",
        inputLatex: "輸入 LaTeX 數學式",
        mermaidEmptyState: "點擊編輯 Mermaid 圖表",
        inputMermaid: "輸入 Mermaid 圖表程式碼",
        imageCompatibilityRiskHover: "{ext} 在部分系統或檢視模式下可能存在相容性差異，無法正常渲染",
        imageRawLargeFileHover: "{ext} 為相機 RAW 大檔案，載入或預覽可能較慢；建議轉換為 JPG/PNG/WebP 或將寬度控制在 {maxWidth}px 以內",
        imageLargeFileHover: "圖片大小約 {size}（≥ 50MB），載入或捲動可能較慢",
        imageCaption: "圖說",
        imagePlaceholder: "新增圖說…",
        convertLinkToImage: "轉換為圖片",
        imageRenderFailed: "無法顯示 {ext} 圖片，請轉換為 JPG 後重新插入。",
        specialImageMenu: {
            convertToJpg: "轉換為 JPG",
            convertToPng: "轉換為 PNG",
            compressImage: "壓縮圖片",
            convertAllFailed: "轉換所有失敗的圖片",
            compressAll: "壓縮所有圖片",
        },
        specialImageSavedToast: "已儲存 {fileName} 並更新連結（保留原檔）",
        specialImageNeedSavedDocToast: "請先儲存文件，再進行圖片轉換或壓縮",
        specialImageActionFailedToast: "圖片轉換或壓縮失敗，已保留原檔",
        specialImageBatchSummaryToast: "完成：已轉換 {converted} 張，略過 {skipped} 張，失敗 {failed} 張",

        copied: "已複製",
        copy: "複製",

        // 連結
        displayText: "顯示文字",
        URL: "網址",
    },

    modal: {
        okBtn: "確定",
        cancelBtn: "取消",
        shortcutHint: " + Enter 確認",
        syntaxError: "語法錯誤，請檢查後再試",
    },

    document: {
        closeUnsavedTitle: "關閉前要先儲存對 {name} 的變更嗎？",
        closeMissingTitle: "原始檔案 {name} 已不存在。要在關閉前另存為新檔案嗎？",
        saveBtn: "儲存",
        discardBtn: "捨棄",

        externalModifiedTitle: "{name} 已被外部程式修改，要從磁碟重新載入嗎？",
        externalModifiedDesc: "目前文件有未儲存的變更，重新載入會覆蓋記憶體中的編輯內容。",
        reloadBtn: "重新載入",
        keepCurrentBtn: "保留目前內容",
        conflictTooltip: "已在磁碟上被外部修改",

        saveFailedTitle: "無法儲存 {name}，要另存新檔嗎？",
        saveAsBtn: "另存新檔",
        missingTooltip: "找不到原始檔案或資料夾",

        openFailedTitle: "無法開啟 {name}"
    },

    statusBar: {
        // 側邊列提示
        editor: "編輯器模式",
        editorDescription: "編輯 Markdown 文件",
        notebook: "筆記本模式",
        notebookDescription: "整理與管理筆記",
        outline: "大綱",
        folder: "目前資料夾",

        // 字數統計
        wordCountTitle: "字數統計",
        char: "字元",
        chars: "字元",
        word: "字",
        words: "字",
        block: "區塊",
        blocks: "區塊",
        line: "行",
        lines: "行",
        hour: "小時",
        hours: "小時",
        minute: "分鐘",
        minutes: "分鐘",
        readingTime: "預估閱讀時間",
        saved: "已儲存",
        unsaved: "未儲存",
        createdAt: "建立時間",
        modifiedAt: "修改時間",
        notSaved: "尚未儲存",

        // 模式切換文案
        editMode: "編輯模式",
        readOnlyMode: "唯讀",
        focusMode: "專注模式",
        typewriterMode: "打字機模式",
        sourceMode: "原始碼",
        exitSourceMode: "離開原始碼檢視",

        // 工具提示文案
        tooltipLock: "鎖定文件（唯讀）\n防止誤改，方便安心閱讀。",
        tooltipUnlock: "解除鎖定（可編輯）\n將文件恢復為可編輯狀態。",
        tooltipFocusMode: "專注模式\n淡化周圍文字並凸顯目前段落。",
        tooltipTypewriterMode: "打字機模式\n讓目前輸入行維持在畫面垂直中央。",
        tooltipSourceEnter: "原始碼模式\n直接檢視與編輯原始 Markdown 語法。",
        tooltipSourceExit: "離開原始碼模式\n點擊切回富文本檢視。",
        tooltipWordCount: "字數統計"
    },
    sidebar: {
        outline: "大綱",
        recent: "最近",
        folder: "資料夾",
        parentDirectory: "上層目錄",
        emptyOutline: "沒有大綱",
        noFolder: "尚未儲存",
    },

    emoji: {
        ui: {
            searchPlaceholder: "搜尋 Emoji",
            recommended: "推薦",
            recently: "最近使用",
            noResults: "找不到符合的 Emoji",
            role: "角色",
        },
        role: {
            default: "一般",
            technical: "科技與工程",
            business: "商務與管理",
            marketing: "行銷與傳播",
            education: "教育與研究",
            medical: "醫療與保健",
        },
        roleDescription: {
            default: "適合日常筆記、個人日記、清單與一般工作",
            technical: "適合開發者、工程師、IT 人員與技術研究人員",
            business: "適合專案經理、企業主管、行政、人資、財務與法務人員",
            marketing: "適合行銷、業務、品牌策略、內容創作者與設計師",
            education: "適合學生、教師、講師、學術研究人員與知識工作者",
            medical: "適合醫師、護理師、藥師、醫學研究人員與醫療保健專業人員",
        },
        category: {
            status: "狀態與提醒",

            default: {
                documents: "文件與整理",
                tasks: "任務與進度",
                schedule: "時間與行程",
                communication: "溝通與協作",
                daily: "日常生活",
                nature: "自然與旅遊",
                creativity: "創意與興趣",
            },
            technical: {
                development: "開發與寫程式",
                devices: "系統與裝置",
                engineering: "工程與建置",
                debugging: "除錯與排障",
                network: "網路與連線",
                security: "安全性與權限",
                release: "版本與發行",
            },
            business: {
                projects: "專案與目標",
                meetings: "會議與排程",
                documents: "文件與流程",
                finance: "財務與預算",
                compliance: "合約與合規",
                team: "團隊與人力資源",
                operations: "營運與物流",
            },
            marketing: {
                branding: "品牌與傳播",
                design: "創意與設計",
                content: "內容與寫作",
                promotion: "行銷與推廣",
                sales: "客戶與銷售",
                analytics: "分析與成長",
                media: "攝影與媒體",
            },
            education: {
                learning: "學習與課程",
                teaching: "教學與教室",
                knowledge: "知識與筆記",
                research: "研究與實驗",
                science: "數學與科學",
                achievements: "成果與評量",
                thinking: "思考與探索",
            },
            medical: {
                diagnosis: "診斷與症狀",
                treatment: "醫療照護與治療",
                medication: "藥物與處方",
                anatomy: "人體與解剖",
                examination: "檢驗與健康指標",
                wellness: "健康與養生",
                protection: "醫學研究與防護",
            },
        },
    },

    export: {
        exportHtmlSuccess: "已匯出 HTML",
        exportHtmlError: "匯出 HTML 失敗",
        exportHtmlNoDoc: "沒有開啟的文件",
        exportHtmlEditorNotReady: "編輯器尚未就緒，無法匯出",
        exportHtmlPartialImageFailed: "已匯出，但有 {count} 張圖片複製失敗",
        exportHtmlDefaultTitle: "未命名文件",
        exportPDFSuccess: "已匯出 PDF",
        exportPDFError: "匯出 PDF 失敗",
    },

    notebook: {
        collapseSidebar: "收合側邊列",
        expandSidebar: "展開側邊列",
        newSection: "新增章節",
        newSectionGroup: "新增章節群組",
        newNotebook: "新增筆記本",
        openNotebook: "開啟筆記本",
        newPage: "新增頁面",
        sortNone: "無",
        sortAlphabetical: "依字母排序",
        sortCreatedAt: "建立日期",
        sortUpdatedAt: "修改日期",
    }
}
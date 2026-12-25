// src/locales/ja.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "メニュー",
        save: "保存",
        undo: "元に戻す",
        redo: "やり直す",
        search: "検索",
        newTab: "新規タブ",
        newTabName: "無題",
        closeTab: "タブを閉じる",
        closeOtherTabs: "他のタブを閉じる",
        closeTabsToRight: "右側のタブを閉じる",
        closeAllTabs: "すべてのタブを閉じる",
        restoreClosedTab: "閉じたタブを再度開く",
        openContainingFolder: "ファイルの場所を開く",
        rename: "名前を変更",
        quickActionsTitle: "クイックアクションを表示",
    },
    menu: {
        new: "新規",
        open: "開く",
        recent: "最近使った項目",
        save: "保存",
        saveAs: "名前を付けて保存",
        exportPdf: "PDF に書き出す",
        exportHtml: "HTML に書き出す",
        settings: "設定",
        help: "ヘルプ",
        about: "FinchMark について",

        // 最近使った項目
        recentEmpty: "最近使ったファイルはありません",
        recordHistory: "履歴を記録",
        clearHistory: "履歴を消去",

        macOSMenu: {
            file: "ファイル",
            edit: "編集",
            window: "ウィンドウ",
            minimize: "しまう",
            zoom: "拡大/縮小",
            closeWindow: "ウィンドウを閉じる",
            hide: "FinchMark を隠す",
            hideOthers: "ほかを隠す",
            showAll: "すべてを表示",
            quit: "FinchMark を終了",
        },
    },

    settings: {
        // ナビゲーショングループ
        groupSettings: "設定",
        groupHelp: "ヘルプ",
        groupAbout: "FinchMark について",

        // 設定
        language: "言語",
        appearance: "外観",
        topbar: "トップバー",
        toolbar: "ツールバー",

        // ヘルプ
        shortcuts: "キーボードショートカット",
        guide: "機能ガイド",

        // 情報
        introduction: "概要",
        privacy: "プライバシーとセキュリティ",
        licenses: "ライセンス",
        updates: "アップデートを確認",

        // 外観
        light: "ライト",
        dark: "ダーク",
        system: "システム",
        editorBackground: "エディタの背景",
        customColors: "カスタムカラー",
        markdownBackground: "ドキュメント領域",
        canvasBackground: "キャンバス領域",
        resetAppearance: "デフォルトに戻す",
        presets: {
            classic: "クラシックペーパー",
            warm: "ウォームリーディング",
            minimal: "ミニマルシームレス",
            cool: "クールブルーグレー",
            graphite: "クラシックグラファイト",
            midnight: "ミッドナイトブルー",
            warmDark: "ウォームチャコール",
            immersive: "イマーシブダーク",
        },

        // ショートカット
        shortcutsPanel: {
            categoryFileAndTabs: "ファイルとタブ",
            categoryView: "表示",
            categoryGeneralEdit: "基本編集",
            categoryTextFormat: "テキスト書式",
            categoryInsertElements: "要素の挿入",
            categoryTable: "表操作",
            categoryOther: "その他",
            switchNextTab: "次のタブに切り替え",
            headings: "見出し H1 / H2 / H3 / H4",
            tableHint: "カーソルが表内にあるときに有効",
            quitApp: "アプリケーションを終了",
            closeOverlay: "検索 / メニュー / 編集ポップオーバーを閉じる",
        },

        // 機能ガイド
        guidePanel: {
            title: "機能ガイド",
            subtitle: "FinchMark のコアワークフロー、フォーマット戦略、拡張機能のクイック概要です。",
            dualModeTitle: "デュアルモード編集",
            dualModeDesc: "ショートカットまたは下部バーの </> ボタンから、ビジュアル（WYSIWYG）モードとソースコードモードをシームレスに切り替えられます。ビジュアル画面ではアクティブ行を含めすべての Markdown 構文記号が隠れますが、慣れたユーザーは即時レンダリングのために Markdown 構文を直接入力したり、ツールバーやショートカットを使ったりできます。ソースモードではテキストを完全に制御できます。",
            formatsTitle: ".md と .mdz フォーマット",
            formatsDesc: "FinchMark の .mdz はドキュメントとアセットをまとめた定義を採用しており、実質的には .md ファイルと兄弟フォルダ「document-name.assets」を含む ZIP アーカイブで、任意のアーカイブツールで開けます。保存は内容に応じて振り分けられ、画像のないドキュメントは既定で .md、画像を含む無題のドキュメントは既定で .mdz になります（手動で .md に切り替えることもできます）。",
            imagesTitle: "画像",
            imagesDesc: "ドラッグ＆ドロップ、ツールバーボタン、キーボードショートカット、またはクリップボードからの直接貼り付けで画像を挿入できます。標準フォーマットのネイティブ描画に加え、AVIF、HEIF/HEIC、JXL にも対応しており（ネイティブデコードを優先し、フォールバック時は自動トランスコードキャッシュを使用）、一部のカメラ RAW フォーマットの大容量ファイルのプレビューと変換も行えます。\n\n.md モードでは既存の画像フォルダ（GitHub README など）を再利用し、それ以外は既定で兄弟フォルダ「document-name.assets」に保存されます。変換と圧縮は元ファイルを保持し、既存アセットを上書きせず、重複名を自動リネームし、エラーを隔離するため、1枚の破損画像がドキュメント全体をブロックすることはありません。",
            clipboardTitle: "コピー＆ペースト",
            clipboardDesc: "コピー時は text/plain、text/html、text/markdown を同時に書き込むため、宛先アプリが必要な形式を選択できます。プレーンテキスト宛先（メモ帳、チャット欄）ではリスト、チェックボックス、引用、コードフェンス、画像リンクを保ちつつ余分な書式記号を取り除き、リッチテキストエディタ（Word、Notion）ではセマンティックな書式を維持します。貼り付けも同様に互換性があり、他のエディタやブラウザからコピーした内容や Markdown ソースを直接貼り付けた内容も、書式を保持するか Markdown 構造へ変換されます。",
            stackListTitle: "スタックリスト",
            stackListDesc: "開発メモや進行中タスク向けの LIFO ToDo リストで、(stack) / (stack:x) マーカーをクリック可能なバッジとして描画します。Enter で上に新規項目を挿入し（行途中で分割すると後続テキストが上へ移動）、空項目で Enter を押すか、ショートカットを使うか、下の通常コンテンツをクリックするとリストを抜けます。コードブロック、引用、表、数式ブロック、Mermaid、見出し、またはインラインコード内のマーカーは無視されます。",
            emojiTitle: "スマート絵文字",
            emojiDesc: "Ctrl + E またはツールバー右側の絵文字ボタンで開きます。選択範囲や周辺テキストに応じた文脈提案に加え、キーワード検索やカテゴリ閲覧で素早く挿入できます。",
            extensionsTitle: "Markdown 構文と拡張機能",
            extensionsDesc: "LaTeX 数式、Mermaid 図、表、GitHub Alerts、脚注、制御された HTML 拡張（kbd、br、sub、sup、ins、del、s、u、mark、details/summary、制御された img、軽量の div/span）に対応する柔軟な描画レイヤーを使用します。無効または安全でないマークアップはクラッシュや内容の欠落、数式・レイアウトの崩れを起こさず、プレーンテキストのまま保持されます。",
            exportPrintTitle: "書き出しと印刷",
            exportPrintDesc: "PDF および HTML の書き出しは、共有や印刷の一貫性を保つため常にライト背景を使用します（ダークモードは UI 設定のみです）。プラットフォーム間でネイティブ印刷の挙動がばらつくのを避けるため、FinchMark に組み込みの印刷ダイアログはありません。Ctrl/Cmd+P で直接 PDF に書き出せるため、任意の PDF ビューアから印刷できます。",
            tabsTitle: "タブとマルチドキュメント",
            tabsDesc: "複数のドキュメントを同時に開いたり、ファイルをドラッグして開いたりできます。タブは複数選択、範囲選択、ドラッグによる並べ替えに対応しており、外部変更が競合した際は上書き事故を防ぐための競合プロンプトを表示します。",
            rtlTitle: "RTL テキストサポート",
            rtlDesc: "アラビア語、ペルシャ語、ヘブライ語などの右から左（RTL）コンテンツを設定不要で自動検出します。段落、見出し、リスト、引用、表セルごとに独立して方向を判定して右揃えにするため、同一ドキュメント内の多言語混在が互いに干渉しません。UI、メニュー、ダイアログ、ソースコード表示は常に LTR のままで、コード、数式、図、リンクなどの機械的コンテンツが RTL コンテキストによって歪むことはありません。",
        },

        // ソフトウェア概要
        introductionContent: {
            heroTitle: "クロスプラットフォーム Markdown エディタ",
            heroSubtitle: "メモ帳より豊かで、Word よりシンプル — ちょうどいい。",
            whyTitle: "存在する理由",
            whyP1: "成熟したオフィススイートに加えて、Typora、MarkText、Obsidian、Notion など優れた Markdown エディタはすでに多く存在します。それぞれに強みがあるため、単に「もう一つのより良い Markdown エディタ」を作るために競争へ加わる必要はありません。",
            whyP2: "John Gruber が Markdown を発表してから20年以上が経ち、技術文書、Web サイト、ナレッジベース、AI ワークフローで広く使われるようになりました。それでも、日常的なユーザーにとっては依然として学習コストが残っています。",
            whyP3: "**太字**、# 見出し、> 引用 — こうした記号は Markdown の構文を形作りますが、多くの人にとって障壁にもなり得ます。本当に欠けているのは、一般ユーザーとパワーユーザーの両方を想定した、多機能で使いやすいエディタです。",
            whyP4: "答えはシンプルです。構文を減らし、書くことを増やす。",
            whyP5: "そこで、初心者がすぐに書き始められるクリーンなビジュアル画面を作りました。パワーユーザー向けには、完全なキーボードショートカット、Markdown 構文入力、ソースモードによって素早い操作を維持します。",
            whyQuote: "Markdown の書式構文における最優先の設計目標は、可能な限り読みやすくすることである。",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark はこのビジョンを受け継ぎ、Markdown を書くことを同じくらい簡単にします。",
            featuresTitle: "主な機能",
            feature1Title: "豊かな編集体験",
            feature1Desc: "ツールバー、フローティング選択ツールバー、キーボードショートカット、スマート絵文字提案、マルチフォーマットのコピー＆ペースト",
            feature2Title: "柔軟な編集モード",
            feature2Desc: "アウトライン表示、ディレクトリツリー、読み取り専用モード、フォーカスモード、タイプライターモード、ソース編集モード",
            feature3Title: "効率的なタブ管理",
            feature3Desc: "複数タブ、ドラッグ＆ドロップで開く、複数選択、範囲選択、ドラッグ＆ドロップで並べ替え",
            feature4Title: "セキュリティとセッション復元",
            feature4Desc: "ローカル AES-256-GCM 暗号化キャッシュ、クラッシュや停電後の自動復元、ファイル競合プロンプト",
            feature5Title: "画像とドキュメントフォーマット",
            feature5Desc: "RAW プレビュー付き HEIF / AVIF / JXL 描画、.mdz パッケージング、PDF および HTML 書き出し",
            feature6Title: "スタックリスト",
            feature6Desc: "開発メモや進行中タスク向けの LIFO ToDo リスト",
            author: "開発者: MaleyGoz",
            techStack: "技術スタック: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "プロジェクト URL: ",
        },

        // アップデートを確認
        updatesPanel: {
            checkButton: "確認",
            checkingButton: "確認中…",
            retryButton: "再試行",
            downloadButton: "ダウンロード",
            checkingMessage: "確認中…",
            upToDateMessage: "最新バージョンです",
            updateAvailableMessage: "新着: {version}",
            checkFailedPrefix: "失敗",
            openReleasesLink: "リリース",
        },

        // プライバシーとセキュリティ
        intro: "FinchMark はローカルファーストかつプライバシーファーストの設計理念に従っています。データは完全にあなたの管理下に置かれます。",
        localTitle: "ローカルストレージと暗号化",
        localDesc: "キャッシュされたデータ、タブの内容、セッション状態、設定はすべてローカルに保存され、AES-256-GCM 暗号化で保護されます。",
        telemetryTitle: "テレメトリ・トラッキングなし",
        telemetryDesc: "ファイルの内容、利用傾向、デバイス情報の収集やアップロードは行いません。バックグラウンドのテレメトリや行動トラッキングはありません。",
        networkTitle: "ネットワーク接続",
        networkDesc: "アップデート確認時の GitHub API への接続、およびドキュメント内のリモートリソースがネットワーク要求を生成する可能性を除き、このツールから能動的に他のネットワーク要求を開始することはありません。",
        sessionTitle: "セッション復元",
        sessionDesc: "開いている通常の小さなファイルタブを自動的に暗号化してキャッシュし、予期しない終了やシステムの中断後に前回の作業セッションを復元できます。",
    },

    toolbar: {
        toolbarFloating: "フローティングツールバー",
        toolbarHidden: "ツールバーを隠す",
        toolbarPinned: "上部に固定",

        // グループエントリ
        pasteGroup: "貼り付け",
        formatGroup: "書式",
        headingGroup: "見出し",
        listGroup: "リスト",
        taskGroup: "タスクリスト",
        quoteGroup: "引用",
        moreTools: "その他",

        // 貼り付けグループ
        paste: "貼り付け",
        pasteAsPlainText: "プレーンテキストとして貼り付け",
        copy: "コピー",
        cut: "切り取り",

        // 書式グループ
        bold: "太字",
        italic: "斜体",
        strikethrough: "取り消し線",
        link: "リンク",
        inlineCode: "インラインコード",
        clearFormatting: "書式をクリア",

        // 見出しグループ
        h1: "見出し 1",
        h2: "見出し 2",
        h3: "見出し 3",
        h4: "見出し 4",

        // リストグループ
        unorderedList: "箇条書きリスト",
        orderedList: "番号付きリスト",

        // タスクリストグループ
        taskList: "タスクリスト",
        stackList: "スタックリスト",

        // 単独ボタン
        image: "画像",
        table: "表",

        // その他グループ
        blockquote: "引用ブロック",
        codeBlock: "コードブロック",
        inlineMath: "インライン数式",
        mathBlock: "数式ブロック",
        mermaid: "Mermaid 図",
        thematicBreak: "水平線",

        // 絵文字
        emojiPanel: "絵文字",
        insertEmoji: "{emoji} を挿入"
    },

    editor: {
        welcomeTitle: "📝 FinchMark へようこそ",
        readOnlyModeToast: "読み取り専用モードがオンのため編集できません。編集するには右下の 🔒 ボタンをクリックしてください。",
        focusModeToast: "フォーカスモードがオンです。終了するには右下の 🎯 ボタンをクリックしてください。",
        typewriterModeToast: "タイプライターモードがオンです。終了するには右下の ⌨️ ボタンをクリックしてください。",
        sourceCodeModeToast: "ソースコードモードがオンです。終了するには右下の </> ボタンをクリックしてください。",

        // アラート
        note: "メモ",
        tip: "ヒント",
        important: "重要",
        caution: "注意",
        warning: "警告",

        // 検索
        find: "検索",
        replace: "置換",
        replaceAll: "すべて置換",
        next: "次の一致",
        previous: "前の一致",
        matchCase: "大文字と小文字を区別",
        matchWholeWord: "単語単位で一致",
        useRegularExpression: "正規表現を使用",
        close: "閉じる",
        toggleReplace: "置換の切り替え",
        noResults: "一致する結果はありません",
        searchResults: "一致結果: ",

        // コンテキストメニュー
        contextMenuUndo: "元に戻す",
        contextMenuRedo: "やり直す",
        contextMenuCut: "切り取り",
        contextMenuCopy: "コピー",
        contextMenuPaste: "貼り付け",
        contextMenuPasteAsPlainText: "プレーンテキストとして貼り付け",
        contextMenuDelete: "削除",
        contextMenuSelectAll: "すべて選択",

        // 表
        tableGroupInsert: "挿入",
        tableGroupMove: "移動",
        tableGroupDelete: "削除",
        tableAlignLeft: "左揃え",
        tableAlignCenter: "中央揃え",
        tableAlignRight: "右揃え",
        tableInsertRowAbove: "上に行を挿入",
        tableInsertRowBelow: "下に行を挿入",
        tableInsertColumnLeft: "左に列を挿入",
        tableInsertColumnRight: "右に列を挿入",
        tableMoveRowUp: "行を上に移動",
        tableMoveRowDown: "行を下に移動",
        tableMoveColumnLeft: "列を左に移動",
        tableMoveColumnRight: "列を右に移動",
        tableDeleteRow: "行を削除",
        tableDeleteColumn: "列を削除",
        tableDeleteTable: "表を削除",

        // その他
        inlineMathEmptyState: "LaTeX 数式",
        mathBlockEmptyState: "クリックして LaTeX 数式を編集",
        inputLatex: "LaTeX 数式を入力",
        mermaidEmptyState: "クリックして Mermaid 図を編集",
        inputMermaid: "Mermaid 図のコードを入力",
        imageCompatibilityRiskHover: "{ext} は一部のシステムや表示で互換性の違いがあり、正しく描画されない場合があります",
        imageRawLargeFileHover: "{ext} はカメラの RAW ファイル（大容量）のため、読み込みやプレビューが遅くなることがあります。JPG/PNG/WebP に変換するか、幅を {maxWidth}px 以内に抑えることを検討してください",
        imageLargeFileHover: "画像サイズは約 {size}（50MB 以上）です。読み込みやスクロールが遅くなる場合があります",
        imageCaption: "キャプション",
        imagePlaceholder: "キャプションを追加…",
        convertLinkToImage: "画像に変換",
        imageRenderFailed: "{ext} 画像を表示できません。JPG に変換してから再度挿入してください。",
        specialImageMenu: {
            convertToJpg: "JPG に変換",
            convertToPng: "PNG に変換",
            compressImage: "画像を圧縮",
            convertAllFailed: "失敗した画像をすべて変換",
            compressAll: "すべての画像を圧縮",
        },
        specialImageSavedToast: "{fileName} を保存し、リンクを更新しました（元ファイルは保持）",
        specialImageNeedSavedDocToast: "画像を変換または圧縮する前にドキュメントを保存してください",
        specialImageActionFailedToast: "画像の変換または圧縮に失敗しました。元ファイルは保持されています",
        specialImageBatchSummaryToast: "完了: {converted} 件変換、{skipped} 件スキップ、{failed} 件失敗",

        copied: "コピーしました",
        copy: "コピー",

        // URL
        displayText: "表示テキスト",
        URL: "URL",
    },

    modal: {
        okBtn: "OK",
        cancelBtn: "キャンセル",
        shortcutHint: " + Enter で確定",
        syntaxError: "構文エラーです。確認してやり直してください"
    },

    document: {
        closeUnsavedTitle: "閉じる前に {name} の変更を保存しますか？",
        closeMissingTitle: "元のファイル {name} は存在しません。閉じる前に新しいファイルとして保存しますか？",
        saveBtn: "保存",
        discardBtn: "破棄",

        externalModifiedTitle: "{name} は外部で変更されました。ディスクから再読み込みしますか？",
        externalModifiedDesc: "現在のドキュメントには未保存の変更があります。再読み込みするとメモリ上の編集が上書きされます。",
        reloadBtn: "再読み込み",
        keepCurrentBtn: "現在の内容を保持",
        conflictTooltip: "ディスク上で外部変更されました",

        saveFailedTitle: "{name} の保存に失敗しました。名前を付けて保存しますか？",
        saveAsBtn: "名前を付けて保存",
        missingTooltip: "元のファイルが見つからないか、フォルダが存在しません",

        openFailedTitle: "{name} を開けませんでした"
    },

    statusBar: {
        // サイドバーツールチップ
        editor: "エディタモード",
        editorDescription: "Markdown ドキュメントを編集",
        notebook: "ノートブックモード",
        notebookDescription: "ノートを整理・管理",
        outline: "アウトライン",
        folder: "現在のフォルダ",

        // 文字数カウント / 統計
        wordCountTitle: "文字数カウント",
        char: "文字",
        chars: "文字",
        word: "語",
        words: "語",
        block: "ブロック",
        blocks: "ブロック",
        line: "行",
        lines: "行",
        hour: "時間",
        hours: "時間",
        minute: "分",
        minutes: "分",
        readingTime: "推定読了時間",
        saved: "保存済み",
        unsaved: "未保存",
        createdAt: "作成日時",
        modifiedAt: "更新日時",
        notSaved: "未保存",

        // モード切替テキスト
        editMode: "編集モード",
        readOnlyMode: "読み取り専用",
        focusMode: "フォーカスモード",
        typewriterMode: "タイプライターモード",
        sourceMode: "ソースコード",
        exitSourceMode: "ソース表示を終了",

        // ツールチップテキスト
        tooltipLock: "ドキュメントをロック（読み取り専用）\n安全な閲覧のため、誤編集を防ぎます。",
        tooltipUnlock: "ドキュメントのロックを解除（編集可能）\nドキュメントを編集可能な状態に戻します。",
        tooltipFocusMode: "フォーカスモード\n周囲のテキストを暗くし、現在の段落を強調表示します。",
        tooltipTypewriterMode: "タイプライターモード\n現在の入力行を画面の垂直中央に保ちます。",
        tooltipSourceEnter: "ソースコードモード\n生の Markdown 構文を直接表示・編集します。",
        tooltipSourceExit: "ソースモードを終了\nクリックしてリッチテキスト表示に戻ります。",
        tooltipWordCount: "文字数カウント"
    },
    sidebar: {
        outline: "アウトライン",
        recent: "最近使った項目",
        folder: "フォルダ",
        parentDirectory: "親ディレクトリ",
        emptyOutline: "アウトラインはありません",
        noFolder: "未保存",
    },

    emoji: {
        ui: {
            searchPlaceholder: "絵文字を検索",
            recommended: "おすすめ",
            recently: "最近使用",
            noResults: "一致する絵文字がありません",
            role: "ロール",
        },
        role: {
            default: "一般",
            technical: "テクノロジー＆エンジニアリング",
            business: "ビジネス＆マネジメント",
            marketing: "マーケティング＆コミュニケーション",
            education: "教育＆研究",
            medical: "医療＆ヘルスケア",
        },
        roleDescription: {
            default: "日常のメモ、日記、リスト、一般的な業務向け",
            technical: "開発者、エンジニア、IT 担当者、技術研究者向け",
            business: "プロジェクトマネージャー、経営層、管理部門、人事、財務、法務向け",
            marketing: "マーケティング、営業、ブランド戦略、コンテンツ制作、デザイナー向け",
            education: "学生、教員、トレーナー、学術研究者、ナレッジワーカー向け",
            medical: "医師、看護師、薬剤師、医学研究者、医療従事者向け",
        },
        category: {
            status: "ステータス＆アラート",

            default: {
                documents: "ドキュメント＆整理",
                tasks: "タスク＆進捗",
                schedule: "時間＆スケジュール",
                communication: "コミュニケーション＆協働",
                daily: "日常生活",
                nature: "自然＆旅行",
                creativity: "クリエイティブ＆趣味",
            },
            technical: {
                development: "開発＆コーディング",
                devices: "システム＆デバイス",
                engineering: "エンジニアリング＆建築",
                debugging: "デバッグ＆トラブルシューティング",
                network: "ネットワーク＆接続",
                security: "セキュリティ＆権限",
                release: "バージョン＆リリース",
            },
            business: {
                projects: "プロジェクト＆目標",
                meetings: "会議＆スケジューリング",
                documents: "ドキュメント＆ワークフロー",
                finance: "財務＆予算",
                compliance: "契約＆コンプライアンス",
                team: "チーム＆人事",
                operations: "運用＆ロジスティクス",
            },
            marketing: {
                branding: "ブランディング＆広報",
                design: "クリエイティブ＆デザイン",
                content: "コンテンツ＆執筆",
                promotion: "マーケティング＆プロモーション",
                sales: "顧客＆営業",
                analytics: "分析＆成長",
                media: "写真＆メディア",
            },
            education: {
                learning: "学習＆コース",
                teaching: "教育＆教室",
                knowledge: "知識＆ノート",
                research: "研究＆実験",
                science: "数学＆科学",
                achievements: "成果＆評価",
                thinking: "思考＆探求",
            },
            medical: {
                diagnosis: "診断＆症状",
                treatment: "医療ケア＆治療",
                medication: "服薬＆処方",
                anatomy: "人体＆解剖",
                examination: "検査＆健康指標",
                wellness: "健康＆ウェルネス",
                protection: "医学研究＆防護",
            },
        },
    },

    export: {
        exportHtmlSuccess: "HTML を書き出しました",
        exportHtmlError: "HTML の書き出しに失敗しました",
        exportHtmlNoDoc: "ドキュメントが開かれていません",
        exportHtmlEditorNotReady: "エディタの準備ができていないため書き出せません",
        exportHtmlPartialImageFailed: "書き出しましたが、{count} 件の画像のコピーに失敗しました",
        exportHtmlDefaultTitle: "無題のドキュメント",
        exportPDFSuccess: "PDF を書き出しました",
        exportPDFError: "PDF の書き出しに失敗しました",
    },

    notebook: {
        collapseSidebar: "サイドバーを折りたたむ",
        expandSidebar: "サイドバーを展開",
        newSection: "新規セクション",
        newSectionGroup: "新規セクショングループ",
        newNotebook: "新規ノートブック",
        openNotebook: "ノートブックを開く",
        newPage: "新規ページ",
        sortNone: "なし",
        sortAlphabetical: "アルファベット順",
        sortCreatedAt: "作成日時",
        sortUpdatedAt: "更新日時",
    }
}
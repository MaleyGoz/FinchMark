// src/locales/ko.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "메뉴",
        save: "저장",
        undo: "실행 취소",
        redo: "다시 실행",
        search: "검색",
        newTab: "새 탭",
        newTabName: "제목 없음",
        closeTab: "탭 닫기",
        closeOtherTabs: "다른 탭 닫기",
        closeTabsToRight: "오른쪽 탭 닫기",
        closeAllTabs: "모든 탭 닫기",
        restoreClosedTab: "닫은 탭 다시 열기",
        openContainingFolder: "파일 위치 열기",
        rename: "이름 바꾸기",
        quickActionsTitle: "빠른 작업 표시",
    },
    menu: {
        new: "새로 만들기",
        open: "열기",
        recent: "최근 항목",
        save: "저장",
        saveAs: "다른 이름으로 저장",
        exportPdf: "PDF로 내보내기",
        exportHtml: "HTML로 내보내기",
        settings: "설정",
        help: "도움말",
        about: "FinchMark 정보",

        // 최근 항목
        recentEmpty: "최근 파일이 없습니다",
        recordHistory: "기록 저장",
        clearHistory: "기록 지우기",

        macOSMenu: {
            file: "파일",
            edit: "편집",
            window: "윈도우",
            minimize: "최소화",
            zoom: "확대/축소",
            closeWindow: "윈도우 닫기",
            hide: "FinchMark 가리기",
            hideOthers: "기타 가리기",
            showAll: "모두 표시",
            quit: "FinchMark 종료",
        },
    },

    settings: {
        // 탐색 그룹
        groupSettings: "설정",
        groupHelp: "도움말",
        groupAbout: "FinchMark 정보",

        // 설정
        language: "언어",
        appearance: "모양",
        topbar: "상단 바",
        toolbar: "툴바",

        // 도움말
        shortcuts: "키보드 단축키",
        guide: "기능 가이드",

        // 정보
        introduction: "소개",
        privacy: "개인정보 보호 및 보안",
        licenses: "라이선스",
        updates: "업데이트 확인",

        // 모양
        light: "라이트",
        dark: "다크",
        system: "시스템",
        editorBackground: "편집기 배경",
        customColors: "사용자 지정 색상",
        markdownBackground: "문서 영역",
        canvasBackground: "캔버스 영역",
        resetAppearance: "기본값으로 재설정",
        presets: {
            classic: "클래식 페이퍼",
            warm: "따뜻한 읽기",
            minimal: "미니멀 심리스",
            cool: "쿨 블루 그레이",
            graphite: "클래식 그래파이트",
            midnight: "미드나이트 블루",
            warmDark: "웜 차콜",
            immersive: "몰입형 다크",
        },

        // 단축키
        shortcutsPanel: {
            categoryFileAndTabs: "파일 및 탭",
            categoryView: "보기",
            categoryGeneralEdit: "일반 편집",
            categoryTextFormat: "텍스트 서식",
            categoryInsertElements: "요소 삽입",
            categoryTable: "표 작업",
            categoryOther: "기타",
            switchNextTab: "다음 탭으로 전환",
            headings: "제목 H1 / H2 / H3 / H4",
            tableHint: "커서가 표 안에 있을 때 활성화됩니다",
            quitApp: "앱 종료",
            closeOverlay: "검색 / 메뉴 / 편집 팝오버 닫기",
        },

        // 기능 가이드
        guidePanel: {
            title: "기능 가이드",
            subtitle: "FinchMark의 핵심 워크플로, 형식 전략 및 확장 기능을 빠르게 살펴보세요.",
            dualModeTitle: "이중 모드 편집",
            dualModeDesc: "단축키나 하단 바의 </> 버튼을 통해 시각적(WYSIWYG) 모드와 소스 코드 모드를 매끄럽게 전환할 수 있습니다. 시각적 인터페이스는 활성 줄을 포함한 모든 Markdown 구문 기호를 숨기면서도, 숙련된 사용자가 즉시 렌더링되도록 Markdown 구문을 직접 입력하거나 툴바와 단축키를 사용할 수 있게 합니다. 소스 모드는 텍스트를 완전히 제어할 수 있습니다.",
            formatsTitle: ".md 및 .mdz 형식",
            formatsDesc: "FinchMark에서 .mdz는 문서와 에셋을 묶은 정의를 사용합니다. 본질적으로 .md 파일과 같은 위치의 \"document-name.assets\" 이미지 폴더를 담은 ZIP 아카이브이며, 어떤 압축 도구로든 열 수 있습니다. 저장은 내용에 따라 분기됩니다. 이미지가 없는 문서는 기본적으로 .md로 저장되고, 이미지가 포함된 제목 없는 문서는 기본적으로 .mdz로 저장됩니다(수동으로 .md로 전환할 수도 있습니다).",
            imagesTitle: "이미지",
            imagesDesc: "드래그 앤 드롭, 툴바 버튼, 키보드 단축키 또는 클립보드에서 직접 붙여넣기로 이미지를 삽입하세요. 표준 형식의 네이티브 렌더링 외에도 AVIF, HEIF/HEIC, JXL을 지원하며(네이티브 디코딩 우선, 폴백 시 자동 트랜스코드 캐싱), 일부 카메라 RAW 형식의 대용량 파일 미리보기 및 변환도 지원합니다.\n\n.md 모드에서는 기존 이미지 폴더(예: GitHub README)를 재사용하며, 그렇지 않으면 기본적으로 같은 위치의 \"document-name.assets\" 폴더에 저장됩니다. 변환 및 압축은 원본을 유지하고, 기존 에셋을 덮어쓰지 않으며, 중복 이름을 자동으로 변경하고, 오류를 격리하여 손상된 이미지 한 개가 문서를 막지 않도록 합니다.",
            clipboardTitle: "복사 및 붙여넣기",
            clipboardDesc: "복사 시 text/plain, text/html, text/markdown을 동시에 기록하여 대상 앱이 필요한 형식을 선택합니다. 일반 텍스트 대상(메모장, 채팅창)은 목록, 체크박스, 인용, 코드 펜스, 이미지 링크를 유지하면서 불필요한 서식 기호를 제거하고, 서식 있는 텍스트 편집기(Word, Notion)는 의미론적 서식을 유지합니다. 붙여넣기 역시 호환성이 높아 다른 편집기나 브라우저에서 복사한 내용이나 Markdown 소스로 직접 붙여넣은 내용도 서식을 유지하거나 Markdown 구조로 변환됩니다.",
            stackListTitle: "스택 목록",
            stackListDesc: "클릭 가능한 배지로 렌더링되는 (stack) / (stack:x) 마커를 사용하는 개발 노트 및 진행 중 작업을 위한 LIFO 할 일 목록입니다. Enter를 누르면 위에 새 항목이 삽입되고(줄 중간에서 나누면 뒷부분 텍스트가 위로 이동), 빈 항목에서 Enter를 누르거나 단축키를 사용하거나 아래 일반 콘텐츠를 클릭하면 목록에서 나옵니다. 코드 블록, 인용, 표, 수식 블록, Mermaid, 제목 또는 인라인 코드로 감싼 마커는 무시됩니다.",
            emojiTitle: "스마트 이모지",
            emojiDesc: "Ctrl + E 또는 툴바 오른쪽의 이모지 버튼으로 여세요. 선택 영역이나 주변 텍스트를 바탕으로 한 문맥 추천과 키워드 검색, 카테고리 탐색을 통해 빠르게 삽입할 수 있습니다.",
            extensionsTitle: "Markdown 구문 및 확장",
            extensionsDesc: "LaTeX 수식, Mermaid 다이어그램, 표, GitHub 알림, 각주 및 제어된 HTML 확장(kbd, br, sub, sup, ins, del, s, u, mark, details/summary, 제어된 img, 가벼운 div/span)을 지원하는 관대한 렌더링 계층을 사용합니다. 유효하지 않거나 안전하지 않은 마크업은 충돌하거나 내용을 삼키거나 수식 및 문서 레이아웃을 해치지 않고 일반 텍스트로 유지됩니다.",
            exportPrintTitle: "내보내기 및 인쇄",
            exportPrintDesc: "PDF 및 HTML 내보내기는 일관된 공유와 인쇄를 위해 항상 밝은 배경을 사용합니다(다크 모드는 순전히 UI 설정입니다). 플랫폼 간 일관되지 않은 네이티브 인쇄를 피하기 위해 FinchMark에는 내장 인쇄 대화상자가 없으며, Ctrl/Cmd+P로 PDF로 바로 내보낸 뒤 원하는 PDF 뷰어에서 인쇄할 수 있습니다.",
            tabsTitle: "탭 및 다중 문서",
            tabsDesc: "여러 문서를 한 번에 열거나 파일을 끌어다 놓아 열 수 있습니다. 탭은 다중 선택, 범위 선택, 드래그로 순서 변경을 지원하며, 외부 수정과 충돌할 때 실수로 덮어쓰는 것을 막기 위한 충돌 프롬프트를 표시합니다.",
            rtlTitle: "RTL 텍스트 지원",
            rtlDesc: "아랍어, 페르시아어, 히브리어 같은 오른쪽에서 왼쪽(RTL) 콘텐츠를 별도 설정 없이 자동으로 감지합니다. 각 단락, 제목, 목록, 인용, 표 셀이 방향을 독립적으로 판별하고 오른쪽에 정렬하므로 한 문서 내 다국어 콘텐츠가 서로 간섭하지 않습니다. UI, 메뉴, 대화상자, 소스 코드 보기는 항상 LTR을 유지하며, 코드, 수식, 다이어그램, 링크 같은 기계 콘텐츠는 RTL 문맥 때문에 왜곡되지 않습니다.",
        },

        // 소프트웨어 소개
        introductionContent: {
            heroTitle: "크로스 플랫폼 Markdown 편집기",
            heroSubtitle: "메모장보다 풍부하고, Word보다 단순하게 — 딱 알맞게.",
            whyTitle: "왜 만들었는가",
            whyP1: "성숙한 오피스 제품군과 더불어 Typora, MarkText, Obsidian, Notion 등 훌륭한 Markdown 편집기는 이미 많습니다. 각자 강점이 있으므로 단지 또 하나의 “더 나은 Markdown 편집기”를 만들기 위해 경쟁에 뛰어들 필요는 없습니다.",
            whyP2: "John Gruber가 Markdown을 선보인 지 20년이 넘으면서 기술 문서, 웹사이트, 지식 베이스, AI 워크플로에서 널리 쓰이게 되었습니다. 그럼에도 일상 사용자에게는 여전히 학습 곡선이 존재합니다.",
            whyP3: "**굵게**, # 제목, > 인용 — 이런 기호들이 Markdown 구문을 이루지만 많은 사람에게 장벽이 되기도 합니다. 정말 부족한 것은 일반 사용자와 파워 유저 모두를 위해 설계된 다재다능하고 쓰기 쉬운 편집기입니다.",
            whyP4: "답은 간단합니다. 구문은 줄이고, 글쓰기는 늘리는 것.",
            whyP5: "그래서 초보자도 바로 글을 쓰기 시작할 수 있는 깔끔한 시각적 인터페이스를 만들었습니다. 파워 유저에게는 완전한 키보드 단축키, Markdown 구문 입력, 소스 모드가 빠른 작업 흐름을 유지해 줍니다.",
            whyQuote: "Markdown 서식 구문의 최우선 설계 목표는 가능한 한 읽기 쉽게 만드는 것이다.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark는 이 비전을 이어갑니다 — Markdown을 쓰는 일도 그만큼 쉽게.",
            featuresTitle: "주요 기능",
            feature1Title: "풍부한 편집 경험",
            feature1Desc: "툴바, 플로팅 선택 툴바, 키보드 단축키, 스마트 이모지 추천, 다중 형식 복사 및 붙여넣기",
            feature2Title: "유연한 편집 모드",
            feature2Desc: "개요 보기, 디렉터리 트리, 읽기 전용 모드, 집중 모드, 타자기 모드, 소스 편집 모드",
            feature3Title: "효율적인 탭 관리",
            feature3Desc: "다중 탭, 끌어서 열기, 다중 선택, 범위 선택, 드래그로 순서 변경",
            feature4Title: "보안 및 세션 복구",
            feature4Desc: "로컬 AES-256-GCM 암호화 캐시, 충돌 또는 정전 후 자동 복구, 파일 충돌 프롬프트",
            feature5Title: "이미지 및 문서 형식",
            feature5Desc: "RAW 미리보기를 지원하는 HEIF, AVIF, JXL 이미지 렌더링, .mdz 패키징, PDF 및 HTML 내보내기",
            feature6Title: "스택 목록",
            feature6Desc: "개발 노트 및 진행 중 작업을 위한 LIFO 할 일 목록",
            author: "개발자: MaleyGoz",
            techStack: "기술 스택: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "프로젝트 URL: ",
        },

        // 업데이트 확인
        updatesPanel: {
            checkButton: "확인",
            checkingButton: "확인 중…",
            retryButton: "다시 시도",
            downloadButton: "다운로드",
            checkingMessage: "확인 중…",
            upToDateMessage: "최신 버전입니다",
            updateAvailableMessage: "새 버전: {version}",
            checkFailedPrefix: "실패",
            openReleasesLink: "릴리스",
        },

        // 개인정보 보호 및 보안
        intro: "FinchMark는 로컬 우선 및 개인정보 보호 우선 설계 철학을 따릅니다. 데이터는 전적으로 사용자의 통제 아래에 있습니다.",
        localTitle: "로컬 저장소 및 암호화",
        localDesc: "모든 캐시된 데이터, 탭 내용, 세션 상태 및 설정은 로컬에 저장되며 AES-256-GCM 암호화로 보호됩니다.",
        telemetryTitle: "원격 측정 및 추적 없음",
        telemetryDesc: "파일 내용, 사용 습관 또는 기기 정보를 수집하거나 업로드하지 않습니다. 백그라운드 원격 측정이나 행동 추적은 없습니다.",
        networkTitle: "네트워크 연결",
        networkDesc: "업데이트 확인 시 GitHub API에 연결하는 경우와 문서 내 원격 리소스로 인해 네트워크 요청이 발생할 수 있는 경우를 제외하면, 이 도구는 다른 네트워크 요청을 능동적으로 시작하지 않습니다.",
        sessionTitle: "세션 복구",
        sessionDesc: "열려 있는 일반 소형 파일 탭을 자동으로 암호화하여 캐시하므로, 예기치 않은 종료나 시스템 중단 후 이전 작업 세션을 복구할 수 있습니다.",
    },

    toolbar: {
        toolbarFloating: "플로팅 툴바",
        toolbarHidden: "툴바 숨기기",
        toolbarPinned: "상단에 고정",

        // 그룹 항목
        pasteGroup: "붙여넣기",
        formatGroup: "서식",
        headingGroup: "제목",
        listGroup: "목록",
        taskGroup: "작업 목록",
        quoteGroup: "인용",
        moreTools: "더 보기",

        // 붙여넣기 그룹
        paste: "붙여넣기",
        pasteAsPlainText: "일반 텍스트로 붙여넣기",
        copy: "복사",
        cut: "잘라내기",

        // 서식 그룹
        bold: "굵게",
        italic: "기울임꼴",
        strikethrough: "취소선",
        link: "링크",
        inlineCode: "인라인 코드",
        clearFormatting: "서식 지우기",

        // 제목 그룹
        h1: "제목 1",
        h2: "제목 2",
        h3: "제목 3",
        h4: "제목 4",

        // 목록 그룹
        unorderedList: "글머리 기호 목록",
        orderedList: "번호 매기기 목록",

        // 작업 목록 그룹
        taskList: "작업 목록",
        stackList: "스택 목록",

        // 단독 버튼
        image: "이미지",
        table: "표",

        // 더 보기 그룹
        blockquote: "인용 블록",
        codeBlock: "코드 블록",
        inlineMath: "인라인 수식",
        mathBlock: "수식 블록",
        mermaid: "Mermaid 다이어그램",
        thematicBreak: "가로선",

        // 이모지
        emojiPanel: "이모지",
        insertEmoji: "{emoji} 삽입"
    },

    editor: {
        welcomeTitle: "📝 FinchMark에 오신 것을 환영합니다",
        readOnlyModeToast: "읽기 전용 모드가 켜져 있어 편집할 수 없습니다. 편집하려면 오른쪽 아래의 🔒 버튼을 클릭하세요.",
        focusModeToast: "집중 모드가 켜져 있습니다. 종료하려면 오른쪽 아래의 🎯 버튼을 클릭하세요.",
        typewriterModeToast: "타자기 모드가 켜져 있습니다. 종료하려면 오른쪽 아래의 ⌨️ 버튼을 클릭하세요.",
        sourceCodeModeToast: "소스 코드 모드가 켜져 있습니다. 종료하려면 오른쪽 아래의 </> 버튼을 클릭하세요.",

        // 알림
        note: "참고",
        tip: "팁",
        important: "중요",
        caution: "주의",
        warning: "경고",

        // 찾기
        find: "찾기",
        replace: "바꾸기",
        replaceAll: "모두 바꾸기",
        next: "다음 일치 항목",
        previous: "이전 일치 항목",
        matchCase: "대/소문자 구분",
        matchWholeWord: "단어 단위로 일치",
        useRegularExpression: "정규식 사용",
        close: "닫기",
        toggleReplace: "바꾸기 전환",
        noResults: "결과 없음",
        searchResults: "일치 결과: ",

        // 컨텍스트 메뉴
        contextMenuUndo: "실행 취소",
        contextMenuRedo: "다시 실행",
        contextMenuCut: "잘라내기",
        contextMenuCopy: "복사",
        contextMenuPaste: "붙여넣기",
        contextMenuPasteAsPlainText: "일반 텍스트로 붙여넣기",
        contextMenuDelete: "삭제",
        contextMenuSelectAll: "모두 선택",

        // 표
        tableGroupInsert: "삽입",
        tableGroupMove: "이동",
        tableGroupDelete: "삭제",
        tableAlignLeft: "왼쪽 정렬",
        tableAlignCenter: "가운데 정렬",
        tableAlignRight: "오른쪽 정렬",
        tableInsertRowAbove: "위에 행 삽입",
        tableInsertRowBelow: "아래에 행 삽입",
        tableInsertColumnLeft: "왼쪽에 열 삽입",
        tableInsertColumnRight: "오른쪽에 열 삽입",
        tableMoveRowUp: "행 위로 이동",
        tableMoveRowDown: "행 아래로 이동",
        tableMoveColumnLeft: "열 왼쪽으로 이동",
        tableMoveColumnRight: "열 오른쪽으로 이동",
        tableDeleteRow: "행 삭제",
        tableDeleteColumn: "열 삭제",
        tableDeleteTable: "표 삭제",

        // 기타
        inlineMathEmptyState: "LaTeX 수식",
        mathBlockEmptyState: "클릭하여 LaTeX 수식 편집",
        inputLatex: "LaTeX 수식 입력",
        mermaidEmptyState: "클릭하여 Mermaid 다이어그램 편집",
        inputMermaid: "Mermaid 다이어그램 코드 입력",
        imageCompatibilityRiskHover: "{ext}은(는) 일부 시스템이나 보기에서 호환성 차이가 있어 제대로 렌더링되지 않을 수 있습니다",
        imageRawLargeFileHover: "{ext}은(는) 카메라 RAW 파일(대용량)이므로 로드하거나 미리 보기가 느릴 수 있습니다. JPG/PNG/WebP로 변환하거나 너비를 {maxWidth}px 이내로 유지하는 것을 고려하세요",
        imageLargeFileHover: "이미지 크기가 약 {size}(≥ 50MB)입니다. 로드하거나 스크롤할 때 느릴 수 있습니다",
        imageCaption: "캡션",
        imagePlaceholder: "캡션 추가…",
        convertLinkToImage: "이미지로 변환",
        imageRenderFailed: "{ext} 이미지를 표시할 수 없습니다. JPG로 변환한 뒤 다시 삽입하세요.",
        specialImageMenu: {
            convertToJpg: "JPG로 변환",
            convertToPng: "PNG로 변환",
            compressImage: "이미지 압축",
            convertAllFailed: "실패한 이미지 모두 변환",
            compressAll: "모든 이미지 압축",
        },
        specialImageSavedToast: "{fileName}을(를) 저장하고 링크를 업데이트했습니다(원본 유지)",
        specialImageNeedSavedDocToast: "이미지를 변환하거나 압축하기 전에 문서를 저장하세요",
        specialImageActionFailedToast: "이미지 변환 또는 압축에 실패했습니다. 원본이 유지됩니다",
        specialImageBatchSummaryToast: "완료: {converted}개 변환, {skipped}개 건너뜀, {failed}개 실패",

        copied: "복사됨",
        copy: "복사",

        // URL
        displayText: "표시 텍스트",
        URL: "URL",
    },

    modal: {
        okBtn: "확인",
        cancelBtn: "취소",
        shortcutHint: " + Enter로 확인",
        syntaxError: "구문 오류입니다. 확인한 후 다시 시도하세요"
    },

    document: {
        closeUnsavedTitle: "닫기 전에 {name}의 변경 사항을 저장하시겠습니까?",
        closeMissingTitle: "원본 파일 {name}이(가) 더 이상 존재하지 않습니다. 닫기 전에 새 파일로 저장하시겠습니까?",
        saveBtn: "저장",
        discardBtn: "버리기",

        externalModifiedTitle: "{name}이(가) 외부에서 수정되었습니다. 디스크에서 다시 로드하시겠습니까?",
        externalModifiedDesc: "현재 문서에 저장되지 않은 변경 사항이 있습니다. 다시 로드하면 메모리의 편집 내용이 덮어씌워집니다.",
        reloadBtn: "다시 로드",
        keepCurrentBtn: "현재 버전 유지",
        conflictTooltip: "디스크에서 외부 수정됨",

        saveFailedTitle: "{name}을(를) 저장하지 못했습니다. 다른 이름으로 저장하시겠습니까?",
        saveAsBtn: "다른 이름으로 저장",
        missingTooltip: "원본 파일이 없거나 폴더를 찾을 수 없습니다",

        openFailedTitle: "{name}을(를) 열지 못했습니다"
    },

    statusBar: {
        // 사이드바 툴팁
        editor: "편집기 모드",
        editorDescription: "Markdown 문서 편집",
        notebook: "노트북 모드",
        notebookDescription: "노트 정리 및 관리",
        outline: "개요",
        folder: "현재 폴더",

        // 글자 수 / 통계
        wordCountTitle: "글자 수",
        char: "자",
        chars: "자",
        word: "단어",
        words: "단어",
        block: "블록",
        blocks: "블록",
        line: "줄",
        lines: "줄",
        hour: "시간",
        hours: "시간",
        minute: "분",
        minutes: "분",
        readingTime: "예상 읽기 시간",
        saved: "저장됨",
        unsaved: "저장되지 않음",
        createdAt: "생성됨",
        modifiedAt: "수정됨",
        notSaved: "아직 저장되지 않음",

        // 모드 전환 텍스트
        editMode: "편집 모드",
        readOnlyMode: "읽기 전용",
        focusMode: "집중 모드",
        typewriterMode: "타자기 모드",
        sourceMode: "소스 코드",
        exitSourceMode: "소스 보기 종료",

        // 툴팁 텍스트
        tooltipLock: "문서 잠금(읽기 전용)\n안전한 읽기를 위해 실수로 편집되는 것을 방지합니다.",
        tooltipUnlock: "문서 잠금 해제(편집 가능)\n문서를 편집 가능한 상태로 복원합니다.",
        tooltipFocusMode: "집중 모드\n주변 텍스트를 어둡게 하고 현재 단락을 강조합니다.",
        tooltipTypewriterMode: "타자기 모드\n현재 입력 줄을 화면 세로 중앙에 유지합니다.",
        tooltipSourceEnter: "소스 코드 모드\n원시 Markdown 구문을 직접 보고 편집합니다.",
        tooltipSourceExit: "소스 모드 종료\n클릭하여 서식 있는 텍스트 보기로 돌아갑니다.",
        tooltipWordCount: "글자 수"
    },
    sidebar: {
        outline: "개요",
        recent: "최근 항목",
        folder: "폴더",
        parentDirectory: "상위 디렉터리",
        emptyOutline: "개요가 없습니다",
        noFolder: "저장되지 않음",
    },

    emoji: {
        ui: {
            searchPlaceholder: "이모지 검색",
            recommended: "추천",
            recently: "최근 사용",
            noResults: "일치하는 이모지가 없습니다",
            role: "역할",
        },
        role: {
            default: "일반",
            technical: "기술 및 엔지니어링",
            business: "비즈니스 및 관리",
            marketing: "마케팅 및 커뮤니케이션",
            education: "교육 및 연구",
            medical: "의료 및 헬스케어",
        },
        roleDescription: {
            default: "일상 메모, 개인 일기, 목록 및 일반 업무용",
            technical: "개발자, 엔지니어, IT 전문가 및 기술 연구자용",
            business: "프로젝트 관리자, 비즈니스 리더, 관리자, 인사, 재무 및 법률 전문가용",
            marketing: "마케터, 영업 전문가, 브랜드 전략가, 콘텐츠 제작자 및 디자이너용",
            education: "학생, 교사, 트레이너, 학술 연구자 및 지식 근로자용",
            medical: "의사, 간호사, 약사, 의학 연구자 및 의료 전문가용",
        },
        category: {
            status: "상태 및 알림",

            default: {
                documents: "문서 및 정리",
                tasks: "작업 및 진행",
                schedule: "시간 및 일정",
                communication: "소통 및 협업",
                daily: "일상생활",
                nature: "자연 및 여행",
                creativity: "창의성 및 취미",
            },
            technical: {
                development: "개발 및 코딩",
                devices: "시스템 및 장치",
                engineering: "엔지니어링 및 구축",
                debugging: "디버깅 및 문제 해결",
                network: "네트워크 및 연결",
                security: "보안 및 권한",
                release: "버전 및 릴리스",
            },
            business: {
                projects: "프로젝트 및 목표",
                meetings: "회의 및 일정 관리",
                documents: "문서 및 워크플로",
                finance: "재무 및 예산",
                compliance: "계약 및 컴플라이언스",
                team: "팀 및 인사",
                operations: "운영 및 물류",
            },
            marketing: {
                branding: "브랜딩 및 커뮤니케이션",
                design: "창의성 및 디자인",
                content: "콘텐츠 및 작성",
                promotion: "마케팅 및 프로모션",
                sales: "고객 및 영업",
                analytics: "분석 및 성장",
                media: "사진 및 미디어",
            },
            education: {
                learning: "학습 및 강좌",
                teaching: "교육 및 강의실",
                knowledge: "지식 및 노트",
                research: "연구 및 실험",
                science: "수학 및 과학",
                achievements: "성과 및 평가",
                thinking: "사고 및 탐구",
            },
            medical: {
                diagnosis: "진단 및 증상",
                treatment: "의료 및 치료",
                medication: "약물 및 처방",
                anatomy: "인체 및 해부학",
                examination: "검사 및 건강 지표",
                wellness: "건강 및 웰니스",
                protection: "의학 연구 및 보호",
            },
        },
    },

    export: {
        exportHtmlSuccess: "HTML을 내보냈습니다",
        exportHtmlError: "HTML 내보내기에 실패했습니다",
        exportHtmlNoDoc: "열린 문서가 없습니다",
        exportHtmlEditorNotReady: "편집기가 준비되지 않아 내보낼 수 없습니다",
        exportHtmlPartialImageFailed: "내보냈지만 이미지 {count}개를 복사하지 못했습니다",
        exportHtmlDefaultTitle: "제목 없는 문서",
        exportPDFSuccess: "PDF를 내보냈습니다",
        exportPDFError: "PDF 내보내기에 실패했습니다",
    },

    notebook: {
        collapseSidebar: "사이드바 접기",
        expandSidebar: "사이드바 펼치기",
        newSection: "새 섹션",
        newSectionGroup: "새 섹션 그룹",
        newNotebook: "새 노트북",
        openNotebook: "노트북 열기",
        newPage: "새 페이지",
        sortNone: "없음",
        sortAlphabetical: "알파벳순",
        sortCreatedAt: "생성일",
        sortUpdatedAt: "수정일",
    }
}
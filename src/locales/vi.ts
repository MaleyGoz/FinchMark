// src/locales/vi.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "Menu",
        save: "Lưu",
        undo: "Hoàn tác",
        redo: "Làm lại",
        search: "Tìm kiếm",
        newTab: "Tab mới",
        newTabName: "Chưa đặt tên",
        closeTab: "Đóng tab",
        closeOtherTabs: "Đóng các tab khác",
        closeTabsToRight: "Đóng các tab bên phải",
        closeAllTabs: "Đóng tất cả tab",
        restoreClosedTab: "Mở lại tab đã đóng",
        openContainingFolder: "Mở vị trí tệp",
        rename: "Đổi tên",
        quickActionsTitle: "Hiển thị thao tác nhanh",
    },
    menu: {
        new: "Mới",
        open: "Mở",
        recent: "Gần đây",
        save: "Lưu",
        saveAs: "Lưu thành",
        exportPdf: "Xuất ra PDF",
        exportHtml: "Xuất ra HTML",
        settings: "Cài đặt",
        help: "Trợ giúp",
        about: "Giới thiệu FinchMark",

        // Gần đây
        recentEmpty: "Không có tệp gần đây",
        recordHistory: "Ghi lịch sử",
        clearHistory: "Xóa lịch sử",

        macOSMenu: {
            file: "Tệp",
            edit: "Chỉnh sửa",
            window: "Cửa sổ",
            minimize: "Thu nhỏ",
            zoom: "Thu phóng",
            closeWindow: "Đóng cửa sổ",
            hide: "Ẩn FinchMark",
            hideOthers: "Ẩn các cửa sổ khác",
            showAll: "Hiện tất cả",
            quit: "Thoát FinchMark",
        },
    },

    settings: {
        // Nhóm điều hướng
        groupSettings: "Cài đặt",
        groupHelp: "Trợ giúp",
        groupAbout: "Giới thiệu FinchMark",

        // Cài đặt
        language: "Ngôn ngữ",
        appearance: "Giao diện",
        topbar: "Thanh trên",
        toolbar: "Thanh công cụ",

        // Trợ giúp
        shortcuts: "Phím tắt",
        guide: "Hướng dẫn tính năng",

        // Giới thiệu
        introduction: "Giới thiệu",
        privacy: "Quyền riêng tư và bảo mật",
        licenses: "Giấy phép",
        updates: "Kiểm tra cập nhật",

        // Giao diện
        light: "Sáng",
        dark: "Tối",
        system: "Hệ thống",
        editorBackground: "Nền trình soạn thảo",
        customColors: "Màu tùy chỉnh",
        markdownBackground: "Vùng tài liệu",
        canvasBackground: "Vùng khung vẽ",
        resetAppearance: "Khôi phục mặc định",
        presets: {
            classic: "Giấy cổ điển",
            warm: "Đọc tông ấm",
            minimal: "Tối giản liền mạch",
            cool: "Xám xanh mát",
            graphite: "Than chì cổ điển",
            midnight: "Xanh nửa đêm",
            warmDark: "Than ấm",
            immersive: "Tối nhập vai",
        },

        // Phím tắt
        shortcutsPanel: {
            categoryFileAndTabs: "Tệp và tab",
            categoryView: "Hiển thị",
            categoryGeneralEdit: "Chỉnh sửa chung",
            categoryTextFormat: "Định dạng văn bản",
            categoryInsertElements: "Chèn thành phần",
            categoryTable: "Thao tác bảng",
            categoryOther: "Khác",
            switchNextTab: "Chuyển sang tab tiếp theo",
            headings: "Tiêu đề H1 / H2 / H3 / H4",
            tableHint: "Hoạt động khi con trỏ nằm trong bảng",
            quitApp: "Thoát ứng dụng",
            closeOverlay: "Đóng Tìm kiếm / Menu / Popover chỉnh sửa",
        },

        // Hướng dẫn tính năng
        guidePanel: {
            title: "Hướng dẫn tính năng",
            subtitle: "Tổng quan nhanh về quy trình cốt lõi, chiến lược định dạng và tiện ích mở rộng của FinchMark.",
            dualModeTitle: "Chỉnh sửa chế độ kép",
            dualModeDesc: "Chuyển đổi mượt mà giữa chế độ trực quan (WYSIWYG) và chế độ mã nguồn qua phím tắt hoặc nút </> ở thanh dưới. Giao diện trực quan ẩn mọi ký hiệu cú pháp Markdown — kể cả trên dòng đang hoạt động — nhưng vẫn cho phép người dùng thành thạo gõ trực tiếp cú pháp Markdown để hiển thị ngay hoặc dùng thanh công cụ và phím tắt. Chế độ mã nguồn cho phép kiểm soát toàn bộ văn bản.",
            formatsTitle: "Định dạng .md và .mdz",
            formatsDesc: "Trong FinchMark, .mdz sử dụng định nghĩa gộp tài liệu và tài nguyên — về bản chất là tệp lưu trữ ZIP chứa tệp .md và thư mục ảnh đi kèm \"document-name.assets\", có thể mở bằng bất kỳ công cụ nén nào. Việc lưu tùy thuộc vào nội dung: tài liệu không có ảnh mặc định dùng .md, còn tài liệu chưa đặt tên có ảnh mặc định dùng .mdz (vẫn có thể chuyển thủ công sang .md).",
            imagesTitle: "Hình ảnh",
            imagesDesc: "Chèn ảnh bằng kéo thả, nút trên thanh công cụ, phím tắt hoặc dán trực tiếp từ clipboard. Ngoài hiển thị gốc cho các định dạng chuẩn, ứng dụng hỗ trợ AVIF, HEIF/HEIC và JXL (ưu tiên giải mã gốc, tự động đệm chuyển mã khi dự phòng), cùng xem trước và chuyển đổi tệp lớn của một số định dạng RAW máy ảnh.\n\nỞ chế độ .md, các thư mục ảnh hiện có (như trong GitHub README) sẽ được dùng lại; nếu không, ảnh mặc định được lưu vào thư mục đi kèm \"document-name.assets\". Chuyển đổi và nén giữ nguyên bản gốc, không bao giờ ghi đè tài nguyên hiện có, tự động đổi tên tệp trùng và cô lập lỗi để một ảnh hỏng không làm chặn tài liệu.",
            clipboardTitle: "Sao chép và dán",
            clipboardDesc: "Sao chép ghi đồng thời text/plain, text/html và text/markdown để ứng dụng đích chọn định dạng phù hợp: đích văn bản thuần (Notepad, khung chat) bỏ ký hiệu định dạng dư thừa nhưng giữ danh sách, hộp kiểm, trích dẫn, khối mã và liên kết ảnh; trình soạn thảo văn bản đa dạng thức (Word, Notion) giữ định dạng ngữ nghĩa. Dán cũng tương thích tương tự: nội dung sao chép từ trình soạn thảo khác hoặc trình duyệt, hay dán trực tiếp dưới dạng mã nguồn Markdown, đều giữ định dạng hoặc chuyển thành cấu trúc Markdown.",
            stackListTitle: "Danh sách Stack",
            stackListDesc: "Danh sách việc cần làm LIFO cho ghi chú phát triển và tác vụ đang làm, dùng thẻ (stack) / (stack:x) hiển thị như huy hiệu có thể nhấp. Nhấn Enter để chèn mục mới phía trên (nếu tách giữa dòng, phần văn bản sau sẽ chuyển lên trên); nhấn Enter trên mục trống, dùng phím tắt hoặc nhấp vào nội dung thường bên dưới để thoát danh sách. Các thẻ nằm trong khối mã, trích dẫn, bảng, khối toán học, Mermaid, tiêu đề hoặc mã nội tuyến sẽ bị bỏ qua.",
            emojiTitle: "Emoji thông minh",
            emojiDesc: "Mở bằng Ctrl + E hoặc nút Emoji ở bên phải thanh công cụ. Cung cấp gợi ý theo ngữ cảnh dựa trên vùng chọn hoặc văn bản lân cận, kèm tìm kiếm theo từ khóa và duyệt theo danh mục để chèn nhanh.",
            extensionsTitle: "Cú pháp Markdown và tiện ích mở rộng",
            extensionsDesc: "Sử dụng lớp hiển thị linh hoạt hỗ trợ toán học LaTeX, sơ đồ Mermaid, bảng, GitHub Alerts, chú thích cuối trang và tiện ích mở rộng HTML có kiểm soát (kbd, br, sub, sup, ins, del, s, u, mark, details/summary, img có kiểm soát và div/span gọn nhẹ). Đánh dấu không hợp lệ hoặc không an toàn vẫn giữ nguyên dạng văn bản thuần mà không gây sập, nuốt nội dung hay làm hỏng công thức và bố cục tài liệu.",
            exportPrintTitle: "Xuất và in",
            exportPrintDesc: "Xuất PDF và HTML luôn dùng nền sáng để chia sẻ và in ấn nhất quán (chế độ tối chỉ là thiết lập giao diện). Để tránh in gốc không đồng nhất giữa các nền tảng, FinchMark không có hộp thoại in tích hợp; Ctrl/Cmd+P xuất thẳng ra PDF để bạn in từ bất kỳ trình xem PDF nào.",
            tabsTitle: "Tab và đa tài liệu",
            tabsDesc: "Mở nhiều tài liệu cùng lúc hoặc kéo tệp vào để mở. Tab hỗ trợ chọn nhiều, chọn theo khoảng và sắp xếp lại bằng kéo thả, kèm nhắc nhở xung đột khi thay đổi bên ngoài va chạm để tránh ghi đè nhầm.",
            rtlTitle: "Hỗ trợ văn bản RTL",
            rtlDesc: "Tự động nhận diện nội dung từ phải sang trái (RTL) như tiếng Ả Rập, Ba Tư và Do Thái mà không cần cấu hình. Mỗi đoạn, tiêu đề, danh sách, trích dẫn và ô bảng tự xác định hướng và căn phải độc lập, giúp nội dung đa ngôn ngữ trong cùng tài liệu không ảnh hưởng lẫn nhau. Giao diện, menu, hộp thoại và chế độ xem mã nguồn luôn là LTR, và nội dung kỹ thuật như mã, toán học, sơ đồ và liên kết không bị bóp méo bởi ngữ cảnh RTL.",
        },

        // Giới thiệu phần mềm
        introductionContent: {
            heroTitle: "Trình soạn thảo Markdown đa nền tảng",
            heroSubtitle: "Phong phú hơn Notepad, đơn giản hơn Word — vừa vặn.",
            whyTitle: "Lý do ra đời",
            whyP1: "Đã có nhiều trình soạn thảo Markdown xuất sắc — Typora, MarkText, Obsidian và Notion — bên cạnh các bộ văn phòng hoàn thiện. Mỗi công cụ có thế mạnh riêng, nên không cần lao vào cuộc đua chỉ để tạo thêm một \"trình soạn thảo Markdown tốt hơn\".",
            whyP2: "Hơn hai thập kỷ kể từ khi John Gruber giới thiệu Markdown, nó đã được dùng rộng rãi trong tài liệu kỹ thuật, website, cơ sở tri thức và quy trình AI. Tuy nhiên vẫn còn một vấn đề: nó vẫn có đường cong học tập đối với người dùng hằng ngày.",
            whyP3: "**Đậm**, # Tiêu đề, > Trích dẫn — các ký hiệu này tạo nên cú pháp Markdown, nhưng cũng có thể cản trở nhiều người. Thứ thực sự thiếu là một trình soạn thảo linh hoạt, dễ dùng được thiết kế cho cả người dùng phổ thông lẫn người dùng nâng cao.",
            whyP4: "Câu trả lời rất đơn giản: ít cú pháp hơn, viết nhiều hơn.",
            whyP5: "Vì vậy tôi đã xây dựng giao diện trực quan gọn gàng để người mới bắt đầu viết ngay. Với người dùng nâng cao, phím tắt đầy đủ, nhập cú pháp Markdown và chế độ mã nguồn giúp mọi thứ luôn nhanh chóng.",
            whyQuote: "Mục tiêu thiết kế hàng đầu của cú pháp định dạng Markdown là làm cho nó dễ đọc nhất có thể.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark tiếp nối tầm nhìn đó — khiến việc viết Markdown cũng dễ dàng như vậy.",
            featuresTitle: "Tính năng nổi bật",
            feature1Title: "Trải nghiệm soạn thảo phong phú",
            feature1Desc: "Thanh công cụ, thanh chọn nổi, phím tắt, gợi ý emoji thông minh, sao chép và dán đa định dạng",
            feature2Title: "Chế độ chỉnh sửa linh hoạt",
            feature2Desc: "Xem dàn ý, cây thư mục, chế độ chỉ đọc, chế độ tập trung, chế độ máy đánh chữ, chế độ sửa mã nguồn",
            feature3Title: "Quản lý tab hiệu quả",
            feature3Desc: "Đa tab, kéo thả để mở, chọn nhiều, chọn theo khoảng, sắp xếp lại bằng kéo thả",
            feature4Title: "Bảo mật và khôi phục phiên",
            feature4Desc: "Bộ nhớ đệm cục bộ mã hóa AES-256-GCM, tự động khôi phục sau sập nguồn hoặc mất điện, nhắc nhở xung đột tệp",
            feature5Title: "Định dạng ảnh và tài liệu",
            feature5Desc: "Hiển thị HEIF, AVIF và JXL kèm xem trước RAW, đóng gói .mdz, xuất PDF và HTML",
            feature6Title: "Danh sách Stack",
            feature6Desc: "Danh sách việc cần làm LIFO cho ghi chú phát triển và tác vụ đang làm",
            author: "Tác giả: MaleyGoz",
            techStack: "Ngăn xếp công nghệ: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "URL dự án: ",
        },

        // Kiểm tra cập nhật
        updatesPanel: {
            checkButton: "Kiểm tra",
            checkingButton: "Đang kiểm tra…",
            retryButton: "Thử lại",
            downloadButton: "Tải xuống",
            checkingMessage: "Đang kiểm tra…",
            upToDateMessage: "Đã cập nhật",
            updateAvailableMessage: "Mới: {version}",
            checkFailedPrefix: "Thất bại",
            openReleasesLink: "Bản phát hành",
        },

        // Quyền riêng tư và bảo mật
        intro: "FinchMark theo đuổi triết lý thiết kế ưu tiên cục bộ và ưu tiên quyền riêng tư. Dữ liệu của bạn hoàn toàn nằm trong tầm kiểm soát của bạn.",
        localTitle: "Lưu trữ cục bộ và mã hóa",
        localDesc: "Mọi dữ liệu đệm, nội dung tab, trạng thái phiên và cài đặt đều được lưu cục bộ và bảo vệ bằng mã hóa AES-256-GCM.",
        telemetryTitle: "Không đo từ xa và không theo dõi",
        telemetryDesc: "Chúng tôi không thu thập hay tải lên nội dung tệp, thói quen sử dụng hoặc thông tin thiết bị. Không có đo từ xa chạy nền hay theo dõi hành vi.",
        networkTitle: "Kết nối mạng",
        networkDesc: "Ngoại trừ việc kết nối tới GitHub API khi kiểm tra cập nhật và khả năng tài nguyên từ xa trong tài liệu tạo ra yêu cầu mạng, công cụ này sẽ không chủ động khởi tạo yêu cầu mạng nào khác.",
        sessionTitle: "Khôi phục phiên",
        sessionDesc: "Tự động mã hóa và lưu đệm mọi tab tệp nhỏ thông thường đang mở, giúp bạn khôi phục phiên làm việc trước đó sau khi đóng bất ngờ hoặc gián đoạn hệ thống.",
    },

    toolbar: {
        toolbarFloating: "Thanh công cụ nổi",
        toolbarHidden: "Ẩn thanh công cụ",
        toolbarPinned: "Ghim lên trên",

        // Mục nhóm
        pasteGroup: "Dán",
        formatGroup: "Định dạng",
        headingGroup: "Tiêu đề",
        listGroup: "Danh sách",
        taskGroup: "Danh sách tác vụ",
        quoteGroup: "Trích dẫn",
        moreTools: "Thêm",

        // Nhóm Dán
        paste: "Dán",
        pasteAsPlainText: "Dán dạng văn bản thuần",
        copy: "Sao chép",
        cut: "Cắt",

        // Nhóm Định dạng
        bold: "Đậm",
        italic: "Nghiêng",
        strikethrough: "Gạch ngang",
        link: "Liên kết",
        inlineCode: "Mã nội tuyến",
        clearFormatting: "Xóa định dạng",

        // Nhóm Tiêu đề
        h1: "Tiêu đề 1",
        h2: "Tiêu đề 2",
        h3: "Tiêu đề 3",
        h4: "Tiêu đề 4",

        // Nhóm Danh sách
        unorderedList: "Danh sách dấu đầu dòng",
        orderedList: "Danh sách đánh số",

        // Nhóm Danh sách tác vụ
        taskList: "Danh sách tác vụ",
        stackList: "Danh sách Stack",

        // Nút độc lập
        image: "Hình ảnh",
        table: "Bảng",

        // Nhóm Thêm
        blockquote: "Khối trích dẫn",
        codeBlock: "Khối mã",
        inlineMath: "Toán học nội tuyến",
        mathBlock: "Khối toán học",
        mermaid: "Sơ đồ Mermaid",
        thematicBreak: "Đường phân cách ngang",

        // Emoji
        emojiPanel: "Emoji",
        insertEmoji: "Chèn {emoji}"
    },

    editor: {
        welcomeTitle: "📝 Chào mừng đến với FinchMark",
        readOnlyModeToast: "Chế độ chỉ đọc đang bật; chỉnh sửa đã bị tắt. Để chỉnh sửa, hãy nhấp vào nút 🔒 ở góc dưới bên phải.",
        focusModeToast: "Chế độ tập trung đang bật. Để thoát, hãy nhấp vào nút 🎯 ở góc dưới bên phải.",
        typewriterModeToast: "Chế độ máy đánh chữ đang bật. Để thoát, hãy nhấp vào nút ⌨️ ở góc dưới bên phải.",
        sourceCodeModeToast: "Chế độ mã nguồn đang bật. Để thoát, hãy nhấp vào nút </> ở góc dưới bên phải.",

        // Cảnh báo
        note: "Ghi chú",
        tip: "Mẹo",
        important: "Quan trọng",
        caution: "Thận trọng",
        warning: "Cảnh báo",

        // Tìm
        find: "Tìm",
        replace: "Thay thế",
        replaceAll: "Thay thế tất cả",
        next: "Kết quả tiếp theo",
        previous: "Kết quả trước",
        matchCase: "Phân biệt chữ hoa/thường",
        matchWholeWord: "Khớp toàn bộ từ",
        useRegularExpression: "Dùng biểu thức chính quy",
        close: "Đóng",
        toggleReplace: "Bật/tắt thay thế",
        noResults: "Không có kết quả",
        searchResults: "Kết quả khớp: ",

        // Menu ngữ cảnh
        contextMenuUndo: "Hoàn tác",
        contextMenuRedo: "Làm lại",
        contextMenuCut: "Cắt",
        contextMenuCopy: "Sao chép",
        contextMenuPaste: "Dán",
        contextMenuPasteAsPlainText: "Dán dạng văn bản thuần",
        contextMenuDelete: "Xóa",
        contextMenuSelectAll: "Chọn tất cả",

        // Bảng
        tableGroupInsert: "Chèn",
        tableGroupMove: "Di chuyển",
        tableGroupDelete: "Xóa",
        tableAlignLeft: "Căn trái",
        tableAlignCenter: "Căn giữa",
        tableAlignRight: "Căn phải",
        tableInsertRowAbove: "Chèn hàng phía trên",
        tableInsertRowBelow: "Chèn hàng phía dưới",
        tableInsertColumnLeft: "Chèn cột bên trái",
        tableInsertColumnRight: "Chèn cột bên phải",
        tableMoveRowUp: "Chuyển hàng lên",
        tableMoveRowDown: "Chuyển hàng xuống",
        tableMoveColumnLeft: "Chuyển cột sang trái",
        tableMoveColumnRight: "Chuyển cột sang phải",
        tableDeleteRow: "Xóa hàng",
        tableDeleteColumn: "Xóa cột",
        tableDeleteTable: "Xóa bảng",

        // Khác
        inlineMathEmptyState: "Công thức LaTeX",
        mathBlockEmptyState: "Nhấp để sửa công thức LaTeX",
        inputLatex: "Nhập công thức LaTeX",
        mermaidEmptyState: "Nhấp để sửa sơ đồ Mermaid",
        inputMermaid: "Nhập mã sơ đồ Mermaid",
        imageCompatibilityRiskHover: "{ext} có thể gặp khác biệt tương thích trên một số hệ thống hoặc khung nhìn và hiển thị không đúng",
        imageRawLargeFileHover: "{ext} là tệp RAW máy ảnh (tệp lớn) nên có thể tải hoặc xem trước chậm; hãy cân nhắc chuyển sang JPG/PNG/WebP hoặc giữ chiều rộng trong {maxWidth}px",
        imageLargeFileHover: "Kích thước ảnh khoảng {size} (≥ 50 MB); tải hoặc cuộn có thể chậm hơn",
        imageCaption: "Chú thích",
        imagePlaceholder: "Thêm chú thích…",
        convertLinkToImage: "Chuyển thành hình ảnh",
        imageRenderFailed: "Không thể hiển thị ảnh {ext}. Hãy chuyển sang JPG và chèn lại.",
        specialImageMenu: {
            convertToJpg: "Chuyển sang JPG",
            convertToPng: "Chuyển sang PNG",
            compressImage: "Nén ảnh",
            convertAllFailed: "Chuyển tất cả ảnh lỗi",
            compressAll: "Nén tất cả ảnh",
        },
        specialImageSavedToast: "Đã lưu {fileName} và cập nhật liên kết (giữ nguyên bản gốc)",
        specialImageNeedSavedDocToast: "Vui lòng lưu tài liệu trước khi chuyển đổi hoặc nén ảnh",
        specialImageActionFailedToast: "Chuyển đổi hoặc nén ảnh thất bại; giữ nguyên bản gốc",
        specialImageBatchSummaryToast: "Xong: {converted} đã chuyển, {skipped} đã bỏ qua, {failed} lỗi",

        copied: "Đã sao chép",
        copy: "Sao chép",

        // URL
        displayText: "Văn bản hiển thị",
        URL: "URL",
    },

    modal: {
        okBtn: "OK",
        cancelBtn: "Hủy",
        shortcutHint: " + Enter để xác nhận",
        syntaxError: "Lỗi cú pháp, vui lòng kiểm tra và thử lại"
    },

    document: {
        closeUnsavedTitle: "Lưu thay đổi trong {name} trước khi đóng?",
        closeMissingTitle: "Tệp gốc {name} không còn tồn tại. Bạn có muốn lưu thành tệp mới trước khi đóng không?",
        saveBtn: "Lưu",
        discardBtn: "Bỏ qua",

        externalModifiedTitle: "{name} đã bị sửa từ bên ngoài. Tải lại từ đĩa?",
        externalModifiedDesc: "Tài liệu hiện tại có thay đổi chưa lưu. Tải lại sẽ ghi đè các chỉnh sửa trong bộ nhớ.",
        reloadBtn: "Tải lại",
        keepCurrentBtn: "Giữ bản hiện tại",
        conflictTooltip: "Bị sửa từ bên ngoài trên đĩa",

        saveFailedTitle: "Không thể lưu {name}. Lưu thành?",
        saveAsBtn: "Lưu thành",
        missingTooltip: "Thiếu tệp gốc hoặc không tìm thấy thư mục",

        openFailedTitle: "Không thể mở {name}"
    },

    statusBar: {
        // Tooltip thanh bên
        editor: "Chế độ soạn thảo",
        editorDescription: "Chỉnh sửa tài liệu Markdown",
        notebook: "Chế độ sổ tay",
        notebookDescription: "Sắp xếp và quản lý ghi chú",
        outline: "Dàn ý",
        folder: "Thư mục hiện tại",

        // Đếm từ / thống kê
        wordCountTitle: "Số từ",
        char: "ký tự",
        chars: "ký tự",
        word: "từ",
        words: "từ",
        block: "khối",
        blocks: "khối",
        line: "dòng",
        lines: "dòng",
        hour: "giờ",
        hours: "giờ",
        minute: "phút",
        minutes: "phút",
        readingTime: "Thời gian đọc ước tính",
        saved: "Đã lưu",
        unsaved: "Chưa lưu",
        createdAt: "Đã tạo",
        modifiedAt: "Đã sửa",
        notSaved: "Chưa lưu",

        // Chuyển chế độ
        editMode: "Chế độ chỉnh sửa",
        readOnlyMode: "Chỉ đọc",
        focusMode: "Chế độ tập trung",
        typewriterMode: "Chế độ máy đánh chữ",
        sourceMode: "Mã nguồn",
        exitSourceMode: "Thoát chế độ xem mã nguồn",

        // Tooltip
        tooltipLock: "Khóa tài liệu (chỉ đọc)\nNgăn chỉnh sửa nhầm để đọc an toàn.",
        tooltipUnlock: "Mở khóa tài liệu (có thể sửa)\nKhôi phục tài liệu về trạng thái có thể chỉnh sửa.",
        tooltipFocusMode: "Chế độ tập trung\nLàm mờ văn bản xung quanh và làm nổi bật đoạn hiện tại.",
        tooltipTypewriterMode: "Chế độ máy đánh chữ\nGiữ dòng đang gõ căn giữa theo chiều dọc trên màn hình.",
        tooltipSourceEnter: "Chế độ mã nguồn\nXem và sửa trực tiếp cú pháp Markdown thô.",
        tooltipSourceExit: "Thoát chế độ mã nguồn\nNhấp để quay lại chế độ xem văn bản đa dạng thức.",
        tooltipWordCount: "Số từ"
    },
    sidebar: {
        outline: "Dàn ý",
        recent: "Gần đây",
        folder: "Thư mục",
        parentDirectory: "Thư mục cha",
        emptyOutline: "Không có dàn ý",
        noFolder: "Chưa lưu",
    },

    emoji: {
        ui: {
            searchPlaceholder: "Tìm emoji",
            recommended: "Đề xuất",
            recently: "Dùng gần đây",
            noResults: "Không có emoji khớp",
            role: "Vai trò",
        },
        role: {
            default: "Chung",
            technical: "Công nghệ và kỹ thuật",
            business: "Kinh doanh và quản trị",
            marketing: "Marketing và truyền thông",
            education: "Giáo dục và nghiên cứu",
            medical: "Y tế và sức khỏe",
        },
        roleDescription: {
            default: "Cho ghi chú hằng ngày, nhật ký cá nhân, danh sách và công việc chung",
            technical: "Cho nhà phát triển, kỹ sư, chuyên gia CNTT và nhà nghiên cứu kỹ thuật",
            business: "Cho quản lý dự án, lãnh đạo doanh nghiệp, hành chính, nhân sự, tài chính và pháp chế",
            marketing: "Cho marketing, bán hàng, chiến lược thương hiệu, người sáng tạo nội dung và nhà thiết kế",
            education: "Cho học sinh, sinh viên, giảng viên, nhà nghiên cứu học thuật và tri thức",
            medical: "Cho bác sĩ, điều dưỡng, dược sĩ, nhà nghiên cứu y khoa và nhân viên y tế",
        },
        category: {
            status: "Trạng thái và cảnh báo",

            default: {
                documents: "Tài liệu và sắp xếp",
                tasks: "Tác vụ và tiến độ",
                schedule: "Thời gian và lịch trình",
                communication: "Giao tiếp và cộng tác",
                daily: "Đời sống hằng ngày",
                nature: "Thiên nhiên và du lịch",
                creativity: "Sáng tạo và sở thích",
            },
            technical: {
                development: "Phát triển và mã hóa",
                devices: "Hệ thống và thiết bị",
                engineering: "Kỹ thuật và xây dựng",
                debugging: "Gỡ lỗi và khắc phục sự cố",
                network: "Mạng và kết nối",
                security: "Bảo mật và phân quyền",
                release: "Phiên bản và phát hành",
            },
            business: {
                projects: "Dự án và mục tiêu",
                meetings: "Họp và lập kế hoạch",
                documents: "Tài liệu và quy trình",
                finance: "Tài chính và ngân sách",
                compliance: "Hợp đồng và tuân thủ",
                team: "Đội ngũ và nhân sự",
                operations: "Vận hành và hậu cần",
            },
            marketing: {
                branding: "Thương hiệu và truyền thông",
                design: "Sáng tạo và thiết kế",
                content: "Nội dung và viết lách",
                promotion: "Marketing và quảng bá",
                sales: "Khách hàng và bán hàng",
                analytics: "Phân tích và tăng trưởng",
                media: "Nhiếp ảnh và truyền thông",
            },
            education: {
                learning: "Học tập và khóa học",
                teaching: "Giảng dạy và lớp học",
                knowledge: "Kiến thức và ghi chú",
                research: "Nghiên cứu và thí nghiệm",
                science: "Toán học và khoa học",
                achievements: "Thành tựu và đánh giá",
                thinking: "Tư duy và khám phá",
            },
            medical: {
                diagnosis: "Chẩn đoán và triệu chứng",
                treatment: "Chăm sóc và điều trị",
                medication: "Thuốc và đơn thuốc",
                anatomy: "Cơ thể và giải phẫu",
                examination: "Xét nghiệm và chỉ số sức khỏe",
                wellness: "Sức khỏe và thể chất",
                protection: "Nghiên cứu y khoa và bảo vệ",
            },
        },
    },

    export: {
        exportHtmlSuccess: "Đã xuất HTML",
        exportHtmlError: "Xuất HTML thất bại",
        exportHtmlNoDoc: "Không có tài liệu nào đang mở",
        exportHtmlEditorNotReady: "Trình soạn thảo chưa sẵn sàng — không thể xuất",
        exportHtmlPartialImageFailed: "Đã xuất, nhưng {count} ảnh không thể sao chép",
        exportHtmlDefaultTitle: "Tài liệu chưa đặt tên",
        exportPDFSuccess: "Đã xuất PDF",
        exportPDFError: "Xuất PDF thất bại",
    },

    notebook: {
        collapseSidebar: "Thu gọn thanh bên",
        expandSidebar: "Mở rộng thanh bên",
        newSection: "Phần mới",
        newSectionGroup: "Nhóm phần mới",
        newNotebook: "Sổ tay mới",
        openNotebook: "Mở sổ tay",
        newPage: "Trang mới",
        sortNone: "Không có",
        sortAlphabetical: "Theo bảng chữ cái",
        sortCreatedAt: "Ngày tạo",
        sortUpdatedAt: "Ngày sửa",
    }
}
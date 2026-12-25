// src/locales/id.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "Menu",
        save: "Simpan",
        undo: "Urungkan",
        redo: "Ulangi",
        search: "Cari",
        newTab: "Tab Baru",
        newTabName: "Tanpa Judul",
        closeTab: "Tutup Tab",
        closeOtherTabs: "Tutup Tab Lainnya",
        closeTabsToRight: "Tutup Tab di Sebelah Kanan",
        closeAllTabs: "Tutup Semua Tab",
        restoreClosedTab: "Buka Kembali Tab yang Ditutup",
        openContainingFolder: "Buka Lokasi File",
        rename: "Ganti Nama",
        quickActionsTitle: "Tampilkan Tindakan Cepat",
    },
    menu: {
        new: "Baru",
        open: "Buka",
        recent: "Terbaru",
        save: "Simpan",
        saveAs: "Simpan Sebagai",
        exportPdf: "Ekspor sebagai PDF",
        exportHtml: "Ekspor sebagai HTML",
        settings: "Pengaturan",
        help: "Bantuan",
        about: "Tentang FinchMark",

        // Terbaru
        recentEmpty: "Tidak ada file terbaru",
        recordHistory: "Catat Riwayat",
        clearHistory: "Hapus Riwayat",

        macOSMenu: {
            file: "File",
            edit: "Edit",
            window: "Jendela",
            minimize: "Perkecil",
            zoom: "Perbesar",
            closeWindow: "Tutup Jendela",
            hide: "Sembunyikan",
            hideOthers: "Sembunyikan Lainnya",
            showAll: "Tampilkan Semua",
            quit: "Keluar",
        },
    },

    settings: {
        // Grup navigasi
        groupSettings: "Pengaturan",
        groupHelp: "Bantuan",
        groupAbout: "Tentang FinchMark",

        // Pengaturan
        language: "Bahasa",
        appearance: "Tampilan",
        topbar: "Bilah Atas",
        toolbar: "Bilah Alat",

        // Bantuan
        shortcuts: "Pintasan Keyboard",
        guide: "Panduan Fitur",

        // Tentang
        introduction: "Pengantar",
        privacy: "Privasi & Keamanan",
        licenses: "Lisensi",
        updates: "Periksa Pembaruan",

        // Tampilan
        light: "Terang",
        dark: "Gelap",
        system: "Sistem",
        editorBackground: "Latar Belakang Editor",
        customColors: "Warna Kustom",
        markdownBackground: "Area Dokumen",
        canvasBackground: "Area Kanvas",
        resetAppearance: "Kembalikan ke Default",
        presets: {
            classic: "Kertas Klasik",
            warm: "Baca Hangat",
            minimal: "Minimalis Tanpa Batas",
            cool: "Abu-Abu Biru Sejuk",
            graphite: "Grafit Klasik",
            midnight: "Biru Tengah Malam",
            warmDark: "Arang Hangat",
            immersive: "Gelap Imersif",
        },

        // Pintasan
        shortcutsPanel: {
            categoryFileAndTabs: "File & Tab",
            categoryView: "Tampilan",
            categoryGeneralEdit: "Pengeditan Umum",
            categoryTextFormat: "Pemformatan Teks",
            categoryInsertElements: "Sisipkan Elemen",
            categoryTable: "Operasi Tabel",
            categoryOther: "Lainnya",
            switchNextTab: "Beralih ke Tab Berikutnya",
            headings: "Judul H1 / H2 / H3 / H4",
            tableHint: "Aktif saat kursor berada di dalam tabel",
            quitApp: "Keluar dari Aplikasi",
            closeOverlay: "Tutup Cari / Menu / Popover Edit",
        },

        // Panduan Fitur
        guidePanel: {
            title: "Panduan Fitur",
            subtitle: "Ringkasan cepat tentang alur kerja inti, strategi format, dan ekstensi FinchMark.",
            dualModeTitle: "Pengeditan Mode Ganda",
            dualModeDesc: "Beralih dengan mulus antara mode visual (WYSIWYG) dan mode kode sumber melalui pintasan atau tombol </> di bilah bawah. Antarmuka visual menyembunyikan semua simbol sintaks Markdown—bahkan pada baris aktif—sambil tetap memungkinkan pengguna berpengalaman mengetik sintaks Markdown untuk rendering instan atau menggunakan bilah alat dan pintasan. Mode sumber memberikan kendali penuh atas teks.",
            formatsTitle: "Format .md & .mdz",
            formatsDesc: "Di FinchMark, .mdz menggunakan definisi dokumen-dan-aset terbundel—pada dasarnya arsip ZIP yang berisi file .md dan folder gambar pasangannya \"document-name.assets\", yang dapat dibuka dengan alat arsip apa pun. Penyimpanan disesuaikan berdasarkan konten: dokumen tanpa gambar secara default disimpan sebagai .md, sedangkan dokumen tanpa nama yang berisi gambar disimpan sebagai .mdz (Anda juga dapat beralih ke .md secara manual).",
            imagesTitle: "Gambar",
            imagesDesc: "Sisipkan gambar melalui seret-dan-lepas, tombol bilah alat, pintasan keyboard, atau tempel langsung dari papan klip. Selain rendering native untuk format standar, format AVIF, HEIF/HEIC, dan JXL juga didukung (dekode native terlebih dahulu dengan cache transkode otomatis saat fallback), beserta pratinjau dan konversi file besar dari format RAW kamera tertentu.\n\nPada mode .md, folder gambar yang sudah ada (seperti di README GitHub) akan digunakan kembali; jika tidak, gambar disimpan ke folder pasangan \"document-name.assets\" secara default. Konversi dan kompresi tetap mempertahankan file asli, tidak pernah menimpa aset yang ada, otomatis mengganti nama duplikat, dan mengisolasi kesalahan sehingga satu gambar rusak tidak memblokir dokumen.",
            clipboardTitle: "Salin & Tempel",
            clipboardDesc: "Menyalin akan menulis text/plain, text/html, dan text/markdown secara bersamaan sehingga aplikasi target memilih apa yang dibutuhkan: target teks biasa (Notepad, kotak obrolan) menghapus tanda format berlebih sambil mempertahankan daftar, kotak centang, kutipan, blok kode, dan tautan gambar; editor teks kaya (Word, Notion) mempertahankan pemformatan semantik. Menempel juga sama kompatibelnya: konten yang disalin dari editor atau peramban lain, atau ditempel langsung sebagai sumber Markdown, tetap mempertahankan formatnya atau dikonversi menjadi struktur Markdown.",
            stackListTitle: "Daftar Stack",
            stackListDesc: "Daftar tugas LIFO untuk catatan pengembangan dan tugas berjalan yang menggunakan penanda (stack) / (stack:x) yang dirender sebagai lencana yang dapat diklik. Menekan Enter akan menyisipkan item baru di atas (memisah di tengah baris akan membawa teks di belakangnya ke atas); menekan Enter pada item kosong, menggunakan pintasan, atau mengklik konten biasa di bawah akan keluar dari daftar. Penanda di dalam blok kode, blok kutipan, tabel, blok matematika, Mermaid, judul, atau di dalam kode sebaris akan diabaikan.",
            emojiTitle: "Emoji Cerdas",
            emojiDesc: "Buka dengan Ctrl + E atau tombol Emoji di sisi kanan bilah alat. Menyediakan saran kontekstual berdasarkan teks yang dipilih atau teks di sekitarnya, ditambah pencarian kata kunci dan penelusuran kategori untuk penyisipan cepat.",
            extensionsTitle: "Sintaks Markdown & Ekstensi",
            extensionsDesc: "Menggunakan lapisan rendering permisif yang mendukung matematika LaTeX, diagram Mermaid, tabel, GitHub Alerts, catatan kaki, dan ekstensi HTML terkontrol (kbd, br, sub, sup, ins, del, s, u, mark, details/summary, img terkontrol, dan div/span ringan). Markup yang tidak valid atau tidak aman tetap utuh sebagai teks biasa tanpa macet, menghilangkan konten, atau mengganggu matematika dan tata letak dokumen.",
            exportPrintTitle: "Ekspor & Cetak",
            exportPrintDesc: "Ekspor PDF dan HTML selalu menggunakan latar belakang terang untuk berbagi dan mencetak yang konsisten (mode gelap murni pengaturan UI). Untuk menghindari ketidakkonsistenan pencetakan native lintas platform, FinchMark tidak memiliki dialog cetak bawaan; Ctrl/Cmd+P langsung mengekspor ke PDF sehingga Anda dapat mencetak dari penampil PDF mana pun.",
            tabsTitle: "Tab & Multi-Dokumen",
            tabsDesc: "Buka beberapa dokumen sekaligus atau seret file masuk untuk membukanya. Tab mendukung pilihan ganda, pilihan rentang, dan pengurutan ulang dengan seret, disertai peringatan konflik saat modifikasi eksternal bertabrakan untuk mencegah penimpaan yang tidak disengaja.",
            rtlTitle: "Dukungan Teks RTL",
            rtlDesc: "Secara otomatis mendeteksi konten kanan-ke-kiri (RTL) seperti bahasa Arab, Persia, dan Ibrani, tanpa memerlukan konfigurasi. Setiap paragraf, judul, daftar, blok kutipan, dan sel tabel menentukan arahnya sendiri secara independen dan rata kanan, sehingga konten multibahasa dalam dokumen yang sama tidak saling mengganggu. UI, menu, dialog, dan tampilan kode sumber selalu tetap LTR, dan konten mesin seperti kode, matematika, diagram, dan tautan tidak akan terdistorsi oleh konteks RTL.",
        },

        // Pengantar Perangkat Lunak
        introductionContent: {
            heroTitle: "Editor Markdown Lintas Platform",
            heroSubtitle: "Lebih kaya dari Notepad, lebih sederhana dari Word — pas sekali.",
            whyTitle: "Mengapa Ini Ada",
            whyP1: "Sudah ada banyak editor Markdown yang sangat bagus — Typora, MarkText, Obsidian, dan Notion — bersama suite perkantoran yang matang. Masing-masing memiliki keunggulannya sendiri, jadi tidak perlu ikut bersaing hanya untuk membuat \"editor Markdown yang lebih baik\" lainnya.",
            whyP2: "Lebih dari dua dekade setelah John Gruber memperkenalkan Markdown, format ini telah digunakan secara luas dalam dokumentasi teknis, situs web, basis pengetahuan, dan alur kerja AI. Namun satu masalah tetap ada: format ini masih memiliki kurva belajar bagi pengguna sehari-hari.",
            whyP3: "**Tebal**, # Judul, > Kutipan — simbol-simbol ini membentuk sintaks Markdown, tetapi juga dapat menghalangi banyak orang. Yang benar-benar dibutuhkan adalah editor serbaguna yang mudah digunakan untuk pengguna biasa maupun pengguna mahir.",
            whyP4: "Jawabannya sederhana: kurangi sintaks, perbanyak menulis.",
            whyP5: "Jadi saya membangun antarmuka visual yang bersih di mana pemula dapat langsung mulai menulis. Bagi pengguna mahir, pintasan keyboard lengkap, input sintaks Markdown, dan mode sumber menjaga semuanya tetap cepat.",
            whyQuote: "Tujuan desain utama dari sintaks pemformatan Markdown adalah membuatnya semudah mungkin untuk dibaca.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark meneruskan visi ini — membuat Markdown sama mudahnya untuk ditulis.",
            featuresTitle: "Fitur Utama",
            feature1Title: "Pengalaman Pengeditan Kaya",
            feature1Desc: "Bilah alat, bilah alat seleksi mengambang, pintasan keyboard, saran emoji cerdas, salin & tempel multi-format",
            feature2Title: "Mode Pengeditan Fleksibel",
            feature2Desc: "Tampilan kerangka, pohon direktori, mode baca-saja, mode fokus, mode mesin tik, mode pengeditan kode sumber",
            feature3Title: "Manajemen Tab Efisien",
            feature3Desc: "Multi-tab, seret-dan-lepas untuk membuka, pilihan ganda, pilihan rentang, pengurutan ulang dengan seret",
            feature4Title: "Keamanan & Pemulihan Sesi",
            feature4Desc: "Cache lokal terenkripsi AES-256-GCM, pemulihan otomatis setelah crash atau mati listrik, peringatan konflik file",
            feature5Title: "Format Gambar & Dokumen",
            feature5Desc: "Rendering gambar HEIF, AVIF, dan JXL dengan pratinjau RAW, pengemasan .mdz, ekspor PDF dan HTML",
            feature6Title: "Daftar Stack",
            feature6Desc: "Daftar tugas LIFO untuk catatan pengembangan dan tugas berjalan",
            author: "Pengembang: MaleyGoz",
            techStack: "Tech Stack: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "URL Proyek: ",
        },

        // Periksa Pembaruan
        updatesPanel: {
            checkButton: "Periksa",
            checkingButton: "Memeriksa…",
            retryButton: "Coba Lagi",
            downloadButton: "Unduh",
            checkingMessage: "Memeriksa…",
            upToDateMessage: "Sudah terbaru",
            updateAvailableMessage: "Baru: {version}",
            checkFailedPrefix: "Gagal",
            openReleasesLink: "Rilis",
        },

        // Privasi & Keamanan
        intro: "FinchMark menganut filosofi desain local-first dan privacy-first. Data Anda tetap sepenuhnya berada di bawah kendali Anda.",
        localTitle: "Penyimpanan Lokal & Enkripsi",
        localDesc: "Semua data cache, isi tab, status sesi, dan pengaturan disimpan secara lokal dan diamankan dengan enkripsi AES-256-GCM.",
        telemetryTitle: "Tanpa Telemetri & Pelacakan",
        telemetryDesc: "Kami tidak mengumpulkan atau mengunggah isi file, kebiasaan penggunaan, atau informasi perangkat Anda. Tidak ada telemetri latar belakang maupun pelacakan perilaku.",
        networkTitle: "Koneksi Jaringan",
        networkDesc: "Selain terhubung ke GitHub API saat memeriksa pembaruan, dan kemungkinan sumber daya jarak jauh di dalam dokumen menghasilkan permintaan jaringan, alat ini tidak akan secara aktif memulai permintaan jaringan lainnya.",
        sessionTitle: "Pemulihan Sesi",
        sessionDesc: "Secara otomatis mengenkripsi dan menyimpan ke cache semua tab file kecil biasa yang terbuka, memungkinkan Anda memulihkan sesi kerja sebelumnya setelah keluar secara tidak terduga atau gangguan sistem.",
    },

    toolbar: {
        toolbarFloating: "Bilah Alat Mengambang",
        toolbarHidden: "Sembunyikan Bilah Alat",
        toolbarPinned: "Sematkan di Atas",

        // Entri grup
        pasteGroup: "Tempel",
        formatGroup: "Format",
        headingGroup: "Judul",
        listGroup: "Daftar",
        taskGroup: "Daftar Tugas",
        quoteGroup: "Kutipan",
        moreTools: "Lainnya",

        // Grup Tempel
        paste: "Tempel",
        pasteAsPlainText: "Tempel sebagai Teks Biasa",
        copy: "Salin",
        cut: "Potong",

        // Grup Format
        bold: "Tebal",
        italic: "Miring",
        strikethrough: "Coret",
        link: "Tautan",
        inlineCode: "Kode Sebaris",
        clearFormatting: "Hapus Format",

        // Grup Judul
        h1: "Judul 1",
        h2: "Judul 2",
        h3: "Judul 3",
        h4: "Judul 4",

        // Grup Daftar
        unorderedList: "Daftar Berbutir",
        orderedList: "Daftar Bernomor",

        // Grup Daftar Tugas
        taskList: "Daftar Tugas",
        stackList: "Daftar Stack",

        // Tombol mandiri
        image: "Gambar",
        table: "Tabel",

        // Grup Lainnya
        blockquote: "Blok Kutipan",
        codeBlock: "Blok Kode",
        inlineMath: "Matematika Sebaris",
        mathBlock: "Blok Matematika",
        mermaid: "Diagram Mermaid",
        thematicBreak: "Garis Horizontal",

        // Emoji
        emojiPanel: "Emoji",
        insertEmoji: "Sisipkan {emoji}"
    },

    editor: {
        welcomeTitle: "📝 Selamat Datang di FinchMark",
        readOnlyModeToast: "Mode baca-saja aktif. Pengeditan dinonaktifkan. Untuk mengedit, klik tombol 🔒 di pojok kanan bawah.",
        focusModeToast: "Mode fokus aktif. Untuk keluar, klik tombol 🎯 di pojok kanan bawah.",
        typewriterModeToast: "Mode mesin tik aktif. Untuk keluar, klik tombol ⌨️ di pojok kanan bawah.",
        sourceCodeModeToast: "Mode kode sumber aktif. Untuk keluar, klik tombol </> di pojok kanan bawah.",

        // Peringatan (Alerts)
        note: "Catatan",
        tip: "Tips",
        important: "Penting",
        caution: "Perhatian",
        warning: "Peringatan",

        // Cari
        find: "Cari",
        replace: "Ganti",
        replaceAll: "Ganti Semua",
        next: "Kecocokan Berikutnya",
        previous: "Kecocokan Sebelumnya",
        matchCase: "Cocokkan Huruf Besar/Kecil",
        matchWholeWord: "Cocokkan Seluruh Kata",
        useRegularExpression: "Gunakan Ekspresi Reguler",
        close: "Tutup",
        toggleReplace: "Aktifkan/Nonaktifkan Ganti",
        noResults: "Tidak Ada Hasil",
        searchResults: "Hasil Kecocokan: ",

        // Menu Konteks
        contextMenuUndo: "Urungkan",
        contextMenuRedo: "Ulangi",
        contextMenuCut: "Potong",
        contextMenuCopy: "Salin",
        contextMenuPaste: "Tempel",
        contextMenuPasteAsPlainText: "Tempel sebagai Teks Biasa",
        contextMenuDelete: "Hapus",
        contextMenuSelectAll: "Pilih Semua",

        // Tabel
        tableGroupInsert: "Sisipkan",
        tableGroupMove: "Pindahkan",
        tableGroupDelete: "Hapus",
        tableAlignLeft: "Rata Kiri",
        tableAlignCenter: "Rata Tengah",
        tableAlignRight: "Rata Kanan",
        tableInsertRowAbove: "Sisipkan Baris di Atas",
        tableInsertRowBelow: "Sisipkan Baris di Bawah",
        tableInsertColumnLeft: "Sisipkan Kolom di Kiri",
        tableInsertColumnRight: "Sisipkan Kolom di Kanan",
        tableMoveRowUp: "Pindahkan Baris ke Atas",
        tableMoveRowDown: "Pindahkan Baris ke Bawah",
        tableMoveColumnLeft: "Pindahkan Kolom ke Kiri",
        tableMoveColumnRight: "Pindahkan Kolom ke Kanan",
        tableDeleteRow: "Hapus Baris",
        tableDeleteColumn: "Hapus Kolom",
        tableDeleteTable: "Hapus Tabel",

        // Lainnya
        inlineMathEmptyState: "Rumus LaTeX",
        mathBlockEmptyState: "Klik untuk mengedit rumus LaTeX",
        inputLatex: "Masukkan rumus LaTeX",
        mermaidEmptyState: "Klik untuk mengedit diagram Mermaid",
        inputMermaid: "Masukkan kode diagram Mermaid",
        imageCompatibilityRiskHover: "{ext} mungkin memiliki perbedaan kompatibilitas di beberapa sistem atau tampilan dan gagal dirender dengan benar",
        imageRawLargeFileHover: "{ext} adalah file RAW kamera (file besar) dan mungkin dimuat atau dipratinjau dengan lambat; pertimbangkan untuk mengonversi ke JPG/PNG/WebP atau menjaga lebar di bawah {maxWidth}px",
        imageLargeFileHover: "Ukuran gambar sekitar {size} (≥ 50MB); pemuatan atau pengguliran mungkin lebih lambat",
        imageCaption: "Keterangan",
        imagePlaceholder: "Tambahkan keterangan…",
        convertLinkToImage: "Ubah menjadi Gambar",
        imageRenderFailed: "Gambar {ext} tidak dapat ditampilkan. Harap konversi ke JPG lalu sisipkan kembali.",
        specialImageMenu: {
            convertToJpg: "Konversi ke JPG",
            convertToPng: "Konversi ke PNG",
            compressImage: "Kompres Gambar",
            convertAllFailed: "Konversi Semua Gambar Gagal",
            compressAll: "Kompres Semua Gambar",
        },
        specialImageSavedToast: "Menyimpan {fileName} dan memperbarui tautan (file asli tetap disimpan)",
        specialImageNeedSavedDocToast: "Harap simpan dokumen sebelum mengonversi atau mengompres gambar",
        specialImageActionFailedToast: "Konversi atau kompresi gambar gagal; file asli tetap disimpan",
        specialImageBatchSummaryToast: "Selesai: {converted} dikonversi, {skipped} dilewati, {failed} gagal",

        copied: "Disalin",
        copy: "Salin",

        // URL
        displayText: "Teks Tampilan",
        URL: "URL",
    },

    modal: {
        okBtn: "OK",
        cancelBtn: "Batal",
        shortcutHint: " + Enter untuk konfirmasi",
        syntaxError: "Kesalahan sintaks, silakan periksa dan coba lagi"
    },

    document: {
        closeUnsavedTitle: "Simpan perubahan pada {name} sebelum menutup?",
        closeMissingTitle: "File asli {name} sudah tidak ada. Apakah Anda ingin menyimpannya sebagai file baru sebelum menutup?",
        saveBtn: "Simpan",
        discardBtn: "Buang",

        externalModifiedTitle: "{name} telah dimodifikasi secara eksternal. Muat ulang dari disk?",
        externalModifiedDesc: "Dokumen saat ini memiliki perubahan yang belum disimpan. Memuat ulang akan menimpa pengeditan di memori.",
        reloadBtn: "Muat Ulang",
        keepCurrentBtn: "Pertahankan Saat Ini",
        conflictTooltip: "Dimodifikasi secara eksternal di disk",

        saveFailedTitle: "Gagal menyimpan {name}. Simpan sebagai?",
        saveAsBtn: "Simpan Sebagai",
        missingTooltip: "File asli hilang atau direktori tidak ditemukan",

        openFailedTitle: "Gagal membuka {name}"
    },

    statusBar: {
        // Tooltip Bilah Samping
        editor: "Mode Editor",
        editorDescription: "Edit dokumen Markdown",
        notebook: "Mode Buku Catatan",
        notebookDescription: "Atur dan kelola catatan",
        outline: "Kerangka",
        folder: "Folder Saat Ini",

        // Jumlah kata / statistik
        wordCountTitle: "Jumlah Kata",
        char: "karakter",
        chars: "karakter",
        word: "kata",
        words: "kata",
        block: "blok",
        blocks: "blok",
        line: "baris",
        lines: "baris",
        hour: "jam",
        hours: "jam",
        minute: "menit",
        minutes: "menit",
        readingTime: "Perkiraan waktu baca",
        saved: "Tersimpan",
        unsaved: "Belum disimpan",
        createdAt: "Dibuat",
        modifiedAt: "Dimodifikasi",
        notSaved: "Belum disimpan",

        // Teks peralihan mode
        editMode: "Mode Edit",
        readOnlyMode: "Baca-saja",
        focusMode: "Mode Fokus",
        typewriterMode: "Mode Mesin Tik",
        sourceMode: "Kode Sumber",
        exitSourceMode: "Keluar dari Tampilan Sumber",

        // Teks tooltip
        tooltipLock: "Kunci Dokumen (Baca-saja)\nCegah pengeditan tidak disengaja untuk membaca dengan aman.",
        tooltipUnlock: "Buka Kunci Dokumen (Dapat Diedit)\nKembalikan dokumen ke status dapat diedit.",
        tooltipFocusMode: "Mode Fokus\nRedupkan teks di sekitar dan sorot paragraf saat ini.",
        tooltipTypewriterMode: "Mode Mesin Tik\nJaga baris pengetikan saat ini tetap di tengah vertikal layar.",
        tooltipSourceEnter: "Mode Kode Sumber\nLihat dan edit sintaks Markdown mentah secara langsung.",
        tooltipSourceExit: "Keluar dari Mode Sumber\nKlik untuk beralih kembali ke tampilan teks kaya.",
        tooltipWordCount: "Jumlah Kata"
    },
    sidebar: {
        outline: "Kerangka",
        recent: "Terbaru",
        folder: "Folder",
        parentDirectory: "Direktori Induk",
        emptyOutline: "Tidak ada kerangka",
        noFolder: "Belum disimpan",
    },

    emoji: {
        ui: {
            searchPlaceholder: "Cari Emoji",
            recommended: "Direkomendasikan",
            recently: "Terbaru",
            noResults: "Tidak ada Emoji yang cocok",
            role: "Peran",
        },
        role: {
            default: "Umum",
            technical: "Teknologi & Rekayasa",
            business: "Bisnis & Manajemen",
            marketing: "Pemasaran & Komunikasi",
            education: "Pendidikan & Penelitian",
            medical: "Medis & Kesehatan",
        },
        roleDescription: {
            default: "Untuk catatan harian, jurnal pribadi, daftar, dan pekerjaan umum",
            technical: "Untuk pengembang, insinyur, profesional TI, dan peneliti teknis",
            business: "Untuk manajer proyek, pemimpin bisnis, administrator, SDM, keuangan, dan profesional hukum",
            marketing: "Untuk pemasar, profesional penjualan, ahli strategi merek, pembuat konten, dan desainer",
            education: "Untuk pelajar, guru, pelatih, peneliti akademis, dan pekerja pengetahuan",
            medical: "Untuk dokter, perawat, apoteker, peneliti medis, dan profesional kesehatan",
        },
        category: {
            status: "Status & Peringatan",

            default: {
                documents: "Dokumen & Organisasi",
                tasks: "Tugas & Kemajuan",
                schedule: "Waktu & Jadwal",
                communication: "Komunikasi & Kolaborasi",
                daily: "Kehidupan Sehari-hari",
                nature: "Alam & Perjalanan",
                creativity: "Kreativitas & Hobi",
            },
            technical: {
                development: "Pengembangan & Pengodean",
                devices: "Sistem & Perangkat",
                engineering: "Rekayasa & Pembangunan",
                debugging: "Debugging & Pemecahan Masalah",
                network: "Jaringan & Konektivitas",
                security: "Keamanan & Izin",
                release: "Versi & Rilis",
            },
            business: {
                projects: "Proyek & Tujuan",
                meetings: "Rapat & Penjadwalan",
                documents: "Dokumen & Alur Kerja",
                finance: "Keuangan & Anggaran",
                compliance: "Kontrak & Kepatuhan",
                team: "Tim & Sumber Daya Manusia",
                operations: "Operasional & Logistik",
            },
            marketing: {
                branding: "Merek & Komunikasi",
                design: "Kreativitas & Desain",
                content: "Konten & Penulisan",
                promotion: "Pemasaran & Promosi",
                sales: "Pelanggan & Penjualan",
                analytics: "Analitik & Pertumbuhan",
                media: "Fotografi & Media",
            },
            education: {
                learning: "Pembelajaran & Kursus",
                teaching: "Pengajaran & Kelas",
                knowledge: "Pengetahuan & Catatan",
                research: "Penelitian & Eksperimen",
                science: "Matematika & Sains",
                achievements: "Pencapaian & Penilaian",
                thinking: "Pemikiran & Eksplorasi",
            },
            medical: {
                diagnosis: "Diagnosis & Gejala",
                treatment: "Perawatan Medis & Pengobatan",
                medication: "Obat & Resep",
                anatomy: "Tubuh Manusia & Anatomi",
                examination: "Tes & Metrik Kesehatan",
                wellness: "Kesehatan & Kebugaran",
                protection: "Penelitian Medis & Perlindungan",
            },
        },
    },

    export: {
        exportHtmlSuccess: "HTML diekspor",
        exportHtmlError: "Gagal mengekspor HTML",
        exportHtmlNoDoc: "Tidak ada dokumen yang terbuka",
        exportHtmlEditorNotReady: "Editor belum siap — tidak dapat mengekspor",
        exportHtmlPartialImageFailed: "Diekspor, tetapi {count} gambar gagal disalin",
        exportHtmlDefaultTitle: "Dokumen Tanpa Judul",
        exportPDFSuccess: "PDF diekspor",
        exportPDFError: "Gagal mengekspor PDF",
    },

    notebook: {
        collapseSidebar: "Ciutkan Bilah Samping",
        expandSidebar: "Perluas Bilah Samping",
        newSection: "Bagian Baru",
        newSectionGroup: "Grup Bagian Baru",
        newNotebook: "Buku Catatan Baru",
        openNotebook: "Buka Buku Catatan",
        newPage: "Halaman Baru",
        sortNone: "Tidak Ada",
        sortAlphabetical: "Alfabetis",
        sortCreatedAt: "Tanggal Dibuat",
        sortUpdatedAt: "Tanggal Dimodifikasi",
    }
}
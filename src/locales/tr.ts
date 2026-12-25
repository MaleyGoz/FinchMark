// src/locales/tr.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "Menü",
        save: "Kaydet",
        undo: "Geri al",
        redo: "Yinele",
        search: "Ara",
        newTab: "Yeni sekme",
        newTabName: "Adsız",
        closeTab: "Sekmeyi kapat",
        closeOtherTabs: "Diğer sekmeleri kapat",
        closeTabsToRight: "Sağdaki sekmeleri kapat",
        closeAllTabs: "Tüm sekmeleri kapat",
        restoreClosedTab: "Kapatılan sekmeyi yeniden aç",
        openContainingFolder: "Dosya konumunu aç",
        rename: "Yeniden adlandır",
        quickActionsTitle: "Hızlı eylemleri göster",
    },
    menu: {
        new: "Yeni",
        open: "Aç",
        recent: "Son kullanılanlar",
        save: "Kaydet",
        saveAs: "Farklı kaydet",
        exportPdf: "PDF olarak dışa aktar",
        exportHtml: "HTML olarak dışa aktar",
        settings: "Ayarlar",
        help: "Yardım",
        about: "FinchMark Hakkında",

        // Son kullanılanlar
        recentEmpty: "Son kullanılan dosya yok",
        recordHistory: "Geçmişi kaydet",
        clearHistory: "Geçmişi temizle",

        macOSMenu: {
            file: "Dosya",
            edit: "Düzen",
            window: "Pencere",
            minimize: "Simge durumuna küçült",
            zoom: "Yakınlaştır",
            closeWindow: "Pencereyi kapat",
            hide: "FinchMark'ı gizle",
            hideOthers: "Diğerlerini gizle",
            showAll: "Tümünü göster",
            quit: "FinchMark'tan çık",
        },
    },

    settings: {
        // Gezinme grupları
        groupSettings: "Ayarlar",
        groupHelp: "Yardım",
        groupAbout: "FinchMark Hakkında",

        // Ayarlar
        language: "Dil",
        appearance: "Görünüm",
        topbar: "Üst çubuk",
        toolbar: "Araç çubuğu",

        // Yardım
        shortcuts: "Klavye kısayolları",
        guide: "Özellik rehberi",

        // Hakkında
        introduction: "Tanıtım",
        privacy: "Gizlilik ve güvenlik",
        licenses: "Lisanslar",
        updates: "Güncellemeleri denetle",

        // Görünüm
        light: "Açık",
        dark: "Koyu",
        system: "Sistem",
        editorBackground: "Düzenleyici arka planı",
        customColors: "Özel renkler",
        markdownBackground: "Belge alanı",
        canvasBackground: "Tuval alanı",
        resetAppearance: "Varsayılanlara sıfırla",
        presets: {
            classic: "Klasik kağıt",
            warm: "Sıcak okuma",
            minimal: "Minimal kesintisiz",
            cool: "Soğuk mavi gri",
            graphite: "Klasik grafit",
            midnight: "Gece yarısı mavisi",
            warmDark: "Sıcak kömür",
            immersive: "Sürükleyici koyu",
        },

        // Kısayollar
        shortcutsPanel: {
            categoryFileAndTabs: "Dosyalar ve sekmeler",
            categoryView: "Görünüm",
            categoryGeneralEdit: "Genel düzenleme",
            categoryTextFormat: "Metin biçimlendirme",
            categoryInsertElements: "Öğe ekleme",
            categoryTable: "Tablo işlemleri",
            categoryOther: "Diğer",
            switchNextTab: "Sonraki sekmeye geç",
            headings: "Başlıklar H1 / H2 / H3 / H4",
            tableHint: "İmleç bir tablonun içindeyken etkin olur",
            quitApp: "Uygulamadan çık",
            closeOverlay: "Arama / Menü / Düzenleme açılır penceresini kapat",
        },

        // Özellik rehberi
        guidePanel: {
            title: "Özellik rehberi",
            subtitle: "FinchMark'ın temel iş akışlarına, biçim stratejilerine ve uzantılarına hızlı bir genel bakış.",
            dualModeTitle: "Çift modlu düzenleme",
            dualModeDesc: "Kısayollar veya alt çubuktaki </> düğmesiyle görsel (WYSIWYG) mod ile kaynak kod modu arasında sorunsuz geçiş yapın. Görsel arayüz, etkin satır dahil tüm Markdown sözdizimi simgelerini gizler; ancak deneyimli kullanıcılar anında işleme için Markdown sözdizimi yazabilir veya araç çubuğunu ve kısayolları kullanabilir. Kaynak modu metin üzerinde tam kontrol sağlar.",
            formatsTitle: ".md ve .mdz biçimleri",
            formatsDesc: "FinchMark'ta .mdz, belge ve varlıklar için paketlenmiş bir tanım kullanır; temelde .md dosyasını ve yanındaki \"document-name.assets\" görüntü klasörünü içeren, herhangi bir arşiv aracıyla açılabilen bir ZIP arşividir. Kaydetme içeriğe göre değişir: görüntüsü olmayan belgeler varsayılan olarak .md, görüntülü adsız belgeler ise varsayılan olarak .mdz kullanır (isteğe bağlı olarak manuel olarak .md'ye geçebilirsiniz).",
            imagesTitle: "Görüntüler",
            imagesDesc: "Görüntüleri sürükleyip bırakarak, araç çubuğu düğmesiyle, klavye kısayollarıyla veya panodan doğrudan yapıştırarak ekleyin. Standart biçimler için yerel işlemenin yanı sıra AVIF, HEIF/HEIC ve JXL desteklenir (önce yerel kod çözme, geri dönüşte otomatik kod dönüştürme önbelleklemesi) ve seçili kamera RAW biçimlerindeki büyük dosyalar için önizleme ve dönüştürme sunulur.\n\n.md modunda mevcut görüntü klasörleri (örneğin GitHub README'deki gibi) yeniden kullanılır; aksi halde görüntüler varsayılan olarak yanındaki \"document-name.assets\" klasörüne kaydedilir. Dönüştürme ve sıkıştırma orijinalleri korur, mevcut varlıkların üzerine asla yazmaz, yinelenenleri otomatik yeniden adlandırır ve hataları yalıtır; böylece bozuk tek bir görüntü belgeyi engellemez.",
            clipboardTitle: "Kopyala ve yapıştır",
            clipboardDesc: "Kopyalama işlemi text/plain, text/html ve text/markdown biçimlerini aynı anda yazar; böylece hedef uygulama ihtiyacı olanı seçebilir: düz metin hedefleri (Not Defteri, sohbet kutuları) listeleri, onay kutularını, alıntıları, kod bloklarını ve görüntü bağlantılarını korurken fazla biçimlendirme işaretlerini kaldırır; zengin metin düzenleyiciler (Word, Notion) anlamsal biçimlendirmeyi korur. Yapıştırma da aynı derecede uyumludur: diğer düzenleyicilerden veya tarayıcılardan kopyalanan ya da doğrudan Markdown kaynağı olarak yapıştırılan içerik biçimini korur veya Markdown yapısına dönüştürülür.",
            stackListTitle: "Yığın listesi",
            stackListDesc: "Tıklanabilir rozetler olarak işlenen (stack) / (stack:x) işaretçilerini kullanan, geliştirme notları ve devam eden işler için LIFO yapılacaklar listesi. Enter üstüne yeni bir öğe ekler (satır ortasından bölünürse kalan metin yukarı taşınır); boş öğede Enter'a basmak, kısayolu kullanmak veya alttaki normal içeriğe tıklamak listeden çıkar. Kod blokları, alıntılar, tablolar, matematik blokları, Mermaid, başlıklar veya satır içi kod içindeki işaretçiler yok sayılır.",
            emojiTitle: "Akıllı emojiler",
            emojiDesc: "Ctrl + E veya araç çubuğunun sağındaki emoji düğmesiyle açın. Seçiminize ya da yakındaki metne göre bağlama duyarlı öneriler sunar; hızlı ekleme için anahtar kelime araması ve kategoriye göre gezinme sağlar.",
            extensionsTitle: "Markdown sözdizimi ve uzantılar",
            extensionsDesc: "LaTeX matematiğini, Mermaid diyagramlarını, tabloları, GitHub Uyarılarını, dipnotları ve kontrollü HTML uzantılarını (kbd, br, sub, sup, ins, del, s, u, mark, details/summary, kontrollü img ve hafif div/span) destekleyen esnek bir işleme katmanı kullanır. Geçersiz veya güvenli olmayan işaretlemeler çökmeden, içeriği yutmadan ya da formülleri ve belge düzenini bozmadan düz metin olarak korunur.",
            exportPrintTitle: "Dışa aktarma ve yazdırma",
            exportPrintDesc: "PDF ve HTML dışa aktarımları, tutarlı paylaşım ve yazdırma için her zaman açık arka plan kullanır (koyu mod yalnızca bir arayüz ayarıdır). Platformlar arası tutarsız yerel yazdırmayı önlemek için FinchMark'ta yerleşik yazdırma iletişim kutusu yoktur; Ctrl/Cmd+P doğrudan PDF'e aktarır, böylece herhangi bir PDF görüntüleyicisinden yazdırabilirsiniz.",
            tabsTitle: "Sekmeler ve çoklu belge",
            tabsDesc: "Aynı anda birden fazla belge açın veya dosyaları içeri sürükleyerek açın. Sekmeler çoklu seçimi, aralık seçimini ve sürükleyerek yeniden sıralamayı destekler; kazara üzerine yazmayı önlemek için dış değişiklikler çakıştığında çakışma istemleri gösterir.",
            rtlTitle: "RTL metin desteği",
            rtlDesc: "Arapça, Farsça ve İbranice gibi sağdan sola (RTL) içerikleri yapılandırma gerektirmeden otomatik olarak algılar. Her paragraf, başlık, liste, alıntı ve tablo hücresi yönünü bağımsız olarak belirleyip sağa hizalar; böylece aynı belgedeki çok dilli içerikler birbirine karışmaz. Arayüz, menüler, iletişim kutuları ve kaynak kod görünümü her zaman LTR kalır; kod, matematik, diyagram ve bağlantılar gibi teknik içerikler RTL bağlamından etkilenmez.",
        },

        // Yazılım tanıtımı
        introductionContent: {
            heroTitle: "Çapraz platform Markdown düzenleyici",
            heroSubtitle: "Not Defteri'nden zengin, Word'den sade — tam kıvamında.",
            whyTitle: "Neden var",
            whyP1: "Olgun ofis paketlerinin yanında Typora, MarkText, Obsidian ve Notion gibi pek çok harika Markdown düzenleyici zaten bulunuyor. Her birinin güçlü yanları var; bu yüzden sırf bir \"daha iyi Markdown düzenleyici\" daha yapmak için yarışa katılmaya gerek yok.",
            whyP2: "John Gruber'ın Markdown'ı tanıtmasından yirmi yılı aşkın süre sonra, teknik belgelerde, web sitelerinde, bilgi tabanlarında ve yapay zeka iş akışlarında yaygın olarak kullanılıyor. Yine de tek bir sorun duruyor: günlük kullanıcılar için hâlâ bir öğrenme eğrisi var.",
            whyP3: "**Kalın**, # Başlık, > Alıntı — bu simgeler Markdown sözdizimini oluşturur ama birçok kişinin önünde engel de olabilir. Asıl eksik olan, hem sıradan hem de ileri düzey kullanıcılar için tasarlanmış, çok yönlü ve kullanımı kolay bir düzenleyici.",
            whyP4: "Yanıt basit: daha az sözdizimi, daha çok yazma.",
            whyP5: "Bu yüzden yeni başlayanların hemen yazmaya başlayabileceği temiz bir görsel arayüz oluşturdum. İleri düzey kullanıcılar için eksiksiz klavye kısayolları, Markdown sözdizimi girişi ve kaynak modu her şeyi hızlı tutar.",
            whyQuote: "Markdown biçimlendirme sözdiziminin en önemli tasarım amacı onu mümkün olduğunca okunabilir kılmaktır.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark bu vizyonu sürdürüyor — Markdown yazmayı da en az onun kadar kolaylaştırıyor.",
            featuresTitle: "Temel özellikler",
            feature1Title: "Zengin düzenleme deneyimi",
            feature1Desc: "Araç çubuğu, kayan seçim çubuğu, klavye kısayolları, akıllı emoji önerileri, çok biçimli kopyalama ve yapıştırma",
            feature2Title: "Esnek düzenleme modları",
            feature2Desc: "Anahat görünümü, dizin ağacı, salt okunur mod, odak modu, daktilo modu, kaynak düzenleme modu",
            feature3Title: "Verimli sekme yönetimi",
            feature3Desc: "Çoklu sekmeler, açmak için sürükle-bırak, çoklu seçim, aralık seçimi, sürükleyerek yeniden sıralama",
            feature4Title: "Güvenlik ve oturum kurtarma",
            feature4Desc: "Yerel AES-256-GCM şifreli önbellek, çökmeler veya elektrik kesintileri sonrası otomatik kurtarma, dosya çakışması istemleri",
            feature5Title: "Görüntü ve belge biçimleri",
            feature5Desc: "RAW önizlemeli HEIF, AVIF ve JXL işleme, .mdz paketleme, PDF ve HTML dışa aktarma",
            feature6Title: "Yığın listesi",
            feature6Desc: "Geliştirme notları ve devam eden işler için LIFO yapılacaklar listesi",
            author: "Geliştirici: MaleyGoz",
            techStack: "Teknoloji yığını: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "Proje URL'si: ",
        },

        // Güncellemeleri denetle
        updatesPanel: {
            checkButton: "Denetle",
            checkingButton: "Denetleniyor…",
            retryButton: "Tekrar dene",
            downloadButton: "İndir",
            checkingMessage: "Denetleniyor…",
            upToDateMessage: "Güncel",
            updateAvailableMessage: "Yeni: {version}",
            checkFailedPrefix: "Başarısız",
            openReleasesLink: "Sürümler",
        },

        // Gizlilik ve güvenlik
        intro: "FinchMark, yerel öncelikli ve gizlilik öncelikli bir tasarım felsefesini benimser. Verileriniz tamamen sizin kontrolünüzde kalır.",
        localTitle: "Yerel depolama ve şifreleme",
        localDesc: "Önbelleğe alınan tüm veriler, sekme içerikleri, oturum durumları ve ayarlar yerel olarak saklanır ve AES-256-GCM şifrelemesiyle korunur.",
        telemetryTitle: "Telemetri ve izleme yok",
        telemetryDesc: "Dosya içeriklerinizi, kullanım alışkanlıklarınızı veya cihaz bilgilerinizi toplamaz ya da yüklemez. Arka planda telemetri veya davranışsal izleme yoktur.",
        networkTitle: "Ağ bağlantıları",
        networkDesc: "Güncellemeleri denetlerken GitHub API'sine bağlanmak ve belgedeki uzak kaynakların ağ istekleri oluşturma olasılığı dışında, bu araç etkin olarak başka ağ isteği başlatmaz.",
        sessionTitle: "Oturum kurtarma",
        sessionDesc: "Açık olan normal küçük dosya sekmelerini otomatik olarak şifreler ve önbelleğe alır; böylece beklenmeyen kapanmalardan veya sistem kesintilerinden sonra önceki çalışma oturumunuzu geri yükleyebilirsiniz.",
    },

    toolbar: {
        toolbarFloating: "Kayan araç çubuğu",
        toolbarHidden: "Araç çubuğunu gizle",
        toolbarPinned: "Üste sabitle",

        // Grup öğeleri
        pasteGroup: "Yapıştır",
        formatGroup: "Biçimlendirme",
        headingGroup: "Başlıklar",
        listGroup: "Listeler",
        taskGroup: "Görev listeleri",
        quoteGroup: "Alıntılar",
        moreTools: "Daha fazla",

        // Yapıştır grubu
        paste: "Yapıştır",
        pasteAsPlainText: "Düz metin olarak yapıştır",
        copy: "Kopyala",
        cut: "Kes",

        // Biçimlendirme grubu
        bold: "Kalın",
        italic: "İtalik",
        strikethrough: "Üstü çizili",
        link: "Bağlantı",
        inlineCode: "Satır içi kod",
        clearFormatting: "Biçimlendirmeyi temizle",

        // Başlıklar grubu
        h1: "Başlık 1",
        h2: "Başlık 2",
        h3: "Başlık 3",
        h4: "Başlık 4",

        // Listeler grubu
        unorderedList: "Madde işaretli liste",
        orderedList: "Numaralı liste",

        // Görev listeleri grubu
        taskList: "Görev listesi",
        stackList: "Yığın listesi",

        // Tekil düğmeler
        image: "Görüntü",
        table: "Tablo",

        // Daha fazla grubu
        blockquote: "Alıntı bloğu",
        codeBlock: "Kod bloğu",
        inlineMath: "Satır içi matematik",
        mathBlock: "Matematik bloğu",
        mermaid: "Mermaid diyagramı",
        thematicBreak: "Yatay çizgi",

        // Emoji
        emojiPanel: "Emoji",
        insertEmoji: "{emoji} ekle"
    },

    editor: {
        welcomeTitle: "📝 FinchMark'a Hoş Geldiniz",
        readOnlyModeToast: "Salt okunur mod açık; düzenleme devre dışı. Düzenlemek için sağ alt köşedeki 🔒 düğmesine tıklayın.",
        focusModeToast: "Odak modu açık. Çıkmak için sağ alt köşedeki 🎯 düğmesine tıklayın.",
        typewriterModeToast: "Daktilo modu açık. Çıkmak için sağ alt köşedeki ⌨️ düğmesine tıklayın.",
        sourceCodeModeToast: "Kaynak kod modu açık. Çıkmak için sağ alt köşedeki </> düğmesine tıklayın.",

        // Uyarılar
        note: "Not",
        tip: "İpucu",
        important: "Önemli",
        caution: "Dikkat",
        warning: "Uyarı",

        // Bul
        find: "Bul",
        replace: "Değiştir",
        replaceAll: "Tümünü değiştir",
        next: "Sonraki eşleşme",
        previous: "Önceki eşleşme",
        matchCase: "Büyük/küçük harf eşleştir",
        matchWholeWord: "Tam sözcük eşleştir",
        useRegularExpression: "Düzenli ifade kullan",
        close: "Kapat",
        toggleReplace: "Değiştirmeyi aç/kapat",
        noResults: "Sonuç yok",
        searchResults: "Eşleşen sonuçlar: ",

        // Bağlam menüsü
        contextMenuUndo: "Geri al",
        contextMenuRedo: "Yinele",
        contextMenuCut: "Kes",
        contextMenuCopy: "Kopyala",
        contextMenuPaste: "Yapıştır",
        contextMenuPasteAsPlainText: "Düz metin olarak yapıştır",
        contextMenuDelete: "Sil",
        contextMenuSelectAll: "Tümünü seç",

        // Tablo
        tableGroupInsert: "Ekle",
        tableGroupMove: "Taşı",
        tableGroupDelete: "Sil",
        tableAlignLeft: "Sola hizala",
        tableAlignCenter: "Ortala",
        tableAlignRight: "Sağa hizala",
        tableInsertRowAbove: "Üste satır ekle",
        tableInsertRowBelow: "Alta satır ekle",
        tableInsertColumnLeft: "Sola sütun ekle",
        tableInsertColumnRight: "Sağa sütun ekle",
        tableMoveRowUp: "Satırı yukarı taşı",
        tableMoveRowDown: "Satırı aşağı taşı",
        tableMoveColumnLeft: "Sütunu sola taşı",
        tableMoveColumnRight: "Sütunu sağa taşı",
        tableDeleteRow: "Satırı sil",
        tableDeleteColumn: "Sütunu sil",
        tableDeleteTable: "Tabloyu sil",

        // Diğer
        inlineMathEmptyState: "LaTeX formülü",
        mathBlockEmptyState: "LaTeX formülünü düzenlemek için tıklayın",
        inputLatex: "LaTeX formülü girin",
        mermaidEmptyState: "Mermaid diyagramını düzenlemek için tıklayın",
        inputMermaid: "Mermaid diyagram kodu girin",
        imageCompatibilityRiskHover: "{ext}, bazı sistemlerde veya görünümlerde uyumluluk farkları gösterebilir ve düzgün işlenmeyebilir",
        imageRawLargeFileHover: "{ext} bir kamera RAW dosyasıdır (büyük dosya) ve yavaş yüklenebilir veya önizlenebilir; JPG/PNG/WebP'ye dönüştürmeyi veya genişliği {maxWidth}px içinde tutmayı düşünün",
        imageLargeFileHover: "Görüntü boyutu yaklaşık {size} (≥ 50 MB); yükleme veya kaydırma daha yavaş olabilir",
        imageCaption: "Altyazı",
        imagePlaceholder: "Altyazı ekleyin…",
        convertLinkToImage: "Görüntüye dönüştür",
        imageRenderFailed: "{ext} görüntüsü görüntülenemiyor. JPG'ye dönüştürün ve yeniden ekleyin.",
        specialImageMenu: {
            convertToJpg: "JPG'ye dönüştür",
            convertToPng: "PNG'ye dönüştür",
            compressImage: "Görüntüyü sıkıştır",
            convertAllFailed: "Başarısız tüm görüntüleri dönüştür",
            compressAll: "Tüm görüntüleri sıkıştır",
        },
        specialImageSavedToast: "{fileName} kaydedildi ve bağlantı güncellendi (orijinal korundu)",
        specialImageNeedSavedDocToast: "Görüntüleri dönüştürmeden veya sıkıştırmadan önce belgeyi kaydedin",
        specialImageActionFailedToast: "Görüntü dönüştürülemedi veya sıkıştırılamadı; orijinal korundu",
        specialImageBatchSummaryToast: "Bitti: {converted} dönüştürüldü, {skipped} atlandı, {failed} başarısız",

        copied: "Kopyalandı",
        copy: "Kopyala",

        // URL
        displayText: "Görünen metin",
        URL: "URL",
    },

    modal: {
        okBtn: "Tamam",
        cancelBtn: "İptal",
        shortcutHint: " + Enter ile onaylayın",
        syntaxError: "Sözdizimi hatası, kontrol edip tekrar deneyin"
    },

    document: {
        closeUnsavedTitle: "Kapatmadan önce {name} dosyasındaki değişiklikler kaydedilsin mi?",
        closeMissingTitle: "Özgün {name} dosyası artık mevcut değil. Kapatmadan önce yeni dosya olarak kaydedilsin mi?",
        saveBtn: "Kaydet",
        discardBtn: "At",

        externalModifiedTitle: "{name} dışarıda değiştirildi. Diskten yeniden yüklensin mi?",
        externalModifiedDesc: "Geçerli belgede kaydedilmemiş değişiklikler var. Yeniden yüklemek bellekteki düzenlemelerin üzerine yazar.",
        reloadBtn: "Yeniden yükle",
        keepCurrentBtn: "Mevcut sürümü koru",
        conflictTooltip: "Diskte dışarıda değiştirildi",

        saveFailedTitle: "{name} kaydedilemedi. Farklı kaydedilsin mi?",
        saveAsBtn: "Farklı kaydet",
        missingTooltip: "Özgün dosya eksik veya klasör bulunamadı",

        openFailedTitle: "{name} açılamadı"
    },

    statusBar: {
        // Kenar çubuğu ipuçları
        editor: "Düzenleyici modu",
        editorDescription: "Markdown belgelerini düzenle",
        notebook: "Not defteri modu",
        notebookDescription: "Notları düzenle ve yönet",
        outline: "Anahat",
        folder: "Geçerli klasör",

        // Sözcük sayısı / istatistikler
        wordCountTitle: "Sözcük sayısı",
        char: "karakter",
        chars: "karakter",
        word: "sözcük",
        words: "sözcük",
        block: "blok",
        blocks: "blok",
        line: "satır",
        lines: "satır",
        hour: "saat",
        hours: "saat",
        minute: "dakika",
        minutes: "dakika",
        readingTime: "Tahmini okuma süresi",
        saved: "Kaydedildi",
        unsaved: "Kaydedilmedi",
        createdAt: "Oluşturuldu",
        modifiedAt: "Değiştirildi",
        notSaved: "Henüz kaydedilmedi",

        // Mod değiştirme metinleri
        editMode: "Düzenleme modu",
        readOnlyMode: "Salt okunur",
        focusMode: "Odak modu",
        typewriterMode: "Daktilo modu",
        sourceMode: "Kaynak kod",
        exitSourceMode: "Kaynak görünümünden çık",

        // İpucu metinleri
        tooltipLock: "Belgeyi kilitle (salt okunur)\nGüvenli okuma için yanlışlıkla düzenlemeyi önler.",
        tooltipUnlock: "Belgenin kilidini aç (düzenlenebilir)\nBelgeyi düzenlenebilir duruma geri döndürür.",
        tooltipFocusMode: "Odak modu\nÇevredeki metni karartır ve geçerli paragrafı vurgular.",
        tooltipTypewriterMode: "Daktilo modu\nGeçerli yazım satırını ekranda dikey olarak ortalı tutar.",
        tooltipSourceEnter: "Kaynak kod modu\nHam Markdown sözdizimini doğrudan görüntüleyin ve düzenleyin.",
        tooltipSourceExit: "Kaynak modundan çık\nZengin metin görünümüne dönmek için tıklayın.",
        tooltipWordCount: "Sözcük sayısı"
    },
    sidebar: {
        outline: "Anahat",
        recent: "Son kullanılanlar",
        folder: "Klasör",
        parentDirectory: "Üst dizin",
        emptyOutline: "Anahat yok",
        noFolder: "Kaydedilmedi",
    },

    emoji: {
        ui: {
            searchPlaceholder: "Emoji ara",
            recommended: "Önerilen",
            recently: "Son kullanılanlar",
            noResults: "Eşleşen emoji yok",
            role: "Rol",
        },
        role: {
            default: "Genel",
            technical: "Teknoloji ve mühendislik",
            business: "İş ve yönetim",
            marketing: "Pazarlama ve iletişim",
            education: "Eğitim ve araştırma",
            medical: "Tıp ve sağlık",
        },
        roleDescription: {
            default: "Günlük notlar, kişisel günlükler, listeler ve genel işler için",
            technical: "Geliştiriciler, mühendisler, BT uzmanları ve teknik araştırmacılar için",
            business: "Proje yöneticileri, iş liderleri, yöneticiler, İK, finans ve hukuk için",
            marketing: "Pazarlama, satış, marka stratejisi, içerik üreticileri ve tasarımcılar için",
            education: "Öğrenciler, öğretmenler, eğitmenler, akademik araştırmacılar ve bilgi çalışanları için",
            medical: "Doktorlar, hemşireler, eczacılar, tıbbi araştırmacılar ve sağlık çalışanları için",
        },
        category: {
            status: "Durum ve uyarılar",

            default: {
                documents: "Belgeler ve düzen",
                tasks: "Görevler ve ilerleme",
                schedule: "Zaman ve takvim",
                communication: "İletişim ve iş birliği",
                daily: "Günlük yaşam",
                nature: "Doğa ve seyahat",
                creativity: "Yaratıcılık ve hobiler",
            },
            technical: {
                development: "Geliştirme ve kodlama",
                devices: "Sistemler ve cihazlar",
                engineering: "Mühendislik ve inşaat",
                debugging: "Hata ayıklama ve sorun giderme",
                network: "Ağ ve bağlantı",
                security: "Güvenlik ve izinler",
                release: "Sürümler ve yayınlar",
            },
            business: {
                projects: "Projeler ve hedefler",
                meetings: "Toplantılar ve planlama",
                documents: "Belgeler ve iş akışları",
                finance: "Finans ve bütçe",
                compliance: "Sözleşmeler ve uyumluluk",
                team: "Ekipler ve İK",
                operations: "Operasyonlar ve lojistik",
            },
            marketing: {
                branding: "Marka ve iletişim",
                design: "Yaratıcılık ve tasarım",
                content: "İçerik ve yazım",
                promotion: "Pazarlama ve tanıtım",
                sales: "Müşteriler ve satış",
                analytics: "Analitik ve büyüme",
                media: "Fotoğraf ve medya",
            },
            education: {
                learning: "Öğrenme ve dersler",
                teaching: "Eğitim ve sınıflar",
                knowledge: "Bilgi ve notlar",
                research: "Araştırma ve deneyler",
                science: "Matematik ve bilim",
                achievements: "Başarılar ve değerlendirme",
                thinking: "Düşünme ve keşif",
            },
            medical: {
                diagnosis: "Tanı ve belirtiler",
                treatment: "Tıbbi bakım ve tedavi",
                medication: "İlaçlar ve reçeteler",
                anatomy: "İnsan vücudu ve anatomi",
                examination: "Muayeneler ve sağlık metrikleri",
                wellness: "Sağlık ve iyilik hali",
                protection: "Tıbbi araştırma ve koruma",
            },
        },
    },

    export: {
        exportHtmlSuccess: "HTML dışa aktarıldı",
        exportHtmlError: "HTML dışa aktarılamadı",
        exportHtmlNoDoc: "Açık belge yok",
        exportHtmlEditorNotReady: "Düzenleyici hazır değil — dışa aktarılamıyor",
        exportHtmlPartialImageFailed: "Dışa aktarıldı ancak {count} görüntü kopyalanamadı",
        exportHtmlDefaultTitle: "Adsız belge",
        exportPDFSuccess: "PDF dışa aktarıldı",
        exportPDFError: "PDF dışa aktarılamadı",
    },

    notebook: {
        collapseSidebar: "Kenar çubuğunu daralt",
        expandSidebar: "Kenar çubuğunu genişlet",
        newSection: "Yeni bölüm",
        newSectionGroup: "Yeni bölüm grubu",
        newNotebook: "Yeni not defteri",
        openNotebook: "Not defterini aç",
        newPage: "Yeni sayfa",
        sortNone: "Yok",
        sortAlphabetical: "Alfabetik",
        sortCreatedAt: "Oluşturulma tarihi",
        sortUpdatedAt: "Değiştirilme tarihi",
    }
}
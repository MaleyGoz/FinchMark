// src/locales/fa.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "منو",
        save: "ذخیره",
        undo: "واگرد",
        redo: "ازنو",
        search: "جست‌وجو",
        newTab: "زبانه جدید",
        newTabName: "بی‌نام",
        closeTab: "بستن زبانه",
        closeOtherTabs: "بستن سایر زبانه‌ها",
        closeTabsToRight: "بستن زبانه‌های سمت راست",
        closeAllTabs: "بستن همه زبانه‌ها",
        restoreClosedTab: "بازگشایی زبانه بسته‌شده",
        openContainingFolder: "باز کردن پوشه فایل",
        rename: "تغییر نام",
        quickActionsTitle: "نمایش کنش‌های سریع",
    },
    menu: {
        new: "جدید",
        open: "باز کردن",
        recent: "فایل‌های اخیر",
        save: "ذخیره",
        saveAs: "ذخیره به نام",
        exportPdf: "خروجی PDF",
        exportHtml: "خروجی HTML",
        settings: "تنظیمات",
        help: "راهنما",
        about: "درباره FinchMark",

        // فایل‌های اخیر
        recentEmpty: "فایل اخیری وجود ندارد",
        recordHistory: "ثبت تاریخچه",
        clearHistory: "پاک کردن تاریخچه",

        macOSMenu: {
            file: "فایل",
            edit: "ویرایش",
            window: "پنجره",
            minimize: "کوچک‌سازی",
            zoom: "بزرگ‌نمایی",
            closeWindow: "بستن پنجره",
            hide: "پنهان کردن FinchMark",
            hideOthers: "پنهان کردن سایرین",
            showAll: "نمایش همه",
            quit: "خروج از FinchMark",
        },
    },

    settings: {
        // گروه‌های ناوبری
        groupSettings: "تنظیمات",
        groupHelp: "راهنما",
        groupAbout: "درباره FinchMark",

        // تنظیمات
        language: "زبان",
        appearance: "ظاهر",
        topbar: "نوار بالا",
        toolbar: "نوار ابزار",

        // راهنما
        shortcuts: "میان‌برهای صفحه‌کلید",
        guide: "راهنمای امکانات",

        // درباره
        introduction: "معرفی نرم‌افزار",
        privacy: "حریم خصوصی و امنیت",
        licenses: "مجوزها",
        updates: "بررسی به‌روزرسانی",

        // ظاهر
        light: "روشن",
        dark: "تیره",
        system: "هماهنگ با سیستم",
        editorBackground: "پس‌زمینه ویرایشگر",
        customColors: "رنگ‌های سفارشی",
        markdownBackground: "ناحیه سند",
        canvasBackground: "ناحیه بوم",
        resetAppearance: "بازنشانی به پیش‌فرض",
        presets: {
            classic: "کاغذ کلاسیک",
            warm: "مطالعه گرم",
            minimal: "مینیمال یکپارچه",
            cool: "خاکستری آبی سرد",
            graphite: "گرافیت کلاسیک",
            midnight: "آبی نیمه‌شب",
            warmDark: "ذغالی گرم",
            immersive: "تیره فراگیر",
        },

        // میان‌برها
        shortcutsPanel: {
            categoryFileAndTabs: "فایل‌ها و زبانه‌ها",
            categoryView: "نما",
            categoryGeneralEdit: "ویرایش عمومی",
            categoryTextFormat: "قالب‌بندی متن",
            categoryInsertElements: "درج عناصر",
            categoryTable: "عملیات جدول",
            categoryOther: "سایر",
            switchNextTab: "رفتن به زبانه بعدی",
            headings: "سرفصل‌های H1 / H2 / H3 / H4",
            tableHint: "زمانی فعال است که مکان‌نما داخل جدول باشد",
            quitApp: "خروج از برنامه",
            closeOverlay: "بستن کادر جست‌وجو / منو / پنجره ویرایش",
        },

        // راهنمای امکانات
        guidePanel: {
            title: "راهنمای امکانات",
            subtitle: "نگاهی سریع به گردش کار اصلی، راهبردهای قالب‌بندی و افزونه‌های FinchMark.",
            dualModeTitle: "ویرایش دوحالته",
            dualModeDesc: "به‌راحتی و با میان‌برها یا دکمه </> در نوار پایین، میان حالت دیداری (WYSIWYG) و حالت کد منبع جابه‌جا شوید. رابط دیداری همه نمادهای نحوی Markdown را — حتی در خط فعال — پنهان می‌کند، اما کاربران حرفه‌ای همچنان می‌توانند نحو Markdown را برای رندر فوری تایپ کنند یا از نوار ابزار و میان‌برها بهره ببرند. حالت کد منبع کنترل کامل متن را در اختیار شما می‌گذارد.",
            formatsTitle: "قالب‌های ‎.md و ‎.mdz",
            formatsDesc: "در FinchMark، قالب ‎.mdz از یک تعریف بسته‌بندی‌شده برای سند و منابع استفاده می‌کند؛ در واقع یک آرشیو ZIP شامل فایل ‎.md و پوشه تصاویر هم‌سطح «document-name.assets» که با هر ابزار آرشیوی قابل باز شدن است. ذخیره‌سازی بر اساس محتوا انجام می‌شود: اسناد بدون تصویر به‌صورت پیش‌فرض با ‎.md و اسناد بی‌نام دارای تصویر با ‎.mdz ذخیره می‌شوند (امکان تغییر دستی به ‎.md نیز وجود دارد).",
            imagesTitle: "پردازش تصاویر",
            imagesDesc: "تصاویر را با کشیدن و رها کردن، دکمه نوار ابزار، میان‌بر صفحه‌کلید یا چسباندن مستقیم از حافظه موقت درج کنید. افزون بر رندر بومی برای قالب‌های استاندارد، قالب‌های AVIF، HEIF/HEIC و JXL نیز پشتیبانی می‌شوند (ابتدا رمزگشایی بومی و در صورت نیاز تبدیل و ذخیره‌سازی در حافظه پنهان)، همراه با پیش‌نمایش و تبدیل فایل‌های حجیم برخی قالب‌های RAW دوربین.\n\nدر حالت ‎.md، پوشه‌های تصاویر موجود (مانند README در GitHub) دوباره استفاده می‌شوند؛ در غیر این صورت، تصاویر به‌صورت پیش‌فرض در پوشه هم‌سطح «document-name.assets» ذخیره می‌شوند. تبدیل و فشرده‌سازی فایل‌های اصلی را حفظ می‌کنند، روی منابع موجود بازنویسی نمی‌کنند، نام‌های تکراری را خودکار تغییر می‌دهند و خطاها را ایزوله می‌کنند تا یک تصویر خراب کل سند را مسدود نکند.",
            clipboardTitle: "کپی و چسباندن",
            clipboardDesc: "هنگام کپی، قالب‌های text/plain، text/html و text/markdown هم‌زمان نوشته می‌شوند تا برنامه مقصد مورد مناسب را انتخاب کند: مقصدهای متنی ساده (مانند دفترچه یادداشت و کادر گفتگو) نشانه‌های قالب‌بندی اضافی را حذف می‌کنند و فهرست‌ها، چک‌باکس‌ها، نقل‌قول‌ها، بلوک‌های کد و پیوند تصاویر را نگه می‌دارند؛ ویرایشگرهای متن غنی (مانند Word و Notion) قالب‌بندی معنایی را حفظ می‌کنند. چسباندن نیز همین سازگاری را دارد: محتوای کپی‌شده از سایر ویرایشگرها یا مرورگرها، یا متن خام Markdown، قالب خود را حفظ می‌کند یا به ساختار Markdown تبدیل می‌شود.",
            stackListTitle: "فهرست Stack",
            stackListDesc: "یک فهرست کارهای LIFO برای یادداشت‌های توسعه و کارهای در جریان با نشانگرهای (stack) / (stack:x) که به‌صورت نشان‌های قابل کلیک نمایش داده می‌شوند. فشردن Enter یک مورد جدید در بالا درج می‌کند (تقسیم در میانه خط متن باقیمانده را به بالا می‌برد)؛ فشردن Enter روی یک مورد خالی، استفاده از میان‌بر یا کلیک روی محتوای عادی در پایین باعث خروج از فهرست می‌شود. نشانگرهای درون بلوک‌های کد، نقل‌قول‌ها، جداول، بلوک‌های ریاضی، Mermaid، سرفصل‌ها یا کد درون‌خطی نادیده گرفته می‌شوند.",
            emojiTitle: "ایموجی هوشمند",
            emojiDesc: "با Ctrl + E یا دکمه ایموجی در سمت راست نوار ابزار باز می‌شود. بر اساس متن انتخاب‌شده یا متن نزدیک مکان‌نما پیشنهادهای مرتبط ارائه می‌دهد و جست‌وجو با کلیدواژه و مرور دسته‌بندی‌ها را برای درج سریع فراهم می‌کند.",
            extensionsTitle: "نحو Markdown و افزونه‌ها",
            extensionsDesc: "از یک لایه رندر انعطاف‌پذیر استفاده می‌کند که از فرمول‌های ریاضی LaTeX، نمودارهای Mermaid، جداول، هشدارهای GitHub، پانویس‌ها و افزونه‌های کنترل‌شده HTML (شامل kbd، br، sub، sup، ins، del، s، u، mark، details/summary، img کنترل‌شده و div/span سبک) پشتیبانی می‌کند. نشانه‌گذاری نامعتبر یا ناامن بدون خطا، حذف محتوا یا برهم زدن فرمول‌ها و چیدمان سند، به‌صورت متن ساده دست‌نخورده باقی می‌ماند.",
            exportPrintTitle: "خروجی گرفتن و چاپ",
            exportPrintDesc: "خروجی PDF و HTML برای یکدستی در اشتراک‌گذاری و چاپ، همواره از پس‌زمینه روشن استفاده می‌کنند (حالت تیره فقط مربوط به رابط کاربری است). برای جلوگیری از تفاوت تجربه چاپ بومی در سیستم‌عامل‌های مختلف، FinchMark پنجره چاپ داخلی ندارد؛ کلیدهای Ctrl/Cmd+P مستقیم خروجی PDF می‌گیرند تا بتوانید از هر نمایشگر PDF چاپ کنید.",
            tabsTitle: "زبانه‌ها و چندسندی",
            tabsDesc: "چند سند را هم‌زمان باز کنید یا فایل‌ها را برای باز شدن به داخل برنامه بکشید. زبانه‌ها از انتخاب چندگانه، انتخاب بازه‌ای و جابه‌جایی با کشیدن و رها کردن پشتیبانی می‌کنند و هنگام تداخل با تغییرات بیرونی، برای جلوگیری از بازنویسی ناخواسته هشدار می‌دهند.",
            rtlTitle: "پشتیبانی از متن راست‌به‌چپ (RTL)",
            rtlDesc: "محتوای راست‌به‌چپ مانند فارسی، عربی و عبری را بدون نیاز به تنظیم به‌صورت خودکار تشخیص می‌دهد. هر پاراگراف، سرفصل، فهرست، نقل‌قول و سلول جدول جهت خود را به‌طور مستقل تعیین کرده و راست‌چین می‌شود تا متن‌های چندزبانه در یک سند با هم تداخل نداشته باشند. رابط کاربری، منوها، کادرهای گفتگو و نمای کد منبع همیشه چپ‌به‌راست (LTR) می‌مانند و محتوای ماشینی مانند کد، فرمول، نمودار و پیوندها تحت تأثیر زمینه RTL قرار نمی‌گیرند.",
        },

        // معرفی نرم‌افزار
        introductionContent: {
            heroTitle: "ویرایشگر Markdown چندسکویی",
            heroSubtitle: "غنی‌تر از دفترچه یادداشت، ساده‌تر از Word — دقیقاً به‌اندازه.",
            whyTitle: "چرا ساخته شد",
            whyP1: "همین حالا هم ویرایشگرهای Markdown بسیار خوبی وجود دارند — مانند Typora، MarkText، Obsidian و Notion — در کنار مجموعه‌های اداری بالغ. هر کدام نقاط قوت خودشان را دارند و نیازی به ورود به رقابت صرفاً برای ساختن یک «ویرایشگر Markdown بهتر» نیست.",
            whyP2: "بیش از دو دهه پس از معرفی Markdown توسط John Gruber، این زبان در مستندات فنی، وب‌سایت‌ها، پایگاه‌های دانش و گردش‌کارهای هوش مصنوعی به‌طور گسترده استفاده می‌شود. با این حال یک مشکل باقی است: برای کاربران روزمره هنوز منحنی یادگیری دارد.",
            whyP3: "**توپر**، # سرفصل، > نقل‌قول — این نمادها نحو Markdown را می‌سازند، اما می‌توانند مانع کار بسیاری از افراد شوند. آنچه واقعاً جایش خالی است، یک ویرایشگر همه‌کاره و ساده است که هم برای کاربران عادی و هم حرفه‌ای طراحی شده باشد.",
            whyP4: "پاسخ ساده است: نحو کمتر، نوشتن بیشتر.",
            whyP5: "به همین دلیل یک رابط دیداری تمیز ساختم که تازه‌کارها بتوانند بلافاصله شروع به نوشتن کنند. برای کاربران حرفه‌ای نیز میان‌برهای کامل صفحه‌کلید، تایپ مستقیم نحو Markdown و حالت کد منبع همه چیز را سریع نگه می‌دارند.",
            whyQuote: "هدف اصلی در طراحی نحو قالب‌بندی Markdown این است که تا جای ممکن خوانا باشد.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark این چشم‌انداز را ادامه می‌دهد — تا نوشتن با Markdown نیز به همان اندازه آسان باشد.",
            featuresTitle: "ویژگی‌های کلیدی",
            feature1Title: "تجربه ویرایش غنی",
            feature1Desc: "نوار ابزار، نوار ابزار شناور انتخاب، میان‌برهای صفحه‌کلید، پیشنهاد هوشمند ایموجی، کپی و چسباندن چندقالب",
            feature2Title: "حالت‌های ویرایش انعطاف‌پذیر",
            feature2Desc: "نمای طرح کلی، درخت پوشه، حالت فقط‌خواندنی، حالت تمرکز، حالت ماشین‌تحریر، حالت ویرایش کد منبع",
            feature3Title: "مدیریت کارآمد زبانه‌ها",
            feature3Desc: "زبانه‌های متعدد، کشیدن و رها کردن برای باز کردن، انتخاب چندگانه، انتخاب بازه‌ای، مرتب‌سازی با کشیدن",
            feature4Title: "امنیت و بازیابی نشست",
            feature4Desc: "حافظه پنهان محلی رمزگذاری‌شده با AES-256-GCM، بازیابی خودکار پس از کرش یا قطع برق، هشدار تداخل فایل",
            feature5Title: "قالب‌های تصویر و سند",
            feature5Desc: "رندر تصاویر HEIF، AVIF و JXL با پیش‌نمایش RAW، بسته‌بندی ‎.mdz و خروجی PDF و HTML",
            feature6Title: "فهرست Stack",
            feature6Desc: "فهرست کارهای LIFO برای یادداشت‌های توسعه و وظایف در جریان",
            author: "توسعه‌دهنده: MaleyGoz",
            techStack: "پشته فناوری: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "نشانی پروژه: ",
        },

        // بررسی به‌روزرسانی
        updatesPanel: {
            checkButton: "بررسی",
            checkingButton: "در حال بررسی…",
            retryButton: "تلاش مجدد",
            downloadButton: "دانلود",
            checkingMessage: "در حال بررسی…",
            upToDateMessage: "به‌روز است",
            updateAvailableMessage: "نسخه جدید: {version}",
            checkFailedPrefix: "ناموفق",
            openReleasesLink: "انتشارها",
        },

        // حریم خصوصی و امنیت
        intro: "FinchMark بر پایه فلسفه طراحی محلی‌محور و اولویت حریم خصوصی ساخته شده است. داده‌های شما کاملاً در اختیار خودتان باقی می‌ماند.",
        localTitle: "ذخیره‌سازی محلی و رمزگذاری",
        localDesc: "همه داده‌های حافظه پنهان، محتوای زبانه‌ها، وضعیت نشست‌ها و تنظیمات به‌صورت محلی ذخیره شده و با رمزگذاری AES-256-GCM محافظت می‌شوند.",
        telemetryTitle: "بدون تله‌متری و ردیابی",
        telemetryDesc: "ما محتوای فایل‌ها، عادت‌های استفاده یا اطلاعات دستگاه شما را جمع‌آوری یا ارسال نمی‌کنیم. هیچ تله‌متری پس‌زمینه یا ردیابی رفتاری وجود ندارد.",
        networkTitle: "اتصالات شبکه",
        networkDesc: "به‌جز اتصال به API گیت‌هاب هنگام بررسی به‌روزرسانی و احتمال درخواست شبکه برای منابع راه‌دور داخل سند، این ابزار هیچ درخواست شبکه دیگری را به‌طور فعال آغاز نمی‌کند.",
        sessionTitle: "بازیابی نشست",
        sessionDesc: "همه زبانه‌های فایل‌های کوچک عادی باز را به‌صورت خودکار رمزگذاری و کش می‌کند تا پس از خروج غیرمنتظره یا وقفه سیستم بتوانید نشست قبلی خود را بازیابی کنید.",
    },

    toolbar: {
        toolbarFloating: "نوار ابزار شناور",
        toolbarHidden: "پنهان کردن نوار ابزار",
        toolbarPinned: "سنجاق کردن به بالا",

        // ورودی گروه‌ها
        pasteGroup: "چسباندن",
        formatGroup: "قالب‌بندی",
        headingGroup: "سرفصل‌ها",
        listGroup: "فهرست‌ها",
        taskGroup: "فهرست کارها",
        quoteGroup: "نقل‌قول‌ها",
        moreTools: "بیشتر",

        // گروه چسباندن
        paste: "چسباندن",
        pasteAsPlainText: "چسباندن به‌عنوان متن ساده",
        copy: "کپی",
        cut: "برش",

        // گروه قالب‌بندی
        bold: "توپر",
        italic: "کج",
        strikethrough: "خط‌خورده",
        link: "پیوند",
        inlineCode: "کد درون‌خطی",
        clearFormatting: "پاک کردن قالب‌بندی",

        // گروه سرفصل‌ها
        h1: "سرفصل ۱",
        h2: "سرفصل ۲",
        h3: "سرفصل ۳",
        h4: "سرفصل ۴",

        // گروه فهرست‌ها
        unorderedList: "فهرست نقطه‌ای",
        orderedList: "فهرست شماره‌ای",

        // گروه فهرست کارها
        taskList: "فهرست کارها",
        stackList: "فهرست Stack",

        // دکمه‌های مستقل
        image: "تصویر",
        table: "جدول",

        // گروه بیشتر
        blockquote: "بلوک نقل‌قول",
        codeBlock: "بلوک کد",
        inlineMath: "فرمول درون‌خطی",
        mathBlock: "بلوک فرمول",
        mermaid: "نمودار Mermaid",
        thematicBreak: "خط افقی",

        // ایموجی
        emojiPanel: "ایموجی",
        insertEmoji: "درج {emoji}"
    },

    editor: {
        welcomeTitle: "📝 به FinchMark خوش آمدید",
        readOnlyModeToast: "حالت فقط‌خواندنی فعال است و ویرایش غیرفعال است. برای ویرایش، روی دکمه 🔒 در گوشه پایین سمت راست کلیک کنید.",
        focusModeToast: "حالت تمرکز فعال است. برای خروج، روی دکمه 🎯 در گوشه پایین سمت راست کلیک کنید.",
        typewriterModeToast: "حالت ماشین‌تحریر فعال است. برای خروج، روی دکمه ⌨️ در گوشه پایین سمت راست کلیک کنید.",
        sourceCodeModeToast: "حالت کد منبع فعال است. برای خروج، روی دکمه </> در گوشه پایین سمت راست کلیک کنید.",

        // هشدارها
        note: "یادداشت",
        tip: "نکته",
        important: "مهم",
        caution: "احتیاط",
        warning: "هشدار",

        // جست‌وجو
        find: "یافتن",
        replace: "جایگزینی",
        replaceAll: "جایگزینی همه",
        next: "مورد بعدی",
        previous: "مورد قبلی",
        matchCase: "حساس به حروف بزرگ و کوچک",
        matchWholeWord: "تطابق کل واژه",
        useRegularExpression: "استفاده از عبارت باقاعده",
        close: "بستن",
        toggleReplace: "نمایش/پنهان کردن جایگزینی",
        noResults: "نتیجه‌ای یافت نشد",
        searchResults: "نتایج تطابق: ",

        // منوی کلیک راست
        contextMenuUndo: "واگرد",
        contextMenuRedo: "ازنو",
        contextMenuCut: "برش",
        contextMenuCopy: "کپی",
        contextMenuPaste: "چسباندن",
        contextMenuPasteAsPlainText: "چسباندن به‌عنوان متن ساده",
        contextMenuDelete: "حذف",
        contextMenuSelectAll: "انتخاب همه",

        // جدول
        tableGroupInsert: "درج",
        tableGroupMove: "جابه‌جایی",
        tableGroupDelete: "حذف",
        tableAlignLeft: "تراز به چپ",
        tableAlignCenter: "وسط‌چین",
        tableAlignRight: "تراز به راست",
        tableInsertRowAbove: "درج سطر در بالا",
        tableInsertRowBelow: "درج سطر در پایین",
        tableInsertColumnLeft: "درج ستون در چپ",
        tableInsertColumnRight: "درج ستون در راست",
        tableMoveRowUp: "انتقال سطر به بالا",
        tableMoveRowDown: "انتقال سطر به پایین",
        tableMoveColumnLeft: "انتقال ستون به چپ",
        tableMoveColumnRight: "انتقال ستون به راست",
        tableDeleteRow: "حذف سطر",
        tableDeleteColumn: "حذف ستون",
        tableDeleteTable: "حذف جدول",

        // سایر
        inlineMathEmptyState: "فرمول LaTeX",
        mathBlockEmptyState: "برای ویرایش فرمول LaTeX کلیک کنید",
        inputLatex: "فرمول LaTeX را وارد کنید",
        mermaidEmptyState: "برای ویرایش نمودار Mermaid کلیک کنید",
        inputMermaid: "کد نمودار Mermaid را وارد کنید",
        imageCompatibilityRiskHover: "ممکن است {ext} در برخی سیستم‌ها یا نماها ناسازگاری داشته باشد و به‌درستی نمایش داده نشود",
        imageRawLargeFileHover: "{ext} یک فایل RAW دوربین (حجیم) است و ممکن است بارگذاری یا پیش‌نمایش آن کند باشد؛ تبدیل به JPG/PNG/WebP یا نگه داشتن عرض در محدوده {maxWidth}px توصیه می‌شود",
        imageLargeFileHover: "حجم تصویر حدود {size} است (≥ 50MB)؛ ممکن است بارگذاری یا پیمایش کندتر باشد",
        imageCaption: "زیرنویس",
        imagePlaceholder: "افزودن زیرنویس…",
        convertLinkToImage: "تبدیل به تصویر",
        imageRenderFailed: "نمایش تصویر {ext} ممکن نیست. لطفاً آن را به JPG تبدیل کرده و دوباره درج کنید.",
        specialImageMenu: {
            convertToJpg: "تبدیل به JPG",
            convertToPng: "تبدیل به PNG",
            compressImage: "فشرده‌سازی تصویر",
            convertAllFailed: "تبدیل همه تصاویر ناموفق",
            compressAll: "فشرده‌سازی همه تصاویر",
        },
        specialImageSavedToast: "{fileName} ذخیره و پیوند به‌روزرسانی شد (فایل اصلی حفظ شد)",
        specialImageNeedSavedDocToast: "لطفاً پیش از تبدیل یا فشرده‌سازی تصاویر، سند را ذخیره کنید",
        specialImageActionFailedToast: "تبدیل یا فشرده‌سازی تصویر ناموفق بود؛ فایل اصلی حفظ شد",
        specialImageBatchSummaryToast: "انجام شد: {converted} تبدیل‌شده، {skipped} ردشده، {failed} ناموفق",

        copied: "کپی شد",
        copy: "کپی",

        // پیوند
        displayText: "متن نمایشی",
        URL: "نشانی اینترنتی",
    },

    modal: {
        okBtn: "تأیید",
        cancelBtn: "لغو",
        shortcutHint: " + Enter برای تأیید",
        syntaxError: "خطای نحوی؛ لطفاً بررسی کرده و دوباره تلاش کنید"
    },

    document: {
        closeUnsavedTitle: "تغییرات {name} پیش از بستن ذخیره شود؟",
        closeMissingTitle: "فایل اصلی {name} دیگر وجود ندارد. آیا می‌خواهید پیش از بستن آن را به‌عنوان فایل جدید ذخیره کنید؟",
        saveBtn: "ذخیره",
        discardBtn: "دور انداختن",

        externalModifiedTitle: "{name} از بیرون تغییر کرده است. دوباره از دیسک بارگذاری شود؟",
        externalModifiedDesc: "سند فعلی دارای تغییرات ذخیره‌نشده است. بارگذاری مجدد ویرایش‌های داخل حافظه را بازنویسی می‌کند.",
        reloadBtn: "بارگذاری مجدد",
        keepCurrentBtn: "نگه داشتن نسخه فعلی",
        conflictTooltip: "از بیرون روی دیسک تغییر کرده است",

        saveFailedTitle: "ذخیره {name} ناموفق بود. ذخیره به نام؟",
        saveAsBtn: "ذخیره به نام",
        missingTooltip: "فایل اصلی یا پوشه پیدا نشد",

        openFailedTitle: "باز کردن {name} ناموفق بود"
    },

    statusBar: {
        // راهنمای نوار کناری
        editor: "حالت ویرایشگر",
        editorDescription: "ویرایش اسناد Markdown",
        notebook: "حالت دفترچه",
        notebookDescription: "سازمان‌دهی و مدیریت یادداشت‌ها",
        outline: "طرح کلی",
        folder: "پوشه فعلی",

        // شمارش کلمات / آمار
        wordCountTitle: "شمارش کلمات",
        char: "نویسه",
        chars: "نویسه",
        word: "واژه",
        words: "واژه",
        block: "بلوک",
        blocks: "بلوک",
        line: "خط",
        lines: "خط",
        hour: "ساعت",
        hours: "ساعت",
        minute: "دقیقه",
        minutes: "دقیقه",
        readingTime: "زمان تقریبی مطالعه",
        saved: "ذخیره‌شده",
        unsaved: "ذخیره‌نشده",
        createdAt: "تاریخ ایجاد",
        modifiedAt: "تاریخ ویرایش",
        notSaved: "هنوز ذخیره نشده",

        // متن تغییر حالت
        editMode: "حالت ویرایش",
        readOnlyMode: "فقط‌خواندنی",
        focusMode: "حالت تمرکز",
        typewriterMode: "حالت ماشین‌تحریر",
        sourceMode: "کد منبع",
        exitSourceMode: "خروج از نمای کد منبع",

        // متن راهنماها
        tooltipLock: "قفل کردن سند (فقط‌خواندنی)\nجلوگیری از ویرایش ناخواسته برای مطالعه ایمن.",
        tooltipUnlock: "باز کردن قفل سند (قابل ویرایش)\nبازگرداندن سند به حالت قابل ویرایش.",
        tooltipFocusMode: "حالت تمرکز\nکم‌رنگ کردن متن اطراف و برجسته‌سازی پاراگراف فعلی.",
        tooltipTypewriterMode: "حالت ماشین‌تحریر\nنگه داشتن خط در حال تایپ در وسط عمودی صفحه.",
        tooltipSourceEnter: "حالت کد منبع\nمشاهده و ویرایش مستقیم نحو خام Markdown.",
        tooltipSourceExit: "خروج از حالت کد منبع\nبرای بازگشت به نمای متن غنی کلیک کنید.",
        tooltipWordCount: "شمارش کلمات"
    },
    sidebar: {
        outline: "طرح کلی",
        recent: "اخیر",
        folder: "پوشه",
        parentDirectory: "پوشه بالادستی",
        emptyOutline: "طرح کلی وجود ندارد",
        noFolder: "ذخیره نشده",
    },

    emoji: {
        ui: {
            searchPlaceholder: "جست‌وجوی ایموجی",
            recommended: "پیشنهادی",
            recently: "اخیر",
            noResults: "ایموجی مطابقی یافت نشد",
            role: "نقش",
        },
        role: {
            default: "عمومی",
            technical: "فناوری و مهندسی",
            business: "کسب‌وکار و مدیریت",
            marketing: "بازاریابی و ارتباطات",
            education: "آموزش و پژوهش",
            medical: "پزشکی و سلامت",
        },
        roleDescription: {
            default: "برای یادداشت‌های روزمره، دفترچه خاطرات، فهرست‌ها و کارهای عمومی",
            technical: "برای توسعه‌دهندگان، مهندسان، متخصصان فناوری اطلاعات و پژوهشگران فنی",
            business: "برای مدیران پروژه، مدیران کسب‌وکار، اداری، منابع انسانی، مالی و حقوقی",
            marketing: "برای بازاریابان، فروش، راهبرد برند، تولیدکنندگان محتوا و طراحان",
            education: "برای دانش‌آموزان، معلمان، مدرسان، پژوهشگران دانشگاهی و دانش‌ورزان",
            medical: "برای پزشکان، پرستاران، داروسازان، پژوهشگران پزشکی و متخصصان سلامت",
        },
        category: {
            status: "وضعیت و هشدارها",

            default: {
                documents: "اسناد و سازمان‌دهی",
                tasks: "وظایف و پیشرفت",
                schedule: "زمان و برنامه",
                communication: "ارتباط و همکاری",
                daily: "زندگی روزمره",
                nature: "طبیعت و سفر",
                creativity: "خلاقیت و سرگرمی",
            },
            technical: {
                development: "توسعه و برنامه‌نویسی",
                devices: "سیستم‌ها و دستگاه‌ها",
                engineering: "مهندسی و ساخت",
                debugging: "اشکال‌زدایی و عیب‌یابی",
                network: "شبکه و اتصال",
                security: "امنیت و دسترسی‌ها",
                release: "نسخه‌ها و انتشار",
            },
            business: {
                projects: "پروژه‌ها و اهداف",
                meetings: "جلسات و زمان‌بندی",
                documents: "اسناد و گردش‌کار",
                finance: "مالی و بودجه",
                compliance: "قراردادها و انطباق",
                team: "تیم‌ها و منابع انسانی",
                operations: "عملیات و لجستیک",
            },
            marketing: {
                branding: "برندسازی و ارتباطات",
                design: "خلاقیت و طراحی",
                content: "محتوا و نویسندگی",
                promotion: "بازاریابی و تبلیغات",
                sales: "مشتریان و فروش",
                analytics: "تحلیل و رشد",
                media: "عکاسی و رسانه",
            },
            education: {
                learning: "یادگیری و دوره‌ها",
                teaching: "تدریس و کلاس‌ها",
                knowledge: "دانش و یادداشت‌ها",
                research: "پژوهش و آزمایش",
                science: "ریاضی و علوم",
                achievements: "دستاوردها و ارزیابی",
                thinking: "تفکر و کاوش",
            },
            medical: {
                diagnosis: "تشخیص و علائم",
                treatment: "مراقبت پزشکی و درمان",
                medication: "دارو و نسخه‌ها",
                anatomy: "بدن انسان و آناتومی",
                examination: "آزمایش‌ها و شاخص‌های سلامت",
                wellness: "سلامت و تندرستی",
                protection: "پژوهش پزشکی و پیشگیری",
            },
        },
    },

    export: {
        exportHtmlSuccess: "خروجی HTML گرفته شد",
        exportHtmlError: "خروجی HTML ناموفق بود",
        exportHtmlNoDoc: "هیچ سندی باز نیست",
        exportHtmlEditorNotReady: "ویرایشگر آماده نیست — امکان خروجی گرفتن وجود ندارد",
        exportHtmlPartialImageFailed: "خروجی گرفته شد، اما کپی {count} تصویر ناموفق بود",
        exportHtmlDefaultTitle: "سند بی‌نام",
        exportPDFSuccess: "خروجی PDF گرفته شد",
        exportPDFError: "خروجی PDF ناموفق بود",
    },

    notebook: {
        collapseSidebar: "جمع کردن نوار کناری",
        expandSidebar: "باز کردن نوار کناری",
        newSection: "بخش جدید",
        newSectionGroup: "گروه بخش جدید",
        newNotebook: "دفترچه جدید",
        openNotebook: "باز کردن دفترچه",
        newPage: "صفحه جدید",
        sortNone: "هیچ‌کدام",
        sortAlphabetical: "الفبایی",
        sortCreatedAt: "تاریخ ایجاد",
        sortUpdatedAt: "تاریخ ویرایش",
    }
}
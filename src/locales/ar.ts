// src/locales/ar.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "القائمة",
        save: "حفظ",
        undo: "تراجع",
        redo: "إعادة",
        search: "بحث",
        newTab: "تبويب جديد",
        newTabName: "بدون عنوان",
        closeTab: "إغلاق التبويب",
        closeOtherTabs: "إغلاق التبويبات الأخرى",
        closeTabsToRight: "إغلاق التبويبات إلى اليمين",
        closeAllTabs: "إغلاق جميع التبويبات",
        restoreClosedTab: "إعادة فتح التبويب المغلق",
        openContainingFolder: "فتح مجلد الملف",
        rename: "إعادة تسمية",
        quickActionsTitle: "إظهار الإجراءات السريعة",
    },
    menu: {
        new: "جديد",
        open: "فتح",
        recent: "الأخيرة",
        save: "حفظ",
        saveAs: "حفظ باسم",
        exportPdf: "تصدير كـ PDF",
        exportHtml: "تصدير كـ HTML",
        settings: "الإعدادات",
        help: "المساعدة",
        about: "حول FinchMark",

        // الأخيرة
        recentEmpty: "لا توجد ملفات أخيرة",
        recordHistory: "تسجيل السجل",
        clearHistory: "مسح السجل",

        macOSMenu: {
            file: "ملف",
            edit: "تحرير",
            window: "نافذة",
            minimize: "تصغير",
            zoom: "تكبير",
            closeWindow: "إغلاق النافذة",
            hide: "إخفاء",
            hideOthers: "إخفاء الآخرين",
            showAll: "إظهار الكل",
            quit: "إنهاء",
        },
    },

    settings: {
        // مجموعات التنقل
        groupSettings: "الإعدادات",
        groupHelp: "المساعدة",
        groupAbout: "حول FinchMark",

        // الإعدادات
        language: "اللغة",
        appearance: "المظهر",
        topbar: "الشريط العلوي",
        toolbar: "شريط الأدوات",

        // المساعدة
        shortcuts: "اختصارات لوحة المفاتيح",
        guide: "دليل الميزات",

        // حول
        introduction: "نبذة عن التطبيق",
        privacy: "الخصوصية والأمان",
        licenses: "التراخيص",
        updates: "التحقق من التحديثات",

        // المظهر
        light: "فاتح",
        dark: "داكن",
        system: "النظام",
        editorBackground: "خلفية المحرر",
        customColors: "ألوان مخصصة",
        markdownBackground: "منطقة المستند",
        canvasBackground: "منطقة اللوحة",
        resetAppearance: "استعادة الافتراضي",
        presets: {
            classic: "ورقي كلاسيكي",
            warm: "قراءة دافئة",
            minimal: "بسيط متكامل",
            cool: "رمادي مزرق بارد",
            graphite: "غرافيتي كلاسيكي",
            midnight: "أزرق منتصف الليل",
            warmDark: "فحمي دافئ",
            immersive: "داكن غامر",
        },

        // الاختصارات
        shortcutsPanel: {
            categoryFileAndTabs: "الملفات والتبويبات",
            categoryView: "العرض",
            categoryGeneralEdit: "التحرير العام",
            categoryTextFormat: "تنسيق النص",
            categoryInsertElements: "إدراج العناصر",
            categoryTable: "عمليات الجدول",
            categoryOther: "أخرى",
            switchNextTab: "التبديل إلى التبويب التالي",
            headings: "العناوين H1 / H2 / H3 / H4",
            tableHint: "يُفعّل عندما يكون المؤشر داخل جدول",
            quitApp: "إنهاء التطبيق",
            closeOverlay: "إغلاق البحث / القائمة / نافذة التحرير المنبثقة",
        },

        // دليل الميزات
        guidePanel: {
            title: "دليل الميزات",
            subtitle: "نظرة سريعة على سير العمل الأساسي في FinchMark واستراتيجيات التنسيق والملحقات.",
            dualModeTitle: "التحرير ثنائي الوضع",
            dualModeDesc: "انتقل بسلاسة بين الوضع المرئي (WYSIWYG) ووضع الشيفرة المصدرية عبر الاختصارات أو زر </> في الشريط السفلي. تخفي الواجهة المرئية جميع رموز صياغة Markdown — حتى في السطر النشط — مع إتاحة الكتابة المباشرة بصياغة Markdown للعرض الفوري أو استخدام شريط الأدوات والاختصارات. يوفر وضع المصدر تحكماً كاملاً بالنص.",
            formatsTitle: "تنسيقا ‎.md و ‎.mdz",
            formatsDesc: "في FinchMark، يعتمد ‎.mdz تعريفاً مجمّعاً للمستند والموارد؛ وهو في جوهره أرشيف ZIP يحتوي على ملف ‎.md ومجلد الصور المجاور «document-name.assets»، ويمكن فتحه بأي أداة أرشفة. يعتمد الحفظ على المحتوى: المستندات الخالية من الصور تُحفظ افتراضياً بصيغة ‎.md، بينما تُحفظ المستندات غير المسماة التي تحتوي على صور افتراضياً بصيغة ‎.mdz (مع إمكانية التبديل إلى ‎.md يدوياً).",
            imagesTitle: "معالجة الصور",
            imagesDesc: "أدرج الصور بالسحب والإفلات أو عبر زر شريط الأدوات أو الاختصارات أو اللصق المباشر من الحافظة. وإلى جانب العرض الأصلي للتنسيقات القياسية، تُدعم تنسيقات AVIF وHEIF/HEIC وJXL (أولوية لفك الترميز الأصلي مع التخزين المؤقت للتحويل التلقائي عند التعذر)، إضافة إلى معاينة وتحويل الملفات الكبيرة لبعض تنسيقات RAW الخاصة بالكاميرات.\n\nفي وضع ‎.md، يُعاد استخدام مجلدات الصور الموجودة (كما في ملفات GitHub README)؛ وإلا تُحفظ الصور افتراضياً في مجلد مجاور باسم «document-name.assets». يحافظ التحويل والضغط على الملفات الأصلية ولا يكتبان فوق الموارد الحالية، ويعيدان تسمية التكرارات تلقائياً مع عزل الأخطاء حتى لا يعطّل ملف صورة تالف المستند بأكمله.",
            clipboardTitle: "النسخ واللصق",
            clipboardDesc: "يكتب النسخ تنسيقات text/plain وtext/html وtext/markdown في آنٍ واحد ليختار التطبيق الهدف ما يناسبه: تزيل وجهات النص العادي (مثل المفكرة وصناديق الدردشة) علامات التنسيق الزائدة مع الإبقاء على القوائم وخانات الاختيار والاقتباسات وحواجز الشيفرة وروابط الصور؛ بينما تحافظ محررات النص المنسّق (مثل Word وNotion) على التنسيق الدلالي. ويتسم اللصق بالتوافق نفسه: سواء نُسخ المحتوى من محررات أو متصفحات أخرى أو أُلصق كمصدر Markdown مباشر، فسيُحفظ تنسيقه أو يُحوّل إلى بنية Markdown.",
            stackListTitle: "قائمة Stack",
            stackListDesc: "قائمة مهام LIFO لملاحظات التطوير والمهام الجارية باستخدام علامات (stack) / (stack:x) التي تُعرض كشارات قابلة للنقر. يؤدي الضغط على Enter إلى إدراج عنصر جديد أعلى العنصر الحالي (وتقسيم منتصف السطر ينقل النص اللاحق للأعلى)؛ أما الضغط على Enter في عنصر فارغ أو استخدام الاختصار أو النقر على محتوى عادي أدناه فيؤدي إلى الخروج من القائمة. يتم تجاهل العلامات داخل كتل الشيفرة والاقتباسات والجداول والكتل الرياضية وMermaid والعناوين أو المغلفة بشيفرة مضمّنة.",
            emojiTitle: "الرموز التعبيرية الذكية",
            emojiDesc: "افتحها عبر Ctrl + E أو زر الرموز التعبيرية على يمين شريط الأدوات. توفر اقتراحات تراعي السياق بناءً على التحديد أو النص القريب، إلى جانب البحث بالكلمات المفتاحية والتصفح حسب الفئة للإدراج السريع.",
            extensionsTitle: "صياغة Markdown والملحقات",
            extensionsDesc: "تستخدم طبقة عرض مرنة تدعم معادلات LaTeX الرياضية ومخططات Mermaid والجداول وتنبيهات GitHub والحواشي السفلية وملحقات HTML المضبوطة (kbd وbr وsub وsup وins وdel وs وu وmark وdetails/summary وimg المضبوط وdiv/span الخفيف). تبقى العلامات غير الصالحة أو غير الآمنة كنص عادي دون تعطل أو ابتلاع للمحتوى أو الإخلال بالمعادلات وتخطيط المستند.",
            exportPrintTitle: "التصدير والطباعة",
            exportPrintDesc: "يستخدم تصدير PDF وHTML دائماً خلفية فاتحة لضمان اتساق المشاركة والطباعة (الوضع الداكن مقتصر على واجهة المستخدم). لتجنب اختلاف تجربة الطباعة الأصلية بين الأنظمة، لا يتضمن FinchMark مربع حوار طباعة مدمجاً؛ يصدّر Ctrl/Cmd+P مباشرة إلى PDF لتتمكن من الطباعة عبر أي عارض PDF.",
            tabsTitle: "التبويبات وتعدد المستندات",
            tabsDesc: "افتح عدة مستندات في آنٍ واحد أو اسحب الملفات لفتحها. تدعم التبويبات التحديد المتعدد وتحديد النطاق وإعادة الترتيب بالسحب، مع تنبيهات تعارض عند تصادم التعديلات الخارجية للمنع من الكتابة فوق التغييرات عن طريق الخطأ.",
            rtlTitle: "دعم نصوص RTL",
            rtlDesc: "يكتشف تلقائياً المحتوى المكتوب من اليمين إلى اليسار (RTL) مثل العربية والفارسية والعبرية دون الحاجة إلى إعداد. تحدد كل فقرة وعنوان وقائمة واقتباس وخلية جدول اتجاهها بشكل مستقل وتُحاذي إلى اليمين، بحيث لا تتداخل اللغات المختلطة في المستند نفسه. تبقى الواجهة والقوائم والحوارات وعرض الشيفرة المصدرية باتجاه LTR دائماً، ولن يتأثر المحتوى الآلي مثل الشيفرة والرياضيات والمخططات والروابط بسياق RTL.",
        },

        // نبذة عن التطبيق
        introductionContent: {
            heroTitle: "محرر Markdown متعدد المنصات",
            heroSubtitle: "أغنى من المفكرة، وأبسط من Word — تماماً كما ينبغي.",
            whyTitle: "لماذا وُجد",
            whyP1: "توجد بالفعل العديد من محررات Markdown الممتازة — مثل Typora وMarkText وObsidian وNotion — إلى جانب حزم مكتبية ناضجة. لكل منها نقاط قوته، ولا داعي لدخول السباق لمجرد بناء «محرر Markdown أفضل» آخر.",
            whyP2: "بعد أكثر من عقدين على تقديم John Gruber لصياغة Markdown، أصبحت مستخدمة على نطاق واسع في التوثيق التقني والمواقع وقواعد المعرفة وسير عمل الذكاء الاصطناعي. ومع ذلك تبقى مشكلة واحدة: لا يزال لها منحنى تعلّم للمستخدمين اليوميين.",
            whyP3: "**عريض**، # عنوان، > اقتباس — تشكّل هذه الرموز صياغة Markdown، لكنها قد تقف عائقاً أمام كثيرين. ما ينقصنا حقاً هو محرر متعدد الاستخدامات وسهل الاستعمال مصمم للمستخدمين اليوميين والمحترفين معاً.",
            whyP4: "الجواب بسيط: صياغة أقل، وكتابة أكثر.",
            whyP5: "لذلك بنيت واجهة مرئية نظيفة تتيح للمبتدئين البدء بالكتابة فوراً. أما للمستخدمين المتقدمين، فتُبقي اختصارات لوحة المفاتيح الكاملة وإدخال صياغة Markdown ووضع المصدر كل شيء سريعاً.",
            whyQuote: "الهدف التصميمي الأسمى لصياغة تنسيق Markdown هو جعلها قابلة للقراءة قدر الإمكان.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "يواصل FinchMark هذه الرؤية — ليجعل كتابة Markdown سهلة بالقدر ذاته.",
            featuresTitle: "الميزات الرئيسية",
            feature1Title: "تجربة تحرير غنية",
            feature1Desc: "شريط أدوات، شريط تحديد عائم، اختصارات لوحة المفاتيح، اقتراحات ذكية للرموز التعبيرية، نسخ ولصق متعدد التنسيقات",
            feature2Title: "أوضاع تحرير مرنة",
            feature2Desc: "عرض المخطط التفصيلي، شجرة المجلدات، وضع القراءة فقط، وضع التركيز، وضع الآلة الكاتبة، وضع تحرير المصدر",
            feature3Title: "إدارة فعّالة للتبويبات",
            feature3Desc: "تبويبات متعددة، السحب والإفلات للفتح، تحديد متعدد، تحديد نطاق، إعادة ترتيب بالسحب والإفلات",
            feature4Title: "الأمان واستعادة الجلسة",
            feature4Desc: "ذاكرة تخزين مؤقت محلية مشفرة بـ AES-256-GCM، استعادة تلقائية بعد التعطل أو انقطاع الكهرباء، تنبيهات تعارض الملفات",
            feature5Title: "تنسيقات الصور والمستندات",
            feature5Desc: "عرض صور HEIF وAVIF وJXL مع معاينة RAW، حزم ‎.mdz، وتصدير PDF وHTML",
            feature6Title: "قائمة Stack",
            feature6Desc: "قائمة مهام LIFO لملاحظات التطوير والمهام الجارية",
            author: "المطور: MaleyGoz",
            techStack: "المكدس التقني: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "رابط المشروع: ",
        },

        // التحقق من التحديثات
        updatesPanel: {
            checkButton: "تحقق",
            checkingButton: "جارٍ التحقق…",
            retryButton: "إعادة المحاولة",
            downloadButton: "تنزيل",
            checkingMessage: "جارٍ التحقق…",
            upToDateMessage: "محدّث بالكامل",
            updateAvailableMessage: "جديد: {version}",
            checkFailedPrefix: "فشل",
            openReleasesLink: "الإصدارات",
        },

        // الخصوصية والأمان
        intro: "يلتزم FinchMark بفلسفة تصميم تضع التخزين المحلي والخصوصية أولاً. تبقى بياناتك تحت سيطرتك الكاملة.",
        localTitle: "التخزين المحلي والتشفير",
        localDesc: "تُحفظ جميع البيانات المخزنة مؤقتاً ومحتويات التبويبات وحالات الجلسات والإعدادات محلياً وتُؤمّن بتشفير AES-256-GCM.",
        telemetryTitle: "بدون قياس عن بُعد أو تتبع",
        telemetryDesc: "لا نجمع أو نرفع محتوى ملفاتك أو عادات استخدامك أو معلومات جهازك. لا يوجد قياس عن بُعد في الخلفية ولا تتبع سلوكي.",
        networkTitle: "اتصالات الشبكة",
        networkDesc: "باستثناء الاتصال بواجهة GitHub API عند التحقق من التحديثات، واحتمال أن تولّد الموارد البعيدة في المستند طلبات شبكة، لن يبدأ هذا التطبيق أي طلبات شبكة أخرى بشكل استباقي.",
        sessionTitle: "استعادة الجلسة",
        sessionDesc: "يشفّر ويخزّن مؤقتاً تلقائياً جميع تبويبات الملفات الصغيرة العادية المفتوحة، مما يتيح استعادة جلسة عملك السابقة بعد الخروج غير المتوقع أو انقطاعات النظام.",
    },

    toolbar: {
        toolbarFloating: "شريط أدوات عائم",
        toolbarHidden: "إخفاء شريط الأدوات",
        toolbarPinned: "تثبيت في الأعلى",

        // مداخل المجموعات
        pasteGroup: "لصق",
        formatGroup: "التنسيق",
        headingGroup: "العناوين",
        listGroup: "القوائم",
        taskGroup: "قوائم المهام",
        quoteGroup: "الاقتباسات",
        moreTools: "المزيد",

        // مجموعة اللصق
        paste: "لصق",
        pasteAsPlainText: "لصق كنص عادي",
        copy: "نسخ",
        cut: "قص",

        // مجموعة التنسيق
        bold: "عريض",
        italic: "مائل",
        strikethrough: "يتوسطه خط",
        link: "رابط",
        inlineCode: "شيفرة مضمّنة",
        clearFormatting: "مسح التنسيق",

        // مجموعة العناوين
        h1: "عنوان 1",
        h2: "عنوان 2",
        h3: "عنوان 3",
        h4: "عنوان 4",

        // مجموعة القوائم
        unorderedList: "قائمة نقطية",
        orderedList: "قائمة مرقمة",

        // مجموعة قوائم المهام
        taskList: "قائمة مهام",
        stackList: "قائمة Stack",

        // أزرار مستقلة
        image: "صورة",
        table: "جدول",

        // مجموعة المزيد
        blockquote: "كتلة اقتباس",
        codeBlock: "كتلة شيفرة",
        inlineMath: "رياضيات مضمّنة",
        mathBlock: "كتلة رياضية",
        mermaid: "مخطط Mermaid",
        thematicBreak: "خط أفقي",

        // الرموز التعبيرية
        emojiPanel: "الرموز التعبيرية",
        insertEmoji: "إدراج {emoji}"
    },

    editor: {
        welcomeTitle: "📝 مرحباً بك في FinchMark",
        readOnlyModeToast: "وضع القراءة فقط مفعّل والتحرير معطّل. للتحرير، انقر على زر 🔒 في الزاوية السفلية اليمنى.",
        focusModeToast: "وضع التركيز مفعّل. للخروج، انقر على زر 🎯 في الزاوية السفلية اليمنى.",
        typewriterModeToast: "وضع الآلة الكاتبة مفعّل. للخروج، انقر على زر ⌨️ في الزاوية السفلية اليمنى.",
        sourceCodeModeToast: "وضع الشيفرة المصدرية مفعّل. للخروج، انقر على زر </> في الزاوية السفلية اليمنى.",

        // التنبيهات
        note: "ملاحظة",
        tip: "نصيحة",
        important: "مهم",
        caution: "تنبيه",
        warning: "تحذير",

        // البحث
        find: "بحث",
        replace: "استبدال",
        replaceAll: "استبدال الكل",
        next: "المطابقة التالية",
        previous: "المطابقة السابقة",
        matchCase: "مطابقة حالة الأحرف",
        matchWholeWord: "مطابقة الكلمة كاملة",
        useRegularExpression: "استخدام تعبير نمطي",
        close: "إغلاق",
        toggleReplace: "تبديل الاستبدال",
        noResults: "لا توجد نتائج",
        searchResults: "نتائج المطابقة: ",

        // قائمة السياق
        contextMenuUndo: "تراجع",
        contextMenuRedo: "إعادة",
        contextMenuCut: "قص",
        contextMenuCopy: "نسخ",
        contextMenuPaste: "لصق",
        contextMenuPasteAsPlainText: "لصق كنص عادي",
        contextMenuDelete: "حذف",
        contextMenuSelectAll: "تحديد الكل",

        // الجدول
        tableGroupInsert: "إدراج",
        tableGroupMove: "نقل",
        tableGroupDelete: "حذف",
        tableAlignLeft: "محاذاة لليمين؟ لا، محاذاة لليسار",
        tableAlignCenter: "توسيط",
        tableAlignRight: "محاذاة لليمين",
        tableInsertRowAbove: "إدراج صف للأعلى",
        tableInsertRowBelow: "إدراج صف للأسفل",
        tableInsertColumnLeft: "إدراج عمود لليسار",
        tableInsertColumnRight: "إدراج عمود لليمين",
        tableMoveRowUp: "نقل الصف للأعلى",
        tableMoveRowDown: "نقل الصف للأسفل",
        tableMoveColumnLeft: "نقل العمود لليسار",
        tableMoveColumnRight: "نقل العمود لليمين",
        tableDeleteRow: "حذف الصف",
        tableDeleteColumn: "حذف العمود",
        tableDeleteTable: "حذف الجدول",

        // أخرى
        inlineMathEmptyState: "صيغة LaTeX",
        mathBlockEmptyState: "انقر لتحرير صيغة LaTeX",
        inputLatex: "أدخل صيغة LaTeX",
        mermaidEmptyState: "انقر لتحرير مخطط Mermaid",
        inputMermaid: "أدخل شيفرة مخطط Mermaid",
        imageCompatibilityRiskHover: "قد يواجه {ext} اختلافات توافق في بعض الأنظمة أو العروض ويفشل في العرض بشكل سليم",
        imageRawLargeFileHover: "{ext} ملف RAW كبير من كاميرا وقد يكون تحميله أو معاينته بطيئاً؛ يُنصح بالتحويل إلى JPG/PNG/WebP أو إبقاء العرض ضمن {maxWidth}px",
        imageLargeFileHover: "حجم الصورة يقارب {size} (≥ 50MB)؛ قد يكون التحميل أو التمرير أبطأ",
        imageCaption: "تسمية توضيحية",
        imagePlaceholder: "أضف تسمية توضيحية…",
        convertLinkToImage: "تحويل إلى صورة",
        imageRenderFailed: "تعذر عرض صورة {ext}. يرجى تحويلها إلى JPG وإدراجها مرة أخرى.",
        specialImageMenu: {
            convertToJpg: "تحويل إلى JPG",
            convertToPng: "تحويل إلى PNG",
            compressImage: "ضغط الصورة",
            convertAllFailed: "تحويل جميع الصور الفاشلة",
            compressAll: "ضغط جميع الصور",
        },
        specialImageSavedToast: "تم حفظ {fileName} وتحديث الرابط (مع الإبقاء على الأصل)",
        specialImageNeedSavedDocToast: "يرجى حفظ المستند قبل تحويل الصور أو ضغطها",
        specialImageActionFailedToast: "فشل تحويل الصورة أو ضغطها؛ تم الإبقاء على الأصل",
        specialImageBatchSummaryToast: "تم: تحويل {converted}، تخطي {skipped}، فشل {failed}",

        copied: "تم النسخ",
        copy: "نسخ",

        // الرابط
        displayText: "نص العرض",
        URL: "الرابط",
    },

    modal: {
        okBtn: "موافق",
        cancelBtn: "إلغاء",
        shortcutHint: " + Enter للتأكيد",
        syntaxError: "خطأ في الصياغة، يرجى التحقق والمحاولة مرة أخرى"
    },

    document: {
        closeUnsavedTitle: "حفظ التغييرات في {name} قبل الإغلاق؟",
        closeMissingTitle: "الملف الأصلي {name} لم يعد موجوداً. هل تريد حفظه كملف جديد قبل الإغلاق؟",
        saveBtn: "حفظ",
        discardBtn: "تجاهل",

        externalModifiedTitle: "تم تعديل {name} خارجياً. إعادة التحميل من القرص؟",
        externalModifiedDesc: "يحتوي المستند الحالي على تغييرات غير محفوظة. ستؤدي إعادة التحميل إلى الكتابة فوق التعديلات الموجودة في الذاكرة.",
        reloadBtn: "إعادة التحميل",
        keepCurrentBtn: "الإبقاء على الحالي",
        conflictTooltip: "معدّل خارجياً على القرص",

        saveFailedTitle: "فشل حفظ {name}. حفظ باسم؟",
        saveAsBtn: "حفظ باسم",
        missingTooltip: "الملف الأصلي مفقود أو المجلد غير موجود",

        openFailedTitle: "فشل فتح {name}"
    },

    statusBar: {
        // تلميحات الشريط الجانبي
        editor: "وضع المحرر",
        editorDescription: "تحرير مستندات Markdown",
        notebook: "وضع الدفتر",
        notebookDescription: "تنظيم الملاحظات وإدارتها",
        outline: "المخطط التفصيلي",
        folder: "المجلد الحالي",

        // عداد الكلمات / الإحصاءات
        wordCountTitle: "عدد الكلمات",
        char: "حرف",
        chars: "أحرف",
        word: "كلمة",
        words: "كلمات",
        block: "كتلة",
        blocks: "كتل",
        line: "سطر",
        lines: "أسطر",
        hour: "ساعة",
        hours: "ساعات",
        minute: "دقيقة",
        minutes: "دقائق",
        readingTime: "وقت القراءة التقديري",
        saved: "محفوظ",
        unsaved: "غير محفوظ",
        createdAt: "تاريخ الإنشاء",
        modifiedAt: "تاريخ التعديل",
        notSaved: "لم يُحفظ بعد",

        // نصوص تبديل الأوضاع
        editMode: "وضع التحرير",
        readOnlyMode: "قراءة فقط",
        focusMode: "وضع التركيز",
        typewriterMode: "وضع الآلة الكاتبة",
        sourceMode: "الشيفرة المصدرية",
        exitSourceMode: "الخروج من عرض المصدر",

        // نصوص التلميحات
        tooltipLock: "قفل المستند (قراءة فقط)\nمنع التعديلات العرضية لقراءة آمنة.",
        tooltipUnlock: "إلغاء قفل المستند (قابل للتحرير)\nإعادة المستند إلى حالة قابلة للتحرير.",
        tooltipFocusMode: "وضع التركيز\nتعتيم النص المحيط وإبراز الفقرة الحالية.",
        tooltipTypewriterMode: "وضع الآلة الكاتبة\nإبقاء سطر الكتابة الحالي متمركزاً عمودياً على الشاشة.",
        tooltipSourceEnter: "وضع الشيفرة المصدرية\nعرض وتحرير صياغة Markdown الخام مباشرة.",
        tooltipSourceExit: "الخروج من وضع المصدر\nانقر للعودة إلى عرض النص المنسّق.",
        tooltipWordCount: "عدد الكلمات"
    },
    sidebar: {
        outline: "المخطط التفصيلي",
        recent: "الأخيرة",
        folder: "مجلد",
        parentDirectory: "المجلد الأب",
        emptyOutline: "لا يوجد مخطط تفصيلي",
        noFolder: "غير محفوظ",
    },

    emoji: {
        ui: {
            searchPlaceholder: "بحث عن رمز تعبيري",
            recommended: "موصى به",
            recently: "الأخيرة",
            noResults: "لا توجد رموز تعبيرية مطابقة",
            role: "الدور",
        },
        role: {
            default: "عام",
            technical: "التقنية والهندسة",
            business: "الأعمال والإدارة",
            marketing: "التسويق والاتصال",
            education: "التعليم والبحث",
            medical: "الطب والرعاية الصحية",
        },
        roleDescription: {
            default: "للملاحظات اليومية واليوميات الشخصية والقوائم والعمل العام",
            technical: "للمطورين والمهندسين ومتخصصي تقنية المعلومات والباحثين التقنيين",
            business: "لمديري المشاريع وقادة الأعمال والإداريين والموارد البشرية والمالية والقانونية",
            marketing: "للمسوقين ومختصي المبيعات واستراتيجيي العلامات التجارية وصناع المحتوى والمصممين",
            education: "للطلاب والمعلمين والمدربين والباحثين الأكاديميين وصناع المعرفة",
            medical: "للأطباء والممرضين والصيادلة والباحثين الطبيين ومختصي الرعاية الصحية",
        },
        category: {
            status: "الحالة والتنبيهات",

            default: {
                documents: "المستندات والتنظيم",
                tasks: "المهام والتقدم",
                schedule: "الوقت والجدول",
                communication: "التواصل والتعاون",
                daily: "الحياة اليومية",
                nature: "الطبيعة والسفر",
                creativity: "الإبداع والهوايات",
            },
            technical: {
                development: "التطوير والبرمجة",
                devices: "الأنظمة والأجهزة",
                engineering: "الهندسة والبناء",
                debugging: "التصحيح واستكشاف الأخطاء",
                network: "الشبكات والاتصال",
                security: "الأمان والصلاحيات",
                release: "الإصدارات والطرح",
            },
            business: {
                projects: "المشاريع والأهداف",
                meetings: "الاجتماعات والجدولة",
                documents: "المستندات وسير العمل",
                finance: "المالية والميزانية",
                compliance: "العقود والامتثال",
                team: "الفرق والموارد البشرية",
                operations: "العمليات واللوجستيات",
            },
            marketing: {
                branding: "العلامة التجارية والاتصال",
                design: "الإبداع والتصميم",
                content: "المحتوى والكتابة",
                promotion: "التسويق والترويج",
                sales: "العملاء والمبيعات",
                analytics: "التحليلات والنمو",
                media: "التصوير والوسائط",
            },
            education: {
                learning: "التعلم والدورات",
                teaching: "التدريس والفصول",
                knowledge: "المعرفة والملاحظات",
                research: "البحث والتجارب",
                science: "الرياضيات والعلوم",
                achievements: "الإنجازات والتقييم",
                thinking: "التفكير والاستكشاف",
            },
            medical: {
                diagnosis: "التشخيص والأعراض",
                treatment: "الرعاية الطبية والعلاج",
                medication: "الأدوية والوصفات",
                anatomy: "جسم الإنسان والتشريح",
                examination: "الفحوصات والمؤشرات الصحية",
                wellness: "الصحة والعافية",
                protection: "البحث الطبي والوقاية",
            },
        },
    },

    export: {
        exportHtmlSuccess: "تم تصدير HTML",
        exportHtmlError: "فشل تصدير HTML",
        exportHtmlNoDoc: "لا يوجد مستند مفتوح",
        exportHtmlEditorNotReady: "المحرر غير جاهز — لا يمكن التصدير",
        exportHtmlPartialImageFailed: "تم التصدير، لكن فشل نسخ {count} من الصور",
        exportHtmlDefaultTitle: "مستند بدون عنوان",
        exportPDFSuccess: "تم تصدير PDF",
        exportPDFError: "فشل تصدير PDF",
    },

    notebook: {
        collapseSidebar: "طي الشريط الجانبي",
        expandSidebar: "توسيع الشريط الجانبي",
        newSection: "قسم جديد",
        newSectionGroup: "مجموعة أقسام جديدة",
        newNotebook: "دفتر جديد",
        openNotebook: "فتح دفتر",
        newPage: "صفحة جديدة",
        sortNone: "بدون",
        sortAlphabetical: "أبجدياً",
        sortCreatedAt: "تاريخ الإنشاء",
        sortUpdatedAt: "تاريخ التعديل",
    }
}
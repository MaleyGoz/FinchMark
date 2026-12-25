// src/locales/de.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "Menü",
        save: "Speichern",
        undo: "Rückgängig",
        redo: "Wiederholen",
        search: "Suchen",
        newTab: "Neuer Tab",
        newTabName: "Unbenannt",
        closeTab: "Tab schließen",
        closeOtherTabs: "Andere Tabs schließen",
        closeTabsToRight: "Tabs rechts schließen",
        closeAllTabs: "Alle Tabs schließen",
        restoreClosedTab: "Geschlossenen Tab wieder öffnen",
        openContainingFolder: "Dateiordner öffnen",
        rename: "Umbenennen",
        quickActionsTitle: "Schnellaktionen anzeigen",
    },
    menu: {
        new: "Neu",
        open: "Öffnen",
        recent: "Zuletzt verwendet",
        save: "Speichern",
        saveAs: "Speichern unter",
        exportPdf: "Als PDF exportieren",
        exportHtml: "Als HTML exportieren",
        settings: "Einstellungen",
        help: "Hilfe",
        about: "Über FinchMark",

        // Zuletzt verwendet
        recentEmpty: "Keine zuletzt verwendeten Dateien",
        recordHistory: "Verlauf aufzeichnen",
        clearHistory: "Verlauf löschen",

        macOSMenu: {
            file: "Ablage",
            edit: "Bearbeiten",
            window: "Fenster",
            minimize: "Ablegen",
            zoom: "Zoomen",
            closeWindow: "Fenster schließen",
            hide: "FinchMark ausblenden",
            hideOthers: "Andere ausblenden",
            showAll: "Alle einblenden",
            quit: "FinchMark beenden",
        },
    },

    settings: {
        // Navigationsgruppen
        groupSettings: "Einstellungen",
        groupHelp: "Hilfe",
        groupAbout: "Über FinchMark",

        // Einstellungen
        language: "Sprache",
        appearance: "Darstellung",
        topbar: "Oberleiste",
        toolbar: "Symbolleiste",

        // Hilfe
        shortcuts: "Tastenkürzel",
        guide: "Funktionsübersicht",

        // Über
        introduction: "Einführung",
        privacy: "Datenschutz & Sicherheit",
        licenses: "Lizenzen",
        updates: "Nach Updates suchen",

        // Darstellung
        light: "Hell",
        dark: "Dunkel",
        system: "System",
        editorBackground: "Editor-Hintergrund",
        customColors: "Benutzerdefinierte Farben",
        markdownBackground: "Dokumentbereich",
        canvasBackground: "Arbeitsfläche",
        resetAppearance: "Auf Standard zurücksetzen",
        presets: {
            classic: "Klassisches Papier",
            warm: "Warmes Lesen",
            minimal: "Minimalistisch nahtlos",
            cool: "Kühles Blaugrau",
            graphite: "Klassisches Graphit",
            midnight: "Mitternachtsblau",
            warmDark: "Warme Holzkohle",
            immersive: "Tiefes Dunkel",
        },

        // Tastenkürzel
        shortcutsPanel: {
            categoryFileAndTabs: "Dateien & Tabs",
            categoryView: "Ansicht",
            categoryGeneralEdit: "Allgemeine Bearbeitung",
            categoryTextFormat: "Textformatierung",
            categoryInsertElements: "Elemente einfügen",
            categoryTable: "Tabellenaktionen",
            categoryOther: "Sonstiges",
            switchNextTab: "Zum nächsten Tab wechseln",
            headings: "Überschriften H1 / H2 / H3 / H4",
            tableHint: "Aktiv, wenn sich der Cursor in einer Tabelle befindet",
            quitApp: "Anwendung beenden",
            closeOverlay: "Suche / Menü / Bearbeitungs-Popover schließen",
        },

        // Funktionsübersicht
        guidePanel: {
            title: "Funktionsübersicht",
            subtitle: "Ein schneller Überblick über Workflows, Formatstrategien und Erweiterungen von FinchMark.",
            dualModeTitle: "Dual-Mode-Bearbeitung",
            dualModeDesc: "Wechseln Sie per Tastenkürzel oder über die Schaltfläche </> in der unteren Leiste nahtlos zwischen visuellem Modus (WYSIWYG) und Quellcode-Modus. Die visuelle Oberfläche blendet alle Markdown-Syntaxzeichen aus – selbst in der aktiven Zeile –, während erfahrene Nutzer Markdown direkt für die Sofortvorschau eingeben oder Symbolleiste und Kürzel nutzen können. Der Quellcode-Modus bietet volle Textkontrolle.",
            formatsTitle: ".md- & .mdz-Formate",
            formatsDesc: "In FinchMark nutzt .mdz eine gebündelte Definition für Dokument und Assets – im Kern ein ZIP-Archiv mit der .md-Datei und dem benachbarten Bildordner „document-name.assets“, das sich mit jedem Archivprogramm öffnen lässt. Beim Speichern wird nach Inhalt unterschieden: Dokumente ohne Bilder werden standardmäßig als .md gespeichert, unbenannte Dokumente mit Bildern als .mdz (manuell lässt sich ebenfalls auf .md wechseln).",
            imagesTitle: "Bildverarbeitung",
            imagesDesc: "Fügen Sie Bilder per Drag-and-Drop, Symbolleisten-Schaltfläche, Tastenkürzel oder direktem Einfügen aus der Zwischenablage ein. Neben nativem Rendering für Standardformate werden AVIF, HEIF/HEIC und JXL unterstützt (priorisiert nativ dekodiert, bei Fallback automatisches Transcoding-Caching), ebenso wie Vorschau und Konvertierung großer Dateien ausgewählter Kamera-RAW-Formate.\n\nIm .md-Modus werden bestehende Bildordner (wie bei GitHub-READMEs) wiederverwendet; andernfalls werden Bilder standardmäßig im benachbarten Ordner „document-name.assets“ abgelegt. Konvertierung und Komprimierung behalten Originale bei, überschreiben keine vorhandenen Assets, benennen Duplikate automatisch um und isolieren Fehler, sodass ein defektes Bild das Dokument nicht blockiert.",
            clipboardTitle: "Kopieren & Einfügen",
            clipboardDesc: "Beim Kopieren werden text/plain, text/html und text/markdown gleichzeitig geschrieben, damit die Ziel-App das Passende wählt: Klartext-Ziele (Editor, Chatfelder) entfernen überflüssige Formatzeichen, behalten aber Listen, Kontrollkästchen, Zitate, Codeblöcke und Bildlinks; Rich-Text-Editoren (Word, Notion) übernehmen die semantische Formatierung. Beim Einfügen gilt dieselbe Kompatibilität: Aus anderen Editoren oder Browsern kopierte Inhalte oder direkt eingefügter Markdown-Quelltext bleiben erhalten oder werden in Markdown-Strukturen umgewandelt.",
            stackListTitle: "Stack-Liste",
            stackListDesc: "Eine LIFO-Aufgabenliste für Entwicklernotizen und laufende Aufgaben mit (stack)- / (stack:x)-Markierungen, die als klickbare Badges dargestellt werden. Eingabetaste fügt oberhalb einen neuen Eintrag ein (bei Teilung mitten in der Zeile wandert der nachfolgende Text nach oben); Eingabetaste in einem leeren Eintrag, das Kürzel oder ein Klick auf normalen Inhalt darunter verlässt die Liste. Markierungen in Codeblöcken, Zitaten, Tabellen, Matheblöcken, Mermaid, Überschriften oder Inline-Code werden ignoriert.",
            emojiTitle: "Smarte Emojis",
            emojiDesc: "Öffnen Sie die Auswahl mit Strg + E oder über die Emoji-Schaltfläche rechts in der Symbolleiste. Bietet kontextbezogene Vorschläge anhand Ihrer Auswahl oder des umliegenden Textes sowie Stichwortsuche und Kategorien für schnelles Einfügen.",
            extensionsTitle: "Markdown-Syntax & Erweiterungen",
            extensionsDesc: "Nutzt eine fehlertolerante Render-Schicht mit Unterstützung für LaTeX-Mathe, Mermaid-Diagramme, Tabellen, GitHub Alerts, Fußnoten und kontrollierte HTML-Erweiterungen (kbd, br, sub, sup, ins, del, s, u, mark, details/summary, kontrolliertes img sowie schlankes div/span). Ungültiges oder unsicheres Markup bleibt als Klartext erhalten, ohne abzustürzen, Inhalte zu verschlucken oder Formeln und Layout zu stören.",
            exportPrintTitle: "Export & Drucken",
            exportPrintDesc: "PDF- und HTML-Exporte verwenden stets einen hellen Hintergrund für konsistentes Teilen und Drucken (der Dunkelmodus ist rein auf die Benutzeroberfläche beschränkt). Um uneinheitliches natives Drucken über Plattformen hinweg zu vermeiden, besitzt FinchMark keinen eigenen Druckdialog; Strg/Cmd+P exportiert direkt als PDF, sodass Sie aus jedem PDF-Viewer drucken können.",
            tabsTitle: "Tabs & Mehrfachdokumente",
            tabsDesc: "Öffnen Sie mehrere Dokumente gleichzeitig oder ziehen Sie Dateien zum Öffnen hinein. Tabs unterstützen Mehrfachauswahl, Bereichsauswahl und Umsortieren per Drag-and-Drop – inklusive Konflikthinweisen bei externen Änderungen, um versehentliches Überschreiben zu vermeiden.",
            rtlTitle: "RTL-Textunterstützung",
            rtlDesc: "Erkennt Inhalte von rechts nach links (RTL) wie Arabisch, Persisch und Hebräisch automatisch und ohne Konfiguration. Absätze, Überschriften, Listen, Zitate und Tabellenzellen bestimmen ihre Richtung unabhängig und richten sich rechts aus, sodass gemischtsprachige Inhalte im selben Dokument sich nicht gegenseitig stören. Oberfläche, Menüs, Dialoge und Quellcode-Ansicht bleiben stets LTR; maschinelle Inhalte wie Code, Mathe, Diagramme und Links werden durch den RTL-Kontext nicht verzerrt.",
        },

        // Einführung
        introductionContent: {
            heroTitle: "Plattformübergreifender Markdown-Editor",
            heroSubtitle: "Reichhaltiger als Editor, einfacher als Word – genau richtig.",
            whyTitle: "Warum es FinchMark gibt",
            whyP1: "Es gibt bereits viele ausgezeichnete Markdown-Editoren – Typora, MarkText, Obsidian und Notion – sowie ausgereifte Office-Suiten. Jeder hat seine Stärken, daher braucht es keinen weiteren Wettlauf um den „noch besseren Markdown-Editor“.",
            whyP2: "Mehr als zwei Jahrzehnte nachdem John Gruber Markdown vorgestellt hat, ist es in Technikdokumentation, Websites, Wissensdatenbanken und KI-Workflows fest etabliert. Dennoch bleibt eine Hürde: Für den Alltagseinsatz gibt es weiterhin eine Lernkurve.",
            whyP3: "**Fett**, # Überschrift, > Zitat – diese Zeichen bilden die Syntax von Markdown, können vielen aber im Weg stehen. Was wirklich fehlt, ist ein vielseitiger, leicht zugänglicher Editor für Alltagsnutzer und Profis gleichermaßen.",
            whyP4: "Die Antwort ist einfach: weniger Syntax, mehr Schreiben.",
            whyP5: "Deshalb habe ich eine klare visuelle Oberfläche gebaut, mit der Einsteiger sofort loslegen können. Für Power-User sorgen vollständige Tastenkürzel, Markdown-Eingabe und der Quellcode-Modus für hohes Tempo.",
            whyQuote: "Das oberste Designziel der Formatierungssyntax von Markdown ist bestmögliche Lesbarkeit.",
            whyQuoteAuthor: "– John Gruber",
            whyClosing: "FinchMark führt diese Vision fort – damit Markdown ebenso leicht zu schreiben ist.",
            featuresTitle: "Wichtigste Funktionen",
            feature1Title: "Komfortables Bearbeiten",
            feature1Desc: "Symbolleiste, schwebende Auswahlsymbolleiste, Tastenkürzel, smarte Emoji-Vorschläge, Kopieren & Einfügen in mehreren Formaten",
            feature2Title: "Flexible Bearbeitungsmodi",
            feature2Desc: "Gliederungsansicht, Ordnerbaum, Schreibschutzmodus, Fokusmodus, Schreibmaschinenmodus, Quellcode-Modus",
            feature3Title: "Effiziente Tab-Verwaltung",
            feature3Desc: "Mehrere Tabs, Öffnen per Drag-and-Drop, Mehrfachauswahl, Bereichsauswahl, Neuordnung per Drag-and-Drop",
            feature4Title: "Sicherheit & Sitzungswiederherstellung",
            feature4Desc: "Lokaler AES-256-GCM-verschlüsselter Cache, automatische Wiederherstellung nach Absturz oder Stromausfall, Dateikonflikt-Hinweise",
            feature5Title: "Bild- & Dokumentformate",
            feature5Desc: "HEIF-, AVIF- und JXL-Rendering mit RAW-Vorschau, .mdz-Paketierung sowie PDF- und HTML-Export",
            feature6Title: "Stack-Liste",
            feature6Desc: "LIFO-Aufgabenliste für Entwicklernotizen und laufende Aufgaben",
            author: "Entwickler: MaleyGoz",
            techStack: "Tech-Stack: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "Projekt-URL: ",
        },

        // Nach Updates suchen
        updatesPanel: {
            checkButton: "Prüfen",
            checkingButton: "Wird geprüft…",
            retryButton: "Erneut versuchen",
            downloadButton: "Herunterladen",
            checkingMessage: "Wird geprüft…",
            upToDateMessage: "Auf dem neuesten Stand",
            updateAvailableMessage: "Neu: {version}",
            checkFailedPrefix: "Fehlgeschlagen",
            openReleasesLink: "Releases",
        },

        // Datenschutz & Sicherheit
        intro: "FinchMark verfolgt eine Local-First- und Privacy-First-Philosophie. Ihre Daten bleiben vollständig unter Ihrer Kontrolle.",
        localTitle: "Lokaler Speicher & Verschlüsselung",
        localDesc: "Alle Cache-Daten, Tab-Inhalte, Sitzungszustände und Einstellungen werden lokal gespeichert und mit AES-256-GCM verschlüsselt.",
        telemetryTitle: "Keine Telemetrie & kein Tracking",
        telemetryDesc: "Wir erfassen oder laden weder Datei Inhalte noch Nutzungsverhalten oder Geräteinformationen hoch. Es gibt keine Hintergrund-Telemetrie und kein Verhaltens-Tracking.",
        networkTitle: "Netzwerkverbindungen",
        networkDesc: "Abgesehen von der Verbindung zur GitHub-API bei der Update-Prüfung und möglichen Netzwerkanfragen durch Remote-Ressourcen im Dokument initiiert dieses Tool keine weiteren Netzwerkverbindungen.",
        sessionTitle: "Sitzungswiederherstellung",
        sessionDesc: "Verschlüsselt und cached automatisch alle geöffneten regulären kleineren Datei-Tabs, sodass Sie nach unerwartetem Beenden oder Systemunterbrechungen fortfahren können.",
    },

    toolbar: {
        toolbarFloating: "Schwebende Symbolleiste",
        toolbarHidden: "Symbolleiste ausblenden",
        toolbarPinned: "Oben anheften",

        // Gruppeneinträge
        pasteGroup: "Einfügen",
        formatGroup: "Formatierung",
        headingGroup: "Überschriften",
        listGroup: "Listen",
        taskGroup: "Aufgabenlisten",
        quoteGroup: "Zitate",
        moreTools: "Mehr",

        // Einfügen-Gruppe
        paste: "Einfügen",
        pasteAsPlainText: "Als reinen Text einfügen",
        copy: "Kopieren",
        cut: "Ausschneiden",

        // Formatierungs-Gruppe
        bold: "Fett",
        italic: "Kursiv",
        strikethrough: "Durchgestrichen",
        link: "Link",
        inlineCode: "Inline-Code",
        clearFormatting: "Formatierung entfernen",

        // Überschriften-Gruppe
        h1: "Überschrift 1",
        h2: "Überschrift 2",
        h3: "Überschrift 3",
        h4: "Überschrift 4",

        // Listen-Gruppe
        unorderedList: "Aufzählungsliste",
        orderedList: "Nummerierte Liste",

        // Aufgabenlisten-Gruppe
        taskList: "Aufgabenliste",
        stackList: "Stack-Liste",

        // Einzelne Schaltflächen
        image: "Bild",
        table: "Tabelle",

        // Mehr-Gruppe
        blockquote: "Blockzitat",
        codeBlock: "Codeblock",
        inlineMath: "Inline-Mathe",
        mathBlock: "Matheblock",
        mermaid: "Mermaid-Diagramm",
        thematicBreak: "Trennlinie",

        // Emoji
        emojiPanel: "Emoji",
        insertEmoji: "{emoji} einfügen"
    },

    editor: {
        welcomeTitle: "📝 Willkommen bei FinchMark",
        readOnlyModeToast: "Der Schreibschutz ist aktiv; Bearbeiten ist deaktiviert. Zum Bearbeiten auf 🔒 unten rechts klicken.",
        focusModeToast: "Der Fokusmodus ist aktiv. Zum Beenden auf 🎯 unten rechts klicken.",
        typewriterModeToast: "Der Schreibmaschinenmodus ist aktiv. Zum Beenden auf ⌨️ unten rechts klicken.",
        sourceCodeModeToast: "Der Quellcode-Modus ist aktiv. Zum Beenden auf </> unten rechts klicken.",

        // Hinweise
        note: "Hinweis",
        tip: "Tipp",
        important: "Wichtig",
        caution: "Achtung",
        warning: "Warnung",

        // Suchen
        find: "Suchen",
        replace: "Ersetzen",
        replaceAll: "Alle ersetzen",
        next: "Nächster Treffer",
        previous: "Vorheriger Treffer",
        matchCase: "Groß-/Kleinschreibung beachten",
        matchWholeWord: "Nur ganzes Wort",
        useRegularExpression: "Regulären Ausdruck verwenden",
        close: "Schließen",
        toggleReplace: "Ersetzen ein-/ausblenden",
        noResults: "Keine Treffer",
        searchResults: "Treffer: ",

        // Kontextmenü
        contextMenuUndo: "Rückgängig",
        contextMenuRedo: "Wiederholen",
        contextMenuCut: "Ausschneiden",
        contextMenuCopy: "Kopieren",
        contextMenuPaste: "Einfügen",
        contextMenuPasteAsPlainText: "Als reinen Text einfügen",
        contextMenuDelete: "Löschen",
        contextMenuSelectAll: "Alles auswählen",

        // Tabelle
        tableGroupInsert: "Einfügen",
        tableGroupMove: "Verschieben",
        tableGroupDelete: "Löschen",
        tableAlignLeft: "Linksbündig",
        tableAlignCenter: "Zentriert",
        tableAlignRight: "Rechtsbündig",
        tableInsertRowAbove: "Zeile darüber einfügen",
        tableInsertRowBelow: "Zeile darunter einfügen",
        tableInsertColumnLeft: "Spalte links einfügen",
        tableInsertColumnRight: "Spalte rechts einfügen",
        tableMoveRowUp: "Zeile nach oben",
        tableMoveRowDown: "Zeile nach unten",
        tableMoveColumnLeft: "Spalte nach links",
        tableMoveColumnRight: "Spalte nach rechts",
        tableDeleteRow: "Zeile löschen",
        tableDeleteColumn: "Spalte löschen",
        tableDeleteTable: "Tabelle löschen",

        // Sonstiges
        inlineMathEmptyState: "LaTeX-Formel",
        mathBlockEmptyState: "Klicken, um LaTeX-Formel zu bearbeiten",
        inputLatex: "LaTeX-Formel eingeben",
        mermaidEmptyState: "Klicken, um Mermaid-Diagramm zu bearbeiten",
        inputMermaid: "Mermaid-Diagrammcode eingeben",
        imageCompatibilityRiskHover: "{ext} kann auf manchen Systemen oder in bestimmten Ansichten Kompatibilitätsprobleme aufweisen und fehlerhaft gerendert werden",
        imageRawLargeFileHover: "{ext} ist eine große Kamera-RAW-Datei und lädt oder öffnet sich unter Umständen langsam; erwägen Sie die Konvertierung in JPG/PNG/WebP oder eine Breite von maximal {maxWidth}px",
        imageLargeFileHover: "Die Bildgröße beträgt ca. {size} (≥ 50 MB); Laden oder Scrollen kann langsamer sein",
        imageCaption: "Bildunterschrift",
        imagePlaceholder: "Bildunterschrift hinzufügen…",
        convertLinkToImage: "In Bild umwandeln",
        imageRenderFailed: "Das {ext}-Bild kann nicht angezeigt werden. Bitte in JPG umwandeln und erneut einfügen.",
        specialImageMenu: {
            convertToJpg: "In JPG umwandeln",
            convertToPng: "In PNG umwandeln",
            compressImage: "Bild komprimieren",
            convertAllFailed: "Alle fehlgeschlagenen Bilder umwandeln",
            compressAll: "Alle Bilder komprimieren",
        },
        specialImageSavedToast: "{fileName} gespeichert und Link aktualisiert (Original beibehalten)",
        specialImageNeedSavedDocToast: "Bitte speichern Sie das Dokument, bevor Sie Bilder umwandeln oder komprimieren",
        specialImageActionFailedToast: "Umwandeln oder Komprimieren fehlgeschlagen; Original beibehalten",
        specialImageBatchSummaryToast: "Fertig: {converted} umgewandelt, {skipped} übersprungen, {failed} fehlgeschlagen",

        copied: "Kopiert",
        copy: "Kopieren",

        // URL
        displayText: "Anzeigetext",
        URL: "URL",
    },

    modal: {
        okBtn: "OK",
        cancelBtn: "Abbrechen",
        shortcutHint: " + Enter zum Bestätigen",
        syntaxError: "Syntaxfehler – bitte prüfen und erneut versuchen"
    },

    document: {
        closeUnsavedTitle: "Änderungen an {name} vor dem Schließen speichern?",
        closeMissingTitle: "Die Originaldatei {name} existiert nicht mehr. Vor dem Schließen als neue Datei speichern?",
        saveBtn: "Speichern",
        discardBtn: "Verwerfen",

        externalModifiedTitle: "{name} wurde extern geändert. Von Datenträger neu laden?",
        externalModifiedDesc: "Das aktuelle Dokument enthält ungespeicherte Änderungen. Beim Neu Laden werden die Bearbeitungen im Arbeitsspeicher überschrieben.",
        reloadBtn: "Neu laden",
        keepCurrentBtn: "Aktuelle Version behalten",
        conflictTooltip: "Extern auf dem Datenträger geändert",

        saveFailedTitle: "{name} konnte nicht gespeichert werden. Speichern unter?",
        saveAsBtn: "Speichern unter",
        missingTooltip: "Originaldatei fehlt oder Ordner nicht gefunden",

        openFailedTitle: "{name} konnte nicht geöffnet werden"
    },

    statusBar: {
        // Seitenleisten-Tooltips
        editor: "Editor-Modus",
        editorDescription: "Markdown-Dokumente bearbeiten",
        notebook: "Notizbuch-Modus",
        notebookDescription: "Notizen organisieren und verwalten",
        outline: "Gliederung",
        folder: "Aktueller Ordner",

        // Wortanzahl / Statistiken
        wordCountTitle: "Wortanzahl",
        char: "Zeichen",
        chars: "Zeichen",
        word: "Wort",
        words: "Wörter",
        block: "Block",
        blocks: "Blöcke",
        line: "Zeile",
        lines: "Zeilen",
        hour: "Stunde",
        hours: "Stunden",
        minute: "Minute",
        minutes: "Minuten",
        readingTime: "Geschätzte Lesezeit",
        saved: "Gespeichert",
        unsaved: "Ungespeichert",
        createdAt: "Erstellt",
        modifiedAt: "Geändert",
        notSaved: "Noch nicht gespeichert",

        // Moduswechsel
        editMode: "Bearbeitungsmodus",
        readOnlyMode: "Schreibgeschützt",
        focusMode: "Fokusmodus",
        typewriterMode: "Schreibmaschinenmodus",
        sourceMode: "Quellcode",
        exitSourceMode: "Quellcode-Ansicht verlassen",

        // Tooltips
        tooltipLock: "Dokument sperren (Schreibgeschützt)\nVerhindert versehentliche Änderungen beim Lesen.",
        tooltipUnlock: "Dokument entsperren (Bearbeitbar)\nDokument wieder bearbeitbar machen.",
        tooltipFocusMode: "Fokusmodus\nUmgebenden Text abdunkeln und aktuellen Absatz hervorheben.",
        tooltipTypewriterMode: "Schreibmaschinenmodus\nAktuelle Zeile vertikal zentriert auf dem Bildschirm halten.",
        tooltipSourceEnter: "Quellcode-Modus\nRohe Markdown-Syntax direkt anzeigen und bearbeiten.",
        tooltipSourceExit: "Quellcode-Modus verlassen\nZurück zur Rich-Text-Ansicht wechseln.",
        tooltipWordCount: "Wortanzahl"
    },
    sidebar: {
        outline: "Gliederung",
        recent: "Zuletzt verwendet",
        folder: "Ordner",
        parentDirectory: "Übergeordneter Ordner",
        emptyOutline: "Keine Gliederung",
        noFolder: "Nicht gespeichert",
    },

    emoji: {
        ui: {
            searchPlaceholder: "Emoji suchen",
            recommended: "Empfohlen",
            recently: "Zuletzt verwendet",
            noResults: "Keine passenden Emojis",
            role: "Rolle",
        },
        role: {
            default: "Allgemein",
            technical: "Technik & Ingenieurwesen",
            business: "Wirtschaft & Management",
            marketing: "Marketing & Kommunikation",
            education: "Bildung & Forschung",
            medical: "Medizin & Gesundheitswesen",
        },
        roleDescription: {
            default: "Für alltägliche Notizen, Tagebücher, Listen und allgemeine Arbeit",
            technical: "Für Entwickler, Ingenieure, IT-Fachkräfte und technische Forschende",
            business: "Für Projektleiter, Führungskräfte, Verwaltung, HR, Finanzen und Recht",
            marketing: "Für Marketing, Vertrieb, Markenstrategie, Content-Erstellung und Design",
            education: "Für Lernende, Lehrende, Trainer, Forschende und Wissensarbeitende",
            medical: "Für Ärztinnen und Ärzte, Pflegekräfte, Apotheker und Gesundheitsfachkräfte",
        },
        category: {
            status: "Status & Hinweise",

            default: {
                documents: "Dokumente & Organisation",
                tasks: "Aufgaben & Fortschritt",
                schedule: "Zeit & Terminplan",
                communication: "Kommunikation & Zusammenarbeit",
                daily: "Alltag",
                nature: "Natur & Reisen",
                creativity: "Kreativität & Hobbys",
            },
            technical: {
                development: "Entwicklung & Programmierung",
                devices: "Systeme & Geräte",
                engineering: "Technik & Bau",
                debugging: "Debugging & Fehlerbehebung",
                network: "Netzwerk & Konnektivität",
                security: "Sicherheit & Berechtigungen",
                release: "Versionen & Releases",
            },
            business: {
                projects: "Projekte & Ziele",
                meetings: "Meetings & Planung",
                documents: "Dokumente & Workflows",
                finance: "Finanzen & Budget",
                compliance: "Verträge & Compliance",
                team: "Teams & Personal",
                operations: "Betrieb & Logistik",
            },
            marketing: {
                branding: "Marke & Kommunikation",
                design: "Kreativität & Design",
                content: "Inhalte & Schreiben",
                promotion: "Marketing & Werbung",
                sales: "Kunden & Vertrieb",
                analytics: "Analysen & Wachstum",
                media: "Fotografie & Medien",
            },
            education: {
                learning: "Lernen & Kurse",
                teaching: "Lehre & Unterricht",
                knowledge: "Wissen & Notizen",
                research: "Forschung & Experimente",
                science: "Mathematik & Naturwissenschaften",
                achievements: "Erfolge & Bewertung",
                thinking: "Denken & Entdecken",
            },
            medical: {
                diagnosis: "Diagnose & Symptome",
                treatment: "Versorgung & Behandlung",
                medication: "Medikamente & Rezepte",
                anatomy: "Körper & Anatomie",
                examination: "Tests & Gesundheitswerte",
                wellness: "Gesundheit & Wohlbefinden",
                protection: "Forschung & Schutz",
            },
        },
    },

    export: {
        exportHtmlSuccess: "HTML exportiert",
        exportHtmlError: "HTML-Export fehlgeschlagen",
        exportHtmlNoDoc: "Kein Dokument geöffnet",
        exportHtmlEditorNotReady: "Editor noch nicht bereit – Export nicht möglich",
        exportHtmlPartialImageFailed: "Exportiert, aber {count} Bilder konnten nicht kopiert werden",
        exportHtmlDefaultTitle: "Unbenanntes Dokument",
        exportPDFSuccess: "PDF exportiert",
        exportPDFError: "PDF-Export fehlgeschlagen",
    },

    notebook: {
        collapseSidebar: "Seitenleiste einklappen",
        expandSidebar: "Seitenleiste ausklappen",
        newSection: "Neuer Abschnitt",
        newSectionGroup: "Neue Abschnittsgruppe",
        newNotebook: "Neues Notizbuch",
        openNotebook: "Notizbuch öffnen",
        newPage: "Neue Seite",
        sortNone: "Keine",
        sortAlphabetical: "Alphabetisch",
        sortCreatedAt: "Erstellungsdatum",
        sortUpdatedAt: "Änderungsdatum",
    }
}
// src/locales/nl.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "Menu",
        save: "Opslaan",
        undo: "Ongedaan maken",
        redo: "Opnieuw uitvoeren",
        search: "Zoeken",
        newTab: "Nieuw tabblad",
        newTabName: "Naamloos",
        closeTab: "Tabblad sluiten",
        closeOtherTabs: "Andere tabbladen sluiten",
        closeTabsToRight: "Tabbladen rechts sluiten",
        closeAllTabs: "Alle tabbladen sluiten",
        restoreClosedTab: "Gesloten tabblad heropenen",
        openContainingFolder: "Bestandslocatie openen",
        rename: "Naam wijzigen",
        quickActionsTitle: "Snelle acties weergeven",
    },
    menu: {
        new: "Nieuw",
        open: "Openen",
        recent: "Recent",
        save: "Opslaan",
        saveAs: "Opslaan als",
        exportPdf: "Exporteren als PDF",
        exportHtml: "Exporteren als HTML",
        settings: "Instellingen",
        help: "Help",
        about: "Over FinchMark",

        // Recent
        recentEmpty: "Geen recente bestanden",
        recordHistory: "Geschiedenis bijhouden",
        clearHistory: "Geschiedenis wissen",

        macOSMenu: {
            file: "Archief",
            edit: "Wijzig",
            window: "Venster",
            minimize: "Minimaliseer",
            zoom: "Zoom",
            closeWindow: "Sluit venster",
            hide: "Verberg FinchMark",
            hideOthers: "Verberg overige",
            showAll: "Toon alles",
            quit: "Stop FinchMark",
        },
    },

    settings: {
        // Navigatiegroepen
        groupSettings: "Instellingen",
        groupHelp: "Help",
        groupAbout: "Over FinchMark",

        // Instellingen
        language: "Taal",
        appearance: "Weergave",
        topbar: "Bovenste balk",
        toolbar: "Werkbalk",

        // Help
        shortcuts: "Sneltoetsen",
        guide: "Functiehandleiding",

        // Over
        introduction: "Introductie",
        privacy: "Privacy en beveiliging",
        licenses: "Licenties",
        updates: "Controleren op updates",

        // Weergave
        light: "Licht",
        dark: "Donker",
        system: "Systeem",
        editorBackground: "Achtergrond van editor",
        customColors: "Aangepaste kleuren",
        markdownBackground: "Documentgebied",
        canvasBackground: "Canvasgebied",
        resetAppearance: "Standaardwaarden herstellen",
        presets: {
            classic: "Klassiek papier",
            warm: "Warm lezen",
            minimal: "Minimalistisch naadloos",
            cool: "Koel blauwgrijs",
            graphite: "Klassiek grafiet",
            midnight: "Middernachtblauw",
            warmDark: "Warm houtskool",
            immersive: "Meelesend donker",
        },

        // Sneltoetsen
        shortcutsPanel: {
            categoryFileAndTabs: "Bestanden en tabbladen",
            categoryView: "Weergave",
            categoryGeneralEdit: "Algemeen bewerken",
            categoryTextFormat: "Tekstopmaak",
            categoryInsertElements: "Elementen invoegen",
            categoryTable: "Tabelbewerkingen",
            categoryOther: "Overig",
            switchNextTab: "Naar volgend tabblad schakelen",
            headings: "Koppen H1 / H2 / H3 / H4",
            tableHint: "Actief wanneer de cursor in een tabel staat",
            quitApp: "Applicatie afsluiten",
            closeOverlay: "Zoeken / menu / bewerkingspop-over sluiten",
        },

        // Functiehandleiding
        guidePanel: {
            title: "Functiehandleiding",
            subtitle: "Een kort overzicht van de kernworkflows, formaatstrategieën en uitbreidingen van FinchMark.",
            dualModeTitle: "Bewerken in dubbele modus",
            dualModeDesc: "Schakel naadloos tussen de visuele modus (WYSIWYG) en de broncodemodus via sneltoetsen of de knop </> in de onderste balk. De visuele interface verbergt alle Markdown-syntaxsymbolen — zelfs op de actieve regel — terwijl ervaren gebruikers toch Markdown-syntax kunnen typen voor directe weergave of de werkbalk en sneltoetsen kunnen gebruiken. De bronmodus biedt volledige tekstcontrole.",
            formatsTitle: ".md- en .mdz-formaten",
            formatsDesc: "In FinchMark gebruikt .mdz een gebundelde definitie voor document en assets — in wezen een ZIP-archief met het .md-bestand en de bijbehorende afbeeldingsmap \"document-name.assets\", te openen met elke archieftool. Opslaan verloopt op basis van inhoud: documenten zonder afbeeldingen worden standaard opgeslagen als .md, terwijl naamloze documenten met afbeeldingen standaard als .mdz worden opgeslagen (je kunt ook handmatig overschakelen naar .md).",
            imagesTitle: "Afbeeldingen",
            imagesDesc: "Voeg afbeeldingen in via slepen en neerzetten, de werkbalkknop, sneltoetsen of direct plakken vanaf het klembord. Naast native weergave voor standaardformaten worden AVIF, HEIF/HEIC en JXL ondersteund (eerst native decodering met automatische transcoderingscache bij terugval), evenals voorvertoning en conversie van grote bestanden in geselecteerde camera-RAW-formaten.\n\nIn de .md-modus worden bestaande afbeeldingsmappen (zoals in een GitHub-README) hergebruikt; anders worden afbeeldingen standaard opgeslagen in een bijbehorende map \"document-name.assets\". Conversie en compressie behouden originelen, overschrijven nooit bestaande assets, hernoemen duplicaten automatisch en isoleren fouten zodat één beschadigde afbeelding het document nooit blokkeert.",
            clipboardTitle: "Kopiëren en plakken",
            clipboardDesc: "Bij kopiëren worden text/plain, text/html en text/markdown tegelijk weggeschreven zodat de doelapp kan kiezen wat nodig is: doelen voor platte tekst (Kladblok, chatvensters) verwijderen extra opmaaktekens maar behouden lijsten, selectievakjes, citaten, codeblokken en afbeeldingslinks; rich-text-editors (Word, Notion) behouden semantische opmaak. Plakken is even compatibel: inhoud die uit andere editors of browsers is gekopieerd, of direct als Markdown-bron is geplakt, behoudt zijn opmaak of wordt omgezet in een Markdown-structuur.",
            stackListTitle: "Stack-lijst",
            stackListDesc: "Een LIFO-takenlijst voor ontwikkelnotities en lopende taken met (stack)- / (stack:x)-markeringen die als klikbare badges worden weergegeven. Druk op Enter om erboven een nieuw item in te voegen (bij splitsen halverwege de regel gaat de resterende tekst mee omhoog); druk op Enter op een leeg item, gebruik de sneltoets of klik op gewone inhoud hieronder om de lijst te verlaten. Markeringen in codeblokken, blokcitaten, tabellen, wiskundeblokken, Mermaid, koppen of verpakt in inline code worden genegeerd.",
            emojiTitle: "Slimme emoji's",
            emojiDesc: "Open met Ctrl + E of de emoji-knop aan de rechterkant van de werkbalk. Biedt contextgevoelige suggesties op basis van je selectie of omliggende tekst, plus zoeken op trefwoord en bladeren op categorie om snel in te voegen.",
            extensionsTitle: "Markdown-syntax en uitbreidingen",
            extensionsDesc: "Gebruikt een vergevingsgezinde renderlaag met ondersteuning voor LaTeX-wiskunde, Mermaid-diagrammen, tabellen, GitHub Alerts, voetnoten en gecontroleerde HTML-uitbreidingen (kbd, br, sub, sup, ins, del, s, u, mark, details/summary, gecontroleerde img en lichtgewicht div/span). Ongeldige of onveilige opmaak blijft intact als platte tekst zonder te crashen, inhoud op te slokken of formules en documentlay-out te verstoren.",
            exportPrintTitle: "Exporteren en afdrukken",
            exportPrintDesc: "PDF- en HTML-exports gebruiken altijd een lichte achtergrond voor consistente weergave bij delen en afdrukken (de donkere modus is uitsluitend een UI-instelling). Om inconsistente native afdrukresultaten tussen platforms te voorkomen heeft FinchMark geen ingebouwd afdrukvenster; Ctrl/Cmd+P exporteert rechtstreeks naar PDF zodat je vanuit elke PDF-viewer kunt afdrukken.",
            tabsTitle: "Tabbladen en multi-doc",
            tabsDesc: "Open meerdere documenten tegelijk of sleep bestanden naar binnen om ze te openen. Tabbladen ondersteunen meervoudige selectie, bereikselectie en opnieuw ordenen door te slepen, met conflictmeldingen wanneer externe wijzigingen botsen om onbedoeld overschrijven te voorkomen.",
            rtlTitle: "RTL-tekstondersteuning",
            rtlDesc: "Detecteert automatisch inhoud van rechts naar links (RTL), zoals Arabisch, Perzisch en Hebreeuws, zonder configuratie. Elke alinea, kop, lijst, blokcitaat en tabelcel bepaalt onafhankelijk zijn richting en lijnt rechts uit, zodat gemengde talen in hetzelfde document elkaar niet beïnvloeden. De UI, menu's, dialoogvensters en broncodeweergave blijven altijd LTR, en machine-inhoud zoals code, wiskunde, diagrammen en links wordt niet vervormd door de RTL-context.",
        },

        // Software-introductie
        introductionContent: {
            heroTitle: "Platformonafhankelijke Markdown-editor",
            heroSubtitle: "Rijker dan Kladblok, eenvoudiger dan Word — precies goed.",
            whyTitle: "Waarom het bestaat",
            whyP1: "Er zijn al veel uitstekende Markdown-editors — Typora, MarkText, Obsidian en Notion — naast volwassen kantoorsuites. Elk heeft zijn eigen sterke punten, dus het is niet nodig om mee te doen aan de race alleen om nog een \"betere Markdown-editor\" te bouwen.",
            whyP2: "Meer dan twee decennia nadat John Gruber Markdown introduceerde, wordt het veel gebruikt in technische documentatie, websites, kennisbanken en AI-workflows. Toch blijft één probleem bestaan: voor dagelijkse gebruikers is er nog steeds een leercurve.",
            whyP3: "**Vet**, # Kop, > Citaat — deze symbolen vormen de syntax van Markdown, maar ze kunnen veel mensen ook in de weg zitten. Wat echt ontbreekt is een veelzijdige, gebruiksvriendelijke editor die is ontworpen voor zowel alledaagse gebruikers als gevorderden.",
            whyP4: "Het antwoord is simpel: minder syntax, meer schrijven.",
            whyP5: "Daarom heb ik een schone visuele interface gebouwd waar beginners direct kunnen beginnen met schrijven. Voor gevorderden houden volledige sneltoetsen, Markdown-syntaxinvoer en de bronmodus alles snel.",
            whyQuote: "Het belangrijkste ontwerpdoel van de opmaaksyntax van Markdown is om deze zo leesbaar mogelijk te maken.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark zet deze visie voort — en maakt Markdown net zo makkelijk om te schrijven.",
            featuresTitle: "Belangrijkste functies",
            feature1Title: "Rijke bewerkingservaring",
            feature1Desc: "Werkbalk, zwevende selectiewerkbalk, sneltoetsen, slimme emoji-suggesties, kopiëren en plakken in meerdere formaten",
            feature2Title: "Flexibele bewerkingsmodi",
            feature2Desc: "Overzichtsweergave, mappenboom, alleen-lezenmodus, focusmodus, typemachinemodus, bronbewerkingsmodus",
            feature3Title: "Efficiënt tabbladbeheer",
            feature3Desc: "Meerdere tabbladen, slepen en neerzetten om te openen, meervoudige selectie, bereikselectie, opnieuw ordenen door te slepen",
            feature4Title: "Beveiliging en sessieherstel",
            feature4Desc: "Lokale AES-256-GCM-versleutelde cache, automatisch herstel na crashes of stroomuitval, bestandsconflictmeldingen",
            feature5Title: "Afbeeldings- en documentformaten",
            feature5Desc: "HEIF-, AVIF- en JXL-weergave met RAW-voorvertoning, .mdz-verpakking, PDF- en HTML-export",
            feature6Title: "Stack-lijst",
            feature6Desc: "LIFO-takenlijst voor ontwikkelnotities en lopende taken",
            author: "Ontwikkelaar: MaleyGoz",
            techStack: "Techstack: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "Project-URL: ",
        },

        // Controleren op updates
        updatesPanel: {
            checkButton: "Controleren",
            checkingButton: "Controleren…",
            retryButton: "Opnieuw proberen",
            downloadButton: "Downloaden",
            checkingMessage: "Controleren…",
            upToDateMessage: "Up-to-date",
            updateAvailableMessage: "Nieuw: {version}",
            checkFailedPrefix: "Mislukt",
            openReleasesLink: "Releases",
        },

        // Privacy en beveiliging
        intro: "FinchMark hanteert een local-first- en privacy-first-ontwerpfilosofie. Je gegevens blijven volledig onder jouw controle.",
        localTitle: "Lokale opslag en versleuteling",
        localDesc: "Alle gecachte gegevens, tabbladinhoud, sessiestatussen en instellingen worden lokaal opgeslagen en beveiligd met AES-256-GCM-versleuteling.",
        telemetryTitle: "Geen telemetrie en tracking",
        telemetryDesc: "We verzamelen of uploaden geen bestandsinhoud, gebruiksgewoonten of apparaatinformatie. Er is geen achtergrondtelemetrie of gedragstracking.",
        networkTitle: "Netwerkverbindingen",
        networkDesc: "Behalve het verbinden met de GitHub API bij het controleren op updates en de mogelijkheid dat externe bronnen in het document netwerkverzoeken genereren, initieert deze tool zelf geen andere netwerkverzoeken.",
        sessionTitle: "Sessieherstel",
        sessionDesc: "Versleutelt en cachet automatisch alle geopende normale kleine bestandstabbladen, zodat je je vorige werksessie kunt herstellen na onverwacht afsluiten of systeemonderbrekingen.",
    },

    toolbar: {
        toolbarFloating: "Zwevende werkbalk",
        toolbarHidden: "Werkbalk verbergen",
        toolbarPinned: "Bovenaan vastzetten",

        // Groepsitems
        pasteGroup: "Plakken",
        formatGroup: "Opmaak",
        headingGroup: "Koppen",
        listGroup: "Lijsten",
        taskGroup: "Takenlijsten",
        quoteGroup: "Citaten",
        moreTools: "Meer",

        // Groep Plakken
        paste: "Plakken",
        pasteAsPlainText: "Plakken als platte tekst",
        copy: "Kopiëren",
        cut: "Knippen",

        // Groep Opmaak
        bold: "Vet",
        italic: "Cursief",
        strikethrough: "Doorgehaald",
        link: "Link",
        inlineCode: "Inline code",
        clearFormatting: "Opmaak wissen",

        // Groep Koppen
        h1: "Kop 1",
        h2: "Kop 2",
        h3: "Kop 3",
        h4: "Kop 4",

        // Groep Lijsten
        unorderedList: "Opsommingslijst",
        orderedList: "Genummerde lijst",

        // Groep Takenlijsten
        taskList: "Takenlijst",
        stackList: "Stack-lijst",

        // Losse knoppen
        image: "Afbeelding",
        table: "Tabel",

        // Groep Meer
        blockquote: "Blokcitaat",
        codeBlock: "Codeblok",
        inlineMath: "Inline wiskunde",
        mathBlock: "Wiskundeblok",
        mermaid: "Mermaid-diagram",
        thematicBreak: "Horizontale lijn",

        // Emoji
        emojiPanel: "Emoji",
        insertEmoji: "{emoji} invoegen"
    },

    editor: {
        welcomeTitle: "📝 Welkom bij FinchMark",
        readOnlyModeToast: "De alleen-lezenmodus is ingeschakeld. Bewerken is uitgeschakeld. Klik op de knop 🔒 rechtsonder om te bewerken.",
        focusModeToast: "De focusmodus is ingeschakeld. Klik op de knop 🎯 rechtsonder om af te sluiten.",
        typewriterModeToast: "De typemachinemodus is ingeschakeld. Klik op de knop ⌨️ rechtsonder om af te sluiten.",
        sourceCodeModeToast: "De broncodemodus is ingeschakeld. Klik op de knop </> rechtsonder om af te sluiten.",

        // Meldingen
        note: "Opmerking",
        tip: "Tip",
        important: "Belangrijk",
        caution: "Let op",
        warning: "Waarschuwing",

        // Zoeken
        find: "Zoeken",
        replace: "Vervangen",
        replaceAll: "Alles vervangen",
        next: "Volgende overeenkomst",
        previous: "Vorige overeenkomst",
        matchCase: "Hoofdlettergevoelig",
        matchWholeWord: "Heel woord",
        useRegularExpression: "Reguliere expressie gebruiken",
        close: "Sluiten",
        toggleReplace: "Vervangen in-/uitschakelen",
        noResults: "Geen resultaten",
        searchResults: "Overeenkomsten: ",

        // Contextmenu
        contextMenuUndo: "Ongedaan maken",
        contextMenuRedo: "Opnieuw uitvoeren",
        contextMenuCut: "Knippen",
        contextMenuCopy: "Kopiëren",
        contextMenuPaste: "Plakken",
        contextMenuPasteAsPlainText: "Plakken als platte tekst",
        contextMenuDelete: "Verwijderen",
        contextMenuSelectAll: "Alles selecteren",

        // Tabel
        tableGroupInsert: "Invoegen",
        tableGroupMove: "Verplaatsen",
        tableGroupDelete: "Verwijderen",
        tableAlignLeft: "Links uitlijnen",
        tableAlignCenter: "Centreren",
        tableAlignRight: "Rechts uitlijnen",
        tableInsertRowAbove: "Rij erboven invoegen",
        tableInsertRowBelow: "Rij eronder invoegen",
        tableInsertColumnLeft: "Kolom links invoegen",
        tableInsertColumnRight: "Kolom rechts invoegen",
        tableMoveRowUp: "Rij omhoog verplaatsen",
        tableMoveRowDown: "Rij omlaag verplaatsen",
        tableMoveColumnLeft: "Kolom naar links verplaatsen",
        tableMoveColumnRight: "Kolom naar rechts verplaatsen",
        tableDeleteRow: "Rij verwijderen",
        tableDeleteColumn: "Kolom verwijderen",
        tableDeleteTable: "Tabel verwijderen",

        // Overig
        inlineMathEmptyState: "LaTeX-formule",
        mathBlockEmptyState: "Klik om de LaTeX-formule te bewerken",
        inputLatex: "LaTeX-formule invoeren",
        mermaidEmptyState: "Klik om het Mermaid-diagram te bewerken",
        inputMermaid: "Mermaid-diagramcode invoeren",
        imageCompatibilityRiskHover: "{ext} kan op sommige systemen of weergaven compatibiliteitsverschillen vertonen en mogelijk niet goed worden weergegeven",
        imageRawLargeFileHover: "{ext} is een camera-RAW-bestand (groot bestand) en laadt of toont mogelijk traag; overweeg conversie naar JPG/PNG/WebP of de breedte binnen {maxWidth}px te houden",
        imageLargeFileHover: "De afbeeldingsgrootte is ongeveer {size} (≥ 50 MB); laden of scrollen kan trager zijn",
        imageCaption: "Bijschrift",
        imagePlaceholder: "Voeg een bijschrift toe…",
        convertLinkToImage: "Converteren naar afbeelding",
        imageRenderFailed: "De afbeelding {ext} kan niet worden weergegeven. Converteer deze naar JPG en voeg hem opnieuw in.",
        specialImageMenu: {
            convertToJpg: "Converteren naar JPG",
            convertToPng: "Converteren naar PNG",
            compressImage: "Afbeelding comprimeren",
            convertAllFailed: "Alle mislukte afbeeldingen converteren",
            compressAll: "Alle afbeeldingen comprimeren",
        },
        specialImageSavedToast: "{fileName} opgeslagen en link bijgewerkt (origineel behouden)",
        specialImageNeedSavedDocToast: "Sla het document op voordat je afbeeldingen converteert of comprimeert",
        specialImageActionFailedToast: "Converteren of comprimeren van afbeelding mislukt; origineel behouden",
        specialImageBatchSummaryToast: "Klaar: {converted} geconverteerd, {skipped} overgeslagen, {failed} mislukt",

        copied: "Gekopieerd",
        copy: "Kopiëren",

        // URL
        displayText: "Weergavetekst",
        URL: "URL",
    },

    modal: {
        okBtn: "OK",
        cancelBtn: "Annuleren",
        shortcutHint: " + Enter om te bevestigen",
        syntaxError: "Syntaxfout, controleer en probeer het opnieuw"
    },

    document: {
        closeUnsavedTitle: "Wijzigingen in {name} opslaan voor het sluiten?",
        closeMissingTitle: "Het oorspronkelijke bestand {name} bestaat niet meer. Wil je het als een nieuw bestand opslaan voor het sluiten?",
        saveBtn: "Opslaan",
        discardBtn: "Negeren",

        externalModifiedTitle: "{name} is extern gewijzigd. Opnieuw laden vanaf schijf?",
        externalModifiedDesc: "Het huidige document bevat niet-opgeslagen wijzigingen. Opnieuw laden overschrijft de bewerkingen in het geheugen.",
        reloadBtn: "Opnieuw laden",
        keepCurrentBtn: "Huidige behouden",
        conflictTooltip: "Extern gewijzigd op schijf",

        saveFailedTitle: "Kan {name} niet opslaan. Opslaan als?",
        saveAsBtn: "Opslaan als",
        missingTooltip: "Oorspronkelijk bestand ontbreekt of map niet gevonden",

        openFailedTitle: "Kan {name} niet openen"
    },

    statusBar: {
        // Zijbalk-tooltips
        editor: "Editormodus",
        editorDescription: "Markdown-documenten bewerken",
        notebook: "Notitieboekmodus",
        notebookDescription: "Notities organiseren en beheren",
        outline: "Overzicht",
        folder: "Huidige map",

        // Woordtelling / statistieken
        wordCountTitle: "Woordtelling",
        char: "teken",
        chars: "tekens",
        word: "woord",
        words: "woorden",
        block: "blok",
        blocks: "blokken",
        line: "regel",
        lines: "regels",
        hour: "uur",
        hours: "uur",
        minute: "minuut",
        minutes: "minuten",
        readingTime: "Geschatte leestijd",
        saved: "Opgeslagen",
        unsaved: "Niet opgeslagen",
        createdAt: "Aangemaakt",
        modifiedAt: "Gewijzigd",
        notSaved: "Nog niet opgeslagen",

        // Moduswisseling
        editMode: "Bewerkingsmodus",
        readOnlyMode: "Alleen-lezen",
        focusMode: "Focusmodus",
        typewriterMode: "Typemachinemodus",
        sourceMode: "Broncode",
        exitSourceMode: "Bronweergave verlaten",

        // Tooltips
        tooltipLock: "Document vergrendelen (alleen-lezen)\nVoorkomt onbedoelde wijzigingen voor veilig lezen.",
        tooltipUnlock: "Document ontgrendelen (bewerkbaar)\nZet het document weer in bewerkbare staat.",
        tooltipFocusMode: "Focusmodus\nDimt omliggende tekst en markeert de huidige alinea.",
        tooltipTypewriterMode: "Typemachinemodus\nHoudt de huidige typeregel verticaal gecentreerd op het scherm.",
        tooltipSourceEnter: "Broncodemodus\nBekijk en bewerk de ruwe Markdown-syntax rechtstreeks.",
        tooltipSourceExit: "Bronmodus verlaten\nKlik om terug te schakelen naar de rich-text-weergave.",
        tooltipWordCount: "Woordtelling"
    },
    sidebar: {
        outline: "Overzicht",
        recent: "Recent",
        folder: "Map",
        parentDirectory: "Bovenliggende map",
        emptyOutline: "Geen overzicht",
        noFolder: "Niet opgeslagen",
    },

    emoji: {
        ui: {
            searchPlaceholder: "Emoji zoeken",
            recommended: "Aanbevolen",
            recently: "Recent gebruikt",
            noResults: "Geen overeenkomende emoji's",
            role: "Rol",
        },
        role: {
            default: "Algemeen",
            technical: "Technologie en engineering",
            business: "Zakelijk en management",
            marketing: "Marketing en communicatie",
            education: "Onderwijs en onderzoek",
            medical: "Medisch en gezondheidszorg",
        },
        roleDescription: {
            default: "Voor dagelijkse notities, persoonlijke dagboeken, lijsten en algemeen werk",
            technical: "Voor ontwikkelaars, engineers, IT-professionals en technische onderzoekers",
            business: "Voor projectmanagers, bedrijfsleiders, beheerders, HR, financiën en juristen",
            marketing: "Voor marketing, sales, merkstrategie, contentmakers en ontwerpers",
            education: "Voor studenten, docenten, trainers, academische onderzoekers en kenniswerkers",
            medical: "Voor artsen, verpleegkundigen, apothekers, medische onderzoekers en zorgprofessionals",
        },
        category: {
            status: "Status en meldingen",

            default: {
                documents: "Documenten en organisatie",
                tasks: "Taken en voortgang",
                schedule: "Tijd en planning",
                communication: "Communicatie en samenwerking",
                daily: "Dagelijks leven",
                nature: "Natuur en reizen",
                creativity: "Creativiteit en hobby's",
            },
            technical: {
                development: "Ontwikkeling en coderen",
                devices: "Systemen en apparaten",
                engineering: "Engineering en bouw",
                debugging: "Foutopsporing en probleemoplossing",
                network: "Netwerk en connectiviteit",
                security: "Beveiliging en rechten",
                release: "Versies en releases",
            },
            business: {
                projects: "Projecten en doelen",
                meetings: "Vergaderingen en planning",
                documents: "Documenten en workflows",
                finance: "Financiën en budget",
                compliance: "Contracten en naleving",
                team: "Teams en HR",
                operations: "Bedrijfsvoering en logistiek",
            },
            marketing: {
                branding: "Merk en communicatie",
                design: "Creativiteit en ontwerp",
                content: "Inhoud en schrijven",
                promotion: "Marketing en promotie",
                sales: "Klanten en verkoop",
                analytics: "Analyses en groei",
                media: "Fotografie en media",
            },
            education: {
                learning: "Leren en cursussen",
                teaching: "Onderwijs en leslokalen",
                knowledge: "Kennis en notities",
                research: "Onderzoek en experimenten",
                science: "Wiskunde en wetenschap",
                achievements: "Prestaties en beoordeling",
                thinking: "Denken en verkennen",
            },
            medical: {
                diagnosis: "Diagnose en symptomen",
                treatment: "Medische zorg en behandeling",
                medication: "Medicatie en recepten",
                anatomy: "Menselijk lichaam en anatomie",
                examination: "Tests en gezondheidsmetingen",
                wellness: "Gezondheid en welzijn",
                protection: "Medisch onderzoek en bescherming",
            },
        },
    },

    export: {
        exportHtmlSuccess: "HTML geëxporteerd",
        exportHtmlError: "Exporteren van HTML mislukt",
        exportHtmlNoDoc: "Geen document geopend",
        exportHtmlEditorNotReady: "Editor is nog niet gereed — kan niet exporteren",
        exportHtmlPartialImageFailed: "Geëxporteerd, maar {count} afbeeldingen konden niet worden gekopieerd",
        exportHtmlDefaultTitle: "Naamloos document",
        exportPDFSuccess: "PDF geëxporteerd",
        exportPDFError: "Exporteren van PDF mislukt",
    },

    notebook: {
        collapseSidebar: "Zijbalk inklappen",
        expandSidebar: "Zijbalk uitvouwen",
        newSection: "Nieuwe sectie",
        newSectionGroup: "Nieuwe sectiegroep",
        newNotebook: "Nieuw notitieboek",
        openNotebook: "Notitieboek openen",
        newPage: "Nieuwe pagina",
        sortNone: "Geen",
        sortAlphabetical: "Alfabetisch",
        sortCreatedAt: "Aanmaakdatum",
        sortUpdatedAt: "Wijzigingsdatum",
    }
}
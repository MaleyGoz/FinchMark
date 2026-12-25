// src/locales/it.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "Menu",
        save: "Salva",
        undo: "Annulla",
        redo: "Ripeti",
        search: "Cerca",
        newTab: "Nuova scheda",
        newTabName: "Senza titolo",
        closeTab: "Chiudi scheda",
        closeOtherTabs: "Chiudi altre schede",
        closeTabsToRight: "Chiudi schede a destra",
        closeAllTabs: "Chiudi tutte le schede",
        restoreClosedTab: "Riapri scheda chiusa",
        openContainingFolder: "Apri percorso file",
        rename: "Rinomina",
        quickActionsTitle: "Mostra azioni rapide",
    },
    menu: {
        new: "Nuovo",
        open: "Apri",
        recent: "Recenti",
        save: "Salva",
        saveAs: "Salva con nome",
        exportPdf: "Esporta come PDF",
        exportHtml: "Esporta come HTML",
        settings: "Impostazioni",
        help: "Aiuto",
        about: "Informazioni su FinchMark",

        // Recenti
        recentEmpty: "Nessun file recente",
        recordHistory: "Registra cronologia",
        clearHistory: "Cancella cronologia",

        macOSMenu: {
            file: "File",
            edit: "Modifica",
            window: "Finestra",
            minimize: "Contrai",
            zoom: "Ridimensiona",
            closeWindow: "Chiudi finestra",
            hide: "Nascondi",
            hideOthers: "Nascondi altre",
            showAll: "Mostra tutte",
            quit: "Esci",
        },
    },

    settings: {
        // Gruppi di navigazione
        groupSettings: "Impostazioni",
        groupHelp: "Aiuto",
        groupAbout: "Informazioni su FinchMark",

        // Impostazioni
        language: "Lingua",
        appearance: "Aspetto",
        topbar: "Barra superiore",
        toolbar: "Barra degli strumenti",

        // Aiuto
        shortcuts: "Scorciatoie da tastiera",
        guide: "Guida alle funzionalità",

        // Informazioni
        introduction: "Introduzione",
        privacy: "Privacy e sicurezza",
        licenses: "Licenze",
        updates: "Controlla aggiornamenti",

        // Aspetto
        light: "Chiaro",
        dark: "Scuro",
        system: "Sistema",
        editorBackground: "Sfondo editor",
        customColors: "Colori personalizzati",
        markdownBackground: "Area documento",
        canvasBackground: "Area tela",
        resetAppearance: "Ripristina predefiniti",
        presets: {
            classic: "Carta classica",
            warm: "Lettura calda",
            minimal: "Minimale senza giunzioni",
            cool: "Grigio blu freddo",
            graphite: "Grafite classica",
            midnight: "Blu mezzanotte",
            warmDark: "Carbone caldo",
            immersive: "Scuro immersivo",
        },

        // Scorciatoie
        shortcutsPanel: {
            categoryFileAndTabs: "File e schede",
            categoryView: "Vista",
            categoryGeneralEdit: "Modifica generale",
            categoryTextFormat: "Formattazione testo",
            categoryInsertElements: "Inserisci elementi",
            categoryTable: "Operazioni tabella",
            categoryOther: "Altro",
            switchNextTab: "Passa alla scheda successiva",
            headings: "Titoli H1 / H2 / H3 / H4",
            tableHint: "Attivo quando il cursore è all'interno di una tabella",
            quitApp: "Chiudi applicazione",
            closeOverlay: "Chiudi Ricerca / Menu / Popover di modifica",
        },

        // Guida alle funzionalità
        guidePanel: {
            title: "Guida alle funzionalità",
            subtitle: "Una rapida panoramica dei flussi di lavoro principali, delle strategie di formato e delle estensioni di FinchMark.",
            dualModeTitle: "Modifica a doppia modalità",
            dualModeDesc: "Passa facilmente tra la modalità visiva (WYSIWYG) e la modalità codice sorgente tramite scorciatoie o il pulsante </> nella barra inferiore. L'interfaccia visiva nasconde tutti i simboli della sintassi Markdown — anche sulla riga attiva — consentendo agli utenti esperti di digitare direttamente la sintassi Markdown per il rendering immediato o di usare la barra degli strumenti e le scorciatoie. La modalità sorgente offre il controllo completo sul testo.",
            formatsTitle: "Formati .md e .mdz",
            formatsDesc: "In FinchMark, .mdz utilizza una definizione integrata di documento e risorse: in sostanza un archivio ZIP contenente il file .md e la relativa cartella immagini \"document-name.assets\", apribile con qualsiasi strumento di archiviazione. Il salvataggio varia in base al contenuto: i documenti senza immagini usano .md per impostazione predefinita, mentre i documenti senza nome con immagini usano .mdz (è comunque possibile passare manualmente a .md).",
            imagesTitle: "Immagini",
            imagesDesc: "Inserisci immagini tramite trascinamento (drag-and-drop), pulsante della barra degli strumenti, scorciatoie da tastiera o incollamento diretto dagli appunti. Oltre al rendering nativo per i formati standard, sono supportati AVIF, HEIF/HEIC e JXL (prima decodifica nativa con cache di transcodifica automatica in caso di fallback), oltre all'anteprima e alla conversione di file di grandi dimensioni provenienti da alcuni formati RAW fotografici.\n\nIn modalità .md, le cartelle immagini esistenti (come in un README di GitHub) vengono riutilizzate; altrimenti le immagini vengono salvate di default in una cartella affiancata \"document-name.assets\". Conversione e compressione preservano gli originali, non sovrascrivono mai le risorse esistenti, rinominano automaticamente i duplicati e isolano gli errori affinché una singola immagine danneggiata non blocchi mai il documento.",
            clipboardTitle: "Copia e incolla",
            clipboardDesc: "La copia scrive contemporaneamente text/plain, text/html e text/markdown in modo che l'app di destinazione scelga ciò che serve: le destinazioni in testo normale (Blocco note, chat) rimuovono i simboli di formattazione superflui mantenendo elenchi, caselle di controllo, citazioni, blocchi di codice e link alle immagini; gli editor di testo formattato (Word, Notion) mantengono la formattazione semantica. L'incollamento è altrettanto compatibile: i contenuti copiati da altri editor o browser, o incollati direttamente come sorgente Markdown, mantengono la formattazione o vengono convertiti in struttura Markdown.",
            stackListTitle: "Elenco Stack",
            stackListDesc: "Un elenco di attività LIFO per note di sviluppo e attività in corso che utilizza marcatori (stack) / (stack:x) visualizzati come badge cliccabili. Premendo Invio si inserisce una nuova voce sopra (dividendo a metà riga il testo successivo viene spostato in alto); premendo Invio su una voce vuota, usando la scorciatoia o facendo clic sul contenuto normale sottostante si esce dall'elenco. I marcatori all'interno di blocchi di codice, citazioni, tabelle, blocchi matematici, Mermaid, titoli o codice in linea vengono ignorati.",
            emojiTitle: "Emoji intelligenti",
            emojiDesc: "Apri con Ctrl + E o con il pulsante Emoji sul lato destro della barra degli strumenti. Offre suggerimenti contestuali basati sulla selezione o sul testo vicino, oltre a ricerca per parole chiave e navigazione per categorie per un inserimento rapido.",
            extensionsTitle: "Sintassi Markdown ed estensioni",
            extensionsDesc: "Utilizza un livello di rendering permissivo che supporta formule matematiche LaTeX, diagrammi Mermaid, tabelle, GitHub Alerts, note a piè di pagina ed estensioni HTML controllate (kbd, br, sub, sup, ins, del, s, u, mark, details/summary, img controllato e div/span leggeri). Il markup non valido o non sicuro rimane intatto come testo semplice senza arresti anomali, perdita di contenuti o interferenze con formule e layout del documento.",
            exportPrintTitle: "Esportazione e stampa",
            exportPrintDesc: "Le esportazioni PDF e HTML usano sempre uno sfondo chiaro per una condivisione e una stampa coerenti (la modalità scura è strettamente un'impostazione dell'interfaccia). Per evitare stampe native incoerenti tra piattaforme diverse, FinchMark non dispone di una finestra di stampa integrata; Ctrl/Cmd+P esporta direttamente in PDF affinché sia possibile stampare da qualsiasi visualizzatore PDF.",
            tabsTitle: "Schede e multi-documento",
            tabsDesc: "Apri più documenti contemporaneamente o trascina i file per aprirli. Le schede supportano selezione multipla, selezione di intervallo e riordino tramite trascinamento, con avvisi di conflitto in caso di modifiche esterne per evitare sovrascritture accidentali.",
            rtlTitle: "Supporto testo RTL",
            rtlDesc: "Rileva automaticamente contenuti da destra a sinistra (RTL) come arabo, persiano ed ebraico, senza alcuna configurazione. Ogni paragrafo, titolo, elenco, citazione e cella di tabella determina indipendentemente la propria direzione e si allinea a destra, evitando interferenze nei contenuti multilingua dello stesso documento. L'interfaccia, i menu, le finestre di dialogo e la vista codice sorgente rimangono sempre LTR, e i contenuti tecnici come codice, formule matematiche, diagrammi e link non vengono alterati dal contesto RTL.",
        },

        // Introduzione software
        introductionContent: {
            heroTitle: "Editor Markdown multipiattaforma",
            heroSubtitle: "Più ricco del Blocco note, più semplice di Word — semplicemente perfetto.",
            whyTitle: "Perché esiste",
            whyP1: "Esistono già molti ottimi editor Markdown — Typora, MarkText, Obsidian e Notion — accanto a suite per ufficio mature. Ognuno ha i propri punti di forza, quindi non c'è motivo di partecipare alla gara solo per creare un altro \"editor Markdown migliore\".",
            whyP2: "A oltre due decenni dall'introduzione di Markdown da parte di John Gruber, è ampiamente utilizzato nella documentazione tecnica, nei siti web, nelle basi di conoscenza e nei flussi di lavoro IA. Eppure resta un problema: presenta ancora una curva di apprendimento per gli utenti comuni.",
            whyP3: "**Grassetto**, # Titolo, > Citazione — questi simboli formano la sintassi di Markdown, ma possono anche risultare d'intralcio per molti. Ciò che manca davvero è un editor versatile e facile da usare progettato sia per gli utenti di tutti i giorni sia per gli utenti esperti.",
            whyP4: "La risposta è semplice: meno sintassi, più scrittura.",
            whyP5: "Così ho realizzato un'interfaccia visiva pulita in cui i principianti possono iniziare subito a scrivere. Per gli utenti esperti, scorciatoie complete, digitazione della sintassi Markdown e modalità sorgente mantengono tutto veloce.",
            whyQuote: "L'obiettivo progettuale principale della sintassi di formattazione di Markdown è renderla il più leggibile possibile.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark porta avanti questa visione — rendendo Markdown altrettanto facile da scrivere.",
            featuresTitle: "Funzionalità principali",
            feature1Title: "Esperienza di modifica ricca",
            feature1Desc: "Barra degli strumenti, barra di selezione mobile, scorciatoie da tastiera, suggerimenti emoji intelligenti, copia e incolla multiformato",
            feature2Title: "Modalità di modifica flessibili",
            feature2Desc: "Vista struttura, albero cartelle, modalità sola lettura, modalità messa a fuoco, modalità macchina da scrivere, modalità codice sorgente",
            feature3Title: "Gestione efficiente delle schede",
            feature3Desc: "Schede multiple, trascina per aprire, selezione multipla, selezione intervallo, riordino tramite trascinamento",
            feature4Title: "Sicurezza e ripristino sessione",
            feature4Desc: "Cache locale crittografata AES-256-GCM, ripristino automatico dopo arresti anomali o interruzioni di corrente, avvisi di conflitto file",
            feature5Title: "Formati immagine e documento",
            feature5Desc: "Rendering immagini HEIF, AVIF e JXL con anteprima RAW, pacchettizzazione .mdz, esportazione PDF e HTML",
            feature6Title: "Elenco Stack",
            feature6Desc: "Elenco attività LIFO per note di sviluppo e attività in corso",
            author: "Sviluppatore: MaleyGoz",
            techStack: "Stack tecnologico: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "URL del progetto: ",
        },

        // Controlla aggiornamenti
        updatesPanel: {
            checkButton: "Controlla",
            checkingButton: "Controllo…",
            retryButton: "Riprova",
            downloadButton: "Scarica",
            checkingMessage: "Controllo…",
            upToDateMessage: "Aggiornato",
            updateAvailableMessage: "Nuova versione: {version}",
            checkFailedPrefix: "Non riuscito",
            openReleasesLink: "Rilasci",
        },

        // Privacy e sicurezza
        intro: "FinchMark segue una filosofia progettuale local-first e privacy-first. I tuoi dati rimangono interamente sotto il tuo controllo.",
        localTitle: "Archiviazione locale e crittografia",
        localDesc: "Tutti i dati memorizzati nella cache, i contenuti delle schede, gli stati delle sessioni e le impostazioni sono archiviati localmente e protetti con crittografia AES-256-GCM.",
        telemetryTitle: "Nessuna telemetria e nessun tracciamento",
        telemetryDesc: "Non raccogliamo né carichiamo il contenuto dei file, le abitudini d'uso o le informazioni del dispositivo. Non è presente alcuna telemetria in background né tracciamento comportamentale.",
        networkTitle: "Connessioni di rete",
        networkDesc: "Ad eccezione della connessione all'API di GitHub durante il controllo degli aggiornamenti e della possibilità che risorse remote nel documento generino richieste di rete, questo strumento non avvierà attivamente altre richieste di rete.",
        sessionTitle: "Ripristino sessione",
        sessionDesc: "Crittografa e memorizza automaticamente nella cache tutte le schede aperte di file normali di piccole dimensioni, consentendoti di ripristinare la sessione di lavoro precedente dopo chiusure impreviste o interruzioni di sistema.",
    },

    toolbar: {
        toolbarFloating: "Barra strumenti mobile",
        toolbarHidden: "Nascondi barra strumenti",
        toolbarPinned: "Fissa in alto",

        // Gruppi
        pasteGroup: "Incolla",
        formatGroup: "Formattazione",
        headingGroup: "Titoli",
        listGroup: "Elenchi",
        taskGroup: "Elenchi attività",
        quoteGroup: "Citazioni",
        moreTools: "Altro",

        // Gruppo Incolla
        paste: "Incolla",
        pasteAsPlainText: "Incolla come testo normale",
        copy: "Copia",
        cut: "Taglia",

        // Gruppo Formattazione
        bold: "Grassetto",
        italic: "Corsivo",
        strikethrough: "Barrato",
        link: "Link",
        inlineCode: "Codice in linea",
        clearFormatting: "Cancella formattazione",

        // Gruppo Titoli
        h1: "Titolo 1",
        h2: "Titolo 2",
        h3: "Titolo 3",
        h4: "Titolo 4",

        // Gruppo Elenchi
        unorderedList: "Elenco puntato",
        orderedList: "Elenco numerato",

        // Gruppo Elenchi attività
        taskList: "Elenco attività",
        stackList: "Elenco Stack",

        // Pulsanti autonomi
        image: "Immagine",
        table: "Tabella",

        // Gruppo Altro
        blockquote: "Blocco citazione",
        codeBlock: "Blocco di codice",
        inlineMath: "Formula in linea",
        mathBlock: "Blocco matematico",
        mermaid: "Diagramma Mermaid",
        thematicBreak: "Linea orizzontale",

        // Emoji
        emojiPanel: "Emoji",
        insertEmoji: "Inserisci {emoji}"
    },

    editor: {
        welcomeTitle: "📝 Benvenuto in FinchMark",
        readOnlyModeToast: "La modalità sola lettura è attiva. La modifica è disabilitata. Per modificare, fai clic sul pulsante 🔒 nell'angolo in basso a destra.",
        focusModeToast: "La modalità messa a fuoco è attiva. Per uscire, fai clic sul pulsante 🎯 nell'angolo in basso a destra.",
        typewriterModeToast: "La modalità macchina da scrivere è attiva. Per uscire, fai clic sul pulsante ⌨️ nell'angolo in basso a destra.",
        sourceCodeModeToast: "La modalità codice sorgente è attiva. Per uscire, fai clic sul pulsante </> nell'angolo in basso a destra.",

        // Avvisi
        note: "Nota",
        tip: "Suggerimento",
        important: "Importante",
        caution: "Attenzione",
        warning: "Avvertenza",

        // Trova
        find: "Trova",
        replace: "Sostituisci",
        replaceAll: "Sostituisci tutto",
        next: "Corrispondenza successiva",
        previous: "Corrispondenza precedente",
        matchCase: "Maiuscole/minuscole",
        matchWholeWord: "Parola intera",
        useRegularExpression: "Usa espressione regolare",
        close: "Chiudi",
        toggleReplace: "Mostra/nascondi Sostituisci",
        noResults: "Nessun risultato",
        searchResults: "Risultati corrispondenti: ",

        // Menu contestuale
        contextMenuUndo: "Annulla",
        contextMenuRedo: "Ripeti",
        contextMenuCut: "Taglia",
        contextMenuCopy: "Copia",
        contextMenuPaste: "Incolla",
        contextMenuPasteAsPlainText: "Incolla come testo normale",
        contextMenuDelete: "Elimina",
        contextMenuSelectAll: "Seleziona tutto",

        // Tabella
        tableGroupInsert: "Inserisci",
        tableGroupMove: "Sposta",
        tableGroupDelete: "Elimina",
        tableAlignLeft: "Allinea a sinistra",
        tableAlignCenter: "Allinea al centro",
        tableAlignRight: "Allinea a destra",
        tableInsertRowAbove: "Inserisci riga sopra",
        tableInsertRowBelow: "Inserisci riga sotto",
        tableInsertColumnLeft: "Inserisci colonna a sinistra",
        tableInsertColumnRight: "Inserisci colonna a destra",
        tableMoveRowUp: "Sposta riga in alto",
        tableMoveRowDown: "Sposta riga in basso",
        tableMoveColumnLeft: "Sposta colonna a sinistra",
        tableMoveColumnRight: "Sposta colonna a destra",
        tableDeleteRow: "Elimina riga",
        tableDeleteColumn: "Elimina colonna",
        tableDeleteTable: "Elimina tabella",

        // Altro
        inlineMathEmptyState: "Formula LaTeX",
        mathBlockEmptyState: "Fai clic per modificare la formula LaTeX",
        inputLatex: "Inserisci formula LaTeX",
        mermaidEmptyState: "Fai clic per modificare il diagramma Mermaid",
        inputMermaid: "Inserisci codice diagramma Mermaid",
        imageCompatibilityRiskHover: "{ext} può presentare differenze di compatibilità su alcuni sistemi o viste e non essere visualizzato correttamente",
        imageRawLargeFileHover: "{ext} è un file RAW fotografico (file di grandi dimensioni) e può caricarsi o mostrare l'anteprima lentamente; valuta la conversione in JPG/PNG/WebP o di mantenere la larghezza entro {maxWidth}px",
        imageLargeFileHover: "Le dimensioni dell'immagine sono circa {size} (≥ 50 MB); il caricamento o lo scorrimento potrebbe essere più lento",
        imageCaption: "Didascalia",
        imagePlaceholder: "Aggiungi una didascalia…",
        convertLinkToImage: "Converti in immagine",
        imageRenderFailed: "Impossibile visualizzare l'immagine {ext}. Convertila in JPG e inseriscila nuovamente.",
        specialImageMenu: {
            convertToJpg: "Converti in JPG",
            convertToPng: "Converti in PNG",
            compressImage: "Comprimi immagine",
            convertAllFailed: "Converti tutte le immagini non riuscite",
            compressAll: "Comprimi tutte le immagini",
        },
        specialImageSavedToast: "Salvato {fileName} e aggiornato il link (originale conservato)",
        specialImageNeedSavedDocToast: "Salva il documento prima di convertire o comprimere le immagini",
        specialImageActionFailedToast: "Conversione o compressione dell'immagine non riuscita; originale conservato",
        specialImageBatchSummaryToast: "Fatto: {converted} convertite, {skipped} ignorate, {failed} non riuscite",

        copied: "Copiato",
        copy: "Copia",

        // URL
        displayText: "Testo visualizzato",
        URL: "URL",
    },

    modal: {
        okBtn: "OK",
        cancelBtn: "Annulla",
        shortcutHint: " + Invio per confermare",
        syntaxError: "Errore di sintassi, controlla e riprova"
    },

    document: {
        closeUnsavedTitle: "Salvare le modifiche a {name} prima di chiudere?",
        closeMissingTitle: "Il file originale {name} non esiste più. Vuoi salvarlo come nuovo file prima di chiudere?",
        saveBtn: "Salva",
        discardBtn: "Scarta",

        externalModifiedTitle: "{name} è stato modificato esternamente. Ricaricare dal disco?",
        externalModifiedDesc: "Il documento corrente contiene modifiche non salvate. Ricaricando verranno sovrascritte le modifiche in memoria.",
        reloadBtn: "Ricarica",
        keepCurrentBtn: "Mantieni attuale",
        conflictTooltip: "Modificato esternamente sul disco",

        saveFailedTitle: "Impossibile salvare {name}. Salva con nome?",
        saveAsBtn: "Salva con nome",
        missingTooltip: "File originale mancante o cartella non trovata",

        openFailedTitle: "Impossibile aprire {name}"
    },

    statusBar: {
        // Tooltip barra laterale
        editor: "Modalità editor",
        editorDescription: "Modifica documenti Markdown",
        notebook: "Modalità blocco note",
        notebookDescription: "Organizza e gestisci note",
        outline: "Struttura",
        folder: "Cartella corrente",

        // Conteggio parole / statistiche
        wordCountTitle: "Conteggio parole",
        char: "carattere",
        chars: "caratteri",
        word: "parola",
        words: "parole",
        block: "blocco",
        blocks: "blocchi",
        line: "riga",
        lines: "righe",
        hour: "ora",
        hours: "ore",
        minute: "minuto",
        minutes: "minuti",
        readingTime: "Tempo di lettura stimato",
        saved: "Salvato",
        unsaved: "Non salvato",
        createdAt: "Creato",
        modifiedAt: "Modificato",
        notSaved: "Non ancora salvato",

        // Cambio modalità
        editMode: "Modalità modifica",
        readOnlyMode: "Sola lettura",
        focusMode: "Messa a fuoco",
        typewriterMode: "Macchina da scrivere",
        sourceMode: "Codice sorgente",
        exitSourceMode: "Esci dalla vista sorgente",

        // Tooltip
        tooltipLock: "Blocca documento (Sola lettura)\nImpedisce modifiche accidentali per una lettura sicura.",
        tooltipUnlock: "Sblocca documento (Modificabile)\nRipristina il documento allo stato modificabile.",
        tooltipFocusMode: "Modalità messa a fuoco\nAttenua il testo circostante ed evidenzia il paragrafo corrente.",
        tooltipTypewriterMode: "Modalità macchina da scrivere\nMantiene la riga di digitazione corrente centrata verticalmente sullo schermo.",
        tooltipSourceEnter: "Modalità codice sorgente\nVisualizza e modifica direttamente la sintassi Markdown grezza.",
        tooltipSourceExit: "Esci dalla modalità sorgente\nFai clic per tornare alla vista di testo formattato.",
        tooltipWordCount: "Conteggio parole"
    },
    sidebar: {
        outline: "Struttura",
        recent: "Recenti",
        folder: "Cartella",
        parentDirectory: "Cartella superiore",
        emptyOutline: "Nessuna struttura",
        noFolder: "Non salvato",
    },

    emoji: {
        ui: {
            searchPlaceholder: "Cerca emoji",
            recommended: "Consigliate",
            recently: "Recenti",
            noResults: "Nessuna emoji corrispondente",
            role: "Ruolo",
        },
        role: {
            default: "Generale",
            technical: "Tecnologia e ingegneria",
            business: "Business e gestione",
            marketing: "Marketing e comunicazione",
            education: "Istruzione e ricerca",
            medical: "Medicina e sanità",
        },
        roleDescription: {
            default: "Per note quotidiane, diari personali, elenchi e lavoro generale",
            technical: "Per sviluppatori, ingegneri, professionisti IT e ricercatori tecnici",
            business: "Per project manager, dirigenti, amministrazione, HR, finanza e area legale",
            marketing: "Per esperti di marketing, vendite, brand strategist, creator e designer",
            education: "Per studenti, insegnanti, formatori, ricercatori accademici e lavoratori della conoscenza",
            medical: "Per medici, infermieri, farmacisti, ricercatori medici e professionisti sanitari",
        },
        category: {
            status: "Stato e avvisi",

            default: {
                documents: "Documenti e organizzazione",
                tasks: "Attività e progressi",
                schedule: "Tempo e agenda",
                communication: "Comunicazione e collaborazione",
                daily: "Vita quotidiana",
                nature: "Natura e viaggi",
                creativity: "Creatività e hobby",
            },
            technical: {
                development: "Sviluppo e codice",
                devices: "Sistemi e dispositivi",
                engineering: "Ingegneria e costruzione",
                debugging: "Debug e risoluzione problemi",
                network: "Rete e connettività",
                security: "Sicurezza e permessi",
                release: "Versioni e rilasci",
            },
            business: {
                projects: "Progetti e obiettivi",
                meetings: "Riunioni e pianificazione",
                documents: "Documenti e flussi di lavoro",
                finance: "Finanza e budget",
                compliance: "Contratti e conformità",
                team: "Team e risorse umane",
                operations: "Operazioni e logistica",
            },
            marketing: {
                branding: "Brand e comunicazione",
                design: "Creatività e design",
                content: "Contenuti e scrittura",
                promotion: "Marketing e promozione",
                sales: "Clienti e vendite",
                analytics: "Analisi e crescita",
                media: "Fotografia e media",
            },
            education: {
                learning: "Apprendimento e corsi",
                teaching: "Insegnamento e aule",
                knowledge: "Conoscenza e appunti",
                research: "Ricerca ed esperimenti",
                science: "Matematica e scienze",
                achievements: "Risultati e valutazione",
                thinking: "Pensiero ed esplorazione",
            },
            medical: {
                diagnosis: "Diagnosi e sintomi",
                treatment: "Assistenza medica e trattamento",
                medication: "Farmaci e prescrizioni",
                anatomy: "Corpo umano e anatomia",
                examination: "Esami e parametri sanitari",
                wellness: "Salute e benessere",
                protection: "Ricerca medica e protezione",
            },
        },
    },

    export: {
        exportHtmlSuccess: "HTML esportato",
        exportHtmlError: "Esportazione HTML non riuscita",
        exportHtmlNoDoc: "Nessun documento aperto",
        exportHtmlEditorNotReady: "Editor non pronto — impossibile esportare",
        exportHtmlPartialImageFailed: "Esportato, ma {count} immagini non sono state copiate",
        exportHtmlDefaultTitle: "Documento senza titolo",
        exportPDFSuccess: "PDF esportato",
        exportPDFError: "Esportazione PDF non riuscita",
    },

    notebook: {
        collapseSidebar: "Comprimi barra laterale",
        expandSidebar: "Espandi barra laterale",
        newSection: "Nuova sezione",
        newSectionGroup: "Nuovo gruppo di sezioni",
        newNotebook: "Nuovo blocco note",
        openNotebook: "Apri blocco note",
        newPage: "Nuova pagina",
        sortNone: "Nessuno",
        sortAlphabetical: "Alfabetico",
        sortCreatedAt: "Data di creazione",
        sortUpdatedAt: "Data di modifica",
    }
}
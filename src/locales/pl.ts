// src/locales/pl.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "Menu",
        save: "Zapisz",
        undo: "Cofnij",
        redo: "Ponów",
        search: "Szukaj",
        newTab: "Nowa karta",
        newTabName: "Bez tytułu",
        closeTab: "Zamknij kartę",
        closeOtherTabs: "Zamknij inne karty",
        closeTabsToRight: "Zamknij karty na prawo",
        closeAllTabs: "Zamknij wszystkie karty",
        restoreClosedTab: "Otwórz ponownie zamkniętą kartę",
        openContainingFolder: "Otwórz lokalizację pliku",
        rename: "Zmień nazwę",
        quickActionsTitle: "Pokaż szybkie akcje",
    },
    menu: {
        new: "Nowy",
        open: "Otwórz",
        recent: "Ostatnie",
        save: "Zapisz",
        saveAs: "Zapisz jako",
        exportPdf: "Eksportuj jako PDF",
        exportHtml: "Eksportuj jako HTML",
        settings: "Ustawienia",
        help: "Pomoc",
        about: "O programie FinchMark",

        // Ostatnie
        recentEmpty: "Brak ostatnich plików",
        recordHistory: "Zapisuj historię",
        clearHistory: "Wyczyść historię",

        macOSMenu: {
            file: "Plik",
            edit: "Edycja",
            window: "Okno",
            minimize: "Minimalizuj",
            zoom: "Powiększ",
            closeWindow: "Zamknij okno",
            hide: "Ukryj FinchMark",
            hideOthers: "Ukryj pozostałe",
            showAll: "Pokaż wszystkie",
            quit: "Zakończ FinchMark",
        },
    },

    settings: {
        // Grupy nawigacji
        groupSettings: "Ustawienia",
        groupHelp: "Pomoc",
        groupAbout: "O programie FinchMark",

        // Ustawienia
        language: "Język",
        appearance: "Wygląd",
        topbar: "Pasek górny",
        toolbar: "Pasek narzędzi",

        // Pomoc
        shortcuts: "Skróty klawiszowe",
        guide: "Przewodnik po funkcjach",

        // Informacje
        introduction: "Wprowadzenie",
        privacy: "Prywatność i bezpieczeństwo",
        licenses: "Licencje",
        updates: "Sprawdź aktualizacje",

        // Wygląd
        light: "Jasny",
        dark: "Ciemny",
        system: "Systemowy",
        editorBackground: "Tło edytora",
        customColors: "Niestandardowe kolory",
        markdownBackground: "Obszar dokumentu",
        canvasBackground: "Obszar płótna",
        resetAppearance: "Przywróć domyślne",
        presets: {
            classic: "Klasyczny papier",
            warm: "Ciepłe czytanie",
            minimal: "Minimalistyczny bezszwowy",
            cool: "Chłodny szaroniebieski",
            graphite: "Klasyczny grafit",
            midnight: "Północny błękit",
            warmDark: "Ciepły antracyt",
            immersive: "Głęboki mrok",
        },

        // Skróty
        shortcutsPanel: {
            categoryFileAndTabs: "Pliki i karty",
            categoryView: "Widok",
            categoryGeneralEdit: "Edycja ogólna",
            categoryTextFormat: "Formatowanie tekstu",
            categoryInsertElements: "Wstawianie elementów",
            categoryTable: "Operacje na tabelach",
            categoryOther: "Inne",
            switchNextTab: "Przełącz na następną kartę",
            headings: "Nagłówki H1 / H2 / H3 / H4",
            tableHint: "Aktywne, gdy kursor znajduje się wewnątrz tabeli",
            quitApp: "Zamknij aplikację",
            closeOverlay: "Zamknij wyszukiwanie / menu / okienko edycji",
        },

        // Przewodnik po funkcjach
        guidePanel: {
            title: "Przewodnik po funkcjach",
            subtitle: "Krótki przegląd głównych przepływów pracy, strategii formatów i rozszerzeń w FinchMark.",
            dualModeTitle: "Edycja dwutrybowa",
            dualModeDesc: "Przełączaj się płynnie między trybem wizualnym (WYSIWYG) a trybem kodu źródłowego za pomocą skrótów lub przycisku </> na dolnym pasku. Interfejs wizualny ukrywa wszystkie symbole składni Markdown — nawet w aktywnym wierszu — pozwalając jednocześnie doświadczonym użytkownikom wpisywać składnię Markdown do natychmiastowego renderowania lub korzystać z paska narzędzi i skrótów. Tryb źródłowy zapewnia pełną kontrolę nad tekstem.",
            formatsTitle: "Formaty .md i .mdz",
            formatsDesc: "W FinchMark format .mdz wykorzystuje połączoną definicję dokumentu i zasobów — w istocie jest to archiwum ZIP zawierające plik .md oraz sąsiadujący folder obrazów „document-name.assets”, otwieralne w dowolnym narzędziu do archiwów. Zapis zależy od zawartości: dokumenty bez obrazów są domyślnie zapisywane jako .md, natomiast nienazwane dokumenty z obrazami domyślnie jako .mdz (można też ręcznie przełączyć na .md).",
            imagesTitle: "Obrazy",
            imagesDesc: "Wstawiaj obrazy metodą przeciągnij i upuść, przyciskiem na pasku narzędzi, skrótem klawiszowym lub bezpośrednim wklejeniem ze schowka. Oprócz natywnego renderowania standardowych formatów obsługiwane są AVIF, HEIF/HEIC oraz JXL (najpierw dekodowanie natywne, z automatycznym buforowaniem transkodowania w razie rezerwowego trybu), a także podgląd i konwersja dużych plików wybranych formatów RAW aparatów.\n\nW trybie .md istniejące foldery obrazów (np. w GitHub README) są ponownie wykorzystywane; w przeciwnym razie obrazy są domyślnie zapisywane w sąsiadującym folderze „document-name.assets”. Konwersja i kompresja zachowują oryginały, nigdy nie nadpisują istniejących zasobów, automatycznie zmieniają nazwy duplikatów i izolują błędy, aby jeden uszkodzony obraz nie blokował całego dokumentu.",
            clipboardTitle: "Kopiowanie i wklejanie",
            clipboardDesc: "Kopiowanie zapisuje jednocześnie text/plain, text/html oraz text/markdown, aby aplikacja docelowa wybrała to, czego potrzebuje: cele zwykłego tekstu (Notatnik, pola czatu) usuwają zbędne znaczniki formatowania, zachowując listy, pola wyboru, cytaty, bloki kodu i linki do obrazów; edytory tekstu sformatowanego (Word, Notion) zachowują formatowanie semantyczne. Wklejanie jest równie zgodne: treść skopiowana z innych edytorów lub przeglądarek albo wklejona bezpośrednio jako źródło Markdown zachowuje formatowanie lub jest konwertowana do struktury Markdown.",
            stackListTitle: "Lista Stack",
            stackListDesc: "Lista zadań LIFO do notatek deweloperskich i bieżących zadań wykorzystująca znaczniki (stack) / (stack:x) renderowane jako klikalne plakietki. Naciśnięcie Enter wstawia nowy element powyżej (podział w środku wiersza przenosi dalszy tekst w górę); naciśnięcie Enter na pustym elemencie, użycie skrótu lub kliknięcie zwykłej treści poniżej powoduje wyjście z listy. Znaczniki wewnątrz bloków kodu, cytatów, tabel, bloków matematycznych, Mermaid, nagłówków lub objęte kodem śródwierszowym są ignorowane.",
            emojiTitle: "Inteligentne emoji",
            emojiDesc: "Otwórz skrótem Ctrl + E lub przyciskiem emoji po prawej stronie paska narzędzi. Oferuje podpowiedzi kontekstowe na podstawie zaznaczenia lub pobliskiego tekstu, a także wyszukiwanie po słowach kluczowych i przeglądanie kategorii do szybkiego wstawiania.",
            extensionsTitle: "Składnia Markdown i rozszerzenia",
            extensionsDesc: "Wykorzystuje elastyczną warstwę renderującą obsługującą matematykę LaTeX, diagramy Mermaid, tabele, alerty GitHub, przypisy dolne oraz kontrolowane rozszerzenia HTML (kbd, br, sub, sup, ins, del, s, u, mark, details/summary, kontrolowane img oraz lekkie div/span). Nieprawidłowy lub niebezpieczny znacznik pozostaje nienaruszony jako zwykły tekst bez awarii, połykania treści ani zakłócania wzorów i układu dokumentu.",
            exportPrintTitle: "Eksport i drukowanie",
            exportPrintDesc: "Eksporty do PDF i HTML zawsze używają jasnego tła, aby zapewnić spójne udostępnianie i drukowanie (tryb ciemny jest wyłącznie ustawieniem interfejsu). Aby uniknąć niespójnego natywnego drukowania na różnych platformach, FinchMark nie ma wbudowanego okna drukowania; Ctrl/Cmd+P eksportuje bezpośrednio do PDF, dzięki czemu możesz wydrukować dokument z dowolnej przeglądarki PDF.",
            tabsTitle: "Karty i wiele dokumentów",
            tabsDesc: "Otwieraj wiele dokumentów naraz lub przeciągnij pliki, aby je otworzyć. Karty obsługują zaznaczanie wielokrotne, zaznaczanie zakresu oraz zmianę kolejności przeciąganiem, a także monity o konfliktach przy kolizji z modyfikacjami zewnętrznymi, aby zapobiec przypadkowemu nadpisaniu.",
            rtlTitle: "Obsługa tekstu RTL",
            rtlDesc: "Automatycznie wykrywa treści pisane od prawej do lewej (RTL), takie jak arabski, perski i hebrajski, bez konieczności konfiguracji. Każdy akapit, nagłówek, lista, cytat i komórka tabeli niezależnie określa swój kierunek i wyrównuje do prawej, dzięki czemu treści wielojęzyczne w tym samym dokumencie nie zakłócają się nawzajem. Interfejs, menu, okna dialogowe i widok kodu źródłowego zawsze pozostają LTR, a treści maszynowe, takie jak kod, matematyka, diagramy i linki, nie są zniekształcane przez kontekst RTL.",
        },

        // Wprowadzenie do programu
        introductionContent: {
            heroTitle: "Wieloplatformowy edytor Markdown",
            heroSubtitle: "Bogatszy niż Notatnik, prostszy niż Word — w sam raz.",
            whyTitle: "Dlaczego istnieje",
            whyP1: "Obok dojrzałych pakietów biurowych istnieje już wiele świetnych edytorów Markdown — Typora, MarkText, Obsidian i Notion. Każdy ma swoje mocne strony, więc nie ma potrzeby dołączać do wyścigu tylko po to, by stworzyć kolejny „lepszy edytor Markdown”.",
            whyP2: "Ponad dwie dekady po tym, jak John Gruber wprowadził Markdown, stał się on powszechny w dokumentacji technicznej, witrynach, bazach wiedzy i przepływach pracy AI. Mimo to pozostaje jeden problem: dla codziennych użytkowników wciąż ma krzywą uczenia się.",
            whyP3: "**Pogrubienie**, # Nagłówek, > Cytat — te symbole tworzą składnię Markdown, ale wielu osobom potrafią przeszkadzać. Naprawdę brakuje wszechstronnego, łatwego w użyciu edytora zaprojektowanego zarówno dla zwykłych, jak i zaawansowanych użytkowników.",
            whyP4: "Odpowiedź jest prosta: mniej składni, więcej pisania.",
            whyP5: "Dlatego stworzyłem przejrzysty interfejs wizualny, w którym początkujący mogą od razu zacząć pisać. Dla zaawansowanych użytkowników pełne skróty klawiszowe, wpisywanie składni Markdown i tryb źródłowy zapewniają szybkość działania.",
            whyQuote: "Nadrzędnym celem projektowym składni formatowania Markdown jest uczynienie jej możliwie najbardziej czytelną.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark kontynuuje tę wizję — sprawiając, że pisanie w Markdown jest równie proste.",
            featuresTitle: "Najważniejsze funkcje",
            feature1Title: "Bogate doświadczenie edycji",
            feature1Desc: "Pasek narzędzi, pływający pasek zaznaczenia, skróty klawiszowe, inteligentne sugestie emoji, kopiowanie i wklejanie w wielu formatach",
            feature2Title: "Elastyczne tryby edycji",
            feature2Desc: "Widok konspektu, drzewo katalogów, tryb tylko do odczytu, tryb skupienia, tryb maszyny do pisania, tryb edycji źródła",
            feature3Title: "Sprawne zarządzanie kartami",
            feature3Desc: "Wiele kart, otwieranie przez przeciągnięcie, zaznaczanie wielokrotne, zaznaczanie zakresu, zmiana kolejności przeciąganiem",
            feature4Title: "Bezpieczeństwo i odzyskiwanie sesji",
            feature4Desc: "Lokalna pamięć podręczna szyfrowana AES-256-GCM, automatyczne odzyskiwanie po awarii lub zaniku zasilania, monity o konfliktach plików",
            feature5Title: "Formaty obrazów i dokumentów",
            feature5Desc: "Renderowanie obrazów HEIF, AVIF i JXL z podglądem RAW, pakowanie .mdz, eksport do PDF i HTML",
            feature6Title: "Lista Stack",
            feature6Desc: "Lista zadań LIFO do notatek deweloperskich i bieżących zadań",
            author: "Autor: MaleyGoz",
            techStack: "Stos technologiczny: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "Adres URL projektu: ",
        },

        // Sprawdź aktualizacje
        updatesPanel: {
            checkButton: "Sprawdź",
            checkingButton: "Sprawdzanie…",
            retryButton: "Ponów",
            downloadButton: "Pobierz",
            checkingMessage: "Sprawdzanie…",
            upToDateMessage: "Aktualne",
            updateAvailableMessage: "Nowość: {version}",
            checkFailedPrefix: "Błąd",
            openReleasesLink: "Wydania",
        },

        // Prywatność i bezpieczeństwo
        intro: "FinchMark kieruje się filozofią projektowania local-first i privacy-first. Twoje dane pozostają w pełni pod Twoją kontrolą.",
        localTitle: "Pamięć lokalna i szyfrowanie",
        localDesc: "Wszystkie dane w pamięci podręcznej, zawartość kart, stany sesji i ustawienia są przechowywane lokalnie oraz chronione szyfrowaniem AES-256-GCM.",
        telemetryTitle: "Brak telemetrii i śledzenia",
        telemetryDesc: "Nie zbieramy ani nie przesyłamy zawartości plików, nawyków użytkowania ani informacji o urządzeniu. Nie ma telemetrii w tle ani śledzenia zachowań.",
        networkTitle: "Połączenia sieciowe",
        networkDesc: "Poza połączeniem z API GitHub podczas sprawdzania aktualizacji oraz możliwością generowania żądań sieciowych przez zasoby zdalne w dokumencie narzędzie to nie inicjuje aktywnie żadnych innych połączeń sieciowych.",
        sessionTitle: "Odzyskiwanie sesji",
        sessionDesc: "Automatycznie szyfruje i buforuje wszystkie otwarte zwykłe karty małych plików, umożliwiając przywrócenie poprzedniej sesji roboczej po nieoczekiwanym zamknięciu lub przerwaniu pracy systemu.",
    },

    toolbar: {
        toolbarFloating: "Pływający pasek narzędzi",
        toolbarHidden: "Ukryj pasek narzędzi",
        toolbarPinned: "Przypnij u góry",

        // Wpisy grup
        pasteGroup: "Wklej",
        formatGroup: "Formatowanie",
        headingGroup: "Nagłówki",
        listGroup: "Listy",
        taskGroup: "Listy zadań",
        quoteGroup: "Cytaty",
        moreTools: "Więcej",

        // Grupa Wklej
        paste: "Wklej",
        pasteAsPlainText: "Wklej jako zwykły tekst",
        copy: "Kopiuj",
        cut: "Wytnij",

        // Grupa Formatowanie
        bold: "Pogrubienie",
        italic: "Kursywa",
        strikethrough: "Przekreślenie",
        link: "Link",
        inlineCode: "Kod śródwierszowy",
        clearFormatting: "Wyczyść formatowanie",

        // Grupa Nagłówki
        h1: "Nagłówek 1",
        h2: "Nagłówek 2",
        h3: "Nagłówek 3",
        h4: "Nagłówek 4",

        // Grupa Listy
        unorderedList: "Lista punktowana",
        orderedList: "Lista numerowana",

        // Grupa Listy zadań
        taskList: "Lista zadań",
        stackList: "Lista Stack",

        // Przyciski samodzielne
        image: "Obraz",
        table: "Tabela",

        // Grupa Więcej
        blockquote: "Cytat blokowy",
        codeBlock: "Blok kodu",
        inlineMath: "Matematyka śródwierszowa",
        mathBlock: "Blok matematyczny",
        mermaid: "Diagram Mermaid",
        thematicBreak: "Linia pozioma",

        // Emoji
        emojiPanel: "Emoji",
        insertEmoji: "Wstaw {emoji}"
    },

    editor: {
        welcomeTitle: "📝 Witaj w FinchMark",
        readOnlyModeToast: "Tryb tylko do odczytu jest włączony. Edycja jest wyłączona. Aby edytować, kliknij przycisk 🔒 w prawym dolnym rogu.",
        focusModeToast: "Tryb skupienia jest włączony. Aby wyjść, kliknij przycisk 🎯 w prawym dolnym rogu.",
        typewriterModeToast: "Tryb maszyny do pisania jest włączony. Aby wyjść, kliknij przycisk ⌨️ w prawym dolnym rogu.",
        sourceCodeModeToast: "Tryb kodu źródłowego jest włączony. Aby wyjść, kliknij przycisk </> w prawym dolnym rogu.",

        // Alerty
        note: "Uwaga",
        tip: "Wskazówka",
        important: "Ważne",
        caution: "Ostrożnie",
        warning: "Ostrzeżenie",

        // Szukaj
        find: "Znajdź",
        replace: "Zamień",
        replaceAll: "Zamień wszystko",
        next: "Następne dopasowanie",
        previous: "Poprzednie dopasowanie",
        matchCase: "Uwzględnij wielkość liter",
        matchWholeWord: "Tylko całe wyrazy",
        useRegularExpression: "Użyj wyrażenia regularnego",
        close: "Zamknij",
        toggleReplace: "Przełącz zamianę",
        noResults: "Brak wyników",
        searchResults: "Wyniki dopasowania: ",

        // Menu kontekstowe
        contextMenuUndo: "Cofnij",
        contextMenuRedo: "Ponów",
        contextMenuCut: "Wytnij",
        contextMenuCopy: "Kopiuj",
        contextMenuPaste: "Wklej",
        contextMenuPasteAsPlainText: "Wklej jako zwykły tekst",
        contextMenuDelete: "Usuń",
        contextMenuSelectAll: "Zaznacz wszystko",

        // Tabela
        tableGroupInsert: "Wstaw",
        tableGroupMove: "Przenieś",
        tableGroupDelete: "Usuń",
        tableAlignLeft: "Wyrównaj do lewej",
        tableAlignCenter: "Wyśrodkuj",
        tableAlignRight: "Wyrównaj do prawej",
        tableInsertRowAbove: "Wstaw wiersz powyżej",
        tableInsertRowBelow: "Wstaw wiersz poniżej",
        tableInsertColumnLeft: "Wstaw kolumnę po lewej",
        tableInsertColumnRight: "Wstaw kolumnę po prawej",
        tableMoveRowUp: "Przenieś wiersz w górę",
        tableMoveRowDown: "Przenieś wiersz w dół",
        tableMoveColumnLeft: "Przenieś kolumnę w lewo",
        tableMoveColumnRight: "Przenieś kolumnę w prawo",
        tableDeleteRow: "Usuń wiersz",
        tableDeleteColumn: "Usuń kolumnę",
        tableDeleteTable: "Usuń tabelę",

        // Inne
        inlineMathEmptyState: "Wzór LaTeX",
        mathBlockEmptyState: "Kliknij, aby edytować wzór LaTeX",
        inputLatex: "Wpisz wzór LaTeX",
        mermaidEmptyState: "Kliknij, aby edytować diagram Mermaid",
        inputMermaid: "Wpisz kod diagramu Mermaid",
        imageCompatibilityRiskHover: "{ext} może wykazywać różnice w zgodności w niektórych systemach lub widokach i nie renderować się prawidłowo",
        imageRawLargeFileHover: "{ext} to plik RAW z aparatu (duży plik), który może ładować się lub wyświetlać podgląd powoli; rozważ konwersję do JPG/PNG/WebP lub zachowanie szerokości do {maxWidth}px",
        imageLargeFileHover: "Rozmiar obrazu to ok. {size} (≥ 50 MB); ładowanie lub przewijanie może być wolniejsze",
        imageCaption: "Podpis",
        imagePlaceholder: "Dodaj podpis…",
        convertLinkToImage: "Konwertuj na obraz",
        imageRenderFailed: "Nie można wyświetlić obrazu {ext}. Skonwertuj go do JPG i wstaw ponownie.",
        specialImageMenu: {
            convertToJpg: "Konwertuj na JPG",
            convertToPng: "Konwertuj na PNG",
            compressImage: "Kompresuj obraz",
            convertAllFailed: "Konwertuj wszystkie nieudane obrazy",
            compressAll: "Kompresuj wszystkie obrazy",
        },
        specialImageSavedToast: "Zapisano {fileName} i zaktualizowano link (zachowano oryginał)",
        specialImageNeedSavedDocToast: "Zapisz dokument przed konwersją lub kompresją obrazów",
        specialImageActionFailedToast: "Konwersja lub kompresja obrazu nie powiodła się; zachowano oryginał",
        specialImageBatchSummaryToast: "Gotowe: {converted} przekonwertowano, {skipped} pominięto, {failed} nieudanych",

        copied: "Skopiowano",
        copy: "Kopiuj",

        // URL
        displayText: "Wyświetlany tekst",
        URL: "URL",
    },

    modal: {
        okBtn: "OK",
        cancelBtn: "Anuluj",
        shortcutHint: " + Enter, aby potwierdzić",
        syntaxError: "Błąd składni, sprawdź i spróbuj ponownie"
    },

    document: {
        closeUnsavedTitle: "Zapisać zmiany w {name} przed zamknięciem?",
        closeMissingTitle: "Oryginalny plik {name} już nie istnieje. Czy chcesz zapisać go jako nowy plik przed zamknięciem?",
        saveBtn: "Zapisz",
        discardBtn: "Odrzuć",

        externalModifiedTitle: "{name} został zmodyfikowany zewnętrznie. Wczytać ponownie z dysku?",
        externalModifiedDesc: "Bieżący dokument zawiera niezapisane zmiany. Ponowne wczytanie nadpisze zmiany w pamięci.",
        reloadBtn: "Wczytaj ponownie",
        keepCurrentBtn: "Zachowaj bieżący",
        conflictTooltip: "Zmodyfikowano zewnętrznie na dysku",

        saveFailedTitle: "Nie udało się zapisać {name}. Zapisać jako?",
        saveAsBtn: "Zapisz jako",
        missingTooltip: "Brak oryginalnego pliku lub nie znaleziono katalogu",

        openFailedTitle: "Nie udało się otworzyć {name}"
    },

    statusBar: {
        // Etykiety paska bocznego
        editor: "Tryb edytora",
        editorDescription: "Edytuj dokumenty Markdown",
        notebook: "Tryb notatnika",
        notebookDescription: "Organizuj i zarządzaj notatkami",
        outline: "Konspekt",
        folder: "Bieżący folder",

        // Licznik słów / statystyki
        wordCountTitle: "Liczba słów",
        char: "znak",
        chars: "znaki",
        word: "słowo",
        words: "słowa",
        block: "blok",
        blocks: "bloki",
        line: "wiersz",
        lines: "wiersze",
        hour: "godzina",
        hours: "godziny",
        minute: "minuta",
        minutes: "minuty",
        readingTime: "Szacowany czas czytania",
        saved: "Zapisano",
        unsaved: "Niezapisane",
        createdAt: "Utworzono",
        modifiedAt: "Zmodyfikowano",
        notSaved: "Jeszcze nie zapisano",

        // Teksty przełączania trybów
        editMode: "Tryb edycji",
        readOnlyMode: "Tylko do odczytu",
        focusMode: "Tryb skupienia",
        typewriterMode: "Tryb maszyny do pisania",
        sourceMode: "Kod źródłowy",
        exitSourceMode: "Opuść widok źródła",

        // Teksty podpowiedzi
        tooltipLock: "Zablokuj dokument (tylko do odczytu)\nZapobiega przypadkowym zmianom podczas bezpiecznego czytania.",
        tooltipUnlock: "Odblokuj dokument (do edycji)\nPrzywraca dokument do stanu umożliwiającego edycję.",
        tooltipFocusMode: "Tryb skupienia\nPrzyciemnia otaczający tekst i wyróżnia bieżący akapit.",
        tooltipTypewriterMode: "Tryb maszyny do pisania\nUtrzymuje bieżący wiersz pisania wyśrodkowany w pionie na ekranie.",
        tooltipSourceEnter: "Tryb kodu źródłowego\nWyświetlaj i edytuj bezpośrednio surową składnię Markdown.",
        tooltipSourceExit: "Opuść tryb źródłowy\nKliknij, aby wrócić do widoku tekstu sformatowanego.",
        tooltipWordCount: "Liczba słów"
    },
    sidebar: {
        outline: "Konspekt",
        recent: "Ostatnie",
        folder: "Folder",
        parentDirectory: "Katalog nadrzędny",
        emptyOutline: "Brak konspektu",
        noFolder: "Niezapisane",
    },

    emoji: {
        ui: {
            searchPlaceholder: "Szukaj emoji",
            recommended: "Polecane",
            recently: "Ostatnio używane",
            noResults: "Brak pasujących emoji",
            role: "Rola",
        },
        role: {
            default: "Ogólne",
            technical: "Technologia i inżynieria",
            business: "Biznes i zarządzanie",
            marketing: "Marketing i komunikacja",
            education: "Edukacja i badania",
            medical: "Medycyna i ochrona zdrowia",
        },
        roleDescription: {
            default: "Do codziennych notatek, dzienników, list i ogólnej pracy",
            technical: "Dla programistów, inżynierów, specjalistów IT i badaczy technicznych",
            business: "Dla kierowników projektów, liderów biznesu, administracji, HR, finansów i prawników",
            marketing: "Dla marketingu, sprzedaży, strategii marki, twórców treści i projektantów",
            education: "Dla uczniów, nauczycieli, trenerów, badaczy akademickich i pracowników wiedzy",
            medical: "Dla lekarzy, pielęgniarek, farmaceutów, badaczy medycznych i personelu medycznego",
        },
        category: {
            status: "Status i alerty",

            default: {
                documents: "Dokumenty i organizacja",
                tasks: "Zadania i postępy",
                schedule: "Czas i harmonogram",
                communication: "Komunikacja i współpraca",
                daily: "Życie codzienne",
                nature: "Przyroda i podróże",
                creativity: "Kreatywność i hobby",
            },
            technical: {
                development: "Rozwój i kodowanie",
                devices: "Systemy i urządzenia",
                engineering: "Inżynieria i budownictwo",
                debugging: "Debugowanie i rozwiązywanie problemów",
                network: "Sieć i łączność",
                security: "Bezpieczeństwo i uprawnienia",
                release: "Wersje i wydania",
            },
            business: {
                projects: "Projekty i cele",
                meetings: "Spotkania i planowanie",
                documents: "Dokumenty i przepływy pracy",
                finance: "Finanse i budżet",
                compliance: "Umowy i zgodność",
                team: "Zespoły i zasoby ludzkie",
                operations: "Operacje i logistyka",
            },
            marketing: {
                branding: "Wizerunek i komunikacja",
                design: "Kreatywność i design",
                content: "Treści i pisanie",
                promotion: "Marketing i promocja",
                sales: "Klienci i sprzedaż",
                analytics: "Analityka i wzrost",
                media: "Fotografia i media",
            },
            education: {
                learning: "Nauka i kursy",
                teaching: "Nauczanie i sale lekcyjne",
                knowledge: "Wiedza i notatki",
                research: "Badania i eksperymenty",
                science: "Matematyka i nauka",
                achievements: "Osiągnięcia i ocena",
                thinking: "Myślenie i odkrywanie",
            },
            medical: {
                diagnosis: "Diagnostyka i objawy",
                treatment: "Opieka medyczna i leczenie",
                medication: "Leki i recepty",
                anatomy: "Ciało ludzkie i anatomia",
                examination: "Badania i wskaźniki zdrowia",
                wellness: "Zdrowie i dobrostan",
                protection: "Badania medyczne i ochrona",
            },
        },
    },

    export: {
        exportHtmlSuccess: "Wyeksportowano HTML",
        exportHtmlError: "Nie udało się wyeksportować HTML",
        exportHtmlNoDoc: "Brak otwartego dokumentu",
        exportHtmlEditorNotReady: "Edytor nie jest gotowy — nie można wyeksportować",
        exportHtmlPartialImageFailed: "Wyeksportowano, ale nie udało się skopiować {count} obrazów",
        exportHtmlDefaultTitle: "Dokument bez tytułu",
        exportPDFSuccess: "Wyeksportowano PDF",
        exportPDFError: "Nie udało się wyeksportować PDF",
    },

    notebook: {
        collapseSidebar: "Zwiń pasek boczny",
        expandSidebar: "Rozwiń pasek boczny",
        newSection: "Nowa sekcja",
        newSectionGroup: "Nowa grupa sekcji",
        newNotebook: "Nowy notatnik",
        openNotebook: "Otwórz notatnik",
        newPage: "Nowa strona",
        sortNone: "Brak",
        sortAlphabetical: "Alfabetycznie",
        sortCreatedAt: "Data utworzenia",
        sortUpdatedAt: "Data modyfikacji",
    }
}
// src/locales/fr.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "Menu",
        save: "Enregistrer",
        undo: "Annuler",
        redo: "Rétablir",
        search: "Rechercher",
        newTab: "Nouvel onglet",
        newTabName: "Sans titre",
        closeTab: "Fermer l'onglet",
        closeOtherTabs: "Fermer les autres onglets",
        closeTabsToRight: "Fermer les onglets à droite",
        closeAllTabs: "Fermer tous les onglets",
        restoreClosedTab: "Rouvrir l'onglet fermé",
        openContainingFolder: "Ouvrir l'emplacement du fichier",
        rename: "Renommer",
        quickActionsTitle: "Afficher les actions rapides",
    },
    menu: {
        new: "Nouveau",
        open: "Ouvrir",
        recent: "Récents",
        save: "Enregistrer",
        saveAs: "Enregistrer sous",
        exportPdf: "Exporter en PDF",
        exportHtml: "Exporter en HTML",
        settings: "Paramètres",
        help: "Aide",
        about: "À propos de FinchMark",

        // Récents
        recentEmpty: "Aucun fichier récent",
        recordHistory: "Enregistrer l'historique",
        clearHistory: "Effacer l'historique",

        macOSMenu: {
            file: "Fichier",
            edit: "Édition",
            window: "Fenêtre",
            minimize: "Réduire",
            zoom: "Zoom",
            closeWindow: "Fermer la fenêtre",
            hide: "Masquer",
            hideOthers: "Masquer les autres",
            showAll: "Tout afficher",
            quit: "Quitter",
        },
    },

    settings: {
        // Groupes de navigation
        groupSettings: "Paramètres",
        groupHelp: "Aide",
        groupAbout: "À propos de FinchMark",

        // Paramètres
        language: "Langue",
        appearance: "Apparence",
        topbar: "Barre supérieure",
        toolbar: "Barre d'outils",

        // Aide
        shortcuts: "Raccourcis clavier",
        guide: "Guide des fonctionnalités",

        // À propos
        introduction: "Présentation",
        privacy: "Confidentialité et sécurité",
        licenses: "Licences",
        updates: "Rechercher des mises à jour",

        // Apparence
        light: "Clair",
        dark: "Sombre",
        system: "Système",
        editorBackground: "Arrière-plan de l'éditeur",
        customColors: "Couleurs personnalisées",
        markdownBackground: "Zone du document",
        canvasBackground: "Zone du canevas",
        resetAppearance: "Réinitialiser par défaut",
        presets: {
            classic: "Papier classique",
            warm: "Lecture chaude",
            minimal: "Minimaliste sans couture",
            cool: "Gris bleu froid",
            graphite: "Graphite classique",
            midnight: "Bleu nuit",
            warmDark: "Charbon chaud",
            immersive: "Sombre immersif",
        },

        // Raccourcis
        shortcutsPanel: {
            categoryFileAndTabs: "Fichiers et onglets",
            categoryView: "Affichage",
            categoryGeneralEdit: "Édition générale",
            categoryTextFormat: "Mise en forme du texte",
            categoryInsertElements: "Insertion d'éléments",
            categoryTable: "Opérations sur les tableaux",
            categoryOther: "Autres",
            switchNextTab: "Passer à l'onglet suivant",
            headings: "Titres H1 / H2 / H3 / H4",
            tableHint: "Actif lorsque le curseur est dans un tableau",
            quitApp: "Quitter l'application",
            closeOverlay: "Fermer la recherche / le menu / la fenêtre d'édition",
        },

        // Guide des fonctionnalités
        guidePanel: {
            title: "Guide des fonctionnalités",
            subtitle: "Un aperçu rapide des workflows clés, des stratégies de format et des extensions de FinchMark.",
            dualModeTitle: "Édition double mode",
            dualModeDesc: "Basculez sans interruption entre le mode visuel (WYSIWYG) et le mode code source via les raccourcis ou le bouton </> dans la barre inférieure. L'interface visuelle masque tous les symboles de syntaxe Markdown — même sur la ligne active — tout en permettant aux utilisateurs expérimentés de saisir la syntaxe Markdown pour un rendu instantané ou d'utiliser la barre d'outils et les raccourcis. Le mode source offre un contrôle complet du texte.",
            formatsTitle: "Formats .md et .mdz",
            formatsDesc: "Dans FinchMark, .mdz utilise une définition regroupée du document et de ses ressources : essentiellement une archive ZIP contenant le fichier .md et son dossier d'images voisin « document-name.assets », ouvrable avec n'importe quel outil d'archive. L'enregistrement suit le contenu : les documents sans images utilisent .md par défaut, tandis que les documents sans nom contenant des images utilisent .mdz par défaut (vous pouvez aussi passer manuellement à .md).",
            imagesTitle: "Images",
            imagesDesc: "Insérez des images par glisser-déposer, via le bouton de la barre d'outils, les raccourcis clavier ou un collage direct depuis le presse-papiers. Outre le rendu natif des formats standards, AVIF, HEIF/HEIC et JXL sont pris en charge (décodage natif en priorité avec mise en cache automatique par transcodage en cas de repli), ainsi que l'aperçu et la conversion des fichiers volumineux de certains formats RAW d'appareil photo.\n\nEn mode .md, les dossiers d'images existants (comme dans un README GitHub) sont réutilisés ; sinon, les images sont enregistrées par défaut dans un dossier voisin « document-name.assets ». La conversion et la compression conservent les originaux, n'écrasent jamais les ressources existantes, renomment automatiquement les doublons et isolent les erreurs afin qu'une image défectueuse ne bloque jamais le document.",
            clipboardTitle: "Copier-coller",
            clipboardDesc: "La copie écrit simultanément text/plain, text/html et text/markdown afin que l'application cible choisisse ce dont elle a besoin : les cibles en texte brut (Bloc-notes, zones de discussion) suppriment les marques de mise en forme superflues tout en conservant les listes, cases à cocher, citations, blocs de code et liens d'images ; les éditeurs riches (Word, Notion) conservent la mise en forme sémantique. Le collage est tout aussi compatible : le contenu copié depuis d'autres éditeurs ou navigateurs, ou collé directement comme source Markdown, conserve sa mise en forme ou est converti en structure Markdown.",
            stackListTitle: "Liste Stack",
            stackListDesc: "Une liste de tâches LIFO pour les notes de développement et les tâches en cours utilisant des marqueurs (stack) / (stack:x) rendus sous forme de badges cliquables. Appuyer sur Entrée insère un nouvel élément au-dessus (scinder en milieu de ligne fait remonter le texte suivant) ; appuyer sur Entrée sur un élément vide, utiliser le raccourci ou cliquer sur un contenu normal en dessous quitte la liste. Les marqueurs situés dans des blocs de code, citations, tableaux, blocs mathématiques, Mermaid, titres ou entourés de code en ligne sont ignorés.",
            emojiTitle: "Émojis intelligents",
            emojiDesc: "Ouvrez avec Ctrl + E ou le bouton Émoji à droite de la barre d'outils. Propose des suggestions contextuelles selon votre sélection ou le texte voisin, ainsi qu'une recherche par mots-clés et une navigation par catégories pour une insertion rapide.",
            extensionsTitle: "Syntaxe Markdown et extensions",
            extensionsDesc: "Utilise une couche de rendu permissive prenant en charge les formules mathématiques LaTeX, les diagrammes Mermaid, les tableaux, les alertes GitHub, les notes de bas de page et les extensions HTML contrôlées (kbd, br, sub, sup, ins, del, s, u, mark, details/summary, img contrôlé et div/span légers). Le balisage invalide ou non sécurisé reste intact en texte brut sans planter, absorber du contenu ni perturber les formules ou la mise en page du document.",
            exportPrintTitle: "Exportation et impression",
            exportPrintDesc: "Les exports PDF et HTML utilisent toujours un arrière-plan clair pour garantir un partage et une impression cohérents (le mode sombre est strictement un paramètre d'interface). Pour éviter des impressions natives incohérentes selon les plateformes, FinchMark n'a pas de boîte de dialogue d'impression intégrée ; Ctrl/Cmd+P exporte directement en PDF afin que vous puissiez imprimer depuis n'importe quelle visionneuse PDF.",
            tabsTitle: "Onglets et multi-documents",
            tabsDesc: "Ouvrez plusieurs documents à la fois ou glissez-y des fichiers pour les ouvrir. Les onglets prennent en charge la sélection multiple, la sélection par plage et la réorganisation par glisser-déposer, avec des invites de conflit en cas de collision avec des modifications externes afin d'éviter les écrasements accidentels.",
            rtlTitle: "Prise en charge du texte RTL",
            rtlDesc: "Détecte automatiquement le contenu de droite à gauche (RTL) tel que l'arabe, le persan et l'hébreu, sans configuration requise. Chaque paragraphe, titre, liste, citation et cellule de tableau détermine son sens indépendamment et s'aligne à droite, de sorte que les contenus multilingues d'un même document n'interfèrent pas entre eux. L'interface, les menus, les boîtes de dialogue et la vue code source restent toujours en LTR, et le contenu machine tel que le code, les maths, les diagrammes et les liens n'est pas déformé par le contexte RTL.",
        },

        // Présentation du logiciel
        introductionContent: {
            heroTitle: "Éditeur Markdown multiplateforme",
            heroSubtitle: "Plus riche que le Bloc-notes, plus simple que Word — juste ce qu'il faut.",
            whyTitle: "Pourquoi il existe",
            whyP1: "Il existe déjà de nombreux excellents éditeurs Markdown — Typora, MarkText, Obsidian et Notion — aux côtés de suites bureautiques matures. Chacun a ses forces, il est donc inutile d'entrer dans la course simplement pour créer un « meilleur éditeur Markdown » de plus.",
            whyP2: "Plus de deux décennies après l'introduction de Markdown par John Gruber, il est largement utilisé dans la documentation technique, les sites web, les bases de connaissances et les workflows IA. Pourtant, un problème demeure : il conserve une courbe d'apprentissage pour les utilisateurs quotidiens.",
            whyP3: "**Gras**, # Titre, > Citation — ces symboles forment la syntaxe de Markdown, mais ils peuvent aussi gêner bien des personnes. Ce qui manque vraiment, c'est un éditeur polyvalent et facile à utiliser conçu aussi bien pour l'usage courant que pour les utilisateurs avancés.",
            whyP4: "La réponse est simple : moins de syntaxe, plus d'écriture.",
            whyP5: "J'ai donc conçu une interface visuelle épurée où les débutants peuvent commencer à écrire immédiatement. Pour les utilisateurs avancés, les raccourcis clavier complets, la saisie de la syntaxe Markdown et le mode source gardent tout rapide.",
            whyQuote: "L'objectif de conception primordial de la syntaxe de formatage Markdown est de la rendre aussi lisible que possible.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark perpétue cette vision — pour rendre Markdown tout aussi facile à écrire.",
            featuresTitle: "Fonctionnalités clés",
            feature1Title: "Expérience d'édition riche",
            feature1Desc: "Barre d'outils, barre de sélection flottante, raccourcis clavier, suggestions d'émojis intelligentes, copier-coller multi-formats",
            feature2Title: "Modes d'édition flexibles",
            feature2Desc: "Vue plan, arborescence des dossiers, mode lecture seule, mode concentration, mode machine à écrire, mode code source",
            feature3Title: "Gestion efficace des onglets",
            feature3Desc: "Onglets multiples, glisser-déposer pour ouvrir, sélection multiple, sélection par plage, réorganisation par glisser-déposer",
            feature4Title: "Sécurité et récupération de session",
            feature4Desc: "Cache local chiffré AES-256-GCM, récupération automatique après plantage ou coupure de courant, invites de conflit de fichiers",
            feature5Title: "Formats d'image et de document",
            feature5Desc: "Rendu d'images HEIF, AVIF et JXL avec aperçu RAW, empaquetage .mdz, export PDF et HTML",
            feature6Title: "Liste Stack",
            feature6Desc: "Liste de tâches LIFO pour les notes de développement et les tâches en cours",
            author: "Développeur : MaleyGoz",
            techStack: "Stack technique : TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "URL du projet : ",
        },

        // Rechercher des mises à jour
        updatesPanel: {
            checkButton: "Vérifier",
            checkingButton: "Vérification…",
            retryButton: "Réessayer",
            downloadButton: "Télécharger",
            checkingMessage: "Vérification…",
            upToDateMessage: "À jour",
            updateAvailableMessage: "Nouveau : {version}",
            checkFailedPrefix: "Échec",
            openReleasesLink: "Versions",
        },

        // Confidentialité et sécurité
        intro: "FinchMark adhère à une philosophie de conception local-first et privacy-first. Vos données restent entièrement sous votre contrôle.",
        localTitle: "Stockage local et chiffrement",
        localDesc: "Toutes les données en cache, le contenu des onglets, l'état des sessions et les paramètres sont stockés localement et protégés par un chiffrement AES-256-GCM.",
        telemetryTitle: "Aucune télémétrie ni suivi",
        telemetryDesc: "Nous ne collectons ni ne téléversons le contenu de vos fichiers, vos habitudes d'utilisation ou les informations de votre appareil. Il n'y a aucune télémétrie en arrière-plan ni suivi comportemental.",
        networkTitle: "Connexions réseau",
        networkDesc: "À l'exception de la connexion à l'API GitHub lors de la vérification des mises à jour, et de la possibilité que des ressources distantes dans le document génèrent des requêtes réseau, cet outil n'initiera activement aucune autre requête réseau.",
        sessionTitle: "Récupération de session",
        sessionDesc: "Chiffre et met automatiquement en cache tous les onglets de petits fichiers réguliers ouverts, vous permettant de restaurer votre session de travail précédente après une fermeture inattendue ou une interruption système.",
    },

    toolbar: {
        toolbarFloating: "Barre d'outils flottante",
        toolbarHidden: "Masquer la barre d'outils",
        toolbarPinned: "Épingler en haut",

        // Entrées de groupe
        pasteGroup: "Coller",
        formatGroup: "Mise en forme",
        headingGroup: "Titres",
        listGroup: "Listes",
        taskGroup: "Listes de tâches",
        quoteGroup: "Citations",
        moreTools: "Plus",

        // Groupe Coller
        paste: "Coller",
        pasteAsPlainText: "Coller en texte brut",
        copy: "Copier",
        cut: "Couper",

        // Groupe Mise en forme
        bold: "Gras",
        italic: "Italique",
        strikethrough: "Barré",
        link: "Lien",
        inlineCode: "Code en ligne",
        clearFormatting: "Effacer la mise en forme",

        // Groupe Titres
        h1: "Titre 1",
        h2: "Titre 2",
        h3: "Titre 3",
        h4: "Titre 4",

        // Groupe Listes
        unorderedList: "Liste à puces",
        orderedList: "Liste numérotée",

        // Groupe Listes de tâches
        taskList: "Liste de tâches",
        stackList: "Liste Stack",

        // Boutons indépendants
        image: "Image",
        table: "Tableau",

        // Groupe Plus
        blockquote: "Bloc de citation",
        codeBlock: "Bloc de code",
        inlineMath: "Maths en ligne",
        mathBlock: "Bloc mathématique",
        mermaid: "Diagramme Mermaid",
        thematicBreak: "Ligne horizontale",

        // Émoji
        emojiPanel: "Émoji",
        insertEmoji: "Insérer {emoji}"
    },

    editor: {
        welcomeTitle: "📝 Bienvenue dans FinchMark",
        readOnlyModeToast: "Le mode lecture seule est activé. La modification est désactivée. Pour modifier, cliquez sur le bouton 🔒 dans le coin inférieur droit.",
        focusModeToast: "Le mode concentration est activé. Pour quitter, cliquez sur le bouton 🎯 dans le coin inférieur droit.",
        typewriterModeToast: "Le mode machine à écrire est activé. Pour quitter, cliquez sur le bouton ⌨️ dans le coin inférieur droit.",
        sourceCodeModeToast: "Le mode code source est activé. Pour quitter, cliquez sur le bouton </> dans le coin inférieur droit.",

        // Alertes
        note: "Note",
        tip: "Astuce",
        important: "Important",
        caution: "Attention",
        warning: "Avertissement",

        // Rechercher
        find: "Rechercher",
        replace: "Remplacer",
        replaceAll: "Tout remplacer",
        next: "Occurrence suivante",
        previous: "Occurrence précédente",
        matchCase: "Respecter la casse",
        matchWholeWord: "Mot entier",
        useRegularExpression: "Utiliser une expression régulière",
        close: "Fermer",
        toggleReplace: "Activer/désactiver le remplacement",
        noResults: "Aucun résultat",
        searchResults: "Résultats correspondants : ",

        // Menu contextuel
        contextMenuUndo: "Annuler",
        contextMenuRedo: "Rétablir",
        contextMenuCut: "Couper",
        contextMenuCopy: "Copier",
        contextMenuPaste: "Coller",
        contextMenuPasteAsPlainText: "Coller en texte brut",
        contextMenuDelete: "Supprimer",
        contextMenuSelectAll: "Tout sélectionner",

        // Tableau
        tableGroupInsert: "Insérer",
        tableGroupMove: "Déplacer",
        tableGroupDelete: "Supprimer",
        tableAlignLeft: "Aligner à gauche",
        tableAlignCenter: "Centrer",
        tableAlignRight: "Aligner à droite",
        tableInsertRowAbove: "Insérer une ligne au-dessus",
        tableInsertRowBelow: "Insérer une ligne en dessous",
        tableInsertColumnLeft: "Insérer une colonne à gauche",
        tableInsertColumnRight: "Insérer une colonne à droite",
        tableMoveRowUp: "Déplacer la ligne vers le haut",
        tableMoveRowDown: "Déplacer la ligne vers le bas",
        tableMoveColumnLeft: "Déplacer la colonne vers la gauche",
        tableMoveColumnRight: "Déplacer la colonne vers la droite",
        tableDeleteRow: "Supprimer la ligne",
        tableDeleteColumn: "Supprimer la colonne",
        tableDeleteTable: "Supprimer le tableau",

        // Autres
        inlineMathEmptyState: "Formule LaTeX",
        mathBlockEmptyState: "Cliquer pour modifier la formule LaTeX",
        inputLatex: "Saisir une formule LaTeX",
        mermaidEmptyState: "Cliquer pour modifier le diagramme Mermaid",
        inputMermaid: "Saisir le code du diagramme Mermaid",
        imageCompatibilityRiskHover: "{ext} peut présenter des différences de compatibilité sur certains systèmes ou vues et ne pas s'afficher correctement",
        imageRawLargeFileHover: "{ext} est un fichier RAW d'appareil photo (fichier volumineux) dont le chargement ou l'aperçu peut être lent ; envisagez de le convertir en JPG/PNG/WebP ou de conserver une largeur inférieure ou égale à {maxWidth}px",
        imageLargeFileHover: "La taille de l'image est d'environ {size} (≥ 50 Mo) ; le chargement ou le défilement peut être plus lent",
        imageCaption: "Légende",
        imagePlaceholder: "Ajouter une légende…",
        convertLinkToImage: "Convertir en image",
        imageRenderFailed: "Impossible d'afficher l'image {ext}. Veuillez la convertir en JPG et l'insérer à nouveau.",
        specialImageMenu: {
            convertToJpg: "Convertir en JPG",
            convertToPng: "Convertir en PNG",
            compressImage: "Compresser l'image",
            convertAllFailed: "Convertir toutes les images en échec",
            compressAll: "Compresser toutes les images",
        },
        specialImageSavedToast: "{fileName} enregistré et lien mis à jour (original conservé)",
        specialImageNeedSavedDocToast: "Veuillez enregistrer le document avant de convertir ou de compresser des images",
        specialImageActionFailedToast: "La conversion ou la compression de l'image a échoué ; l'original a été conservé",
        specialImageBatchSummaryToast: "Terminé : {converted} converties, {skipped} ignorées, {failed} en échec",

        copied: "Copié",
        copy: "Copier",

        // URL
        displayText: "Texte affiché",
        URL: "URL",
    },

    modal: {
        okBtn: "OK",
        cancelBtn: "Annuler",
        shortcutHint: " + Entrée pour confirmer",
        syntaxError: "Erreur de syntaxe, veuillez vérifier et réessayer"
    },

    document: {
        closeUnsavedTitle: "Enregistrer les modifications apportées à {name} avant de fermer ?",
        closeMissingTitle: "Le fichier d'origine {name} n'existe plus. Souhaitez-vous l'enregistrer sous un nouveau fichier avant de fermer ?",
        saveBtn: "Enregistrer",
        discardBtn: "Ignorer",

        externalModifiedTitle: "{name} a été modifié en externe. Recharger depuis le disque ?",
        externalModifiedDesc: "Le document actuel contient des modifications non enregistrées. Le rechargement écrasera les modifications en mémoire.",
        reloadBtn: "Recharger",
        keepCurrentBtn: "Conserver la version actuelle",
        conflictTooltip: "Modifié en externe sur le disque",

        saveFailedTitle: "Échec de l'enregistrement de {name}. Enregistrer sous ?",
        saveAsBtn: "Enregistrer sous",
        missingTooltip: "Fichier d'origine manquant ou dossier introuvable",

        openFailedTitle: "Échec de l'ouverture de {name}"
    },

    statusBar: {
        // Info-bulles de la barre latérale
        editor: "Mode éditeur",
        editorDescription: "Modifier des documents Markdown",
        notebook: "Mode carnet",
        notebookDescription: "Organiser et gérer les notes",
        outline: "Plan",
        folder: "Dossier actuel",

        // Comptage de mots / statistiques
        wordCountTitle: "Nombre de mots",
        char: "caractère",
        chars: "caractères",
        word: "mot",
        words: "mots",
        block: "bloc",
        blocks: "blocs",
        line: "ligne",
        lines: "lignes",
        hour: "heure",
        hours: "heures",
        minute: "minute",
        minutes: "minutes",
        readingTime: "Temps de lecture estimé",
        saved: "Enregistré",
        unsaved: "Non enregistré",
        createdAt: "Créé",
        modifiedAt: "Modifié",
        notSaved: "Pas encore enregistré",

        // Libellés de changement de mode
        editMode: "Mode édition",
        readOnlyMode: "Lecture seule",
        focusMode: "Mode concentration",
        typewriterMode: "Mode machine à écrire",
        sourceMode: "Code source",
        exitSourceMode: "Quitter la vue source",

        // Info-bulles
        tooltipLock: "Verrouiller le document (lecture seule)\nEmpêche les modifications accidentelles pour une lecture sûre.",
        tooltipUnlock: "Déverrouiller le document (modifiable)\nRétablit l'état modifiable du document.",
        tooltipFocusMode: "Mode concentration\nAtténue le texte environnant et met en évidence le paragraphe actuel.",
        tooltipTypewriterMode: "Mode machine à écrire\nMaintient la ligne de saisie actuelle centrée verticalement à l'écran.",
        tooltipSourceEnter: "Mode code source\nAfficher et modifier directement la syntaxe Markdown brute.",
        tooltipSourceExit: "Quitter le mode source\nCliquez pour revenir à la vue texte enrichi.",
        tooltipWordCount: "Nombre de mots"
    },
    sidebar: {
        outline: "Plan",
        recent: "Récents",
        folder: "Dossier",
        parentDirectory: "Dossier parent",
        emptyOutline: "Aucun plan",
        noFolder: "Non enregistré",
    },

    emoji: {
        ui: {
            searchPlaceholder: "Rechercher un émoji",
            recommended: "Recommandés",
            recently: "Récents",
            noResults: "Aucun émoji correspondant",
            role: "Rôle",
        },
        role: {
            default: "Général",
            technical: "Technologie et ingénierie",
            business: "Entreprise et gestion",
            marketing: "Marketing et communication",
            education: "Éducation et recherche",
            medical: "Médecine et santé",
        },
        roleDescription: {
            default: "Pour les notes quotidiennes, journaux personnels, listes et travail général",
            technical: "Pour les développeurs, ingénieurs, professionnels de l'informatique et chercheurs techniques",
            business: "Pour les chefs de projet, dirigeants, administrateurs, RH, finance et juristes",
            marketing: "Pour le marketing, la vente, la stratégie de marque, les créateurs de contenu et les designers",
            education: "Pour les étudiants, enseignants, formateurs, chercheurs universitaires et travailleurs du savoir",
            medical: "Pour les médecins, infirmiers, pharmaciens, chercheurs médicaux et professionnels de santé",
        },
        category: {
            status: "État et alertes",

            default: {
                documents: "Documents et organisation",
                tasks: "Tâches et progression",
                schedule: "Temps et planning",
                communication: "Communication et collaboration",
                daily: "Vie quotidienne",
                nature: "Nature et voyages",
                creativity: "Créativité et loisirs",
            },
            technical: {
                development: "Développement et code",
                devices: "Systèmes et appareils",
                engineering: "Ingénierie et construction",
                debugging: "Débogage et dépannage",
                network: "Réseau et connectivité",
                security: "Sécurité et permissions",
                release: "Versions et publications",
            },
            business: {
                projects: "Projets et objectifs",
                meetings: "Réunions et planification",
                documents: "Documents et workflows",
                finance: "Finance et budget",
                compliance: "Contrats et conformité",
                team: "Équipes et ressources humaines",
                operations: "Opérations et logistique",
            },
            marketing: {
                branding: "Image de marque et communication",
                design: "Créativité et design",
                content: "Contenu et rédaction",
                promotion: "Marketing et promotion",
                sales: "Clients et ventes",
                analytics: "Analytique et croissance",
                media: "Photographie et médias",
            },
            education: {
                learning: "Apprentissage et cours",
                teaching: "Enseignement et salles de classe",
                knowledge: "Connaissances et notes",
                research: "Recherche et expériences",
                science: "Mathématiques et sciences",
                achievements: "Réussites et évaluation",
                thinking: "Réflexion et exploration",
            },
            medical: {
                diagnosis: "Diagnostic et symptômes",
                treatment: "Soins médicaux et traitement",
                medication: "Médicaments et ordonnances",
                anatomy: "Corps humain et anatomie",
                examination: "Examens et indicateurs de santé",
                wellness: "Santé et bien-être",
                protection: "Recherche médicale et protection",
            },
        },
    },

    export: {
        exportHtmlSuccess: "HTML exporté",
        exportHtmlError: "Échec de l'exportation HTML",
        exportHtmlNoDoc: "Aucun document ouvert",
        exportHtmlEditorNotReady: "Éditeur non prêt — exportation impossible",
        exportHtmlPartialImageFailed: "Exporté, mais {count} images n'ont pas pu être copiées",
        exportHtmlDefaultTitle: "Document sans titre",
        exportPDFSuccess: "PDF exporté",
        exportPDFError: "Échec de l'exportation PDF",
    },

    notebook: {
        collapseSidebar: "Réduire la barre latérale",
        expandSidebar: "Développer la barre latérale",
        newSection: "Nouvelle section",
        newSectionGroup: "Nouveau groupe de sections",
        newNotebook: "Nouveau carnet",
        openNotebook: "Ouvrir un carnet",
        newPage: "Nouvelle page",
        sortNone: "Aucun",
        sortAlphabetical: "Alphabétique",
        sortCreatedAt: "Date de création",
        sortUpdatedAt: "Date de modification",
    }
}
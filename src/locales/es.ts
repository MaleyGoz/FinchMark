// src/locales/es.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "Menú",
        save: "Guardar",
        undo: "Deshacer",
        redo: "Rehacer",
        search: "Buscar",
        newTab: "Nueva pestaña",
        newTabName: "Sin título",
        closeTab: "Cerrar pestaña",
        closeOtherTabs: "Cerrar otras pestañas",
        closeTabsToRight: "Cerrar pestañas a la derecha",
        closeAllTabs: "Cerrar todas las pestañas",
        restoreClosedTab: "Reabrir pestaña cerrada",
        openContainingFolder: "Abrir ubicación del archivo",
        rename: "Renombrar",
        quickActionsTitle: "Mostrar acciones rápidas",
    },
    menu: {
        new: "Nuevo",
        open: "Abrir",
        recent: "Recientes",
        save: "Guardar",
        saveAs: "Guardar como",
        exportPdf: "Exportar como PDF",
        exportHtml: "Exportar como HTML",
        settings: "Ajustes",
        help: "Ayuda",
        about: "Acerca de FinchMark",

        // Recientes
        recentEmpty: "No hay archivos recientes",
        recordHistory: "Registrar historial",
        clearHistory: "Borrar historial",

        macOSMenu: {
            file: "Archivo",
            edit: "Edición",
            window: "Ventana",
            minimize: "Minimizar",
            zoom: "Zoom",
            closeWindow: "Cerrar ventana",
            hide: "Ocultar FinchMark",
            hideOthers: "Ocultar otros",
            showAll: "Mostrar todo",
            quit: "Salir de FinchMark",
        },
    },

    settings: {
        // Grupos de navegación
        groupSettings: "Ajustes",
        groupHelp: "Ayuda",
        groupAbout: "Acerca de FinchMark",

        // Ajustes
        language: "Idioma",
        appearance: "Apariencia",
        topbar: "Barra superior",
        toolbar: "Barra de herramientas",

        // Ayuda
        shortcuts: "Atajos de teclado",
        guide: "Guía de funciones",

        // Acerca de
        introduction: "Introducción",
        privacy: "Privacidad y seguridad",
        licenses: "Licencias",
        updates: "Buscar actualizaciones",

        // Apariencia
        light: "Claro",
        dark: "Oscuro",
        system: "Sistema",
        editorBackground: "Fondo del editor",
        customColors: "Colores personalizados",
        markdownBackground: "Área del documento",
        canvasBackground: "Área del lienzo",
        resetAppearance: "Restablecer valores predeterminados",
        presets: {
            classic: "Papel clásico",
            warm: "Lectura cálida",
            minimal: "Minimalista continuo",
            cool: "Gris azulado frío",
            graphite: "Grafito clásico",
            midnight: "Azul medianoche",
            warmDark: "Carbón cálido",
            immersive: "Oscuro inmersivo",
        },

        // Atajos
        shortcutsPanel: {
            categoryFileAndTabs: "Archivos y pestañas",
            categoryView: "Vista",
            categoryGeneralEdit: "Edición general",
            categoryTextFormat: "Formato de texto",
            categoryInsertElements: "Insertar elementos",
            categoryTable: "Operaciones de tabla",
            categoryOther: "Otros",
            switchNextTab: "Cambiar a la pestaña siguiente",
            headings: "Encabezados H1 / H2 / H3 / H4",
            tableHint: "Activo cuando el cursor está dentro de una tabla",
            quitApp: "Salir de la aplicación",
            closeOverlay: "Cerrar búsqueda / menú / ventana emergente de edición",
        },

        // Guía de funciones
        guidePanel: {
            title: "Guía de funciones",
            subtitle: "Un resumen rápido de los flujos de trabajo, estrategias de formato y extensiones de FinchMark.",
            dualModeTitle: "Edición en modo dual",
            dualModeDesc: "Alterna sin interrupciones entre el modo visual (WYSIWYG) y el modo de código fuente mediante atajos o el botón </> de la barra inferior. La interfaz visual oculta todos los símbolos de sintaxis Markdown —incluso en la línea activa—, mientras permite que los usuarios avanzados escriban Markdown para renderizar al instante o usen la barra de herramientas y los atajos. El modo fuente ofrece control total del texto.",
            formatsTitle: "Formatos .md y .mdz",
            formatsDesc: "En FinchMark, .mdz utiliza una definición empaquetada de documento y recursos: en esencia, un archivo ZIP que contiene el archivo .md y su carpeta de imágenes hermana «document-name.assets», abrible con cualquier herramienta de compresión. El guardado se adapta al contenido: los documentos sin imágenes se guardan por defecto como .md, mientras que los documentos sin nombre con imágenes se guardan como .mdz (también puedes cambiar a .md manualmente).",
            imagesTitle: "Imágenes",
            imagesDesc: "Inserta imágenes arrastrando y soltando, con el botón de la barra de herramientas, mediante atajos de teclado o pegando directamente desde el portapapeles. Además del renderizado nativo para formatos estándar, se admiten AVIF, HEIF/HEIC y JXL (decodificación nativa primero, con caché de transcodificación automática si falla), junto con vista previa y conversión de archivos grandes de ciertos formatos RAW de cámara.\n\nEn el modo .md, se reutilizan las carpetas de imágenes existentes (como en un README de GitHub); de lo contrario, las imágenes se guardan por defecto en una carpeta hermana «document-name.assets». La conversión y la compresión conservan los originales, nunca sobrescriben recursos existentes, renombran duplicados automáticamente y aíslan errores para que una imagen dañada no bloquee el documento.",
            clipboardTitle: "Copiar y pegar",
            clipboardDesc: "Al copiar se escriben text/plain, text/html y text/markdown a la vez para que la aplicación de destino elija lo que necesite: los destinos de texto plano (Bloc de notas, chats) eliminan marcas de formato sobrantes conservando listas, casillas, citas, bloques de código y enlaces de imágenes; los editores de texto enriquecido (Word, Notion) mantienen el formato semántico. Al pegar ocurre lo mismo: el contenido copiado desde otros editores o navegadores, o pegado directamente como fuente Markdown, conserva su formato o se convierte en estructura Markdown.",
            stackListTitle: "Lista Stack",
            stackListDesc: "Una lista de tareas LIFO para notas de desarrollo y tareas en curso que usa marcadores (stack) / (stack:x) renderizados como insignias clicables. Pulsar Intro inserta un elemento nuevo arriba (dividir en mitad de una línea lleva el texto posterior hacia arriba); pulsar Intro en un elemento vacío, usar el atajo o hacer clic en contenido normal debajo sale de la lista. Se ignoran los marcadores dentro de bloques de código, citas, tablas, bloques matemáticos, Mermaid, encabezados o envueltos en código en línea.",
            emojiTitle: "Emojis inteligentes",
            emojiDesc: "Ábrelos con Ctrl + E o con el botón de emojis a la derecha de la barra de herramientas. Ofrece sugerencias según el contexto de tu selección o del texto cercano, además de búsqueda por palabras clave y exploración por categorías para insertar rápido.",
            extensionsTitle: "Sintaxis Markdown y extensiones",
            extensionsDesc: "Usa una capa de renderizado permisiva compatible con matemáticas LaTeX, diagramas Mermaid, tablas, alertas de GitHub, notas al pie y extensiones HTML controladas (kbd, br, sub, sup, ins, del, s, u, mark, details/summary, img controlado y div/span ligeros). El marcado no válido o inseguro permanece intacto como texto plano sin fallar, tragarse contenido ni alterar las fórmulas o el diseño del documento.",
            exportPrintTitle: "Exportar e imprimir",
            exportPrintDesc: "Las exportaciones a PDF y HTML siempre usan un fondo claro para compartir e imprimir de forma consistente (el modo oscuro es estrictamente un ajuste de la interfaz). Para evitar impresiones nativas inconsistentes entre plataformas, FinchMark no incluye un cuadro de impresión propio; Ctrl/Cmd+P exporta directamente a PDF para que puedas imprimir desde cualquier visor de PDF.",
            tabsTitle: "Pestañas y multidocumento",
            tabsDesc: "Abre varios documentos a la vez o arrastra archivos para abrirlos. Las pestañas admiten selección múltiple, selección por rango y reordenamiento arrastrando, con avisos de conflicto si chocan modificaciones externas para evitar sobrescrituras accidentales.",
            rtlTitle: "Soporte para texto RTL",
            rtlDesc: "Detecta automáticamente el contenido de derecha a izquierda (RTL), como árabe, persa y hebreo, sin necesidad de configuración. Cada párrafo, encabezado, lista, cita y celda de tabla determina su dirección de forma independiente y se alinea a la derecha, por lo que el texto multilingüe en un mismo documento no interfiere entre sí. La interfaz, los menús, los diálogos y la vista de código fuente permanecen siempre en LTR, y el contenido automático como código, matemáticas, diagramas y enlaces no se ve distorsionado por el contexto RTL.",
        },

        // Introducción del software
        introductionContent: {
            heroTitle: "Editor de Markdown multiplataforma",
            heroSubtitle: "Más completo que el Bloc de notas, más simple que Word; justo a medida.",
            whyTitle: "Por qué existe",
            whyP1: "Ya existen muchos editores de Markdown excelentes —Typora, MarkText, Obsidian y Notion—, además de suites ofimáticas maduras. Cada uno tiene sus fortalezas, así que no hace falta sumarse a la carrera solo para crear otro «mejor editor de Markdown».",
            whyP2: "Más de dos décadas después de que John Gruber presentara Markdown, se ha vuelto habitual en documentación técnica, sitios web, bases de conocimiento y flujos de IA. Aun así queda un problema: sigue teniendo curva de aprendizaje para el uso cotidiano.",
            whyP3: "**Negrita**, # Encabezado, > Cita: estos símbolos forman la sintaxis de Markdown, pero también pueden estorbar a muchas personas. Lo que realmente falta es un editor versátil y fácil de usar pensado tanto para el día a día como para usuarios avanzados.",
            whyP4: "La respuesta es simple: menos sintaxis, más escritura.",
            whyP5: "Por eso creé una interfaz visual limpia donde quienes empiezan pueden ponerse a escribir de inmediato. Para usuarios avanzados, los atajos completos, la escritura de sintaxis Markdown y el modo fuente mantienen todo ágil.",
            whyQuote: "El objetivo de diseño primordial de la sintaxis de formato de Markdown es hacerla lo más legible posible.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "FinchMark lleva esta visión adelante: hacer que escribir Markdown sea igual de fácil.",
            featuresTitle: "Funciones principales",
            feature1Title: "Experiencia de edición completa",
            feature1Desc: "Barra de herramientas, barra flotante de selección, atajos de teclado, sugerencias inteligentes de emojis, copiar y pegar multiformato",
            feature2Title: "Modos de edición flexibles",
            feature2Desc: "Vista de esquema, árbol de carpetas, modo de solo lectura, modo enfoque, modo máquina de escribir, modo de edición de código fuente",
            feature3Title: "Gestión eficiente de pestañas",
            feature3Desc: "Múltiples pestañas, arrastrar y soltar para abrir, selección múltiple, selección por rango, reordenamiento por arrastre",
            feature4Title: "Seguridad y recuperación de sesión",
            feature4Desc: "Caché local cifrada con AES-256-GCM, recuperación automática tras fallos o cortes de energía, avisos de conflicto de archivos",
            feature5Title: "Formatos de imagen y documento",
            feature5Desc: "Renderizado de HEIF, AVIF y JXL con vista previa RAW, empaquetado .mdz y exportación a PDF y HTML",
            feature6Title: "Lista Stack",
            feature6Desc: "Lista de tareas LIFO para notas de desarrollo y tareas en curso",
            author: "Desarrollador: MaleyGoz",
            techStack: "Stack tecnológico: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "URL del proyecto: ",
        },

        // Buscar actualizaciones
        updatesPanel: {
            checkButton: "Comprobar",
            checkingButton: "Comprobando…",
            retryButton: "Reintentar",
            downloadButton: "Descargar",
            checkingMessage: "Comprobando…",
            upToDateMessage: "Actualizado",
            updateAvailableMessage: "Nuevo: {version}",
            checkFailedPrefix: "Error",
            openReleasesLink: "Versiones",
        },

        // Privacidad y seguridad
        intro: "FinchMark sigue una filosofía de diseño local-first y privacy-first. Tus datos permanecen siempre bajo tu control.",
        localTitle: "Almacenamiento local y cifrado",
        localDesc: "Todos los datos en caché, contenidos de pestañas, estados de sesión y ajustes se guardan localmente y se protegen con cifrado AES-256-GCM.",
        telemetryTitle: "Sin telemetría ni rastreo",
        telemetryDesc: "No recopilamos ni subimos el contenido de tus archivos, hábitos de uso ni información del dispositivo. No hay telemetría en segundo plano ni rastreo de comportamiento.",
        networkTitle: "Conexiones de red",
        networkDesc: "Salvo la conexión a la API de GitHub al buscar actualizaciones y la posibilidad de que los recursos remotos del documento generen peticiones de red, esta herramienta no iniciará ninguna otra conexión de red por iniciativa propia.",
        sessionTitle: "Recuperación de sesión",
        sessionDesc: "Cifra y guarda en caché automáticamente todas las pestañas abiertas de archivos pequeños normales, permitiéndote restaurar tu sesión anterior tras cierres inesperados o interrupciones del sistema.",
    },

    toolbar: {
        toolbarFloating: "Barra flotante",
        toolbarHidden: "Ocultar barra de herramientas",
        toolbarPinned: "Fijar arriba",

        // Entradas de grupo
        pasteGroup: "Pegar",
        formatGroup: "Formato",
        headingGroup: "Encabezados",
        listGroup: "Listas",
        taskGroup: "Listas de tareas",
        quoteGroup: "Citas",
        moreTools: "Más",

        // Grupo Pegar
        paste: "Pegar",
        pasteAsPlainText: "Pegar como texto sin formato",
        copy: "Copiar",
        cut: "Cortar",

        // Grupo Formato
        bold: "Negrita",
        italic: "Cursiva",
        strikethrough: "Tachado",
        link: "Enlace",
        inlineCode: "Código en línea",
        clearFormatting: "Borrar formato",

        // Grupo Encabezados
        h1: "Encabezado 1",
        h2: "Encabezado 2",
        h3: "Encabezado 3",
        h4: "Encabezado 4",

        // Grupo Listas
        unorderedList: "Lista con viñetas",
        orderedList: "Lista numerada",

        // Grupo Listas de tareas
        taskList: "Lista de tareas",
        stackList: "Lista Stack",

        // Botones independientes
        image: "Imagen",
        table: "Tabla",

        // Grupo Más
        blockquote: "Cita en bloque",
        codeBlock: "Bloque de código",
        inlineMath: "Matemática en línea",
        mathBlock: "Bloque matemático",
        mermaid: "Diagrama Mermaid",
        thematicBreak: "Línea horizontal",

        // Emoji
        emojiPanel: "Emoji",
        insertEmoji: "Insertar {emoji}"
    },

    editor: {
        welcomeTitle: "📝 Te damos la bienvenida a FinchMark",
        readOnlyModeToast: "El modo de solo lectura está activado y la edición está deshabilitada. Para editar, haz clic en el botón 🔒 en la esquina inferior derecha.",
        focusModeToast: "El modo enfoque está activado. Para salir, haz clic en el botón 🎯 en la esquina inferior derecha.",
        typewriterModeToast: "El modo máquina de escribir está activado. Para salir, haz clic en el botón ⌨️ en la esquina inferior derecha.",
        sourceCodeModeToast: "El modo de código fuente está activado. Para salir, haz clic en el botón </> en la esquina inferior derecha.",

        // Alertas
        note: "Nota",
        tip: "Consejo",
        important: "Importante",
        caution: "Precaución",
        warning: "Advertencia",

        // Buscar
        find: "Buscar",
        replace: "Reemplazar",
        replaceAll: "Reemplazar todo",
        next: "Siguiente coincidencia",
        previous: "Coincidencia anterior",
        matchCase: "Coincidir mayúsculas y minúsculas",
        matchWholeWord: "Palabra completa",
        useRegularExpression: "Usar expresión regular",
        close: "Cerrar",
        toggleReplace: "Alternar reemplazo",
        noResults: "Sin resultados",
        searchResults: "Coincidencias: ",

        // Menú contextual
        contextMenuUndo: "Deshacer",
        contextMenuRedo: "Rehacer",
        contextMenuCut: "Cortar",
        contextMenuCopy: "Copiar",
        contextMenuPaste: "Pegar",
        contextMenuPasteAsPlainText: "Pegar como texto sin formato",
        contextMenuDelete: "Eliminar",
        contextMenuSelectAll: "Seleccionar todo",

        // Tabla
        tableGroupInsert: "Insertar",
        tableGroupMove: "Mover",
        tableGroupDelete: "Eliminar",
        tableAlignLeft: "Alinear a la izquierda",
        tableAlignCenter: "Centrar",
        tableAlignRight: "Alinear a la derecha",
        tableInsertRowAbove: "Insertar fila arriba",
        tableInsertRowBelow: "Insertar fila abajo",
        tableInsertColumnLeft: "Insertar columna a la izquierda",
        tableInsertColumnRight: "Insertar columna a la derecha",
        tableMoveRowUp: "Mover fila arriba",
        tableMoveRowDown: "Mover fila abajo",
        tableMoveColumnLeft: "Mover columna a la izquierda",
        tableMoveColumnRight: "Mover columna a la derecha",
        tableDeleteRow: "Eliminar fila",
        tableDeleteColumn: "Eliminar columna",
        tableDeleteTable: "Eliminar tabla",

        // Otros
        inlineMathEmptyState: "Fórmula LaTeX",
        mathBlockEmptyState: "Haz clic para editar la fórmula LaTeX",
        inputLatex: "Introduce una fórmula LaTeX",
        mermaidEmptyState: "Haz clic para editar el diagrama Mermaid",
        inputMermaid: "Introduce el código del diagrama Mermaid",
        imageCompatibilityRiskHover: "{ext} puede tener diferencias de compatibilidad en algunos sistemas o vistas y no renderizarse bien",
        imageRawLargeFileHover: "{ext} es un archivo RAW de cámara (archivo grande) y puede cargarse o previsualizarse despacio; considera convertirlo a JPG/PNG/WebP o mantener el ancho dentro de {maxWidth}px",
        imageLargeFileHover: "El tamaño de la imagen es de unos {size} (≥ 50 MB); cargar o desplazar puede ir más lento",
        imageCaption: "Pie de foto",
        imagePlaceholder: "Añade un pie de foto…",
        convertLinkToImage: "Convertir en imagen",
        imageRenderFailed: "No se puede mostrar la imagen {ext}. Conviértela a JPG e insértala de nuevo.",
        specialImageMenu: {
            convertToJpg: "Convertir a JPG",
            convertToPng: "Convertir a PNG",
            compressImage: "Comprimir imagen",
            convertAllFailed: "Convertir todas las imágenes con error",
            compressAll: "Comprimir todas las imágenes",
        },
        specialImageSavedToast: "Se guardó {fileName} y se actualizó el enlace (se conservó el original)",
        specialImageNeedSavedDocToast: "Guarda el documento antes de convertir o comprimir imágenes",
        specialImageActionFailedToast: "Error al convertir o comprimir la imagen; se conservó el original",
        specialImageBatchSummaryToast: "Listo: {converted} convertidas, {skipped} omitidas, {failed} con error",

        copied: "Copiado",
        copy: "Copiar",

        // URL
        displayText: "Texto visible",
        URL: "URL",
    },

    modal: {
        okBtn: "Aceptar",
        cancelBtn: "Cancelar",
        shortcutHint: " + Enter para confirmar",
        syntaxError: "Error de sintaxis; revísalo e inténtalo de nuevo"
    },

    document: {
        closeUnsavedTitle: "¿Guardar los cambios en {name} antes de cerrar?",
        closeMissingTitle: "El archivo original {name} ya no existe. ¿Quieres guardarlo como un archivo nuevo antes de cerrar?",
        saveBtn: "Guardar",
        discardBtn: "Descartar",

        externalModifiedTitle: "{name} se modificó externamente. ¿Recargar desde el disco?",
        externalModifiedDesc: "El documento actual tiene cambios sin guardar. Recargar sobrescribirá las ediciones en memoria.",
        reloadBtn: "Recargar",
        keepCurrentBtn: "Conservar actual",
        conflictTooltip: "Modificado externamente en el disco",

        saveFailedTitle: "No se pudo guardar {name}. ¿Guardar como?",
        saveAsBtn: "Guardar como",
        missingTooltip: "Falta el archivo original o no se encuentra la carpeta",

        openFailedTitle: "No se pudo abrir {name}"
    },

    statusBar: {
        // Información sobre herramientas de la barra lateral
        editor: "Modo editor",
        editorDescription: "Editar documentos Markdown",
        notebook: "Modo libreta",
        notebookDescription: "Organizar y gestionar notas",
        outline: "Esquema",
        folder: "Carpeta actual",

        // Recuento de palabras / estadísticas
        wordCountTitle: "Recuento de palabras",
        char: "carácter",
        chars: "caracteres",
        word: "palabra",
        words: "palabras",
        block: "bloque",
        blocks: "bloques",
        line: "línea",
        lines: "líneas",
        hour: "hora",
        hours: "horas",
        minute: "minuto",
        minutes: "minutos",
        readingTime: "Tiempo de lectura estimado",
        saved: "Guardado",
        unsaved: "Sin guardar",
        createdAt: "Creado",
        modifiedAt: "Modificado",
        notSaved: "Aún no guardado",

        // Cambio de modo
        editMode: "Modo edición",
        readOnlyMode: "Solo lectura",
        focusMode: "Modo enfoque",
        typewriterMode: "Modo máquina de escribir",
        sourceMode: "Código fuente",
        exitSourceMode: "Salir de la vista de código fuente",

        // Textos de ayuda
        tooltipLock: "Bloquear documento (solo lectura)\nEvita ediciones accidentales para leer con seguridad.",
        tooltipUnlock: "Desbloquear documento (editable)\nDevuelve el documento al estado editable.",
        tooltipFocusMode: "Modo enfoque\nAtenúa el texto circundante y resalta el párrafo actual.",
        tooltipTypewriterMode: "Modo máquina de escribir\nMantiene la línea actual centrada verticalmente en pantalla.",
        tooltipSourceEnter: "Modo código fuente\nVer y editar la sintaxis Markdown sin procesar directamente.",
        tooltipSourceExit: "Salir del modo fuente\nHaz clic para volver a la vista de texto enriquecido.",
        tooltipWordCount: "Recuento de palabras"
    },
    sidebar: {
        outline: "Esquema",
        recent: "Recientes",
        folder: "Carpeta",
        parentDirectory: "Carpeta superior",
        emptyOutline: "Sin esquema",
        noFolder: "Sin guardar",
    },

    emoji: {
        ui: {
            searchPlaceholder: "Buscar emoji",
            recommended: "Recomendados",
            recently: "Recientes",
            noResults: "No hay emojis coincidentes",
            role: "Rol",
        },
        role: {
            default: "General",
            technical: "Tecnología e ingeniería",
            business: "Negocios y gestión",
            marketing: "Marketing y comunicación",
            education: "Educación e investigación",
            medical: "Medicina y salud",
        },
        roleDescription: {
            default: "Para notas diarias, diarios personales, listas y trabajo general",
            technical: "Para desarrolladores, ingenieros, profesionales de TI e investigadores técnicos",
            business: "Para gestores de proyectos, líderes empresariales, administración, RR. HH., finanzas y legal",
            marketing: "Para marketing, ventas, estrategia de marca, creadores de contenido y diseñadores",
            education: "Para estudiantes, docentes, formadores, investigadores académicos y trabajadores del conocimiento",
            medical: "Para médicos, enfermería, farmacia, investigación médica y profesionales sanitarios",
        },
        category: {
            status: "Estado y alertas",

            default: {
                documents: "Documentos y organización",
                tasks: "Tareas y progreso",
                schedule: "Tiempo y agenda",
                communication: "Comunicación y colaboración",
                daily: "Vida diaria",
                nature: "Naturaleza y viajes",
                creativity: "Creatividad y aficiones",
            },
            technical: {
                development: "Desarrollo y programación",
                devices: "Sistemas y dispositivos",
                engineering: "Ingeniería y construcción",
                debugging: "Depuración y resolución",
                network: "Redes y conectividad",
                security: "Seguridad y permisos",
                release: "Versiones y lanzamientos",
            },
            business: {
                projects: "Proyectos y objetivos",
                meetings: "Reuniones y planificación",
                documents: "Documentos y flujos",
                finance: "Finanzas y presupuestos",
                compliance: "Contratos y cumplimiento",
                team: "Equipos y RR. HH.",
                operations: "Operaciones y logística",
            },
            marketing: {
                branding: "Marca y comunicación",
                design: "Creatividad y diseño",
                content: "Contenido y escritura",
                promotion: "Marketing y promoción",
                sales: "Clientes y ventas",
                analytics: "Analítica y crecimiento",
                media: "Fotografía y medios",
            },
            education: {
                learning: "Aprendizaje y cursos",
                teaching: "Docencia y aulas",
                knowledge: "Conocimiento y notas",
                research: "Investigación y experimentos",
                science: "Matemáticas y ciencia",
                achievements: "Logros y evaluación",
                thinking: "Reflexión y exploración",
            },
            medical: {
                diagnosis: "Diagnóstico y síntomas",
                treatment: "Atención médica y tratamiento",
                medication: "Medicación y recetas",
                anatomy: "Cuerpo humano y anatomía",
                examination: "Pruebas y métricas de salud",
                wellness: "Salud y bienestar",
                protection: "Investigación médica y protección",
            },
        },
    },

    export: {
        exportHtmlSuccess: "HTML exportado",
        exportHtmlError: "Error al exportar HTML",
        exportHtmlNoDoc: "No hay ningún documento abierto",
        exportHtmlEditorNotReady: "El editor no está listo; no se puede exportar",
        exportHtmlPartialImageFailed: "Exportado, pero no se pudieron copiar {count} imágenes",
        exportHtmlDefaultTitle: "Documento sin título",
        exportPDFSuccess: "PDF exportado",
        exportPDFError: "Error al exportar PDF",
    },

    notebook: {
        collapseSidebar: "Contraer barra lateral",
        expandSidebar: "Expandir barra lateral",
        newSection: "Nueva sección",
        newSectionGroup: "Nuevo grupo de secciones",
        newNotebook: "Nueva libreta",
        openNotebook: "Abrir libreta",
        newPage: "Nueva página",
        sortNone: "Ninguno",
        sortAlphabetical: "Alfabético",
        sortCreatedAt: "Fecha de creación",
        sortUpdatedAt: "Fecha de modificación",
    }
}
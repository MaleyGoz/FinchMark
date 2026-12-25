// src/locales/pt-BR.ts

export default {
    app: {
        name: "FinchMark"
    },
    topbar: {
        menu: "Menu",
        save: "Salvar",
        undo: "Desfazer",
        redo: "Refazer",
        search: "Buscar",
        newTab: "Nova aba",
        newTabName: "Sem título",
        closeTab: "Fechar aba",
        closeOtherTabs: "Fechar outras abas",
        closeTabsToRight: "Fechar abas à direita",
        closeAllTabs: "Fechar todas as abas",
        restoreClosedTab: "Reabrir aba fechada",
        openContainingFolder: "Abrir local do arquivo",
        rename: "Renomear",
        quickActionsTitle: "Mostrar ações rápidas",
    },
    menu: {
        new: "Novo",
        open: "Abrir",
        recent: "Recentes",
        save: "Salvar",
        saveAs: "Salvar como",
        exportPdf: "Exportar como PDF",
        exportHtml: "Exportar como HTML",
        settings: "Configurações",
        help: "Ajuda",
        about: "Sobre o FinchMark",

        // Recentes
        recentEmpty: "Nenhum arquivo recente",
        recordHistory: "Registrar histórico",
        clearHistory: "Limpar histórico",

        macOSMenu: {
            file: "Arquivo",
            edit: "Editar",
            window: "Janela",
            minimize: "Minimizar",
            zoom: "Zoom",
            closeWindow: "Fechar janela",
            hide: "Ocultar FinchMark",
            hideOthers: "Ocultar outros",
            showAll: "Mostrar tudo",
            quit: "Encerrar FinchMark",
        },
    },

    settings: {
        // Grupos de navegação
        groupSettings: "Configurações",
        groupHelp: "Ajuda",
        groupAbout: "Sobre o FinchMark",

        // Configurações
        language: "Idioma",
        appearance: "Aparência",
        topbar: "Barra superior",
        toolbar: "Barra de ferramentas",

        // Ajuda
        shortcuts: "Atalhos de teclado",
        guide: "Guia de recursos",

        // Sobre
        introduction: "Introdução",
        privacy: "Privacidade e segurança",
        licenses: "Licenças",
        updates: "Verificar atualizações",

        // Aparência
        light: "Claro",
        dark: "Escuro",
        system: "Sistema",
        editorBackground: "Fundo do editor",
        customColors: "Cores personalizadas",
        markdownBackground: "Área do documento",
        canvasBackground: "Área da tela",
        resetAppearance: "Restaurar padrão",
        presets: {
            classic: "Papel clássico",
            warm: "Leitura quente",
            minimal: "Minimalista contínuo",
            cool: "Cinza-azulado frio",
            graphite: "Grafite clássico",
            midnight: "Azul meia-noite",
            warmDark: "Carvão quente",
            immersive: "Escuro imersivo",
        },

        // Atalhos
        shortcutsPanel: {
            categoryFileAndTabs: "Arquivos e abas",
            categoryView: "Visualização",
            categoryGeneralEdit: "Edição geral",
            categoryTextFormat: "Formatação de texto",
            categoryInsertElements: "Inserir elementos",
            categoryTable: "Operações de tabela",
            categoryOther: "Outros",
            switchNextTab: "Alternar para a próxima aba",
            headings: "Títulos H1 / H2 / H3 / H4",
            tableHint: "Ativo quando o cursor está dentro de uma tabela",
            quitApp: "Encerrar aplicativo",
            closeOverlay: "Fechar busca / menu / popover de edição",
        },

        // Guia de recursos
        guidePanel: {
            title: "Guia de recursos",
            subtitle: "Uma visão rápida dos fluxos de trabalho principais, estratégias de formato e extensões do FinchMark.",
            dualModeTitle: "Edição em modo duplo",
            dualModeDesc: "Alterne perfeitamente entre os modos visual (WYSIWYG) e de código-fonte por atalhos ou pelo botão </> na barra inferior. A interface visual oculta todos os símbolos da sintaxe Markdown — inclusive na linha ativa — enquanto permite que usuários experientes digitem a sintaxe Markdown para renderização instantânea ou usem a barra de ferramentas e os atalhos. O modo fonte oferece controle total do texto.",
            formatsTitle: "Formatos .md e .mdz",
            formatsDesc: "No FinchMark, o .mdz usa uma definição empacotada de documento e recursos — essencialmente um arquivo ZIP contendo o arquivo .md e a pasta de imagens irmã \"document-name.assets\", que pode ser aberta com qualquer ferramenta de compactação. O salvamento segue o conteúdo: documentos sem imagens usam .md por padrão, enquanto documentos sem nome com imagens usam .mdz por padrão (também é possível alternar para .md manualmente).",
            imagesTitle: "Imagens",
            imagesDesc: "Insira imagens por arrastar e soltar, pelo botão da barra de ferramentas, por atalhos de teclado ou colando diretamente da área de transferência. Além da renderização nativa para formatos padrão, AVIF, HEIF/HEIC e JXL são suportados (decodificação nativa primeiro, com cache de transcodificação automático em caso de fallback), junto com pré-visualização e conversão de arquivos grandes de alguns formatos RAW de câmera.\n\nNo modo .md, pastas de imagens existentes (como em um README do GitHub) são reutilizadas; caso contrário, as imagens são salvas por padrão em uma pasta irmã \"document-name.assets\". Conversão e compressão preservam os originais, nunca sobrescrevem recursos existentes, renomeiam duplicatas automaticamente e isolam erros para que uma única imagem corrompida nunca bloqueie o documento.",
            clipboardTitle: "Copiar e colar",
            clipboardDesc: "Copiar grava text/plain, text/html e text/markdown simultaneamente para que o aplicativo de destino escolha o que precisa: destinos de texto simples (Bloco de Notas, caixas de chat) removem marcas de formatação extras mantendo listas, caixas de seleção, citações, cercas de código e links de imagem; editores de rich text (Word, Notion) mantêm a formatação semântica. Colar é igualmente compatível: conteúdo copiado de outros editores ou navegadores, ou colado diretamente como fonte Markdown, mantém a formatação ou é convertido na estrutura Markdown.",
            stackListTitle: "Lista Stack",
            stackListDesc: "Uma lista de tarefas LIFO para notas de desenvolvimento e tarefas em andamento usando marcadores (stack) / (stack:x) renderizados como selos clicáveis. Pressionar Enter insere um novo item acima (dividir no meio da linha leva o texto restante para cima); pressionar Enter em um item vazio, usar o atalho ou clicar no conteúdo normal abaixo sai da lista. Marcadores dentro de blocos de código, citações, tabelas, blocos matemáticos, Mermaid, títulos ou envolvidos em código embutido são ignorados.",
            emojiTitle: "Emojis inteligentes",
            emojiDesc: "Abra com Ctrl + E ou com o botão de emoji no lado direito da barra de ferramentas. Oferece sugestões sensíveis ao contexto com base na sua seleção ou no texto próximo, além de busca por palavra-chave e navegação por categorias para inserção rápida.",
            extensionsTitle: "Sintaxe Markdown e extensões",
            extensionsDesc: "Usa uma camada de renderização permissiva com suporte a matemática LaTeX, diagramas Mermaid, tabelas, alertas do GitHub, notas de rodapé e extensões HTML controladas (kbd, br, sub, sup, ins, del, s, u, mark, details/summary, img controlado e div/span leves). Marcações inválidas ou inseguras permanecem intactas como texto simples sem travar, engolir conteúdo ou atrapalhar fórmulas e o layout do documento.",
            exportPrintTitle: "Exportar e imprimir",
            exportPrintDesc: "Exportações em PDF e HTML sempre usam um fundo claro para compartilhamento e impressão consistentes (o modo escuro é estritamente uma configuração de interface). Para evitar impressões nativas inconsistentes entre plataformas, o FinchMark não tem caixa de diálogo de impressão integrada; Ctrl/Cmd+P exporta diretamente para PDF para que você possa imprimir em qualquer visualizador de PDF.",
            tabsTitle: "Abas e vários documentos",
            tabsDesc: "Abra vários documentos de uma vez ou arraste arquivos para dentro para abri-los. As abas suportam seleção múltipla, seleção por intervalo e reordenação por arrastar, com avisos de conflito quando modificações externas colidem para ajudar a evitar sobrescritas acidentais.",
            rtlTitle: "Suporte a texto RTL",
            rtlDesc: "Detecta automaticamente conteúdo da direita para a esquerda (RTL), como árabe, persa e hebraico, sem necessidade de configuração. Cada parágrafo, título, lista, citação e célula de tabela determina sua direção de forma independente e alinha à direita, para que conteúdos multilíngues no mesmo documento não interfiram entre si. A interface, os menus, os diálogos e a visualização de código-fonte permanecem sempre em LTR, e conteúdos mecânicos como código, matemática, diagramas e links não são distorcidos pelo contexto RTL.",
        },

        // Introdução do software
        introductionContent: {
            heroTitle: "Editor Markdown multiplataforma",
            heroSubtitle: "Mais rico que o Bloco de Notas, mais simples que o Word — na medida certa.",
            whyTitle: "Por que existe",
            whyP1: "Já existem muitos editores Markdown excelentes — Typora, MarkText, Obsidian e Notion — ao lado de suítes de escritório maduras. Cada um tem seus pontos fortes, então não há necessidade de entrar na disputa apenas para criar outro \"editor Markdown melhor\".",
            whyP2: "Mais de duas décadas depois que John Gruber apresentou o Markdown, ele se tornou amplamente usado em documentação técnica, sites, bases de conhecimento e fluxos de IA. Ainda assim, resta um problema: ele ainda tem uma curva de aprendizado para usuários do dia a dia.",
            whyP3: "**Negrito**, # Título, > Citação — esses símbolos formam a sintaxe do Markdown, mas também podem atrapalhar muitas pessoas. O que realmente falta é um editor versátil e fácil de usar, projetado tanto para usuários comuns quanto para avançados.",
            whyP4: "A resposta é simples: menos sintaxe, mais escrita.",
            whyP5: "Por isso, criei uma interface visual limpa onde iniciantes podem começar a escrever imediatamente. Para usuários avançados, atalhos de teclado completos, entrada de sintaxe Markdown e modo fonte mantêm tudo rápido.",
            whyQuote: "O objetivo primordial de design da sintaxe de formatação do Markdown é torná-la o mais legível possível.",
            whyQuoteAuthor: "— John Gruber",
            whyClosing: "O FinchMark leva essa visão adiante — tornando o Markdown tão fácil de escrever.",
            featuresTitle: "Principais recursos",
            feature1Title: "Experiência de edição rica",
            feature1Desc: "Barra de ferramentas, barra de seleção flutuante, atalhos de teclado, sugestões inteligentes de emoji, copiar e colar em múltiplos formatos",
            feature2Title: "Modos de edição flexíveis",
            feature2Desc: "Visualização de estrutura, árvore de diretórios, modo somente leitura, modo foco, modo máquina de escrever, modo de edição de código-fonte",
            feature3Title: "Gerenciamento eficiente de abas",
            feature3Desc: "Várias abas, arrastar e soltar para abrir, seleção múltipla, seleção por intervalo, reordenação por arrastar e soltar",
            feature4Title: "Segurança e recuperação de sessão",
            feature4Desc: "Cache local criptografado com AES-256-GCM, recuperação automática após falhas ou quedas de energia, avisos de conflito de arquivos",
            feature5Title: "Formatos de imagem e documento",
            feature5Desc: "Renderização de imagens HEIF, AVIF e JXL com pré-visualização RAW, empacotamento .mdz, exportação para PDF e HTML",
            feature6Title: "Lista Stack",
            feature6Desc: "Lista de tarefas LIFO para notas de desenvolvimento e tarefas em andamento",
            author: "Desenvolvedor: MaleyGoz",
            techStack: "Stack tecnológico: TypeScript · Rust · Tauri 2 · Vue 3 · Milkdown",
            projectUrlLabel: "URL do projeto: ",
        },

        // Verificar atualizações
        updatesPanel: {
            checkButton: "Verificar",
            checkingButton: "Verificando…",
            retryButton: "Tentar novamente",
            downloadButton: "Baixar",
            checkingMessage: "Verificando…",
            upToDateMessage: "Atualizado",
            updateAvailableMessage: "Novo: {version}",
            checkFailedPrefix: "Falhou",
            openReleasesLink: "Releases",
        },

        // Privacidade e segurança
        intro: "O FinchMark adere a uma filosofia de design local-first e privacy-first. Seus dados permanecem inteiramente sob seu controle.",
        localTitle: "Armazenamento local e criptografia",
        localDesc: "Todos os dados em cache, conteúdos de abas, estados de sessão e configurações são armazenados localmente e protegidos com criptografia AES-256-GCM.",
        telemetryTitle: "Sem telemetria e rastreamento",
        telemetryDesc: "Não coletamos nem enviamos o conteúdo dos seus arquivos, hábitos de uso ou informações do dispositivo. Não há telemetria em segundo plano nem rastreamento comportamental.",
        networkTitle: "Conexões de rede",
        networkDesc: "Exceto pela conexão com a API do GitHub ao verificar atualizações e pela possibilidade de recursos remotos no documento gerarem requisições de rede, esta ferramenta não iniciará ativamente nenhuma outra requisição de rede.",
        sessionTitle: "Recuperação de sessão",
        sessionDesc: "Criptografa e armazena em cache automaticamente todas as abas abertas de arquivos pequenos comuns, permitindo restaurar sua sessão de trabalho anterior após encerramentos inesperados ou interrupções do sistema.",
    },

    toolbar: {
        toolbarFloating: "Barra de ferramentas flutuante",
        toolbarHidden: "Ocultar barra de ferramentas",
        toolbarPinned: "Fixar no topo",

        // Entradas de grupo
        pasteGroup: "Colar",
        formatGroup: "Formatação",
        headingGroup: "Títulos",
        listGroup: "Listas",
        taskGroup: "Listas de tarefas",
        quoteGroup: "Citações",
        moreTools: "Mais",

        // Grupo Colar
        paste: "Colar",
        pasteAsPlainText: "Colar como texto simples",
        copy: "Copiar",
        cut: "Recortar",

        // Grupo Formatação
        bold: "Negrito",
        italic: "Itálico",
        strikethrough: "Tachado",
        link: "Link",
        inlineCode: "Código embutido",
        clearFormatting: "Limpar formatação",

        // Grupo Títulos
        h1: "Título 1",
        h2: "Título 2",
        h3: "Título 3",
        h4: "Título 4",

        // Grupo Listas
        unorderedList: "Lista com marcadores",
        orderedList: "Lista numerada",

        // Grupo Listas de tarefas
        taskList: "Lista de tarefas",
        stackList: "Lista Stack",

        // Botões independentes
        image: "Imagem",
        table: "Tabela",

        // Grupo Mais
        blockquote: "Bloco de citação",
        codeBlock: "Bloco de código",
        inlineMath: "Matemática embutida",
        mathBlock: "Bloco matemático",
        mermaid: "Diagrama Mermaid",
        thematicBreak: "Linha horizontal",

        // Emoji
        emojiPanel: "Emoji",
        insertEmoji: "Inserir {emoji}"
    },

    editor: {
        welcomeTitle: "📝 Bem-vindo ao FinchMark",
        readOnlyModeToast: "O modo somente leitura está ativado. A edição está desativada. Para editar, clique no botão 🔒 no canto inferior direito.",
        focusModeToast: "O modo foco está ativado. Para sair, clique no botão 🎯 no canto inferior direito.",
        typewriterModeToast: "O modo máquina de escrever está ativado. Para sair, clique no botão ⌨️ no canto inferior direito.",
        sourceCodeModeToast: "O modo de código-fonte está ativado. Para sair, clique no botão </> no canto inferior direito.",

        // Alertas
        note: "Nota",
        tip: "Dica",
        important: "Importante",
        caution: "Cuidado",
        warning: "Aviso",

        // Buscar
        find: "Buscar",
        replace: "Substituir",
        replaceAll: "Substituir tudo",
        next: "Próxima ocorrência",
        previous: "Ocorrência anterior",
        matchCase: "Diferenciar maiúsculas/minúsculas",
        matchWholeWord: "Palavra inteira",
        useRegularExpression: "Usar expressão regular",
        close: "Fechar",
        toggleReplace: "Alternar substituição",
        noResults: "Nenhum resultado",
        searchResults: "Resultados correspondentes: ",

        // Menu de contexto
        contextMenuUndo: "Desfazer",
        contextMenuRedo: "Refazer",
        contextMenuCut: "Recortar",
        contextMenuCopy: "Copiar",
        contextMenuPaste: "Colar",
        contextMenuPasteAsPlainText: "Colar como texto simples",
        contextMenuDelete: "Excluir",
        contextMenuSelectAll: "Selecionar tudo",

        // Tabela
        tableGroupInsert: "Inserir",
        tableGroupMove: "Mover",
        tableGroupDelete: "Excluir",
        tableAlignLeft: "Alinhar à esquerda",
        tableAlignCenter: "Centralizar",
        tableAlignRight: "Alinhar à direita",
        tableInsertRowAbove: "Inserir linha acima",
        tableInsertRowBelow: "Inserir linha abaixo",
        tableInsertColumnLeft: "Inserir coluna à esquerda",
        tableInsertColumnRight: "Inserir coluna à direita",
        tableMoveRowUp: "Mover linha para cima",
        tableMoveRowDown: "Mover linha para baixo",
        tableMoveColumnLeft: "Mover coluna para a esquerda",
        tableMoveColumnRight: "Mover coluna para a direita",
        tableDeleteRow: "Excluir linha",
        tableDeleteColumn: "Excluir coluna",
        tableDeleteTable: "Excluir tabela",

        // Outros
        inlineMathEmptyState: "Fórmula LaTeX",
        mathBlockEmptyState: "Clique para editar a fórmula LaTeX",
        inputLatex: "Digite a fórmula LaTeX",
        mermaidEmptyState: "Clique para editar o diagrama Mermaid",
        inputMermaid: "Digite o código do diagrama Mermaid",
        imageCompatibilityRiskHover: "{ext} pode ter diferenças de compatibilidade em alguns sistemas ou visualizações e falhar ao renderizar corretamente",
        imageRawLargeFileHover: "{ext} é um arquivo RAW de câmera (arquivo grande) e pode carregar ou pré-visualizar lentamente; considere converter para JPG/PNG/WebP ou manter a largura dentro de {maxWidth}px",
        imageLargeFileHover: "O tamanho da imagem é de cerca de {size} (≥ 50 MB); carregar ou rolar pode ser mais lento",
        imageCaption: "Legenda",
        imagePlaceholder: "Adicionar uma legenda…",
        convertLinkToImage: "Converter em imagem",
        imageRenderFailed: "Não é possível exibir a imagem {ext}. Converta-a para JPG e insira novamente.",
        specialImageMenu: {
            convertToJpg: "Converter para JPG",
            convertToPng: "Converter para PNG",
            compressImage: "Comprimir imagem",
            convertAllFailed: "Converter todas as imagens com falha",
            compressAll: "Comprimir todas as imagens",
        },
        specialImageSavedToast: "{fileName} salvo e link atualizado (original mantido)",
        specialImageNeedSavedDocToast: "Salve o documento antes de converter ou comprimir imagens",
        specialImageActionFailedToast: "Falha ao converter ou comprimir a imagem; original mantido",
        specialImageBatchSummaryToast: "Concluído: {converted} convertidas, {skipped} ignoradas, {failed} com falha",

        copied: "Copiado",
        copy: "Copiar",

        // URL
        displayText: "Texto de exibição",
        URL: "URL",
    },

    modal: {
        okBtn: "OK",
        cancelBtn: "Cancelar",
        shortcutHint: " + Enter para confirmar",
        syntaxError: "Erro de sintaxe; verifique e tente novamente"
    },

    document: {
        closeUnsavedTitle: "Salvar alterações em {name} antes de fechar?",
        closeMissingTitle: "O arquivo original {name} não existe mais. Deseja salvá-lo como um novo arquivo antes de fechar?",
        saveBtn: "Salvar",
        discardBtn: "Descartar",

        externalModifiedTitle: "{name} foi modificado externamente. Recarregar do disco?",
        externalModifiedDesc: "O documento atual tem alterações não salvas. Recarregar substituirá as edições na memória.",
        reloadBtn: "Recarregar",
        keepCurrentBtn: "Manter atual",
        conflictTooltip: "Modificado externamente no disco",

        saveFailedTitle: "Falha ao salvar {name}. Salvar como?",
        saveAsBtn: "Salvar como",
        missingTooltip: "Arquivo original ausente ou pasta não encontrada",

        openFailedTitle: "Falha ao abrir {name}"
    },

    statusBar: {
        // Tooltips da barra lateral
        editor: "Modo editor",
        editorDescription: "Editar documentos Markdown",
        notebook: "Modo caderno",
        notebookDescription: "Organizar e gerenciar notas",
        outline: "Estrutura",
        folder: "Pasta atual",

        // Contagem de palavras / estatísticas
        wordCountTitle: "Contagem de palavras",
        char: "caractere",
        chars: "caracteres",
        word: "palavra",
        words: "palavras",
        block: "bloco",
        blocks: "blocos",
        line: "linha",
        lines: "linhas",
        hour: "hora",
        hours: "horas",
        minute: "minuto",
        minutes: "minutos",
        readingTime: "Tempo estimado de leitura",
        saved: "Salvo",
        unsaved: "Não salvo",
        createdAt: "Criado",
        modifiedAt: "Modificado",
        notSaved: "Ainda não salvo",

        // Textos de alternância de modo
        editMode: "Modo de edição",
        readOnlyMode: "Somente leitura",
        focusMode: "Modo foco",
        typewriterMode: "Modo máquina de escrever",
        sourceMode: "Código-fonte",
        exitSourceMode: "Sair da visualização de código-fonte",

        // Textos de tooltip
        tooltipLock: "Bloquear documento (somente leitura)\nEvita edições acidentais para leitura segura.",
        tooltipUnlock: "Desbloquear documento (editável)\nRestaura o documento para o estado editável.",
        tooltipFocusMode: "Modo foco\nEscurece o texto ao redor e destaca o parágrafo atual.",
        tooltipTypewriterMode: "Modo máquina de escrever\nMantém a linha de digitação atual centralizada verticalmente na tela.",
        tooltipSourceEnter: "Modo de código-fonte\nVisualize e edite a sintaxe Markdown bruta diretamente.",
        tooltipSourceExit: "Sair do modo fonte\nClique para voltar à visualização de rich text.",
        tooltipWordCount: "Contagem de palavras"
    },
    sidebar: {
        outline: "Estrutura",
        recent: "Recentes",
        folder: "Pasta",
        parentDirectory: "Pasta pai",
        emptyOutline: "Sem estrutura",
        noFolder: "Não salvo",
    },

    emoji: {
        ui: {
            searchPlaceholder: "Buscar emoji",
            recommended: "Recomendados",
            recently: "Usados recentemente",
            noResults: "Nenhum emoji correspondente",
            role: "Função",
        },
        role: {
            default: "Geral",
            technical: "Tecnologia e engenharia",
            business: "Negócios e gestão",
            marketing: "Marketing e comunicação",
            education: "Educação e pesquisa",
            medical: "Medicina e saúde",
        },
        roleDescription: {
            default: "Para notas diárias, diários pessoais, listas e trabalho geral",
            technical: "Para desenvolvedores, engenheiros, profissionais de TI e pesquisadores técnicos",
            business: "Para gerentes de projeto, líderes empresariais, administradores, RH, finanças e área jurídica",
            marketing: "Para marketing, vendas, estratégia de marca, criadores de conteúdo e designers",
            education: "Para estudantes, professores, instrutores, pesquisadores acadêmicos e trabalhadores do conhecimento",
            medical: "Para médicos, enfermeiros, farmacêuticos, pesquisadores médicos e profissionais de saúde",
        },
        category: {
            status: "Status e alertas",

            default: {
                documents: "Documentos e organização",
                tasks: "Tarefas e progresso",
                schedule: "Tempo e agenda",
                communication: "Comunicação e colaboração",
                daily: "Vida diária",
                nature: "Natureza e viagens",
                creativity: "Criatividade e hobbies",
            },
            technical: {
                development: "Desenvolvimento e código",
                devices: "Sistemas e dispositivos",
                engineering: "Engenharia e construção",
                debugging: "Depuração e solução de problemas",
                network: "Rede e conectividade",
                security: "Segurança e permissões",
                release: "Versões e lançamentos",
            },
            business: {
                projects: "Projetos e metas",
                meetings: "Reuniões e agendamento",
                documents: "Documentos e fluxos",
                finance: "Finanças e orçamento",
                compliance: "Contratos e conformidade",
                team: "Equipes e RH",
                operations: "Operações e logística",
            },
            marketing: {
                branding: "Marca e comunicação",
                design: "Criatividade e design",
                content: "Conteúdo e escrita",
                promotion: "Marketing e promoção",
                sales: "Clientes e vendas",
                analytics: "Análises e crescimento",
                media: "Fotografia e mídia",
            },
            education: {
                learning: "Aprendizado e cursos",
                teaching: "Ensino e salas de aula",
                knowledge: "Conhecimento e notas",
                research: "Pesquisa e experimentos",
                science: "Matemática e ciência",
                achievements: "Conquistas e avaliação",
                thinking: "Reflexão e exploração",
            },
            medical: {
                diagnosis: "Diagnóstico e sintomas",
                treatment: "Cuidado médico e tratamento",
                medication: "Medicamentos e receitas",
                anatomy: "Corpo humano e anatomia",
                examination: "Exames e métricas de saúde",
                wellness: "Saúde e bem-estar",
                protection: "Pesquisa médica e proteção",
            },
        },
    },

    export: {
        exportHtmlSuccess: "HTML exportado",
        exportHtmlError: "Falha ao exportar HTML",
        exportHtmlNoDoc: "Nenhum documento aberto",
        exportHtmlEditorNotReady: "Editor não está pronto — não é possível exportar",
        exportHtmlPartialImageFailed: "Exportado, mas {count} imagens falharam ao copiar",
        exportHtmlDefaultTitle: "Documento sem título",
        exportPDFSuccess: "PDF exportado",
        exportPDFError: "Falha ao exportar PDF",
    },

    notebook: {
        collapseSidebar: "Recolher barra lateral",
        expandSidebar: "Expandir barra lateral",
        newSection: "Nova seção",
        newSectionGroup: "Novo grupo de seções",
        newNotebook: "Novo caderno",
        openNotebook: "Abrir caderno",
        newPage: "Nova página",
        sortNone: "Nenhum",
        sortAlphabetical: "Alfabética",
        sortCreatedAt: "Data de criação",
        sortUpdatedAt: "Data de modificação",
    }
}
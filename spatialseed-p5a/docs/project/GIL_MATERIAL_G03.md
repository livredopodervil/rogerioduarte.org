# G03 — fonte GIL no material nativo (candidato experimental)
Autor: Rogerio Duarte. Assisted-by: OpenAI Codex.

GIL é uma fonte dos mapas de superfície. O inspector M4 continua a usar `appearance.maps.m2.set`; a mesma operação está registrada para procedimentos. `gil:{version:1,source,resolution,opaque,rate,phase,alphaTest}` é um descritor de mapa, não um novo formato de objeto. O documento GIL original é preservado. Não se cria outro interpretador: instala-se uma cópia do grafo de módulos do runtime GIL que já estava instalado no telefone, sem alterar a GIL original. A validação rejeita sintaxe inválida e recursos gráficos não renderizáveis (assets externos não suportados nesta fatia). A versão GIL instalada tem os limites e recursos efetivamente implementados em seu compilador, sem prometer recursão adicional.

Editor: abra Material · mapas e texturas (M4), mapa Cor base, fonte GIL animada (G03). Exemplo: árvore ao vento; Aplicar mapa. Há também botões Criar plano GIL e Criar cross billboard GIL (dois planos nativos perpendiculares, sem agrupamento automático). A criação usa comandos públicos, em etapas, com Undo nativo; se houver falha parcial, os objetos criados permanecem editáveis. Use uma cena de teste. UV e navegação existentes são preservados. CanvasTexture usa flipY=true por padrão, como a textura de imagem do editor. Cor branca evita tintura indesejada no exemplo. O material base com fundo transparente usa recorte alfa; sem alterar o modelo de iluminação existente.

Tempo: domínio world já existente; preview amostrado a 12 Hz, sem RAF próprio ou fila ilimitada; captura aguarda quadro exato. Descritores idênticos compartilham uma textura através de RefCountCache; diferentes UV, fase, resolução e outros parâmetros podem criar superfícies adicionais; a compilação continua compartilhada. Não é benchmark GPU. Sem prometer economia constante para quaisquer fases. Campos UV e novos controles ainda numéricos, como o inspector M4 original. As expressões internas do documento GIL usam o avaliador existente; expressões parametrizadas dos novos campos de material por instância, agrupamento automático do cross, billboard voltado à câmera, validação de ida e volta .ssbin e teste visual Android são pendências explícitas. Não alteramos a proteção R5, gestos, geometria, formato nem publicação remota. Não substituir `main`.

Instalação: verificação de HEAD, arquivos reais e hashes; backup local, rollback com hashes; gera precache com ferramenta nativa e verifica --check. Novo build 20261214-gil-material-g03. Use uma origem local nova, não apague IndexedDB. O código não foi executado no editor Android pelo assistente. O instalador executa o teste com compilador GIL real local e gates de cache; falhas revertem os arquivos tocados.

G03c: separar compilação e descritor GIL (`gil-program`, documento) do cache de projeção (`gil-texture`, renderer-three); registrar ambos e o host de áudio já instalado (`acoustic-runtime`, platform-web) no mapa canônico. APIs públicas index.js, sem modificar a baseline de dívida. A adaptação de canvas permanece no lado de projeção; futura injeção pelo host não é concluída nesta fatia.


## G03d — fronteiras arquiteturais
- API pública de personagem exporta o resolvedor de recursos já existente; o bootstrap passa a usar a mesma entrada pública do backend.
- LocalBoundsScale reexporta os quatro símbolos pela API pública math-affine, sem modificar as fórmulas.
- Catálogo inicial de experimentos é classificado como diagnóstico **somente** quando os importadores locais confirmam uso exclusivamente diagnóstico e o gerador original já o exclui do cache. Nenhum catálogo ou experimento removido ou ativado automaticamente.
- Não altera auditor, baseline, perfil de produção ou proteção de sessão R5. G03d exige ambos os gates e precache aprovado antes de aceitar o patch.
- Validação visual, billboard orientado para a câmera e expressões GIL nos parâmetros continuam pendentes.

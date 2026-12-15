# R14 — execução incremental, primeira intervenção

Evidência R13: original 21 FPS, estático 30,33 FPS; CPU WebGL 13–14 ms/quadro, GameRuntime 13–14 ms. Início nativo 4,792 s; gesto áudio 2,5 ms.

- A política de colisão continua no GameRuntime. A projeção recebe um predicado antes de calcular revisão e recursos; sólidos e sensores continuam incluídos.
- A escala idêntica e a matriz efetiva idêntica não reexecutam a sincronização recursiva do visual.
- A preparação GIL em jogo não comprime quadros e aplica o orçamento agregado a hits e misses. Pré-cálculo explícito e captura exata preservados.
- Cache GLB existente reutilizado pelos recursos de composição; cada ocorrência recebe clone esquelético próprio, remapeamento UUID e mixer independentes.
- Interface oculta não consulta comandos de autoria durante o jogo. O comando nativo publica etapas de carregamento; a interface apenas as apresenta. O áudio não é aguardado.

Não modifica taxa de simulação, geometria, LOD, densidade, resolução, materiais, combate ou sombras. Não equivale a um novo scheduler, a cache de consultas de colisão ou a zero trabalho em repouso: simulação, personagens animados e renderização ainda têm dependências temporais. Próximos passos dependem do R13 antes/depois, inclusive GPU timer query e revisão de sombras.

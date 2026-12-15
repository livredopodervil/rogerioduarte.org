# G01 — núcleo de textura GIL compartilhada (experimental, não conectado)
Autor: Rogerio Duarte. Assisted-by: OpenAI Codex.
Base recuperada: 88e42c0fc2e70798d76eacf2d85ffe45667a5cc3. Preserve o working tree existente. Não altera a aplicação, a persistência ou o PWA nesta etapa.

## Contrato de integração
- GIL é fonte de textura, não novo tipo de geometria nem novo interpretador. Manter todos os slots/mapas e propriedades do material existente; a escolha da fonte é independente dos parâmetros UV, cor, opacidade e demais mapas.
- Reutilizar AssetStore e content IDs, AppearanceRuntime, MaterialMapBatch, AppearanceBindingService, ThreeResourceCache e BatchMaterialCache. O documento, inclusive grupos, pivôs, repetições e recursão suportados pela GIL, permanece íntegro. Não expandir instâncias no documento. A capacidade recursiva efetiva do runtime ainda requer teste real.
- A biblioteca G01 recebe compilador, alocador, rasterizador e invalidator do host. A origem temporal é o relógio existente (inclusive seek/capture). Não cria RAF. `update` deve ser aguardado antes de captura exata. Em reprodução, o host deve limitar a fila (não solicitar quadros indefinidamente enquanto um está pendente).
- Compartilha programa por fonte e superfície por fonte, resolução, fundo e canal temporal. Canais sincronizados exigem um tempo comum. Se uma instância exigir tempo distinto, resolve-se outro canal; o orçamento limita pixels. O custo de draw calls, geometria e fill-rate não é eliminado. `release` elimina recursos após último usuário e conclusão do raster.
- Os parâmetros afins e expressões devem usar **o avaliador nativo do SpatialSeed**, não `eval`, não outro parser. Persistir AST/expressão original nos contratos de domínio, resolver números no contexto de tempo, índice, variáveis e pivôs efetivamente disponível; validar limites. O G01 aceita apenas números já resolvidos na fronteira de renderização; não implementa expressões de material por si.
- Não modificar `.spatialseed`/`.ssbin` antes de inspecionar normalização e validação dos assets de textura. O G01 não escreve documentos. Não incluir fonte duplicada em cada ocorrência.
- UV transform por material, não por documento GIL. Se o cache Three precisar de views de textura com UV/sampler diferentes, verificar compartilhamento de `Source`/GPU e contabilizar duplicações efetivas; nunca modificar globalmente a textura de outra instância.
- Transparência: a convenção experimental do Studio remove o primeiro rect do SVG ao pedir fundo transparente. Verificar que o renderer GIL real de fato emite um rect de fundo. Não ampliar suporte a recursos externos arbitrários.

## Aceitação
G01: testes Node de pool, deduplicação 1000 leases, canais, seeks, liberação, falhas e limites. Mock de compilação/canvas; não benchmark GPU. Smoke da GIL real com árvore é separado. G02: conectar fluxo nativo de textura, inspector/CLI/procedimentos, preservação de parâmetros afins, JSON e ssbin, DAG e árvore recursiva, captura determinística, medir consumo real e testar Android. Nenhuma alteração a gates, roadmap, PWA ou código de aplicação para simular integração concluída.

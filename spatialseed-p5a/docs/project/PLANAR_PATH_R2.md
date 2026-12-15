# Caminho semântico R2 — figuras independentes

Concepção: Rogério Duarte. Implementação assistida por ChatGPT. Base: ZIP local HEAD `88e42c0fc2e70798d76eacf2d85ffe45667a5cc3`, com Retângulo R1 aplicado e hashes conferidos. Sem versões antigas, sem mudança de schema e sem publicação.

## Decisão e evidência

A decisão D-050 já separa `SketchDescriptor` (pontos locais XY, primitiva, fechamento, papéis) do provider visual. Entretanto `PlanarSketchController.create` enviava todo contorno `tube` para `StrokeFusionService.createStroke`, inclusive se `autoFuse:false`. O serviço reancorava o tubo pelo primeiro ponto em coordenadas mundiais, mas persistia o sketch ainda no referencial local original. Quando agrupava traços, também podia descartar o sketch. Isso ameaça independência e resolução de perfis.

R2 usa o comando público existente `object.create.configured` para todas as figuras planares. A criação inicial dos contornos tubulares de linha, polilinha, retângulo e polígono deriva os pontos do mesmo `SketchDescriptor`; a R1 preserva seus cantos. As opções planares legadas `autoFuse` e `fusionTolerance` continuam aceitas, sem efeito nesse fluxo. `PathSketchController`, `StrokeFusionService` e `TubeGeometryProvider` não são modificados. A fusão do desenho livre continua disponível conforme sua configuração. Não há migração de objetos antigos.

## Validação efetivamente executada

Node 22.16.0, vendor original. Novo teste de regressão com persistência real e resolução de referências em plano oblíquo: falhou na R1 (6/7), passou na R2 (7/7). Cria duas instâncias de cada uma das sete ferramentas (inclusive contato/sobreposição e opções autoFuse true/false), confirma IDs distintos, preservação de caminho, perfil, coplanaridade, quatro cantos e pontos do contorno tubular derivados do sketch. Confirma duas larguras de traço preservando o esboço retangular e a fusão de dois traços livres sem afetar as figuras. Testes de preenchimento e gestos G2a aprovados. Runtime integral: R1 742/747; R2 743/748; as mesmas cinco falhas de personagem/jogo, e três casos DOM omitidos. Sem regressão nova detectada nessa execução. Não equivale a validação do navegador, de FPS ou de todo o conjunto de gates.

## Escopo ainda pendente

O formato persistido continua contendo `geometry` visual e `sketch`; o tipo visual ainda pode ser `tube`, `ring` ou `shape`. A R2 não introduz um tipo persistente `path` independente do estilo, nem modifica a edição de vértices do esboço; editar diretamente a malha pode invalidar o sketch conforme D-050. Também não muda os caminhos livres 3D, seus bundles, sua compacidade, o plano ativo, o HUD ou as regras de extração legada. A alteração de estilo/espessura de um caminho existente com regeneração sincronizada e a autoridade única para caminhos 2D/3D são a próxima fatia: reutilizar contratos existentes, preservar IDs, transformações e história, evitar migração destrutiva. Requer testes de edição, persistência, referências, fusão livre e desempenho real.

## Aceitação no dispositivo

Desenhar retângulos e polígonos encostados; selecionar e transformar cada figura separadamente; usar contorno como perfil/caminho; testar desenho livre com fusão habilitada; conferir retângulos inclinados, preview, undo/redo, salvar e reabrir. Ainda não verificado no Android. Aumento de objetos independentes em cenas densas pode afetar desempenho; não alegar equivalência de FPS sem medição.

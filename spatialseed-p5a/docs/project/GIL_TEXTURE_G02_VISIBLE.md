# G02 visível — textura GIL + cross billboard + billboard para câmera

Objetivo desta etapa: entregar **algo imediatamente visível** no SpatialSeed local, sem esperar toda a integração do inspetor e do formato de documento.

## O que este pacote adiciona

- uma página de laboratório dentro do próprio repositório do SpatialSeed:
  - `apps/web/labs/gil-billboards-g02.html`
  - `apps/web/labs/gil-billboards-g02.mjs`
- demonstração de três casos:
  1. **plano comum** com textura GIL animada;
  2. **cross billboard** com dois planos ortogonais compartilhando a mesma textura;
  3. **billboard para câmera** que copia o `quaternion` da câmera a cada quadro.

## Escopo

Esta etapa é deliberadamente **segura e aditiva**:

- não substitui a interface principal;
- não mexe no formato `.spatialseed`;
- não altera a persistência;
- não altera a proteção R5;
- não toca no PWA nem no fluxo de publicação.

## Motivação

O pedido foi ter algo visível "pelo amor de Deus" para confirmar:

- a textura GIL realmente aparecendo como material;
- a viabilidade de compartilhamento de textura entre instâncias;
- o comportamento do cross billboard;
- o comportamento do billboard sempre voltado para a câmera.

## Limitação conhecida

Ainda **não** é a integração final no editor/documento. O próximo passo, se esta etapa for aprovada, é ligar esses conceitos ao documento SpatialSeed, ao inspetor e aos parâmetros afins/expressões já existentes.

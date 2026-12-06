# Prévia visual 2 — 06/12/2026

## Objetivo e direção

Revisão isolada após avaliação do autor: cores mais intensas, bordô, laranja e
preto com presença; fotografias sangrantes; tipografia como composição; Nova
Tipografia, referências suíças/russas e curvas em cúspide das referências gráficas
enviadas. Retrato principal: último da sequência, com mão em perspectiva.
Fotografias coloridas complementam a abertura em preto e branco.

Retícula AM de ponto redondo: cobertura de tinta calculada a partir dos tons da
imagem, com grade a 45°. Círculos crescem, se unem nas sombras e deixam o suporte
aparente nos claros. Pitch de 6 pixels CSS, sem simular lineatura física de papel.
Não usa opacidade de textura regular sobre foto contínua. Originais preservados.

## Base e alterações

Repositório verificado: https://github.com/livredopodervil/rogerioduarte.org.git
Checkout: /workspace/scratch/c94f846ef1bb/site
Branch: work/analytics-ga4
HEAD: 1fd26bf8b79bee03bde94ef28d766b3e8fb99f89
365 arquivos rastreados já modificados antes desta revisão; preservados.
Nenhuma alteração nova em index.html, integrações Analytics ou aplicações.

Arquivos novos desta revisão:

- scripts/revisar_previa_visual_v2.py: extrai conteúdo da prévia v1, conserva os
  projetos e monta pacote v2 sem alterar a entrada pública.
- previews/v2/composicao.css: composição, fontes locais e responsividade.
- previews/v2/interacao.js: retícula tonal e abertura voluntária de demonstrações.
- previews/v2/testar-reticula.mjs: verificação objetiva de cobertura tonal.
- assets/retratos-pessoais/: sete arquivos originais e manifesto de procedência.
- assets/fontes-previa/: Nimbus Sans/Narrow sem modificação, com licença integral.

Entrada adicional do gerador: ../rd-previa-20261206 (pacote v1 preservado).
Saída: ../rd-previa-v2-20261206 e ZIP com o mesmo nome.
HTML e estilos/scripts gerados são legíveis e editáveis dentro do pacote.

## Verificação efetivamente realizada

- Sintaxe Python e JavaScript, todos os scripts inline.
- 35 IDs únicos, 15 âncoras e referências aria-labelledby válidas.
- Recursos locais presentes, hashes do manifesto e integridade do ZIP.
- Sete fotografias com hash idêntico ao original fornecido.
- Retícula: branco sem pontos, cinza médio 49,495% de cobertura e preto 100%,
  medidos por amostragem espacial independente do cálculo dos raios.
- ZIP extraído em pasta temporária; iniciar.sh executado a partir de /tmp.
  Servidor iniciou em porta livre e entregou HTML e fotografia com HTTP 200.
- Conferência visual no navegador cloud: abertura, trajetória, artes/retícula,
  layouts de 320 e 390 pixels em iframes, menu móvel, navegação pelas seções,
  contato, caderno e retorno à apresentação.
- Sem erro de aplicação observado; logs de erro disponíveis eram da extensão
  do navegador, identificados pelo URL chrome-extension://.

Limites: não executado no Android físico. Não testada nova integração com
SpatialSeed. As aplicações e vídeos externos só carregam ao tocar; sua operação
remota não faz parte da validação desta revisão.

## Estado das três cópias e próximos passos

Agente: fontes e pacote v2 presentes neste ambiente.
Usuário: prévia anterior avaliada; instalação da v2 ainda depende do download.
GitHub: nenhuma publicação, commit ou push nesta revisão.
Próximo passo: autor abrir v2 no Termux e avaliar composição e enquadramentos.
Reversão: encerrar o servidor da v2 e usar a pasta preservada da v1.

Referência técnica consultada e aberta:
Adobe, Prepress Terms, páginas 3–4:
https://www.adobe.com/studio/print/pdf/prepress_terms.pdf

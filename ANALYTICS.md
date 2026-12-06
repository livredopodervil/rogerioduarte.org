# Google Analytics do site

## Escopo e operação

O identificador fornecido pelo autor fica em `js/analytics.js`. As páginas HTML
carregam esse arquivo com `defer`; o carregador do Google é assíncrono. A
inicialização é única por documento e só funciona em HTTPS nos domínios
`rogerioduarte.org` e `www.rogerioduarte.org`. Testes locais, arquivos offline e
cópias em outros domínios não enviam métricas.

Todas as páginas HTML do site recebem a referência central, inclusive jogos,
laboratórios e documentos. Páginas em iframe podem registrar visualizações
próprias; visualizações não equivalem a pessoas diferentes. Bloqueadores e
falhas de rede podem impedir a coleta. Não há recuperação de visitas passadas.
O código não acessa documentos de autoria, console, IndexedDB ou dados de cenas.

Para novos arquivos ou páginas regeneradas, execute a partir da raiz real do
checkout:

```sh
python3 scripts/configurar_analytics.py
python3 scripts/configurar_analytics.py --check
node scripts/testar_analytics.mjs
git diff --check
```

O compilador editorial inclui a referência automaticamente nas páginas futuras.
O instalador resolve o lote antes de escrever, preserva os bytes originais fora
da inclusão e recusa checkouts incompletos ou referências duplicadas.

## Validação e publicação

Os testes locais verificam cobertura, preservação dos documentos, inicialização
idempotente, consistência do ID, carregamento assíncrono e ausência de coleta
fora dos domínios de produção. Eles não comprovam recebimento pelo Google nem
substituem a validação dos aplicativos ou de seus caches PWA.

Antes de publicar, conferir os manifestos e caches dos aplicativos que incluem
HTML alterados; uma PWA com HTML antigo em cache pode não carregar a tag.
Não apagar dados ou armazenamento dos visitantes para atualizar a medição.

Depois de uma publicação autorizada, abrir páginas distintas do site e verificar
os eventos `page_view` e seus caminhos no relatório Realtime da propriedade já
existente. O recebimento de eventos e o acesso ao painel ainda dependem dessa
verificação em produção. Não foram medidos custos reais de rede ou CPU no celular.

Para desfazer uma integração commitada, usar um commit de reversão; a publicação
da reversão depende de autorização. Antes de commitar, a inclusão pode ser
removida pelo diff revisado, preservando outras alterações locais.

## Referência oficial

https://support.google.com/analytics/answer/9304153?hl=pt-BR

# Rogério Duarte — site pessoal e laboratório visual

## Estrutura pública

| URL | Função |
| --- | --- |
| `/` | Página inicial limpa, apresentação pessoal, atuação, projetos, interesses e contato |
| `/laboratorio/` | Portal 3D existente, com seis dodecaedros interconectados |
| `/projetos/telemedicina/` | Projeto técnico de Telemedicina, biblioteca de 8 documentos e simuladores |

A página inicial aprovada em 06/12/2026 usa CSS, JavaScript e SVG inline,
fontes locais Nimbus Sans/Narrow e fotografias fornecidas pelo autor. A abertura
integra título em perspectiva e fotografia sangrante; seis seções são acessadas
pelo índice com miniaturas. A retícula tonal AM reconstrói uma fotografia a partir
da cobertura de tinta, sem textura uniforme sobreposta. Há fallback para a foto
original quando Canvas não estiver disponível.

A interface usa recursos locais. Vídeos e demonstrações externas carregam apenas
após um clique. O Analytics central carrega somente em HTTPS no domínio público;
ver `ANALYTICS.md`. A licença das fontes fica em `assets/fontes-previa/LICENCA.txt`.
A página aprovada está em `index.html`; os geradores antigos de prévia não devem
sobrescrevê-la como parte de uma atualização editorial.

## Adaptação do portal original

- O `index.html` antigo foi preservado como `laboratorio/index.html`.
- `<base href="../">` mantém funcionando os caminhos de imagens, temas, manifesto e scripts do site original.
- A resolução de URL no motor `js/site-v10.js` passou a usar `document.baseURI` no painel de detalhe para abrir projetos corretamente em `/laboratorio/`.
- Os links de retorno em `projetos/telemedicina/index.html` agora apontam para `/laboratorio/#telemedicina-N` (e não para a nova capa pessoal).
- Nenhum dos módulos `modules/*.js` precisou ser reescrito nesta etapa. O mapa 3D e a geometria permanecem iguais.

## Teste local no Termux

Extraia o pacote em um diretório novo, que **não seja** um checkout de produção:

```sh
mkdir -p "$HOME/rogerioduarte-home-v1"
python -m zipfile -e "$HOME/storage/downloads/rogerioduarte-site-home-v1.zip" "$HOME/rogerioduarte-home-v1"
cd "$HOME/rogerioduarte-home-v1"
python verificar_integracao.py
python -m http.server 8094 --bind 127.0.0.1
```

Abra:

- `http://127.0.0.1:8094/`
- `http://127.0.0.1:8094/laboratorio/`
- `http://127.0.0.1:8094/projetos/telemedicina/`

**Importante:** o motor 3D permanece dependente de Three.js obtido pela CDN `cdn.jsdelivr.net`. A página inicial, os documentos e a área editorial não precisam da CDN. Teste o WebGL, as texturas e as conexões no seu navegador antes de publicar.

## Publicação

Não foi realizado commit ou push. O ZIP contém a árvore do site para validação. Faça backup da versão atual e só então substitua o conteúdo do repositório de publicação, preservando `CNAME` e `.nojekyll`.

## GIL, leitura e backup da home anterior

A home carrega o componente existente em
`projetos/gil-notebook/home-gil/home.mjs` e sua folha de estilos. Quatro cartões
recebem cenas GIL; a abertura mantém a fotografia aprovada. Os botões de leitura
usam a síntese de voz do navegador em pt-BR. A reprodução depende de suporte e
voz disponíveis no dispositivo. Pausa das animações e preferência por movimento
reduzido são respeitadas.

`index-anterior-20261206.html` é uma cópia íntegra da home remota anterior,
conservada na raiz para que seus caminhos relativos continuem válidos. Os
geradores de prévia estática são históricos: não devem sobrescrever a home de
produção e remover os hooks GIL/TTS.

Verificação: `node scripts/testar_home_gil.mjs`,
`python scripts/testar_publicacao_home_v2.py` e os testes de Analytics.
O pacote Termux executa a publicação já autorizada com o acesso do próprio
aparelho. A confirmação de implantação ocorre por hashes dos arquivos públicos.

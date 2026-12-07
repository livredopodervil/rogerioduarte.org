# Miniatura social — correção incremental

Publicação principal confirmada: main remoto em c69c18bb6db39161ae60a135267352bfa024c05f.
HTML servido pelo domínio conferido diretamente com parâmetro de atualização;
a página nova está publicada. O índice do mecanismo de busca ainda retornava
uma versão anterior e não foi usado como estado da publicação.

Ajuste limitado ao head da home e à imagem social: JPEG 1200 × 630 capturado
da própria composição HTML/CSS aprovada, preservando as fotografias. Imagem em
assets/rogerio-duarte-home-v2-20261206.jpg, URL nova; Open Graph com tipo,
dimensões e secure_url; Twitter card com título, descrição, imagem e alt próprios.
Nenhuma alteração no body, GIL, TTS ou demais páginas.
A prévia foi renderizada e inspecionada no navegador. A correção será publicada
pelo Termux do autor; caches de redes sociais não foram purgados nem verificados.
Pacote incremental deve conferir main na base c69c18b e recusar divergências.

---

# Retomada — publicação pelo Termux, GIL e leitura

O autor reiterou a autorização de publicar e escolheu executar no próprio
aparelho, usando sua autenticação. Não solicitar novamente aprovação de conteúdo
nem credenciais no chat. A uniformização visual das subpáginas, tradução e
avaliação de consumo ficaram para depois.

Restaurados na nova home: stylesheet e módulo originais de home-gil, quatro
cartões de projetos animados e 34 botões de leitura dos parágrafos em pt-BR.
A fotografia da abertura foi mantida. A leitura para ao trocar de seção.
O backup index-anterior-20261206.html preserva exatamente os bytes da home remota
1fd26bf8b79bee03bde94ef28d766b3e8fb99f89 (antes de Analytics), SHA-256
 d5cb292d37cf124fce6b72b3159b5e2c18cf07c9ad70b54ecdc099ffd1c9573b.
O instalador Analytics preserva esse arquivo histórico deliberadamente.

Validação: cenas compiladas/renderizadas em tempos distintos, teste funcional de
TTS com sintetizador controlado, testes de Analytics, retícula e integridade.
Navegador: quatro SVG GIL montados, animação observada nos cartões visíveis,
pausa/retomada funcionando e botões de leitura presentes. Não foi possível
confirmar áudio audível no navegador cloud; verificar a voz no Android.

Publicador para o aparelho: scripts/publicar_home_v2_termux.py.
Testado em Git local descartável: push atômico de main e backup, repetição segura,
recusa de main que avançou. Não altera checkouts existentes, não usa force/reset/
merge e não coleta credenciais. Pacote contém bundle Git e prévia autocontida.
A versão só estará publicada após o script do usuário confirmar o push e Pages.
Até esta anotação, main remoto continuava em 1fd26bf; nenhum push teve sucesso.

---

# Estado atual — publicação autorizada em 06/12/2026

O autor aprovou explicitamente a prévia 2 e autorizou a publicação no GitHub Pages.
A tradução para inglês ficou para outra etapa. O texto permanece em português.

Branch de publicação: work/publicar-home-v2.
Base remota conferida: 1fd26bf8b79bee03bde94ef28d766b3e8fb99f89.
Analytics separado em commit temático; a nova home substitui index.html e usa
assets/retratos-pessoais, assets/fontes-previa e assets/home-v2.
CNAME, laboratório 3D, projetos, dados e histórico foram preservados.
Marcações de prévia/noindex removidas; metadados públicos e Analytics integrados.
Detalhes da aprovação e validação visual em previews/v2/HANDOFF.md.

Publicação remota ainda pendente: nesta preparação, a CLI GitHub não tinha sessão
autenticada e o navegador exibia Sign in. Nenhuma confirmação extra do conteúdo
é necessária; falta somente obter o acesso necessário e enviar os commits.
Não declarar publicado sem confirmar o envio e o conteúdo servido no domínio.
Eventos recebidos no painel do Analytics ainda não foram verificados.

As seções abaixo preservam o histórico de preparação anterior à aprovação.

---

# Continuidade — Analytics e apresentação pessoal

## Base verificada nesta sessão

- Repositório: `https://github.com/livredopodervil/rogerioduarte.org.git`.
- Base: `1fd26bf8b79bee03bde94ef28d766b3e8fb99f89`, branch remoto `main`.
- Branch local de preparação: `work/analytics-ga4`.
- Página inicial publicada comparada com `HEAD:index.html`: bytes idênticos antes
  das alterações. SHA-256: `d5cb292d37cf124fce6b72b3159b5e2c18cf07c9ad70b54ecdc099ffd1c9573b`.
- Cópia de trabalho do autor não acessada. A cópia desta sessão foi clonada do
  repositório público e usa checkout parcial com todos os HTML materializados.
- Nenhum push, merge ou publicação foi autorizado ou executado nesta sessão.
- A CLI GitHub não tem sessão autenticada nesta cópia de trabalho.

## Autorização e estado do Analytics

O autor escolheu Google Analytics, forneceu o ID `G-C85JWRGKH5` e pediu cobertura
de todas as páginas. A propriedade do site já existia em outra conta Google;
nenhuma propriedade nova foi criada pelo assistente.

Implementados localmente: carregador central, inclusão nos HTML existentes,
instalador verificável e suporte no compilador editorial. As verificações de
cobertura e de preservação do conteúdo passaram para os 364 HTML da base.
Passaram também os testes isolados de inicialização e a verificação do diff.
Recebimento real no Analytics, comportamento em navegador e atualização dos
caches PWA não foram validados. Conferir `ANALYTICS.md` antes de promover.

Próximos passos: concluir a revisão de cache PWA nos aplicativos afetados,
preparar candidato/patch e revisão; obter acesso autenticado e autorização de
publicação; confirmar o recebimento em Realtime após publicar. Não declarar a
integração ativa enquanto não estiver publicada e verificada.

## Redesenho — requisitos fornecidos pelo autor

Ainda em definição; nenhum redesenho foi aplicado.

Orientação mais recente: discutir primeiro as ideias gerais, deixando a redação
para depois. O autor delegou a composição do texto a partir das informações
ditadas; não interromper a conversa repetindo versões da apresentação.
Usar redação direta, substantivos e fatos; pouca primeira pessoa, sem autoelogio,
publicidade, excesso de adjetivos ou fórmulas recorrentes de escrita de IA.
Correção posterior: redigir a apresentação em terceira pessoa, por exemplo
"Rogério Duarte é médico e analista autodidata de sistemas. Também transita...".

## Primeira prévia entregue para avaliação

Gerador: `scripts/gerar_previa_visual.py`; empacotador Termux:
`scripts/empacotar_previa_termux.py`. A prévia isolada não substitui `index.html`.
Inclui navegação entre seis seções por miniaturas, colagem com retícula, título
com perspectiva, texto em terceira pessoa e imagens incorporadas. A foto de
escultura é do The Met (objeto 24.243, domínio público); o retrato é a ilustração
já existente no site, não uma fotografia pessoal. A abertura no celular coloca
a colagem antes do texto descritivo, com o título integrado à composição.

O pacote usa pasta isolada, Python padrão, manifesto SHA-256 e servidor local
que chama `termux-open-url`. Interface e imagens de apoio estão incluídas;
links para projetos, vídeos e demonstrações continuam online. Verificados ZIP,
hashes, IDs únicos, sintaxe JS/Bash e inicialização/arquivos pelo servidor HTTP.
Não foi possível verificar visualmente no navegador remoto: conexão recusada
ao servidor local e bloqueio da página de erro pela política do navegador.
Avaliação visual e de toque pelo autor continua pendente. Nenhum redesenho,
Analytics ou integração nova SpatialSeed foi publicado nesta sessão.

- A abertura deve apresentar Rogério como pessoa criativa, livre, curiosa e
  interessada no ser humano, com interesses em ciência, arte e filosofia.
- Correção ditada pelo autor: usar "médico e analista autodidata de sistemas"
  na apresentação, destacando o caráter autodidata; a fala não se referia a
  mover o Analytics para o alto da página.
- Usar "Também transito pelas artes e pela filosofia". Incluir experiências
  acadêmicas em matemática, sociologia, antropologia, geofísica e geologia,
  sem apresentá-las como graduações concluídas. Incluir participação na
  organização de exposições de arte, conforme relato do autor nesta conversa.
- Complemento ditado: participação na organização de shows musicais;
  literatura concreta e literatura constrangida (palíndromos). Preferir uma
  apresentação concisa, como "com experiência acadêmica em...", à repetição de
  "tenho" e "tendo participado". A redação final ainda não foi produzida.
- A medicina deve aparecer ligada à atenção à pessoa, à vida interior e à alma
  humana. Linguagem simples, clara, sem publicidade ou fórmulas de escrita de IA.
- Referência etimológica opcional: paciente vem do latim `patiens`, ligado a
  `pati` (sofrer/suportar); não atribuir origem direta ao grego `pathos`.
- A página inicial precisa oferecer informação suficiente para despertar
  interesse pelas seções, com navegação por miniaturas e barra de rolagem.
- Evitar despejar todas as seções numa sequência longa na página inicial.
  As seções podem ter rolagem vertical extensa própria.
- Direção gráfica: formalismo suíço e tipografia inspirada em Jan Tschichold,
  `Die neue Typographie`; influência russa; toque pós-modernista inspirado em
  cartazes de cinema e capas de discos e livros do designer Rogério Duarte.
- O resultado deve ser moderno. Cada seção tem uma cor dominante e explora
  relações complementares. Evitar limitar a paleta às cores primárias.
- Cores vivas com aparência de impressão envelhecida: saturação e brilho
  moderados; azul tendendo ao verde, amarelo ao alaranjado e vermelho ao magenta.
- Texto principal preto; títulos vermelhos, permitindo composição tipográfica
  em vermelho e preto. Valores de cor e fontes ainda não foram escolhidos.
- Usar mais fotografias e colagens fotográficas. O autor poderá fornecer
  imagens; nenhuma fotografia pessoal nova foi recebida ou selecionada.
- Misturar épocas e estilos: clássico, barroco, moderno e pós-moderno, mantendo
  a organização geral suíça/formalista. Não tratar as referências como fantasia
  histórica literal ou abandonar a aparência contemporânea solicitada.
- Presença de espirais, rosáceas e curvas. Preferência por curvas que terminam
  em pontas/cúspides, em vez de depender de retas na ornamentação; a grade
  funcional pode continuar orientando alinhamentos e leitura.
- Referências antigas foram mencionadas, mas seus links não foram recuperados
  nesta sessão. Não afirmar que foram consultadas ou que uma proposta foi aceita.

Continuar escutando as preferências do autor. Preparar proposta revisável e
somente depois implementar o redesenho como alteração separada do Analytics.

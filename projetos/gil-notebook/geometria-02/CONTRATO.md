# GIL Timeline 0.2 — contrato experimental de geometria 2D
Autor do projeto: Rogério Duarte. Assistência técnica: OpenAI.

## Compatibilidade e referencial
A versão 0.1 mantém o comportamento anterior, inclusive o diagnóstico de kinds não desenhados. A extensão é ativada somente pelo cabeçalho `gil timeline 0.2 {`. O modelo é local, com y para cima. O SVG realiza a conversão para coordenadas de tela. A geometria é independente da escala de pixels. Nenhuma alteração do relógio ou do motor SpatialSeed foi necessária. Não utilizar 0.2 em um Studio/Player que ainda não declara suporte a essa versão.

## Fulcro
`pivotX`, `pivotY`, `pivotZ` são coordenadas locais, padrão 0. Com q=(x,y,z) e p=(pivotX,pivotY,pivotZ), M_local = T(q) T(p) R S T(-p). O ponto p é enviado a q+p no referencial do pai. A origem e o centro geométrico não são necessariamente o fulcro. A matriz mundial é M_pai M_local; descendentes acompanham a transformação. O modelo usa `aroundPivot` e `composeTransform` existentes. Os pivôs são animáveis. Para uma articulação, escolha a posição q de modo que q+p coincida com a articulação proximal. Veja `examples/fulcro-nativo.gil` e a alternativa 0.1 por grupos em `examples/esqueleto-legacy.gil`.

## Caminho geométrico
`shape.path` tem a propriedade estática `commands`, sequência de comandos absolutos maiúsculos separados por espaços: M (início), L (reta), Q (Bézier quadrática), C (Bézier cúbica), Z (fecha). Cada comando consome respectivamente 1, 1, 2, 3 ou 0 pares de coordenadas numéricas `x0,y0,x1,y1,...` consecutivos. Máximo 32 comandos. Cada subcaminho exige M e ao menos um segmento; Z encerra o subcaminho. Não há parsing de SVG arbitrário nem execução de código. Coordenadas podem ser animadas pela sintaxe `animate` existente. Topologia, número de instâncias, tipo de referência e estilo textual são estáticos nesta versão.

```gil
resource line shape.path {"commands":"M C","x0":-3,"y0":0,"x1":-1,"y1":2,"x2":1,"y2":-2,"x3":3,"y3":0,"stroke":"#76c4a9","strokeWidth":0.04}
object c line - {}
animate c y1 {"expr":"2+sin(t)"}
```

Caminhos abertos só admitem `fill:"none"` e nenhum `fillRef`. Regiões podem ter múltiplos subcaminhos fechados, inclusive orifícios. `fillRule` aceita `evenodd` ou `nonzero`. O traçado usa `stroke` e `fill` (#rrggbb ou `none`), `strokeWidth` (unidades locais, 0..100), `strokeLinecap` (butt/round/square), `strokeLinejoin` (miter/round/bevel), `strokeDasharray` (lista numérica positiva em string ou none), `strokeDashoffset` (numérico, animável). `strokeWidth` e coordenadas também são animáveis. O SVG recebe a curva Bézier exata; a escala do traço é herdada da transformação local. Não há ainda espessura variável ao longo de um mesmo traço.

## Referências e distribuição 2D
Um objeto ou grupo raiz com `prototype:true` é uma definição reutilizável, não desenhada diretamente. Seus filhos mantêm a hierarquia, transformações, opacidade, animação e ordem local por layer. Nesta primeira versão aceita group, shape.circle, shape.rect e shape.path, sem distribuições aninhadas. `alongRef` e `fillRef` apontam para o ID de um objeto prototype, não para o ID de um resource. Referências inválidas, prototypes vazios, ciclos hierárquicos e distribuições recursivas são rejeitados.

`alongRef`, `alongCount` (1..128), `alongOrient` (booleano, padrão true): distribuem instâncias ao longo do comprimento de arco aproximado do caminho. Um caminho fechado não duplica o ponto final. Para composto, a medida soma os comprimentos dos subcaminhos sem saltos artificiais. `alongScaleExpr` (padrão 1), `alongAngleExpr` (graus, padrão 0), `alongOffsetExpr` (deslocamento na normal, padrão 0) usam o avaliador de expressões existente. Contexto: `i` (1..count), `count`, `u` (fração de comprimento aproximado), `t` (segundos). Tangente e comprimento usam polilinha de 32 subdivisões por segmento curvo; não são exatos em regiões de curvatura alta. Não é um novo motor matemático.

`fillRef`, `fillRows` e `fillCols` (1..32 cada) distribuem uma grade no retângulo envolvente aproximado da região. `fillXExpr`, `fillYExpr` (deslocamentos locais), `fillScaleExpr`, `fillAngleExpr` usam `i`, `count`, `u`, `v` (coordenadas normalizadas da célula), `row`, `col` (índices 0-based) e `t`. O contorno SVG exato recorta as instâncias, inclusive nos orifícios. Uma instância pode ficar parcialmente visível junto à borda. Não há teste de inclusão do centro, amostragem uniforme por área ou preenchimento 3D nesta etapa. Fundo sólido, instâncias recortadas, contorno e instâncias do traçado são desenhados nessa ordem.

As definições são compartilhadas via SVG `<defs>` e `<use>`, com identificadores determinísticos por caminho, papel e índice. Não são objetos independentes na timeline/inspector nem ocorrências WebGL. Para reprodução simultânea de vários SVGs inline será necessário namespace por Player; esta prévia monta um único SVG de cada vez. O orçamento é 4096 nós de prototype expandidos, além dos limites anteriores de documentos, e escala das instâncias 0.001..100. Expressões inválidas ou resultados não finitos/fora dos limites são rejeitados durante renderização; não há prova estática de validade para todo t. O compilador rejeita kinds/propriedades desconhecidos em 0.2; valores de estilo e referências são validados. A versão de produção ainda deverá compartilhar esse contrato com os demais renderizadores.

## Estado das etapas
- G1: validação estrita inicial, por versão; faltam contrato de capabilities por renderizador e integração editorial.
- G2: pivôs nativos e hierarquia no runtime candidato.
- G3–G5: caminhos SVG exatos M/L/Q/C/Z, curvas abertas/fechadas, contornos compostos, estilos de linha e preenchimento sólido.
- G6–G7: piloto 2D por distribuição com referências e expressões; recorte por região. Faltam distribuição adaptativa, campos de cor/densidade e gradientes, hachuras e espessura variável nativos, e curvas paramétricas gerais.
- G8–G10: superfícies 3D, instâncias hierárquicas recursivas/dinâmicas, integração Studio/Player/exportação WebGL HD. Não implementados nesta entrega.

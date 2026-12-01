# Gamebras J2.1b-R12 — torque e móveis pesados
Base: J2.1b-R11-R2 funcional. Sem commit, push ou publicação.

- Empurrão por contato continua automático, inclusive para mesas e sofá em 1×. A massa corporal é 75 kg × escala³; massas dos móveis e mobilidade configuráveis em demo-furniture-j32.mjs. Coeficientes são parâmetros de jogabilidade, não medidas físicas.
- Torque horizontal aproximado por braço de alavanca, direção de deslocamento, dimensões e mobilidade; giro Y limitado por passo. Se giro colidir, tenta somente translação. Caixas compostas locais acompanham transformação; testes de varredura limitados a 32 subdivisões.
- Mesas e sofá usam o mesmo gerador de primitivas. Auxílio de subida não vence automaticamente esses móveis quando empurrados a partir do chão. Escadas mantêm comportamento anterior.
- Âncoras dos assentos acompanham a transformação, e o livro apoiado é transladado junto ao móvel. Não inclui rotação do próprio livro, tombamento, inércia ou dinâmica rígida completa. Arraste manual continua restrito a assentos, em 1×.
- Cinco gravações originais e tempos da R11-R2 mantidos sem alteração.

## Validação local
Núcleo real, geometria sintética, projeção visual simulada: test-torque-j33.mjs, mais 14 regressões do instalador. Torques opostos, empurrão central, bloqueio angular, assento rotacionado; cadeira 4,50 m e sofá 0,22 m em 1× e 0,54 m em 2× no teste específico. Resultados não equivalem a medições Android. No checkout local parcial, apenas a importação do relógio na cópia de teste foi adaptada; payload preserva importação de produção.
Three.js real, GLBs reais, desempenho integrado e aspecto visual no Android ainda não foram testados aqui. Gates Three.js mantidos no instalador.

## Instalação e reversão
bash instalar-e-testar.sh. Validação prévia por hashes e testes antes da escrita. Backup Git local gamebras-j2-1b-r12-local. Para reverter: python instalar.py --rollback. Se falhar teste, saída em falha-teste.log.


# Gamebras — Estação Demo J2.1b-R12

Versão experimental preferencial, com testes locais e avaliação de jogabilidade pelo autor em Android. Inclui personagem Universal, transformação corporal gradual com escalas nominais, combate com Dummy autônomo, recuperação de energia, interação com assentos e objetos, mobiliário empurrável com rotação e resistência, áudio gravado e editor temporal de efeitos. Colisão e dinâmica de móveis são aproximações; não há tombamento nem simulação rígida integral. A publicação estática precisa ser validada no navegador antes do envio. A campanha multiescala anterior permanece disponível.

A imagem de capa e o Open Graph são composições promocionais geradas a partir das capturas; as quatro capturas do jogo são apresentadas separadamente.


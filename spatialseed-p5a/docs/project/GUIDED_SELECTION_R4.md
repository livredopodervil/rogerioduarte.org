# R4 — Captura direta na modelagem guiada

Concepção: Rogério Duarte. Base exclusiva R3, derivada do snapshot HEAD `88e42c0fc2e70798d76eacf2d85ffe45667a5cc3`. D-061 complementa D-060. Motivação: o usuário conseguiu abrir o painel R3, mas não conseguiu realizar o fluxo esperado a partir de uma seleção prévia. A R3 desativava a resolução por seleção no modo guiado e exigia captura manual.

## Aceitação manual no Android

1. Em projeto novo, desenhe um caminho aberto e um retângulo separado. Selecione o caminho e use **Varredura (⇝) na seção Criação**, ou **Editar → Caminhos → Varredura guiada** (não o comando de desenho de um novo caminho). O painel indica o caminho já capturado e pede o perfil. Toque no retângulo diretamente na cena, sem tocar em Capturar seleção. Deve surgir a prévia; confirme apenas se correta.
2. Mova/gire/escale o perfil; a prévia acompanha a transformação confirmada. Após capturar as duas entradas, outras seleções não alteram os vínculos. Para substituir o perfil, toque em Substituir na cena no slot Perfil e selecione outro perfil. Os controles de lista/extração continuam em detalhes opcionais.
3. Selecione um retângulo e ative Extrusão; a prévia deve surgir sem nova captura. Selecione um caminho e ative Tubo; idem. Revolução de geratriz aberta deve pedir eixo; selecione um segmento coplanar do mesmo lado da geratriz. Se o perfil for fechado, mantém o eixo padrão ou permite capturar eixo explícito. A preparação geométrica e mensagens de validação são as mesmas da R3.
4. Encerre e reabra a operação com outra seleção: não reutilizar referências da sessão anterior. Cancelar não cria objeto. Confirmação é explícita; undo/redo e caminhos originais permanecem disponíveis. Verifique se ambos os HUDs oferecem o mesmo comando.

## Validação e limites

Testes Node: `tool-capabilities` 17/17, incluindo captura inicial, referência incompatível, próxima captura, troca explícita, estabilidade, múltipla seleção, extrusão direta e eixo obrigatório. Runtime completo 747/752; mesmas cinco falhas de personagem/jogos da R3, três testes DOM omitidos. Teste de prévia R3 passou. Auditoria de UI estática passou. Não houve teste de toque/renderização WebGL no navegador nesta etapa; a validação visual é indispensável. Prévia ainda segue transformações confirmadas, não arrasto intermediário. Não há edição paramétrica persistente após confirmação. Nenhum schema alterado, sem commits ou publicação.

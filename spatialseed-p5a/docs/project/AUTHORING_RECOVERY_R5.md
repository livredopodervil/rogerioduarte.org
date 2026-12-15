# R5 — Retomada e proteção de saída na autoria

Base: candidato R4 derivado do snapshot `88e42c0fc2e70798d76eacf2d85ffe45667a5cc3`. Concepção: Rogério Duarte. D-062. Cópia de trabalho extraída, sem metadados Git; instalador verifica HEAD e hashes da cópia local do usuário.

## Diagnóstico

`bindWebInterface.js` desativa inicialização, adoção de sessão e flush da recuperação quando a URL tem `profile=runtime`. As instruções anteriores usavam esse perfil. O controlador existente salva no IndexedDB após 300 ms sem novos comandos e solicita flush em `visibilitychange` (hidden) e `pagehide`. O modo runtime conserva seu comportamento efêmero. O Player já tem um guard de saída que configura `overscroll-behavior: none` e `beforeunload`; a autoria não o usava.

## Alteração

- Retomar automaticamente rascunhos válidos mediante opção explícita `resumeDraft` do controlador. Chamadas legadas sem a opção preservam a decisão manual. Se a retomada do rascunho falhar, conservar o registro e o diálogo de recuperação/exportação; não sobrescrever o rascunho com a cena inicial.
- Armar/desarmar a proteção existente na janela principal de autoria, sem criar entradas artificiais no histórico. Não alterar a proteção própria do Player embutido.
- Manter formato, store, histórico, tempo de debounce, fluxos de arquivo e perfil runtime. Sem mudança geométrica.

## Aceitação no Android (pendente)

1. Se a R4 estiver aberta com trabalho não salvo, exportar o projeto manualmente **antes** de reiniciar. Nenhum código novo recupera comandos que nunca foram gravados.
2. Reiniciar o servidor na porta 8955, abrir `http://127.0.0.1:8955/apps/web/?project=new` no mesmo navegador/perfil. Se o PWA solicitar atualização, aplicar depois de exportar o trabalho. Não apagar dados do site.
3. Criar objetos, transformar um deles, aguardar a gravação (ex.: 2 segundos); no console executar `recovery status` e confirmar que a recuperação está disponível e `lastError` é nulo. Recarregar, confirmar saída se solicitado, e verificar objetos, transformações e undo. Repetir ao fechar e reabrir a aba no mesmo navegador, origem e perfil. A recuperação não acompanha mudança de porta, limpeza do IndexedDB ou navegador privado diferente.
4. Arrastar a cena próximo às bordas; verificar se a navegação involuntária diminuiu. Tentar voltar e cancelar a confirmação quando oferecida. O navegador controla a caixa de saída e pode omiti-la no encerramento pelo sistema; gestos do SO não são integralmente bloqueáveis pela página. Não prometer salvar a última alteração se o processo morrer antes do commit do IndexedDB. Manter exportações periódicas de projetos importantes.
5. Verificar que a abertura deliberada de um novo projeto pela interface funciona, e que o Player continua isolado. Não há alterações na janela de modelagem guiada; compactação e mensagens no console ficam na próxima etapa.

## Evidências

- Runtime Node: 749/754; mesmas cinco falhas de personagem/jogos da R4; três testes DOM omitidos.
- `project-recovery`: 10/10, incluindo retomada automática com undo e conservação de rascunho quando a restauração falha (MemoryRecoveryStore).
- `test_session_exit_i4b1.mjs`: passou; confirmação e cancelamento simulados, overscroll restaurado no descarte.
- Auditoria web e UI topológica passaram; handbook e manifesto PWA consistentes. Auditoria de arquitetura ainda bloqueada pelo mapa de migração acústico preexistente.
- Não executado: integração real IndexedDB/gestos Android ou interface visual em navegador. Sem commit, merge ou publicação.

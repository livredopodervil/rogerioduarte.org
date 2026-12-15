# Retângulo R1 — correção da representação do contorno

Base exclusiva: snapshot local do autor, HEAD `88e42c0fc2e70798d76eacf2d85ffe45667a5cc3`, sem alterações locais. Build candidato `20261211-planar-rectangle-r1`. Concepção: Rogério Duarte; implementação assistida por ChatGPT. Nenhuma versão histórica foi incorporada.

## Defeito e decisão

O descritor do retângulo contém quatro vértices locais corretos. `TubeGeometryProvider` fornecia ao Three.js uma polilinha parametrizada por comprimento de arco; quatro amostras equidistantes não coincidem necessariamente com os quatro cantos. Um retângulo 6 × 2 perde dois cantos. O mesmo provider atende a pré-visualização e a geometria de conjuntos de traços persistidos.

A mudança está apenas no provider: quando uma polilinha fechada não degenerada tem pelo menos três vértices e exatamente um segmento longitudinal por aresta, amostrar cada vértice e usar a bissetriz dos tangentes unitários no encontro. O primeiro/último anel têm a mesma tangente. Preserva a topologia e o orçamento de vértices/índices. Mantém a parametrização por comprimento de arco das outras curvas e dos tubos com outra resolução. Não muda o contrato serializado, os descritores, os controles de plano, os HUDs ou a semântica da fusão. A regra compartilhada beneficia também outros contornos fechados com o mesmo orçamento; não é um caso especial para retângulo.

## Evidência executada (Node 22.16.0, Three.js fornecido no ZIP, CPU)

- Novo teste `planar-authoring`: falhou antes (esperado 3, recebido 1), passou após o patch. Verifica 4 proporções, 2 planos (um oblíquo), preview e resultado, tubo e conjunto de traços, todos os anéis e a coplanaridade dos centros.
- Suíte planar: 6/6. Testes `test_planar_fill_g2a.mjs --vendor` e `test_planar_gesture_g2a_r2.mjs --vendor`: PASS.
- Runtime completo: original 741/746, candidato 742/747; 5 falhas idênticas (animação de personagem e 4 testes de game-runtime). 3 testes DOM omitidos pelo executor em ambas as versões. Não declarar suíte global verde.
- Auditoria de arquitetura: falha preexistente de mapeamento de `packages/acoustic-runtime`. Auditoria de entradas web: aprovada. Handbook e precache regenerados e verificados; hashes alterados no inventário de distribuição atualizados.
- Microbenchmark CPU do mesmo retângulo 6 × 2, 1500 gerações/rodada, 9 rodadas após 2000 de aquecimento: mediana 27,51 ms original e 25,72 ms candidato. Uma execução por versão, sem inferência estatística, não mede GPU/FPS nem desempenho Android.

## Aceitação pendente

Em navegador Android, criar retângulos não quadrados com contorno nos planos XY, XZ, YZ e plano inclinado; conferir preview, confirmação, fusão, navegação de câmera e reabertura. Observar também retângulo preenchido. A geometria pode parecer trapezoidal sob perspectiva; o centro do traço deve permanecer no plano. Este patch não investiga a seleção/orientação incorreta do plano ativo nem a redundância de cálculo do descritor. Não conclui a validação visual nem a suíte completa de gates. Nenhum commit ou publicação autorizado.

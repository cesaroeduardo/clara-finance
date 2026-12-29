# Perguntas em aberto

Pontos em que o código, o `main` e os PRs ainda não fecham uma regra única. A IA deve dizer que o ponto está em aberto, em vez de escolher um lado.

## PRs ainda fora do main

1. Resolvido pelo PR #15: Conectar bancos, Mapeamento e Conectar IA ficam em Organização, Configurações. A primeira execução sem contas redireciona para lá.
2. O PR #11 continua aberto. A primeira entrega de transferência interna já está no `main`. A preservação de receita que casa com regra de categoria está só no commit seguinte dessa branch.
3. O PR #12 (MCP, CLI, Conectar IA) ainda não está no `main`.
4. O PR #13 (Sem categoria primeiro e diálogo de regra) está aberto e ainda não está no `main`. A branch parte de um `main` anterior ao Passport e às transferências internas. O GitHub marca conflito. O comportamento descrito em Categorias e regras é o do código dessa branch; o merge pode exigir ajuste.

## Comportamento ambíguo no código atual

5. Criar regra pela tela não reaplica as regras na hora. `apply-rules` e `create_category_rule` reaplicam. A pessoa pode achar que salvar a regra na tela já corrige o passado em Sem categoria. Hoje isso só ocorre na próxima importação, ou pelo comando local / MCP.
6. A sincronização preserva categoria diferente de Sem categoria mesmo com `user_categorized=0`. A aplicação explícita de regras também só mexe em Sem categoria. Não está escrito na tela que uma categoria preenchida por regra antiga fica congelada se a regra mudar.
7. `list_uncategorized_transactions` inclui lançamento em Sem categoria mesmo com `user_categorized=1`. `apply_category_rules` não altera esse lançamento. A lista e a aplicação não usam o mesmo filtro.
8. No `main`, edição de lançamento importado grava `user_categorized=1` e edição de lançamento manual não grava. O PR #13 passa a gravar a marca no lançamento manual quando a categoria deixa de ser Sem categoria ou quando a categoria muda. Até esse merge, a marca não é uniforme.
9. `set_transaction_category` não muda o tipo. Tipo e transferência interna usam `set_transaction_kind` e `mark_internal_transfer`, com autorização.
10. O schema ainda tem tabela `groups` de migração antiga. A interface e os testes tratam o app sem grupos. Não documente grupo como regra de uso.
11. O ritmo do mês reconhece certos recebimentos por um padrão fixo de descrição. O critério não aparece como regra editável na tela de categorias.
12. `inferHolderDocuments` trata como titular qualquer documento visto como pagador de saída ou recebedor de entrada. Um documento de terceiro que apareça assim pode entrar na lista. O pareamento por valor e data continua sendo outro caminho para marcar transferência.
13. A Gemini CLI não tem comando de status de login usado pela Clara. A detecção procura arquivo de sessão em `~/.gemini`.
14. O Codex sobe com sandbox `read-only` no processo da CLI. A escrita no SQLite acontece dentro do processo MCP, não pelo sandbox da CLI. Ferramenta crítica só grava com `authorized=true`. A confirmação continua na conversa: a flag não prova sozinha que a pessoa autorizou.
15. No `main` sem o PR #12, não existem `npm run mcp` nem `npm run map`. Esta documentação assume o PR #12 como base.
16. O diálogo do PR #13 considera parecido só o mesmo tipo e a mesma descrição limpa inteira (`equals`). Trecho parcial não dispara o diálogo. A aplicação do Sim atualiza parecidos com `user_categorized=0`, inclusive os que já tinham outra categoria. Isso é mais amplo do que `apply_category_rules`, que só mexe em Sem categoria.
17. `set_transaction_category` no MCP não dispara o diálogo do PR #13.

## Fora de escopo desta pasta

18. Regras de voz, tema e componentes de UI não estão aqui.
19. Não há definição de produto para a IA alterar plano, meta, conta ou conexão. O MCP não oferece essas escritas. A conexão de banco continua em Configurações.

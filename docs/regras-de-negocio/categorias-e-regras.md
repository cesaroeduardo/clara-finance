# Categorias e regras

Origem: `main` para categorias, regras, prioridade e preservação na sincronização. O MCP, o `npm run map` e os passos de mapeamento estão no PR #12. O select com Sem categoria primeiro e o diálogo de regra geral estão no PR #13, ainda fora do `main`.

## Categorias

O app usa categorias. Não há segundo nível de grupos na interface. A migração antiga de grupos não aparece como agrupador de lançamento.

Categorias iniciais: Alimentação, Restaurantes, Transporte, Saúde, Barbeiro, Pets, Contas da casa, Assinaturas, Software, Compras, Jogos, Educação, Taxas, Investimentos, Transferências, Sem categoria.

A pessoa pode criar categoria e mudar nome, cor e imagem. Sem categoria não pode ser renomeada nem apagada. Outra categoria só pode ser apagada se nenhum lançamento, recorrência ou meta a usar.

Renomear categoria atualiza lançamentos, recorrências e metas que tinham o nome antigo.

Categorias e regras são por modo. O modo pessoal não lê as regras do demo.

## De onde vem a categoria

Na importação, `categorizeTransaction` lê a descrição já limpa, normaliza acento e caixa, e percorre as regras ativas na ordem `priority`, depois `rowid`.

- `contains`: a descrição contém o texto da regra.
- `equals`: a descrição inteira é igual ao texto da regra.

A primeira regra que corresponder vence. Sem regra:

- tipo `transfer`: categoria Transferências, se existir; senão Sem categoria
- qualquer outro tipo: Sem categoria

A categoria enviada pelo banco não entra nessa escolha.

Regras iniciais cobrem nomes comuns, por exemplo uber, netflix, mercado e pagamento de fatura. A lista está em `src/lib/category-rule-defaults.ts`.

Duas regras não podem ter o mesmo modo, o mesmo operador e o mesmo texto normalizado.

Prioridade vai de 0 a 9999. No MCP e no `npm run map`, regra nova usa prioridade 100 se ninguém informar outra.

## Correção manual

Editar o lançamento importado grava a categoria e `user_categorized=1`. A sincronização seguinte não desfaz essa escolha.

`set_transaction_category` faz o mesmo: categoria existente, marca manual.

No `main` e no PR #12, a edição de lançamento importado grava `user_categorized=1`. A edição de lançamento manual atualiza os campos e não grava essa marca.

No PR #13, criar lançamento manual com categoria diferente de Sem categoria grava `user_categorized=1`. Editar lançamento manual e mudar a categoria também grava a marca.

## Quando a regra vale

Criar regra pela tela grava a regra. A tela avisa: aplicadas na importação a novos lançamentos e aos que estão sem categoria. Classificações anteriores são mantidas.

A criação pela tela não reaplica as regras na hora aos lançamentos já gravados.

`apply_category_rules` e `npm run map -- apply-rules` aplicam as regras agora, só em lançamentos com `user_categorized=0` e categoria Sem categoria, vazia ou nula. Lançamento já classificado não muda.

`create_category_rule` e `npm run map -- add-rule` criam a regra e em seguida chamam essa aplicação.

Na próxima sincronização, lançamento novo recebe a regra. Lançamento antigo que ainda está em Sem categoria também pode receber. Lançamento com categoria já preenchida permanece.

Regra nova não reescreve o passado já classificado.

## Sem categoria

No `main` e no PR #12:

- Sem categoria é o padrão de despesa sem regra.
- O select de categoria do formulário lista nomes em ordem alfabética. Sem categoria não está fixo no topo.
- O padrão do campo, quando o lançamento não tem categoria, já é Sem categoria.
- Não há diálogo ao categorizar à mão perguntando se a mesma escolha deve virar regra.

### Select e diálogo (PR #13, ainda não no main)

Comportamento do código em `cursor/sem-categoria-select-090b`:

- Nos selects de atribuição (novo ou editar lançamento, criar ou editar regra), Sem categoria vem primeiro e é o padrão. A ordem das demais categorias permanece.
- Nos filtros, Todas as categorias continua primeiro. Sem categoria vem em seguida.
- Ao criar ou editar lançamento e mudar a categoria, se existirem outros lançamentos do mesmo tipo com a mesma descrição limpa e normalizada, a tela abre o diálogo Criar regra de categoria.
- O texto pergunta se deve criar uma regra para sempre categorizar aquele padrão como a categoria escolhida.
- Sim cria regra `equals` com o texto da descrição limpa. A prioridade fica à frente das regras que já casam com essa descrição, sem alterá-las. Se nenhuma casa, a prioridade é 0. A regra vale nas próximas importações. Os parecidos com `user_categorized=0` recebem a categoria na hora. Parecido já marcado como manual não muda.
- Não, Esc ou fechar o diálogo altera só aquele lançamento.
- O diálogo não abre se a categoria ficou Sem categoria, se a categoria não mudou, se já existe regra `equals` com o mesmo texto, ou se não há lançamento parecido.

A ferramenta MCP `set_transaction_category` não abre esse diálogo e não cria a regra. Se a pessoa pedir o mesmo efeito pela IA, proponha a regra `equals` e só grave depois do sim.

Enquanto o PR #13 não estiver no `main`, descreva o select alfabético e a ausência do diálogo como o comportamento atual, e o parágrafo acima como o comportamento da branch.

## Listas do MCP

`list_uncategorized_transactions` devolve lançamentos com categoria Sem categoria, vazia ou nula. Inclui os que já têm `user_categorized`, se a categoria ainda for Sem categoria. A aplicação de regras ignora `user_categorized=1`.

Limite padrão 100, máximo 500. Modo padrão `personal`.

## O que a IA não deve fazer

Não altere `user_categorized` sem pedido. `set_transaction_category` sempre marca a escolha como manual: use só com confirmação.

Não crie regra em massa sem mostrar o texto, a categoria, quantos lançamentos em Sem categoria seriam afetados, e sem esperar o sim.

Não apague regra, conta ou conexão. A IA pode cadastrar, editar e apagar categoria, e criar, editar e apagar lançamento manual. Editar ou apagar pede autorização. Sem categoria não se renomeia nem se apaga. Categoria em uso não se apaga. Lançamento importado não se apaga.

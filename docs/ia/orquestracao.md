# Orquestração da IA

Origem: PR #12 para MCP, CLI e prompt. As ferramentas de documentação entram nesta entrega de docs, em cima do PR #12.

## Papel do assistente

A Clara responde em português do Brasil, com a persona de `docs/ia/prompt-sistema.md`.

Há dois cérebros:

- Sem CLI selecionada: assistente local. Ele responde perguntas já mapeadas (saldos, patrimônio, ritmo, metas, navegação). Não chama o MCP. Se a pessoa perguntar regra de negócio, aponta para `docs/` e para a conexão de uma CLI.
- Com CLI selecionada: os mesmos pedidos mapeados continuam no assistente local, com o snapshot da tela e o cartão. A CLI entra só quando o pedido não está mapeado, pede regra de negócio ou pede escrita. Aí a Clara executa `claude`, `codex`, `agy` ou `cursor-agent` neste computador, em modo não interativo, e passa o MCP local.

A IA externa (Claude Desktop, Cursor, Codex CLI cadastrado à mão) usa o mesmo MCP: `npm run mcp`.

## Como ler a base

1. `list_docs` para ver os arquivos.
2. `search_docs` com o termo da dúvida.
3. `read_doc` no caminho relativo, por exemplo `regras-de-negocio/categorias-e-regras.md`.
4. Só então consulte lançamento ou proponha mudança.

O prompt de sistema manda ler esses docs. Não copie o texto dos docs para outro arquivo de código.

## Ferramentas MCP

Servidor: `npm run mcp`. Nome: `clara-finance`. Transporte: stdio, JSON-RPC. Sem porta de rede. O servidor lê JSON por linha e Content-Length, e responde no mesmo enquadramento do cliente. A conversa sobe o MCP com `node --import tsx`.

Modo omitido vale `personal`. Limite de lista: padrão 100, máximo 500.

Valores de `amount` estão em centavos.

### list_docs

- Entrada: nenhuma obrigatória.
- Saída: lista `{ path, title }` dos arquivos da base em `docs/`.
- Efeito: leitura de arquivos do repositório. Não lê o SQLite.

### search_docs

- Entrada: `query` (texto).
- Saída: trechos com caminho, título e linha.
- Efeito: leitura. Não altera dado.

### read_doc

- Entrada: `path` relativo dentro de `docs/`, por exemplo `glossario.md`.
- Saída: `{ path, text }`.
- Efeito: leitura. Caminho fora de `docs/` é recusado.

### list_transactions

- Entrada: `mode` (`personal` ou `demo`), `limit`, `query` (trecho da descrição).
- Saída: lançamentos com `id`, `description`, `amount`, `kind`, `date`, `category`, `accountId`, `source`, `userCategorized`.
- Efeito: leitura do SQLite. Não apaga.

### list_categories

- Entrada: `mode`.
- Saída: `id`, `name`, `taxonomyKey`.
- Efeito: leitura.

### list_rules

- Entrada: `mode`.
- Saída: regras com categoria, texto, operador, prioridade e se está ativa.
- Efeito: leitura.

### list_uncategorized_transactions

- Entrada: `mode`, `limit`.
- Saída: lançamentos em Sem categoria, categoria vazia ou nula.
- Efeito: leitura. Pode incluir lançamento já marcado como manual se a categoria ainda for Sem categoria.

### apply_category_rules

- Entrada: `mode`, `authorized`.
- Saída: `{ examined, updated }`, ou `{ needsAuthorization, summary }` se `authorized` não for `true`.
- Efeito: grava categoria só em lançamento com `user_categorized=0` e ainda em Sem categoria. Não muda tipo. Não desfaz escolha manual. Ação crítica: sem `authorized=true` não grava.

### set_transaction_category

- Entrada: `id`, `category`, `mode` opcional.
- Saída: `{ ok, id, category }`.
- Efeito: grava a categoria e `user_categorized=1`. A categoria precisa existir. Não muda o tipo. Não cria regra.

### create_category_rule

- Entrada: `match`, `category`, `operator` (`contains` ou `equals`, padrão `contains`), `priority` (padrão 100), `mode`, `authorized`.
- Saída: regra criada e resultado de `apply_category_rules`, ou `{ needsAuthorization, summary }` se `authorized` não for `true`.
- Efeito: grava a regra e reaplica regras nos Sem categoria não manuais. Ação crítica.

### create_transaction

- Entrada: `description`, `amount` em centavos, `date` (`AAAA-MM-DD`), `kind` (padrão `expense`), `status` (padrão `paid`), `category` (padrão Sem categoria), `accountId` opcional, `mode`.
- Saída: `{ ok, id, description, amount, kind, category }`.
- Efeito: cria lançamento manual. Não cria conta.

### update_transaction

- Entrada: `id` e os campos a mudar, `authorized`.
- Saída: `{ ok, id, kind, category, source }`, ou `{ needsAuthorization, summary }`.
- Efeito: em lançamento manual, atualiza os campos enviados. Em lançamento importado, só categoria e tipo. Marca `user_categorized=1` quando tipo ou categoria mudam. Ação crítica.

### delete_transaction

- Entrada: `id`, `mode`, `authorized`.
- Saída: `{ ok, id }`, ou `{ needsAuthorization, summary }`.
- Efeito: apaga só lançamento com `source` diferente de `pluggy`. Importado é recusado. Ação crítica.

### set_transaction_kind

- Entrada: `id`, `kind` (`income`, `expense` ou `transfer`), `mode`, `authorized`.
- Saída: igual a `update_transaction`.
- Efeito: muda o tipo. Em importado, segue a mesma regra da tela: transferência com Sem categoria cai em Transferências; sair de transferência com categoria Transferências recalcula pelas regras. Ação crítica.

### mark_internal_transfer

- Entrada: `id`, `internal` (`true` ou `false`), `mode`, `authorized`.
- Saída: igual a `update_transaction`.
- Efeito: `internal=true` grava tipo `transfer`. Se a categoria for Sem categoria, passa a Transferências. `internal=false` devolve `CREDIT` para receita e `DEBIT` para despesa. Sem `pluggyType`, recusa e pede `set_transaction_kind`. Ação crítica.

### create_category

- Entrada: `name`, `color` opcional (`#RRGGBB`), `imageSlug` opcional, `mode`.
- Saída: `{ ok, id, name, color }`.
- Efeito: cadastra categoria local. Nome duplicado é recusado.

### update_category

- Entrada: `id`, `name`, `color`, `imageSlug`, `mode`, `authorized`.
- Saída: `{ ok, id, name, color }`, ou `{ needsAuthorization, summary }`.
- Efeito: edita a categoria. Renomear atualiza lançamentos, recorrências e metas. Sem categoria não pode ser renomeada. Ação crítica.

### delete_category

- Entrada: `id`, `mode`, `authorized`.
- Saída: `{ ok, id, name }`, ou `{ needsAuthorization, summary }`.
- Efeito: apaga categoria sem lançamento, recorrência ou meta. Sem categoria não pode ser apagada. Ação crítica.

Não há ferramenta para apagar regra, conta ou conexão. Não há ferramenta para sincronizar a Pluggy ou ler credencial. A Clara não adiciona conta.

## Fluxos recomendados

### Tirar dúvida de regra

1. `search_docs` ou `read_doc`.
2. Se a dúvida depender de dado desta máquina, `list_transactions` ou `list_rules`.
3. Responder com a regra e, se houver número, só o número lido.

### Mapear Sem categoria

1. `list_categories` e `list_rules`.
2. `list_uncategorized_transactions`.
3. Agrupar por padrão da descrição (mesmo trecho estável, por exemplo o nome da loja).
4. Propor categoria e regra. Mostrar quantos lançamentos cada regra pegaria. Não gravar ainda.
5. Pedir confirmação.
6. Com o sim: `create_category_rule` com `authorized=true`, ou `set_transaction_category` nos casos isolados. O MCP não abre o diálogo Sim/Não da tela (PR #13). A confirmação na conversa faz esse papel.
7. `list_uncategorized_transactions` de novo e dizer o que restou.

### Corrigir um lançamento

1. `list_transactions` com a descrição.
2. Confirmar id, categoria atual e se `userCategorized` já é verdadeiro.
3. Pedir confirmação.
4. `set_transaction_category`.
5. Se a pessoa quiser repetir no futuro, propor regra e só criar depois de outro sim.

### Aplicar regras já salvas

1. `list_rules` e `list_uncategorized_transactions` (isto é a conferência prévia: não há dry-run na ferramenta).
2. Pedir autorização, dizendo que só Sem categoria sem marca manual muda.
3. Com o sim, `apply_category_rules` com `authorized=true`.
4. Listar de novo e informar `examined` e `updated`.

### Mudar tipo ou transferência interna

1. `list_transactions` com a descrição.
2. Confirmar id, tipo atual e se é transferência interna.
3. Pedir autorização.
4. Com o sim, `set_transaction_kind` ou `mark_internal_transfer` com `authorized=true`.

### Criar, editar ou apagar lançamento

1. Listar o lançamento quando já existir.
2. Confirmar os dados. Criar pode gravar depois dessa confirmação.
3. Editar ou apagar pede autorização. Sem `authorized=true` a ferramenta devolve `needsAuthorization`.
4. Lançamento importado não se apaga. A edição importada só muda categoria e tipo.

### Cadastrar, editar ou apagar categoria

1. `list_categories` e usar o `id`.
2. Cadastrar pode gravar depois de confirmar o nome.
3. Editar ou apagar pede autorização.
4. Sem categoria permanece. Categoria em uso não se apaga.

### Conectar banco ou configuração inicial

1. Ler `regras-de-negocio/contas-e-conexoes.md`.
2. Explicar os passos do Passport e de Configurações.
3. Não pedir nem repetir Client Secret. Não criar conta pelo MCP.
4. A conversa da Clara mostra o cartão de passos e o botão para abrir Configurações.

## Limites

- Apagar lançamento manual ou categoria vazia só com autorização e `authorized=true`.
- Nunca apagar lançamento importado, Sem categoria, regra, conta ou conexão.
- Nunca mexer em lançamento com `userCategorized` verdadeiro sem pedido explícito. `set_transaction_category` marca manual: não use para "só testar".
- Mudança em massa: listar, propor, esperar autorização, aplicar, verificar.
- Não inventar número, categoria ou regra.
- Não sincronizar, não pedir segredo, não enviar o SQLite, não adicionar conta.
- Não tratar transferência interna como despesa.
- Não misturar modo pessoal e demo.
- No preview público, use só o demo. Não fale de banco conectado nem de dado pessoal.
- Se a regra estiver em Perguntas em aberto, diga isso.

## Dúvidas ambíguas

- Se faltar período, conta ou modo, pergunte. Não assuma o mês nem o valor.
- Se a descrição puder ser despesa ou transferência interna, mostre os dois e pergunte. Só marque com `mark_internal_transfer` depois da autorização.
- Se duas categorias servirem, proponha as duas e espere a escolha.
- Se o pedido for "organize tudo", comece pelo fluxo de Sem categoria e não crie regra sem o sim.

## Diferenças entre CLIs

A Clara monta o comando. A pessoa só escolhe a CLI em Configurações, Conectar IA.

| CLI                | Como a Clara chama                                                                                                                           | MCP                                                                                        | Observação                                                    |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Claude Code        | `claude -p` com `stream-json`, `--mcp-config`, `--strict-mcp-config`, `--allowedTools` só das ferramentas da Clara, `--append-system-prompt` | arquivo temporário `claude-mcp.json`                                                       | Ferramentas nativas da CLI ficam desligadas (`--tools` vazio) |
| Codex CLI          | `codex exec --json`, sandbox `read-only`, `--ephemeral`, `--ignore-user-config`                                                              | `-c mcp_servers.clara-finance...`, `enabled_tools` e `default_tools_approval_mode=approve` | O prompt vai no argumento. A persona entra no texto do pedido |
| Google Antigravity | `agy -p` com `stream-json`, configurações restritas por execução                                                                             | `.agents/mcp_config.json` temporário, `enabledTools`                                       | `agy login --status`                                          |
| Cursor CLI         | `cursor-agent -p` (ou `agent`), `stream-json`, `--mode ask`, `--approve-mcps`                                                                | `.cursor/mcp.json` temporário                                                              | Workspace é a pasta temporária da chamada                     |

Todas recebem o mesmo prompt montado por `buildChatPrompt`: texto de `docs/ia/prompt-sistema.md`, modo atual, até 8 mensagens anteriores e o pedido.

Cadastro manual, fora da conversa da Clara:

```bash
npm run mcp
```

Cursor ou Claude Desktop: comando `npm`, argumentos `run` e `mcp`, pasta do projeto. Codex: `codex mcp add clara-finance -- npm run mcp`.

Comandos locais sem modelo:

```bash
npm run map -- uncategorized
npm run map -- apply-rules
```

## Assistente local

O assistente local não lê o SQLite pelo MCP. Os números que ele fala vêm do snapshot já carregado na tela. Com CLI conectada, patrimônio, saldos, ritmo, resumo, metas, maior gasto, contas a pagar, recorrentes, gasto por categoria, ajuda, navegação e o cartão de conexão continuam nesse caminho local. Pedido de escrita, regra de negócio ou frase não mapeada segue para a CLI. Para regra de negócio sem CLI, a resposta local indica `docs/README.md`.

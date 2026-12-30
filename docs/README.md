# Documentação da Clara Finance

Esta pasta é a base de conhecimento para qualquer IA que acesse o app: MCP local, CLIs de plano (`claude`, `codex`, `agy`, `cursor-agent`) e o assistente da conversa.

Os textos descrevem o comportamento do código. Não invente regra, número ou ferramenta que não esteja aqui ou no retorno das ferramentas.

## Como a IA deve usar estes docs

1. Leia este índice.
2. Para uma dúvida de regra, abra o arquivo do tema em `regras-de-negocio/` ou busque no `glossario.md`.
3. Antes de listar, classificar, criar regra ou alterar lançamento e categoria, leia `ia/orquestracao.md`.
4. O prompt de sistema da CLI está em `ia/prompt-sistema.md`. Esse arquivo é a fonte única: o código carrega o texto dali.
5. Se o código e o doc divergirem, o código vence. Registre a dúvida em `regras-de-negocio/perguntas-em-aberto.md` em vez de completar a lacuna.
6. Não use dado pessoal real nos exemplos. Os exemplos desta pasta são fictícios.

Ferramentas MCP de documentação, quando o servidor local estiver ligado:

- `list_docs`: lista os arquivos
- `search_docs`: busca um termo
- `read_doc`: lê um arquivo pelo caminho relativo, por exemplo `regras-de-negocio/categorias-e-regras.md`

## Índice

### Regras de negócio

- [Contas e conexões](regras-de-negocio/contas-e-conexoes.md): Pluggy Passport, itemId, credenciais locais
- [Importação e sincronização](regras-de-negocio/importacao-e-sincronizacao.md)
- [Tipos de lançamento](regras-de-negocio/tipos-de-lancamento.md): despesa, receita, transferência, transferência interna, fatura, aplicação e resgate
- [Categorias e regras](regras-de-negocio/categorias-e-regras.md): prioridade, matching, passado e futuro, `user_categorized`, Sem categoria
- [Totais, orçamentos e gráficos](regras-de-negocio/totais-orcamentos-graficos.md)
- [Modo pessoal e demo](regras-de-negocio/modo-pessoal-e-demo.md)
- [Privacidade](regras-de-negocio/privacidade.md)
- [Perguntas em aberto](regras-de-negocio/perguntas-em-aberto.md)

### IA

- [Orquestração](ia/orquestracao.md): papel do assistente, ferramentas MCP, fluxos, limites e diferenças entre CLIs
- [Prompt de sistema](ia/prompt-sistema.md)

### Referência

- [Glossário](glossario.md)
- [Mapeamento de categorias](mapeamento-categorias.md): passos da tela e comandos `npm run map` / `npm run mcp` (PR #12)

## Estado em relação ao main

Cada seção marca o PR que introduz o comportamento enquanto ele ainda não estiver no `main`.

| Origem | Situação no momento desta documentação                                                                                                                                             |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main` | App local, SQLite, Pluggy, categorias e regras, transferências internas da primeira entrega                                                                                        |
| PR #10 | Instruções do Passport já no main. O passo a passo de bancos agora fica em Organização, Configurações (PR #15)                                                                     |
| PR #11 | Transferências internas já no `main`. A preservação de receita marcada à mão e de receita que casa com regra está só no commit seguinte da branch `cursor/internal-transfers-ee10` |
| PR #12 | MCP local, `npm run map`, `npm run mcp`, seletor Conectar IA e `src/lib/setup-steps.ts`. Branch `cursor/onboarding-mapeamento-ia-c4ea`                                             |
| PR #13 | Sem categoria primeiro nos selects e diálogo Sim/Não para criar regra ao categorizar lançamentos parecidos. Branch `cursor/sem-categoria-select-090b`. Ainda não está no `main`    |
| PR #15 | Une Conectar bancos, Mapeamento e Conectar IA em Organização, Configurações, com redirecionamento para lá na primeira execução sem contas. Branch cursor/configuracoes-setup-d1da  |

## O que estes docs não cobrem

Detalhe visual, tokens de UI e licenças de componentes continuam nos arquivos já existentes em `docs/` (`ui-components.md`, `visual-theme.md` e pastas de licença). Esta base trata de regra de negócio e de orquestração da IA.

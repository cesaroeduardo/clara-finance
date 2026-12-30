# Glossário

Termos usados no app e nestes docs. Valores de exemplo são fictícios.

**Aplicação / resgate.** Movimento entre conta e investimento. O tipo fica `transfer`. Não entra no total de despesas nem no de receitas. Resgate de cashback é exceção: conta como entrada.

**Categoria.** Rótulo de um lançamento, como Alimentação ou Sem categoria. Não há segundo nível de grupos na interface atual.

**CLI de plano.** Programa local já logado: Claude Code (`claude`), Codex CLI (`codex`), Google Antigravity (`agy`) ou Cursor CLI (`cursor-agent`). A Clara não guarda o token.

**Conexão.** Item da Pluggy gravado em `connections`. O identificador é o itemId.

**Consentimento.** Autorização do banco no Passport. Se expirar, a sincronização pede renovação.

**Demo.** Modo com dados fictícios, isolado do modo pessoal. A sincronização da Pluggy não roda no demo.

**Despesa.** Tipo `expense`. Entra nos totais de saída, nos gráficos de gasto e no ritmo do mês, salvo filtro de categoria.

**Fatura.** Compras do cartão entram como despesa na data do lançamento. O pagamento da fatura (saída na conta e crédito no cartão) é transferência.

**itemId.** Identificador da conexão no Passport, em Acesso via API, seção Conexões na API. Não é o Client Secret.

**Lançamento.** Uma linha do extrato: descrição, valor em centavos, tipo, data, status, categoria e conta.

**MCP local.** Servidor `npm run mcp`. Fala com o SQLite desta máquina pela entrada e saída do processo. Não abre porta na rede.

**Modo pessoal.** Dados reais deste computador. Único modo que sincroniza a Pluggy.

**Passport.** Pluggy Passport (`passport.pluggy.ai`), conta de pessoa física. O Dashboard (`dashboard.pluggy.ai`) é outra conta, de desenvolvedor.

**Prioridade da regra.** Número de 0 a 9999. A regra ativa de menor número que corresponder vence. Empate segue a ordem de criação (`rowid`).

**Receita.** Tipo `income`. Entra no total de entradas.

**Regra de categoria.** Condição sobre a descrição: `contains` (contém) ou `equals` (igual). Vale para o modo em que foi criada.

**Sem categoria.** Categoria padrão. Não pode ser renomeada nem apagada. Despesa importada sem regra cai aqui. No PR #13, ainda fora do `main`, ela aparece primeiro nos selects de atribuição.

**Sincronização.** Importação das contas, lançamentos e investimentos de cada conexão pessoal.

**Transferência.** Tipo `transfer`. Inclui transferência interna, pagamento de fatura, aplicação, resgate e saldo reservado. Continua no extrato e sai dos totais de receita e despesa.

**Transferência interna.** Movimento entre contas da mesma pessoa, ou par de saída e entrada entre contas próprias. No extrato o marcador é Transferência interna.

**user_categorized.** Marca de escolha manual. Com valor 1, a sincronização e a reclassificação automática não trocam tipo nem categoria desse lançamento.

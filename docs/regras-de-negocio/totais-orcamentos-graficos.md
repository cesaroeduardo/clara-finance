# Totais, orçamentos e gráficos

Origem: `main`. Transferência interna já sai dos totais de receita e despesa porque o tipo passa a ser `transfer`.

## Unidade e recorte

Totais da visão geral consideram lançamentos em real (`BRL`). Outra moeda fica de fora desses totais.

O período pode ser o mês, os últimos 3 meses, o ano, um intervalo ou todo o período. O filtro de categoria restringe os lançamentos somados.

## O que entra

`summarize` e `summarizePeriod` separam:

- `income`: tipo `income`
- `expenses`: tipo `expense`
- `transfers`: tipo `transfer`
- `balance`: receitas menos despesas

Transferência, inclusive transferência interna, pagamento de fatura, aplicação e resgate, não entra em receitas nem em despesas. Continua no extrato.

Gráfico de gasto por categoria soma só `expense`. Sem categoria aparece por último quando tem gasto.

Patrimônio soma saldo das contas em real e saldo dos investimentos em real. A série mensal reconstrói o valor atual desfazendo receitas e despesas pagas posteriores. Transferência não entra nesse fluxo.

## Fatura e ritmo

Fatura do cartão ignora lançamentos `transfer` daquele cartão.

Ritmo do mês:

- gasto até agora = despesas pagas de contas que não são cartão + faturas abertas
- o limite usa a renda prevista do plano (salário e freelance esperados, ou o que já entrou) menos a reserva para guardar; se isso for zero, usa o teto digitado
- a reserva de custo fixo do plano segura o que ainda pode ir para Alimentação; não entra como gasto já feito
- o valor diário é o que resta dividido pelos dias que faltam

O plano é por mês (`YYYY-MM`). Se o mês não tiver plano, vale o último mês anterior salvo.

Há um reconhecimento de recebimento por padrão de descrição no ritmo (salário versus freelance). O padrão está no código de `spendingPace`. Não copie documento ou nome real para a conversa. Se a pessoa perguntar o critério, diga que o ritmo separa recebimentos que casam com um padrão local de descrição, e que o limiar de salário é o maior entre R$ 7.000,00 e 80% do salário esperado.

## O que não entra

- Transferência de qualquer origem reconhecida
- Lançamento fora do período ou fora do filtro de categoria
- Moeda diferente de real, nos totais citados
- Investimento como se fosse despesa do mês
- Pagamento de fatura somado de novo às compras do cartão

## Orçamento

Não há orçamento por categoria na regra atual: o campo `budget` da distribuição de gastos é preenchido com 0. O teto do mês é o planejamento (`monthlyLimit`, custo fixo, reserva para guardar, salário e freelance esperados).

## Números na conversa

Só cite total, saldo ou quantidade depois de ler o dado pela ferramenta ou pelo retorno do app. Se a ferramenta não devolver o recorte pedido, diga que não leu aquele número. Não estime.

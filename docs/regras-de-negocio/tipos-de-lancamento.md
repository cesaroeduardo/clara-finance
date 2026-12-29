# Tipos de lançamento

Origem: `main` para os três tipos e para a transferência interna da primeira entrega. A preservação de receita marcada à mão e de receita que casa com regra está no PR #11, commit ainda fora do `main`.

Os únicos tipos gravados são `income`, `expense` e `transfer`. Não existe tipo separado para fatura, aplicação ou transferência interna: esses casos usam `transfer` ou continuam despesa/receita conforme a regra abaixo.

## Como o tipo nasce na importação

`transactionKind` decide nesta ordem:

1. `operationType` igual a `PAGAMENTO_FATURA`, `APLICACAO_FINANCEIRA`, `RESGATE_APLIC_FINANCEIRA`, `TRANSFERENCIA_SALDO_RESERVADO` ou `TRANSFERENCIA_SALDOS_RESERVADOS` vira `transfer`.
2. Descrição de pagamento de fatura (`pagamento de fatura`, ou exatamente `pagamento recebido`) vira `transfer`.
3. Descrição de aplicação ou resgate vira `transfer`, com uma exceção: se a descrição contém `cashback`, o resgate não é tratado como investimento.
4. Senão, `CREDIT` vira `income` e `DEBIT` vira `expense`.

Sinais de aplicação ou resgate na descrição, depois de normalizar acento e caixa: `aplicacao`, `resgate`, `tesouro`, `nu invest`, compra ou venda de renda variável, compra ou venda de criptomoeda.

## Despesa

Saída que não caiu em transferência. Entra no total de despesas, nos gráficos por categoria e no ritmo do mês.

Compra no cartão é despesa na data do lançamento. Ela não forma par de transferência interna com uma entrada em conta.

PIX, TED ou TEF para outra pessoa continua despesa, mesmo que a descrição fale em transferência.

## Receita

Entrada que não caiu em transferência. Entra no total de receitas.

Recebimento da própria conta em outro banco, quando reconhecido como transferência interna, deixa de ser receita.

## Transferência

Movimento que não é gasto nem ganho do período. Continua no extrato. O total `transfers` é somado à parte e não entra em `income` nem em `expenses`.

Sem regra de categoria, transferência recebe a categoria Transferências.

Na edição de lançamento importado, se o tipo virar transferência e a categoria estiver Sem categoria, a categoria passa a Transferências. Se o tipo deixar de ser transferência e a categoria for Transferências, a categoria é recalculada pelas regras.

## Transferência interna

Já no `main`: um lançamento vira `transfer` quando ocorre um destes casos, e `user_categorized` não está marcado:

1. A categoria da Pluggy indica mesma pessoa ou mesma titularidade (`Same person transfer`, `transferencia mesma pessoa`, `transferencia mesma titularidade`, `mesma titularidade`).
2. Pagador e recebedor têm o mesmo CPF ou CNPJ, e esse documento está entre os documentos do titular. Documento mascarado não conta. CNPJ diferente do CPF do titular não conta como mesma pessoa.
3. Há par: saída em uma conta e entrada do mesmo valor, mesma moeda, outra conta, em até 3 dias. Conta bancária com conta bancária forma par. Saída em conta e crédito no cartão também formam par (pagamento de fatura). Compra no cartão não forma par. A mesma conta dos dois lados não forma par.

Os documentos do titular vêm da identidade da conexão e também são inferidos: documento do pagador nas saídas e do recebedor nas entradas.

No extrato, lançamento com tipo `transfer` mostra o marcador Transferência interna. O menu permite marcar ou desmarcar. A marcação grava `user_categorized=1`, então a sincronização seguinte não desfaz.

Ao desmarcar, o tipo volta conforme `pluggyType`: `CREDIT` vira receita, `DEBIT` vira despesa. Sem esse metadado, a tela abre o formulário de edição.

### Receita protegida (PR #11, ainda não no main)

No `main` atual, a reclassificação respeita `user_categorized=1` e não troca o tipo desse lançamento. O commit seguinte do PR #11 acrescenta:

- Receita (`CREDIT` ou tipo `income`) que casa com uma regra ativa de categoria do usuário não vira transferência, mesmo sem a marca manual.
- Lançamento com `user_categorized=1` continua protegido.
- A saída pareada com essa receita protegida também não é forçada a transferência só por causa do par, quando a própria saída estiver protegida. A proteção da receita não marca a saída automaticamente.

Caso de teste do PR, com dados trocados neste doc: recebimento de pró-labore de um CNPJ fictício, categoria combinada por regra, permanece receita mesmo com a conta da empresa conectada e uma saída de mesmo valor em até 3 dias.

Enquanto esse commit não estiver no `main`, uma receita sem `user_categorized` ainda pode virar transferência se o par ou o sinal de mesma pessoa ocorrer. Não afirme a proteção por regra como se já estivesse no `main`.

## Fatura

O cartão tem saldo e limite importados. A fatura do mês corrente, sem filtro de categoria, usa o saldo do cartão menos movimentos futuros da mesma integração, quando a conta tem `itemId`.

Nos outros meses, a fatura soma despesas e abate receitas daquele cartão no mês, ignorando `transfer`. Pagamento de fatura não entra de novo como compra.

No ritmo do mês, gasto = despesas pagas fora do cartão até a data + faturas abertas.

## Aplicação e resgate

Aplicação, resgate, tesouro e compra ou venda de ativo, quando reconhecidos, ficam `transfer`. O patrimônio usa o saldo das contas e dos investimentos, não a soma desses lançamentos como despesa.

Cashback resgatado segue como entrada, porque a descrição com `cashback` desliga a heurística de investimento.

## Edição manual

Na tela, a pessoa pode mudar tipo e categoria. Em lançamento importado, essa edição grava `user_categorized=1`.

A ferramenta MCP `set_transaction_category` muda só a categoria e também grava `user_categorized=1`. Para mudar o tipo, a IA usa `set_transaction_kind`. Para marcar ou desmarcar transferência interna, usa `mark_internal_transfer`. As duas são ações críticas: pedem autorização e `authorized=true`.

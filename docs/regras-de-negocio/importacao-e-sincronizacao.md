# Importação e sincronização

Origem: `main`. A reclassificação de transferência interna roda na leitura e no sync. A preservação extra de receita por regra está no PR #11 e ainda não está no `main`.

## Quando sincroniza

A sincronização existe só no modo pessoal. `POST /api/pluggy/sync` recusa o modo demo.

É preciso ter credencial local e pelo menos um itemId em `connections`. Sem conexão, a API responde pedindo o itemId do Passport.

Uma sincronização por vez. Pedido simultâneo recebe conflito.

Webhook da Pluggy precisa de URL pública. No uso local, a sincronização manual da interface continua disponível.

## O que entra

Para cada conexão, a Clara lê o item, as contas, as transações paginadas e, se a instituição permitir, os investimentos.

O item precisa estar `UPDATED` ou `OUTDATED`. Consentimento expirado, erro de login ou autorização vencida interrompem aquela conexão e gravam o erro nela.

Contas são atualizadas: nome, instituição, tipo, saldo, moeda, limites do cartão.

Lançamento com valor zero depois da conversão para centavos é ignorado.

A descrição passa por `cleanTransactionDescription`: entidades HTML comuns são decodificadas. Se houver `|`, fica só o trecho depois da barra, em geral o nome do favorecido.

Valor gravado: centavos, sempre positivo. O tipo (`income`, `expense`, `transfer`) vem de `transactionKind`, não do sinal.

Status: `POSTED` vira `paid`. Qualquer outro status vira `pending`.

A categoria da Pluggy é gravada em `pluggy_category` para a reclassificação de transferência. Ela não escolhe a categoria da Clara. A categoria da Clara sai das regras locais aplicadas à descrição. Sem regra, despesa fica em Sem categoria. Transferência sem regra cai em Transferências, se essa categoria existir.

Documentos de pagador e recebedor entram só com 11 dígitos (CPF) ou 14 (CNPJ). Documento mascarado é ignorado.

## O que a sincronização não desfaz

No upsert do lançamento já existente:

- Se `user_categorized=1`, tipo e categoria permanecem.
- Se a categoria atual não é Sem categoria, a categoria permanece, mesmo sem a marca manual.
- Se a categoria ainda é Sem categoria, a regra atual pode preencher.

Descrição, valor, data, status, conta, parcelas e metadados da Pluggy são atualizados.

## Depois de gravar

No fim de cada item, e de novo no fim de `syncAll`, a Clara chama `reclassifyInternalTransfers` e `reconcileRecurrings` no modo pessoal.

`getData` também reclassifica transferências internas antes de devolver o snapshot. Abrir o app já reavalia pares com o que está no banco.

## Investimentos

Investimento importado some da lista local se a instituição deixar de enviá-lo naquela conexão.

Saldo é o valor bruto. Custo (`invested`) usa `amountOriginal` quando a instituição envia. Se não enviar, permanece o custo que a pessoa tiver informado.

Se investimentos voltarem 403, contas e transações entram e as posições locais ficam. Outro erro cancela a importação daquela conexão.

## Lançamento manual

Lançamento criado na tela tem `source=manual`. A sincronização não o apaga. A API de gestão impede apagar lançamento com `source=pluggy`.

## Valores

A interface mostra reais. O banco e o MCP devolvem centavos. `2500` significa R$ 25,00. Não converta de cabeça sem dizer a unidade.

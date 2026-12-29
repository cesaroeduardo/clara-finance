# Contas e conexões

Origem: PR #10 para o texto do Passport e PR #15 para a localização em Configurações.

## O que o app guarda

Contas ficam no SQLite local, tabela `accounts`, separadas por modo (`personal` ou `demo`). Cada conta tem nome, instituição, tipo, saldo em centavos, moeda e, se veio da Pluggy, o `item_id` da conexão.

Tipos comuns: conta bancária e cartão (`CREDIT`). Cartão em real entra no cálculo de fatura aberta.

A Clara funciona sem banco conectado: lançamento manual e modo demo bastam.

## Pluggy Passport

A conexão bancária é opcional. O fluxo de pessoa física é o Pluggy Passport, antigo Meu Pluggy.

- Passport: [passport.pluggy.ai](https://passport.pluggy.ai). Conta de pessoa física.
- Dashboard: [dashboard.pluggy.ai](https://dashboard.pluggy.ai). Conta de desenvolvedor. Não é necessária para o uso pessoal.
- As credenciais do Dashboard não são as do Passport.

Passo a passo da tela em Organização, Configurações, seção Conectar bancos:

1. Criar conta no Passport.
2. Conectar o banco.
3. Abrir Acesso via API.
4. Criar o acesso, selecionar a conexão e copiar Client ID e Client Secret.
5. Copiar o itemId da conexão.
6. Em Configurações, na seção Conectar bancos, ou em Contas, Adicionar conexão, colar o itemId.

O itemId não é o Client Secret. Cada banco tem o próprio itemId. Se a pessoa reconectar, o id pode mudar.

Guia oficial: [Uso pessoal com Meu Pluggy](https://docs.pluggy.ai/pt/docs/guides/meu-pluggy-personal-use).

### Conectar bancos em Configurações (PR #15)

- Conectar os bancos permite o open finance funcionar: a Clara importa saldos e lançamentos automaticamente.
- A Pluggy não pertence à Clara Finance e a Clara Finance não pertence à Pluggy. A Clara usa o open finance fornecido pela Pluggy e respeita os [termos de serviço da Pluggy](https://www.pluggy.ai/legal).
- Organização, Configurações reúne Conectar bancos, Mapeamento e Conectar IA. Os passos de bancos ficam em array (`CONNECT_BANK_STEPS` em `src/lib/connect-banks.ts`).
- Na primeira execução, se não houver conta nem conexão pessoal e a pessoa não tiver pulado, o app abre Configurações na seção Conectar bancos.
- Dá para pular com Explorar com dados de demonstração. A escolha fica em `localStorage` (`clara-connect-banks-skipped`).
- As seções continuam disponíveis em Configurações depois de concluir os passos. Contas e Categorias têm apenas atalhos para lá.

## Credenciais locais

A Clara confere Client ID e Client Secret com `POST https://api.pluggy.ai/auth`.

Ordem de leitura no modo web:

1. Arquivo `data/pluggy-credentials.json` (ou `CLARA_PLUGGY_FILE`).
2. `.env.local`: `PLUGGY_CLIENT_ID` e `PLUGGY_CLIENT_SECRET`.

O arquivo colado na tela vale na frente do `.env.local`.

A tela web só grava credencial em loopback (`127.0.0.1`, `localhost`, `::1`), sem `ALLOW_LAN_ACCESS` e sem `ALLOW_PUBLIC_PREVIEW`. Fora disso, use o `.env.local` na máquina que roda o servidor.

No desktop (`CLARA_DESKTOP=1`), a janela grava no cofre do sistema. O processo Next lê o cofre por um broker em loopback. Sem cofre, o `.env.local` continua valendo.

O MCP e a CLI de mapeamento não leem nem devolvem essas credenciais.

## Conexões

Adicionar conexão grava o itemId em `connections`, só no modo pessoal. A remoção de consentimento não é feita pelo app: a mensagem pede para fazer isso no Pluggy Passport.

Registro importado da Pluggy não pode ser apagado pela API de gestão. A sincronização seguinte recolocaria o dado e geraria inconsistência.

## O que a IA pode fazer

A IA pode explicar o fluxo e apontar a tela. Não peça Client Secret, não grave credencial e não invente itemId. Se a pessoa colar um segredo no chat, não o repita e oriente a usar a tela local.

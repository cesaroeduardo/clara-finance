# Privacidade

Origem: `main`. O envio de trechos do extrato para a CLI de plano entra com o PR #12.

## Onde o dado fica

O SQLite fica neste computador: `data/finances.sqlite`, ou `DATABASE_PATH`, ou a pasta de dados do app desktop.

Não há sync da Clara com nuvem própria. Backup local: `npm run db:backup`, pasta `data/backups/`.

O banco não é criptografado pelo app. Quem tem o arquivo lê os lançamentos.

## O que sai da máquina

- Chamada à API da Pluggy, se houver credencial e sincronização. Client ID e Client Secret vão só para essa API.
- Logo de instituição, se a chave publicável do Logo.dev estiver configurada.
- Cotação de mercado, quando a tela de investimentos consulta a fonte externa já usada pelo app.

Categoria, regra e o arquivo SQLite não são enviados a um servidor da Clara.

## CLI de plano (PR #12)

Sem CLI selecionada, a conversa usa o assistente local. Esse assistente não chama MCP e não manda o extrato para um modelo externo.

Com CLI selecionada, a Clara executa o binário local já logado. O uso conta no limite do plano. Os dados que a CLI ler pelas ferramentas MCP vão para o provedor escolhido, na nuvem desse provedor.

A Clara remove do ambiente do processo chaves como `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` e `CURSOR_API_KEY`. O login fica na CLI.

O MCP em si não abre porta. Quem inicia o processo é a CLI ou a pessoa, com `npm run mcp`.

## Rede

Por padrão o app aceita só loopback. `ALLOW_LAN_ACCESS=true` libera a rede local, sem login. Use só em rede confiável.

Preview público exige `ALLOW_PUBLIC_PREVIEW=true`. A API responde só no modo demo, com dados fictícios gerados no código. O SQLite fica em memória: não há arquivo `data/finances.sqlite` nem `/tmp/clara-finances.sqlite`. O modo pessoal não é servido. A tela não grava credencial da Pluggy, não sincroniza banco e não abre a CLI. Com LAN ligada, a tela também não grava credencial.

## O que a IA não deve fazer

Não peça para enviar o banco, o `.env.local` ou o arquivo de credencial.

Não repita Client Secret, token ou documento completo se isso aparecer na conversa.

Não grave dado pessoal em exemplo, commit ou doc.

# Mapeamento de categorias

A base de regras para IA está em [docs/README.md](README.md). Este arquivo descreve a tela, os comandos locais e o MCP do PR #12.

A Clara guarda tudo no SQLite deste computador. Não há sync de categorias com a nuvem.

Os passos estão em Organização, Configurações, na aba Categorias. O botão Como funciona, em Categorias, abre essa aba. Na primeira execução, se não houver conta nem conexão pessoal, o app abre Configurações na aba Bancos.

## Integração com a configuração inicial

Os passos de mapeamento e de IA estão em `mappingAndAiSetupSteps`, em `src/lib/setup-steps.ts`. Cada item tem `id`, `title` e `paragraphs`. A aba Categorias renderiza o mapeamento com `SetupStepList`. A conexão da IA fica na aba IA, com o seletor e o status de cada provedor. Categorias só aponta para Configurações. Não há segunda cópia do passo a passo.

## O que são as categorias

As despesas entram em categorias, como Alimentação, Transporte e Contas da casa. A visão geral soma o gasto de cada categoria. O app não usa um segundo nível de grupos.

Você cria e edita categorias em Categorias. Sem categoria é a padrão e precisa ser mantida.

## De onde vem a categoria inicial

Na importação da Pluggy, a Clara lê a descrição e aplica as regras em Categorias, Configuração. Vale a regra ativa de menor número de prioridade que corresponder. Empate segue a ordem de criação.

Sem regra, a despesa fica em Sem categoria. Transferência sem regra cai em Transferências. A categoria enviada pelo banco não entra nessa escolha.

Já existem regras iniciais para nomes comuns, como uber, netflix e mercado.

## Como corrigir

1. Abra Lançamentos e edite a categoria do lançamento. A escolha fica gravada.
2. Para repetir, abra Categorias, Configuração, e crie uma regra com um trecho da descrição.

## Regras no futuro e no passado

Regras novas valem na próxima importação para lançamentos novos e para os que ainda estão em Sem categoria.

Classificações já feitas são mantidas, inclusive as que você editou à mão.

Para aplicar as regras agora aos lançamentos sem categoria, sem esperar a sincronização:

```bash
npm run map -- apply-rules
```

## Transferências

Transferência entre contas suas, pagamento de fatura, aplicação e resgate não entram no total de despesas. Esses movimentos ficam com o tipo Transferência.

Se um deles aparecer como despesa, abra o lançamento e mude o tipo.

## Conectar uma IA

A Clara não guarda token de plano. Em Configurações, a aba IA detecta as CLIs instaladas e logadas e deixa escolher a padrão. A conversa e o assistente executam essa CLI neste computador, em modo não interativo, e passam o MCP local.

O uso conta no limite do plano. O login fica na CLI, não na Clara. Os dados enviados vão para o provedor escolhido, na nuvem.

| CLI                         | Plano               | Login                | Modo não interativo                                                           |
| --------------------------- | ------------------- | -------------------- | ----------------------------------------------------------------------------- |
| Claude Code (`claude`)      | Pro ou Max          | `claude auth login`  | `claude -p` com `--output-format stream-json` e `--mcp-config`                |
| Codex CLI (`codex`)         | ChatGPT Plus ou Pro | `codex login`        | `codex exec --json` e MCP por `-c mcp_servers...`                             |
| Google Antigravity (`agy`)  | conta Google        | `agy login`          | `agy -p` com `--output-format stream-json` e MCP em `.agents/mcp_config.json` |
| Cursor CLI (`cursor-agent`) | plano Cursor        | `cursor-agent login` | `cursor-agent -p --output-format stream-json` e MCP em `.cursor/mcp.json`     |

Instalação:

```bash
curl -fsSL https://claude.ai/install.sh | bash
curl -fsSL https://chatgpt.com/codex/install.sh | sh
curl -fsSL https://antigravity.google/cli/install.sh | bash
curl https://cursor.com/install -fsS | bash
```

Status de login usados pela Clara: `claude auth status`, `codex login status`, `agy login --status` e `cursor-agent status`. Para planos pessoais do Google, use Antigravity; a Gemini CLI legada não aceita mais esses planos. Se você selecionou Gemini anteriormente, faça login e selecione Google Antigravity nas Configurações.

Sem CLI selecionada, a conversa continua local. Este app não tinha opção de chave de API.

As ferramentas MCP listam lançamentos, categorias e regras. A Clara pode mudar tipo, marcar transferência interna, criar, editar e apagar lançamento manual, e cadastrar, editar ou apagar categoria. Ações críticas pedem autorização e `authorized=true`. Ela não adiciona conta.

### CLI

Na pasta do projeto, com o app já usado pelo menos uma vez:

```bash
npm run map -- categories
npm run map -- rules
npm run map -- uncategorized
npm run map -- apply-rules
npm run map -- set-category --id ID_DO_LANCAMENTO --category Alimentação
npm run map -- add-rule --match "nome da loja" --category Compras
```

No app desktop instalado, o banco fica em `Clara Finance/finances.sqlite` na pasta de dados do usuário. Para apontar outro arquivo:

```bash
DATABASE_PATH="/caminho/finances.sqlite" npm run map -- uncategorized
```

### MCP local

O servidor MCP fala só com o SQLite local, pela entrada e saída do processo. Não abre porta na rede. Aceita JSON por linha e Content-Length, e responde no mesmo formato.

```bash
npm run mcp
```

Cursor, em `.cursor/mcp.json` do projeto ou na configuração de MCP do app:

```json
{
  "mcpServers": {
    "clara-finance": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "/caminho/para/clara-finance"
    }
  }
}
```

Claude Desktop, no arquivo de configuração de MCP:

```json
{
  "mcpServers": {
    "clara-finance": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "/caminho/para/clara-finance"
    }
  }
}
```

ChatGPT: se o app aceitar MCP local, cadastre o mesmo comando `npm run mcp` e a pasta do projeto. No Codex CLI, o equivalente é `codex mcp add clara-finance -- npm run mcp`, na pasta do projeto. Se o ChatGPT não aceitar MCP local, rode os comandos da CLI e cole o JSON na conversa.

Ferramentas do MCP: a lista com entrada, saída e efeito está em [ia/orquestracao.md](ia/orquestracao.md). Inclui leitura dos docs (`list_docs`, `search_docs`, `read_doc`) além das ferramentas de lançamento, categoria e regra.

Peça para a IA listar o que está em Sem categoria, sugerir categorias e só então gravar regras ou correções.

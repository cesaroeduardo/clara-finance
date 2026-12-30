<img width="2252" height="1168" alt="Frame 4" src="https://github.com/user-attachments/assets/e158cf5d-3b85-45d5-98d4-2fa4e670e001" />

# Clara Finance

Se esse projeto for útil pra você, considere me pagar um cafézinho:
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/reidophotoshops)

Aplicativo de finanças pessoais que roda no seu computador com banco SQLite local. Acompanhe receitas, despesas, contas bancárias (via open-finance Pluggy), investimentos e metas em um só lugar.

## Por que eu fiz

Oi pessoal, sou o [Duda](https://x.com/cesaroeduardo). Fiz a Clara para o meu uso pessoal e para estudos, posteriormente liberei o código open-source a pedidos.

Queria organizar as finanças num lugar só, sem abrir um app de banco atrás do outro. O projeto também é laboratório de craft: aprender UI de agentes e UI SDK, com a o chat de agente mostrando dados e tomando ações de acessibilidade dentro do projeto.

O Open Finance entrou pela Pluggy, no fluxo do Pluggy Passport (antigo Meu Pluggy), para que eu/você não tenhamos que ficar lançando tudo na mão.

O layout é minimalista: pouco ruído, hierarquia clara, tipografia sóbria e superfície limpa. Zero slop. Não é um app de banco genérico. É uma ferramenta que dá vontade de abrir todo dia, complexa o suficiente para o trabalho e clara o suficiente para não cansar.

A Clara é uma personagem inspirada na minha vó Clarinda: direta, amorosa e conselheira. O chat não é um chatbot genérico colado na lateral. É uma superfície de leitura e ação financeira, com cards ricos, navegação por linguagem natural e ações simples. Sem CLI de plano selecionada, o cérebro continua o mock determinístico sobre os dados locais. Com uma CLI logada, a conversa usa esse plano e o MCP local da Clara.

Texto completo em: [Mais um app de finanças, só que bonito](https://mamaevireidev.com.br/ateneu/mais-um-app-de-financas-so-que-bonito-cf2eb2).

## Telas

<img width="1918" height="989" alt="image" src="https://github.com/user-attachments/assets/b1c57a40-12c5-44eb-b49b-1fe010096795" />

Visão geral com dados fictícios: gastos por categoria, investimentos e faturas dos cartões.

<img width="1917" height="938" alt="image" src="https://github.com/user-attachments/assets/adf1b693-03b3-4254-80bd-6cc6cc83053b" />

Metas com valores reservados, prazos e acompanhamento do progresso.

<img width="1919" height="988" alt="image" src="https://github.com/user-attachments/assets/2f4d6c1e-3056-4b36-9cc5-e57a5db01c3b" />

Agente com componentes agênticos.

## Recursos

- Dashboard com resultado mensal, entradas, saídas, fluxo acumulado e gráficos
- Lançamentos manuais, categorias personalizadas e regras de classificação automática, inclusive para marcar transferência interna
- Passos de categorias, regras, transferências e conexão com IA em Organização, Categorias
- Conversa e assistente pela CLI do plano já logado (Claude Code, Codex, Google Antigravity ou Cursor), sem a Clara guardar token
- CLI e servidor MCP locais para revisar e mapear categorias
- Integração opcional com o Pluggy Passport para importar contas, transações e investimentos
- Metas com valor desejado, prazo e acompanhamento de progresso
- Modo de demonstração com dados fictícios (isolado dos seus dados pessoais)
- Tema claro/escuro, ocultação de valores e interface responsiva
- Interface 100% em português, valores em reais (BRL)

## Como rodar

**Requisitos:** Node.js 22.13+ e npm

### Instalação rápida

**Windows:**

```powershell
git clone https://github.com/cesaroeduardo/clara-finance.git
cd clara-finance
.\setup-windows.cmd
npm run dev
```

**macOS:**

```bash
git clone https://github.com/cesaroeduardo/clara-finance.git
cd clara-finance
chmod +x ./setup-macos.sh
./setup-macos.sh
npm run dev
```

**Manual (se Node e toolchain já estiverem instalados):**

```bash
git clone https://github.com/cesaroeduardo/clara-finance.git
cd clara-finance
npm ci
npm run dev
```

Abra http://127.0.0.1:3000 no navegador. Em Organização, Configurações, as abas Bancos, Categorias, IA e Geral separam Conectar bancos, o mapeamento, Conectar IA e o MCP. A aba ativa fica em `?tab=bancos`, `?tab=categorias`, `?tab=ia` ou `?tab=geral`. O app desktop abre a mesma tela.

### Categorias e mapeamento

As despesas são organizadas por categorias. Não há um segundo nível de grupos.

1. Na importação, a categoria inicial sai das regras locais aplicadas à descrição. Sem regra, a despesa fica em Sem categoria. A categoria enviada pelo banco não é usada.
2. Para corrigir, edite o lançamento. Para repetir, crie uma regra em Categorias, Configuração.
3. Regras novas valem na próxima importação para lançamentos novos e para os que ainda estão em Sem categoria. Classificações já feitas são mantidas.
4. Transferência entre contas suas, pagamento de fatura, aplicação e resgate não entram no total de despesas.

O guia completo está em [docs/mapeamento-categorias.md](docs/mapeamento-categorias.md).

### Conectar uma IA

Em Organização, Configurações, abra a aba IA. Conectar uma IA serve para mapear categorias e tirar dúvidas sobre as finanças na aba Conversar e no assistente. Instale a CLI, faça login com o plano e escolha o provedor no seletor. A Clara detecta se `claude`, `codex`, `agy` e `cursor-agent` estão instaladas e logadas, e mostra o status de cada uma. Ela não guarda token de plano. O login fica na CLI. O uso conta no limite do plano. Os dados enviados vão para o provedor escolhido, na nuvem.

A conversa e o assistente usam a CLI escolhida, em modo não interativo, e passam o MCP local da Clara. Sem CLI selecionada, continua o assistente local. Não havia opção de chave de API neste app.

O Google Antigravity substitui a Gemini CLI para contas pessoais. [Instalação oficial](https://antigravity.google/docs/getting-started/?tab=cli). Se você usava a Gemini CLI antiga, selecione o novo provedor após fazer login.

Comandos de login:

```bash
claude auth login
codex login
agy login
cursor-agent login
```

Caminho inverso: cadastre o MCP da Clara no Claude Desktop, no ChatGPT ou no Cursor com `npm run mcp` e a pasta do projeto. Passo a passo em [docs/mapeamento-categorias.md](docs/mapeamento-categorias.md). Regras de negócio para a IA: [docs/README.md](docs/README.md).

Para mapear sem abrir o chat:

```bash
npm run map -- uncategorized
npm run map -- apply-rules
npm run mcp
```

### Configuração opcional

**Pluggy Passport (opcional):** a Clara funciona com lançamentos manuais e com dados fictícios. Conectar os bancos permite o open finance funcionar: a Clara importa saldos e lançamentos automaticamente. Em Organização, Configurações, a aba Bancos abre o passo a passo. Na primeira execução, se não houver conta nem conexão pessoal, o app abre essa aba. Dá para pular com Explorar com dados de demonstração. No endereço local (`127.0.0.1`), a mesma seção aceita o Client ID e o Client Secret, confere com a Pluggy e grava `data/pluggy-credentials.json` só neste computador. Em Contas fica só o atalho Conectar bancos.

A Pluggy não pertence à Clara Finance e a Clara Finance não pertence à Pluggy. A Clara usa o open finance fornecido pela Pluggy e respeita os [termos de serviço da Pluggy](https://www.pluggy.ai/legal). As credenciais ficam só neste computador.

Também dá para usar o `.env.local`, copiado de `.env.example`:

```dotenv
PLUGGY_CLIENT_ID=seu_client_id
PLUGGY_CLIENT_SECRET=seu_client_secret
```

O arquivo colado na tela vale na frente do `.env.local`. Com acesso pela rede (`ALLOW_LAN_ACCESS`) ou preview público, a tela não grava credencial: use o `.env.local` na máquina que roda o servidor.

O [Pluggy Passport](https://passport.pluggy.ai) (antigo Meu Pluggy) é a conta de pessoa física. O [Pluggy Dashboard](https://dashboard.pluggy.ai) é outra conta, para desenvolvedores. Para usar a Clara, crie ou entre na conta do Passport. A conta do Dashboard não é necessária. As credenciais do Dashboard não são as do Passport: não cole aqui o Client ID nem o Client Secret copiados em dashboard.pluggy.ai.

Passo a passo:

1. Abra [passport.pluggy.ai](https://passport.pluggy.ai), use **Criar conta gratuita** ou **Entrar**, e confirme o CPF se o Passport pedir **Verificar conta**.
2. Conecte o banco. Na primeira verificação, o botão é **Conectar e adicionar à carteira**. Depois, na **Carteira**, use **Conectar minha conta**.
3. No Passport, abra **Acesso via API**. A opção fica em **Conta**. Se não aparecer, fale com o [suporte do Passport](https://passport.pluggy.ai/support).
4. Em **Criar acesso via API**, escolha **Criar um time novo**, selecione a conexão e clique em **Criar acesso**. Fique nessa tela do Passport. Não abra o Dashboard e não escolha **Usar um time existente**, a menos que você já tenha um time de desenvolvedor e saiba o que isso faz.
5. No diálogo **Suas credenciais**, copie o **Client ID** e o **Client secret**. Cole os dois em Configurações, na aba Bancos, ou no `.env.local`. O secret aparece uma vez. Se perdeu, em **Acesso via API** use **Gerar novo secret**.
6. Em **Acesso via API**, na seção **Conexões na API**, espere o selo **Disponível na API** e copie o **itemId** logo abaixo do banco, ou use **Copiar itemId da API**. Em Configurações, na aba Bancos, ou em Contas, clique em **Adicionar conexão** e cole esse itemId. Cada banco tem o próprio itemId. O itemId não é o Client Secret.

Se a conexão não aparece em **Acesso via API**, conecte o banco primeiro na **Carteira** e depois selecione a conexão em **Conexões na API**. Conexão nova não entra sozinha.

O guia oficial está em [Uso pessoal com o Pluggy Passport](https://docs.pluggy.ai/pt/docs/guides/meu-pluggy-personal-use). As telas atuais estão no [guia da API do Passport](https://passport.pluggy.ai/api-guide). Suporte: [passport.pluggy.ai/support](https://passport.pluggy.ai/support).

O Dashboard só serve para quem já tem aplicação de desenvolvedor ou integração empresarial. Nesse caso, a autorização MeuPluggy dura 1 ano e se renova em Aplicações, app, Demo, Conectar Conta, MeuPluggy. O itemId dessa aplicação fica em Demo, Itens conectados. Os cliques do Dashboard estão em [Dashboard: conectores, conexões de teste e o itemId](https://docs.pluggy.ai/pt/docs/guides/dashboard-connectors).

**Logo.dev (logos de instituições):** Adicione em `.env.local`:

```dotenv
NEXT_PUBLIC_LOGO_DEV_PUBLISHABLE_KEY=pk_sua_chave_publicavel
```

Obtenha a chave em [logo.dev/dashboard/api-keys](https://www.logo.dev/dashboard/api-keys). Reinicie `npm run dev` após adicionar.

**Acesso pela rede local:** Em `.env.local`:

```dotenv
ALLOW_LAN_ACCESS=true
```

Reinicie e acesse por `http://IP-DO-COMPUTADOR:3000` de outro dispositivo na sua rede. Use apenas em rede confiável (sem login).

## Comandos úteis

```bash
npm run dev          # Inicia em modo desenvolvimento
npm run build        # Compila para produção
npm start            # Inicia versão compilada
npm run db:backup    # Backup do banco SQLite
npm run map -- uncategorized  # Lançamentos sem categoria, só neste computador
npm run mcp          # Servidor MCP local para uma IA revisar categorias
npm test             # Testes unitários
npm run test:e2e     # Testes end-to-end (Chrome)
npm run typecheck    # Verificação de tipos TypeScript
npm run lint         # Linter
```

## Aplicativo desktop

A janela Electron abre o mesmo servidor Next em `127.0.0.1`. O `npm run dev`, o `npm run build` e o deploy web continuam iguais.

### Baixar

Os instaladores da tag `desktop-vX.Y.Z` ficam na [última release](https://github.com/cesaroeduardo/clara-finance/releases/latest).

- Windows: instalador NSIS e executável portátil
- macOS Apple Silicon (arm64): dmg e zip
- macOS Intel (x64): dmg e zip

Os arquivos saem sem assinatura de código.

No macOS, o Gatekeeper pede confirmação na primeira abertura. Abra o dmg, arraste `Clara Finance` para Aplicativos, clique com o botão direito no app e escolha Abrir. Se o sistema ainda recusar, no Terminal:

```bash
xattr -cr "/Applications/Clara Finance.app"
```

### Desenvolvimento

Na primeira vez:

```bash
npm run desktop:install
npm run desktop:dev
```

A janela usa o servidor de desenvolvimento e o banco `data/finances.sqlite`. A porta padrão é `3210`. Outra porta: `CLARA_DESKTOP_PORT=3300 npm run desktop:dev`.

### Build local

Windows, na própria máquina. O NSIS e o portátil saem em `desktop/release/`. Se o prebuild do `better-sqlite3` não carregar no Electron, o script recompila o módulo nessa plataforma.

```powershell
npm run desktop:dist:win
```

macOS, num Mac. O comando gera dmg e zip para arm64 e x64 em `desktop/release/`. O pacote inclui os prebuilds `darwin-arm64` e `darwin-x64`. O app carrega o arquivo da arquitetura em que abre. Sem certificado da Apple, o build usa `identity` nulo e `CSC_IDENTITY_AUTO_DISCOVERY=false`, e segue sem notarização.

```bash
npm run desktop:dist:mac
```

No Linux, a pasta descompactada fica em `desktop/release/linux-unpacked/`:

```bash
npm run desktop:dist:linux
```

No app instalado, o banco fica em `Clara Finance/finances.sqlite` na pasta de dados do usuário. O `npm run desktop:start`, a partir do código, usa o `data/finances.sqlite` do repositório.

A Pluggy é opcional. Em Configurações, a aba Bancos explica o fluxo do Pluggy Passport (antigo Meu Pluggy) e aceita o Client ID e o Client Secret. O app confere com `POST https://api.pluggy.ai/auth` e guarda o resultado no cofre do sistema (Electron safeStorage), no arquivo `pluggy-credentials.bin` da pasta de dados do usuário. Se o sistema não tiver cofre, o mesmo arquivo fica só com permissão do usuário. O segredo não vai para o renderizador de novo e não sai da máquina, fora a chamada direta à API da Pluggy.

O `.env.local` continua valendo como reserva, na pasta de dados do usuário ou ao lado do executável. Credencial colada no app passa na frente dele. Apagar no app volta a usar o `.env.local`, se ele existir. Logo.dev, para logos, continua nesse arquivo.

### Publicar uma release

Crie e envie a tag. O workflow Desktop gera o Windows e o macOS e publica os artefatos na mesma release. A versão dentro do app passa a ser o `X.Y.Z` da tag.

```bash
git tag desktop-v0.2.0
git push origin desktop-v0.2.0
```

O app instalado, no Windows e no macOS, avisa quando existe uma tag estável mais nova e abre a página da release no navegador. A instalação fica manual.

Fora do desktop:

- Webhook do Pluggy precisa de URL pública. A sincronização manual na interface continua, se as credenciais estiverem no ambiente.
- Voz neural (XTTS) não sobe com a janela. Use `npm run dev:voice` no modo web. O microfone da janela fica liberado para a gravação do navegador.

## Tecnologias

Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Recharts, Better-SQLite3

## Dados e privacidade

- Banco SQLite em `data/finances.sqlite` (ou caminho definido em `DATABASE_PATH`)
- CLI e MCP de mapeamento leem só esse banco local. Não há sync de categorias com a nuvem
- A Clara não guarda token de plano. Se você conectar uma CLI, os dados pedidos vão para o provedor escolhido
- Dados pessoais e dados fictícios isolados
- Backups salvos em `data/backups/`
- Hooks de pre-commit protegem contra publicação acidental de dados privados
- Nenhuma criptografia automática do banco: mantenha `finances.sqlite` em armazenamento protegido
- Credenciais da Pluggy ficam no computador: cofre do app no desktop, ou `data/pluggy-credentials.json` no modo web local. A Clara envia esses dados só para a API da Pluggy

## Licença

MIT

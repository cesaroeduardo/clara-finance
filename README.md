<img width="2252" height="1168" alt="Frame 4" src="https://github.com/user-attachments/assets/e158cf5d-3b85-45d5-98d4-2fa4e670e001" />

# Clara Finance

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/reidophotoshops)

Aplicativo de finanças pessoais que roda no seu computador com banco SQLite local. Acompanhe receitas, despesas, contas bancárias (via open-finance Pluggy), investimentos e metas em um só lugar.

## Recursos

- Dashboard com resultado mensal, entradas, saídas, fluxo acumulado e gráficos
- Lançamentos manuais, categorias personalizadas e regras de classificação automática
- Integração opcional com Meu Pluggy para importar contas, transações e investimentos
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

Abra http://127.0.0.1:3000 no navegador.

### Configuração opcional

**Meu Pluggy (open-finance):** Copie `.env.example` para `.env.local` e preencha:
```dotenv
PLUGGY_CLIENT_ID=seu_client_id
PLUGGY_CLIENT_SECRET=seu_client_secret
```

Obtenha as credenciais em [dashboard.pluggy.ai](https://dashboard.pluggy.ai/) após autorizar suas contas em [meu.pluggy.ai](https://meu.pluggy.ai/). Veja instruções completas na seção "Conectar o Meu Pluggy" do README original.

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
npm test             # Testes unitários
npm run test:e2e     # Testes end-to-end (Chrome)
npm run typecheck    # Verificação de tipos TypeScript
npm run lint         # Linter
```

## Tecnologias

Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Recharts, Better-SQLite3

## Dados e privacidade

- Banco SQLite em `data/finances.sqlite` (ou caminho definido em `DATABASE_PATH`)
- Dados pessoais e dados fictícios isolados
- Backups salvos em `data/backups/`
- Hooks de pre-commit protegem contra publicação acidental de dados privados
- Nenhuma criptografia automática: mantenha o banco em armazenamento protegido

## Licença

MIT

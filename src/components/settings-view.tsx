"use client";

import { AiConnectPanel } from "./ai-connect";

export function SettingsView() {
  return (
    <section className="settings-view">
      <h1>Configurações</h1>
      <h2>Conectar IA</h2>
      <AiConnectPanel />
      <h2>MCP da Clara em outro app</h2>
      <p>
        O caminho inverso também vale: cadastre o MCP local da Clara no Claude
        Desktop, no ChatGPT ou no Cursor. O servidor lê só o SQLite desta
        máquina.
      </p>
      <pre>{`npm run mcp`}</pre>
      <p>
        No Claude Desktop e no Cursor, use o comando acima e a pasta do projeto.
        No ChatGPT, use MCP local se o app aceitar. O passo a passo está no
        README e em docs/mapeamento-categorias.md.
      </p>
    </section>
  );
}

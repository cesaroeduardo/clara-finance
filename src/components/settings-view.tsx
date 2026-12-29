"use client";

import { AiConnectPanel } from "./ai-connect";
import { ConnectBanksSection } from "./pluggy-setup";
import { SetupStepList } from "./setup-steps";
import { AI_CONNECT_ANCHOR } from "@/lib/connect-banks";
import {
  MAPPING_SETUP_ANCHOR,
  mappingAndAiSetupSteps,
} from "@/lib/setup-steps";
import type { FinanceData } from "@/lib/types";

export function SettingsView({
  data,
  onAddConnection,
  onSkipDemo,
  onUsePersonal,
  onCredentialsChanged,
  sync,
  syncing,
}: {
  data: FinanceData;
  onAddConnection: () => void;
  onSkipDemo: () => void;
  onUsePersonal: () => void;
  onCredentialsChanged: () => void;
  sync: () => void;
  syncing: boolean;
}) {
  const mappingSteps = mappingAndAiSetupSteps.filter(
    (step) => step.id !== "conectar-ia",
  );

  return (
    <section className="settings-view">
      <h1>Configurações</h1>
      <ConnectBanksSection
        data={data}
        onAddConnection={onAddConnection}
        onSkipDemo={onSkipDemo}
        onUsePersonal={onUsePersonal}
        onCredentialsChanged={onCredentialsChanged}
        sync={sync}
        syncing={syncing}
      />
      <section id={MAPPING_SETUP_ANCHOR} className="mapping-setup">
        <h2>Mapeamento</h2>
        <SetupStepList
          steps={mappingSteps}
          startIndex={1}
        />
      </section>
      <section id={AI_CONNECT_ANCHOR} className="settings-ai">
        <h2>Conectar IA</h2>
        <AiConnectPanel />
      </section>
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

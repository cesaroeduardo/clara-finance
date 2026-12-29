"use client";

import { AiConnectPanel } from "./ai-connect";
import { CardsSettingsSection } from "@/components/cards-settings-section";
import type { Mutate } from "@/components/finance-form";
import { ConnectBanksSection } from "./pluggy-setup";
import { SetupStepList } from "./setup-steps";
import { FinanceSurface } from "@/components/ui/finance-surface";
import { ShellHeader } from "@/components/ui/surface";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChatCircle, Code, Tag } from "@/components/icons";
import { AI_CONNECT_ANCHOR } from "@/lib/connect-banks";
import {
  MAPPING_SETUP_ANCHOR,
  mappingAndAiSetupSteps,
} from "@/lib/setup-steps";
import {
  SETTINGS_TAB_LABELS,
  SETTINGS_TABS,
  type SettingsTab,
} from "@/lib/settings-tabs";
import type { FinanceData } from "@/lib/types";

export function SettingsView({
  tab,
  onTabChange,
  data,
  onAddConnection,
  onSkipDemo,
  onUsePersonal,
  onCredentialsChanged,
  sync,
  syncing,
  mutate,
}: {
  tab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  data: FinanceData;
  onAddConnection: () => void;
  onSkipDemo: () => void;
  onUsePersonal: () => void;
  onCredentialsChanged: () => void;
  sync: () => void;
  syncing: boolean;
  mutate: Mutate;
}) {
  const mappingSteps = mappingAndAiSetupSteps.filter(
    (step) => step.id !== "conectar-ia",
  );

  return (
    <section className="settings-view">
      <h1>Configurações</h1>
      <Tabs
        value={tab}
        onValueChange={(next) => {
          if (next && SETTINGS_TABS.includes(next as SettingsTab)) {
            onTabChange(next as SettingsTab);
          }
        }}
      >
        <TabsList
          aria-label="Seções de configurações"
          className="settings-tabs"
        >
          {SETTINGS_TABS.map((id) => (
            <TabsTrigger key={id} value={id}>
              {SETTINGS_TAB_LABELS[id]}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="bancos" className="settings-tab-panel">
          <ConnectBanksSection
            data={data}
            onAddConnection={onAddConnection}
            onSkipDemo={onSkipDemo}
            onUsePersonal={onUsePersonal}
            onCredentialsChanged={onCredentialsChanged}
            sync={sync}
            syncing={syncing}
          />
        </TabsContent>
        <TabsContent value="categorias" className="settings-tab-panel">
          <FinanceSurface
            render={<section id={MAPPING_SETUP_ANCHOR} />}
            className="finance-card setup-card"
            header={
              <ShellHeader
                as="h2"
                icon={Tag}
                title="Mapeamento"
                subtitle="Como a categoria de cada despesa é escolhida."
              />
            }
          >
            <SetupStepList steps={mappingSteps} startIndex={1} />
          </FinanceSurface>
        </TabsContent>
        <TabsContent value="ia" className="settings-tab-panel">
          <FinanceSurface
            render={<section id={AI_CONNECT_ANCHOR} />}
            className="finance-card setup-card"
            header={
              <ShellHeader
                as="h2"
                icon={ChatCircle}
                title="Conectar IA"
                subtitle="Mapear categorias e tirar dúvidas."
              />
            }
          >
            <AiConnectPanel />
          </FinanceSurface>
        </TabsContent>
        <TabsContent value="cartoes" className="settings-tab-panel">
          <CardsSettingsSection data={data} mutate={mutate} />
        </TabsContent>
        <TabsContent value="geral" className="settings-tab-panel">
          <FinanceSurface
            className="finance-card setup-card"
            header={
              <ShellHeader
                as="h2"
                icon={Code}
                title="MCP da Clara em outro app"
                subtitle="O servidor lê só o SQLite desta máquina."
              />
            }
          >
            <div className="settings-card-copy">
              <p>
                O caminho inverso também vale: cadastre o MCP local da Clara no
                Claude Desktop, no ChatGPT ou no Cursor.
              </p>
              <pre>{`npm run mcp`}</pre>
              <p>
                No Claude Desktop e no Cursor, use o comando acima e a pasta do
                projeto. No ChatGPT, use MCP local se o app aceitar. O passo a
                passo está no README e em docs/mapeamento-categorias.md.
              </p>
            </div>
          </FinanceSurface>
        </TabsContent>
      </Tabs>
    </section>
  );
}

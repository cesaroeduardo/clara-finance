"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FinanceSurface } from "@/components/ui/finance-surface";
import { ShellHeader } from "@/components/ui/surface";
import { SettingsShortcut } from "./settings-shortcut";
import { ArrowSquareOut, Check, Plugs } from "@/components/icons";
import {
  CONNECT_BANKS_ANCHOR,
  CONNECT_BANK_STEPS,
  connectStepDone,
  type ConnectBanksState,
} from "@/lib/connect-banks";
import type { FinanceData } from "@/lib/types";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";

function readDesktop() {
  return Boolean(window.claraDesktop);
}

function readLocalHost() {
  const host = window.location.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

const PASSPORT = "https://passport.pluggy.ai";
const PERSONAL_GUIDE =
  "https://docs.pluggy.ai/pt/docs/guides/meu-pluggy-personal-use";
const PASSPORT_API_GUIDE = "https://passport.pluggy.ai/api-guide";
const PASSPORT_SUPPORT = "https://passport.pluggy.ai/support";
const DASHBOARD = "https://dashboard.pluggy.ai";
const DASHBOARD_GUIDE =
  "https://docs.pluggy.ai/pt/docs/guides/dashboard-connectors";
const PLUGGY_TERMS = "https://www.pluggy.ai/legal";

type Source = "desktop" | "file" | "env" | "none";
type Storage = "safe" | "file" | "none";

type Access = {
  configured: boolean;
  source: Source;
  canSave: boolean;
  storage: Storage;
};

function externalLink(href: string, label: string) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={buttonVariants({
        variant: "secondary",
        size: "xs",
        className: "setup-step-action",
      })}
    >
      {label}
      <ArrowSquareOut size={12} />
    </a>
  );
}

function textLink(href: string, label: string) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {label}
    </a>
  );
}

function storageNote(access: Access) {
  if (access.source === "desktop" && access.storage === "safe") {
    return "Conferido. Salvo no cofre do sistema, só neste computador.";
  }
  if (access.source === "desktop") {
    return "Conferido. Este computador não ofereceu cofre, então o arquivo ficou na pasta do app.";
  }
  if (access.source === "file") {
    return "Conferido. Salvo na pasta data deste computador.";
  }
  if (access.source === "env") {
    return "A Clara está usando o .env.local. Colar aqui passa a valer no lugar dele, até você apagar.";
  }
  return "";
}

async function readAccess(): Promise<Access> {
  const desktop = window.claraDesktop;
  const [local, remote] = await Promise.all([
    desktop ? desktop.pluggyStatus().catch(() => null) : Promise.resolve(null),
    fetch("/api/pluggy/credentials", { cache: "no-store" })
      .then(async (response) => (response.ok ? response.json() : null))
      .catch(() => null),
  ]);
  const source: Source =
    remote?.source === "desktop" ||
    remote?.source === "file" ||
    remote?.source === "env"
      ? remote.source
      : "none";
  const desktopOn = Boolean(local?.configured);
  const storage: Storage =
    local?.storage === "safe" || local?.storage === "file"
      ? local.storage
      : "none";
  return {
    configured: desktopOn || Boolean(remote?.configured),
    source: desktopOn ? "desktop" : source,
    canSave: Boolean(desktop) || Boolean(remote?.canSave),
    storage: desktopOn ? storage : source === "file" ? "file" : "none",
  };
}

function stepBody(id: string): ReactNode {
  if (id === "passport-account") {
    return (
      <p>
        Abra {textLink(PASSPORT, "passport.pluggy.ai")} e crie ou entre na
        conta. O Passport é a conta pessoal. O Dashboard é outra conta, para
        desenvolvedores.
      </p>
    );
  }
  if (id === "connect-bank") {
    return (
      <p>
        No Passport, conecte o banco na Carteira. Na primeira vez o botão é
        Conectar e adicionar à carteira.
      </p>
    );
  }
  if (id === "api-access") {
    return (
      <p>
        Em Conta, abra Acesso via API, crie o acesso e selecione a conexão. Se
        ela não aparecer, conecte o banco antes.
      </p>
    );
  }
  if (id === "credentials") {
    return (
      <p>
        No diálogo Suas credenciais, copie o Client ID e o Client secret. Cole
        os dois abaixo.
      </p>
    );
  }
  if (id === "connection") {
    return (
      <p>
        Em Conexões na API, copie o itemId da conexão com o selo Disponível na
        API. Cada banco tem o próprio itemId.
      </p>
    );
  }
  return null;
}

function stepLinks(id: string) {
  if (id === "passport-account" || id === "connect-bank") {
    return (
      <div className="pluggy-links">{externalLink(PASSPORT, "Passport")}</div>
    );
  }
  if (id === "api-access") {
    return (
      <div className="pluggy-links">
        {externalLink(PASSPORT_API_GUIDE, "Guia da API")}
      </div>
    );
  }
  return null;
}

export function ConnectBanksSection({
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
  const desktop = useSyncExternalStore(
    () => () => undefined,
    readDesktop,
    () => false,
  );
  const localHost = useSyncExternalStore(
    () => () => undefined,
    readLocalHost,
    () => false,
  );
  const [access, setAccess] = useState<Access | null>(null);
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedNote, setSavedNote] = useState("");

  useEffect(() => {
    let cancel = false;
    readAccess().then((next) => {
      if (!cancel) setAccess(next);
    });
    return () => {
      cancel = true;
    };
  }, [savedNote]);

  const configured = access ? access.configured : data.pluggyConfigured;
  const canPaste = desktop || (access ? access.canSave : localHost);
  const showForm = canPaste && (!configured || editing);
  const note = savedNote || (access ? storageNote(access) : "");
  const personalEmpty =
    data.mode === "personal" &&
    data.accounts.length === 0 &&
    data.connections.length === 0;
  const state: ConnectBanksState = {
    credentialsSaved: configured,
    connectionAdded: data.mode === "personal" && data.connections.length > 0,
    firstSyncOk:
      data.mode === "personal" &&
      data.connections.some((connection) => Boolean(connection.lastSync)),
  };

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const desktopApi = window.claraDesktop;
      if (desktopApi) {
        const result = await desktopApi.savePluggyCredentials({
          clientId,
          clientSecret,
        });
        if (!result.ok) throw new Error(result.error);
        setSavedNote(
          result.storage === "safe"
            ? storageNote({
                configured: true,
                source: "desktop",
                canSave: true,
                storage: "safe",
              })
            : storageNote({
                configured: true,
                source: "desktop",
                canSave: true,
                storage: "file",
              }),
        );
      } else {
        const response = await fetch("/api/pluggy/credentials", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ clientId, clientSecret }),
        });
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!response.ok) {
          throw new Error(body?.error || "Não foi possível salvar.");
        }
        setSavedNote(
          storageNote({
            configured: true,
            source: "file",
            canSave: true,
            storage: "file",
          }),
        );
      }
      setClientSecret("");
      setEditing(false);
      onCredentialsChanged();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Não foi possível salvar.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function clearSaved() {
    setBusy(true);
    setError("");
    try {
      const desktopApi = window.claraDesktop;
      if (desktopApi) {
        await desktopApi.clearPluggyCredentials();
      } else {
        const response = await fetch("/api/pluggy/credentials", {
          method: "DELETE",
          headers: { "content-type": "application/json" },
          body: "{}",
        });
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!response.ok) {
          throw new Error(body?.error || "Não foi possível apagar.");
        }
      }
      setSavedNote(
        "Credenciais coladas apagadas. Se existir um .env.local, ele volta a valer.",
      );
      setEditing(false);
      onCredentialsChanged();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Não foi possível apagar.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <FinanceSurface
      render={<section id={CONNECT_BANKS_ANCHOR} />}
      className="finance-card setup-card"
      header={
        <ShellHeader
          as="h2"
          icon={Plugs}
          title="Conectar bancos"
          subtitle="Opcional. A Clara funciona sem a Pluggy."
        />
      }
    >
      <p className="pluggy-lead">
        Conectar os bancos permite o open finance funcionar: a Clara importa
        saldos e lançamentos automaticamente.
      </p>
      <p className="pluggy-lead">
        A Pluggy não pertence à Clara Finance e a Clara Finance não pertence à
        Pluggy. A Clara usa o open finance fornecido pela Pluggy e respeita os{" "}
        {textLink(PLUGGY_TERMS, "termos de serviço da Pluggy")}. As credenciais
        ficam só neste computador.
      </p>
      {data.mode === "demo" ? (
        <p className="pluggy-lead">
          Os dados fictícios estão ligados. Para sincronizar o banco, use seus
          dados.{" "}
          <button
            type="button"
            className="connect-banks-inline"
            onClick={onUsePersonal}
          >
            Usar meus dados
          </button>
        </p>
      ) : null}
      <ol className="setup-steps">
        {CONNECT_BANK_STEPS.map((step, index) => {
          const done = connectStepDone(step.detect, state);
          const syncDone = step.id === "connection" && state.firstSyncOk;
          return (
            <li
              key={step.id}
              className={`setup-step${done || syncDone ? " is-done" : ""}`}
            >
              <span className="setup-step-index" aria-hidden="true">
                {done || syncDone ? (
                  <Check size={12} weight="bold" />
                ) : (
                  index + 1
                )}
              </span>
              <div className="setup-step-body">
                <div className="setup-step-copy">
                  <h3>{step.title}</h3>
                  {stepBody(step.id)}
                  {step.detect !== "none" ? (
                    <p className="setup-step-status">
                      {done ? "Concluído" : "Pendente"}
                      {step.id === "connection"
                        ? state.firstSyncOk
                          ? ". Primeira sincronização concluída."
                          : state.connectionAdded
                            ? ". Primeira sincronização pendente."
                            : ""
                        : ""}
                    </p>
                  ) : null}
                </div>
                {stepLinks(step.id)}
                {step.id === "connection" ? (
                  <div className="pluggy-links">
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      onClick={onAddConnection}
                    >
                      Adicionar conexão
                    </Button>
                    {state.connectionAdded && state.credentialsSaved ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="secondary"
                        disabled={syncing}
                        onClick={sync}
                      >
                        {syncing ? "Sincronizando..." : "Sincronizar"}
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      {showForm ? (
        <form className="pluggy-form" onSubmit={save}>
          <label htmlFor="pluggy-client-id">
            Client ID
            <Input
              id="pluggy-client-id"
              name="pluggy-client-id"
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              placeholder="Cole o Client ID"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={200}
              required
            />
          </label>
          <label htmlFor="pluggy-client-secret">
            Client Secret
            <Input
              id="pluggy-client-secret"
              name="pluggy-client-secret"
              type="password"
              value={clientSecret}
              onChange={(event) => setClientSecret(event.target.value)}
              placeholder="Cole o Client Secret"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={200}
              required
            />
          </label>
          <div className="pluggy-actions">
            <Button type="submit" disabled={busy}>
              {busy ? "Conferindo..." : "Conferir e salvar"}
            </Button>
          </div>
        </form>
      ) : null}
      {access && !canPaste ? (
        <p className="pluggy-lead">
          Neste endereço a tela não grava o Client Secret. No computador que
          roda a Clara, abra por 127.0.0.1, ou use o .env.local.
        </p>
      ) : null}
      <details className="setup-more">
        <summary>Saiba mais</summary>
        <p>
          As credenciais do Dashboard não servem no Passport. Não cole aqui o
          Client ID nem o Client Secret copiados em dashboard.pluggy.ai.
        </p>
        <p>
          O secret aparece uma vez. Se perdeu, em Acesso via API use Gerar novo
          secret.
        </p>
        <p>
          Guias: {textLink(PASSPORT_API_GUIDE, "guia da API do Passport")},{" "}
          {textLink(PERSONAL_GUIDE, "guia oficial de uso pessoal")} e{" "}
          {textLink(PASSPORT_SUPPORT, "suporte do Passport")}.
        </p>
        <p>
          O Dashboard só vale se você já tem aplicação de desenvolvedor ou
          integração empresarial. Nesse caso, a autorização MeuPluggy dura 1 ano
          e se renova em Aplicações, app, Demo, Conectar Conta, MeuPluggy.
        </p>
        <div className="pluggy-links">
          {externalLink(DASHBOARD, "Dashboard")}
          {externalLink(DASHBOARD_GUIDE, "Onde clicar")}
        </div>
      </details>
      {note ? <p className="pluggy-status">{note}</p> : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="pluggy-actions pluggy-footer">
        {configured && canPaste && !showForm ? (
          <Button
            type="button"
            variant="secondary"
            onClick={() => setEditing(true)}
          >
            Trocar credenciais
          </Button>
        ) : null}
        {access && (access.source === "desktop" || access.source === "file") ? (
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={clearSaved}
          >
            Apagar credenciais salvas
          </Button>
        ) : null}
        {personalEmpty || data.mode === "demo" ? (
          <Button type="button" variant="ghost" onClick={onSkipDemo}>
            Explorar com dados de demonstração
          </Button>
        ) : null}
      </div>
    </FinanceSurface>
  );
}

export function ConnectBanksShortcut({ onOpen }: { onOpen: () => void }) {
  return (
    <SettingsShortcut
      icon={Plugs}
      title="Conecte o banco em Configurações."
      actionLabel="Conectar bancos"
      onOpen={onOpen}
    />
  );
}

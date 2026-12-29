"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FinanceSurface } from "@/components/ui/finance-surface";
import { ShellHeader } from "@/components/ui/surface";
import { ArrowSquareOut, Check, ShieldCheck } from "@/components/icons";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";

const DISMISS_KEY = "clara-pluggy-dismissed";
const listeners = new Set<() => void>();
let forceOpen = false;

function emitPluggySetup() {
  for (const listener of listeners) listener();
}

function subscribePluggySetup(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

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
    return "Conferido. Salvo no cofre do sistema, só neste computador. A Clara manda esses dados só para a Pluggy.";
  }
  if (access.source === "desktop") {
    return "Conferido. Este computador não ofereceu cofre, então o arquivo ficou na pasta do app. A Clara manda esses dados só para a Pluggy.";
  }
  if (access.source === "file") {
    return "Conferido. Salvo na pasta data deste computador. A Clara manda esses dados só para a Pluggy.";
  }
  if (access.source === "env") {
    return "A Clara está usando o .env.local. Colar aqui passa a valer no lugar dele, até você apagar.";
  }
  return "";
}

async function readAccess(): Promise<Access> {
  const desktop = window.claraDesktop;
  const [local, remote] = await Promise.all([
    desktop
      ? desktop.pluggyStatus().catch(() => null)
      : Promise.resolve(null),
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
    local?.storage === "safe" || local?.storage === "file" ? local.storage : "none";
  return {
    configured: desktopOn || Boolean(remote?.configured),
    source: desktopOn ? "desktop" : source,
    canSave: Boolean(desktop) || Boolean(remote?.canSave),
    storage: desktopOn ? storage : source === "file" ? "file" : "none",
  };
}

export function PluggySetup({
  connections,
  snapshotConfigured,
  onAddConnection,
}: {
  connections: number;
  snapshotConfigured: boolean;
  onAddConnection: () => void;
}) {
  const dismissed = useSyncExternalStore(
    subscribePluggySetup,
    readDismissed,
    () => true,
  );
  const forced = useSyncExternalStore(
    subscribePluggySetup,
    () => forceOpen,
    () => false,
  );
  const desktop = useSyncExternalStore(
    subscribePluggySetup,
    readDesktop,
    () => false,
  );
  const localHost = useSyncExternalStore(
    subscribePluggySetup,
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

  const configured = access ? access.configured : snapshotConfigured;
  const visible =
    forced || (!dismissed && (connections === 0 || !configured));
  if (!visible) return null;

  const canPaste = desktop || (access ? access.canSave : localHost);
  const showForm = canPaste && (!configured || editing);
  const note = savedNote || (access ? storageNote(access) : "");

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // A tela fecha mesmo se o navegador bloquear o armazenamento.
    }
    forceOpen = false;
    emitPluggySetup();
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const desktop = window.claraDesktop;
      if (desktop) {
        const result = await desktop.savePluggyCredentials({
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
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Não foi possível salvar.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function clearSaved() {
    setBusy(true);
    setError("");
    try {
      const desktop = window.claraDesktop;
      if (desktop) {
        await desktop.clearPluggyCredentials();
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
      render={<section />}
      className="finance-card setup-card"
      header={
        <ShellHeader
          as="h2"
          icon={ShieldCheck}
          title="Bancos"
          subtitle="Opcional. A Clara funciona sem a Pluggy."
        />
      }
    >
      <p className="pluggy-lead">
        O {textLink(PASSPORT, "Pluggy Passport")} (antigo Meu Pluggy) é a conta
        de pessoa física. O {textLink(DASHBOARD, "Pluggy Dashboard")} é outra
        conta, para desenvolvedores. Para usar a Clara, crie ou entre na conta
        do Passport. A conta do Dashboard não é necessária. As credenciais do
        Dashboard não são as do Passport: não cole aqui o Client ID nem o Client
        Secret copiados em dashboard.pluggy.ai.
      </p>
      <ol className="setup-steps">
        <li className="setup-step">
          <span className="setup-step-index" aria-hidden="true">
            1
          </span>
          <div className="setup-step-body">
            <div className="setup-step-copy">
              <h3>Criar conta no Passport</h3>
              <p>
                Abra {textLink(PASSPORT, "passport.pluggy.ai")}, use Criar conta
                gratuita ou Entrar, e confirme o CPF se o Passport pedir
                Verificar conta.
              </p>
            </div>
            <div className="pluggy-links">
              {externalLink(PASSPORT, "Passport")}
              {externalLink(PERSONAL_GUIDE, "Guia oficial")}
            </div>
          </div>
        </li>
        <li className="setup-step">
          <span className="setup-step-index" aria-hidden="true">
            2
          </span>
          <div className="setup-step-body">
            <div className="setup-step-copy">
              <h3>Conectar o banco</h3>
              <p>
                Na primeira verificação, use Conectar e adicionar à carteira.
                Depois, na Carteira, use Conectar minha conta. A senha do banco
                fica no Passport.
              </p>
            </div>
          </div>
        </li>
        <li className="setup-step">
          <span className="setup-step-index" aria-hidden="true">
            3
          </span>
          <div className="setup-step-body">
            <div className="setup-step-copy">
              <h3>Abrir Acesso via API</h3>
              <p>
                No Passport, abra Acesso via API. A opção fica em Conta. Se não
                aparecer, fale com o{" "}
                {textLink(PASSPORT_SUPPORT, "suporte do Passport")}.
              </p>
            </div>
            <div className="pluggy-links">
              {externalLink(PASSPORT_API_GUIDE, "Guia da API")}
              {externalLink(PASSPORT_SUPPORT, "Suporte")}
            </div>
          </div>
        </li>
        <li className="setup-step">
          <span className="setup-step-index" aria-hidden="true">
            4
          </span>
          <div className="setup-step-body">
            <div className="setup-step-copy">
              <h3>Habilitar e selecionar a conexão</h3>
              <p>
                Em Criar acesso via API, escolha Criar um time novo, selecione a
                conexão e clique em Criar acesso. Fique no Passport. Não abra o
                Dashboard. Se a conexão não aparece, conecte o banco na Carteira
                e depois selecione em Conexões na API.
              </p>
            </div>
          </div>
        </li>
        <li className={`setup-step${configured ? " is-done" : ""}`}>
          <span className="setup-step-index" aria-hidden="true">
            {configured ? <Check size={12} weight="bold" /> : "5"}
          </span>
          <div className="setup-step-body">
            <div className="setup-step-copy">
              <h3>Copiar Client ID e Client Secret</h3>
              <p>
                No diálogo Suas credenciais, copie o Client ID e o Client
                secret. Cole os dois nesta tela, em Bancos. O secret aparece uma
                vez. Se perdeu, em Acesso via API use Gerar novo secret. Não use
                as credenciais do Dashboard.
              </p>
            </div>
          </div>
        </li>
        <li className={`setup-step${connections > 0 ? " is-done" : ""}`}>
          <span className="setup-step-index" aria-hidden="true">
            {connections > 0 ? <Check size={12} weight="bold" /> : "6"}
          </span>
          <div className="setup-step-body">
            <div className="setup-step-copy">
              <h3>Copiar o itemId da conexão</h3>
              <p>
                Em Acesso via API, na seção Conexões na API, espere o selo
                Disponível na API e copie o itemId logo abaixo do banco. Clique
                em Adicionar conexão e cole esse itemId. Cada banco tem o
                próprio itemId. Se reconectar, confira o id: ele pode mudar.
              </p>
            </div>
            <Button type="button" size="xs" variant="secondary" onClick={onAddConnection}>
              Adicionar conexão
            </Button>
          </div>
        </li>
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
              placeholder="Passport, Acesso via API, Suas credenciais"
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
              placeholder="Passport, Acesso via API, Suas credenciais"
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
          roda a Clara, abra por 127.0.0.1 com o acesso pela rede desligado, ou
          use o .env.local.
        </p>
      ) : null}
      <p className="pluggy-lead">
        Guias e suporte: {textLink(PASSPORT, "passport.pluggy.ai")},{" "}
        {textLink(PASSPORT_API_GUIDE, "guia da API")},{" "}
        {textLink(PERSONAL_GUIDE, "guia oficial de uso pessoal")} e{" "}
        {textLink(PASSPORT_SUPPORT, "passport.pluggy.ai/support")}.
      </p>
      <p className="pluggy-lead">
        Se você já tem aplicação de desenvolvedor no Dashboard ou integração
        empresarial, o Dashboard continua valendo. Essa conta é diferente da
        conta do Passport. A autorização MeuPluggy nesse caso dura 1 ano e se
        renova em Aplicações, app, Demo, Conectar Conta, MeuPluggy.
      </p>
      <div className="pluggy-links setup-dashboard-links">
        {externalLink(DASHBOARD, "Dashboard")}
        {externalLink(DASHBOARD_GUIDE, "Onde clicar")}
      </div>
      {note ? <p className="pluggy-status">{note}</p> : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="pluggy-actions pluggy-footer">
        {configured && canPaste && !showForm ? (
          <Button type="button" variant="secondary" onClick={() => setEditing(true)}>
            Trocar credenciais
          </Button>
        ) : null}
        {access && (access.source === "desktop" || access.source === "file") ? (
          <Button type="button" variant="ghost" disabled={busy} onClick={clearSaved}>
            Apagar credenciais salvas
          </Button>
        ) : null}
        <Button type="button" variant="ghost" onClick={dismiss}>
          Deixar para depois
        </Button>
      </div>
    </FinanceSurface>
  );
}

export function openPluggySetup() {
  forceOpen = true;
  emitPluggySetup();
}

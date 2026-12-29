"use client";

import { useId, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

type ProviderStatus = {
  id: "claude" | "codex" | "gemini" | "cursor";
  label: string;
  plan: string;
  binary: string | null;
  installed: boolean;
  loggedIn: boolean;
  loginKnown: boolean;
  detail: string;
  installCommand: string;
  loginCommand: string;
};

type AiState = {
  selected: "mock" | ProviderStatus["id"];
  providers: ProviderStatus[];
};

type Snapshot = {
  state: AiState | null;
  error: string;
  saving: boolean;
};

const listeners = new Set<() => void>();
let snapshot: Snapshot = { state: null, error: "", saving: false };
let started = false;

function emit() {
  for (const listener of listeners) listener();
}

function setSnapshot(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  emit();
}

async function loadAiStatus() {
  try {
    const response = await fetch("/api/clara/ai?mode=personal", {
      cache: "no-store",
    });
    const body = (await response.json()) as AiState & { error?: string };
    if (!response.ok)
      throw new Error(body.error || "Não foi possível ler as CLIs.");
    setSnapshot({ state: body, error: "" });
  } catch (err) {
    setSnapshot({
      error:
        err instanceof Error ? err.message : "Não foi possível ler as CLIs.",
    });
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    void loadAiStatus();
  }
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return snapshot;
}

function statusLabel(provider: ProviderStatus) {
  if (!provider.installed) return "Não instalada";
  if (provider.loggedIn) return "Instalada e logada";
  if (!provider.loginKnown) return "Instalada, login não confirmado";
  return "Instalada, sem login";
}

export function AiConnectPanel({ compact = false }: { compact?: boolean }) {
  const group = useId();
  const { state, error, saving } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getSnapshot,
  );

  async function choose(selected: AiState["selected"]) {
    setSnapshot({ saving: true, error: "" });
    try {
      const response = await fetch("/api/clara/ai?mode=personal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selected }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok)
        throw new Error(body.error || "Não foi possível salvar.");
      setSnapshot({
        state: state ? { ...state, selected } : state,
        saving: false,
      });
    } catch (err) {
      setSnapshot({
        saving: false,
        error:
          err instanceof Error ? err.message : "Não foi possível salvar.",
      });
    }
  }

  return (
    <div className={compact ? "ai-connect ai-connect-compact" : "ai-connect"}>
      <p className="ai-connect-lead">
        A Clara não guarda token de plano. Ela usa a CLI já instalada e logada
        neste computador. O uso conta no limite do plano. O login fica na CLI,
        não na Clara. Os dados enviados vão para o provedor escolhido, na nuvem.
      </p>
      <div className="ai-connect-list" role="radiogroup" aria-label="Conectar IA">
        <label className="ai-connect-option">
          <input
            type="radio"
            name={group}
            checked={state?.selected === "mock"}
            disabled={!state || saving}
            onChange={() => void choose("mock")}
          />
          <span>
            <strong>Clara local</strong>
            <small>Sem IA na nuvem. Continua o assistente local.</small>
          </span>
        </label>
        {(state?.providers || []).map((provider) => (
          <label className="ai-connect-option" key={provider.id}>
            <input
              type="radio"
              name={group}
              checked={state?.selected === provider.id}
              disabled={!state || saving || !provider.installed}
              onChange={() => void choose(provider.id)}
            />
            <span>
              <strong>{provider.label}</strong>
              <small>
                {statusLabel(provider)}. Plano: {provider.plan}.
              </small>
              <small>{provider.detail}</small>
              {!provider.installed ? (
                <code>{provider.installCommand}</code>
              ) : !provider.loggedIn ? (
                <code>{provider.loginCommand}</code>
              ) : null}
            </span>
          </label>
        ))}
      </div>
      {error ? <p className="ai-connect-error">{error}</p> : null}
      <Button type="button" variant="outline" onClick={() => void loadAiStatus()}>
        Atualizar status
      </Button>
    </div>
  );
}

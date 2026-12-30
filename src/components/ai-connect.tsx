"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusPill } from "@/components/ui/status-pill";
import { CheckCircle, Clock, WarningCircle } from "@/components/icons";

type ProviderStatus = {
  id: "claude" | "codex" | "antigravity" | "cursor";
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

function statusTone(provider: ProviderStatus) {
  if (provider.loggedIn) return "positive" as const;
  if (provider.installed) return "warning" as const;
  return "neutral" as const;
}

function statusIcon(provider: ProviderStatus) {
  if (provider.loggedIn) return CheckCircle;
  if (provider.installed) return Clock;
  return WarningCircle;
}

export function AiConnectPanel({ compact = false }: { compact?: boolean }) {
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
        error: err instanceof Error ? err.message : "Não foi possível salvar.",
      });
    }
  }

  const options = [
    { value: "mock", label: "Clara local", disabled: false },
    ...(state?.providers || []).map((provider) => ({
      value: provider.id,
      label: provider.label,
      disabled: !provider.installed,
    })),
  ];

  return (
    <div
      className={
        compact
          ? "ai-connect ai-connect-compact"
          : "ai-connect settings-card-copy"
      }
    >
      <p className="ai-connect-lead">
        Conectar uma IA serve para mapear categorias e tirar dúvidas sobre as
        finanças na aba Conversar e no assistente.
      </p>
      <p className="ai-connect-lead">
        Para conectar: instale a CLI, faça login com o plano e escolha o
        provedor no seletor. A Clara não guarda token. O uso conta no limite do
        plano. Os dados enviados vão para o provedor escolhido.
      </p>
      <label className="ai-connect-select">
        Provedor
        <Select
          value={state?.selected ?? "mock"}
          onValueChange={(next) => {
            if (next == null) return;
            void choose(next as AiState["selected"]);
          }}
          disabled={!state || saving}
          items={options.map((option) => ({
            value: option.value,
            label: option.label,
          }))}
        >
          <SelectTrigger aria-label="Conectar IA">
            <SelectValue placeholder="Escolher provedor" />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                label={option.label}
                disabled={option.disabled}
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
      <ul className="ai-provider-status">
        <li>
          <div>
            <strong>Clara local</strong>
            <small>Sem IA na nuvem. Continua o assistente local.</small>
          </div>
          <StatusPill tone="neutral" size="sm">
            Sempre disponível
          </StatusPill>
        </li>
        {(state?.providers || []).map((provider) => (
          <li key={provider.id}>
            <div>
              <strong>{provider.label}</strong>
              <small>
                Plano: {provider.plan}. {provider.detail}
              </small>
              {!provider.installed ? (
                <code>{provider.installCommand}</code>
              ) : !provider.loggedIn ? (
                <code>{provider.loginCommand}</code>
              ) : null}
            </div>
            <StatusPill
              tone={statusTone(provider)}
              size="sm"
              icon={statusIcon(provider)}
            >
              {statusLabel(provider)}
            </StatusPill>
          </li>
        ))}
      </ul>
      {error ? <p className="ai-connect-error">{error}</p> : null}
      <Button
        type="button"
        variant="outline"
        onClick={() => void loadAiStatus()}
      >
        Atualizar status
      </Button>
    </div>
  );
}

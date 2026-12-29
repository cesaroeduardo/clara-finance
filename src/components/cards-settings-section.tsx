"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { InstitutionLogo } from "@/components/institution-logo";
import type { Mutate } from "@/components/finance-form";
import {
  accountChannelLabel,
  displayInstitution,
} from "@/lib/accounts";
import type { Account, FinanceData } from "@/lib/types";

function originalName(account: Account) {
  return account.originalName || account.name;
}

function AccountRenameRow({
  account,
  data,
  mutate,
}: {
  account: Account;
  data: FinanceData;
  mutate: Mutate;
}) {
  const institution = displayInstitution(account, data.connections);
  const [value, setValue] = useState(account.displayName || "");
  const [saving, setSaving] = useState(false);
  const dirty = value.trim() !== (account.displayName || "");

  async function save(next: string) {
    setSaving(true);
    try {
      await mutate(
        "accounts",
        { id: account.id, displayName: next },
        "PATCH",
      );
      setValue(next);
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="cards-settings-row">
      <span className="bank-logo cards-settings-logo">
        <InstitutionLogo
          institution={institution}
          hints={[account.institution, originalName(account)]}
          size={32}
          label={institution}
        />
      </span>
      <div className="cards-settings-copy">
        <strong>{account.name}</strong>
        <p>
          {institution} · {accountChannelLabel(account)} · original:{" "}
          {originalName(account)}
        </p>
        <label>
          Nome de exibição
          <input
            value={value}
            maxLength={40}
            placeholder={originalName(account)}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
      </div>
      <div className="cards-settings-actions">
        <Button
          type="button"
          size="sm"
          disabled={!dirty || saving}
          onClick={() => void save(value.trim())}
        >
          Salvar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={!account.displayName || saving}
          onClick={() => void save("")}
        >
          Nome original
        </Button>
      </div>
    </li>
  );
}

/** Seção isolada para virar a aba Cartões em Configurações. */
export function CardsSettingsSection({
  data,
  mutate,
}: {
  data: FinanceData;
  mutate: Mutate;
}) {
  const cards = data.accounts.filter((account) => account.type === "CREDIT");
  const others = data.accounts.filter((account) => account.type !== "CREDIT");

  return (
    <section className="cards-settings" aria-labelledby="cards-settings-title">
      <header className="cards-settings-header">
        <h2 id="cards-settings-title">Cartões</h2>
        <p>
          Defina um nome de exibição para cada cartão ou conta. O nome original
          continua salvo e volta com um clique. A sincronização da Pluggy não
          apaga o apelido.
        </p>
      </header>
      {cards.length ? (
        <ul className="cards-settings-list">
          {cards.map((account) => (
            <AccountRenameRow
              key={`${account.id}:${account.displayName || ""}`}
              account={account}
              data={data}
              mutate={mutate}
            />
          ))}
        </ul>
      ) : (
        <p className="cards-settings-empty">Nenhum cartão cadastrado.</p>
      )}
      {others.length ? (
        <>
          <h3>Contas</h3>
          <ul className="cards-settings-list">
            {others.map((account) => (
              <AccountRenameRow
                key={`${account.id}:${account.displayName || ""}`}
                account={account}
                data={data}
                mutate={mutate}
              />
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

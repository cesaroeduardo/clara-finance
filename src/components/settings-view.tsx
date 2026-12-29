"use client";

import { CardsSettingsSection } from "@/components/cards-settings-section";
import type { Mutate } from "@/components/finance-form";
import type { FinanceData } from "@/lib/types";

export function SettingsView({
  data,
  mutate,
}: {
  data: FinanceData;
  mutate: Mutate;
}) {
  return (
    <div className="settings-view">
      <CardsSettingsSection data={data} mutate={mutate} />
    </div>
  );
}

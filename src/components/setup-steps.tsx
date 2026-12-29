"use client";

import { Button } from "@/components/ui/button";
import {
  MAPPING_SETUP_ANCHOR,
  type SetupStep,
} from "@/lib/setup-steps";
import { scrollToSettingsSection } from "@/lib/connect-banks";

export function scrollToMappingSetup() {
  scrollToSettingsSection(MAPPING_SETUP_ANCHOR);
}

export function SetupStepList({
  steps,
  startIndex = 1,
}: {
  steps: readonly SetupStep[];
  startIndex?: number;
}) {
  return (
    <ol className="setup-steps">
      {steps.map((step, index) => (
        <li className="setup-step" key={step.id}>
          <span className="setup-step-index" aria-hidden="true">
            {startIndex + index}
          </span>
          <div className="setup-step-body">
            <div className="setup-step-copy">
              <h3>{step.title}</h3>
              {step.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function MappingSetupShortcut({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="connect-banks-shortcut">
      <p>O mapeamento e a conexão da IA ficam em Configurações.</p>
      <Button type="button" size="sm" variant="secondary" onClick={onOpen}>
        Abrir configurações
      </Button>
    </div>
  );
}

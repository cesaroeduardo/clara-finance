"use client";

import { AiConnectPanel } from "./ai-connect";
import {
  MAPPING_SETUP_ANCHOR,
  mappingAndAiSetupSteps,
  type SetupStep,
} from "@/lib/setup-steps";

export function scrollToMappingSetup() {
  document.getElementById(MAPPING_SETUP_ANCHOR)?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

export function SetupStepList({
  steps,
  startIndex = 1,
  showAiConnect = false,
}: {
  steps: readonly SetupStep[];
  startIndex?: number;
  showAiConnect?: boolean;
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
              {showAiConnect && step.id === "conectar-ia" ? (
                <AiConnectPanel compact />
              ) : null}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function MappingSetupSection() {
  return (
    <section id={MAPPING_SETUP_ANCHOR} className="mapping-setup">
      <h2>Mapeamento e IA</h2>
      <SetupStepList steps={mappingAndAiSetupSteps} showAiConnect />
    </section>
  );
}

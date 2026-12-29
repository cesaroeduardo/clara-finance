import assert from "node:assert/strict";
import test from "node:test";
import {
  CONNECT_BANK_STEPS,
  connectStepDone,
  initialSetupSteps,
  shouldRedirectToConnectBanks,
} from "../src/lib/connect-banks";
import { mappingAndAiSetupSteps } from "../src/lib/setup-steps";

test("passos de conectar bancos ficam em lista configurável", () => {
  assert.equal(CONNECT_BANK_STEPS.length, 5);
  assert.deepEqual(
    CONNECT_BANK_STEPS.map((step) => step.id),
    [
      "passport-account",
      "connect-bank",
      "api-access",
      "credentials",
      "connection",
    ],
  );
});

test("passos de mapeamento e IA entram depois dos passos de bancos", () => {
  const steps = initialSetupSteps(mappingAndAiSetupSteps);
  assert.equal(
    steps.length,
    CONNECT_BANK_STEPS.length + mappingAndAiSetupSteps.length,
  );
  assert.equal(steps[0]?.id, "passport-account");
  assert.equal(steps.at(-1)?.id, "conectar-ia");
});

test("status concluído só marca o que dá para detectar", () => {
  const empty = {
    credentialsSaved: false,
    connectionAdded: false,
    firstSyncOk: false,
  };
  assert.equal(connectStepDone("none", empty), false);
  assert.equal(connectStepDone("credentials", empty), false);
  assert.equal(
    connectStepDone("credentials", { ...empty, credentialsSaved: true }),
    true,
  );
  assert.equal(
    connectStepDone("connection", { ...empty, connectionAdded: true }),
    true,
  );
  assert.equal(
    connectStepDone("sync", { ...empty, firstSyncOk: true }),
    true,
  );
});

test("primeira execução redireciona só sem conta pessoal e sem pulo", () => {
  assert.equal(
    shouldRedirectToConnectBanks({
      personalAccounts: 0,
      personalConnections: 0,
      skipped: false,
    }),
    true,
  );
  assert.equal(
    shouldRedirectToConnectBanks({
      personalAccounts: 0,
      personalConnections: 0,
      skipped: true,
    }),
    false,
  );
  assert.equal(
    shouldRedirectToConnectBanks({
      personalAccounts: 1,
      personalConnections: 0,
      skipped: false,
    }),
    false,
  );
  assert.equal(
    shouldRedirectToConnectBanks({
      personalAccounts: 0,
      personalConnections: 1,
      skipped: false,
    }),
    false,
  );
});

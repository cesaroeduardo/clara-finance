import test from "node:test";
import assert from "node:assert/strict";
import { claraReplyAsksAuthorization } from "../src/lib/clara-agent-authorize";
import {
  claraSetupInsight,
  claraSetupReply,
  wantsClaraSetupHelp,
} from "../src/lib/clara-agent-setup";
import { planClaraReply } from "../src/lib/clara-mock-agent";
import type { FinanceData } from "../src/lib/types";

const emptyData: FinanceData = {
  mode: "personal",
  transactions: [],
  categories: [],
  categoryRules: [],
  accounts: [],
  investments: [],
  goals: [],
  connections: [],
  recurrings: [],
  plan: {
    monthlyLimit: 0,
    fixedCost: 0,
    monthlySavings: 0,
    expectedSalary: 0,
    expectedFreelance: 0,
  },
  plans: {},
  pluggyConfigured: false,
  updatedAt: "2026-12-01T00:00:00.000Z",
};

test("reconhece pedido de conexão e monta o cartão de setup", () => {
  assert.equal(wantsClaraSetupHelp("Como conectar os bancos?"), true);
  assert.equal(wantsClaraSetupHelp("Quanto tenho nas contas?"), false);
  const card = claraSetupInsight(emptyData);
  assert.equal(card.type, "setup");
  assert.equal(card.title, "Configuração inicial");
  assert.equal(card.steps.length >= 5, true);
  assert.equal(
    card.steps.some((step) => /Client Secret/.test(step.detail)),
    true,
  );
  assert.equal(claraSetupReply(card).includes("—"), false);
});

test("assistente local mostra o cartão de configuração inicial", () => {
  const result = planClaraReply({
    message: "Como conectar os bancos?",
    data: emptyData,
    currentView: "dashboard",
  });
  assert.equal(result.card?.type, "setup");
  assert.match(result.reply, /Configurações/);
  assert.equal(result.reply.includes("—"), false);
});

test("pedido de autorização aparece na resposta", () => {
  assert.equal(
    claraReplyAsksAuthorization("Posso apagar esse lançamento?"),
    true,
  );
  assert.equal(claraReplyAsksAuthorization("Pronto, gravei a categoria."), false);
});

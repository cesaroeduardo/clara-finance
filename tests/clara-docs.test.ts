import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  CLARA_DOC_PATHS,
  listClaraDocs,
  readClaraDoc,
  readClaraSystemPrompt,
  searchClaraDocs,
} from "../src/lib/clara-docs";
import { CLARA_MCP_TOOLS } from "../src/lib/clara-mcp-tools";
import { claraSystemPrompt } from "../src/lib/ai-cli";
import {
  planClaraReply,
  wantsBusinessRules,
} from "../src/lib/clara-mock-agent";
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

test("lista, lê e busca a base de docs", () => {
  const listed = listClaraDocs();
  assert.equal(listed.length, CLARA_DOC_PATHS.length);
  assert.equal(
    listed.some((row) => row.path === "ia/orquestracao.md"),
    true,
  );
  const glossary = readClaraDoc("glossario.md");
  assert.match(glossary.text, /user_categorized/);
  const hits = searchClaraDocs("Sem categoria");
  assert.equal(hits.length > 0, true);
  assert.throws(() => readClaraDoc("../package.json"));
  assert.throws(() => readClaraDoc("nao-existe.md"));
});

test("prompt de sistema sai do arquivo e não usa travessão", () => {
  const fromFile = readClaraSystemPrompt();
  assert.equal(claraSystemPrompt(), fromFile);
  assert.equal(fromFile.includes("—"), false);
  assert.match(fromFile, /read_doc/);
  const source = fs.readFileSync(
    path.join(process.cwd(), "src/lib/ai-cli.ts"),
    "utf8",
  );
  assert.equal(source.includes("Você consulta e classifica"), false);
});

test("cada ferramenta MCP está documentada na orquestração", () => {
  const orchestration = fs.readFileSync(
    path.join(process.cwd(), "docs/ia/orquestracao.md"),
    "utf8",
  );
  for (const tool of CLARA_MCP_TOOLS) {
    assert.equal(
      orchestration.includes(`### ${tool}`),
      true,
      `Ferramenta sem seção em docs/ia/orquestracao.md: ${tool}`,
    );
  }
});

test("assistente local aponta a pasta docs quando pedem a regra", () => {
  assert.equal(wantsBusinessRules("Onde estão as regras de negócio?"), true);
  const result = planClaraReply({
    message: "Onde estão as regras de negócio?",
    data: emptyData,
    currentView: "dashboard",
  });
  assert.match(result.reply, /docs\/README\.md/);
  assert.equal(result.reply.includes("—"), false);
});

import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { db, getData } from "../src/lib/db";
import { categorizeTransaction } from "../src/lib/categorize";
import {
  categoryFallback,
  listCategoryRules,
} from "../src/lib/category-rules";
import { summarize } from "../src/lib/analytics";
import { POST, PATCH } from "../src/app/api/manage/[resource]/route";

fs.mkdirSync("work", { recursive: true });
const directory = fs.mkdtempSync(
  path.join(process.cwd(), "work", "category-rule-transfer-tests-"),
);
process.env.DATABASE_PATH = path.join(directory, "test.sqlite");
const database = db();
after(() => database.close());

function request(
  method: string,
  body: unknown,
  resource = "transactions",
  mode = "personal",
) {
  return new NextRequest(
    `http://localhost:3013/api/manage/${resource}?mode=${mode}`,
    {
      method,
      headers: {
        host: "localhost:3013",
        origin: "http://localhost:3013",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
}
const context = (resource = "transactions") => ({
  params: Promise.resolve({ resource }),
});

const baseTransaction = {
  description: "Resgate RDB",
  amount: 15000,
  kind: "income",
  date: "2026-12-10",
  status: "paid",
  category: "Sem categoria",
  accountId: null,
};

async function createTransaction(
  overrides: Record<string, unknown> = {},
): Promise<string> {
  const response = await POST(
    request("POST", { ...baseTransaction, ...overrides }),
    context(),
  );
  assert.equal(response.status, 201);
  return ((await response.json()) as { id: string }).id;
}

function transferCategoryId() {
  return getData("personal").categories.find(
    (category) => category.name === "Transferências",
  )!.id;
}

test("regras antigas continuam como categoria e contém casa variação", async () => {
  const legacy = listCategoryRules(database, "personal");
  assert.ok(legacy.length > 0);
  assert.equal(
    legacy.every((rule) => rule.action === "category"),
    true,
  );

  const contains = await POST(
    request(
      "POST",
      {
        categoryId: transferCategoryId(),
        match: "Resgate RDB isolado",
        operator: "contains",
        action: "internal_transfer",
        priority: 0,
        active: true,
      },
      "category-rules",
    ),
    context("category-rules"),
  );
  assert.equal(contains.status, 201);
  const rules = listCategoryRules(database, "personal");
  const fallback = categoryFallback(database, "personal");
  assert.deepEqual(
    categorizeTransaction(
      { description: "Resgate RDB isolado caixinha", kind: "income" },
      rules,
      fallback,
    ),
    { category: "Transferências", kind: "transfer" },
  );

  const equals = await POST(
    request(
      "POST",
      {
        categoryId: transferCategoryId(),
        match: "Resgate RDB exato",
        operator: "equals",
        action: "internal_transfer",
        priority: 0,
        active: true,
      },
      "category-rules",
    ),
    context("category-rules"),
  );
  assert.equal(equals.status, 201);
  const afterEquals = listCategoryRules(database, "personal");
  assert.equal(
    categorizeTransaction(
      { description: "Resgate RDB exato extra", kind: "income" },
      afterEquals.filter((rule) => rule.match === "Resgate RDB exato"),
      fallback,
    ).kind,
    undefined,
  );
  assert.notEqual(
    categorizeTransaction(
      { description: "Outro Resgate RDB exato extra", kind: "income" },
      afterEquals.filter((rule) => rule.match === "Resgate RDB exato"),
      fallback,
    ).kind,
    "transfer",
  );
  assert.equal(
    categorizeTransaction(
      { description: "Resgate RDB exato", kind: "income" },
      afterEquals.filter((rule) => rule.match === "Resgate RDB exato"),
      fallback,
    ).kind,
    "transfer",
  );
});

test("salvar regra aplica aos existentes, preserva manual e sai dos totais", async () => {
  const open = await createTransaction({
    description: "Resgate RDB caixinha lote",
    category: "Sem categoria",
  });
  const variation = await createTransaction({
    description: "Crédito|Resgate RDB caixinha lote 02",
    category: "Sem categoria",
  });
  const manual = await createTransaction({
    description: "Resgate RDB caixinha lote manual",
    category: "Investimentos",
  });
  database
    .prepare(
      "UPDATE transactions SET user_categorized=1, category='Investimentos' WHERE id IN (?,?,?)",
    )
    .run(open, variation, manual);

  const before = summarize(getData("personal"), "2026-12");
  const preview = await POST(
    request(
      "POST",
      {
        categoryId: transferCategoryId(),
        match: "Resgate RDB caixinha lote",
        operator: "contains",
        action: "internal_transfer",
        priority: 0,
        active: true,
      },
      "category-rule-preview",
    ),
    context("category-rule-preview"),
  );
  assert.equal(preview.status, 200);
  assert.deepEqual(await preview.json(), { affected: 0, manual: 3 });

  const saved = await POST(
    request(
      "POST",
      {
        categoryId: transferCategoryId(),
        match: "Resgate RDB caixinha lote",
        operator: "contains",
        action: "internal_transfer",
        priority: 0,
        active: true,
        applyExisting: true,
      },
      "category-rules",
    ),
    context("category-rules"),
  );
  assert.equal(saved.status, 201);
  assert.equal(((await saved.json()) as { updated: number }).updated, 0);

  const preserved = getData("personal");
  const rows = Object.fromEntries(
    preserved.transactions
      .filter((row) => [open, variation, manual].includes(row.id))
      .map((row) => [row.id, row]),
  );
  assert.equal(rows[open].kind, "income");
  assert.equal(rows[variation].kind, "income");
  assert.equal(rows[manual].kind, "income");
  assert.equal(rows[manual].category, "Investimentos");

  const forced = await PATCH(
    request(
      "PATCH",
      {
        id: preserved.categoryRules.find(
          (rule) => rule.match === "Resgate RDB caixinha lote",
        )!.id,
        categoryId: transferCategoryId(),
        match: "Resgate RDB caixinha lote",
        operator: "contains",
        action: "internal_transfer",
        priority: 0,
        active: true,
        applyExisting: true,
        includeManual: true,
      },
      "category-rules",
    ),
    context("category-rules"),
  );
  assert.equal(forced.status, 200);
  assert.equal(((await forced.json()) as { updated: number }).updated, 3);
  const data = getData("personal");
  assert.equal(
    data.transactions.find((row) => row.id === open)?.kind,
    "transfer",
  );
  assert.equal(
    data.transactions.find((row) => row.id === variation)?.kind,
    "transfer",
  );
  assert.equal(
    data.transactions.find((row) => row.id === manual)?.kind,
    "transfer",
  );
  const after = summarize(data, "2026-12");
  assert.equal(after.income, before.income - 45000);
  assert.equal(after.transfers, before.transfers + 45000);
});

test("marcar transferência interna sugere regra e contém atualiza parecidos", async () => {
  const source = await createTransaction({
    description: "Resgate RDB sugestão",
    category: "Sem categoria",
  });
  const similar = await createTransaction({
    description: "Resgate RDB sugestão extra",
    category: "Sem categoria",
  });
  database
    .prepare(
      "UPDATE transactions SET category='Investimentos', user_categorized=0 WHERE id IN (?,?)",
    )
    .run(source, similar);
  const manual = await createTransaction({
    description: "Resgate RDB sugestão manual",
    category: "Saúde",
  });
  database
    .prepare(
      "UPDATE transactions SET user_categorized=1, category='Saúde' WHERE id=?",
    )
    .run(manual);

  const marked = await PATCH(
    request("PATCH", {
      ...baseTransaction,
      id: source,
      description: "Resgate RDB sugestão",
      category: "Investimentos",
      kind: "transfer",
    }),
    context(),
  );
  assert.equal(marked.status, 200);
  const suggestion = (
    (await marked.json()) as {
      categoryRuleSuggestion: {
        action: string;
        operator: string;
        similarCount: number;
        similarCountContains: number;
        similarCountEquals: number;
        pattern: string;
      } | null;
    }
  ).categoryRuleSuggestion;
  assert.ok(suggestion);
  assert.equal(suggestion?.action, "internal_transfer");
  assert.equal(suggestion?.operator, "contains");
  assert.equal(suggestion?.pattern, "Resgate RDB sugestão");
  assert.equal(suggestion?.similarCountContains, 2);
  assert.equal(suggestion?.similarCountEquals, 0);

  const applied = await POST(
    request(
      "POST",
      { transactionId: source, operator: "contains" },
      "category-rule-apply",
    ),
    context("category-rule-apply"),
  );
  assert.equal(applied.status, 201);
  assert.equal(((await applied.json()) as { updated: number }).updated, 1);
  assert.equal(
    (
      database
        .prepare("SELECT kind FROM transactions WHERE id=?")
        .get(similar) as { kind: string }
    ).kind,
    "transfer",
  );
  const data = getData("personal");
  assert.equal(
    data.transactions.find((row) => row.id === similar)?.kind,
    "transfer",
  );
  assert.equal(
    data.transactions.find((row) => row.id === manual)?.kind,
    "income",
  );
  assert.equal(
    data.categoryRules.some(
      (rule) =>
        rule.match === "Resgate RDB sugestão" &&
        rule.operator === "contains" &&
        rule.action === "internal_transfer",
    ),
    true,
  );
});

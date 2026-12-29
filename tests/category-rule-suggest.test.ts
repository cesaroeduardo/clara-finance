import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { db, getData } from "../src/lib/db";
import { categorizeTransaction } from "../src/lib/categorize";
import { categoryFallback, listCategoryRules } from "../src/lib/category-rules";
import {
  applySuggestedCategoryRule,
  categoryRuleMatchKey,
  categoryRuleSuggestionText,
  sameCategoryRuleDescription,
  suggestedCategoryRulePriority,
  suggestCategoryRule,
} from "../src/lib/category-rule-suggest";
import { POST, PATCH } from "../src/app/api/manage/[resource]/route";

fs.mkdirSync("work", { recursive: true });
const directory = fs.mkdtempSync(
  path.join(process.cwd(), "work", "category-rule-suggest-tests-"),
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
  description: "Cafe Avenida",
  amount: 1800,
  kind: "expense",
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
  const body = (await response.json()) as { id: string };
  return body.id;
}

test("matching de regra ignora caixa, acento e prefixo com barra", () => {
  assert.equal(categoryRuleMatchKey("Pagamento|Café Avenida"), "cafe avenida");
  assert.equal(
    sameCategoryRuleDescription(
      "CAFÉ AVENIDA",
      "Pagamento efetuado|Cafe Avenida",
    ),
    true,
  );
  assert.equal(
    sameCategoryRuleDescription("Cafe Avenida", "Cafe Avenida Loja 2"),
    false,
  );
  assert.equal(
    categoryRuleSuggestionText({
      similarCount: 12,
      pattern: "Cafe Avenida",
      category: "Restaurantes",
    }),
    "Encontramos 12 lançamentos parecidos com 'Cafe Avenida'. Criar uma regra para sempre categorizar como Restaurantes?",
  );
});

test("sugere regra só quando há parecidos, categoria definida e nenhuma regra igual", async () => {
  const first = await createTransaction();
  const lonely = await POST(
    request("POST", {
      ...baseTransaction,
      description: "Padaria unica",
      category: "Alimentação",
    }),
    context(),
  );
  const lonelyBody = (await lonely.json()) as {
    categoryRuleSuggestion: unknown;
  };
  assert.equal(lonelyBody.categoryRuleSuggestion, null);

  const uncategorized = await PATCH(
    request("PATCH", { ...baseTransaction, id: first }),
    context(),
  );
  assert.equal(
    ((await uncategorized.json()) as { categoryRuleSuggestion: unknown })
      .categoryRuleSuggestion,
    null,
  );

  await createTransaction({ description: "Pagamento|Cafe Avenida" });
  const categorized = await PATCH(
    request("PATCH", {
      ...baseTransaction,
      id: first,
      category: "Restaurantes",
    }),
    context(),
  );
  const suggestion = (
    (await categorized.json()) as {
      categoryRuleSuggestion: {
        similarCount: number;
        pattern: string;
        category: string;
      } | null;
    }
  ).categoryRuleSuggestion;
  assert.ok(suggestion);
  assert.equal(suggestion?.similarCount, 1);
  assert.equal(suggestion?.pattern, "Cafe Avenida");
  assert.equal(suggestion?.category, "Restaurantes");
  assert.equal(
    suggestCategoryRule(database, "personal", first)?.similarCount,
    1,
  );
});

test("Sim cria a regra, atualiza parecidos e preserva user_categorized", async () => {
  const source = await createTransaction({
    description: "Mercado Central",
    category: "Sem categoria",
  });
  const similar = await createTransaction({
    description: "mercado central",
    category: "Sem categoria",
  });
  const manual = await createTransaction({
    description: "MERCADO CENTRAL",
    category: "Restaurantes",
  });
  database
    .prepare(
      "UPDATE transactions SET user_categorized=1, category='Restaurantes' WHERE id=?",
    )
    .run(manual);

  const saved = await PATCH(
    request("PATCH", {
      ...baseTransaction,
      id: source,
      description: "Mercado Central",
      category: "Compras",
    }),
    context(),
  );
  assert.equal(saved.status, 200);
  const rulesBefore = listCategoryRules(database, "personal");
  const mercadoRule = rulesBefore.find(
    (rule) => rule.match === "mercado" && rule.category === "Alimentação",
  );
  assert.ok(mercadoRule);
  assert.equal(
    suggestedCategoryRulePriority(database, "personal", "Mercado Central"),
    mercadoRule!.priority - 1,
  );
  const applied = applySuggestedCategoryRule(database, "personal", source);
  assert.equal(applied.updated, 1);
  const rows = Object.fromEntries(
    (
      database
        .prepare(
          "SELECT id, category, user_categorized AS userCategorized FROM transactions WHERE id IN (?,?,?)",
        )
        .all(source, similar, manual) as Array<{
        id: string;
        category: string;
        userCategorized: number;
      }>
    ).map((row) => [row.id, row]),
  );
  assert.equal(rows[source].category, "Compras");
  assert.equal(rows[source].userCategorized, 1);
  assert.equal(rows[similar].category, "Compras");
  assert.equal(rows[similar].userCategorized, 0);
  assert.equal(rows[manual].category, "Restaurantes");
  assert.equal(rows[manual].userCategorized, 1);

  const rules = listCategoryRules(database, "personal");
  const created = rules.find(
    (rule) => rule.operator === "equals" && rule.match === "Mercado Central",
  );
  assert.ok(created);
  assert.equal(created?.category, "Compras");
  assert.equal(created?.priority, mercadoRule!.priority - 1);
  assert.equal(
    rules.some((rule) => rule.id === mercadoRule!.id),
    true,
  );
  assert.equal(rules.length, rulesBefore.length + 1);
  assert.equal(
    categorizeTransaction(
      { description: "Pagamento|Mercado Central" },
      rules,
      categoryFallback(database, "personal"),
    ).category,
    "Compras",
  );
  assert.equal(suggestCategoryRule(database, "personal", source), null);
  assert.equal(
    getData("personal").categoryRules.some((rule) => rule.id === created?.id),
    true,
  );

  const applyResponse = await POST(
    request("POST", { transactionId: source }, "category-rule-apply"),
    context("category-rule-apply"),
  );
  assert.equal(applyResponse.status, 400);
});

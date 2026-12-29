import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { db } from "../src/lib/db";
import {
  applyCategoryRules,
  createMappingRule,
  listCategories,
  listUncategorizedTransactions,
  setTransactionCategory,
} from "../src/lib/category-mapping";
import { resolveDatabasePath } from "../src/lib/database-path";
import { mappingAndAiSetupSteps } from "../src/lib/setup-steps";

fs.mkdirSync("work", { recursive: true });
const directory = fs.mkdtempSync(
  path.join(process.cwd(), "work", "category-mapping-tests-"),
);
process.env.DATABASE_PATH = path.join(directory, "test.sqlite");
const database = db();
after(() => database.close());

test("lista sem categoria, aplica regras e preserva escolha manual", () => {
  database
    .prepare(
      `INSERT INTO transactions(id,mode,description,amount,kind,date,status,category,account_id,source)
       VALUES
       ('map-uber','personal','UBER TRIP',2500,'expense','2026-12-01','paid','Sem categoria',NULL,'pluggy'),
       ('map-unknown','personal','LOJA DESCONHECIDA',1800,'expense','2026-12-02','paid','Sem categoria',NULL,'pluggy'),
       ('map-manual','personal','UBER EATS',3200,'expense','2026-12-03','paid','Sem categoria',NULL,'pluggy')`,
    )
    .run();
  setTransactionCategory(database, {
    id: "map-manual",
    category: "Restaurantes",
  });
  const pending = listUncategorizedTransactions(database);
  assert.equal(
    pending.some((row) => row.id === "map-uber"),
    true,
  );
  assert.equal(
    pending.some((row) => row.id === "map-manual"),
    false,
  );
  const applied = applyCategoryRules(database);
  assert.equal(applied.updated >= 1, true);
  const uber = database
    .prepare("SELECT category, user_categorized FROM transactions WHERE id=?")
    .get("map-uber") as { category: string; user_categorized: number };
  assert.equal(uber.category, "Transporte");
  const unknown = database
    .prepare("SELECT category FROM transactions WHERE id=?")
    .get("map-unknown") as { category: string };
  assert.equal(unknown.category, "Sem categoria");
  const manual = database
    .prepare("SELECT category, user_categorized FROM transactions WHERE id=?")
    .get("map-manual") as { category: string; user_categorized: number };
  assert.equal(manual.category, "Restaurantes");
  assert.equal(manual.user_categorized, 1);
});

test("cria regra local e classifica o que ainda estava sem categoria", () => {
  const created = createMappingRule(database, {
    match: "loja desconhecida",
    category: "Compras",
  });
  assert.equal(created.ok, true);
  const unknown = database
    .prepare("SELECT category FROM transactions WHERE id=?")
    .get("map-unknown") as { category: string };
  assert.equal(unknown.category, "Compras");
  assert.equal(
    listCategories(database).some((row) => row.name === "Compras"),
    true,
  );
});

test("passos de mapeamento e IA ficam em um array para a configuração", () => {
  assert.deepEqual(
    mappingAndAiSetupSteps.map((step) => step.id),
    [
      "categorias",
      "categoria-inicial",
      "corrigir-regras",
      "regras-futuro-passado",
      "transferencias",
      "conectar-ia",
    ],
  );
  for (const step of mappingAndAiSetupSteps) {
    assert.equal(step.title.length > 0, true);
    assert.equal(step.paragraphs.length > 0, true);
    for (const paragraph of step.paragraphs) {
      assert.equal(paragraph.includes("—"), false);
    }
  }
});

test("resolve o banco local do projeto antes do desktop", () => {
  const previous = process.env.DATABASE_PATH;
  delete process.env.DATABASE_PATH;
  try {
    const resolved = resolveDatabasePath(process.cwd());
    assert.equal(resolved.endsWith(path.join("data", "finances.sqlite")), true);
  } finally {
    if (previous === undefined) delete process.env.DATABASE_PATH;
    else process.env.DATABASE_PATH = previous;
  }
});

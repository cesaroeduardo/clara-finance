import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { db } from "../src/lib/db";
import { listCategories } from "../src/lib/category-mapping";
import {
  claraAuthorizationRequired,
  createMappedCategory,
  createMappedTransaction,
  deleteMappedCategory,
  deleteMappedTransaction,
  markMappedInternalTransfer,
  setMappedTransactionKind,
  updateMappedCategory,
  updateMappedTransaction,
} from "../src/lib/clara-mcp-writes";
import { CLARA_MCP_CRITICAL_TOOLS } from "../src/lib/clara-mcp-tools";

fs.mkdirSync("work", { recursive: true });
const directory = fs.mkdtempSync(
  path.join(process.cwd(), "work", "clara-mcp-writes-"),
);
process.env.DATABASE_PATH = path.join(directory, "test.sqlite");
const database = db();
after(() => database.close());

test("autorização crítica devolve needsAuthorization sem gravar", () => {
  assert.equal(CLARA_MCP_CRITICAL_TOOLS.includes("delete_transaction"), true);
  const blocked = claraAuthorizationRequired("Apagar o lançamento x.");
  assert.equal(blocked.needsAuthorization, true);
  assert.equal(blocked.ok, false);
});

test("cria, edita e apaga lançamento manual", () => {
  const created = createMappedTransaction(database, {
    description: "Padaria da esquina",
    amount: 1800,
    date: "2026-12-10",
    category: "Alimentação",
  });
  assert.equal(created.ok, true);
  const updated = updateMappedTransaction(database, {
    id: created.id,
    amount: 2200,
    category: "Restaurantes",
  });
  assert.equal(updated.category, "Restaurantes");
  const row = database
    .prepare("SELECT amount, category, source FROM transactions WHERE id=?")
    .get(created.id) as { amount: number; category: string; source: string };
  assert.equal(row.amount, 2200);
  assert.equal(row.source, "manual");
  deleteMappedTransaction(database, { id: created.id });
  const gone = database
    .prepare("SELECT id FROM transactions WHERE id=?")
    .get(created.id);
  assert.equal(gone, undefined);
});

test("lançamento importado não se apaga e muda tipo com marca manual", () => {
  database
    .prepare(
      `INSERT INTO transactions(
         id,mode,description,amount,kind,date,status,category,account_id,source,pluggy_type
       ) VALUES(
         'imp-pix','personal','PIX ENTRE CONTAS',5000,'expense','2026-12-11','paid','Sem categoria',NULL,'pluggy','DEBIT'
       )`,
    )
    .run();
  assert.throws(
    () => deleteMappedTransaction(database, { id: "imp-pix" }),
    /importados/,
  );
  const marked = markMappedInternalTransfer(database, {
    id: "imp-pix",
    internal: true,
  });
  assert.equal(marked.kind, "transfer");
  assert.equal(marked.category, "Transferências");
  const unmarked = markMappedInternalTransfer(database, {
    id: "imp-pix",
    internal: false,
  });
  assert.equal(unmarked.kind, "expense");
  const kind = setMappedTransactionKind(database, {
    id: "imp-pix",
    kind: "income",
  });
  assert.equal(kind.kind, "income");
  const saved = database
    .prepare("SELECT user_categorized FROM transactions WHERE id=?")
    .get("imp-pix") as { user_categorized: number };
  assert.equal(saved.user_categorized, 1);
});

test("cadastra, renomeia e recusa apagar categoria em uso", () => {
  const created = createMappedCategory(database, { name: "Feira" });
  assert.equal(created.name, "Feira");
  const renamed = updateMappedCategory(database, {
    id: created.id,
    name: "Feira livre",
  });
  assert.equal(renamed.name, "Feira livre");
  const tx = createMappedTransaction(database, {
    description: "Compra da feira",
    amount: 900,
    date: "2026-12-12",
    category: "Feira livre",
  });
  assert.throws(
    () => deleteMappedCategory(database, { id: created.id }),
    /Mova os registros/,
  );
  deleteMappedTransaction(database, { id: tx.id });
  const deleted = deleteMappedCategory(database, { id: created.id });
  assert.equal(deleted.ok, true);
  assert.equal(
    listCategories(database).some((row) => row.name === "Feira livre"),
    false,
  );
  const fallback = listCategories(database).find(
    (row) => row.name === "Sem categoria",
  );
  assert.ok(fallback);
  assert.throws(
    () => deleteMappedCategory(database, { id: fallback.id }),
    /padrão/,
  );
});

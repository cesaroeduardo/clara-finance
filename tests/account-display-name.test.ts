import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { db, getData } from "../src/lib/db";
import { PATCH } from "../src/app/api/manage/[resource]/route";

fs.mkdirSync("work", { recursive: true });
const directory = fs.mkdtempSync(
  path.join(process.cwd(), "work", "display-name-tests-"),
);
process.env.DATABASE_PATH = path.join(directory, "test.sqlite");
const database = db();
after(() => {
  database.close();
});

function req(body: unknown, mode = "demo") {
  return new NextRequest(
    `http://localhost:3013/api/manage/accounts?mode=${mode}`,
    {
      method: "PATCH",
      headers: {
        host: "localhost:3013",
        origin: "http://localhost:3013",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
}

const ctx = { params: Promise.resolve({ resource: "accounts" }) };

test("apelido de cartão fica no SQLite e sobrevive à sincronização", async () => {
  const demo = getData("demo");
  const card = demo.accounts.find((row) => row.id === "demo-credit-sicredi");
  assert.ok(card);
  assert.equal(card?.originalName, "Visa Internacional");

  const saved = await PATCH(
    req({ id: "demo-credit-sicredi", displayName: "Cartão mercado" }),
    ctx,
  );
  assert.equal(saved.status, 200);
  assert.equal(
    getData("demo").accounts.find((row) => row.id === "demo-credit-sicredi")
      ?.name,
    "Cartão mercado",
  );

  database
    .prepare(
      `INSERT INTO accounts(id,mode,name,institution,type,balance,currency,item_id,available_credit_limit,credit_limit)
       VALUES('demo-credit-sicredi','demo','Visa Internacional','Sicredi','CREDIT',-51500,'BRL',NULL,448500,500000)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name,institution=excluded.institution,type=excluded.type,balance=excluded.balance`,
    )
    .run();

  const afterSync = getData("demo").accounts.find(
    (row) => row.id === "demo-credit-sicredi",
  );
  assert.equal(afterSync?.name, "Cartão mercado");
  assert.equal(afterSync?.originalName, "Visa Internacional");
  assert.equal(afterSync?.displayName, "Cartão mercado");

  const restored = await PATCH(
    req({ id: "demo-credit-sicredi", displayName: "" }),
    ctx,
  );
  assert.equal(restored.status, 200);
  assert.equal(
    getData("demo").accounts.find((row) => row.id === "demo-credit-sicredi")
      ?.name,
    "Visa Internacional",
  );
});

test("demo inclui cartões fictícios dos bancos principais", () => {
  const ids = getData("demo").accounts.map((row) => row.id);
  for (const id of [
    "demo-credit",
    "demo-credit-sicredi",
    "demo-credit-itau",
    "demo-credit-bradesco",
    "demo-credit-bb",
    "demo-credit-caixa",
    "demo-credit-santander",
    "demo-credit-inter",
    "demo-credit-c6",
    "demo-credit-btg",
    "demo-credit-xp",
    "demo-credit-sicoob",
    "demo-credit-banrisul",
    "demo-credit-mercadopago",
    "demo-credit-picpay",
  ]) {
    assert.ok(ids.includes(id), id);
  }
});

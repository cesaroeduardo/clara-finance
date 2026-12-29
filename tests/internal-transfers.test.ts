import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { db, getData } from "../src/lib/db";
import { PATCH } from "../src/app/api/manage/[resource]/route";
import { summarize } from "../src/lib/analytics";
import {
  documentDigits,
  isInternalTransferSignal,
  isSamePersonCategory,
  matchesIncomeCategoryRule,
  reclassifyInternalTransfers,
  rememberHolderDocuments,
  sameHolderDocuments,
} from "../src/lib/internal-transfers";
import { listCategoryRules } from "../src/lib/category-rules";
import { syncAll, transactionKind } from "../src/lib/pluggy";

fs.mkdirSync("work", { recursive: true });
process.env.DATABASE_PATH = path.join(
  fs.mkdtempSync(path.join(process.cwd(), "work", "internal-transfers-")),
  "test.sqlite",
);
const database = db();
after(() => database.close());

function addAccount(id: string, type: "BANK" | "CREDIT", name = id) {
  database
    .prepare(
      "INSERT INTO accounts(id,mode,name,institution,type,balance,currency) VALUES(?,'personal',?,'Banco',?,0,'BRL')",
    )
    .run(id, name, type);
}

function addTxn(row: {
  id: string;
  description: string;
  amount: number;
  kind: "income" | "expense" | "transfer";
  date: string;
  accountId: string;
  category?: string;
  pluggyType?: "CREDIT" | "DEBIT" | null;
  pluggyCategory?: string | null;
  payerDocument?: string | null;
  receiverDocument?: string | null;
  userCategorized?: number;
}) {
  database
    .prepare(
      `INSERT INTO transactions(
         id,mode,description,amount,kind,date,status,category,account_id,source,currency,
         user_categorized,pluggy_type,pluggy_category,payer_document,receiver_document
       ) VALUES(?,'personal',?,?,?,?,'paid',?,?,'pluggy','BRL',?,?,?,?,?)`,
    )
    .run(
      row.id,
      row.description,
      row.amount,
      row.kind,
      row.date,
      row.category || "Sem categoria",
      row.accountId,
      row.userCategorized ?? 0,
      row.pluggyType ?? null,
      row.pluggyCategory ?? null,
      row.payerDocument ?? null,
      row.receiverDocument ?? null,
    );
}

function kindOf(id: string) {
  return (
    database.prepare("SELECT kind FROM transactions WHERE id=?").get(id) as {
      kind: string;
    }
  ).kind;
}

test("categoria Same person transfer e documentos iguais do titular marcam transferência interna", () => {
  assert.equal(isSamePersonCategory("Same person transfer - PIX"), true);
  assert.equal(isSamePersonCategory("Transfer - PIX"), false);
  assert.equal(isSamePersonCategory("Transfers"), false);
  assert.equal(documentDigits("123.456.789-00"), "12345678900");
  assert.equal(documentDigits("***.456.789-**"), null);
  assert.equal(
    isInternalTransferSignal({
      category: "Same person transfer",
    }),
    true,
  );
  assert.equal(
    isInternalTransferSignal({
      category: "Transfer - PIX",
      payerDocument: "12345678900",
      receiverDocument: "12345678900",
      holders: ["12345678900"],
    }),
    true,
  );
  assert.equal(
    isInternalTransferSignal({
      category: "Transfer - PIX",
      payerDocument: "12345678900",
      receiverDocument: "98765432100",
      holders: ["12345678900"],
    }),
    false,
  );
});

test("PIX para terceiro continua despesa e fatura já nasce como transferência", () => {
  assert.equal(
    transactionKind({
      type: "DEBIT",
      operationType: "PIX",
      description: "Padaria Central",
    }),
    "expense",
  );
  assert.equal(
    transactionKind({
      type: "DEBIT",
      operationType: "PAGAMENTO_FATURA",
      description: "Pagamento de fatura",
    }),
    "transfer",
  );
  assert.equal(
    transactionKind({
      type: "CREDIT",
      description: "Pagamento recebido",
    }),
    "transfer",
  );
});

test("par entre contas próprias vira transferência e sai dos totais", () => {
  addAccount("cc-a", "BANK", "Conta A");
  addAccount("cc-b", "BANK", "Conta B");
  addTxn({
    id: "out-pair",
    description: "Envio conta B",
    amount: 25000,
    kind: "expense",
    date: "2026-11-10",
    accountId: "cc-a",
    pluggyType: "DEBIT",
  });
  addTxn({
    id: "in-pair",
    description: "Recebido conta A",
    amount: 25000,
    kind: "income",
    date: "2026-11-11",
    accountId: "cc-b",
    pluggyType: "CREDIT",
  });
  addTxn({
    id: "pix-terceiro",
    description: "PIX Maria",
    amount: 8000,
    kind: "expense",
    date: "2026-11-10",
    accountId: "cc-a",
    pluggyType: "DEBIT",
    pluggyCategory: "Transfer - PIX",
    payerDocument: "12345678900",
    receiverDocument: "98765432100",
  });
  rememberHolderDocuments(database, "personal", ["12345678900"]);
  reclassifyInternalTransfers(database, "personal");
  assert.equal(kindOf("out-pair"), "transfer");
  assert.equal(kindOf("in-pair"), "transfer");
  assert.equal(kindOf("pix-terceiro"), "expense");
  const data = getData("personal");
  const stats = summarize(data, "2026-11");
  assert.equal(stats.expenses, 8000);
  assert.equal(stats.income, 0);
  assert.equal(
    data.transactions.find((row) => row.id === "out-pair")?.kind,
    "transfer",
  );
});

test("categoria same-person e CPF do titular reclassificam lançamento isolado", () => {
  addAccount("cc-c", "BANK", "Conta C");
  addTxn({
    id: "same-cat",
    description: "Movimento proprio",
    amount: 15000,
    kind: "expense",
    date: "2026-11-12",
    accountId: "cc-c",
    pluggyType: "DEBIT",
    pluggyCategory: "Same person transfer - TED",
  });
  addTxn({
    id: "same-doc",
    description: "TED propria",
    amount: 17000,
    kind: "income",
    date: "2026-11-12",
    accountId: "cc-c",
    pluggyType: "CREDIT",
    payerDocument: "12345678900",
    receiverDocument: "12345678900",
  });
  reclassifyInternalTransfers(database, "personal");
  assert.equal(kindOf("same-cat"), "transfer");
  assert.equal(kindOf("same-doc"), "transfer");
});

test("pagamento de fatura pela conta corrente não conta duas vezes", () => {
  addAccount("cc-bank", "BANK", "Corrente");
  addAccount("cc-card", "CREDIT", "Cartão");
  addTxn({
    id: "card-buy",
    description: "Loja",
    amount: 9900,
    kind: "expense",
    date: "2026-11-08",
    accountId: "cc-card",
    pluggyType: "DEBIT",
  });
  addTxn({
    id: "bank-pay",
    description: "Pagamento cartao",
    amount: 9900,
    kind: "expense",
    date: "2026-11-15",
    accountId: "cc-bank",
    pluggyType: "DEBIT",
  });
  addTxn({
    id: "card-credit",
    description: "Credito fatura",
    amount: 9900,
    kind: "income",
    date: "2026-11-15",
    accountId: "cc-card",
    pluggyType: "CREDIT",
  });
  reclassifyInternalTransfers(database, "personal");
  assert.equal(kindOf("card-buy"), "expense");
  assert.equal(kindOf("bank-pay"), "transfer");
  assert.equal(kindOf("card-credit"), "transfer");
  const data = getData("personal");
  assert.equal(
    data.transactions.find((row) => row.id === "bank-pay")?.kind,
    "transfer",
  );
  assert.equal(
    data.transactions.find((row) => row.id === "card-credit")?.kind,
    "transfer",
  );
  assert.equal(
    data.transactions.find((row) => row.id === "card-buy")?.kind,
    "expense",
  );
});

test("edição manual não é sobrescrita e dados antigos são reclassificados na leitura", () => {
  addAccount("cc-d", "BANK", "Conta D");
  addAccount("cc-e", "BANK", "Conta E");
  addTxn({
    id: "manual-keep",
    description: "Marcado como saida",
    amount: 4400,
    kind: "expense",
    date: "2026-10-02",
    accountId: "cc-d",
    pluggyType: "DEBIT",
    userCategorized: 1,
  });
  addTxn({
    id: "manual-pair",
    description: "Entrada correspondente",
    amount: 4400,
    kind: "income",
    date: "2026-10-02",
    accountId: "cc-e",
    pluggyType: "CREDIT",
  });
  addTxn({
    id: "legacy-out",
    description: "Saida antiga",
    amount: 3300,
    kind: "expense",
    date: "2026-10-05",
    accountId: "cc-d",
  });
  addTxn({
    id: "legacy-in",
    description: "Entrada antiga",
    amount: 3300,
    kind: "income",
    date: "2026-10-05",
    accountId: "cc-e",
  });
  const data = getData("personal");
  assert.equal(
    data.transactions.find((row) => row.id === "manual-keep")?.kind,
    "expense",
  );
  assert.equal(
    data.transactions.find((row) => row.id === "legacy-out")?.kind,
    "transfer",
  );
  assert.equal(
    data.transactions.find((row) => row.id === "legacy-in")?.kind,
    "transfer",
  );
  assert.equal(
    (
      database
        .prepare("SELECT COUNT(*) AS n FROM transactions WHERE id='legacy-out'")
        .get() as { n: number }
    ).n,
    1,
  );
});

test("desmarcar transferência interna recupera a categoria anterior quando possível", async () => {
  addAccount("cc-f", "BANK", "Conta F");
  addTxn({
    id: "manual-pix",
    description: "Padaria da esquina",
    amount: 4500,
    kind: "expense",
    date: "2026-12-11",
    accountId: "cc-f",
    category: "Alimentação",
    pluggyType: "DEBIT",
  });
  const patch = (body: Record<string, unknown>) =>
    PATCH(
      new NextRequest(
        "http://localhost:3013/api/manage/transactions?mode=personal",
        {
          method: "PATCH",
          headers: {
            host: "localhost:3013",
            origin: "http://localhost:3013",
            "content-type": "application/json",
          },
          body: JSON.stringify(body),
        },
      ),
      { params: Promise.resolve({ resource: "transactions" }) },
    );
  assert.equal(
    (
      await patch({
        id: "manual-pix",
        description: "Padaria da esquina",
        amount: 4500,
        kind: "transfer",
        date: "2026-12-11",
        status: "paid",
        category: "Alimentação",
        accountId: "cc-f",
      })
    ).status,
    200,
  );
  assert.equal(kindOf("manual-pix"), "transfer");
  assert.equal(
    (
      database
        .prepare("SELECT category FROM transactions WHERE id='manual-pix'")
        .get() as { category: string }
    ).category,
    "Alimentação",
  );
  assert.equal(
    (
      await patch({
        id: "manual-pix",
        description: "Padaria da esquina",
        amount: 4500,
        kind: "expense",
        date: "2026-12-11",
        status: "paid",
        category: "Alimentação",
        accountId: "cc-f",
      })
    ).status,
    200,
  );
  assert.equal(kindOf("manual-pix"), "expense");
  assert.equal(
    (
      database
        .prepare("SELECT category FROM transactions WHERE id='manual-pix'")
        .get() as { category: string }
    ).category,
    "Alimentação",
  );
});

test("pró-labore marcado como receita não vira transferência interna", () => {
  const holderCpf = "12345678900";
  const companyCnpj = "45548809000100";
  addAccount("pf-pro", "BANK", "Conta PF");
  addAccount("pj-pro", "BANK", "Conta PJ");
  database
    .prepare(
      "INSERT INTO categories(id,mode,name,color,image_slug,sort_order) VALUES(?,?,?,?,?,?)",
    )
    .run("personal-pro-labore", "personal", "Pró-labore", "#111111", null, 80);
  database
    .prepare(
      "INSERT INTO category_rules(id,mode,category_id,match_text,match_key,operator,priority,active) VALUES(?,?,?,?,?,?,?,?)",
    )
    .run(
      "rule-pro-labore",
      "personal",
      "personal-pro-labore",
      "45.548.809 EDUARDO DE CESARO AMARANTE",
      "45.548.809 eduardo de cesaro amarante",
      "contains",
      0,
      1,
    );
  rememberHolderDocuments(database, "personal", [holderCpf]);
  addTxn({
    id: "pj-pro-out",
    description: "TED enviada",
    amount: 500000,
    kind: "expense",
    date: "2026-12-05",
    accountId: "pj-pro",
    pluggyType: "DEBIT",
    payerDocument: companyCnpj,
    receiverDocument: holderCpf,
  });
  addTxn({
    id: "pf-pro-in",
    description: "45.548.809 EDUARDO DE CESARO AMARANTE",
    amount: 500000,
    kind: "income",
    date: "2026-12-05",
    accountId: "pf-pro",
    category: "Pró-labore",
    pluggyType: "CREDIT",
    payerDocument: companyCnpj,
    receiverDocument: holderCpf,
    userCategorized: 1,
  });
  addTxn({
    id: "pf-pro-rule",
    description: "PIX 45.548.809 EDUARDO DE CESARO AMARANTE",
    amount: 120000,
    kind: "income",
    date: "2026-12-08",
    accountId: "pf-pro",
    category: "Pró-labore",
    pluggyType: "CREDIT",
    payerDocument: companyCnpj,
    receiverDocument: holderCpf,
  });
  addTxn({
    id: "pj-pro-rule-out",
    description: "TED regra",
    amount: 120000,
    kind: "expense",
    date: "2026-12-08",
    accountId: "pj-pro",
    pluggyType: "DEBIT",
    payerDocument: companyCnpj,
    receiverDocument: holderCpf,
  });
  assert.equal(sameHolderDocuments(companyCnpj, holderCpf, [holderCpf]), false);
  assert.equal(
    isInternalTransferSignal({
      payerDocument: companyCnpj,
      receiverDocument: holderCpf,
      holders: [holderCpf],
    }),
    false,
  );
  const rules = listCategoryRules(database, "personal");
  assert.equal(
    matchesIncomeCategoryRule(
      {
        description: "45.548.809 EDUARDO DE CESARO AMARANTE",
        kind: "income",
        pluggyType: "CREDIT",
      },
      rules,
    ),
    true,
  );
  const data = getData("personal");
  const marked = data.transactions.find((row) => row.id === "pf-pro-in");
  const ruled = data.transactions.find((row) => row.id === "pf-pro-rule");
  assert.equal(marked?.kind, "income");
  assert.equal(marked?.category, "Pró-labore");
  assert.equal(ruled?.kind, "income");
  assert.equal(ruled?.category, "Pró-labore");
  assert.equal(
    (
      database
        .prepare(
          "SELECT user_categorized AS n FROM transactions WHERE id='pf-pro-in'",
        )
        .get() as { n: number }
    ).n,
    1,
  );
  reclassifyInternalTransfers(database, "personal");
  assert.equal(kindOf("pf-pro-in"), "income");
  assert.equal(kindOf("pf-pro-rule"), "income");
});

test("sincronização grava categoria e documentos e reclassifica same-person", async () => {
  const originalFetch = global.fetch;
  process.env.PLUGGY_CLIENT_ID = "test-client";
  process.env.PLUGGY_CLIENT_SECRET = "test-secret";
  const itemId = "20000000-0000-4000-8000-000000000002";
  database
    .prepare(
      "INSERT INTO connections(id,mode,name) VALUES(?,'personal','Banco sync')",
    )
    .run(itemId);
  global.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    if (url.pathname === "/auth")
      return Response.json({ apiKey: "test-api-key" });
    if (url.pathname.startsWith("/items/"))
      return Response.json({
        id: itemId,
        status: "UPDATED",
        connector: { name: "Banco sync" },
      });
    if (url.pathname === "/accounts")
      return Response.json({
        page: 1,
        totalPages: 1,
        results: [
          {
            id: "sync-bank",
            name: "Conta",
            type: "BANK",
            balance: 100,
            currencyCode: "BRL",
          },
        ],
      });
    if (url.pathname === "/v2/transactions")
      return Response.json({
        next: null,
        results: [
          {
            id: "sync-same",
            description: "TED propria",
            amount: -50,
            date: "2026-11-20T12:00:00Z",
            type: "DEBIT",
            status: "POSTED",
            currencyCode: "BRL",
            category: "Same person transfer - TED",
            paymentData: {
              paymentMethod: "TED",
              payer: {
                name: "Titular",
                documentNumber: { type: "CPF", value: "123.456.789-00" },
              },
              receiver: {
                name: "Titular",
                documentNumber: { type: "CPF", value: "123.456.789-00" },
              },
            },
          },
          {
            id: "sync-third",
            description: "PIX loja",
            amount: -20,
            date: "2026-11-20T12:00:00Z",
            type: "DEBIT",
            status: "POSTED",
            currencyCode: "BRL",
            category: "Transfer - PIX",
            operationType: "PIX",
            paymentData: {
              paymentMethod: "PIX",
              payer: {
                documentNumber: { type: "CPF", value: "123.456.789-00" },
              },
              receiver: {
                documentNumber: { type: "CNPJ", value: "11.222.333/0001-81" },
              },
            },
          },
        ],
      });
    if (url.pathname === "/investments")
      return Response.json({ page: 1, totalPages: 1, results: [] });
    if (url.pathname === "/identity")
      return Response.json({ document: "123.456.789-00" });
    throw new Error(`Unexpected endpoint ${url.pathname}`);
  }) as typeof fetch;
  try {
    const results = await syncAll();
    assert.equal(
      results.every((row) => row.ok),
      true,
    );
    const data = getData("personal");
    assert.equal(
      data.transactions.find((row) => row.id === "sync-same")?.kind,
      "transfer",
    );
    assert.equal(
      data.transactions.find((row) => row.id === "sync-third")?.kind,
      "expense",
    );
  } finally {
    global.fetch = originalFetch;
    delete process.env.PLUGGY_CLIENT_ID;
    delete process.env.PLUGGY_CLIENT_SECRET;
  }
});

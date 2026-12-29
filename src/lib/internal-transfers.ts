import type Database from "better-sqlite3";
import { categoryFallback, listCategoryRules } from "./category-rules";
import {
  categorizeTransaction,
  cleanTransactionDescription,
  isBillPayment,
  matchingCategoryRule,
  normalizeText,
} from "./categorize";
import { transactionKind } from "./transaction-kind";
import type { CategoryRule, Mode, TransactionKind } from "./types";

const PAIR_WINDOW_DAYS = 3;

export type PaymentParty = {
  name?: string | null;
  documentNumber?: { type?: string | null; value?: string | null } | null;
};

export type PaymentData = {
  paymentMethod?: string | null;
  payer?: PaymentParty | null;
  receiver?: PaymentParty | null;
  installmentData?: {
    installmentNumber?: number | null;
    totalInstallments?: number | null;
  } | null;
};

type TransferRow = {
  id: string;
  description: string;
  amount: number;
  kind: TransactionKind;
  date: string;
  category: string;
  accountId: string | null;
  currency: string;
  userCategorized: number;
  pluggyType: "CREDIT" | "DEBIT" | null;
  operationType: string | null;
  pluggyCategory: string | null;
  payerDocument: string | null;
  receiverDocument: string | null;
  accountType: string | null;
};

/** CPF/CNPJ só com dígitos. Documento mascarado ou incompleto é ignorado. */
export function documentDigits(value?: string | null) {
  if (!value) return null;
  if (/[*xX]/.test(value)) return null;
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 11 && digits.length !== 14) return null;
  return digits;
}

export function isSamePersonCategory(category?: string | null) {
  const text = normalizeText(category || "");
  return (
    text.includes("same person transfer") ||
    text.includes("transferencia mesma pessoa") ||
    text.includes("transferencia mesma titularidade") ||
    text.includes("mesma titularidade")
  );
}

export function sameHolderDocuments(
  payer?: string | null,
  receiver?: string | null,
  holders?: Iterable<string>,
) {
  const from = documentDigits(payer);
  const to = documentDigits(receiver);
  if (!from || !to || from !== to) return false;
  const holderSet = holders ? new Set(holders) : null;
  if (holderSet && holderSet.size > 0 && !holderSet.has(from)) return false;
  return true;
}

export function isInternalTransferSignal(input: {
  category?: string | null;
  payerDocument?: string | null;
  receiverDocument?: string | null;
  holders?: Iterable<string>;
}) {
  if (isSamePersonCategory(input.category)) return true;
  return sameHolderDocuments(
    input.payerDocument,
    input.receiverDocument,
    input.holders,
  );
}

function dayDiff(a: string, b: string) {
  const left = Date.parse(`${a}T12:00:00Z`);
  const right = Date.parse(`${b}T12:00:00Z`);
  if (!Number.isFinite(left) || !Number.isFinite(right)) return Infinity;
  return Math.abs(left - right) / 86_400_000;
}

function flowOf(row: TransferRow): "out" | "in" | null {
  if (row.pluggyType === "DEBIT") return "out";
  if (row.pluggyType === "CREDIT") return "in";
  if (row.kind === "expense") return "out";
  if (row.kind === "income") return "in";
  return null;
}

function isBank(row: TransferRow) {
  return row.accountType !== "CREDIT";
}

function isCard(row: TransferRow) {
  return row.accountType === "CREDIT";
}

function canPair(out: TransferRow, inn: TransferRow) {
  if (!out.accountId || !inn.accountId || out.accountId === inn.accountId)
    return false;
  if (out.amount !== inn.amount || out.currency !== inn.currency) return false;
  if (dayDiff(out.date, inn.date) > PAIR_WINDOW_DAYS) return false;
  // Compra no cartão não forma par com entrada em conta.
  if (isCard(out)) return false;
  if (isBank(out) && isBank(inn)) return true;
  // Pagamento de fatura: saída na conta e crédito no cartão.
  if (isBank(out) && isCard(inn)) return true;
  return false;
}

function baseKind(row: TransferRow): TransactionKind {
  const type =
    row.pluggyType ||
    (row.kind === "income"
      ? "CREDIT"
      : row.kind === "expense"
        ? "DEBIT"
        : null);
  if (!type) {
    if (isBillPayment(row.description)) return "transfer";
    return row.kind;
  }
  return transactionKind({
    type,
    operationType: row.operationType || undefined,
    description: row.description,
  });
}

export function rememberHolderDocuments(
  database: Database.Database,
  mode: Mode,
  documents: Array<string | null | undefined>,
) {
  const insert = database.prepare(
    "INSERT OR IGNORE INTO holder_documents(mode, document) VALUES(?, ?)",
  );
  for (const value of documents) {
    const digits = documentDigits(value);
    if (digits) insert.run(mode, digits);
  }
}

export function listHolderDocuments(database: Database.Database, mode: Mode) {
  return (
    database
      .prepare("SELECT document FROM holder_documents WHERE mode=?")
      .all(mode) as { document: string }[]
  ).map((row) => row.document);
}

function matchesCategoryRule(description: string, rule: CategoryRule) {
  if (!rule.active) return false;
  const text = normalizeText(cleanTransactionDescription(description || ""));
  const match = normalizeText(rule.match).trim();
  if (!match) return false;
  return rule.operator === "equals"
    ? text.trim() === match
    : text.includes(match);
}

function isIncomeReceipt(row: TransferRow) {
  if (row.pluggyType === "DEBIT") return false;
  return row.pluggyType === "CREDIT" || row.kind === "income";
}

/** Receita que casa com regra de categoria do usuário não vira transferência. */
export function matchesIncomeCategoryRule(
  row: {
    description: string;
    kind?: TransactionKind;
    pluggyType?: string | null;
  },
  rules: CategoryRule[],
) {
  if (row.pluggyType === "DEBIT") return false;
  if (row.pluggyType !== "CREDIT" && row.kind !== "income") return false;
  return rules.some((rule) => matchesCategoryRule(row.description, rule));
}

function protectedFromAutoTransfer(row: TransferRow, rules: CategoryRule[]) {
  if (row.userCategorized) return true;
  return isIncomeReceipt(row) && matchesIncomeCategoryRule(row, rules);
}

function inferHolderDocuments(rows: TransferRow[]) {
  const counts = new Map<string, number>();
  const bump = (value: string | null) => {
    const digits = documentDigits(value);
    if (!digits) return;
    counts.set(digits, (counts.get(digits) || 0) + 1);
  };
  for (const row of rows) {
    const flow = flowOf(row);
    if (flow === "out") bump(row.payerDocument);
    if (flow === "in") bump(row.receiverDocument);
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 1)
    .map(([document]) => document);
}

/**
 * Reclassifica transferências internas sem apagar lançamentos.
 * Respeita edição manual (`user_categorized`).
 */
export function reclassifyInternalTransfers(
  database: Database.Database,
  mode: Mode,
) {
  const rows = database
    .prepare(
      `SELECT t.id, t.description, t.amount, t.kind, t.date, t.category,
              t.account_id AS accountId, t.currency,
              t.user_categorized AS userCategorized,
              t.pluggy_type AS pluggyType,
              t.operation_type AS operationType,
              t.pluggy_category AS pluggyCategory,
              t.payer_document AS payerDocument,
              t.receiver_document AS receiverDocument,
              a.type AS accountType
       FROM transactions t
       LEFT JOIN accounts a ON a.id = t.account_id
       WHERE t.mode=?`,
    )
    .all(mode) as TransferRow[];
  if (!rows.length) return 0;

  const storedHolders = listHolderDocuments(database, mode);
  const inferred = inferHolderDocuments(rows);
  rememberHolderDocuments(database, mode, inferred);
  const holders = new Set([...storedHolders, ...inferred]);
  const rules = listCategoryRules(database, mode);

  const nextKind = new Map<string, TransactionKind>();
  for (const row of rows) {
    if (row.userCategorized) {
      nextKind.set(row.id, row.kind);
      continue;
    }
    if (protectedFromAutoTransfer(row, rules)) {
      nextKind.set(row.id, "income");
      continue;
    }
    let kind = baseKind(row);
    if (
      isInternalTransferSignal({
        category: row.pluggyCategory,
        payerDocument: row.payerDocument,
        receiverDocument: row.receiverDocument,
        holders,
      })
    )
      kind = "transfer";
    nextKind.set(row.id, kind);
  }

  const outs = rows.filter((row) => flowOf(row) === "out");
  const ins = rows.filter((row) => flowOf(row) === "in");
  const usedIn = new Set<string>();
  outs.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  for (const out of outs) {
    let best: TransferRow | undefined;
    let bestDays = Infinity;
    for (const inn of ins) {
      if (usedIn.has(inn.id) || !canPair(out, inn)) continue;
      const days = dayDiff(out.date, inn.date);
      if (
        days < bestDays ||
        (days === bestDays && (!best || inn.id.localeCompare(best.id) < 0))
      ) {
        best = inn;
        bestDays = days;
      }
    }
    if (!best) continue;
    usedIn.add(best.id);
    if (!protectedFromAutoTransfer(out, rules))
      nextKind.set(out.id, "transfer");
    if (!protectedFromAutoTransfer(best, rules))
      nextKind.set(best.id, "transfer");
  }

  const fallback = categoryFallback(database, mode);
  const update = database.prepare(
    "UPDATE transactions SET kind=?, category=? WHERE id=? AND mode=? AND user_categorized=0",
  );
  let changed = 0;
  database.transaction(() => {
    for (const row of rows) {
      if (row.userCategorized) continue;
      let kind = nextKind.get(row.id) || row.kind;
      let category = row.category;
      const rule = matchingCategoryRule(row.description, rules);
      if (rule?.action === "internal_transfer" && row.kind === "transfer") {
        kind = "transfer";
        category = rule.category;
      } else if (kind === "transfer") category = fallback.transferCategory;
      else if (
        row.category === fallback.transferCategory ||
        protectedFromAutoTransfer(row, rules)
      )
        category = categorizeTransaction(
          { description: row.description, kind },
          rules,
          fallback,
        ).category;
      if (kind === row.kind && category === row.category) continue;
      update.run(kind, category, row.id, mode);
      changed++;
    }
  })();
  return changed;
}

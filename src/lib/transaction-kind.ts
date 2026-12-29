import { isBillPayment, normalizeText } from "./categorize";
import type { TransactionKind } from "./types";

/** Movimentos entre conta e investimento/reserva: não entram no resultado do mês. */
const transferOperations = new Set([
  "PAGAMENTO_FATURA",
  "APLICACAO_FINANCEIRA",
  "RESGATE_APLIC_FINANCEIRA",
  "TRANSFERENCIA_SALDO_RESERVADO",
  "TRANSFERENCIA_SALDOS_RESERVADOS",
]);

export function investmentMovement(description?: string) {
  if (!description) return false;
  const text = normalizeText(description);
  // Resgate de cashback é entrada real, não movimento de investimento.
  if (/\bcashback\b/.test(text)) return false;
  return (
    /\baplicacao\b/.test(text) ||
    /\bresgate\b/.test(text) ||
    /\btesouro\b/.test(text) ||
    /\bnu\s*invest/.test(text) ||
    /\bcompra de renda variavel\b/.test(text) ||
    /\bvenda de renda variavel\b/.test(text) ||
    /\bcompra de criptomoedas?\b/.test(text) ||
    /\bvenda de criptomoedas?\b/.test(text)
  );
}

export function transactionKind(transaction: {
  type: "CREDIT" | "DEBIT";
  operationType?: string;
  description?: string;
}): TransactionKind {
  if (
    transaction.operationType &&
    transferOperations.has(transaction.operationType)
  )
    return "transfer";
  // Bancos às vezes omitem PAGAMENTO_FATURA ou marcam aplicações como OUTROS.
  if (isBillPayment(transaction.description)) return "transfer";
  if (investmentMovement(transaction.description)) return "transfer";
  return transaction.type === "CREDIT" ? "income" : "expense";
}

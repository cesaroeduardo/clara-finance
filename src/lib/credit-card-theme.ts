import type { Account } from "./types";
import {
  bankBrandById,
  matchBankBrand,
  normalizeBankText,
  type BankBrand,
} from "./bank-brands";

export type CreditCardTheme = "sicredi" | "ultravioleta" | "generic" | string;

export function creditCardIdentity(
  card: Pick<Account, "institution" | "name"> & {
    originalName?: string | null;
  },
) {
  return `${card.institution} ${card.originalName || card.name}`;
}

export function creditCardTheme(
  card: Pick<Account, "institution" | "name"> & {
    originalName?: string | null;
  },
): CreditCardTheme {
  const text = normalizeBankText(creditCardIdentity(card));
  const brand = matchBankBrand(card.institution, card.originalName || card.name);
  if (
    brand?.id === "sicredi" ||
    text.includes("sicredi") ||
    text.includes("visa internacional") ||
    (text.includes("visa") && text.includes("internacional"))
  )
    return "sicredi";
  if (
    text.includes("ultravioleta") ||
    text.includes("ultraviolet") ||
    brand?.id === "nubank" ||
    text.includes("nubank") ||
    text.includes("nu bank")
  )
    return "ultravioleta";
  if (brand) return brand.id;
  return "generic";
}

export function creditCardBrand(
  card: Pick<Account, "institution" | "name"> & {
    originalName?: string | null;
  },
): BankBrand | null {
  const theme = creditCardTheme(card);
  if (theme === "sicredi" || theme === "ultravioleta" || theme === "generic")
    return matchBankBrand(card.institution, card.originalName || card.name);
  return bankBrandById(theme);
}

export function creditCardLabel(
  card: Pick<Account, "institution" | "name"> & {
    displayName?: string | null;
    originalName?: string | null;
  },
  theme: CreditCardTheme,
) {
  if (card.displayName?.trim()) return card.displayName.trim();
  if (theme === "ultravioleta") return "Nubank Ultravioleta";
  if (theme === "sicredi") return "Sicredi Visa Internacional";
  const brand = matchBankBrand(card.institution, card.originalName || card.name);
  if (brand) return `${brand.name} ${card.originalName || card.name}`.trim();
  const institution = card.institution.trim();
  if (!institution || /meupluggy|pluggy/i.test(institution))
    return card.originalName || card.name;
  return `${institution} ${card.originalName || card.name}`.trim();
}

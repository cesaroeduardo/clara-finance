import { CONNECT_BANK_STEPS } from "./connect-banks";
import { mappingAndAiSetupSteps } from "./setup-steps";
import type { FinanceData } from "./types";

export type ClaraSetupCard = {
  type: "setup";
  title: string;
  steps: { id: string; title: string; detail: string }[];
  actionLabel: string;
};

export function wantsClaraSetupHelp(message: string) {
  return /\b(conectar\s+(?:o\s+|a\s+|os\s+|as\s+)?(?:banco|bancos|conta|contas)|pluggy|passport|configura[cç][aã]o inicial|primeiros passos|como come[cç]o)\b/i.test(
    message,
  );
}

export function claraSetupInsight(data: FinanceData): ClaraSetupCard {
  const bankSteps = CONNECT_BANK_STEPS.map((step) => ({
    id: step.id,
    title: step.title,
    detail:
      step.id === "credentials"
        ? "Cole Client ID e Client Secret em Configurações, Conectar bancos. A Clara não lê essas credenciais pelo chat."
        : step.id === "connection"
          ? "Cole o itemId da conexão. Cada banco tem o próprio itemId."
          : "Faça este passo no Pluggy Passport e volte para Configurações.",
  }));
  const mapping = mappingAndAiSetupSteps
    .filter((step) => step.id === "categorias" || step.id === "conectar-ia")
    .map((step) => ({
      id: step.id,
      title: step.title,
      detail: step.paragraphs[0] || "",
    }));
  const empty =
    data.accounts.length === 0 && (data.connections?.length ?? 0) === 0;
  return {
    type: "setup",
    title: empty ? "Configuração inicial" : "Conectar bancos",
    steps: [...bankSteps, ...mapping],
    actionLabel: "Abrir Configurações",
  };
}

export function claraSetupReply(card: ClaraSetupCard) {
  return [
    `${card.title}: a conexão de banco fica em Configurações. Eu não adiciono conta nem leio credencial pelo chat.`,
    "Siga os passos do cartão e me chame quando a sincronização terminar.",
  ].join(" ");
}

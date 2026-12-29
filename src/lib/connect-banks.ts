export const CONNECT_BANKS_SKIP_KEY = "clara-connect-banks-skipped";

export type ConnectStepDetect = "none" | "credentials" | "connection" | "sync";

export type ConnectStep = {
  id: string;
  title: string;
  detect: ConnectStepDetect;
};

export const CONNECT_BANK_STEPS: ConnectStep[] = [
  {
    id: "passport-account",
    title: "Criar conta no Pluggy Passport",
    detect: "none",
  },
  {
    id: "connect-bank",
    title: "Conectar o banco",
    detect: "none",
  },
  {
    id: "api-access",
    title: "Acesso via API",
    detect: "none",
  },
  {
    id: "credentials",
    title: "Colar Client ID e Client Secret",
    detect: "credentials",
  },
  {
    id: "connection",
    title: "Adicionar a conexão com o itemId",
    detect: "connection",
  },
];

export type ConnectBanksState = {
  credentialsSaved: boolean;
  connectionAdded: boolean;
  firstSyncOk: boolean;
};

export function connectStepDone(
  detect: ConnectStepDetect,
  state: ConnectBanksState,
) {
  if (detect === "credentials") return state.credentialsSaved;
  if (detect === "connection") return state.connectionAdded;
  if (detect === "sync") return state.firstSyncOk;
  return false;
}

export function shouldRedirectToConnectBanks(input: {
  personalAccounts: number;
  personalConnections: number;
  skipped: boolean;
}) {
  return (
    !input.skipped &&
    input.personalAccounts === 0 &&
    input.personalConnections === 0
  );
}

export function readConnectBanksSkipped() {
  try {
    return localStorage.getItem(CONNECT_BANKS_SKIP_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeConnectBanksSkipped() {
  try {
    localStorage.setItem(CONNECT_BANKS_SKIP_KEY, "1");
  } catch {
    // A página segue mesmo se o navegador bloquear o armazenamento.
  }
}

export type ClaraPluggyStatus = {
  configured: boolean;
  storage: "safe" | "file" | "none";
};

export type ClaraPluggySaveResult =
  | { ok: true; storage: "safe" | "file" }
  | { ok: false; error: string };

export type ClaraDesktopBridge = {
  platform: string;
  versions: { electron: string; chrome: string };
  openExternal(url: string): Promise<{ ok: boolean }>;
  pluggyStatus(): Promise<ClaraPluggyStatus>;
  savePluggyCredentials(input: {
    clientId: string;
    clientSecret: string;
  }): Promise<ClaraPluggySaveResult>;
  clearPluggyCredentials(): Promise<{ ok: true }>;
};

declare global {
  interface Window {
    claraDesktop?: ClaraDesktopBridge;
  }
}

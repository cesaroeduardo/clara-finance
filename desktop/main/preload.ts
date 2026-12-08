import { contextBridge, ipcRenderer } from "electron";

export type ClaraDesktopTheme = "light" | "dark";
export type ClaraDesktopThemeSource = "saved" | "system";

export type ClaraDesktopBridge = {
  platform: string;
  versions: { electron: string; chrome: string };
  openExternal(url: string): Promise<{ ok: boolean }>;
  setWindowTheme(
    theme: ClaraDesktopTheme,
    source: ClaraDesktopThemeSource,
  ): Promise<{ ok: boolean }>;
};

const api: ClaraDesktopBridge = {
  platform: process.platform,
  versions: {
    electron: process.versions.electron ?? "",
    chrome: process.versions.chrome ?? "",
  },
  openExternal: (url) => ipcRenderer.invoke("clara:open-external", url),
  setWindowTheme: (theme, source) =>
    ipcRenderer.invoke("clara:set-window-theme", theme, source),
};

contextBridge.exposeInMainWorld("claraDesktop", api);

import { contextBridge, ipcRenderer } from "electron";

export type ClaraDesktopBridge = {
  platform: string;
  versions: { electron: string; chrome: string };
  openExternal(url: string): Promise<{ ok: boolean }>;
};

const api: ClaraDesktopBridge = {
  platform: process.platform,
  versions: {
    electron: process.versions.electron ?? "",
    chrome: process.versions.chrome ?? "",
  },
  openExternal: (url) => ipcRenderer.invoke("clara:open-external", url),
};

contextBridge.exposeInMainWorld("claraDesktop", api);

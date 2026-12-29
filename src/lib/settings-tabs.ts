import { AI_CONNECT_ANCHOR, CONNECT_BANKS_ANCHOR } from "@/lib/connect-banks";
import { MAPPING_SETUP_ANCHOR } from "@/lib/setup-steps";

export const SETTINGS_TABS = ["bancos", "categorias", "cartoes", "ia", "geral"] as const;

export type SettingsTab = (typeof SETTINGS_TABS)[number];

export const SETTINGS_TAB_LABELS: Record<SettingsTab, string> = {
  bancos: "Bancos",
  categorias: "Categorias",
  cartoes: "Cartões",
  ia: "IA",
  geral: "Geral",
};

export function isSettingsTab(
  value: string | null | undefined,
): value is SettingsTab {
  return SETTINGS_TABS.includes(value as SettingsTab);
}

export function parseSettingsTab(
  value: string | null | undefined,
): SettingsTab | null {
  return isSettingsTab(value) ? value : null;
}

export function settingsTabFromSearch(search: string): SettingsTab | null {
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  return parseSettingsTab(params.get("tab"));
}

export function settingsSearchForTab(
  search: string,
  tab: SettingsTab | null,
): string {
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  if (tab) params.set("tab", tab);
  else params.delete("tab");
  const next = params.toString();
  return next ? `?${next}` : "";
}

export function settingsTabForAnchor(anchor: string): SettingsTab {
  if (anchor === CONNECT_BANKS_ANCHOR) return "bancos";
  if (anchor === MAPPING_SETUP_ANCHOR) return "categorias";
  if (anchor === AI_CONNECT_ANCHOR) return "ia";
  return "geral";
}

const SETTINGS_TAB_EVENT = "clara-settings-tab";

export function readSettingsTabFromLocation() {
  if (typeof window === "undefined") return null;
  return settingsTabFromSearch(window.location.search);
}

export function subscribeSettingsTab(onStoreChange: () => void) {
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener(SETTINGS_TAB_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener(SETTINGS_TAB_EVENT, onStoreChange);
  };
}

export function writeSettingsTabToLocation(tab: SettingsTab | null) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const next = settingsSearchForTab(url.search, tab);
  url.search = next.startsWith("?") ? next.slice(1) : next;
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(SETTINGS_TAB_EVENT));
}

import assert from "node:assert/strict";
import test from "node:test";
import {
  parseSettingsTab,
  settingsSearchForTab,
  settingsTabForAnchor,
  settingsTabFromSearch,
} from "../src/lib/settings-tabs";

test("a aba de configurações só aceita valores conhecidos", () => {
  assert.equal(parseSettingsTab("bancos"), "bancos");
  assert.equal(parseSettingsTab("categorias"), "categorias");
  assert.equal(parseSettingsTab("ia"), "ia");
  assert.equal(parseSettingsTab("geral"), "geral");
  assert.equal(parseSettingsTab("conectar"), null);
  assert.equal(parseSettingsTab(""), null);
  assert.equal(parseSettingsTab(null), null);
});

test("a URL guarda a aba ativa e preserva os outros parâmetros", () => {
  assert.equal(settingsTabFromSearch("?tab=ia"), "ia");
  assert.equal(settingsTabFromSearch("tab=bancos"), "bancos");
  assert.equal(settingsTabFromSearch("?tab=outra"), null);
  assert.equal(
    settingsSearchForTab("?mode=demo", "categorias"),
    "?mode=demo&tab=categorias",
  );
  assert.equal(settingsSearchForTab("?tab=ia&mode=demo", null), "?mode=demo");
  assert.equal(settingsSearchForTab("", "geral"), "?tab=geral");
});

test("os atalhos abrem a aba correspondente", () => {
  assert.equal(settingsTabForAnchor("conectar-bancos"), "bancos");
  assert.equal(settingsTabForAnchor("mapeamento-setup"), "categorias");
  assert.equal(settingsTabForAnchor("conectar-ia"), "ia");
  assert.equal(settingsTabForAnchor("outra"), "geral");
});

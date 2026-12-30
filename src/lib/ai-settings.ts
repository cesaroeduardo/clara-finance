import fs from "node:fs";
import path from "node:path";
import { resolveDatabasePath } from "./database-path";
import { isAiSelection, type AiSelection } from "./ai-cli";

export function aiSettingsPath(cwd = process.cwd()) {
  return path.join(path.dirname(resolveDatabasePath(cwd)), "clara-ai.json");
}

export function readAiSelection(cwd = process.cwd()): AiSelection {
  try {
    const raw = JSON.parse(fs.readFileSync(aiSettingsPath(cwd), "utf8")) as {
      selected?: unknown;
    };
    // A seleção legada "gemini" não é reutilizada automaticamente: escolha Antigravity após fazer login.
    if (typeof raw.selected === "string" && isAiSelection(raw.selected))
      return raw.selected;
  } catch {
    // Sem arquivo, a Clara local continua sendo o padrão.
  }
  return "mock";
}

export function writeAiSelection(selected: AiSelection, cwd = process.cwd()) {
  const file = aiSettingsPath(cwd);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify({ selected }, null, 2)}\n`);
  return selected;
}

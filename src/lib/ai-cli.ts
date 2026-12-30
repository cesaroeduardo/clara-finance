import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { resolveDatabasePath } from "./database-path";
import { CLARA_MCP_SERVER_NAME, CLARA_MCP_TOOLS } from "./clara-mcp-tools";
import { readClaraSystemPrompt } from "./clara-docs";

export const AI_PROVIDER_IDS = [
  "claude",
  "codex",
  "antigravity",
  "cursor",
] as const;
export type AiProviderId = (typeof AI_PROVIDER_IDS)[number];
export type AiSelection = "mock" | AiProviderId;

export const ALLOWED_BINARIES = [
  "claude",
  "codex",
  "agy",
  "cursor-agent",
  "agent",
] as const;
export type AllowedBinary = (typeof ALLOWED_BINARIES)[number];

export const DETECT_TIMEOUT_MS = 8_000;
export const CHAT_TIMEOUT_MS = 120_000;

const PLAN_ENV_BLOCKLIST = [
  "ANTHROPIC_API_KEY",
  "ANTHROPIC_AUTH_TOKEN",
  "OPENAI_API_KEY",
  "CODEX_API_KEY",
  "GEMINI_API_KEY",
  "GOOGLE_API_KEY",
  "AGY_ADC_AUTH",
  "CURSOR_API_KEY",
];

export type McpLaunch = {
  command: string;
  args: string[];
  cwd: string;
  env: Record<string, string>;
};

export type CliInvocation = {
  binary: AllowedBinary;
  args: string[];
  cwd: string;
  env: NodeJS.ProcessEnv;
  cleanup?: () => void;
};

export type ProviderStatus = {
  id: AiProviderId;
  label: string;
  plan: string;
  binary: string | null;
  installed: boolean;
  loggedIn: boolean;
  loginKnown: boolean;
  detail: string;
  installCommand: string;
  loginCommand: string;
};

export type SpawnFn = typeof spawn;

const PROVIDERS: Record<
  AiProviderId,
  {
    label: string;
    plan: string;
    binaries: AllowedBinary[];
    installCommand: string;
    loginCommand: string;
  }
> = {
  claude: {
    label: "Claude Code",
    plan: "Claude Pro ou Max",
    binaries: ["claude"],
    installCommand: "curl -fsSL https://claude.ai/install.sh | bash",
    loginCommand: "claude auth login",
  },
  codex: {
    label: "Codex CLI",
    plan: "ChatGPT Plus ou Pro",
    binaries: ["codex"],
    installCommand: "curl -fsSL https://chatgpt.com/codex/install.sh | sh",
    loginCommand: "codex login",
  },
  antigravity: {
    label: "Google Antigravity",
    plan: "conta Google, inclusive Google AI Pro ou Ultra",
    binaries: ["agy"],
    installCommand:
      process.platform === "win32"
        ? "irm https://antigravity.google/cli/install.ps1 | iex"
        : "curl -fsSL https://antigravity.google/cli/install.sh | bash",
    loginCommand: "agy login",
  },
  cursor: {
    label: "Cursor CLI",
    plan: "plano Cursor",
    binaries: ["cursor-agent", "agent"],
    installCommand: "curl https://cursor.com/install -fsS | bash",
    loginCommand: "cursor-agent login",
  },
};

export function isAiProviderId(value: string): value is AiProviderId {
  return (AI_PROVIDER_IDS as readonly string[]).includes(value);
}

export function isAiSelection(value: string): value is AiSelection {
  return value === "mock" || isAiProviderId(value);
}

export function appRoot(cwd = process.cwd()) {
  const candidates = [cwd, path.resolve(cwd, "..")];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "scripts", "clara-mcp.ts"))) return dir;
  }
  return cwd;
}

export function claraMcpLaunch(root = appRoot()): McpLaunch {
  const script = path.join(root, "scripts", "clara-mcp.ts");
  return {
    command: process.execPath,
    args: ["--import", "tsx", script],
    cwd: root,
    env: {
      DATABASE_PATH: resolveDatabasePath(root),
    },
  };
}

export function planEnv(
  base: NodeJS.Dict<string> = process.env,
): NodeJS.ProcessEnv {
  const env = { ...base };
  for (const key of PLAN_ENV_BLOCKLIST) delete env[key];
  return env as NodeJS.ProcessEnv;
}

function pathEntries(env: NodeJS.Dict<string>) {
  return (env.PATH || env.Path || "").split(path.delimiter).filter(Boolean);
}

function binaryNames(name: AllowedBinary) {
  if (process.platform === "win32")
    return [`${name}.exe`, `${name}.cmd`, `${name}.bat`, name];
  return [name];
}

export function findBinary(
  name: AllowedBinary,
  env: NodeJS.Dict<string> = process.env,
): string | null {
  if (!(ALLOWED_BINARIES as readonly string[]).includes(name)) return null;
  for (const dir of pathEntries(env)) {
    for (const file of binaryNames(name)) {
      const candidate = path.join(dir, file);
      try {
        fs.accessSync(candidate, fs.constants.X_OK);
        return candidate;
      } catch {
        // Segue para o próximo diretório do PATH.
      }
    }
  }
  if (name === "cursor-agent" || name === "agent" || name === "agy") {
    const local =
      name === "agy" && process.platform === "win32"
        ? path.join(
            env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"),
            "agy",
            "bin",
            "agy.exe",
          )
        : path.join(os.homedir(), ".local", "bin", name);
    try {
      fs.accessSync(local, fs.constants.X_OK);
      return local;
    } catch {
      return null;
    }
  }
  return null;
}

export function assertAllowedBinary(file: string) {
  const base = path.basename(file).replace(/\.(exe|cmd|bat)$/i, "");
  if (!(ALLOWED_BINARIES as readonly string[]).includes(base))
    throw new Error("Binário fora da lista permitida.");
  return base as AllowedBinary;
}

function tomlString(value: string) {
  return JSON.stringify(value);
}

function tomlStringArray(values: string[]) {
  return `[${values.map(tomlString).join(", ")}]`;
}

function tomlEnv(env: Record<string, string>) {
  const entries = Object.entries(env).map(
    ([key, value]) => `${key} = ${tomlString(value)}`,
  );
  return `{ ${entries.join(", ")} }`;
}

function claudeToolNames() {
  return CLARA_MCP_TOOLS.map(
    (tool) => `mcp__${CLARA_MCP_SERVER_NAME}__${tool}`,
  ).join(",");
}

function writeJson(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function mcpServerConfig(launch: McpLaunch) {
  return {
    command: launch.command,
    args: launch.args,
    cwd: launch.cwd,
    env: launch.env,
  };
}

export function buildClaudeInvocation(
  prompt: string,
  launch: McpLaunch,
  workDir: string,
): CliInvocation {
  const configPath = path.join(workDir, "claude-mcp.json");
  writeJson(configPath, {
    mcpServers: {
      [CLARA_MCP_SERVER_NAME]: mcpServerConfig(launch),
    },
  });
  return {
    binary: "claude",
    args: [
      "-p",
      prompt,
      "--output-format",
      "stream-json",
      "--verbose",
      "--strict-mcp-config",
      "--mcp-config",
      configPath,
      "--tools",
      "",
      "--allowedTools",
      claudeToolNames(),
      "--permission-mode",
      "dontAsk",
      "--append-system-prompt",
      claraSystemPrompt(),
    ],
    cwd: workDir,
    env: planEnv(),
  };
}

export function buildCodexInvocation(
  prompt: string,
  launch: McpLaunch,
  workDir: string,
): CliInvocation {
  const prefix = `mcp_servers.${CLARA_MCP_SERVER_NAME}`;
  return {
    binary: "codex",
    args: [
      "exec",
      "--json",
      "--sandbox",
      "read-only",
      "--skip-git-repo-check",
      "--ephemeral",
      "--ignore-user-config",
      "-c",
      `${prefix}.command=${tomlString(launch.command)}`,
      "-c",
      `${prefix}.args=${tomlStringArray(launch.args)}`,
      "-c",
      `${prefix}.cwd=${tomlString(launch.cwd)}`,
      "-c",
      `${prefix}.env=${tomlEnv(launch.env)}`,
      "-c",
      `${prefix}.enabled_tools=${tomlStringArray([...CLARA_MCP_TOOLS])}`,
      "-c",
      `${prefix}.default_tools_approval_mode=${tomlString("approve")}`,
      "-c",
      `${prefix}.required=true`,
      prompt,
    ],
    cwd: workDir,
    env: planEnv(),
  };
}

export function buildAntigravityInvocation(
  prompt: string,
  launch: McpLaunch,
  workDir: string,
): CliInvocation {
  // The workspace is temporary; never amend the user's global MCP configuration.
  writeJson(path.join(workDir, ".agents", "mcp_config.json"), {
    mcpServers: {
      [CLARA_MCP_SERVER_NAME]: {
        ...mcpServerConfig(launch),
        enabledTools: [...CLARA_MCP_TOOLS],
        tools: Object.fromEntries(
          CLARA_MCP_TOOLS.map((name) => [name, { eager: true }]),
        ),
      },
    },
  });
  // Only Clara's MCP tools may run unattended. Critical writes still require
  // the existing explicit authorization in the MCP itself.
  const settings = {
    agentMode: "",
    toolPermission: "strict",
    allowNonWorkspaceAccess: false,
    permissions: {
      allow: CLARA_MCP_TOOLS.map(
        (name) => `mcp(${CLARA_MCP_SERVER_NAME}/${name})`,
      ),
      ask: [],
      deny: [
        "command(*)",
        "read_file(*)",
        "write_file(*)",
        "read_url(*)",
        "execute_url(*)",
      ],
    },
  };
  const env = planEnv();
  for (const key of Object.keys(env)) {
    if (key.startsWith("PLUGGY_") || key.startsWith("CLARA_PLUGGY_"))
      delete env[key];
  }
  return {
    binary: "agy",
    args: [
      "--no-server",
      "--settings",
      JSON.stringify(settings),
      "--disable-slash-commands",
      "-p",
      prompt,
      "--output-format",
      "stream-json",
    ],
    cwd: workDir,
    env,
  };
}

export function buildCursorInvocation(
  prompt: string,
  launch: McpLaunch,
  workDir: string,
  binary: AllowedBinary,
): CliInvocation {
  writeJson(path.join(workDir, ".cursor", "mcp.json"), {
    mcpServers: {
      [CLARA_MCP_SERVER_NAME]: mcpServerConfig(launch),
    },
  });
  return {
    binary,
    args: [
      "-p",
      "--output-format",
      "stream-json",
      "--stream-partial-output",
      "--trust",
      "--approve-mcps",
      "--mode",
      "ask",
      "--workspace",
      workDir,
      prompt,
    ],
    cwd: workDir,
    env: planEnv(),
  };
}

export function claraSystemPrompt() {
  return readClaraSystemPrompt();
}

export function buildChatPrompt(input: {
  message: string;
  mode: "personal" | "demo";
  history?: Array<{ role: string; text: string }>;
}) {
  const history = (input.history || [])
    .slice(-8)
    .map((row) => `${row.role === "user" ? "Usuário" : "Clara"}: ${row.text}`)
    .join("\n");
  return [
    claraSystemPrompt(),
    `Modo atual dos dados: ${input.mode}. Passe mode=${input.mode} nas ferramentas MCP.`,
    history ? `Conversa recente:\n${history}` : "",
    `Pedido atual:\n${input.message}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function textFromUnknown(value: unknown): string {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  const row = value as Record<string, unknown>;
  if (typeof row.text === "string") return row.text;
  if (typeof row.result === "string") return row.result;
  if (typeof row.response === "string") return row.response;
  if (typeof row.message === "string") return row.message;
  if (Array.isArray(row.content))
    return row.content.map(textFromUnknown).filter(Boolean).join("");
  if (row.message && typeof row.message === "object")
    return textFromUnknown(row.message);
  if (row.item && typeof row.item === "object")
    return textFromUnknown(row.item);
  return "";
}

export function parseCliLine(provider: AiProviderId, line: string): string {
  const trimmed = line.trim();
  if (!trimmed) return "";
  if (!trimmed.startsWith("{")) return "";
  try {
    const event = JSON.parse(trimmed) as Record<string, unknown>;
    if (provider === "claude") {
      if (event.type === "assistant") return textFromUnknown(event.message);
      if (event.type === "result" && typeof event.result === "string")
        return "";
      if (event.type === "stream_event") return textFromUnknown(event.event);
      return "";
    }
    if (provider === "codex") {
      const type = String(event.type || "");
      const item =
        event.item && typeof event.item === "object"
          ? (event.item as Record<string, unknown>)
          : event;
      if (
        type === "item.completed" &&
        (item.type === "agent_message" || item.type == null)
      ) {
        const phase = typeof item.phase === "string" ? item.phase : "";
        if (phase && phase !== "final_answer") return "";
        return typeof item.text === "string"
          ? item.text
          : textFromUnknown(item);
      }
      if (typeof event.text === "string" && type.includes("message"))
        return event.text;
      return "";
    }
    if (provider === "antigravity") {
      if (event.event !== "step_update") return "";
      const step = event.step_update as Record<string, unknown> | undefined;
      return step?.step_type === "agent_response" &&
        typeof step.text_delta === "string"
        ? step.text_delta
        : "";
    }
    if (event.type === "assistant") return textFromUnknown(event.message);
    if (event.type === "result") return "";
    return "";
  } catch {
    return "";
  }
}

export function claraSafeText(text: string) {
  return text.replaceAll("—", ",");
}

type RunResult = {
  code: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
};

export function runCaptured(
  file: string,
  args: string[],
  options: {
    timeoutMs: number;
    cwd?: string;
    env?: NodeJS.Dict<string>;
    spawnFn?: SpawnFn;
  },
): Promise<RunResult> {
  assertAllowedBinary(file);
  const spawnFn = options.spawnFn ?? spawn;
  return new Promise((resolve, reject) => {
    let child: ChildProcess;
    try {
      child = spawnFn(file, args, {
        cwd: options.cwd,
        env: planEnv(options.env ?? process.env),
        shell: false,
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (error) {
      reject(error);
      return;
    }
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, options.timeoutMs);
    child.stdout?.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr?.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut });
    });
  });
}

export async function detectProviders(
  options: {
    env?: NodeJS.Dict<string>;
    spawnFn?: SpawnFn;
  } = {},
): Promise<ProviderStatus[]> {
  const env = options.env ?? process.env;
  const rows: ProviderStatus[] = [];
  for (const id of AI_PROVIDER_IDS) {
    const meta = PROVIDERS[id];
    let binaryPath: string | null = null;
    let binaryName: string | null = null;
    for (const name of meta.binaries) {
      const found = findBinary(name, env);
      if (found) {
        binaryPath = found;
        binaryName = name;
        break;
      }
    }
    if (!binaryPath || !binaryName) {
      rows.push({
        id,
        label: meta.label,
        plan: meta.plan,
        binary: null,
        installed: false,
        loggedIn: false,
        loginKnown: true,
        detail: "CLI não encontrada neste computador.",
        installCommand: meta.installCommand,
        loginCommand: meta.loginCommand,
      });
      continue;
    }
    const statusArgs =
      id === "claude"
        ? ["auth", "status"]
        : id === "codex"
          ? ["login", "status"]
          : id === "antigravity"
            ? ["login", "--status"]
            : ["status"];
    try {
      const result = await runCaptured(binaryPath, statusArgs, {
        timeoutMs: DETECT_TIMEOUT_MS,
        env: planEnv(env),
        spawnFn: options.spawnFn,
      });
      const loggedIn = result.code === 0 && !result.timedOut;
      rows.push({
        id,
        label: meta.label,
        plan: meta.plan,
        binary: binaryName,
        installed: true,
        loggedIn,
        loginKnown: true,
        detail: loggedIn
          ? "CLI instalada e login encontrado."
          : "CLI instalada, mas o login do plano não foi encontrado.",
        installCommand: meta.installCommand,
        loginCommand:
          id === "cursor" && binaryName === "agent"
            ? "agent login"
            : meta.loginCommand,
      });
    } catch {
      rows.push({
        id,
        label: meta.label,
        plan: meta.plan,
        binary: binaryName,
        installed: true,
        loggedIn: false,
        loginKnown: true,
        detail: "CLI instalada, mas o status de login não pôde ser lido.",
        installCommand: meta.installCommand,
        loginCommand: meta.loginCommand,
      });
    }
  }
  return rows;
}

export function resolveProviderBinary(
  id: AiProviderId,
  env: NodeJS.Dict<string> = process.env,
) {
  for (const name of PROVIDERS[id].binaries) {
    const found = findBinary(name, env);
    if (found) return { name, path: found };
  }
  return null;
}

export function buildProviderInvocation(
  id: AiProviderId,
  prompt: string,
  launch: McpLaunch,
  workDir: string,
  binary: { name: AllowedBinary; path: string },
): CliInvocation {
  if (id === "claude") return buildClaudeInvocation(prompt, launch, workDir);
  if (id === "codex") return buildCodexInvocation(prompt, launch, workDir);
  if (id === "antigravity")
    return buildAntigravityInvocation(prompt, launch, workDir);
  return buildCursorInvocation(prompt, launch, workDir, binary.name);
}

export async function runProviderChat(input: {
  provider: AiProviderId;
  prompt: string;
  onText?: (chunk: string) => void;
  spawnFn?: SpawnFn;
  timeoutMs?: number;
}): Promise<string> {
  const binary = resolveProviderBinary(input.provider);
  if (!binary) throw new Error("CLI não encontrada neste computador.");
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "clara-ai-"));
  const launch = claraMcpLaunch();
  const invocation = buildProviderInvocation(
    input.provider,
    input.prompt,
    launch,
    workDir,
    binary,
  );
  const spawnFn = input.spawnFn ?? spawn;
  const timeoutMs = input.timeoutMs ?? CHAT_TIMEOUT_MS;
  try {
    const text = await new Promise<string>((resolve, reject) => {
      let child: ChildProcess;
      try {
        child = spawnFn(binary.path, invocation.args, {
          cwd: invocation.cwd,
          env: invocation.env,
          shell: false,
          stdio: ["ignore", "pipe", "pipe"],
        });
      } catch (error) {
        reject(error);
        return;
      }
      let buffer = "";
      let collected = "";
      let stderr = "";
      let timedOut = false;
      let antigravityResult: { status?: string; response?: string } | undefined;
      const timer = setTimeout(() => {
        timedOut = true;
        child.kill("SIGTERM");
      }, timeoutMs);
      const take = (line: string) => {
        if (input.provider === "antigravity") {
          try {
            const event = JSON.parse(line) as {
              event?: string;
              result?: typeof antigravityResult;
            };
            if (event.event === "result") antigravityResult = event.result;
          } catch {
            /* Diagnostics are not model text. */
          }
          const delta = claraSafeText(parseCliLine(input.provider, line));
          if (delta) {
            collected += delta;
            input.onText?.(delta);
          }
          return;
        }
        const piece = claraSafeText(parseCliLine(input.provider, line));
        if (!piece) return;
        if (piece.startsWith(collected)) {
          const delta = piece.slice(collected.length);
          collected = piece;
          if (delta) input.onText?.(delta);
          return;
        }
        if (collected.endsWith(piece)) return;
        collected += piece;
        input.onText?.(piece);
      };
      child.stdout?.on("data", (chunk) => {
        buffer += String(chunk);
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";
        for (const line of lines) take(line);
      });
      child.stderr?.on("data", (chunk) => {
        stderr += String(chunk);
      });
      child.on("error", (error) => {
        clearTimeout(timer);
        reject(error);
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        if (buffer.trim()) take(buffer);
        if (timedOut) {
          reject(new Error("A CLI passou do tempo limite."));
          return;
        }
        if (input.provider === "antigravity") {
          if (code !== 0 || antigravityResult?.status !== "SUCCESS") {
            reject(
              new Error(
                "O Antigravity não concluiu a resposta. Confira o login (agy login) e as permissões do MCP.",
              ),
            );
            return;
          }
          const finalText = claraSafeText(antigravityResult.response ?? "");
          if (finalText.startsWith(collected))
            input.onText?.(finalText.slice(collected.length));
          if (finalText.trim()) collected = finalText;
        }
        if (!collected.trim()) {
          reject(
            new Error(
              stderr.trim() ||
                (code === 0
                  ? "A CLI não devolveu texto."
                  : "A CLI encerrou sem resposta."),
            ),
          );
          return;
        }
        resolve(collected.trim());
      });
    });
    return text;
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

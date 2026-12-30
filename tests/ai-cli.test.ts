import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  assertAllowedBinary,
  buildClaudeInvocation,
  buildCodexInvocation,
  buildCursorInvocation,
  buildAntigravityInvocation,
  detectProviders,
  findBinary,
  parseCliLine,
  runCaptured,
  runProviderChat,
  type McpLaunch,
  type SpawnFn,
} from "../src/lib/ai-cli";
import { CLARA_MCP_TOOLS } from "../src/lib/clara-mcp-tools";

const launch: McpLaunch = {
  command: "/usr/bin/node",
  args: ["/app/node_modules/tsx/dist/cli.mjs", "/app/scripts/clara-mcp.ts"],
  cwd: "/app",
  env: { DATABASE_PATH: "/app/data/finances.sqlite" },
};

function fakeChild(stdout: string, code = 0) {
  const child = new EventEmitter() as EventEmitter & {
    stdout: EventEmitter;
    stderr: EventEmitter;
    kill: () => void;
  };
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  child.kill = () => {};
  queueMicrotask(() => {
    if (stdout) child.stdout.emit("data", stdout);
    child.emit("close", code);
  });
  return child;
}

test("detecta binário permitido no PATH e ignora nome fora da lista", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clara-bin-"));
  const file = path.join(dir, "claude");
  fs.writeFileSync(file, "#!/bin/sh\n");
  fs.chmodSync(file, 0o755);
  assert.equal(findBinary("claude", { PATH: dir }), file);
  assert.equal(findBinary("codex", { PATH: dir }), null);
  assert.throws(() => assertAllowedBinary("/usr/bin/bash"));
  fs.rmSync(dir, { recursive: true, force: true });
});

test("detecta instalação e login com processo mockado", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clara-detect-"));
  for (const name of ["claude", "codex", "agy", "cursor-agent"]) {
    const file = path.join(dir, name);
    fs.writeFileSync(file, "#!/bin/sh\n");
    fs.chmodSync(file, 0o755);
  }
  const calls: string[] = [];
  const spawnFn = ((file: string, args: string[]) => {
    calls.push(`${path.basename(file)} ${args.join(" ")}`);
    const loggedIn = path.basename(file) !== "codex";
    return fakeChild("", loggedIn ? 0 : 1);
  }) as unknown as SpawnFn;
  const rows = await detectProviders({
    env: { PATH: dir },
    spawnFn,
  });
  assert.equal(rows.find((row) => row.id === "claude")?.loggedIn, true);
  assert.equal(rows.find((row) => row.id === "codex")?.loggedIn, false);
  assert.equal(rows.find((row) => row.id === "antigravity")?.loggedIn, true);
  assert.equal(rows.find((row) => row.id === "cursor")?.installed, true);
  assert.deepEqual(calls, [
    "claude auth status",
    "codex login status",
    "agy login --status",
    "cursor-agent status",
  ]);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("monta o comando headless documentado de cada CLI", () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "clara-args-"));
  const claude = buildClaudeInvocation("oi", launch, work);
  assert.deepEqual(claude.args.slice(0, 6), [
    "-p",
    "oi",
    "--output-format",
    "stream-json",
    "--verbose",
    "--strict-mcp-config",
  ]);
  assert.equal(claude.args.includes("--mcp-config"), true);
  assert.equal(claude.args.includes("--tools"), true);
  assert.equal(fs.existsSync(path.join(work, "claude-mcp.json")), true);

  const codex = buildCodexInvocation("oi", launch, work);
  assert.equal(codex.args[0], "exec");
  assert.equal(codex.args.includes("--json"), true);
  assert.equal(codex.args.includes("--sandbox"), true);
  assert.equal(codex.args.includes("read-only"), true);
  assert.equal(
    codex.args.some((arg) =>
      arg.startsWith("mcp_servers.clara-finance.command="),
    ),
    true,
  );
  assert.equal(
    codex.args.includes(
      'mcp_servers.clara-finance.default_tools_approval_mode="approve"',
    ),
    true,
  );

  const agy = buildAntigravityInvocation("oi", launch, work);
  assert.equal(agy.binary, "agy");
  assert.equal(agy.args.includes("--no-server"), true);
  assert.equal(agy.args.includes("--dangerously-skip-permissions"), false);
  assert.deepEqual(agy.args.slice(-4), [
    "-p",
    "oi",
    "--output-format",
    "stream-json",
  ]);
  const settings = JSON.parse(agy.args[agy.args.indexOf("--settings") + 1]);
  assert.equal(settings.toolPermission, "strict");
  assert.equal(settings.permissions.deny.includes("command(*)"), true);
  assert.equal(
    settings.permissions.allow.includes("mcp(clara-finance/list_transactions)"),
    true,
  );
  const mcp = JSON.parse(
    fs.readFileSync(path.join(work, ".agents", "mcp_config.json"), "utf8"),
  );
  assert.deepEqual(mcp.mcpServers["clara-finance"].enabledTools, [
    ...CLARA_MCP_TOOLS,
  ]);
  assert.equal(
    mcp.mcpServers["clara-finance"].env.DATABASE_PATH,
    launch.env.DATABASE_PATH,
  );

  const cursor = buildCursorInvocation("oi", launch, work, "cursor-agent");
  assert.equal(cursor.args.includes("-p"), true);
  assert.equal(cursor.args.includes("stream-json"), true);
  assert.equal(cursor.args.includes("--approve-mcps"), true);
  assert.equal(cursor.args.includes("--trust"), true);
  assert.equal(cursor.args.includes("--workspace"), true);
  assert.equal(fs.existsSync(path.join(work, ".cursor", "mcp.json")), true);
  fs.rmSync(work, { recursive: true, force: true });
});

test("lê a saída em streaming de cada CLI", () => {
  assert.equal(
    parseCliLine(
      "claude",
      JSON.stringify({
        type: "assistant",
        message: { content: [{ type: "text", text: "Olá" }] },
      }),
    ),
    "Olá",
  );
  assert.equal(
    parseCliLine(
      "codex",
      JSON.stringify({
        type: "item.completed",
        item: { type: "agent_message", text: "Oi" },
      }),
    ),
    "Oi",
  );
  assert.equal(
    parseCliLine(
      "codex",
      JSON.stringify({
        type: "item.completed",
        item: {
          type: "agent_message",
          text: "Vou consultar.",
          phase: "commentary",
        },
      }),
    ),
    "",
  );
  assert.equal(
    parseCliLine(
      "codex",
      JSON.stringify({
        type: "item.completed",
        item: { type: "agent_message", text: "17", phase: "final_answer" },
      }),
    ),
    "17",
  );
  assert.equal(
    parseCliLine(
      "antigravity",
      JSON.stringify({
        event: "step_update",
        step_update: { step_type: "agent_response", text_delta: "Certo" },
      }),
    ),
    "Certo",
  );
  assert.equal(
    parseCliLine(
      "cursor",
      JSON.stringify({
        type: "assistant",
        message: { content: [{ type: "text", text: "Pronto" }] },
      }),
    ),
    "Pronto",
  );
});

test("adaptador de cada CLI lê o processo mockado", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clara-run-"));
  for (const name of ["claude", "codex", "agy", "cursor-agent"]) {
    const file = path.join(dir, name);
    fs.writeFileSync(file, "#!/bin/sh\n");
    fs.chmodSync(file, 0o755);
  }
  const previous = process.env.PATH;
  process.env.PATH = dir;
  const outputs: Record<string, string> = {
    claude: `${JSON.stringify({
      type: "assistant",
      message: { content: [{ type: "text", text: "Claude ok" }] },
    })}\n`,
    codex: `${JSON.stringify({
      type: "item.completed",
      item: { text: "Codex ok" },
    })}\n`,
    agy:
      [
        {
          event: "step_update",
          step_update: {
            step_type: "agent_response",
            text_delta: "Antigravity ",
          },
        },
        {
          event: "step_update",
          step_update: { step_type: "tool", text_delta: "não mostrar" },
        },
        {
          event: "step_update",
          step_update: { step_type: "agent_response", text_delta: "ok" },
        },
        {
          event: "result",
          result: { status: "SUCCESS", response: "Antigravity ok" },
        },
      ]
        .map((event) => JSON.stringify(event))
        .join("\n") + "\n",
    "cursor-agent": `${JSON.stringify({
      type: "assistant",
      message: { content: [{ type: "text", text: "Cursor ok" }] },
    })}\n`,
  };
  const spawnFn = ((file: string) =>
    fakeChild(outputs[path.basename(file)] || "")) as unknown as SpawnFn;
  try {
    assert.equal(
      await runProviderChat({
        provider: "claude",
        prompt: "oi",
        spawnFn,
        timeoutMs: 1000,
      }),
      "Claude ok",
    );
    assert.equal(
      await runProviderChat({
        provider: "codex",
        prompt: "oi",
        spawnFn,
        timeoutMs: 1000,
      }),
      "Codex ok",
    );
    assert.equal(
      await runProviderChat({
        provider: "antigravity",
        prompt: "oi",
        spawnFn,
        timeoutMs: 1000,
      }),
      "Antigravity ok",
    );
    assert.equal(
      await runProviderChat({
        provider: "cursor",
        prompt: "oi",
        spawnFn,
        timeoutMs: 1000,
      }),
      "Cursor ok",
    );
  } finally {
    process.env.PATH = previous;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("recusa binário fora da lista e respeita timeout", async () => {
  await assert.rejects(async () =>
    runCaptured("/bin/bash", ["-lc", "echo oi"], { timeoutMs: 200 }),
  );
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clara-timeout-"));
  const file = path.join(dir, "claude");
  fs.writeFileSync(file, "#!/bin/sh\n");
  fs.chmodSync(file, 0o755);
  const spawnFn = (() => {
    const child = new EventEmitter() as EventEmitter & {
      stdout: EventEmitter;
      stderr: EventEmitter;
      kill: () => void;
    };
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = () => {
      queueMicrotask(() => child.emit("close", null));
    };
    return child;
  }) as unknown as SpawnFn;
  const result = await runCaptured(file, ["auth", "status"], {
    timeoutMs: 30,
    spawnFn,
  });
  assert.equal(result.timedOut, true);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("MCP expõe escrita de lançamento e categoria, sem conta", () => {
  assert.equal(CLARA_MCP_TOOLS.includes("set_transaction_category"), true);
  assert.equal(CLARA_MCP_TOOLS.includes("create_category_rule"), true);
  assert.equal(CLARA_MCP_TOOLS.includes("set_transaction_kind"), true);
  assert.equal(CLARA_MCP_TOOLS.includes("mark_internal_transfer"), true);
  assert.equal(CLARA_MCP_TOOLS.includes("create_transaction"), true);
  assert.equal(CLARA_MCP_TOOLS.includes("update_transaction"), true);
  assert.equal(CLARA_MCP_TOOLS.includes("delete_transaction"), true);
  assert.equal(CLARA_MCP_TOOLS.includes("create_category"), true);
  assert.equal(CLARA_MCP_TOOLS.includes("update_category"), true);
  assert.equal(CLARA_MCP_TOOLS.includes("delete_category"), true);
  assert.equal(
    CLARA_MCP_TOOLS.some((name) => name.includes("account")),
    false,
  );
});

test("não confunde credenciais antigas com login do Antigravity", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clara-agy-login-"));
  const file = path.join(dir, "agy");
  fs.writeFileSync(file, "#!/bin/sh\n");
  fs.chmodSync(file, 0o755);
  try {
    const rows = await detectProviders({
      env: { PATH: dir },
      spawnFn: ((_, args) => {
        assert.deepEqual(args, ["login", "--status"]);
        return fakeChild("", 1);
      }) as SpawnFn,
    });
    const google = rows.find((row) => row.id === "antigravity");
    assert.equal(google?.installed, true);
    assert.equal(google?.loggedIn, false);
    assert.equal(google?.loginCommand, "agy login");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("Antigravity respeita resultado terminal e concatena deltas repetidos", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clara-agy-run-"));
  const file = path.join(dir, "agy");
  fs.writeFileSync(file, "#!/bin/sh\n");
  fs.chmodSync(file, 0o755);
  const previous = process.env.PATH;
  process.env.PATH = dir;
  try {
    const delta = {
      event: "step_update",
      step_update: { step_type: "agent_response", text_delta: "ha" },
    };
    const success = {
      event: "result",
      result: { status: "SUCCESS", response: "haha" },
    };
    const failure = {
      event: "result",
      result: { status: "ERROR", response: "" },
    };
    const run = (events: unknown[], code = 0) =>
      runProviderChat({
        provider: "antigravity",
        prompt: "demo",
        spawnFn: (() =>
          fakeChild(
            events.map((event) => JSON.stringify(event)).join("\n"),
            code,
          )) as unknown as SpawnFn,
        timeoutMs: 1000,
      });
    assert.equal(await run([delta, delta, success]), "haha");
    assert.equal(await run([success]), "haha");
    await assert.rejects(run([delta, failure]), /não concluiu/);
    await assert.rejects(run([delta, success], 1), /não concluiu/);
    await assert.rejects(run([delta]), /não concluiu/);
  } finally {
    process.env.PATH = previous;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

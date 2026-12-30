import test from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { claraMcpLaunch, buildAntigravityInvocation } from "../src/lib/ai-cli";

function startMcp() {
  const launch = claraMcpLaunch();
  const child = spawn(launch.command, launch.args, {
    cwd: launch.cwd,
    env: { ...process.env, ...launch.env },
    stdio: ["pipe", "pipe", "pipe"],
  });
  return child;
}

function readNdjson(
  child: ChildProcessWithoutNullStreams,
  timeoutMs = 8000,
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let buffer = "";
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("MCP não respondeu em JSON por linha."));
    }, timeoutMs);
    const onData = (chunk: Buffer | string) => {
      buffer += String(chunk);
      const newline = buffer.indexOf("\n");
      if (newline === -1) return;
      const line = buffer.slice(0, newline).trim();
      cleanup();
      try {
        resolve(JSON.parse(line) as Record<string, unknown>);
      } catch (error) {
        reject(error);
      }
    };
    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };
    const cleanup = () => {
      clearTimeout(timer);
      child.stdout.off("data", onData);
      child.off("error", onError);
    };
    child.stdout.on("data", onData);
    child.on("error", onError);
  });
}

function readContentLength(
  child: ChildProcessWithoutNullStreams,
  timeoutMs = 8000,
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let buffer = Buffer.alloc(0);
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("MCP não respondeu em Content-Length."));
    }, timeoutMs);
    const onData = (chunk: Buffer | string) => {
      buffer = Buffer.concat([buffer, Buffer.from(chunk)]);
      const headerEnd = buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) return;
      const header = buffer.subarray(0, headerEnd).toString("utf8");
      const match = /Content-Length:\s*(\d+)/i.exec(header);
      if (!match) return;
      const length = Number(match[1]);
      const start = headerEnd + 4;
      if (buffer.length < start + length) return;
      const body = buffer.subarray(start, start + length).toString("utf8");
      cleanup();
      try {
        resolve(JSON.parse(body) as Record<string, unknown>);
      } catch (error) {
        reject(error);
      }
    };
    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };
    const cleanup = () => {
      clearTimeout(timer);
      child.stdout.off("data", onData);
      child.off("error", onError);
    };
    child.stdout.on("data", onData);
    child.on("error", onError);
  });
}

test("MCP da conversa sobe com node --import tsx", () => {
  const launch = claraMcpLaunch();
  assert.deepEqual(launch.args.slice(0, 2), ["--import", "tsx"]);
  assert.equal(path.basename(launch.args[2] || ""), "clara-mcp.ts");
});

test("MCP responde initialize em JSON por linha", async () => {
  const child = startMcp();
  try {
    const pending = readNdjson(child);
    child.stdin.write(
      `${JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "codex-mcp-client", version: "0.180.0" },
        },
      })}\n`,
    );
    const reply = await pending;
    assert.equal(reply.id, 1);
    const result = reply.result as { protocolVersion?: string };
    assert.equal(result.protocolVersion, "2025-06-18");
  } finally {
    child.kill();
  }
});

test("MCP responde initialize em Content-Length", async () => {
  const child = startMcp();
  try {
    const pending = readContentLength(child);
    const body = JSON.stringify({
      jsonrpc: "2.0",
      id: 2,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "legacy-client", version: "0" },
      },
    });
    child.stdin.write(
      `Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`,
    );
    const reply = await pending;
    assert.equal(reply.id, 2);
    const result = reply.result as { protocolVersion?: string };
    assert.equal(result.protocolVersion, "2024-11-05");
  } finally {
    child.kill();
  }
});

test("configuração MCP do Antigravity lê demo e preserva confirmação de escrita", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "clara-agy-mcp-"));
  const launch = claraMcpLaunch();
  launch.env.DATABASE_PATH = path.join(directory, "fixture.sqlite");
  buildAntigravityInvocation("Teste de dados fictícios", launch, directory);
  const config = JSON.parse(
    fs.readFileSync(path.join(directory, ".agents", "mcp_config.json"), "utf8"),
  ).mcpServers["clara-finance"];
  const child = spawn(config.command, config.args, {
    cwd: config.cwd,
    env: { ...process.env, ...config.env },
    stdio: ["pipe", "pipe", "pipe"],
  });
  async function request(id: number, method: string, params: unknown) {
    const reply = readNdjson(child);
    child.stdin.write(
      JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n",
    );
    const result = await reply;
    assert.equal(result.id, id);
    assert.equal(result.error, undefined);
    return result.result as Record<string, unknown>;
  }
  try {
    await request(1, "initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "antigravity-fixture", version: "1" },
    });
    const list = await request(2, "tools/call", {
      name: "list_categories",
      arguments: { mode: "demo" },
    });
    const content = list.content as Array<{ type: string; text: string }>;
    assert.ok(Array.isArray(JSON.parse(content[0].text)));
    const blocked = await request(3, "tools/call", {
      name: "delete_transaction",
      arguments: { mode: "demo", id: "ficticio" },
    });
    const blockedContent = blocked.content as Array<{
      type: string;
      text: string;
    }>;
    assert.equal(JSON.parse(blockedContent[0].text).needsAuthorization, true);
  } finally {
    await new Promise<void>((resolve) => {
      if (child.exitCode !== null) return resolve();
      child.once("close", () => resolve());
      child.kill();
    });
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

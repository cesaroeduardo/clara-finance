import { db } from "../src/lib/db";
import {
  applyCategoryRules,
  createMappingRule,
  listCategories,
  listRules,
  listTransactions,
  setTransactionCategory,
} from "../src/lib/category-mapping";
import {
  claraDocResources,
  listClaraDocs,
  readClaraDoc,
  readClaraDocResource,
  searchClaraDocs,
} from "../src/lib/clara-docs";
import {
  CLARA_MCP_TOOLS,
  CLARA_MCP_WRITE_TOOLS,
} from "../src/lib/clara-mcp-tools";
import { resolveDatabasePath } from "../src/lib/database-path";

process.env.DATABASE_PATH = resolveDatabasePath();

type JsonRpc = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

type McpFraming = "ndjson" | "content-length";

const MCP_PROTOCOL_VERSIONS = new Set([
  "2024-11-05",
  "2025-03-26",
  "2025-06-18",
  "2025-11-25",
]);

let framing: McpFraming = "ndjson";

function toolAnnotations(name: string) {
  const write = (CLARA_MCP_WRITE_TOOLS as readonly string[]).includes(name);
  return {
    readOnlyHint: !write,
    destructiveHint: false,
    openWorldHint: false,
  };
}

const tools = [
  {
    name: "list_transactions",
    description:
      "Lista lançamentos locais. Pode filtrar por texto da descrição. Não apaga lançamentos.",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["personal", "demo"] },
        limit: { type: "number" },
        query: { type: "string" },
      },
    },
    annotations: toolAnnotations("list_transactions"),
  },
  {
    name: "list_categories",
    description:
      "Lista as categorias locais da Clara. Os dados ficam neste computador.",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["personal", "demo"] },
      },
    },
    annotations: toolAnnotations("list_categories"),
  },
  {
    name: "list_rules",
    description: "Lista as regras de classificação salvas no banco local.",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["personal", "demo"] },
      },
    },
    annotations: toolAnnotations("list_rules"),
  },
  {
    name: "list_uncategorized_transactions",
    description:
      "Lista lançamentos em Sem categoria. Não envia dados para a nuvem.",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["personal", "demo"] },
        limit: { type: "number" },
      },
    },
    annotations: toolAnnotations("list_uncategorized_transactions"),
  },
  {
    name: "apply_category_rules",
    description:
      "Aplica as regras atuais aos lançamentos ainda em Sem categoria e não editados à mão.",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["personal", "demo"] },
      },
    },
    annotations: toolAnnotations("apply_category_rules"),
  },
  {
    name: "set_transaction_category",
    description:
      "Define a categoria de um lançamento e marca a escolha como manual.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        category: { type: "string" },
        mode: { type: "string", enum: ["personal", "demo"] },
      },
      required: ["id", "category"],
    },
    annotations: toolAnnotations("set_transaction_category"),
  },
  {
    name: "create_category_rule",
    description:
      "Cria uma regra local e aplica as regras aos lançamentos sem categoria.",
    inputSchema: {
      type: "object",
      properties: {
        match: { type: "string" },
        category: { type: "string" },
        operator: { type: "string", enum: ["contains", "equals"] },
        priority: { type: "number" },
        mode: { type: "string", enum: ["personal", "demo"] },
      },
      required: ["match", "category"],
    },
    annotations: toolAnnotations("create_category_rule"),
  },
  {
    name: "list_docs",
    description:
      "Lista os documentos de regras de negócio e de orquestração da Clara.",
    inputSchema: { type: "object", properties: {} },
    annotations: toolAnnotations("list_docs"),
  },
  {
    name: "search_docs",
    description:
      "Busca um termo nos documentos locais da Clara. Não consulta o SQLite.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
      },
      required: ["query"],
    },
    annotations: toolAnnotations("search_docs"),
  },
  {
    name: "read_doc",
    description:
      "Lê um documento da base local. O caminho é relativo a docs/, por exemplo glossario.md.",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string" },
      },
      required: ["path"],
    },
    annotations: toolAnnotations("read_doc"),
  },
];

function negotiateProtocolVersion(requested: unknown) {
  if (typeof requested === "string" && MCP_PROTOCOL_VERSIONS.has(requested))
    return requested;
  return "2025-06-18";
}

function looksLikeContentLengthFrame(buf: Buffer) {
  const sample = buf.subarray(0, Math.min(buf.length, 64)).toString("utf8");
  return /^(?:\uFEFF)?\s*content-length:/i.test(sample);
}

function send(message: unknown) {
  const json = JSON.stringify(message);
  if (framing === "content-length") {
    const payload = Buffer.from(json, "utf8");
    process.stdout.write(`Content-Length: ${payload.length}\r\n\r\n`);
    process.stdout.write(payload);
    return;
  }
  process.stdout.write(`${json}\n`);
}

function result(id: JsonRpc["id"], value: unknown) {
  send({ jsonrpc: "2.0", id, result: value });
}

function fail(id: JsonRpc["id"], message: string) {
  send({
    jsonrpc: "2.0",
    id,
    error: { code: -32000, message },
  });
}

function textResult(value: unknown) {
  return {
    content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
  };
}

function callTool(name: string, args: Record<string, unknown>) {
  const database = db();
  const mode = typeof args.mode === "string" ? args.mode : undefined;
  if (!CLARA_MCP_TOOLS.includes(name as (typeof CLARA_MCP_TOOLS)[number]))
    throw new Error("Ferramenta desconhecida.");
  if (name === "list_transactions")
    return listTransactions(database, {
      mode,
      limit: typeof args.limit === "number" ? args.limit : undefined,
      query: typeof args.query === "string" ? args.query : undefined,
    });
  if (name === "list_categories") return listCategories(database, mode);
  if (name === "list_rules") return listRules(database, mode);
  if (name === "list_uncategorized_transactions")
    return listTransactions(database, {
      mode,
      limit: typeof args.limit === "number" ? args.limit : undefined,
      uncategorizedOnly: true,
    });
  if (name === "apply_category_rules")
    return applyCategoryRules(database, mode);
  if (name === "set_transaction_category")
    return setTransactionCategory(database, {
      id: String(args.id || ""),
      category: String(args.category || ""),
      mode,
    });
  if (name === "create_category_rule")
    return createMappingRule(database, {
      match: String(args.match || ""),
      category: String(args.category || ""),
      operator: args.operator === "equals" ? "equals" : "contains",
      priority: typeof args.priority === "number" ? args.priority : undefined,
      mode,
    });
  if (name === "list_docs") return listClaraDocs();
  if (name === "search_docs") return searchClaraDocs(String(args.query || ""));
  if (name === "read_doc") return readClaraDoc(String(args.path || ""));
  throw new Error("Ferramenta desconhecida.");
}

function handle(message: JsonRpc) {
  if (!message.method) return;
  if (message.method === "initialize") {
    result(message.id, {
      protocolVersion: negotiateProtocolVersion(message.params?.protocolVersion),
      capabilities: { tools: {}, resources: {} },
      serverInfo: { name: "clara-finance-local", version: "0.1.0" },
    });
    return;
  }
  if (message.method === "notifications/initialized") return;
  if (message.method === "tools/list") {
    result(message.id, { tools });
    return;
  }
  if (message.method === "resources/list") {
    result(message.id, { resources: claraDocResources() });
    return;
  }
  if (message.method === "resources/read") {
    const params = message.params || {};
    try {
      result(message.id, readClaraDocResource(String(params.uri || "")));
    } catch (error) {
      fail(
        message.id,
        error instanceof Error ? error.message : "Documento não encontrado.",
      );
    }
    return;
  }
  if (message.method === "tools/call") {
    const params = message.params || {};
    const name = String(params.name || "");
    const args =
      params.arguments && typeof params.arguments === "object"
        ? (params.arguments as Record<string, unknown>)
        : {};
    try {
      result(message.id, textResult(callTool(name, args)));
    } catch (error) {
      result(message.id, {
        isError: true,
        content: [
          {
            type: "text",
            text:
              error instanceof Error
                ? error.message
                : "Não foi possível concluir.",
          },
        ],
      });
    }
    return;
  }
  if (message.method === "ping") {
    result(message.id, {});
    return;
  }
  if (message.id !== undefined)
    fail(message.id, `Método não suportado: ${message.method}`);
}

let buffer = Buffer.alloc(0);
process.stdin.on("data", (chunk) => {
  buffer = Buffer.concat([buffer, chunk]);
  while (true) {
    if (looksLikeContentLengthFrame(buffer)) {
      const headerEnd = buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) return;
      const header = buffer.subarray(0, headerEnd).toString("utf8");
      const match = /Content-Length:\s*(\d+)/i.exec(header);
      if (!match) {
        buffer = buffer.subarray(headerEnd + 4);
        continue;
      }
      const length = Number(match[1]);
      const start = headerEnd + 4;
      if (buffer.length < start + length) return;
      const body = buffer.subarray(start, start + length).toString("utf8");
      buffer = buffer.subarray(start + length);
      framing = "content-length";
      try {
        handle(JSON.parse(body) as JsonRpc);
      } catch {
        fail(null, "JSON inválido.");
      }
      continue;
    }
    const newline = buffer.indexOf("\n");
    if (newline === -1) return;
    const line = buffer.subarray(0, newline).toString("utf8").trim();
    buffer = buffer.subarray(newline + 1);
    if (!line) continue;
    framing = "ndjson";
    try {
      handle(JSON.parse(line) as JsonRpc);
    } catch {
      fail(null, "JSON inválido.");
    }
  }
});

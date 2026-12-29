import fs from "node:fs";
import path from "node:path";

/** Arquivos da base de conhecimento. Caminhos relativos a docs/. */
export const CLARA_DOC_PATHS = [
  "README.md",
  "glossario.md",
  "mapeamento-categorias.md",
  "regras-de-negocio/contas-e-conexoes.md",
  "regras-de-negocio/importacao-e-sincronizacao.md",
  "regras-de-negocio/tipos-de-lancamento.md",
  "regras-de-negocio/categorias-e-regras.md",
  "regras-de-negocio/totais-orcamentos-graficos.md",
  "regras-de-negocio/modo-pessoal-e-demo.md",
  "regras-de-negocio/privacidade.md",
  "regras-de-negocio/perguntas-em-aberto.md",
  "ia/orquestracao.md",
  "ia/prompt-sistema.md",
] as const;

export type ClaraDocPath = (typeof CLARA_DOC_PATHS)[number];

export function claraDocsRoot(cwd = process.cwd()) {
  const candidates = [cwd, path.resolve(cwd, "..")];
  for (const dir of candidates) {
    const docs = path.join(dir, "docs", "README.md");
    if (fs.existsSync(docs)) return path.join(dir, "docs");
  }
  return path.join(cwd, "docs");
}

function titleOf(text: string, fallback: string) {
  const line = text.split(/\r?\n/).find((row) => row.startsWith("# "));
  return line ? line.slice(2).trim() : fallback;
}

function resolveDocPath(relative: string, root = claraDocsRoot()) {
  const clean = relative.replaceAll("\\", "/").replace(/^\/+/, "");
  if (!clean || clean.includes("..") || path.isAbsolute(relative))
    throw new Error("Caminho de documentação inválido.");
  if (!(CLARA_DOC_PATHS as readonly string[]).includes(clean))
    throw new Error("Documento não encontrado.");
  const file = path.resolve(root, clean);
  const base = path.resolve(root);
  if (file !== base && !file.startsWith(base + path.sep))
    throw new Error("Caminho de documentação inválido.");
  return { clean, file };
}

export function listClaraDocs(root = claraDocsRoot()) {
  return CLARA_DOC_PATHS.map((docPath) => {
    const text = fs.readFileSync(path.join(root, docPath), "utf8");
    return { path: docPath, title: titleOf(text, docPath) };
  });
}

export function readClaraDoc(relative: string, root = claraDocsRoot()) {
  const { clean, file } = resolveDocPath(relative, root);
  return { path: clean, text: fs.readFileSync(file, "utf8") };
}

export function searchClaraDocs(
  query: string,
  root = claraDocsRoot(),
  limit = 20,
) {
  const needle = query.trim().toLocaleLowerCase("pt-BR");
  if (!needle) throw new Error("Informe o texto da busca.");
  const hits: Array<{
    path: string;
    title: string;
    line: number;
    text: string;
  }> = [];
  for (const doc of listClaraDocs(root)) {
    const lines = fs
      .readFileSync(path.join(root, doc.path), "utf8")
      .split(/\r?\n/);
    for (const [index, line] of lines.entries()) {
      if (!line.toLocaleLowerCase("pt-BR").includes(needle)) continue;
      hits.push({
        path: doc.path,
        title: doc.title,
        line: index + 1,
        text: line.trim(),
      });
      if (hits.length >= limit) return hits;
    }
  }
  return hits;
}

export function readClaraSystemPrompt(root = claraDocsRoot()) {
  return readClaraDoc("ia/prompt-sistema.md", root).text.trim();
}

export function claraDocResources(root = claraDocsRoot()) {
  return listClaraDocs(root).map((doc) => ({
    uri: `clara://docs/${doc.path}`,
    name: doc.path,
    title: doc.title,
    mimeType: "text/markdown",
  }));
}

export function readClaraDocResource(uri: string, root = claraDocsRoot()) {
  const prefix = "clara://docs/";
  if (!uri.startsWith(prefix)) throw new Error("Recurso desconhecido.");
  const doc = readClaraDoc(uri.slice(prefix.length), root);
  return {
    contents: [
      {
        uri,
        mimeType: "text/markdown",
        text: doc.text,
      },
    ],
  };
}

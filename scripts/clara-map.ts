import { db } from "../src/lib/db";
import {
  applyCategoryRules,
  createMappingRule,
  listCategories,
  listRules,
  listUncategorizedTransactions,
  setTransactionCategory,
} from "../src/lib/category-mapping";
import { resolveDatabasePath } from "../src/lib/database-path";

function arg(name: string) {
  const index = process.argv.indexOf(name);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

function flag(name: string) {
  return process.argv.includes(name);
}

function print(value: unknown) {
  process.stdout.write(
    `${JSON.stringify(value, null, flag("--json") ? 0 : 2)}\n`,
  );
}

function usage() {
  return `Uso: npm run map -- <comando> [opções]

Comandos:
  categories                 Lista as categorias
  rules                      Lista as regras
  uncategorized              Lista lançamentos em Sem categoria
  apply-rules                Aplica as regras aos lançamentos sem categoria
  set-category               Define a categoria de um lançamento
  add-rule                   Cria uma regra e aplica aos sem categoria

Opções:
  --mode personal|demo       Padrão: personal
  --limit N                  Limite da lista (padrão 100)
  --id ID                    Lançamento
  --category NOME            Categoria
  --match TEXTO              Texto da regra
  --operator contains|equals Padrão: contains
  --priority N               Padrão: 100
  --json                     JSON em uma linha

O banco fica só neste computador. Nada é enviado para a nuvem.`;
}

process.env.DATABASE_PATH = resolveDatabasePath();

const command = process.argv[2];
if (!command || command === "help" || flag("--help")) {
  process.stdout.write(`${usage()}\n`);
  process.exit(command ? 0 : 1);
}

try {
  const database = db();
  const mode = arg("--mode");
  if (command === "categories") print(listCategories(database, mode));
  else if (command === "rules") print(listRules(database, mode));
  else if (command === "uncategorized")
    print(
      listUncategorizedTransactions(database, {
        mode,
        limit: arg("--limit") ? Number(arg("--limit")) : undefined,
      }),
    );
  else if (command === "apply-rules") print(applyCategoryRules(database, mode));
  else if (command === "set-category")
    print(
      setTransactionCategory(database, {
        id: arg("--id") || "",
        category: arg("--category") || "",
        mode,
      }),
    );
  else if (command === "add-rule")
    print(
      createMappingRule(database, {
        match: arg("--match") || "",
        category: arg("--category") || "",
        operator: arg("--operator") === "equals" ? "equals" : "contains",
        priority: arg("--priority") ? Number(arg("--priority")) : undefined,
        mode,
      }),
    );
  else {
    process.stderr.write(`${usage()}\n`);
    process.exit(1);
  }
} catch (error) {
  process.stderr.write(
    `${error instanceof Error ? error.message : "Não foi possível concluir."}\n`,
  );
  process.exit(1);
}

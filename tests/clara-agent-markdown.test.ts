import assert from "node:assert/strict";
import { test } from "node:test";
import {
  claraMarkdownMoneyItems,
  groupClaraMarkdown,
  looksLikeClaraMarkdown,
  parseClaraMarkdown,
} from "../src/lib/clara-agent-markdown";

const SAMPLE = `Claro, meu bem! A vó conferiu seus lançamentos de dezembro, até o dia 29.

### Como está seu dinheirinho

| Resumo | Valor |
|---|---|
| Entradas | R$ 14.402,24 |
| Despesas | R$ 8.226,39 |
| **Resultado positivo** | **R$ 6.175,85** |

### Onde você mais gastou

- Transferências registradas como despesas, R$ 3.600,00
- Contas da casa, R$ 1.922,08
- Alimentação, R$ 1.225,71

Mas é isso aí, a gente tem que comer bem.`;

test("plain replies stay plain", () => {
  assert.equal(looksLikeClaraMarkdown("Saldo indisponível."), false);
  assert.deepEqual(parseClaraMarkdown("Saldo indisponível."), [
    { type: "paragraph", text: "Saldo indisponível." },
  ]);
});

test("markdown tables and money lists become agentic cards", () => {
  assert.equal(looksLikeClaraMarkdown(SAMPLE), true);
  const sections = groupClaraMarkdown(SAMPLE);
  assert.equal(sections[0]?.type, "prose");
  assert.equal(sections[1]?.type, "card");
  assert.equal(sections[2]?.type, "card");
  assert.equal(sections[3]?.type, "prose");
  if (sections[1]?.type === "card") {
    assert.equal(sections[1].title, "Como está seu dinheirinho");
    assert.deepEqual(sections[1].table?.headers, ["Resumo", "Valor"]);
    assert.equal(sections[1].table?.rows.length, 3);
  }
  if (sections[2]?.type === "card") {
    assert.equal(sections[2].title, "Onde você mais gastou");
    assert.deepEqual(sections[2].items, [
      {
        label: "Transferências registradas como despesas",
        value: "R$ 3.600,00",
      },
      { label: "Contas da casa", value: "R$ 1.922,08" },
      { label: "Alimentação", value: "R$ 1.225,71" },
    ]);
  }
});

test("money list parser rejects mixed items", () => {
  assert.equal(
    claraMarkdownMoneyItems(["Alimentação, R$ 10,00", "sem valor"]),
    null,
  );
});

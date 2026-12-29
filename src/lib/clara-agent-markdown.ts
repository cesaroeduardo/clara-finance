export type ClaraMarkdownBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] };

const HEADING = /^(#{1,3})\s+(.+)$/;
const UL = /^[-*]\s+(.+)$/;
const OL = /^\d+\.\s+(.+)$/;
const TABLE_ROW = /^\s*\|.+\|\s*$/;
const TABLE_SEP = /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/;
const MONEY_AT_END =
  /^(.*?)(?:\s*[,:]\s*|\s+)((?:[+\-−])?\s*R\$\s*[\d.]+,\d{2})\s*$/;

export function looksLikeClaraMarkdown(text: string) {
  return (
    /(^|\n)#{1,3}\s+\S/.test(text) ||
    /(^|\n)\s*\|.+\|/.test(text) ||
    /(^|\n)\s*[-*]\s+\S/.test(text) ||
    /(^|\n)\s*\d+\.\s+\S/.test(text) ||
    /\*\*[^*]+\*\*/.test(text)
  );
}

function splitTableRow(line: string) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

export function stripClaraMarkdownMarks(text: string) {
  return text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1");
}

export function splitClaraMoneyItem(item: string) {
  const cleaned = stripClaraMarkdownMarks(item).trim();
  const match = cleaned.match(MONEY_AT_END);
  if (!match) return null;
  const label = match[1]?.replace(/[,:]\s*$/, "").trim();
  const value = match[2]?.replace(/\s+/g, " ").trim();
  if (!label || !value) return null;
  return { label, value };
}

export function claraMarkdownMoneyItems(items: string[]) {
  if (items.length === 0) return null;
  const rows = items.map(splitClaraMoneyItem);
  if (rows.some((row) => row == null)) return null;
  return rows as { label: string; value: string }[];
}

export function parseClaraMarkdown(text: string): ClaraMarkdownBlock[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ClaraMarkdownBlock[] = [];
  let index = 0;

  const pushParagraph = (chunk: string[]) => {
    const joined = chunk.join("\n").trim();
    if (joined) blocks.push({ type: "paragraph", text: joined });
  };

  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1].length as 1 | 2 | 3,
        text: heading[2].trim(),
      });
      index += 1;
      continue;
    }

    const next = lines[index + 1] ?? "";
    if (TABLE_ROW.test(line) && TABLE_SEP.test(next)) {
      const headers = splitTableRow(line);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && TABLE_ROW.test(lines[index] ?? "")) {
        rows.push(splitTableRow(lines[index] ?? ""));
        index += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    const unordered = line.match(UL);
    const ordered = line.match(OL);
    if (unordered || ordered) {
      const items: string[] = [];
      const orderedList = Boolean(ordered);
      while (index < lines.length) {
        const current = lines[index] ?? "";
        const item = orderedList ? current.match(OL) : current.match(UL);
        if (!item) break;
        items.push(item[1].trim());
        index += 1;
      }
      blocks.push({ type: "list", ordered: orderedList, items });
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length) {
      const current = lines[index] ?? "";
      if (!current.trim()) break;
      if (HEADING.test(current) || UL.test(current) || OL.test(current)) break;
      const following = lines[index + 1] ?? "";
      if (TABLE_ROW.test(current) && TABLE_SEP.test(following)) break;
      paragraph.push(current);
      index += 1;
    }
    pushParagraph(paragraph);
  }

  return blocks;
}

export type ClaraMarkdownSection =
  | { type: "prose"; blocks: ClaraMarkdownBlock[] }
  | {
      type: "card";
      title: string;
      table?: { headers: string[]; rows: string[][] };
      items?: { label: string; value: string }[];
    };

export function groupClaraMarkdown(text: string): ClaraMarkdownSection[] {
  const blocks = parseClaraMarkdown(text);
  const sections: ClaraMarkdownSection[] = [];
  let prose: ClaraMarkdownBlock[] = [];

  const flushProse = () => {
    if (prose.length === 0) return;
    sections.push({ type: "prose", blocks: prose });
    prose = [];
  };

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    const next = blocks[i + 1];
    if (block.type === "heading" && next?.type === "table") {
      flushProse();
      sections.push({
        type: "card",
        title: stripClaraMarkdownMarks(block.text),
        table: { headers: next.headers, rows: next.rows },
      });
      i += 1;
      continue;
    }
    if (block.type === "heading" && next?.type === "list") {
      const items = claraMarkdownMoneyItems(next.items);
      if (items) {
        flushProse();
        sections.push({
          type: "card",
          title: stripClaraMarkdownMarks(block.text),
          items,
        });
        i += 1;
        continue;
      }
    }
    if (block.type === "table") {
      flushProse();
      sections.push({
        type: "card",
        title: stripClaraMarkdownMarks(block.headers[0] || "Tabela"),
        table: { headers: block.headers, rows: block.rows },
      });
      continue;
    }
    if (block.type === "list") {
      const items = claraMarkdownMoneyItems(block.items);
      if (items) {
        flushProse();
        sections.push({
          type: "card",
          title: "Valores",
          items,
        });
        continue;
      }
    }
    prose.push(block);
  }

  flushProse();
  return sections;
}

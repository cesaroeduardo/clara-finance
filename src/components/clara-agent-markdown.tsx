"use client";

import { ChartBar } from "@/components/icons";
import { ClaraAgentRichCard } from "@/components/clara-agent-rich-card";
import {
  groupClaraMarkdown,
  type ClaraMarkdownBlock,
} from "@/lib/clara-agent-markdown";
import { cn } from "@/lib/utils";

type ClaraAgentMarkdownProps = {
  text: string;
  compact?: boolean;
};

function InlineMarkdown({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={index}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return <code key={index}>{part.slice(1, -1)}</code>;
        }
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
          return <em key={index}>{part.slice(1, -1)}</em>;
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

function ProseBlocks({
  blocks,
  compact,
}: {
  blocks: ClaraMarkdownBlock[];
  compact: boolean;
}) {
  return (
    <>
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          const Tag = block.level === 1 ? "h3" : "h4";
          return (
            <Tag
              key={index}
              className={cn(
                "clara-agent-md-heading",
                compact && "is-compact",
              )}
            >
              <InlineMarkdown text={block.text} />
            </Tag>
          );
        }
        if (block.type === "list") {
          const List = block.ordered ? "ol" : "ul";
          return (
            <List
              key={index}
              className={cn("clara-agent-md-list", compact && "is-compact")}
            >
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <InlineMarkdown text={item} />
                </li>
              ))}
            </List>
          );
        }
        if (block.type === "paragraph") {
          return (
            <p
              key={index}
              className={cn("clara-agent-turn-text", compact && "is-compact")}
            >
              <InlineMarkdown text={block.text} />
            </p>
          );
        }
        return null;
      })}
    </>
  );
}

function TableCard({
  title,
  headers,
  rows,
  compact,
}: {
  title: string;
  headers: string[];
  rows: string[][];
  compact: boolean;
}) {
  const twoColumns = headers.length === 2;
  return (
    <ClaraAgentRichCard compact={compact} icon={ChartBar} title={title}>
      {twoColumns ? (
        <div className="clara-agent-rich-list">
          <ul>
            {rows.map((row, index) => (
              <li key={`${row[0] ?? "row"}-${index}`}>
                <span>
                  <InlineMarkdown text={row[0] ?? ""} />
                </span>
                <strong>
                  <InlineMarkdown text={row[1] ?? ""} />
                </strong>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="clara-agent-md-table-wrap">
          <table className="clara-agent-md-table">
            <thead>
              <tr>
                {headers.map((header) => (
                  <th key={header}>
                    <InlineMarkdown text={header} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index}>
                  {headers.map((_, cellIndex) => (
                    <td key={cellIndex}>
                      <InlineMarkdown text={row[cellIndex] ?? ""} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ClaraAgentRichCard>
  );
}

function ItemsCard({
  title,
  items,
  compact,
}: {
  title: string;
  items: { label: string; value: string }[];
  compact: boolean;
}) {
  return (
    <ClaraAgentRichCard compact={compact} icon={ChartBar} title={title}>
      <div className="clara-agent-rich-list">
        <ul>
          {items.map((item) => (
            <li key={item.label}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </li>
          ))}
        </ul>
      </div>
    </ClaraAgentRichCard>
  );
}

export function ClaraAgentMarkdown({
  text,
  compact = false,
}: ClaraAgentMarkdownProps) {
  const sections = groupClaraMarkdown(text);
  if (sections.length === 0) {
    return <p className="clara-agent-turn-text">{text}</p>;
  }

  return (
    <div className={cn("clara-agent-md", compact && "is-compact")}>
      {sections.map((section, index) =>
        section.type === "card" ? (
          section.table ? (
            <TableCard
              key={index}
              title={section.title}
              headers={section.table.headers}
              rows={section.table.rows}
              compact={compact}
            />
          ) : (
            <ItemsCard
              key={index}
              title={section.title}
              items={section.items ?? []}
              compact={compact}
            />
          )
        ) : (
          <ProseBlocks
            key={index}
            blocks={section.blocks}
            compact={compact}
          />
        ),
      )}
    </div>
  );
}

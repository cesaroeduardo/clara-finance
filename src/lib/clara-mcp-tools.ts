/** Ferramentas MCP da Clara. Escrita limitada a categoria e regra. */
export const CLARA_MCP_TOOLS = [
  "list_transactions",
  "list_categories",
  "list_rules",
  "list_uncategorized_transactions",
  "apply_category_rules",
  "set_transaction_category",
  "create_category_rule",
  "list_docs",
  "search_docs",
  "read_doc",
] as const;

export const CLARA_MCP_WRITE_TOOLS = [
  "apply_category_rules",
  "set_transaction_category",
  "create_category_rule",
] as const;

export const CLARA_MCP_SERVER_NAME = "clara-finance";

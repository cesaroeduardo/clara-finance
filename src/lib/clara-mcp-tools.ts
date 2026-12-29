/** Ferramentas MCP da Clara. Escritas críticas pedem authorized=true. */
export const CLARA_MCP_TOOLS = [
  "list_transactions",
  "list_categories",
  "list_rules",
  "list_uncategorized_transactions",
  "apply_category_rules",
  "set_transaction_category",
  "create_category_rule",
  "create_transaction",
  "update_transaction",
  "delete_transaction",
  "set_transaction_kind",
  "mark_internal_transfer",
  "create_category",
  "update_category",
  "delete_category",
  "list_docs",
  "search_docs",
  "read_doc",
] as const;

export const CLARA_MCP_WRITE_TOOLS = [
  "apply_category_rules",
  "set_transaction_category",
  "create_category_rule",
  "create_transaction",
  "update_transaction",
  "delete_transaction",
  "set_transaction_kind",
  "mark_internal_transfer",
  "create_category",
  "update_category",
  "delete_category",
] as const;

export const CLARA_MCP_CRITICAL_TOOLS = [
  "apply_category_rules",
  "create_category_rule",
  "update_transaction",
  "delete_transaction",
  "set_transaction_kind",
  "mark_internal_transfer",
  "update_category",
  "delete_category",
] as const;

export const CLARA_MCP_SERVER_NAME = "clara-finance";

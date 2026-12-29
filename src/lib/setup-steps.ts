/**
 * Passos de mapeamento e de IA para a página de configuração inicial.
 *
 * O PR #10 (cursor/pluggy-passport-instructions-d1da) cria essa página em
 * Organização, com os passos em um array e o redirecionamento quando não há
 * contas. Este arquivo não redireciona. A página do PR #10 deve concatenar
 * `mappingAndAiSetupSteps` ao array dela. Ver docs/mapeamento-categorias.md.
 */
export type SetupStep = {
  id: string;
  title: string;
  paragraphs: readonly string[];
};

export const mappingAndAiSetupSteps = [
  {
    id: "categorias",
    title: "Categorias de despesa",
    paragraphs: [
      "A Clara organiza as despesas por categorias, como Alimentação, Transporte e Contas da casa. A visão geral soma o gasto de cada uma.",
      "Você pode criar categorias, mudar nome, cor e imagem. Sem categoria é a categoria padrão e não pode ser apagada.",
    ],
  },
  {
    id: "categoria-inicial",
    title: "De onde vem a categoria inicial",
    paragraphs: [
      "Na importação, a Clara lê a descrição do lançamento e aplica as regras em Categorias, Configuração. A regra ativa de menor prioridade que corresponder vence.",
      "Sem regra, a despesa fica em Sem categoria. A categoria enviada pelo banco não é usada. Já existem regras iniciais para nomes comuns, como uber, netflix e mercado.",
    ],
  },
  {
    id: "corrigir-regras",
    title: "Corrigir e criar regras",
    paragraphs: [
      "Para corrigir um lançamento, abra Lançamentos e edite a categoria. Essa escolha fica gravada e a próxima sincronização não a desfaz.",
      "Para repetir a correção, crie uma regra com um trecho da descrição, por exemplo o nome do estabelecimento. A regra pode valer se a descrição contém o texto ou se é igual a ele.",
    ],
  },
  {
    id: "regras-futuro-passado",
    title: "Regras no futuro e no passado",
    paragraphs: [
      "Regras novas valem na próxima importação para lançamentos novos e para os que ainda estão em Sem categoria.",
      "Classificações já feitas são mantidas. Para aplicar as regras agora aos lançamentos sem categoria, use o comando local de mapeamento ou peça isso à IA conectada.",
    ],
  },
  {
    id: "transferencias",
    title: "Transferências entre contas",
    paragraphs: [
      "Transferência entre contas suas, pagamento de fatura, aplicação e resgate não entram no total de despesas. A Clara marca esses movimentos como Transferência.",
      "Se um desses lançamentos aparecer como despesa, abra o lançamento e mude o tipo para Transferência.",
    ],
  },
  {
    id: "conectar-ia",
    title: "Conectar uma IA",
    paragraphs: [
      "A conversa e o assistente podem usar o plano da CLI já logada neste computador: Claude Code, Codex, Gemini ou Cursor.",
      "Escolha a CLI abaixo. Sem CLI, a Clara local continua respondendo neste computador. Também dá para cadastrar o MCP da Clara no Claude Desktop, no ChatGPT ou no Cursor.",
    ],
  },
] as const satisfies readonly SetupStep[];

export const MAPPING_SETUP_ANCHOR = "mapeamento-setup";

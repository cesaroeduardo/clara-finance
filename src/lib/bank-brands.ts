export type BankBrand = {
  id: string;
  name: string;
  aliases: readonly string[];
  compe?: readonly string[];
  ispb?: readonly string[];
  connectors?: readonly string[];
  color: string;
  colorAlt?: string;
  logo: string | null;
  /** Fundo claro no tile do logo, para marcas escuras ou transparentes. */
  logoTile?: "light" | "brand";
};

function brand(
  partial: BankBrand,
): BankBrand {
  return partial;
}

/** Registro local dos principais bancos e instituições do Brasil. */
export const BANK_BRANDS: readonly BankBrand[] = [
  brand({
    id: "nubank",
    name: "Nubank",
    aliases: [
      "nubank",
      "nu bank",
      "nu pagamentos",
      "nu financeira",
      "ultravioleta",
      "ultraviolet",
    ],
    compe: ["260"],
    ispb: ["18236120"],
    connectors: ["nubank", "nu pagamentos"],
    color: "#820ad1",
    colorAlt: "#5a1a8f",
    logo: "/institutions/nubank.svg",
    logoTile: "light",
  }),
  brand({
    id: "itau",
    name: "Itaú",
    aliases: [
      "itau",
      "itau unibanco",
      "itaú",
      "personnalite",
      "itaucard",
      "itau card",
    ],
    compe: ["341"],
    ispb: ["60701190", "60394079"],
    connectors: ["itau", "itaú"],
    color: "#ec7000",
    colorAlt: "#003399",
    logo: "/institutions/itau.svg",
    logoTile: "light",
  }),
  brand({
    id: "bradesco",
    name: "Bradesco",
    aliases: ["bradesco", "banco bradesco", "bradesco cartoes"],
    compe: ["237"],
    ispb: ["60746948"],
    connectors: ["bradesco"],
    color: "#cc092f",
    colorAlt: "#9d0b24",
    logo: "/institutions/bradesco.svg",
    logoTile: "light",
  }),
  brand({
    id: "bb",
    name: "Banco do Brasil",
    aliases: [
      "banco do brasil",
      "banco brasil",
      "ourocard",
      "bb",
    ],
    compe: ["001"],
    ispb: ["00000000"],
    connectors: ["banco do brasil", "bb"],
    color: "#fcfc30",
    colorAlt: "#003da5",
    logo: "/institutions/bb.svg",
    logoTile: "brand",
  }),
  brand({
    id: "caixa",
    name: "Caixa",
    aliases: [
      "caixa economica",
      "caixa economica federal",
      "caixa",
      "cef",
    ],
    compe: ["104"],
    ispb: ["00360305"],
    connectors: ["caixa", "caixa economica federal"],
    color: "#0070af",
    colorAlt: "#f39200",
    logo: "/institutions/caixa.svg",
    logoTile: "light",
  }),
  brand({
    id: "santander",
    name: "Santander",
    aliases: ["santander", "banco santander"],
    compe: ["033"],
    ispb: ["90400888"],
    connectors: ["santander"],
    color: "#ec0000",
    colorAlt: "#cc0000",
    logo: "/institutions/santander.svg",
    logoTile: "light",
  }),
  brand({
    id: "inter",
    name: "Inter",
    aliases: ["banco inter", "inter medium", "inter"],
    compe: ["077"],
    ispb: ["00416968"],
    connectors: ["inter", "banco inter"],
    color: "#ff7a00",
    colorAlt: "#ea7100",
    logo: "/institutions/inter.svg",
    logoTile: "brand",
  }),
  brand({
    id: "c6",
    name: "C6 Bank",
    aliases: ["c6 bank", "c6bank", "banco c6", "c6"],
    compe: ["336"],
    ispb: ["31872495"],
    connectors: ["c6 bank", "c6"],
    color: "#242424",
    colorAlt: "#121212",
    logo: "/institutions/c6.svg",
    logoTile: "light",
  }),
  brand({
    id: "btg",
    name: "BTG Pactual",
    aliases: ["btg pactual", "btgpactual", "banco btg", "btg"],
    compe: ["208"],
    ispb: ["30306294"],
    connectors: ["btg", "btg pactual"],
    color: "#195ab4",
    colorAlt: "#0d2b5c",
    logo: "/institutions/btg.svg",
    logoTile: "brand",
  }),
  brand({
    id: "xp",
    name: "XP",
    aliases: ["xp investimentos", "banco xp", "xp inc", "xp"],
    compe: ["102", "348"],
    ispb: ["02332886", "33264668"],
    connectors: ["xp", "xp investimentos"],
    color: "#111111",
    colorAlt: "#000000",
    logo: "/institutions/xp.svg",
    logoTile: "light",
  }),
  brand({
    id: "sicredi",
    name: "Sicredi",
    aliases: [
      "sicredi",
      "banco cooperativo sicredi",
      "sicredi cartoes",
      "cooperativa sicredi",
    ],
    compe: ["748"],
    ispb: ["01181521"],
    connectors: ["sicredi"],
    color: "#3fb449",
    colorAlt: "#146e37",
    logo: "/institutions/sicredi.svg",
    logoTile: "light",
  }),
  brand({
    id: "sicoob",
    name: "Sicoob",
    aliases: [
      "sicoob",
      "banco cooperativo sicoob",
      "bancoob",
      "cooperativa sicoob",
    ],
    compe: ["756"],
    ispb: ["02038232"],
    connectors: ["sicoob"],
    color: "#00ae9d",
    colorAlt: "#003641",
    logo: "/institutions/sicoob.svg",
    logoTile: "light",
  }),
  brand({
    id: "banrisul",
    name: "Banrisul",
    aliases: ["banrisul", "banco do estado do rio grande do sul"],
    compe: ["041"],
    ispb: ["92702067"],
    connectors: ["banrisul"],
    color: "#0c4da2",
    colorAlt: "#08356f",
    logo: "/institutions/banrisul.svg",
    logoTile: "light",
  }),
  brand({
    id: "mercadopago",
    name: "Mercado Pago",
    aliases: ["mercado pago", "mercadopago", "mercado livre"],
    compe: ["323"],
    ispb: ["10573521"],
    connectors: ["mercado pago", "mercadopago"],
    color: "#00bcff",
    colorAlt: "#0a0080",
    logo: "/institutions/mercadopago.svg",
    logoTile: "light",
  }),
  brand({
    id: "picpay",
    name: "PicPay",
    aliases: ["picpay", "pic pay"],
    compe: ["380", "079"],
    ispb: ["22896431", "09516419"],
    connectors: ["picpay"],
    color: "#21c25e",
    colorAlt: "#11a049",
    logo: "/institutions/picpay.svg",
    logoTile: "light",
  }),
  brand({
    id: "pagbank",
    name: "PagBank",
    aliases: ["pagbank", "pag bank", "pagseguro", "pag seguro"],
    compe: ["290"],
    ispb: ["08561701"],
    connectors: ["pagbank", "pagseguro"],
    color: "#42a936",
    colorAlt: "#1b6b32",
    logo: "/institutions/pagbank.svg",
    logoTile: "light",
  }),
  brand({
    id: "neon",
    name: "Neon",
    aliases: ["neon", "banco neon", "neon pagamentos"],
    compe: ["536", "426"],
    ispb: ["20855875", "11285104"],
    connectors: ["neon"],
    color: "#00d4ff",
    colorAlt: "#161c3e",
    logo: "/institutions/neon.svg",
    logoTile: "light",
  }),
  brand({
    id: "original",
    name: "Original",
    aliases: ["banco original", "original"],
    compe: ["212"],
    ispb: ["92894922"],
    connectors: ["original", "banco original"],
    color: "#00a868",
    colorAlt: "#007a4c",
    logo: "/institutions/original.svg",
    logoTile: "light",
  }),
  brand({
    id: "safra",
    name: "Safra",
    aliases: ["banco safra", "safra"],
    compe: ["422"],
    ispb: ["58160789"],
    connectors: ["safra"],
    color: "#1b1b3a",
    colorAlt: "#c3ac6c",
    logo: "/institutions/safra.svg",
    logoTile: "light",
  }),
  brand({
    id: "next",
    name: "Next",
    aliases: ["banco next", "next"],
    connectors: ["next"],
    color: "#1e3c3c",
    colorAlt: "#00ff5f",
    logo: "/institutions/next.svg",
    logoTile: "brand",
  }),
  brand({
    id: "willbank",
    name: "Will Bank",
    aliases: ["will bank", "willbank", "will financeira"],
    compe: ["280"],
    ispb: ["23862762"],
    connectors: ["will bank", "willbank"],
    color: "#ffd900",
    colorAlt: "#111111",
    logo: "/institutions/willbank.svg",
    logoTile: "brand",
  }),
  brand({
    id: "ailos",
    name: "Ailos",
    aliases: ["ailos", "cecred", "cooperativa ailos"],
    compe: ["085"],
    ispb: ["05463212"],
    connectors: ["ailos"],
    color: "#00a0df",
    colorAlt: "#e87722",
    logo: "/institutions/ailos.svg",
    logoTile: "light",
  }),
  brand({
    id: "unicred",
    name: "Unicred",
    aliases: ["unicred", "cooperativa unicred"],
    compe: ["136"],
    ispb: ["00315557"],
    connectors: ["unicred"],
    color: "#007a53",
    colorAlt: "#004d35",
    logo: "/institutions/unicred.svg",
    logoTile: "light",
  }),
  brand({
    id: "cresol",
    name: "Cresol",
    aliases: ["cresol", "cooperativa cresol"],
    compe: ["133"],
    ispb: ["10398952"],
    connectors: ["cresol"],
    color: "#f15a22",
    colorAlt: "#00a651",
    logo: "/institutions/cresol.svg",
    logoTile: "light",
  }),
  brand({
    id: "rico",
    name: "Rico",
    aliases: ["rico investimentos", "rico"],
    connectors: ["rico"],
    color: "#010042",
    colorAlt: "#ff6a00",
    logo: "/institutions/rico.svg",
    logoTile: "brand",
  }),
  brand({
    id: "clear",
    name: "Clear",
    aliases: ["clear corretora", "clear"],
    connectors: ["clear"],
    color: "#1a1aff",
    logo: "/institutions/clear.png",
    logoTile: "brand",
  }),
  brand({
    id: "modal",
    name: "Modal",
    aliases: ["banco modal", "modalmais", "modal"],
    compe: ["746"],
    connectors: ["modal"],
    color: "#1d1d1d",
    logo: null,
  }),
  brand({
    id: "agibank",
    name: "Agibank",
    aliases: ["agibank", "agi bank"],
    compe: ["121"],
    ispb: ["10664513"],
    connectors: ["agibank"],
    color: "#00a0e4",
    logo: "/institutions/agibank.svg",
    logoTile: "light",
  }),
  brand({
    id: "brb",
    name: "BRB",
    aliases: ["brb", "banco de brasilia", "banco de brasilia"],
    compe: ["070"],
    ispb: ["00000208"],
    connectors: ["brb"],
    color: "#003da5",
    logo: "/institutions/brb.svg",
    logoTile: "light",
  }),
  brand({
    id: "pan",
    name: "Banco Pan",
    aliases: ["banco pan", "panamericano", "pan"],
    compe: ["623"],
    ispb: ["59285411"],
    connectors: ["banco pan", "pan"],
    color: "#00a0df",
    colorAlt: "#414141",
    logo: "/institutions/pan.svg",
    logoTile: "light",
  }),
  brand({
    id: "daycoval",
    name: "Daycoval",
    aliases: ["daycoval", "banco daycoval"],
    compe: ["707"],
    ispb: ["62232889"],
    connectors: ["daycoval"],
    color: "#003366",
    logo: "/institutions/daycoval.svg",
    logoTile: "light",
  }),
  brand({
    id: "stone",
    name: "Stone",
    aliases: ["stone pagamentos", "stone"],
    compe: ["197"],
    ispb: ["16501555"],
    connectors: ["stone"],
    color: "#00a868",
    colorAlt: "#111111",
    logo: "/institutions/stone.svg",
    logoTile: "light",
  }),
  brand({
    id: "infinitepay",
    name: "InfinitePay",
    aliases: ["infinitepay", "infinite pay", "cloudwalk"],
    compe: ["542"],
    ispb: ["18189547"],
    connectors: ["infinitepay"],
    color: "#111111",
    logo: "/institutions/infinitepay.svg",
    logoTile: "light",
  }),
  brand({
    id: "asaas",
    name: "Asaas",
    aliases: ["asaas"],
    compe: ["461"],
    ispb: ["19540550"],
    connectors: ["asaas"],
    color: "#0030b9",
    logo: "/institutions/asaas.svg",
    logoTile: "light",
  }),
  brand({
    id: "cora",
    name: "Cora",
    aliases: ["cora", "banco cora", "cora scd"],
    compe: ["403"],
    ispb: ["37880206"],
    connectors: ["cora"],
    color: "#fe3e6d",
    logo: "/institutions/cora.svg",
    logoTile: "light",
  }),
  brand({
    id: "efi",
    name: "Efí",
    aliases: ["efi", "efi bank", "efibank", "gerencianet"],
    compe: ["364"],
    connectors: ["efi", "gerencianet"],
    color: "#f37021",
    logo: "/institutions/efi.svg",
    logoTile: "brand",
  }),
  brand({
    id: "wise",
    name: "Wise",
    aliases: ["wise", "transferwise", "wise brasil"],
    ispb: ["40571694"],
    connectors: ["wise"],
    color: "#9fe870",
    colorAlt: "#163300",
    logo: "/institutions/wise.svg",
    logoTile: "light",
  }),
  brand({
    id: "nomad",
    name: "Nomad",
    aliases: ["nomad"],
    connectors: ["nomad"],
    color: "#ffce04",
    colorAlt: "#111111",
    logo: "/institutions/nomad.svg",
    logoTile: "brand",
  }),
  brand({
    id: "avenue",
    name: "Avenue",
    aliases: ["avenue", "avenue securities"],
    compe: ["508"],
    ispb: ["61384004"],
    connectors: ["avenue"],
    color: "#111111",
    logo: "/institutions/avenue.svg",
    logoTile: "light",
  }),
];

const COOPERATIVE_IDS = new Set([
  "sicredi",
  "sicoob",
  "cresol",
  "ailos",
  "unicred",
]);

export function normalizeBankText(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function hasPhrase(haystack: string, phrase: string) {
  if (!phrase) return false;
  if (haystack === phrase) return true;
  return (` ${haystack} `).includes(` ${phrase} `);
}

type IndexedAlias = {
  brand: BankBrand;
  alias: string;
  cooperative: boolean;
};

const aliasIndex: IndexedAlias[] = BANK_BRANDS.flatMap((item) => {
  const aliases = new Set(
    [...item.aliases, item.name, ...(item.connectors || [])].map((alias) =>
      normalizeBankText(alias),
    ),
  );
  return [...aliases]
    .filter(Boolean)
    .map((alias) => ({
      brand: item,
      alias,
      cooperative: COOPERATIVE_IDS.has(item.id),
    }));
}).sort((a, b) => b.alias.length - a.alias.length);

const codeIndex = BANK_BRANDS.flatMap((item) => [
  ...(item.ispb || []).map((code) => ({ brand: item, code })),
  ...(item.compe || []).map((code) => ({
    brand: item,
    code: code.padStart(3, "0"),
  })),
]);

export function matchBankBrand(
  ...parts: Array<string | null | undefined>
): BankBrand | null {
  const text = normalizeBankText(parts.filter(Boolean).join(" "));
  if (!text) return null;

  const tokens = new Set(text.split(" "));
  const compeContext = /\b(banco|compe|codigo|ag|agencia)\b/.test(text);
  for (const entry of codeIndex) {
    if (entry.code.length === 8 && tokens.has(entry.code)) return entry.brand;
    if (
      entry.code.length === 3 &&
      tokens.has(entry.code) &&
      (compeContext || entry.code.startsWith("0"))
    )
      return entry.brand;
  }

  const cooperative = aliasIndex.find(
    (entry) => entry.cooperative && hasPhrase(text, entry.alias),
  );
  if (cooperative) return cooperative.brand;

  const match = aliasIndex.find((entry) => hasPhrase(text, entry.alias));
  return match?.brand ?? null;
}

export function bankBrandById(id: string) {
  return BANK_BRANDS.find((item) => item.id === id) ?? null;
}

export function bankLogoUrl(brand: BankBrand | null | undefined) {
  return brand?.logo ?? null;
}

export function bankMonogram(label: string) {
  const text = label.trim();
  if (!text) return "·";
  const parts = text.split(/\s+/).filter(Boolean);
  if (parts.length >= 2)
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  return text.slice(0, 2).toUpperCase();
}

export function contrastInk(hex: string) {
  const value = hex.replace("#", "");
  if (value.length !== 6) return "#111111";
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  const luma = (r * 299 + g * 587 + b * 114) / 1000;
  return luma > 160 ? "#111111" : "#ffffff";
}

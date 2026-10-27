export const SALES_LINKS = {
  storekey: "https://storekey.eu",
  mailcripty: "https://mailcripty.com",
  gemello: "https://gemellodigitale.io",
} as const;

export type SalesProduct = keyof typeof SALES_LINKS;
export interface SalesOffer { product: SalesProduct; label: string; pitch: string; link: string }

const MARKER = /\[\[VENDITA:([a-z]+)\|([^|\]]{1,60})\|([^\]]{1,400})\]\]\s*$/;

/** Removes the sales marker from the text; the link always comes from the fixed list, never from the AI. */
export function extractSalesOffer(text: string): { text: string; offer: SalesOffer | null } {
  const match = text.match(MARKER);
  const cleaned = text.replace(/\[\[VENDITA:[^\]]*\]?\]?\s*$/, "").trimEnd();
  if (!match || !(match[1] in SALES_LINKS)) return { text: cleaned, offer: null };
  const product = match[1] as SalesProduct;
  return { text: cleaned, offer: { product, label: match[2].trim(), pitch: match[3].trim(), link: SALES_LINKS[product] } };
}

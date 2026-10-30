import { z } from "zod";

export const cartProductSchema = z.object({
  id: z.string().min(1), name: z.string(), price: z.number().finite().nonnegative(),
  currency: z.string().default("EUR"), icon_url: z.string().nullable().optional(),
  billing_model: z.string().optional(), billing_interval: z.string().nullable().optional(),
});
export type CartProduct = z.infer<typeof cartProductSchema>;
export type ShoppingState = { cart: CartProduct[]; favorites: CartProduct[] };
export const emptyShoppingState = (): ShoppingState => ({ cart: [], favorites: [] });
export function readShoppingState(raw: string | null): ShoppingState {
  try {
    const parsed = z.object({ cart: z.array(cartProductSchema), favorites: z.array(cartProductSchema) }).parse(JSON.parse(raw ?? "{}"));
    return { cart: uniqueProducts(parsed.cart), favorites: uniqueProducts(parsed.favorites) };
  } catch { return emptyShoppingState(); }
}
export function uniqueProducts(products: CartProduct[]) {
  return [...new Map(products.map(p => [p.id, p])).values()];
}
export function addCartProduct(state: ShoppingState, product: CartProduct): ShoppingState {
  return { ...state, cart: uniqueProducts([...state.cart, product]) };
}
export function moveToFavorites(state: ShoppingState, product: CartProduct): ShoppingState {
  return { cart: state.cart.filter(p => p.id !== product.id), favorites: uniqueProducts([...state.favorites, product]) };
}
export function moveToCart(state: ShoppingState, product: CartProduct): ShoppingState {
  return { cart: uniqueProducts([...state.cart, product]), favorites: state.favorites.filter(p => p.id !== product.id) };
}
export function cartTotals(products: CartProduct[]) {
  return products.reduce<Record<string, number>>((totals, p) => {
    totals[p.currency] = (totals[p.currency] ?? 0) + Math.round(p.price * 100);
    return totals;
  }, {});
}
export function formatPrice(amount: number, currency = "EUR") {
  try { return new Intl.NumberFormat("it-IT", { style: "currency", currency }).format(amount); }
  catch { return `${amount.toFixed(2)} ${currency}`; }
}
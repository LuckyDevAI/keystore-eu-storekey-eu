import { describe, expect, it } from "vitest";
import { addCartProduct, cartTotals, emptyShoppingState, moveToCart, moveToFavorites, readShoppingState } from "./cart";
const product = { id: "license-test", name: "Licenza Software Test StoreKey", price: 15, currency: "EUR" };
describe("Carrello e Preferiti", () => {
  it("raccoglie i prodotti senza duplicare la stessa licenza", () => {
    const state = addCartProduct(addCartProduct(emptyShoppingState(), product), product);
    expect(state.cart).toHaveLength(1);
    expect(cartTotals(state.cart)).toEqual({ EUR: 1500 });
  });
  it("separa i prodotti da acquistare dai Preferiti da acquistare in futuro", () => {
    const state = moveToFavorites(addCartProduct(emptyShoppingState(), product), product);
    expect(state.cart).toEqual([]);
    expect(state.favorites.map(p => p.id)).toEqual(["license-test"]);
  });
  it("sposta un Preferito nel carrello", () => {
    const state = moveToCart({ cart: [], favorites: [product] }, product);
    expect(state.cart.map(p => p.id)).toEqual(["license-test"]);
    expect(state.favorites).toEqual([]);
  });
  it("conserva prodotti e Preferiti dopo un ricaricamento", () => {
    const state = { cart: [product], favorites: [{ ...product, id: "future" }] };
    expect(readShoppingState(JSON.stringify(state))).toEqual(state);
  });
  it("non include i Preferiti nel totale da acquistare", () => {
    const state = { cart: [product], favorites: [{ ...product, price: 30 }] };
    expect(cartTotals(state.cart)).toEqual({ EUR: 1500 });
  });
  it("recupera uno stato vuoto da dati corrotti", () => {
    expect(readShoppingState("invalid")).toEqual({ cart: [], favorites: [] });
  });
});
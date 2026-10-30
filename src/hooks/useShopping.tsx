import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { addCartProduct, emptyShoppingState, moveToCart, moveToFavorites, readShoppingState, uniqueProducts, type CartProduct, type ShoppingState } from "@/lib/cart";

function load(key: string) {
  try { return readShoppingState(localStorage.getItem(key)); } catch { return emptyShoppingState(); }
}
function useShoppingState() {
  const { user } = useAuth();
  const key = `storekey-shopping:${user?.id ?? "guest"}`;
  const [saved, setSaved] = useState(() => ({ key, value: load(key) }));
  const [open, setOpen] = useState(false);
  const currentKey = useRef(key);
  currentKey.current = key;
  const value = saved.key === key ? saved.value : load(key);
  const update = (fn: (state: ShoppingState) => ShoppingState) => setSaved(prev => {
    const next = fn(prev.key === key ? prev.value : load(key));
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { toast.error("Il browser non consente il salvataggio del carrello"); }
    return { key, value: next };
  });

  useEffect(() => {
    setSaved({ key, value: load(key) });
    let active = true;
    if (user) {
      supabase.from("wishlist_items").select("product_id, products(id, name, price, currency, icon_url, billing_model, billing_interval)").eq("user_id", user.id)
        .then(({ data }) => {
          if (!active || currentKey.current !== key) return;
          const historical = (data ?? []).flatMap(row => row.products ? [row.products as CartProduct] : []);
          update(state => ({ ...state, favorites: uniqueProducts([...historical, ...state.favorites]) }));
        });
    }
    const storageChanged = (event: StorageEvent) => { if (event.key === key) setSaved({ key, value: load(key) }); };
    window.addEventListener("storage", storageChanged);
    return () => { active = false; window.removeEventListener("storage", storageChanged); };
  }, [key, user?.id]);

  const saveFavorite = async (product: CartProduct, adding: boolean) => {
    if (!user || product.id.startsWith("demo-")) return;
    const result = adding
      ? await supabase.from("wishlist_items").upsert({ user_id: user.id, product_id: product.id }, { onConflict: "user_id,product_id" })
      : await supabase.from("wishlist_items").delete().eq("user_id", user.id).eq("product_id", product.id);
    if (result.error) toast.error("Preferito salvato sul browser; sincronizzazione account non riuscita");
  };
  return {
    ...value, open, setOpen,
    add: (product: CartProduct) => { update(s => addCartProduct(s, product)); toast.success("Aggiunto al carrello"); },
    remove: (id: string) => update(s => ({ ...s, cart: s.cart.filter(p => p.id !== id) })),
    toggleFavorite: (product: CartProduct) => {
      const adding = !value.favorites.some(p => p.id === product.id);
      update(s => ({ ...s, favorites: adding ? uniqueProducts([...s.favorites, product]) : s.favorites.filter(p => p.id !== product.id) }));
      void saveFavorite(product, adding);
    },
    saveForLater: (product: CartProduct) => { update(s => moveToFavorites(s, product)); void saveFavorite(product, true); },
    moveToCart: (product: CartProduct) => { update(s => moveToCart(s, product)); void saveFavorite(product, false); },
  };
}
const ShoppingContext = createContext<ReturnType<typeof useShoppingState> | null>(null);
export function ShoppingProvider({ children }: { children: ReactNode }) {
  const shopping = useShoppingState();
  return <ShoppingContext.Provider value={shopping}>{children}</ShoppingContext.Provider>;
}
export function useShopping() {
  const value = useContext(ShoppingContext);
  if (!value) throw new Error("ShoppingProvider mancante");
  return value;
}
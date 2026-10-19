import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export function useWishlist() {
  const { user } = useAuth();
  const [ids, setIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    if (!user) { setIds(new Set()); return; }
    const { data } = await supabase.from("wishlist_items").select("product_id").eq("user_id", user.id);
    setIds(new Set((data ?? []).map((r) => r.product_id)));
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const toggle = async (productId: string) => {
    if (!user) { toast.error("Accedi per salvare nella lista desideri"); return; }
    if (ids.has(productId)) {
      const { error } = await supabase.from("wishlist_items").delete().eq("user_id", user.id).eq("product_id", productId);
      if (error) return toast.error("Operazione non riuscita");
      setIds((s) => { const n = new Set(s); n.delete(productId); return n; });
    } else {
      const { error } = await supabase.from("wishlist_items").insert({ user_id: user.id, product_id: productId });
      if (error) return toast.error("Operazione non riuscita");
      setIds((s) => new Set(s).add(productId));
      toast.success("Aggiunto alla lista desideri");
    }
  };

  return { ids, toggle, reload: load };
}

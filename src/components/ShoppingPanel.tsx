import { useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Loader2, Package, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useShopping } from "@/hooks/useShopping";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { billingSuffix } from "@/lib/billing";
import { DIGITAL_WAIVER_LABEL } from "@/lib/refund";
import { cartTotals, formatPrice, type CartProduct } from "@/lib/cart";

export default function ShoppingPanel() {
  const shopping = useShopping();
  const { user } = useAuth();
  const [selected, setSelected] = useState<CartProduct | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const pay = async () => {
    if (!selected || !accepted || !user || busy) return;
    const popup = window.open("", "_blank");
    if (popup) popup.opener = null;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", { body: { product_id: selected.id, digital_waiver: true } });
      if (error) {
        const detail = await error.context?.json?.().catch(() => null);
        throw new Error(detail?.error ?? "Impossibile aprire il pagamento");
      }
      if (!data?.checkout_url) throw new Error(data?.error ?? "Pagamento non disponibile");
      const url = new URL(data.checkout_url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com") throw new Error("Indirizzo di pagamento non valido");
      setCheckoutUrl(url.href);
      if (popup && !popup.closed) popup.location.href = url.href;
    } catch (error) {
      popup?.close();
      toast.error(error instanceof Error ? error.message : "Pagamento non disponibile");
    } finally { setBusy(false); }
  };
  const row = (product: CartProduct, favorite: boolean) => <li key={product.id} className="border-b border-border py-4 last:border-0">
    <div className="flex items-start gap-3">
      {product.icon_url ? <img src={product.icon_url} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover" /> : <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-muted"><Package className="h-5 w-5 text-primary" /></div>}
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold">{product.name}</p>
        <p className="mt-1 text-sm">{formatPrice(product.price, product.currency)}<span className="text-xs text-muted-foreground">{billingSuffix(product)}</span></p>
        {product.id.startsWith("demo-") && <p className="text-xs text-muted-foreground">Prodotto dimostrativo · non acquistabile</p>}
      </div>
      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" title={favorite ? "Rimuovi dai Preferiti" : "Rimuovi dal carrello"} aria-label={`${favorite ? "Rimuovi dai Preferiti" : "Rimuovi dal carrello"}: ${product.name}`} onClick={() => {
        if (selected?.id === product.id) { setSelected(null); setCheckoutUrl(null); }
        favorite ? shopping.toggleFavorite(product) : shopping.remove(product.id);
      }}><Trash2 className="h-4 w-4" /></Button>
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      {favorite ? <Button size="sm" variant="outline" onClick={() => shopping.moveToCart(product)}><ShoppingCart className="mr-1.5 h-4 w-4" />+ Aggiungi al Carrello</Button> : <>
        <Button size="sm" disabled={product.id.startsWith("demo-") || busy} onClick={() => { setSelected(product); setAccepted(false); setCheckoutUrl(null); }}>Acquista</Button>
        <Button size="sm" variant="ghost" onClick={() => { shopping.saveForLater(product); if (selected?.id === product.id) setSelected(null); }}><Heart className="mr-1.5 h-4 w-4" />Salva nei Preferiti</Button>
      </>}
    </div>
  </li>;
  return <Sheet open={shopping.open} onOpenChange={open => { shopping.setOpen(open); if (!open) { setSelected(null); setCheckoutUrl(null); } }}>
    <SheetContent className="notranslate flex h-dvh w-full flex-col overflow-hidden p-0 sm:max-w-lg" translate="no">
      <SheetHeader className="border-b border-border px-6 py-5 text-left">
        <SheetTitle className="flex items-center gap-2"><ShoppingCart className="h-5 w-5" />Carrello <span className="text-sm font-normal text-muted-foreground">({shopping.cart.length})</span></SheetTitle>
        <SheetDescription>Prodotti da acquistare</SheetDescription>
      </SheetHeader>
      <div className="flex-1 overflow-y-auto px-6 pb-8">
        {shopping.cart.length ? <><ul>{shopping.cart.map(p => row(p, false))}</ul><div className="flex flex-wrap justify-between gap-2 border-t border-border py-4 font-semibold"><span>Totale</span><div>{Object.entries(cartTotals(shopping.cart)).map(([currency, cents]) => <p key={currency}>{formatPrice(cents / 100, currency)}</p>)}</div></div><p className="text-xs text-muted-foreground">Pagamento separato per ogni articolo. Gli abbonamenti si rinnovano secondo la periodicità indicata.</p></> : <div className="py-8 text-center text-sm text-muted-foreground"><ShoppingCart className="mx-auto mb-3 h-8 w-8" /><p>Il carrello è vuoto</p><Button asChild variant="link" onClick={() => shopping.setOpen(false)}><Link to="/store">Vai allo Store</Link></Button></div>}
        {selected && <section className="mt-5 border-y border-border py-5">
          <h3 className="text-sm font-semibold">Conferma acquisto: {selected.name}</h3>
          {!user ? <Button asChild className="mt-3" onClick={() => shopping.setOpen(false)}><Link to="/login?redirect=%2Fstore">Accedi per acquistare</Link></Button> : <>
            <label className="my-4 flex cursor-pointer items-start gap-3 text-xs leading-relaxed"><Checkbox checked={accepted} disabled={busy} onCheckedChange={v => setAccepted(v === true)} /><span>{DIGITAL_WAIVER_LABEL}</span></label>
            {checkoutUrl ? <Button asChild><a href={checkoutUrl} target="_blank" rel="noopener noreferrer">Apri pagamento Stripe</a></Button> : <Button disabled={!accepted || busy} onClick={pay}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Vai al pagamento · {formatPrice(selected.price, selected.currency)}</Button>}
          </>}
        </section>}
        <section className="mt-8 border-t-2 border-border pt-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Heart className="h-5 w-5 text-destructive" />Preferiti <span className="text-sm font-normal text-muted-foreground">({shopping.favorites.length})</span></h2>
          {shopping.favorites.length ? <ul>{shopping.favorites.map(p => row(p, true))}</ul> : <p className="py-6 text-sm text-muted-foreground">Nessun prodotto nei Preferiti</p>}
        </section>
      </div>
    </SheetContent>
  </Sheet>;
}
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useShopping } from "@/hooks/useShopping";

export default function CartButton() {
  const { cart, setOpen } = useShopping();
  return <Button variant="ghost" size="icon" className="relative shrink-0 notranslate" translate="no" title="Carrello e Preferiti" aria-label={`Carrello, ${cart.length} articoli`} onClick={() => setOpen(true)}>
    <ShoppingCart className="h-5 w-5" />
    {cart.length > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">{cart.length}</span>}
  </Button>;
}
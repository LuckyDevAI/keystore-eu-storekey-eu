import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MessageResponse } from "@/components/ai-elements/message";
import { extractSalesOffer, type SalesOffer } from "@/lib/sales-card";

export function SalesOfferCard({ offer }: { offer: SalesOffer }) {
  return (
    <div className="mt-3 animate-in fade-in slide-in-from-bottom-2 duration-500 rounded-xl bg-gradient-to-r from-primary to-accent p-px">
      <div className="rounded-xl bg-card p-4 text-card-foreground">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">💡 Opportunità per te</p>
        <p className="mt-2 text-sm">{offer.pitch}</p>
        <Button asChild className="mt-3">
          <a href={offer.link} target="_blank" rel="noopener noreferrer">{offer.label}<ExternalLink /></a>
        </Button>
      </div>
    </div>
  );
}

export function AssistantText({ text }: { text: string }) {
  const { text: clean, offer } = extractSalesOffer(text);
  return <>
    <MessageResponse>{clean}</MessageResponse>
    {offer && <SalesOfferCard offer={offer} />}
  </>;
}

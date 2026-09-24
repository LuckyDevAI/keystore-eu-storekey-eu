import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import LegalPageLayout from "@/components/LegalPageLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";

const schema = z.object({
  name: z.string().trim().min(2, "Nome troppo corto").max(100),
  email: z.string().trim().email("Email non valida").max(255),
  subject: z.string().trim().min(3, "Oggetto troppo corto").max(150),
  message: z.string().trim().min(10, "Messaggio troppo corto").max(4000),
});

export default function InfoPage() {
  const [f, setF] = useState({ name: "", email: "", subject: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = schema.safeParse(f);
    if (!p.success) {
      const fe: Record<string, string> = {};
      p.error.issues.forEach((i) => (fe[String(i.path[0])] = i.message));
      setErrors(fe);
      return;
    }
    setErrors({});
    setSaving(true);
    const { error } = await supabase.from("contact_messages").insert(p.data as { name: string; email: string; subject: string; message: string });
    setSaving(false);
    if (error) return toast.error("Invio non riuscito, riprova.");
    toast.success("Messaggio inviato: ti risponderemo da info@mailcripty.com.");
    setF({ name: "", email: "", subject: "", message: "" });
  };

  const field = (k: keyof typeof f, el: React.ReactNode) => (
    <div>{el}{errors[k] && <p className="text-xs text-destructive mt-1">{errors[k]}</p>}</div>
  );

  return (
    <LegalPageLayout
      title="Informazioni — StoreKey.eu"
      description="Richiedi informazioni generali su StoreKey.eu: prodotti, venditori, collaborazioni."
      path="/info"
      heading="Informazioni"
      intro="Per domande generali su StoreKey.eu scrivici con il modulo: rispondiamo da info@mailcripty.com. Per problemi su un acquisto usa l'assistente o il supporto."
    >
      <form onSubmit={submit} className="not-prose space-y-3 rounded-lg border border-border/60 p-5">
        {field("name", <Input placeholder="Nome" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />)}
        {field("email", <Input type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />)}
        {field("subject", <Input placeholder="Oggetto" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />)}
        {field("message", <Textarea rows={5} placeholder="Messaggio" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />)}
        <Button type="submit" disabled={saving}>{saving ? "Invio..." : "Invia"}</Button>
      </form>
    </LegalPageLayout>
  );
}

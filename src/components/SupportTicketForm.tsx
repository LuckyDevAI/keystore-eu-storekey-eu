import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

const ticketSchema = z.object({
  contact_email: z.string().email("Inserisci un'email valida"),
  category: z.string().min(1),
  subject: z.string().trim().min(4, "Oggetto troppo corto").max(120, "Oggetto troppo lungo"),
  message: z.string().trim().min(20, "Descrivi il problema in almeno 20 caratteri").max(4000),
});

const CATEGORIES = [
  { value: "licenza", label: "Licenza non ricevuta o non funzionante" },
  { value: "rimborso", label: "Richiesta di rimborso" },
  { value: "pagamento", label: "Problema di pagamento" },
  { value: "venditore", label: "Account venditore" },
  { value: "generale", label: "Altro" },
];

const STATUS_LABEL: Record<string, string> = {
  open: "Aperto",
  in_progress: "In lavorazione",
  resolved: "Risolto",
  closed: "Chiuso",
};

export default function SupportTicketForm() {
  const { user } = useAuth();
  const [contactEmail, setContactEmail] = useState("");
  const [category, setCategory] = useState("licenza");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [tickets, setTickets] = useState<Tables<"support_tickets">[]>([]);
  const [messages, setMessages] = useState<Record<string, Tables<"support_ticket_messages">[]>>({});

  useEffect(() => {
    if (user?.email) setContactEmail(user.email);
  }, [user?.email]);

  const loadTickets = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("support_tickets")
      .select("*")
      .order("created_at", { ascending: false });
    setTickets(data ?? []);

    const { data: msgs } = await supabase
      .from("support_ticket_messages")
      .select("*")
      .order("created_at", { ascending: true });
    const grouped: Record<string, Tables<"support_ticket_messages">[]> = {};
    for (const m of msgs ?? []) {
      grouped[m.ticket_id] = [...(grouped[m.ticket_id] ?? []), m];
    }
    setMessages(grouped);
  };

  useEffect(() => {
    loadTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const parsed = ticketSchema.safeParse({
      contact_email: contactEmail,
      category,
      subject,
      message,
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fieldErrors[String(issue.path[0])] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});

    // Limite anti-abuso: massimo 3 ticket aperti contemporaneamente.
    const openTickets = tickets.filter((t) => t.status === "open").length;
    if (openTickets >= 3) {
      toast.error("Hai già 3 richieste aperte. Attendi una risposta prima di aprirne altre.");
      return;
    }

    setSaving(true);
    const { error } = await supabase.from("support_tickets").insert({
      user_id: user.id,
      contact_email: parsed.data.contact_email,
      category: parsed.data.category,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });
    setSaving(false);

    if (error) {
      toast.error("Invio non riuscito. Riprova tra poco.");
      return;
    }
    toast.success("Richiesta inviata: riceverai una risposta all'email indicata.");
    setSubject("");
    setMessage("");
    loadTickets();
  };

  if (!user) {
    return (
      <div className="not-prose rounded-lg border border-border/60 p-5">
        <p className="text-sm text-muted-foreground mb-4">
          Accedi per aprire una richiesta di assistenza tracciabile e seguirne lo stato.
        </p>
        <Link to="/login">
          <Button size="sm">Accedi</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="not-prose space-y-6">
      <form onSubmit={submit} className="space-y-3 rounded-lg border border-border/60 p-5">
        <div>
          <Input
            type="email"
            placeholder="Email di contatto"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
          />
          {errors.contact_email && (
            <p className="text-xs text-destructive mt-1">{errors.contact_email}</p>
          )}
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger>
            <SelectValue placeholder="Tipo di richiesta" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div>
          <Input
            placeholder="Oggetto"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          {errors.subject && <p className="text-xs text-destructive mt-1">{errors.subject}</p>}
        </div>
        <div>
          <Textarea
            placeholder="Descrivi il problema: prodotto, data dell'acquisto e cosa è accaduto."
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          {errors.message && <p className="text-xs text-destructive mt-1">{errors.message}</p>}
        </div>
        <Button type="submit" disabled={saving}>
          {saving ? "Invio..." : "Invia richiesta"}
        </Button>
      </form>

      {tickets.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">Le tue richieste</p>
          {tickets.map((ticket) => (
            <div key={ticket.id} className="rounded-md border border-border/60 p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{ticket.subject}</p>
                  <p className="text-xs text-muted-foreground">
                    #{ticket.id.slice(0, 8)} ·{" "}
                    {new Date(ticket.created_at).toLocaleDateString("it-IT")}
                  </p>
                </div>
                <Badge variant={ticket.status === "open" ? "secondary" : "outline"}>
                  {STATUS_LABEL[ticket.status] ?? ticket.status}
                </Badge>
              </div>
              {(messages[ticket.id] ?? []).length > 0 && (
                <div className="mt-3 space-y-2 border-l-2 border-border pl-3">
                  {(messages[ticket.id] ?? []).map((m) => (
                    <div key={m.id}>
                      <p className="text-xs text-muted-foreground">
                        {m.author_id === ticket.user_id ? "Tu" : "Assistenza StoreKey.eu"} ·{" "}
                        {new Date(m.created_at).toLocaleString("it-IT")}
                      </p>
                      <p className="text-sm whitespace-pre-wrap">{m.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

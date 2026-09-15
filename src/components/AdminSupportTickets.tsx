import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, LifeBuoy, RefreshCw, Send } from "lucide-react";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

type Ticket = Tables<"support_tickets">;
type Message = Tables<"support_ticket_messages">;

const STATUS_LABEL: Record<string, string> = {
  open: "Aperto",
  in_progress: "In lavorazione",
  resolved: "Risolto",
  closed: "Chiuso",
};

const CATEGORY_LABEL: Record<string, string> = {
  licenza: "Licenza",
  rimborso: "Rimborso",
  pagamento: "Pagamento",
  venditore: "Venditore",
  generale: "Altro",
};

const AdminSupportTickets = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [filter, setFilter] = useState<string>("attivi");

  const load = async () => {
    setLoading(true);
    const [{ data: t }, { data: m }] = await Promise.all([
      supabase.from("support_tickets").select("*").order("created_at", { ascending: false }),
      supabase
        .from("support_ticket_messages")
        .select("*")
        .order("created_at", { ascending: true }),
    ]);
    setTickets(t ?? []);
    const grouped: Record<string, Message[]> = {};
    for (const msg of m ?? []) {
      grouped[msg.ticket_id] = [...(grouped[msg.ticket_id] ?? []), msg];
    }
    setMessages(grouped);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (ticket: Ticket, status: string) => {
    const { error } = await supabase
      .from("support_tickets")
      .update({ status })
      .eq("id", ticket.id);
    if (error) {
      toast.error("Aggiornamento non riuscito.");
      return;
    }
    setTickets((prev) => prev.map((t) => (t.id === ticket.id ? { ...t, status } : t)));
    toast.success(`Richiesta segnata come "${STATUS_LABEL[status] ?? status}".`);
  };

  const sendReply = async (ticket: Ticket) => {
    if (!user || reply.trim().length < 2) return;
    setSending(true);
    const { error } = await supabase.from("support_ticket_messages").insert({
      ticket_id: ticket.id,
      author_id: user.id,
      body: reply.trim(),
    });
    setSending(false);
    if (error) {
      toast.error("Invio della risposta non riuscito.");
      return;
    }
    setReply("");
    if (ticket.status === "open") await updateStatus(ticket, "in_progress");
    toast.success("Risposta inviata al cliente.");
    load();
  };

  const visible = tickets.filter((t) =>
    filter === "tutti" ? true : filter === "attivi" ? t.status === "open" || t.status === "in_progress" : t.status === filter
  );

  const openCount = tickets.filter((t) => t.status === "open").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <LifeBuoy className="h-4 w-4" /> Richieste di assistenza
          </h2>
          <p className="text-sm text-muted-foreground">
            {openCount === 0
              ? "Nessuna richiesta in attesa di prima risposta."
              : `${openCount} richieste in attesa di prima risposta.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-[170px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="attivi">Da gestire</SelectItem>
              <SelectItem value="open">Aperti</SelectItem>
              <SelectItem value="in_progress">In lavorazione</SelectItem>
              <SelectItem value="resolved">Risolti</SelectItem>
              <SelectItem value="closed">Chiusi</SelectItem>
              <SelectItem value="tutti">Tutti</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Aggiorna
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
          Caricamento…
        </div>
      ) : visible.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          Nessuna richiesta in questo elenco.
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((ticket) => {
            const thread = messages[ticket.id] ?? [];
            const isOpen = selected === ticket.id;
            return (
              <Card key={ticket.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle className="text-base">{ticket.subject}</CardTitle>
                      <CardDescription>
                        Pratica #{ticket.id.slice(0, 8)} ·{" "}
                        {new Date(ticket.created_at).toLocaleString("it-IT")} · {ticket.contact_email}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        {CATEGORY_LABEL[ticket.category] ?? ticket.category}
                      </Badge>
                      <Badge variant={ticket.status === "open" ? "destructive" : "secondary"}>
                        {STATUS_LABEL[ticket.status] ?? ticket.status}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                    {ticket.message}
                  </p>

                  {thread.length > 0 && (
                    <div className="space-y-2 border-l-2 border-border pl-3">
                      {thread.map((m) => (
                        <div key={m.id}>
                          <p className="text-xs text-muted-foreground">
                            {m.author_id === ticket.user_id ? "Cliente" : "Assistenza"} ·{" "}
                            {new Date(m.created_at).toLocaleString("it-IT")}
                          </p>
                          <p className="whitespace-pre-wrap text-sm">{m.body}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {isOpen ? (
                    <div className="space-y-3">
                      <Textarea
                        rows={4}
                        placeholder="Scrivi la risposta al cliente…"
                        value={reply}
                        onChange={(e) => setReply(e.target.value)}
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => sendReply(ticket)}
                          disabled={sending || reply.trim().length < 2}
                        >
                          <Send className="mr-1.5 h-3.5 w-3.5" />
                          Invia risposta
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateStatus(ticket, "resolved")}
                        >
                          Segna risolto
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => updateStatus(ticket, "closed")}
                        >
                          Chiudi
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelected(null);
                            setReply("");
                          }}
                        >
                          Annulla
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelected(ticket.id);
                        setReply("");
                      }}
                    >
                      Rispondi
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminSupportTickets;

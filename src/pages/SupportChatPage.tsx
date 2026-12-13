import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { LifeBuoy, Trash2 } from "lucide-react";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { NO_REFUND_DELETION_EN, NO_REFUND_DELETION_IT } from "@/lib/consent";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import logo from "@/assets/logo-round.png";

function ChatWindow({ initial, token }: { initial: UIMessage[]; token: string }) {
  const [input, setInput] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/support-chat`,
        headers: { Authorization: `Bearer ${token}` },
      }),
    [token],
  );
  const { messages, sendMessage, status, setMessages } = useChat({
    id: "support",
    messages: initial,
    transport,
    onError: (e) => setErr(e.message || "Errore dell'assistente"),
  });
  const busy = status === "submitted" || status === "streaming";

  const reset = async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    await supabase.from("support_chat_messages").delete().eq("user_id", u.user.id);
    setMessages([]);
  };

  return (
    <div className="flex flex-col h-[70vh] rounded-lg border border-border/60">
      <Conversation className="flex-1">
        <ConversationContent>
          {messages.length === 0 && (
            <div className="text-center text-muted-foreground py-10">
              <img src={logo} alt="StoreKey.eu" className="h-14 w-14 mx-auto mb-3" />
              <p>Ciao! Chiedimi di licenze, rimborsi, pagamenti o del tuo account venditore.</p>
            </div>
          )}
          {messages.map((m) => (
            <Message key={m.id} from={m.role}>
              <MessageContent>
                {m.parts.map((p, i) =>
                  p.type === "text" ? (
                    m.role === "assistant" ? <MessageResponse key={i}>{p.text}</MessageResponse> : <span key={i}>{p.text}</span>
                  ) : null,
                )}
              </MessageContent>
            </Message>
          ))}
          {status === "submitted" && <Shimmer>Sto pensando...</Shimmer>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      {err && <p className="px-4 text-sm text-destructive">{err}</p>}
      <div className="p-3 border-t border-border/60">
        <PromptInput
          onSubmit={(msg) => {
            const text = (msg.text ?? input).trim();
            if (!text || busy) return;
            setErr(null);
            sendMessage({ text });
            setInput("");
          }}
        >
          <PromptInputTextarea autoFocus value={input} onChange={(e) => setInput(e.target.value)} placeholder="Scrivi la tua domanda..." />
          <PromptInputFooter className="justify-between">
            <Button type="button" variant="ghost" size="sm" onClick={reset} disabled={busy || messages.length === 0}>
              <Trash2 className="h-4 w-4 mr-1" /> Nuova conversazione
            </Button>
            <PromptInputSubmit status={status} disabled={busy || !input.trim()} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}

export default function SupportChatPage() {
  const { session } = useAuth();
  const [initial, setInitial] = useState<UIMessage[] | null>(null);

  useEffect(() => {
    if (!session) return;
    supabase
      .from("support_chat_messages")
      .select("message")
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (error) console.error(error.message);
        setInitial((data ?? []).map((r) => r.message as unknown as UIMessage));
      });
  }, [session]);

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Seo title="Assistente clienti | StoreKey.eu" description="Assistente automatico StoreKey.eu per licenze, rimborsi e pagamenti." path="/assistente" noindex />
      <h1 className="text-3xl font-bold mb-2">Assistente clienti</h1>
      <p className="text-muted-foreground mb-6">
        Risposte immediate alle domande più comuni. Se l'assistente non risolve, apri una{" "}
        <Link to="/supporto" className="text-primary underline">richiesta al nostro staff</Link>.
      </p>
      {!session ? (
        <p>Accedi per usare l'assistente. <Link to="/login" className="text-primary underline">Accedi</Link></p>
      ) : initial === null ? (
        <Shimmer>Caricamento...</Shimmer>
      ) : (
        <ChatWindow initial={initial} token={session.access_token} />
      )}
      <section className="mt-8 rounded-xl border border-border/60 bg-card p-5 text-sm space-y-2">
        <h2 className="font-semibold">Domande frequenti · FAQ</h2>
        <p className="font-medium">Se elimino l'account ho diritto a un rimborso? · If I delete my account, do I get a refund?</p>
        <p className="text-muted-foreground">{NO_REFUND_DELETION_IT}</p>
        <p className="text-muted-foreground italic">{NO_REFUND_DELETION_EN}</p>
      </section>
      <div className="mt-4 text-sm">
        <Link to="/supporto"><Button variant="outline" size="sm"><LifeBuoy className="h-4 w-4 mr-1" />Non risolto? Contatta il supporto</Button></Link>
      </div>
    </div>
  );
}

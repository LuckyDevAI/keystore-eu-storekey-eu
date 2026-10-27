import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { supabase } from "@/integrations/supabase/client";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { AssistantText } from "@/components/SalesOfferCard";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import logo from "@/assets/logo-round.png";

export default function AgentChatWindow({ threadId, initial, onSaved }: {
  threadId: string; initial: UIMessage[]; onSaved: () => void;
}) {
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const transport = useMemo(() => new DefaultChatTransport({
    api: `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agent-router`,
    body: { threadId },
    headers: async () => {
      const { data } = await supabase.auth.getSession();
      return { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${data.session?.access_token ?? ""}` };
    },
  }), [threadId]);
  const { messages, sendMessage, status, stop } = useChat({
    id: threadId, messages: initial, transport,
    onError: (e) => {
      let message = e.message;
      try { message = JSON.parse(message).error ?? message; } catch { /* Stream errors are already plain text. */ }
      setError(message);
      textarea.current?.focus();
    },
    onFinish: () => { onSaved(); textarea.current?.focus(); },
  });
  const busy = status === "submitted" || status === "streaming";
  useEffect(() => {
    if (!busy && (!document.activeElement || document.activeElement === document.body || document.activeElement === textarea.current)) textarea.current?.focus();
  }, [busy, threadId]);

  return <div className="flex h-[65dvh] min-h-[420px] min-w-0 flex-col">
    <Conversation>
      <ConversationContent className="px-4 sm:px-8">
        {messages.length === 0 && <div className="my-auto flex flex-col items-center gap-4 py-12 text-center">
          <img src={logo} alt="StoreKey.eu" className="h-16 w-16" />
          <h2 className="text-2xl font-semibold">Agente Qwen</h2>
          <p className="text-sm text-muted-foreground">StoreKey · Gemello · MailCripty</p>
        </div>}
        {messages.map((message) => <Message key={message.id} from={message.role}>
          <MessageContent className={message.role === "user" ? "group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground" : "w-full"}>
            {message.parts.map((part, i) => part.type === "text" ?
              message.role === "assistant" ? <AssistantText key={i} text={part.text} /> :
                <p key={i} className="whitespace-pre-wrap break-words">{part.text}</p> : null)}
          </MessageContent>
        </Message>)}
        {status === "submitted" && <Shimmer>L’agente sta scrivendo…</Shimmer>}
      </ConversationContent>
      <ConversationScrollButton aria-label="Ultimo messaggio" />
    </Conversation>
    {error && <p role="alert" className="px-4 py-2 text-sm text-destructive">{error}</p>}
    <div className="border-t border-border p-4 sm:px-8">
      <PromptInput onSubmit={({ text }) => {
        if (busy || !text.trim()) return;
        setError(null); setInput("");
        void sendMessage({ text }); textarea.current?.focus();
      }}>
        <PromptInputTextarea ref={textarea} autoFocus value={input} onChange={(e) => setInput(e.target.value)}
          maxLength={20000} placeholder="Scrivi all'Agente Capo…" aria-label="Messaggio all'Agente Capo" />
        <PromptInputFooter className="justify-end">
          <PromptInputSubmit status={status} onStop={() => { void stop(); textarea.current?.focus(); }}
            disabled={!busy && !input.trim()} aria-label={busy ? "Interrompi risposta" : "Invia messaggio"} title={busy ? "Interrompi risposta" : "Invia messaggio"} />
        </PromptInputFooter>
      </PromptInput>
    </div>
  </div>;
}
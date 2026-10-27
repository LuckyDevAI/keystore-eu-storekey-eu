import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { UIMessage } from "ai";
import { ArrowLeft, MessageSquare, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Shimmer } from "@/components/ai-elements/shimmer";
import AgentChatWindow from "@/components/AgentChatWindow";
import Seo from "@/components/Seo";
import Logo from "@/components/Logo";

type Thread = { id: string; title: string; updated_at: string };
export default function AgentsPage() {
  const { user } = useAuth();
  const { threadId } = useParams();
  const navigate = useNavigate();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [initial, setInitial] = useState<{ id: string; messages: UIMessage[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadThreads = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase.from("agent_threads").select("id,title,updated_at")
      .eq("user_id", user.id).order("updated_at", { ascending: false });
    if (error) { setError("Impossibile caricare le conversazioni."); return; }
    setThreads(data ?? []); setLoading(false);
  }, [user]);
  useEffect(() => { void loadThreads(); }, [loadThreads]);
  useEffect(() => {
    if (!threadId && threads.length > 0) navigate(`/agenti/${threads[0].id}`, { replace: true });
  }, [navigate, threadId, threads]);
  useEffect(() => {
    if (!threadId || !user) return;
    let cancelled = false;
    setInitial(null); setError(null);
    void (async () => {
      const { data: thread, error: threadError } = await supabase.from("agent_threads").select("id")
        .eq("id", threadId).eq("user_id", user.id).maybeSingle();
      if (cancelled) return;
      if (threadError || !thread) { setError("Conversazione non disponibile."); return; }
      const { data, error } = await supabase.from("agent_messages").select("message")
        .eq("thread_id", threadId).eq("user_id", user.id).order("created_at", { ascending: true });
      if (cancelled) return;
      if (error) { setError("Impossibile caricare i messaggi."); return; }
      setInitial({ id: threadId, messages: (data ?? []).map((r) => r.message as unknown as UIMessage) });
    })();
    return () => { cancelled = true; };
  }, [threadId, user]);
  const createThread = async () => {
    if (!user || creating) return;
    setCreating(true);
    const { data, error } = await supabase.from("agent_threads").insert({ user_id: user.id }).select("id").single();
    setCreating(false);
    if (error || !data) { toast.error("Impossibile creare la conversazione."); return; }
    await loadThreads(); navigate(`/agenti/${data.id}`);
  };
  const removeThread = async (id: string) => {
    if (!user || !window.confirm("Eliminare questa conversazione e i suoi messaggi?")) return;
    const { error } = await supabase.from("agent_threads").delete().eq("id", id).eq("user_id", user.id);
    if (error) { toast.error("Impossibile eliminare la conversazione."); return; }
    if (id === threadId) navigate("/agenti", { replace: true });
    await loadThreads();
  };
  return <div className="bg-background text-foreground">
    <Seo title="Agenti AI | StoreKey.eu" description="Conversazioni riservate con Qwen per StoreKey, Gemello e MailCripty." path="/agenti" noindex />
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Logo />
        <Button asChild variant="ghost" size="sm"><Link to="/account"><ArrowLeft className="mr-2 h-4 w-4" />Il mio account</Link></Button>
      </div>
    </header>
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Agenti AI</h1>
        <span className="text-sm font-medium text-primary dark:text-accent">Qwen · StoreKey.eu</span>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="min-w-0 md:border-r md:border-border md:pr-4">
          <Button className="w-full" onClick={() => void createThread()} disabled={creating}><Plus className="mr-2 h-4 w-4" />Nuova conversazione</Button>
          <nav aria-label="Conversazioni" className="mt-4 max-h-40 space-y-1 overflow-y-auto md:max-h-[60dvh]">
            {threads.map((thread) => <div key={thread.id} className="flex min-w-0 items-center gap-1">
              <Button asChild variant={thread.id === threadId ? "secondary" : "ghost"} className="min-w-0 flex-1 justify-start">
                <Link to={`/agenti/${thread.id}`}><MessageSquare className="mr-2 h-4 w-4 shrink-0" /><span className="truncate">{thread.title}</span></Link>
              </Button>
              <Button variant="ghost" size="icon-sm" title="Elimina conversazione" aria-label={`Elimina ${thread.title}`} onClick={() => void removeThread(thread.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>)}
          </nav>
        </aside>
        <section className="min-w-0" aria-label="Chat Qwen">
          {error ? <p role="alert" className="text-destructive">{error}</p> : loading ? <Shimmer>Caricamento…</Shimmer> :
            threadId ? initial?.id === threadId ? <AgentChatWindow key={threadId} threadId={threadId} initial={initial.messages} onSaved={() => void loadThreads()} /> :
              <Shimmer>Caricamento conversazione…</Shimmer> : <div className="flex min-h-64 items-center justify-center">
                <Button variant="outline" onClick={() => void createThread()} disabled={creating}><Plus className="mr-2 h-4 w-4" />Prima conversazione</Button>
              </div>}
        </section>
      </div>
    </main>
  </div>;
}
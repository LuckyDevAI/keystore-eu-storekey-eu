import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { NO_REFUND_DELETION_EN, NO_REFUND_DELETION_IT } from "@/lib/consent";

export default function DeleteAccountCard() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const del = async () => {
    setBusy(true);
    const { error } = await supabase.functions.invoke("delete-account", { body: { confirm: "ELIMINA" } });
    setBusy(false);
    if (error) { toast.error("Eliminazione non riuscita. Riprova o apri una richiesta di supporto."); return; }
    await signOut().catch(() => {});
    toast.success("Account eliminato.");
    navigate("/");
  };

  return (
    <Card className="border-destructive/40 md:col-span-2">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2 text-destructive"><Trash2 className="h-4 w-4" />Elimina account · Delete account</CardTitle>
        <CardDescription>
          Disattivare il rinnovo di un abbonamento è diverso: lo fai da «Le mie licenze» e mantieni l'account. Qui elimini definitivamente account, sessioni e dati personali.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog>
          <AlertDialogTrigger asChild><Button variant="destructive">Elimina il mio account</Button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Eliminazione definitiva · Permanent deletion</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-2 text-sm">
                  <p>{NO_REFUND_DELETION_IT}</p>
                  <p className="italic">{NO_REFUND_DELETION_EN}</p>
                  <p>Le ricevute degli acquisti restano conservate in forma anonima per gli obblighi fiscali. Scrivi <b>ELIMINA</b> per confermare.</p>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="ELIMINA" aria-label="Conferma eliminazione" />
            <AlertDialogFooter>
              <AlertDialogCancel>Annulla</AlertDialogCancel>
              <Button variant="destructive" disabled={confirm !== "ELIMINA" || busy} onClick={del}>Elimina definitivamente</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}

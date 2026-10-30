import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const ALLOWED_EXTENSIONS = [
  ".apk", ".aab", ".ipa", ".xapk", ".appbundle",
  ".dmg", ".pkg", ".app",
  ".msi", ".exe", ".appx", ".msix",
  ".deb", ".rpm", ".snap", ".flatpak", ".AppImage",
  ".zip", ".tar.gz", ".7z",
];

const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB

export type ScanStatus = "idle" | "uploading" | "scanning" | "clean" | "malware_detected" | "error";

export interface ScanResult {
  scanId: string;
  isMalware: boolean;
  threatName: string | null;
  fileHash: string;
  internalChecks: { name: string; passed: boolean; details: string }[];
}

export function useFileUpload() {
  const [status, setStatus] = useState<ScanStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  const validateFile = (file: File): string | null => {
    if (file.size > MAX_FILE_SIZE) return `File troppo grande (max ${MAX_FILE_SIZE / 1024 / 1024}MB)`;
    if (file.size === 0) return "Il file è vuoto";

    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return `Estensione ${ext} non consentita. Formati accettati: ${ALLOWED_EXTENSIONS.join(", ")}`;
    }
    return null;
  };

  const uploadAndScan = async (file: File, productId: string, userId: string): Promise<ScanResult | null> => {
    const validationError = validateFile(file);
    if (validationError) {
      toast.error(validationError);
      return null;
    }

    try {
      // 1. Upload file to storage
      setStatus("uploading");
      setProgress(20);

      const filePath = `${userId}/${productId}/${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("product-files")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        throw new Error(`Upload fallito: ${uploadError.message}`);
      }

      setProgress(40);

      // 2. Create scan record
      const { data: scanData, error: scanInsertError } = await supabase
        .from("malware_scans")
        .insert({
          file_path: filePath,
          file_name: file.name,
          file_size: file.size,
          product_id: productId,
          uploaded_by: userId,
          scan_status: "scanning",
        })
        .select("id")
        .single();

      if (scanInsertError || !scanData) {
        throw new Error(`Errore creazione scansione: ${scanInsertError?.message}`);
      }

      setStatus("scanning");
      setProgress(60);

      // 3. Invoke scan function
      const { data: result, error: scanError } = await supabase.functions.invoke("scan-file", {
        body: {
          scan_id: scanData.id,
          file_path: filePath,
          file_name: file.name,
          file_size: file.size,
          product_id: productId,
        },
      });

      if (scanError) {
        throw new Error(`Scansione fallita: ${scanError.message}`);
      }

      setProgress(100);

      const scanResult: ScanResult = {
        scanId: scanData.id,
        isMalware: result.is_malware,
        threatName: result.threat_name,
        fileHash: result.file_hash,
        internalChecks: result.internal_checks,
      };

      setScanResult(scanResult);

      if (result.is_malware) {
        setStatus("malware_detected");
        toast.error(`⚠️ MALWARE RILEVATO: ${result.threat_name}. Il tuo account è stato bloccato.`);
      } else if (result.review_status === "blocked_incoherent") {
        setStatus("error");
        toast.error(`Caricamento bloccato: ${result.coherence_reason}. Lo staff è stato avvisato.`);
      } else {
        setStatus("clean");
        // Nome file e stato di revisione sono salvati dal controllo sul server.
        toast.success(result.review_status === "manual_review"
          ? "✅ Nessuna minaccia trovata. Il file sarà controllato dallo staff prima della pubblicazione."
          : "✅ File scansionato e pulito!");
      }

      return scanResult;
    } catch (err: unknown) {
      setStatus("error");
      const msg = err instanceof Error ? err.message : "Errore sconosciuto";
      toast.error(msg);
      return null;
    }
  };

  const reset = () => {
    setStatus("idle");
    setProgress(0);
    setScanResult(null);
  };

  return { status, progress, scanResult, uploadAndScan, reset, validateFile };
}

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Dangerous file signatures (magic bytes)
const DANGEROUS_SIGNATURES: { name: string; bytes: number[] }[] = [
  { name: "ELF executable", bytes: [0x7f, 0x45, 0x4c, 0x46] },
  { name: "Windows PE", bytes: [0x4d, 0x5a] },
  { name: "Shell script", bytes: [0x23, 0x21] }, // #!
  { name: "Java class", bytes: [0xca, 0xfe, 0xba, 0xbe] },
];

// Suspicious file extensions
const SUSPICIOUS_EXTENSIONS = [
  ".exe", ".bat", ".cmd", ".com", ".scr", ".pif", ".vbs", ".vbe",
  ".js", ".jse", ".wsf", ".wsh", ".ps1", ".msi", ".dll", ".sys",
  ".cpl", ".inf", ".reg", ".rgs", ".lnk", ".tmp",
];

// Max file size: 500MB
const MAX_FILE_SIZE = 500 * 1024 * 1024;

// Allowed extensions for apps
const ALLOWED_EXTENSIONS = [
  ".apk", ".aab", ".ipa", ".xapk", ".appbundle",
  ".dmg", ".pkg", ".app",
  ".msi", ".exe", ".appx", ".msix",
  ".deb", ".rpm", ".snap", ".flatpak", ".AppImage",
  ".zip", ".tar.gz", ".7z",
];

interface ScanResult {
  passed: boolean;
  checks: { name: string; passed: boolean; details: string }[];
}

function internalScan(fileName: string, fileSize: number, fileBytes: Uint8Array): ScanResult {
  const checks: { name: string; passed: boolean; details: string }[] = [];

  // Check file size
  const sizeOk = fileSize <= MAX_FILE_SIZE && fileSize > 0;
  checks.push({
    name: "file_size",
    passed: sizeOk,
    details: sizeOk ? `File size ${(fileSize / 1024 / 1024).toFixed(2)}MB within limits` : `File size ${(fileSize / 1024 / 1024).toFixed(2)}MB exceeds limit or is empty`,
  });

  // Check extension
  const ext = "." + fileName.split(".").pop()?.toLowerCase();
  const extAllowed = ALLOWED_EXTENSIONS.includes(ext);
  checks.push({
    name: "file_extension",
    passed: extAllowed,
    details: extAllowed ? `Extension ${ext} is allowed` : `Extension ${ext} is not in allowed list`,
  });

  // Check for double extensions (common malware trick)
  const parts = fileName.split(".");
  let hasDoubleExt = false;
  if (parts.length > 2) {
    const secondToLast = "." + parts[parts.length - 2].toLowerCase();
    if (SUSPICIOUS_EXTENSIONS.includes(secondToLast)) {
      hasDoubleExt = true;
    }
  }
  checks.push({
    name: "double_extension",
    passed: !hasDoubleExt,
    details: hasDoubleExt ? "Suspicious double extension detected" : "No double extension",
  });

  // Check magic bytes for hidden executables in non-exe files
  let suspiciousSignature = false;
  let sigName = "";
  if (!ext.match(/\.(exe|msi|dll|sys)$/)) {
    for (const sig of DANGEROUS_SIGNATURES) {
      let match = true;
      for (let i = 0; i < sig.bytes.length; i++) {
        if (fileBytes[i] !== sig.bytes[i]) {
          match = false;
          break;
        }
      }
      if (match) {
        suspiciousSignature = true;
        sigName = sig.name;
        break;
      }
    }
  }
  checks.push({
    name: "magic_bytes",
    passed: !suspiciousSignature,
    details: suspiciousSignature ? `Hidden ${sigName} detected in ${ext} file` : "No suspicious file signatures",
  });

  // Check for null bytes in filename (path traversal)
  const hasNullBytes = fileName.includes("\0") || fileName.includes("../") || fileName.includes("..\\");
  checks.push({
    name: "path_traversal",
    passed: !hasNullBytes,
    details: hasNullBytes ? "Path traversal attempt detected" : "No path traversal",
  });

  const passed = checks.every((c) => c.passed);
  return { passed, checks };
}

async function hashFile(fileBytes: Uint8Array): Promise<string> {
  const hashBuffer = await crypto.subtle.digest("SHA-256", fileBytes);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function scanWithVirusTotal(fileHash: string, apiKey: string): Promise<{ isMalware: boolean; threatName: string | null; details: Record<string, unknown> }> {
  try {
    // First check by hash (faster, no upload needed)
    const response = await fetch(`https://www.virustotal.com/api/v3/files/${fileHash}`, {
      headers: { "x-apikey": apiKey },
    });

    if (response.status === 404) {
      // File not in VT database - we could upload but for now mark as unknown
      return { isMalware: false, threatName: null, details: { status: "not_found_in_database" } };
    }

    if (!response.ok) {
      const text = await response.text();
      console.error(`VirusTotal API error [${response.status}]: ${text}`);
      return { isMalware: false, threatName: null, details: { status: "api_error", error: text } };
    }

    const data = await response.json();
    const stats = data.data?.attributes?.last_analysis_stats;
    const malicious = (stats?.malicious || 0) + (stats?.suspicious || 0);
    const total = Object.values(stats || {}).reduce((a: number, b: unknown) => a + (b as number), 0) as number;

    // Consider malware if more than 3 engines flag it
    const isMalware = malicious >= 3;
    let threatName = null;

    if (isMalware && data.data?.attributes?.last_analysis_results) {
      const results = data.data.attributes.last_analysis_results;
      for (const engine of Object.values(results) as Record<string, unknown>[]) {
        if ((engine.category === "malicious" || engine.category === "suspicious") && engine.result) {
          threatName = engine.result as string;
          break;
        }
      }
    }

    return {
      isMalware,
      threatName,
      details: { malicious, total, stats },
    };
  } catch (error) {
    console.error("VirusTotal scan error:", error);
    return { isMalware: false, threatName: null, details: { status: "error", message: String(error) } };
  }
}

async function blockAccount(supabaseAdmin: ReturnType<typeof createClient>, userId: string, reason: string) {
  // Insert block record
  await supabaseAdmin.from("blocked_accounts").upsert(
    { user_id: userId, reason, is_active: true, blocked_by: "system" },
    { onConflict: "user_id,is_active" }
  );

  // Set all user's products to suspended
  await supabaseAdmin
    .from("products")
    .update({ status: "suspended" })
    .eq("vendor_id", userId);

  // Set all user's active licenses to suspended
  await supabaseAdmin
    .from("licenses")
    .update({ status: "suspended", suspended_at: new Date().toISOString() })
    .eq("vendor_id", userId)
    .eq("status", "active");

  console.log(`Account ${userId} blocked for: ${reason}`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const VIRUSTOTAL_API_KEY = Deno.env.get("VIRUSTOTAL_API_KEY");

    const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    // Auth check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUser = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if account is blocked
    const { data: blockData } = await supabaseAdmin
      .from("blocked_accounts")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (blockData) {
      return new Response(JSON.stringify({ error: "Account bloccato", reason: blockData.reason }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { scan_id, file_path, file_name, file_size, product_id } = await req.json();

    // Download file from storage for scanning
    const { data: fileData, error: downloadError } = await supabaseAdmin.storage
      .from("product-files")
      .download(file_path);

    if (downloadError || !fileData) {
      return new Response(JSON.stringify({ error: "File not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const fileBytes = new Uint8Array(await fileData.arrayBuffer());

    // 1. Internal scan
    const internalResult = internalScan(file_name, file_size, fileBytes);

    // 2. Hash the file
    const fileHash = await hashFile(fileBytes);

    // 3. VirusTotal scan (if API key available)
    let vtResult = { isMalware: false, threatName: null as string | null, details: {} as Record<string, unknown> };
    if (VIRUSTOTAL_API_KEY) {
      vtResult = await scanWithVirusTotal(fileHash, VIRUSTOTAL_API_KEY);
    }

    const isMalware = !internalResult.passed || vtResult.isMalware;
    const threatName = vtResult.threatName || (internalResult.passed ? null : internalResult.checks.find(c => !c.passed)?.details || "Internal check failed");

    // Update scan record
    await supabaseAdmin.from("malware_scans").update({
      file_hash: fileHash,
      scan_status: "completed",
      internal_result: internalResult,
      virustotal_result: vtResult.details,
      is_malware: isMalware,
      threat_name: threatName,
      completed_at: new Date().toISOString(),
    }).eq("id", scan_id);

    // Update product scan status
    if (product_id) {
      await supabaseAdmin.from("products").update({
        file_scan_status: isMalware ? "malware_detected" : "clean",
      }).eq("id", product_id);
    }

    // Block account if malware detected
    if (isMalware) {
      await blockAccount(
        supabaseAdmin,
        user.id,
        `Malware rilevato nel file "${file_name}": ${threatName}`
      );

      // Delete the infected file
      await supabaseAdmin.storage.from("product-files").remove([file_path]);
    }

    return new Response(JSON.stringify({
      scan_id,
      is_malware: isMalware,
      threat_name: threatName,
      internal_checks: internalResult.checks,
      file_hash: fileHash,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Scan error:", error);
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

import { supabase } from "@/integrations/supabase/client";

// License keys are not readable from the licenses table; the server returns them
// only to the vendor, staff, or a buyer whose license is active, paid and unexpired.
export const LICENSE_COLUMNS =
  "id, order_id, product_id, buyer_id, vendor_id, license_type, status, activated_at, expires_at, suspended_at, reactivated_at, max_activations, current_activations, device_ids, notes, created_at, updated_at, subscription_id, billing_blocked";

export async function fetchLicenseKeys(): Promise<Record<string, string>> {
  const { data } = await supabase.rpc("my_license_keys");
  return Object.fromEntries((data ?? []).map((r) => [r.id, r.license_key]));
}

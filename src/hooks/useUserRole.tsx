import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type AppRole = "admin" | "manager" | "vendor" | "user";

/** Ruoli dell'utente loggato, letti da user_roles (fonte server-side). */
export function useUserRole() {
  const { user, loading: authLoading } = useAuth();
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setRoles([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .then(({ data }) => {
        if (cancelled) return;
        setRoles((data?.map((r) => r.role) as AppRole[]) ?? []);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  return {
    roles,
    loading: authLoading || loading,
    isVendor: roles.includes("vendor") || roles.includes("admin") || roles.includes("manager"),
    isStaff: roles.includes("admin") || roles.includes("manager"),
  };
}

/** Percorso della dashboard in base al ruolo. */
export function dashboardPathFor(roles: AppRole[]): string {
  if (roles.includes("admin") || roles.includes("manager")) return "/admin";
  if (roles.includes("vendor")) return "/dashboard";
  return "/my-licenses";
}

import { useAuth } from "@/hooks/useAuth";
import { useUserRole, type AppRole } from "@/hooks/useUserRole";
import { Navigate } from "react-router-dom";
import { ReactNode } from "react";
import MfaGate from "@/components/MfaGate";

interface ProtectedRouteProps {
  children: ReactNode;
  /** Ruoli ammessi; se omesso basta essere autenticati. */
  roles?: AppRole[];
}

const Spinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
  </div>
);

export default function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const { roles: userRoles, loading: rolesLoading } = useUserRole();

  if (loading || (user && roles && rolesLoading)) {
    return <Spinner />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !rolesLoading && !roles.some((r) => userRoles.includes(r))) {
    // Ruolo non ammesso: il cliente va alle sue licenze, non alla dashboard venditore.
    return <Navigate to="/my-licenses" replace />;
  }

  if (rolesLoading) return <Spinner />;
  const required = userRoles.some((r) => r === "admin" || r === "manager" || r === "vendor");
  return <MfaGate required={required}>{children}</MfaGate>;
}

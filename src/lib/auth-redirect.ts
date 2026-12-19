export function getRoleDashboardPath(role?: string | null): string {
  const normalized = String(role ?? "CUSTOMER").toUpperCase();
  if (normalized === "ADMIN") return "/admin/dashboard";
  if (normalized === "OPERATOR") return "/operator/dashboard";
  return "/dashboard";
}

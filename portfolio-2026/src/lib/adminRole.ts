import type { User } from "@supabase/supabase-js";

export type AdminRole = "admin" | "super_admin";

export function getAdminRole(user: User | null | undefined): AdminRole | null {
  if (!user?.email) return null;

  const configuredSuperAdmin = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (configuredSuperAdmin && user.email.toLowerCase() === configuredSuperAdmin) {
    return "super_admin";
  }

  const role = user.app_metadata?.role;
  return role === "admin" || role === "super_admin" ? role : null;
}

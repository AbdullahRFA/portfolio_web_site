import "server-only";

import { getAdminRole, type AdminRole } from "./adminRole";
import { createSupabaseServerClient } from "./supabaseServer";

export { getAdminRole, type AdminRole } from "./adminRole";

export async function getAuthenticatedAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  const role = error ? null : getAdminRole(data.user);

  if (!role || !data.user) return null;
  return { supabase, user: data.user, role };
}

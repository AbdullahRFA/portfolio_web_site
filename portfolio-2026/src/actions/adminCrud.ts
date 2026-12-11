"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { supabase } from "../lib/supabase";
import { getAdminRole, getAuthenticatedAdmin } from "../lib/adminAuth";
import { createSupabaseAdminClient, createSupabaseServerClient } from "../lib/supabaseServer";

async function requireAdmin(allowPasswordChange = false) {
  const admin = await getAuthenticatedAdmin();
  if (!admin || (!allowPasswordChange && admin.user.app_metadata?.must_change_password)) {
    throw new Error("Unauthorized");
  }
  return admin;
}

// Generic Fetch
export async function fetchTableData(table: string, orderCol = "created_at") {
  await requireAdmin();
  const { data, error } = await supabase.from(table).select("*").order(orderCol, { ascending: false });
  if (error && error.code !== "42P01") throw new Error(error.message);
  return data || [];
}

// Generic Insert
export async function insertRecord(table: string, payload: any) {
  await requireAdmin();
  const { data, error } = await supabase.from(table).insert([payload]).select();
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/${table}`);
  return data;
}

// Generic Update
export async function updateRecord(table: string, id: string | number, payload: any, pkCol = "id") {
  await requireAdmin();
  const { data, error } = await supabase.from(table).update(payload).eq(pkCol, id).select();
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/${table}`);
  return data;
}

// Generic Delete
export async function deleteRecord(table: string, id: string | number, pkCol = "id") {
  await requireAdmin();
  const { error } = await supabase.from(table).delete().eq(pkCol, id);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/${table}`);
}

export async function loginAdmin(email: string, password: string) {
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return { success: false, error: "Enter your account email and password." };
  }

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user || !getAdminRole(data.user)) {
      if (data.user) await client.auth.signOut();
      return { success: false, error: "Invalid username or password." };
    }

    return { success: true };
  } catch {
    return { success: false, error: "Authentication is not configured. Contact your administrator." };
  }
}

export async function requestAdminPasswordReset(email: string) {
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { success: false, error: "Enter a valid email address." };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "")
    ?? (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : "");
  if (!siteUrl) {
    return { success: false, error: "Password recovery is not configured. Contact the site owner." };
  }

  try {
    const client = await createSupabaseServerClient();
    const { error } = await client.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${siteUrl}/auth/callback?next=/admin/reset-password`,
    });

    if (error) {
      // Keep the response generic so this action does not reveal whether an email is registered.
      return { success: true };
    }
    return { success: true };
  } catch {
    return { success: false, error: "Password recovery is temporarily unavailable. Try again later." };
  }
}

export async function logoutAdmin() {
  const client = await createSupabaseServerClient();
  await client.auth.signOut();
}

export async function createAdminAccount(email: string) {
  const currentAdmin = await requireAdmin();
  if (currentAdmin.role !== "super_admin") throw new Error("Only the super admin can create accounts.");

  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("Enter a valid email address. This email is the user's login username.");
  }

  const temporaryPassword = randomBytes(24).toString("base64url");
  const inviteToken = randomBytes(32).toString("base64url");
  const adminClient = createSupabaseAdminClient();
  const { error: inviteError } = await adminClient
    .from("admin_user_invites")
    .insert({ email: normalizedEmail, invite_token: inviteToken });
  if (inviteError) throw new Error(inviteError.message);

  const { data, error } = await adminClient.auth.admin.createUser({
    email: normalizedEmail,
    password: temporaryPassword,
    email_confirm: true,
    app_metadata: { role: "admin", must_change_password: true },
    user_metadata: { _admin_invite_token: inviteToken },
  });

  if (error) {
    await adminClient.from("admin_user_invites").delete().eq("email", normalizedEmail).eq("invite_token", inviteToken);
    throw new Error(error.message);
  }
  revalidatePath("/admin/users");
  return { email: data.user.email ?? normalizedEmail, temporaryPassword };
}

export async function changeAdminPassword(password: string) {
  if (typeof password !== "string" || password.length < 12) {
    return { success: false, error: "Use a password with at least 12 characters." };
  }

  const currentAdmin = await requireAdmin(true);
  const adminClient = createSupabaseAdminClient();
  const { error: passwordError } = await currentAdmin.supabase.auth.updateUser({ password });
  if (passwordError) return { success: false, error: passwordError.message };

  const { error: metadataError } = await adminClient.auth.admin.updateUserById(currentAdmin.user.id, {
    app_metadata: { ...currentAdmin.user.app_metadata, must_change_password: false },
  });
  if (metadataError) {
    return {
      success: false,
      error: "Your password changed, but setup did not finish. Please submit your new password again.",
    };
  }

  const { error: refreshError } = await currentAdmin.supabase.auth.refreshSession();
  if (refreshError) {
    return { success: false, error: "Password changed. Sign in again with your new password." };
  }

  revalidatePath("/admin");
  return { success: true };
}

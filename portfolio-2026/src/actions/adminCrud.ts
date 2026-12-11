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
  let stage = "authorization";
  try {
    const currentAdmin = await requireAdmin();
    if (currentAdmin.role !== "super_admin") {
      return { success: false as const, error: "Only the super admin can create accounts." };
    }

    if (typeof email !== "string") {
      return { success: false as const, error: "Enter a valid email address." };
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return { success: false as const, error: "Enter a valid email address. This email is the user's login username." };
    }

    stage = "service_client";
    const temporaryPassword = randomBytes(24).toString("base64url");
    const inviteToken = randomBytes(32).toString("base64url");
    const adminClient = createSupabaseAdminClient();

    stage = "invite";
    const { error: inviteError } = await adminClient
      .from("admin_user_invites")
      .upsert({ email: normalizedEmail, invite_token: inviteToken }, { onConflict: "email" });
    if (inviteError) {
      console.error("Admin account invite insert failed", { code: inviteError.code });
      return {
        success: false as const,
        error: inviteError.code === "PGRST205"
          ? "Admin account setup is incomplete. Apply the latest Supabase invite migration."
          : "Could not prepare the account invite. Check the Supabase server key and invite table permissions.",
      };
    }

    stage = "auth_user";
    const { data, error } = await adminClient.auth.admin.createUser({
      email: normalizedEmail,
      password: temporaryPassword,
      email_confirm: true,
      app_metadata: { role: "admin", must_change_password: true },
      user_metadata: { _admin_invite_token: inviteToken },
    });

    if (error) {
      await adminClient.from("admin_user_invites").delete().eq("email", normalizedEmail).eq("invite_token", inviteToken);
      console.error("Supabase rejected admin account creation", { code: error.code, status: error.status });
      const duplicateEmail = error.code === "email_exists" || error.code === "user_already_exists";
      return {
        success: false as const,
        error: duplicateEmail
          ? "An account with this email already exists. Use a different email address."
          : "Supabase could not create this account. Check Supabase Auth settings and server logs.",
      };
    }

    return {
      success: true as const,
      account: { email: data.user.email ?? normalizedEmail, temporaryPassword },
    };
  } catch (error) {
    const details = error instanceof Error ? { name: error.name } : { name: "UnknownError" };
    console.error("Admin account provisioning failed", { stage, ...details });
    return {
      success: false as const,
      error: stage === "service_client"
        ? "Admin account creation is not configured. Set the server-only Supabase secret key in this deployment."
        : stage === "authorization"
          ? "Your admin session is not authorized to create accounts. Sign in again as the super admin."
          : "Could not create this admin account. Please retry or check the server logs.",
    };
  }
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

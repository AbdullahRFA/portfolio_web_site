'use server';

import { supabase } from '../lib/supabase';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  createAdminSession,
  isValidAdminPassword,
  isValidAdminSession,
} from '../lib/adminAuth';

async function requireAdmin() {
  const cookieStore = await cookies();
  if (!isValidAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    throw new Error('Unauthorized');
  }
}

// Generic Fetch
export async function fetchTableData(table: string, orderCol = 'created_at') {
  await requireAdmin();
  const { data, error } = await supabase.from(table).select('*').order(orderCol, { ascending: false });
  if (error && error.code !== '42P01') throw new Error(error.message);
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

// Generic Update (Updated to support custom Primary Keys)
export async function updateRecord(table: string, id: string | number, payload: any, pkCol = 'id') {
  await requireAdmin();
  const { data, error } = await supabase.from(table).update(payload).eq(pkCol, id).select();
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/${table}`);
  return data;
}

// Generic Delete (Updated to support custom Primary Keys)
export async function deleteRecord(table: string, id: string | number, pkCol = 'id') {
  await requireAdmin();
  const { error } = await supabase.from(table).delete().eq(pkCol, id);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/${table}`);
}

// Simple Login Action
export async function loginAdmin(password: string) {
  if (!process.env.ADMIN_PASSWORD || !process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET.length < 32) {
    return { success: false, error: 'Admin authentication is not configured on this server.' };
  }

  if (typeof password === 'string' && isValidAdminPassword(password)) {
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_SESSION_COOKIE, createAdminSession(), {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: ADMIN_SESSION_MAX_AGE,
    });
    return { success: true };
  }
  return { success: false, error: 'Invalid password' };
}

export async function logoutAdmin() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}

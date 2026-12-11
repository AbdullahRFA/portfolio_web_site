import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "../../../../../lib/adminAuth";
import { createSupabaseAdminClient } from "../../../../../lib/supabaseServer";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const STORAGE_PATH_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.pdf$/i;

async function authorizeResumeManagement() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return { response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }) };
  if (admin.user.app_metadata?.must_change_password) {
    return { response: NextResponse.json({ error: "Change your password before continuing." }, { status: 403 }) };
  }
  return { admin };
}

export async function POST(request: Request) {
  const access = await authorizeResumeManagement();
  if (access.response) return access.response;

  let body: { originalName?: unknown; fileSize?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const originalName = typeof body.originalName === "string" ? body.originalName : "";
  const fileSize = typeof body.fileSize === "number" ? body.fileSize : 0;
  if (!/\.pdf$/i.test(originalName) || fileSize <= 0 || fileSize > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "Choose a PDF file smaller than 25 MB." }, { status: 400 });
  }

  const storagePath = `${randomUUID()}.pdf`;
  const adminClient = createSupabaseAdminClient();
  const { data, error } = await adminClient.storage
    .from("resumes")
    .createSignedUploadUrl(storagePath, { upsert: false });

  if (error) {
    console.error("Resume upload URL creation failed", { name: error.name });
    return NextResponse.json({ error: "Could not prepare the PDF upload." }, { status: 500 });
  }

  if (!STORAGE_PATH_PATTERN.test(data.path)) {
    return NextResponse.json({ error: "Could not prepare the PDF upload." }, { status: 500 });
  }

  return NextResponse.json({ path: data.path, token: data.token });
}

export async function DELETE(request: Request) {
  const access = await authorizeResumeManagement();
  if (access.response) return access.response;

  let body: { storagePath?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const storagePath = typeof body.storagePath === "string" ? body.storagePath : "";
  if (!STORAGE_PATH_PATTERN.test(storagePath)) {
    return NextResponse.json({ error: "Invalid resume path." }, { status: 400 });
  }

  const adminClient = createSupabaseAdminClient();
  const { data: existingResume, error: lookupError } = await adminClient
    .from("resumes")
    .select("id")
    .eq("storage_path", storagePath)
    .maybeSingle();
  if (lookupError) {
    return NextResponse.json({ error: "Could not verify the uploaded file." }, { status: 500 });
  }
  if (existingResume) {
    return NextResponse.json({ error: "This file is already attached to a resume." }, { status: 409 });
  }

  const { error } = await adminClient.storage.from("resumes").remove([storagePath]);
  if (error) {
    return NextResponse.json({ error: "Could not clean up the uploaded file." }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}

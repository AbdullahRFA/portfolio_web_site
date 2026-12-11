import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "../../../../lib/adminAuth";
import { createSupabaseAdminClient } from "../../../../lib/supabaseServer";

const STORAGE_PATH_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.pdf$/i;

async function authorizeResumeManagement() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return { response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }) };
  if (admin.user.app_metadata?.must_change_password) {
    return { response: NextResponse.json({ error: "Change your password before continuing." }, { status: 403 }) };
  }
  return { admin };
}

export async function GET() {
  const access = await authorizeResumeManagement();
  if (access.response) return access.response;

  const adminClient = createSupabaseAdminClient();
  const { data, error } = await adminClient
    .from("resumes")
    .select("id, display_name, storage_path, created_at, updated_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Admin resume list failed", { code: error.code });
    return NextResponse.json({ error: "Could not load resume files." }, { status: 500 });
  }
  return NextResponse.json({ resumes: data ?? [] });
}

export async function POST(request: Request) {
  const access = await authorizeResumeManagement();
  if (access.response) return access.response;

  let body: { displayName?: unknown; storagePath?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
  const storagePath = typeof body.storagePath === "string" ? body.storagePath : "";
  if (!displayName || displayName.length > 120 || !STORAGE_PATH_PATTERN.test(storagePath)) {
    return NextResponse.json({ error: "Enter a display name and upload a valid PDF first." }, { status: 400 });
  }

  const adminClient = createSupabaseAdminClient();
  const { data: uploadedObject, error: uploadError } = await adminClient.storage
    .from("resumes")
    .info(storagePath);
  // Storage's info endpoint exposes the MIME type as `contentType`; the
  // legacy `metadata.mimetype` field is not consistently populated.
  const contentType = uploadedObject?.contentType ?? uploadedObject?.metadata?.mimetype;
  if (uploadError || contentType?.toLowerCase() !== "application/pdf") {
    return NextResponse.json({ error: "The uploaded PDF could not be verified." }, { status: 400 });
  }

  const { data, error } = await adminClient
    .from("resumes")
    .insert({ display_name: displayName, storage_path: storagePath })
    .select("id, display_name, storage_path, created_at, updated_at")
    .single();

  if (error) {
    console.error("Resume record insert failed", { code: error.code });
    return NextResponse.json({ error: "Could not save the resume record." }, { status: 500 });
  }
  return NextResponse.json({ resume: data }, { status: 201 });
}

import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "../../../../../lib/adminAuth";
import { createSupabaseAdminClient } from "../../../../../lib/supabaseServer";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STORAGE_PATH_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.pdf$/i;

async function authorizeResumeManagement() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return { response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }) };
  if (admin.user.app_metadata?.must_change_password) {
    return { response: NextResponse.json({ error: "Change your password before continuing." }, { status: 403 }) };
  }
  return { admin };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await authorizeResumeManagement();
  if (access.response) return access.response;

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Resume not found." }, { status: 404 });

  let body: { displayName?: unknown; storagePath?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
  const storagePath = typeof body.storagePath === "string" ? body.storagePath : undefined;
  if (!displayName || displayName.length > 120 || (storagePath && !STORAGE_PATH_PATTERN.test(storagePath))) {
    return NextResponse.json({ error: "Enter a display name and upload a valid PDF." }, { status: 400 });
  }

  const adminClient = createSupabaseAdminClient();
  const { data: current, error: currentError } = await adminClient
    .from("resumes")
    .select("storage_path")
    .eq("id", id)
    .maybeSingle();
  if (currentError || !current) return NextResponse.json({ error: "Resume not found." }, { status: 404 });

  if (storagePath && storagePath !== current.storage_path) {
    const { data: uploadedObject, error: uploadError } = await adminClient.storage.from("resumes").info(storagePath);
    if (uploadError || uploadedObject.metadata?.mimetype !== "application/pdf") {
      return NextResponse.json({ error: "The uploaded PDF could not be verified." }, { status: 400 });
    }
  }

  const updatePayload = storagePath
    ? { display_name: displayName, storage_path: storagePath, updated_at: new Date().toISOString() }
    : { display_name: displayName, updated_at: new Date().toISOString() };
  const { data, error } = await adminClient
    .from("resumes")
    .update(updatePayload)
    .eq("id", id)
    .select("id, display_name, storage_path, created_at, updated_at")
    .single();

  if (error) {
    console.error("Resume update failed", { code: error.code });
    return NextResponse.json({ error: "Could not update this resume." }, { status: 500 });
  }

  let cleanupWarning = false;
  if (storagePath && storagePath !== current.storage_path) {
    const { error: deleteError } = await adminClient.storage.from("resumes").remove([current.storage_path]);
    cleanupWarning = Boolean(deleteError);
  }

  return NextResponse.json({ resume: data, cleanupWarning });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await authorizeResumeManagement();
  if (access.response) return access.response;

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Resume not found." }, { status: 404 });

  const adminClient = createSupabaseAdminClient();
  const { data: resume, error: findError } = await adminClient
    .from("resumes")
    .select("storage_path")
    .eq("id", id)
    .maybeSingle();
  if (findError || !resume) return NextResponse.json({ error: "Resume not found." }, { status: 404 });

  const { error: deleteRecordError } = await adminClient.from("resumes").delete().eq("id", id);
  if (deleteRecordError) {
    return NextResponse.json({ error: "Could not delete this resume." }, { status: 500 });
  }

  const { error: deleteFileError } = await adminClient.storage.from("resumes").remove([resume.storage_path]);
  return NextResponse.json({ success: true, cleanupWarning: Boolean(deleteFileError) });
}

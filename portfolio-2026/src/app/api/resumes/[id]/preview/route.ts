import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "../../../../../lib/supabaseServer";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Resume not found." }, { status: 404 });
  }

  const adminClient = createSupabaseAdminClient();
  const { data: resume, error: resumeError } = await adminClient
    .from("resumes")
    .select("storage_path")
    .eq("id", id)
    .maybeSingle();

  if (resumeError || !resume) {
    return NextResponse.json({ error: "Resume not found." }, { status: 404 });
  }

  // No download disposition is set, so browsers render the PDF inline.
  const { data, error } = await adminClient.storage
    .from("resumes")
    .createSignedUrl(resume.storage_path, 600);

  if (error || !data?.signedUrl) {
    console.error("Resume preview URL creation failed", { code: error?.name });
    return NextResponse.json({ error: "Resume preview is unavailable." }, { status: 500 });
  }

  return NextResponse.redirect(data.signedUrl);
}

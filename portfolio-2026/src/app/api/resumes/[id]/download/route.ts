import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "../../../../../lib/supabaseServer";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toPdfFileName(displayName: string) {
  const safeName = displayName
    .normalize("NFKC")
    .replace(/[\u0000-\u001f<>:"/\\|?*]/g, "_")
    .replace(/\.pdf$/i, "")
    .trim()
    .slice(0, 120);
  return `${safeName || "resume"}.pdf`;
}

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
    .select("display_name, storage_path")
    .eq("id", id)
    .maybeSingle();

  if (resumeError || !resume) {
    return NextResponse.json({ error: "Resume not found." }, { status: 404 });
  }

  const { data, error } = await adminClient.storage
    .from("resumes")
    .createSignedUrl(resume.storage_path, 60, { download: toPdfFileName(resume.display_name) });

  if (error || !data?.signedUrl) {
    console.error("Resume download URL creation failed", { code: error?.name });
    return NextResponse.json({ error: "Resume download is unavailable." }, { status: 500 });
  }

  return NextResponse.redirect(data.signedUrl);
}

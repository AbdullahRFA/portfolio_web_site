import { NextResponse } from "next/server";
import { supabase } from "../../../lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data, error } = await supabase
    .from("resumes")
    .select("id, display_name")
    .order("display_name", { ascending: true });

  if (error) {
    console.error("Public resume list failed", { code: error.code });
    return NextResponse.json({ error: "Could not load resumes." }, { status: 500 });
  }

  return NextResponse.json({ resumes: data ?? [] });
}

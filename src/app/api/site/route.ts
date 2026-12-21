import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  try {
    const { data } = await supabaseAdmin
      .from("site_settings")
      .select("logo_path")
      .eq("id", 1)
      .maybeSingle();

    if (!data?.logo_path) {
      return NextResponse.json(
        { logo: null },
        { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
      );
    }

    const { data: asset } = await supabaseAdmin.storage
      .from("sayan-private")
      .createSignedUrl(data.logo_path, 3600);

    return NextResponse.json(
      { logo: asset?.signedUrl || null },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
    );
  } catch {
    return NextResponse.json(
      { logo: null },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } },
    );
  }
}

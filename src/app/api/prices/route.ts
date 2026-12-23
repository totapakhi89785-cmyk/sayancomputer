import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from("prices")
    .select("id,service_name,price,unit")
    .order("sort_order");

  if (error) {
    return NextResponse.json({ error: "Could not load current prices." }, { status: 500 });
  }

  return NextResponse.json(
    { prices: data || [] },
    { headers: { "Cache-Control": "no-store" } }
  );
}

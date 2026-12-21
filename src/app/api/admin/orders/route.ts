import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

const statuses = ["New", "Pending", "Confirmed", "Working", "Ready", "Delivered", "Cancelled"];

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabaseAdmin.from("orders").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const orders = await Promise.all((data || []).map(async (order) => {
    let paths: string[] = [];
    if (order.file_path) {
      try {
        const parsed = JSON.parse(order.file_path);
        paths = Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === "string") : [order.file_path];
      } catch {
        paths = [order.file_path];
      }
    }
    const file_urls = (await Promise.all(paths.map(async (path) => {
      const { data: signed } = await supabaseAdmin.storage.from("sayan-private").createSignedUrl(path, 300);
      return signed?.signedUrl || null;
    }))).filter((url): url is string => Boolean(url));
    return { ...order, file_urls, file_url: file_urls[0] || null };
  }));
  return NextResponse.json({ orders });
}

export async function PATCH(req: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  if (!body.id || !statuses.includes(body.status)) {
    return NextResponse.json({ error: "Choose a valid order status." }, { status: 400 });
  }
  const update: Record<string, unknown> = { status: body.status, updated_at: new Date().toISOString() };
  if (body.quoted_price !== undefined) {
    const price = Number(body.quoted_price);
    if (!Number.isFinite(price) || price < 0) return NextResponse.json({ error: "Enter a valid price." }, { status: 400 });
    update.quoted_price = price;
  }
  const { error } = await supabaseAdmin.from("orders").update(update).eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

function parsePaths(value: string | null): string[] {
  if (!value) return [];
  try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : typeof parsed === "string" ? [parsed] : [value]; }
  catch { return [value]; }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orderCode = String(body.order_code || "").trim().toUpperCase();
    const phone = String(body.phone || "").replace(/[\s-]/g, "");
    if (!/^SC-[A-F0-9]{8}$/.test(orderCode) || !/^(?:\+?88)?01[3-9]\d{8}$/.test(phone)) {
      return NextResponse.json({ error: "Enter a valid Order ID and mobile number." }, { status: 400 });
    }
    const { data: order, error } = await supabaseAdmin.from("orders")
      .select("order_code,phone,service,status,quoted_price,payment_status,payment_trx_id,delivery_file_path,created_at")
      .eq("order_code", orderCode).maybeSingle();
    if (error) return NextResponse.json({ error: "Unable to check this order right now." }, { status: 500 });
    if (!order || order.phone.replace(/[\s-]/g, "") !== phone) {
      return NextResponse.json({ error: "Order ID or phone number did not match." }, { status: 404 });
    }
    const files = order.payment_status === "Confirmed" ? await Promise.all(parsePaths(order.delivery_file_path).map(async path => {
      const { data } = await supabaseAdmin.storage.from("sayan-private").createSignedUrl(path, 180);
      return data?.signedUrl || null;
    })) : [];
    return NextResponse.json({
      order_code: order.order_code, service: order.service, status: order.status,
      quoted_price: order.quoted_price, payment_status: order.payment_status || "Unpaid",
      payment_trx_id: order.payment_trx_id, created_at: order.created_at,
      download_urls: files.filter((url): url is string => Boolean(url)),
      has_delivery_files: parsePaths(order.delivery_file_path).length > 0,
    });
  } catch {
    return NextResponse.json({ error: "Unable to check this order." }, { status: 500 });
  }
}

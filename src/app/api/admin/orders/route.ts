import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

const statuses = ["New", "Pending", "Confirmed", "Working", "Ready", "Completed", "Delivered", "Cancelled"];
const paymentStatuses = ["Unpaid", "Pending", "Confirmed", "Rejected"];
const terminalStatuses = ["Completed", "Delivered", "Cancelled"];
const deliveryTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/jpeg", "image/png", "image/webp"
]);
const MAX_DELIVERY_SIZE = 15 * 1024 * 1024;

function parsePaths(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter((item): item is string => typeof item === "string");
    return typeof parsed === "string" ? [parsed] : [value];
  } catch { return [value]; }
}

function getFilePaths(filePath: string | null): string[] {
  if (!filePath) return [];
  try {
    const parsed = JSON.parse(filePath);
    if (Array.isArray(parsed)) return parsed.flatMap((item): string[] => {
      if (typeof item === "string") return [item];
      if (item && item.provider === "supabase" && typeof item.path === "string") return [item.path];
      return [];
    });
    return typeof parsed === "string" ? [parsed] : [filePath];
  } catch { return [filePath]; }
}

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabaseAdmin.from("orders").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const orders = await Promise.all((data || []).map(async (order) => {
    const paths = getFilePaths(order.file_path);
    const deliveryPaths = parsePaths(order.delivery_file_path ?? null);
    const file_urls = (await Promise.all(paths.map(async (path) => {
      const { data: signed } = await supabaseAdmin.storage.from("sayan-private").createSignedUrl(path, 300);
      return signed?.signedUrl || null;
    }))).filter((url): url is string => Boolean(url));
    const delivery_file_urls = (await Promise.all(deliveryPaths.map(async (path) => {
      const { data: signed } = await supabaseAdmin.storage.from("sayan-private").createSignedUrl(path, 300);
      return signed?.signedUrl || null;
    }))).filter((url): url is string => Boolean(url));
    return { ...order, file_urls, file_url: file_urls[0] || null, delivery_file_urls };
  }));
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const uploaded: string[] = [];
  try {
    const form = await req.formData();
    const orderId = String(form.get("order_id") || "");
    const files = form.getAll("files").filter((item): item is File => item instanceof File && item.size > 0);
    if (!orderId || !files.length || files.length > 10) {
      return NextResponse.json({ error: "Choose an order and upload 1–10 delivery files." }, { status: 400 });
    }
    if (files.some(file => file.size > MAX_DELIVERY_SIZE || !deliveryTypes.has(file.type))) {
      return NextResponse.json({ error: "Delivery files must be PDF, DOCX, PPTX, JPG, PNG or WEBP, up to 15 MB each." }, { status: 400 });
    }
    const { data: order, error: findError } = await supabaseAdmin.from("orders")
      .select("id,order_code,delivery_file_path").eq("id", orderId).maybeSingle();
    if (findError) return NextResponse.json({ error: findError.message }, { status: 500 });
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

    for (const file of files) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
      const path = `orders/${order.order_code}/delivery/${randomUUID()}-${safeName}`;
      const { error } = await supabaseAdmin.storage.from("sayan-private")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (error) {
        if (uploaded.length) await supabaseAdmin.storage.from("sayan-private").remove(uploaded);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      uploaded.push(path);
    }
    const existingPaths = parsePaths(order.delivery_file_path ?? null);
    const { error: saveError } = await supabaseAdmin.from("orders")
      .update({ delivery_file_path: JSON.stringify([...existingPaths, ...uploaded]), updated_at: new Date().toISOString() })
      .eq("id", orderId);
    if (saveError) {
      await supabaseAdmin.storage.from("sayan-private").remove(uploaded);
      return NextResponse.json({ error: saveError.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    if (uploaded.length) await supabaseAdmin.storage.from("sayan-private").remove(uploaded);
    return NextResponse.json({ error: "Unable to upload delivery files." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  if (!body.id || (body.status !== undefined && !statuses.includes(body.status)) ||
      (body.payment_status !== undefined && !paymentStatuses.includes(body.payment_status))) {
    return NextResponse.json({ error: "Choose a valid order or payment status." }, { status: 400 });
  }

  const { data: existing, error: findError } = await supabaseAdmin.from("orders")
    .select("id,file_path,payment_trx_id,payment_amount,quoted_price,payment_status")
    .eq("id", body.id).maybeSingle();
  if (findError) return NextResponse.json({ error: findError.message }, { status: 500 });
  if (!existing) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  if (body.payment_status === "Confirmed") {
    if (!existing.payment_trx_id || existing.payment_status !== "Pending") {
      return NextResponse.json({ error: "There is no pending payment to confirm." }, { status: 400 });
    }
    if (Number(existing.payment_amount) !== Number(existing.quoted_price)) {
      return NextResponse.json({ error: "Payment amount does not match the quoted price." }, { status: 400 });
    }
  }

  if (body.status === "Cancelled") {
    const paths = getFilePaths(existing.file_path);
    if (paths.length) {
      const { error: removeError } = await supabaseAdmin.storage.from("sayan-private").remove(paths);
      if (removeError) return NextResponse.json({ error: "Could not delete the order attachments. The order was not removed; please try again." }, { status: 500 });
    }
    const { error: deleteError } = await supabaseAdmin.from("orders").delete().eq("id", body.id);
    if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 500 });
    return NextResponse.json({ ok: true, deleted: true });
  }

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status !== undefined) update.status = body.status;
  if (body.quoted_price !== undefined) {
    const price = Number(body.quoted_price);
    if (!Number.isFinite(price) || price < 0) return NextResponse.json({ error: "Enter a valid price." }, { status: 400 });
    update.quoted_price = price;
  }
  if (body.payment_status !== undefined) {
    update.payment_status = body.payment_status;
    if (body.payment_status === "Confirmed") update.payment_confirmed_at = new Date().toISOString();
  }
  const { error: updateError } = await supabaseAdmin.from("orders").update(update).eq("id", body.id);
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  if (body.status && terminalStatuses.includes(body.status)) {
    const paths = getFilePaths(existing.file_path);
    if (paths.length) {
      const { error: removeError } = await supabaseAdmin.storage.from("sayan-private").remove(paths);
      if (removeError) return NextResponse.json({ ok: true, warning: "Order status was saved, but one or more customer attachments could not be deleted. Save this status again to retry." });
      const { error: clearError } = await supabaseAdmin.from("orders").update({ file_path: null }).eq("id", body.id);
      if (clearError) return NextResponse.json({ ok: true, warning: "Attachments were deleted, but the order's attachment reference could not be cleared." });
    }
  }
  return NextResponse.json({ ok: true });
}

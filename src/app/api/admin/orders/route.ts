import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { deleteGoogleDriveFile } from "@/lib/google-drive";

const statuses = ["New", "Pending", "Confirmed", "Working", "Ready", "Completed", "Delivered", "Cancelled"];
const terminalStatuses = ["Completed", "Delivered", "Cancelled"];

type AttachmentRef = { provider: "supabase" | "google_drive"; path?: string; fileId?: string; webViewLink?: string };
function getAttachments(filePath: string | null): AttachmentRef[] {
  if (!filePath) return [];
  try {
    const parsed = JSON.parse(filePath);
    if (Array.isArray(parsed)) return parsed.map((item) => {
      if (typeof item === "string") return { provider: "supabase" as const, path: item };
      if (item && item.provider === "google_drive" && typeof item.fileId === "string") return item as AttachmentRef;
      if (item && item.provider === "supabase" && typeof item.path === "string") return item as AttachmentRef;
      return null;
    }).filter((item): item is AttachmentRef => Boolean(item));
    return [{ provider: "supabase", path: filePath }];
  } catch { return [{ provider: "supabase", path: filePath }]; }
}

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabaseAdmin.from("orders").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const orders = await Promise.all((data || []).map(async (order) => {
    const attachments = getAttachments(order.file_path);
    const file_urls = (await Promise.all(attachments.map(async (item) => {
      if (item.provider === "google_drive" && item.fileId) return item.webViewLink || "https://drive.google.com/file/d/" + encodeURIComponent(item.fileId) + "/view";
      if (item.path) {
        const { data: signed } = await supabaseAdmin.storage.from("sayan-private").createSignedUrl(item.path, 300);
        return signed?.signedUrl || null;
      }
      return null;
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

  const { data: existing, error: findError } = await supabaseAdmin
    .from("orders").select("id,file_path").eq("id", body.id).maybeSingle();
  if (findError) return NextResponse.json({ error: findError.message }, { status: 500 });
  if (!existing) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const update: Record<string, unknown> = { status: body.status, updated_at: new Date().toISOString() };
  if (body.quoted_price !== undefined) {
    const price = Number(body.quoted_price);
    if (!Number.isFinite(price) || price < 0) return NextResponse.json({ error: "Enter a valid price." }, { status: 400 });
    update.quoted_price = price;
  }
  const { error: updateError } = await supabaseAdmin.from("orders").update(update).eq("id", body.id);
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  // Keep order details, but remove every stored attachment for terminal statuses.
  if (terminalStatuses.includes(body.status)) {
    const attachments = getAttachments(existing.file_path);
    if (attachments.length) {
      try {
        const paths = attachments.filter(item => item.provider === "supabase" && item.path).map(item => item.path!);
        if (paths.length) {
          const { error: removeError } = await supabaseAdmin.storage.from("sayan-private").remove(paths);
          if (removeError) throw removeError;
        }
        for (const item of attachments) if (item.provider === "google_drive" && item.fileId) await deleteGoogleDriveFile(item.fileId);
      } catch (cleanupError) {
        return NextResponse.json({ ok: true, warning: "Order status was saved, but one or more attachments could not be deleted. Save this status again to retry.", cleanup_error: cleanupError instanceof Error ? cleanupError.message : "Cleanup failed" });
      }
      const { error: clearError } = await supabaseAdmin.from("orders").update({ file_path: null }).eq("id", body.id);
      if (clearError) {
        return NextResponse.json({
          ok: true,
          warning: "Attachments were deleted, but the order's attachment reference could not be cleared.",
        });
      }
    }
  }

  return NextResponse.json({ ok: true });
}
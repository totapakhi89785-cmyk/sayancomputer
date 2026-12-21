import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const documentTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);
const imageTypes = new Set(["image/jpeg", "image/png"]);
const MAX_FILE_SIZE = 15 * 1024 * 1024;

export async function POST(req: Request) {
  const uploadedPaths: string[] = [];
  try {
    const form = await req.formData();
    const customerName = String(form.get("customer_name") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const service = String(form.get("service") || "").trim();
    const details = String(form.get("details") || "").trim();
    const images = form.getAll("images").filter((item): item is File => item instanceof File && item.size > 0);
    const document = form.get("document");

    if (!customerName || !phone || !service || !details) {
      return NextResponse.json({ error: "Please complete all required fields." }, { status: 400 });
    }
    if (!/^(?:\\+?88)?01[3-9]\\d{8}$/.test(phone.replace(/[\\s-]/g, ""))) {
      return NextResponse.json({ error: "Enter a valid Bangladesh mobile number." }, { status: 400 });
    }
    if (customerName.length > 100 || details.length > 2000) {
      return NextResponse.json({ error: "Some fields are too long." }, { status: 400 });
    }
    if (images.length > 15) {
      return NextResponse.json({ error: "You can upload up to 15 photos." }, { status: 400 });
    }
    if (images.some(file => file.size > MAX_FILE_SIZE || !imageTypes.has(file.type))) {
      return NextResponse.json({ error: "Each photo must be JPG or PNG and under 15 MB." }, { status: 400 });
    }
    if (document instanceof File && document.size > 0 && (document.size > MAX_FILE_SIZE || !documentTypes.has(document.type))) {
      return NextResponse.json({ error: "Document must be PDF, DOCX or PPTX and under 15 MB." }, { status: 400 });
    }

    const orderCode = "SC-" + randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
    const files = [...images, ...(document instanceof File && document.size > 0 ? [document] : [])];
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
      const path = `orders/${orderCode}/${String(index + 1).padStart(2, "0")}-${safeName}`;
      const { error: uploadError } = await supabaseAdmin.storage.from("sayan-private")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        await supabaseAdmin.storage.from("sayan-private").remove(uploadedPaths);
        return NextResponse.json({ error: uploadError.message }, { status: 500 });
      }
      uploadedPaths.push(path);
    }

    const { error } = await supabaseAdmin.from("orders").insert({
      order_code: orderCode,
      customer_name: customerName,
      phone: phone.replace(/[\\s-]/g, ""),
      service,
      details,
      file_path: uploadedPaths.length ? JSON.stringify(uploadedPaths) : null,
    });
    if (error) {
      if (uploadedPaths.length) await supabaseAdmin.storage.from("sayan-private").remove(uploadedPaths);
      return NextResponse.json({ error: "Could not save your order. Please try again." }, { status: 500 });
    }
    return NextResponse.json({ ok: true, order_code: orderCode });
  } catch {
    if (uploadedPaths.length) await supabaseAdmin.storage.from("sayan-private").remove(uploadedPaths);
    return NextResponse.json({ error: "Unable to submit order right now. Please try again." }, { status: 500 });
  }
}
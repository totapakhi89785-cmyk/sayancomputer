import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const allowedTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/jpeg",
  "image/png",
]);

export async function POST(req: Request) {
  let uploadedPath: string | null = null;
  try {
    const form = await req.formData();
    const customerName = String(form.get("customer_name") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const service = String(form.get("service") || "").trim();
    const details = String(form.get("details") || "").trim();
    const file = form.get("file");

    if (!customerName || !phone || !service || !details) {
      return NextResponse.json({ error: "Please complete all required fields." }, { status: 400 });
    }
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ""))) {
      return NextResponse.json({ error: "Enter a valid Bangladesh mobile number." }, { status: 400 });
    }
    if (customerName.length > 100 || details.length > 2000) {
      return NextResponse.json({ error: "Some fields are too long." }, { status: 400 });
    }

    const orderCode = "SC-" + randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
    if (file instanceof File && file.size > 0) {
      if (file.size > 15 * 1024 * 1024 || !allowedTypes.has(file.type)) {
        return NextResponse.json({ error: "File must be PDF, DOCX, PPTX, JPG or PNG and under 15 MB." }, { status: 400 });
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
      uploadedPath = `orders/${orderCode}/${safeName}`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from("sayan-private")
        .upload(uploadedPath, file, { contentType: file.type, upsert: false });
      if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    const { error } = await supabaseAdmin.from("orders").insert({
      order_code: orderCode,
      customer_name: customerName,
      phone: phone.replace(/[\s-]/g, ""),
      service,
      details,
      file_path: uploadedPath,
    });
    if (error) {
      if (uploadedPath) await supabaseAdmin.storage.from("sayan-private").remove([uploadedPath]);
      return NextResponse.json({ error: "Could not save your order. Please try again." }, { status: 500 });
    }
    return NextResponse.json({ ok: true, order_code: orderCode });
  } catch {
    if (uploadedPath) await supabaseAdmin.storage.from("sayan-private").remove([uploadedPath]);
    return NextResponse.json({ error: "Unable to submit order right now. Please try again." }, { status: 500 });
  }
}
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { uploadToGoogleDrive, deleteGoogleDriveFile } from "@/lib/google-drive";

export const runtime = "nodejs";

const documentTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif", "image/heic-sequence", "image/heif-sequence", "image/gif", "image/bmp", "image/tiff"]);
const imageExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".heic", ".heif", ".gif", ".bmp", ".tif", ".tiff"]);
function extensionOf(name: string) {
  const parts = name.toLowerCase().split(".");
  return parts.length > 1 ? "." + parts[parts.length - 1] : "";
}
function isSupportedImage(file: File) {
  return imageTypes.has(file.type.toLowerCase()) || imageExtensions.has(extensionOf(file.name));
}
function uploadImageType(file: File) {
  if (file.type && imageTypes.has(file.type.toLowerCase())) return file.type;
  const types: Record<string, string> = {
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
    ".webp": "image/webp", ".avif": "image/avif", ".heic": "image/heic",
    ".heif": "image/heif", ".gif": "image/gif", ".bmp": "image/bmp",
    ".tif": "image/tiff", ".tiff": "image/tiff",
  };
  return types[extensionOf(file.name)] || "application/octet-stream";
}
const MAX_FILE_SIZE = 15 * 1024 * 1024;

export async function POST(req: Request) {
  const uploadedRefs: Array<{provider:string;path?:string;fileId?:string;name?:string;webViewLink?:string}> = [];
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
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ""))) {
      return NextResponse.json({ error: "Enter a valid Bangladesh mobile number." }, { status: 400 });
    }
    if (customerName.length > 100 || details.length > 2000) {
      return NextResponse.json({ error: "Some fields are too long." }, { status: 400 });
    }
    if (images.length > 15) {
      return NextResponse.json({ error: "You can upload up to 15 photos." }, { status: 400 });
    }
    if (images.some(file => file.size > MAX_FILE_SIZE || !isSupportedImage(file))) {
      return NextResponse.json({ error: "Each photo must be a supported phone image (HEIC, HEIF, JPG, PNG, WEBP, AVIF and more) under 15 MB." }, { status: 400 });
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
      try {
        uploadedRefs.push(await uploadToGoogleDrive(file, orderCode + "-" + safeName));
      } catch {
        const { error: uploadError } = await supabaseAdmin.storage.from("sayan-private")
          .upload(path, file, { contentType: uploadImageType(file), upsert: false });
        if (uploadError) {
          for (const ref of uploadedRefs) {
            if (ref.provider === "google_drive" && ref.fileId) await deleteGoogleDriveFile(ref.fileId).catch(() => {});
            if (ref.provider === "supabase" && ref.path) await supabaseAdmin.storage.from("sayan-private").remove([ref.path]);
          }
          return NextResponse.json({ error: uploadError.message }, { status: 500 });
        }
        uploadedRefs.push({ provider: "supabase", path });
      }
    }

    const { error } = await supabaseAdmin.from("orders").insert({
      order_code: orderCode,
      customer_name: customerName,
      phone: phone.replace(/[\s-]/g, ""),
      service,
      details,
      file_path: uploadedRefs.length ? JSON.stringify(uploadedRefs) : null,
    });
    if (error) {
      for (const ref of uploadedRefs) {
        if (ref.provider === "google_drive" && ref.fileId) await deleteGoogleDriveFile(ref.fileId).catch(() => {});
        if (ref.provider === "supabase" && ref.path) await supabaseAdmin.storage.from("sayan-private").remove([ref.path]);
      }
      return NextResponse.json({ error: "Could not save your order. Please try again." }, { status: 500 });
    }
    return NextResponse.json({ ok: true, order_code: orderCode });
  } catch {
    for (const ref of uploadedRefs) {
      if (ref.provider === "google_drive" && ref.fileId) await deleteGoogleDriveFile(ref.fileId).catch(() => {});
      if (ref.provider === "supabase" && ref.path) await supabaseAdmin.storage.from("sayan-private").remove([ref.path]);
    }
    return NextResponse.json({ error: "Unable to submit order right now. Please try again." }, { status: 500 });
  }
}
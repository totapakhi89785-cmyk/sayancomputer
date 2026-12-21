import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

function encryptionKey() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("Server storage secret is not configured.");
  return createHash("sha256").update(secret + ":sayan-computer-google-drive-token-v1").digest();
}
function encrypt(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv.toString("base64"), cipher.getAuthTag().toString("base64"), encrypted.toString("base64")].join(".");
}
function decrypt(value: string) {
  const [iv, tag, data] = value.split(".");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
}

export async function saveGoogleRefreshToken(refreshToken: string, email: string) {
  const { error } = await supabaseAdmin.from("google_drive_tokens").upsert({
    id: "primary", encrypted_refresh_token: encrypt(refreshToken), connected_email: email, updated_at: new Date().toISOString(),
  });
  if (error) throw new Error("Could not securely save Google Drive connection. Run the Google Drive SQL setup first.");
}

export async function getGoogleAccessToken() {
  const { data, error } = await supabaseAdmin.from("google_drive_tokens").select("encrypted_refresh_token").eq("id", "primary").maybeSingle();
  if (error || !data?.encrypted_refresh_token) throw new Error("Google Drive is not connected yet.");
  const refreshToken = decrypt(data.encrypted_refresh_token);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, refresh_token: refreshToken, grant_type: "refresh_token" }),
    cache: "no-store",
  });
  const payload = await response.json();
  if (!response.ok || !payload.access_token) throw new Error("Google Drive authorization expired. Please reconnect it from Admin Panel.");
  return payload.access_token as string;
}

export async function uploadToGoogleDrive(file: File, fileName: string) {
  const accessToken = await getGoogleAccessToken();
  const metadata = { name: fileName, mimeType: file.type || "application/octet-stream" };
  const boundary = "sayan_drive_" + randomBytes(12).toString("hex");
  const bytes = Buffer.from(await file.arrayBuffer());
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${metadata.mimeType}\r\n\r\n`),
    bytes,
    Buffer.from(`\r\n--${boundary}--`),
  ]);
  const response = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink", {
    method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": `multipart/related; boundary=${boundary}` }, body, cache: "no-store",
  });
  const result = await response.json();
  if (!response.ok || !result.id) throw new Error(result.error?.message || "Google Drive upload failed.");
  return { provider: "google_drive", fileId: result.id as string, name: result.name as string, webViewLink: result.webViewLink as string | undefined };
}

export async function deleteGoogleDriveFile(fileId: string) {
  const accessToken = await getGoogleAccessToken();
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
    method: "DELETE", headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store",
  });
  if (!response.ok && response.status !== 404) throw new Error("Could not delete a Google Drive attachment.");
}

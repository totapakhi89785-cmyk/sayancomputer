import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

const BUCKET = "sayan-private";
const PAGE_SIZE = 100;
const MAX_OBJECTS = 20000;

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let totalBytes = 0;
  let fileCount = 0;
  const files: { path: string; name: string; size: number; updatedAt: string | null }[] = [];
  const folders = [""];
  let scanned = 0;

  try {
    while (folders.length && scanned < MAX_OBJECTS) {
      const folder = folders.pop()!;
      let offset = 0;

      while (scanned < MAX_OBJECTS) {
        const { data, error } = await supabaseAdmin.storage.from(BUCKET).list(folder, {
          limit: PAGE_SIZE,
          offset,
          sortBy: { column: "name", order: "asc" },
        });
        if (error) throw error;
        if (!data?.length) break;

        for (const item of data) {
          scanned++;
          const path = folder ? folder + "/" + item.name : item.name;
          const isFolder = item.id === null && item.metadata === null;
          if (isFolder) {
            folders.push(path);
          } else {
            const size = Number(item.metadata?.size ?? item.metadata?.contentLength ?? 0);
            if (Number.isFinite(size) && size > 0) totalBytes += size;
            fileCount++;
            files.push({ path, name: item.name, size: Number.isFinite(size) ? size : 0, updatedAt: item.updated_at || item.created_at || null });
          }
        }

        if (data.length < PAGE_SIZE) break;
        offset += data.length;
      }
    }

    const limitBytes = 1024 * 1024 * 1024; // Supabase Free plan: 1 GB
    const usedPercent = Math.min(100, (totalBytes / limitBytes) * 100);
    return NextResponse.json({
      usedBytes: totalBytes,
      limitBytes,
      freeBytes: Math.max(0, limitBytes - totalBytes),
      usedPercent: Number(usedPercent.toFixed(2)),
      fileCount,
      files,
      scannedObjects: scanned,
      partial: scanned >= MAX_OBJECTS,
      bucket: BUCKET,
    });
  } catch (error) {
    console.error("[admin/storage] usage scan failed:", error);
    return NextResponse.json({ error: "Could not calculate storage usage." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    if (typeof body.path !== "string" || !body.path.trim()) {
      return NextResponse.json({ error: "A valid file path is required." }, { status: 400 });
    }
    const { error } = await supabaseAdmin.storage.from(BUCKET).remove([body.path]);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete file." }, { status: 500 });
  }
}

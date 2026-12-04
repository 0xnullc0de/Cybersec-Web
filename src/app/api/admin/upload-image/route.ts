import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALLOWED_FOLDERS = new Set(["notes", "writeups", "certs", "general"]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_TYPES: Record<string, { ext: string; magic: (buf: Buffer) => boolean }> = {
  "image/png": {
    ext: "png",
    magic: (b) => b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
  "image/jpeg": {
    ext: "jpg",
    magic: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  "image/gif": {
    ext: "gif",
    magic: (b) => b.length >= 4 && b.subarray(0, 4).toString("ascii") === "GIF8",
  },
  "image/webp": {
    ext: "webp",
    magic: (b) =>
      b.length >= 12 &&
      b.subarray(0, 4).toString("ascii") === "RIFF" &&
      b.subarray(8, 12).toString("ascii") === "WEBP",
  },
  "application/pdf": {
    ext: "pdf",
    magic: (b) => b.length >= 4 && b.subarray(0, 4).toString("ascii") === "%PDF",
  },
};

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required for media uploads" },
      { status: 500 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const rawFolder = ((formData.get("folder") as string) || "notes").trim().toLowerCase();
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "notes";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 10 MB" },
        { status: 400 }
      );
    }

    const typeSpec = ALLOWED_TYPES[file.type];
    if (!typeSpec) {
      return NextResponse.json(
        { error: "Unsupported file type. Allowed: PNG, JPEG, GIF, WEBP, PDF." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (!typeSpec.magic(buffer)) {
      return NextResponse.json(
        { error: "File content does not match declared MIME type." },
        { status: 400 }
      );
    }

    const baseName = (file.name || "upload")
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 60);
    const filename = `${folder}/${Date.now()}-${baseName || "asset"}.${typeSpec.ext}`;

    const { error } = await supabaseAdmin.storage
      .from("writeup-images")
      .upload(filename, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      console.error("Storage upload error:", error);
      return NextResponse.json({ error: "Failed to store uploaded file" }, { status: 500 });
    }

    const { data: publicUrlData } = supabaseAdmin.storage
      .from("writeup-images")
      .getPublicUrl(filename);

    return NextResponse.json({
      url: publicUrlData.publicUrl,
      path: filename,
    });
  } catch (err: any) {
    console.error("Upload image error:", err);
    return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
  }
}

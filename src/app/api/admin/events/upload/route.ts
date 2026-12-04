import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

const ALLOWED_MIME_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

  if (!hasServiceRoleKey()) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY is required in .env.local to upload event images.",
      },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please attach an image file." },
      { status: 400 }
    );
  }

  const ext = ALLOWED_MIME_TYPES.get(file.type);
  if (!ext) {
    return NextResponse.json(
      {
        error:
          "Unsupported image format. Please upload a JPG, PNG, WebP, or GIF image.",
      },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be under 5 MB." },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const objectPath = `banners/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const admin = createAdminClient();
  const { error: uploadErr } = await admin.storage
    .from("event-banners")
    .upload(objectPath, buffer, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      { error: uploadErr.message || "Failed to upload event picture." },
      { status: 500 }
    );
  }

  const {
    data: { publicUrl },
  } = admin.storage.from("event-banners").getPublicUrl(objectPath);

  return NextResponse.json(
    {
      url: publicUrl,
      path: objectPath,
    },
    { status: 201 }
  );
}

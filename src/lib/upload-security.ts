import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/types/database";

const ALLOWED_MIME_TYPES = new Map<string, "jpg" | "png" | "webp" | "gif">([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Verifies raw file header magic bytes match the claimed image format,
 * preventing disguised HTML/SVG/script uploads with spoofed MIME types.
 */
export function hasValidImageMagicBytes(
  buffer: Buffer,
  expectedExt: "jpg" | "png" | "webp" | "gif"
): boolean {
  if (buffer.length < 12) return false;

  switch (expectedExt) {
    case "jpg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case "gif": {
      const header = buffer.subarray(0, 6).toString("ascii");
      return header === "GIF87a" || header === "GIF89a";
    }
    case "webp":
      return (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
  }
}

export async function handleSecureImageUpload(
  request: Request,
  options: {
    allowedRoles: UserRole[];
    bucket: "event-banners" | "portfolio-media";
    pathPrefix: string;
    failureLabel: string;
  }
): Promise<NextResponse> {
  const auth = await requireApiRole(options.allowedRoles);
  if (!auth.ok) return auth.response;

  if (!hasServiceRoleKey()) {
    return NextResponse.json(
      { error: "Image uploads require server-side storage configuration." },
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

  if (!hasValidImageMagicBytes(buffer, ext)) {
    return NextResponse.json(
      {
        error:
          "Uploaded file signature does not match a valid JPG, PNG, WebP, or GIF image.",
      },
      { status: 400 }
    );
  }

  const safePrefix = options.pathPrefix.replace(/[^a-z0-9_-]/gi, "");
  const objectPath = `${safePrefix}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const admin = createAdminClient();
  const { error: uploadErr } = await admin.storage
    .from(options.bucket)
    .upload(objectPath, buffer, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      { error: uploadErr.message || options.failureLabel },
      { status: 500 }
    );
  }

  const {
    data: { publicUrl },
  } = admin.storage.from(options.bucket).getPublicUrl(objectPath);

  return NextResponse.json(
    {
      url: publicUrl,
      path: objectPath,
    },
    { status: 201 }
  );
}

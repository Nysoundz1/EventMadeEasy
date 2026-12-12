import { handleSecureImageUpload } from "@/lib/upload-security";

export async function POST(request: Request) {
  return handleSecureImageUpload(request, {
    allowedRoles: ["admin"],
    bucket: "portfolio-media",
    pathPrefix: "items",
    failureLabel: "Failed to upload portfolio photo.",
  });
}

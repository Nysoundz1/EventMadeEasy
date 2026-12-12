import { handleSecureImageUpload } from "@/lib/upload-security";

export async function POST(request: Request) {
  return handleSecureImageUpload(request, {
    allowedRoles: ["admin", "staff"],
    bucket: "event-banners",
    pathPrefix: "banners",
    failureLabel: "Failed to upload event picture.",
  });
}

import { hashUploadIp } from "@/lib/rcs-video/upload-rules";

// Same per-sender limit as video uploads, in its own lead- log. Without the salt (local dev)
// or when Firestore fails, the form still goes through.
export async function tooManyLeads(request: Request): Promise<boolean> {
  const salt = process.env["RCS_VIDEO_IP_SALT"];
  if (!salt) return false;
  const { cloudRunClientIp, reserveUploadSlot } = await import("@/lib/rcs-video/gcp.server");
  const ip = cloudRunClientIp(request);
  if (!ip) return false;
  const slot = await reserveUploadSlot(`lead-${await hashUploadIp(ip, salt)}`).catch(() => "unavailable" as const);
  return slot === "limit";
}

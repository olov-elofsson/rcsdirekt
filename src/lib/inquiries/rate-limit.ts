import { hashUploadIp } from "@/lib/rcs-video/upload-rules";

// Same per-sender limit as video uploads, in its own log per prefix (lead- for the forms,
// rcstest- for the test message, so trying the test does not use up the contact form). Without the salt (local dev)
// or when Firestore fails, the form still goes through.
export async function tooManyLeads(request: Request, prefix = "lead"): Promise<boolean> {
  const salt = process.env["RCS_VIDEO_IP_SALT"];
  if (!salt) return false;
  const { cloudRunClientIp, reserveUploadSlot } = await import("@/lib/rcs-video/gcp.server");
  const ip = cloudRunClientIp(request);
  if (!ip) return false;
  const slot = await reserveUploadSlot(`${prefix}-${await hashUploadIp(ip, salt)}`).catch(() => "unavailable" as const);
  return slot === "limit";
}

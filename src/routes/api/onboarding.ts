import { createFileRoute } from "@tanstack/react-router";
import { ONBOARDING_FILE_TYPES, ONBOARDING_LIMITS, onboardingSchema } from "@/lib/inquiries/onboarding";
import { tooManyLeads } from "@/lib/inquiries/rate-limit";
import { allowedUploadOrigin } from "@/lib/rcs-video/upload-rules";

const CMS_URL = (process.env["CMS_URL"] || "https://rcsdirekt-cms-631487523529.europe-west1.run.app").replace(/\/$/, "");

// The start-up guide (/uppstart) posts its answers and files here as multipart form data. They are
// checked and passed on to the CMS, which keeps the files private and saves an inquiry.
export const Route = createFileRoute("/api/onboarding")({
  server: { handlers: {
    POST: async ({ request }) => {
      if (!allowedUploadOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
      const form = await request.formData().catch(() => null);
      if (!form) return Response.json({ error: "invalid" }, { status: 400 });
      // Hidden field that people never fill in; bots often do. Pretend success.
      const trap = form.get("website");
      if (typeof trap === "string" && trap !== "") return Response.json({ ok: true });
      const field = (name: string) => {
        const value = form.get(name);
        return typeof value === "string" ? value : "";
      };
      const parsed = onboardingSchema.safeParse({ company: field("company"), name: field("name"), email: field("email"), phone: field("phone"), message: field("message") });
      if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
      const files = form.getAll("files").filter((item): item is File => typeof item !== "string");
      const purposes = form.getAll("purposes").filter((item): item is string => typeof item === "string");
      const total = files.reduce((sum, file) => sum + file.size, 0);
      if (
        files.length > ONBOARDING_LIMITS.files ||
        purposes.length !== files.length ||
        total > ONBOARDING_LIMITS.totalBytes ||
        files.some((file) => file.size > ONBOARDING_LIMITS.fileBytes || !ONBOARDING_FILE_TYPES.includes(file.type))
      )
        return Response.json({ error: "files" }, { status: 400 });
      const key = process.env["LEAD_API_KEY"];
      if (!key) return Response.json({ error: "unavailable" }, { status: 503 });
      if (await tooManyLeads(request)) return Response.json({ error: "limit" }, { status: 429 });
      const forward = new FormData();
      for (const [name, value] of Object.entries(parsed.data)) forward.append(name, value);
      files.forEach((file, index) => {
        forward.append("files", file, file.name);
        forward.append("purposes", purposes[index] ?? "");
      });
      const response = await fetch(`${CMS_URL}/api/onboarding`, { method: "POST", headers: { "x-lead-key": key }, body: forward })
        .catch((error) => (console.error("Onboarding to CMS failed", error), null));
      if (!response?.ok) {
        if (response) console.error("Onboarding to CMS failed", response.status);
        return Response.json({ error: response?.status === 400 ? "files" : "unavailable" }, { status: 502 });
      }
      return Response.json({ ok: true });
    },
  } },
});

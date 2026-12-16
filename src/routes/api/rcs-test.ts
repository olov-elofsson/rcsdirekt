import { createFileRoute } from "@tanstack/react-router";
import { tooManyLeads } from "@/lib/inquiries/rate-limit";
import { firstMessage } from "@/lib/rcs-test/flow";
import { rcsTestSchema, swedishMobile } from "@/lib/rcs-test/phone";
import { alwaysAllowed, canReceiveRcs, rcsTestEnabled, recordEvent, sendRcs, startTest } from "@/lib/rcs-test/rcs.server";
import { allowedUploadOrigin } from "@/lib/rcs-video/upload-rules";

const refuse = (error: string, status: number) => Response.json({ error }, { status });

// The number field on the start page posts here. One test message per number and day, only to
// Swedish mobiles that can receive RCS from our sender, and never to a number that has said stop.
export const Route = createFileRoute("/api/rcs-test")({
  server: { handlers: {
    // The start page asks whether to show the form at all.
    GET: () => Response.json({ enabled: rcsTestEnabled() }, { headers: { "cache-control": "no-store" } }),
    POST: async ({ request }) => {
      if (!allowedUploadOrigin(request)) return refuse("forbidden", 403);
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return refuse("invalid", 400);
      // Hidden field that people never fill in; bots often do. Pretend success.
      if (typeof body["website"] === "string" && body["website"] !== "") return Response.json({ ok: true });
      const parsed = rcsTestSchema.safeParse(body);
      const phone = parsed.success ? swedishMobile(parsed.data.phone) : undefined;
      if (!parsed.success || !phone) return refuse("invalid", 400);
      if (!rcsTestEnabled()) return refuse("unavailable", 503);
      // Our own test numbers skip both limits, so we can try the flow as often as we need.
      const own = alwaysAllowed(phone);
      if (!own && (await tooManyLeads(request, "rcstest"))) return refuse("limit", 429);
      // Before the number is reserved, so a phone without RCS can try again when it has it.
      // Our own numbers skip the check too: before launch it can answer no for a test phone that does receive.
      if (!own && (await canReceiveRcs(phone)) === false) return refuse("norcs", 422);
      // The approval in the form covers the reminder, so every test may get one.
      const started = await startTest(phone, true, own);
      if (started !== "ok") return refuse(started, started === "recent" ? 429 : started === "stopped" ? 409 : 502);
      if (!(await sendRcs(phone, firstMessage))) {
        // Marked as failed in the CMS, which also lets the number try again without waiting a day.
        await recordEvent(phone, "failed");
        return refuse("unavailable", 502);
      }
      return Response.json({ ok: true });
    },
  } },
});

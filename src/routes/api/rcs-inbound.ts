import { createFileRoute } from "@tanstack/react-router";
import { priser } from "@/content/priser";
import { formatPrice } from "@/lib/money";
import { decide, parseInbound } from "@/lib/rcs-test/flow";
import { basicPassword, recordEvent, sameSecret, sendRcs } from "@/lib/rcs-test/rcs.server";

// The messaging provider calls this when someone answers our sender: a pressed button or a
// written reply. Each one is saved on the number's record in the CMS (which also mails us when
// someone writes or wants to be contacted) and gets its automatic answer. The provider signs in
// with HTTP Basic; the password is RCS_WEBHOOK_SECRET.
export const Route = createFileRoute("/api/rcs-inbound")({
  server: { handlers: {
    POST: async ({ request }) => {
      const secret = process.env["RCS_WEBHOOK_SECRET"];
      if (!secret) return Response.json({ error: "unavailable" }, { status: 503 });
      if (!sameSecret(basicPassword(request.headers.get("authorization")), secret))
        return Response.json({ error: "forbidden" }, { status: 401, headers: { "www-authenticate": "Basic" } });
      const inbound = parseInbound(await request.json().catch(() => null));
      const plan = priser.plans[0]?.price;
      const fromPrice = plan ? formatPrice(plan, "SEK") : undefined;
      let failed = false;
      for (const message of inbound.slice(0, 20)) {
        // The CMS answers with the record as it was, which the decision needs; so a first pass
        // finds out what kind of message it is, and the record is written once.
        const first = decide(message, { fromPrice });
        if (!first) continue;
        const before = await recordEvent(message.phone, first.kind, first.said);
        if (!before) {
          failed = true;
          continue;
        }
        // Nothing more is sent to a number that had already said stop.
        if (before.status === "stopped") continue;
        const decision = first.kind === "text" ? decide(message, { fromPrice, earlierTexts: before.textReplies }) : first;
        if (!decision?.answer) continue;
        if (!(await sendRcs(message.phone, decision.answer))) {
          await recordEvent(message.phone, "failed", decision.answerName);
          continue;
        }
        // A second message, such as the explanation after a file, follows the first.
        if (decision.followUp && !(await sendRcs(message.phone, decision.followUp))) await recordEvent(message.phone, "failed", `${decision.answerName} (fortsättning)`);
        await recordEvent(message.phone, "auto", decision.answerName);
      }
      // A 5xx makes the provider deliver the batch again, which is right when nothing was saved.
      return failed ? Response.json({ error: "unavailable" }, { status: 502 }) : Response.json({ ok: true });
    },
  } },
});

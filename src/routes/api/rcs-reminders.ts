import { createFileRoute } from "@tanstack/react-router";
import { reminderMessage } from "@/lib/rcs-test/flow";
import { dueReminders, rcsTestEnabled, recordEvent, sameSecret, sendRcs } from "@/lib/rcs-test/rcs.server";

// Cloud Scheduler calls this once an hour with RCS_CRON_SECRET as a bearer token. It sends the one
// reminder to the numbers that said yes to it, got the test a day ago and have not answered.
export const Route = createFileRoute("/api/rcs-reminders")({
  server: { handlers: {
    POST: async ({ request }) => {
      const secret = process.env["RCS_CRON_SECRET"];
      if (!secret) return Response.json({ error: "unavailable" }, { status: 503 });
      const given = /^Bearer\s+(\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
      if (!sameSecret(given, secret)) return Response.json({ error: "forbidden" }, { status: 401 });
      if (!rcsTestEnabled()) return Response.json({ sent: 0, enabled: false });
      // Reminders are marketing, so they only go out at hours when a company may text a customer.
      const hour = Number(new Date().toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", hour: "2-digit", hour12: false }));
      if (hour < 9 || hour >= 19) return Response.json({ sent: 0, quiet: true });
      let sent = 0;
      for (const phone of await dueReminders()) {
        // Recorded first: if the record cannot be written, no reminder goes out, so nobody gets two.
        if (!(await recordEvent(phone, "reminded"))) continue;
        if (await sendRcs(phone, reminderMessage)) sent++;
        else await recordEvent(phone, "failed", "Påminnelse");
      }
      return Response.json({ sent });
    },
  } },
});

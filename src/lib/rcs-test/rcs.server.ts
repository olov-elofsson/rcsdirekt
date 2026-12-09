// Server side of the test message on the start page: sends through our own messaging account and
// keeps the record in the CMS. Everything is off until the Cloud Run service has
// RCS_API_BASE_URL, RCS_API_KEY and RCS_TEST_ENABLED=1 (and LEAD_API_KEY, as the other forms).
import { plainVersion, type Content } from "./flow";

const CMS_URL = (process.env["CMS_URL"] || "https://rcsdirekt-cms-631487523529.europe-west1.run.app").replace(/\/$/, "");

type Config = { base: string; key: string; sender: string };

function config(): Config | undefined {
  const base = process.env["RCS_API_BASE_URL"]?.replace(/\/$/, "");
  const key = process.env["RCS_API_KEY"];
  // https only; plain http is for a local stand-in while developing.
  if (!base || !key || !/^(https:\/\/|http:\/\/127\.0\.0\.1:)/.test(base)) return undefined;
  return { base, key, sender: process.env["RCS_TEST_SENDER"] || "rcsdirekt" };
}

/** Whether the form should be shown and the routes should work. RCS_TEST_ENABLED is the switch for launch day. */
export function rcsTestEnabled(): boolean {
  return process.env["RCS_TEST_ENABLED"] === "1" && Boolean(config()) && Boolean(process.env["LEAD_API_KEY"]);
}

async function api(path: string, body: unknown): Promise<Response | undefined> {
  const settings = config();
  if (!settings) return undefined;
  return fetch(`${settings.base}${path}`, {
    method: "POST",
    headers: { authorization: `App ${settings.key}`, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  }).catch((error) => (console.error("RCS API call failed", path, error), undefined));
}

/** Whether the number can receive RCS from our sender right now. */
export async function canReceiveRcs(phone: string): Promise<boolean | "unknown"> {
  const sender = config()?.sender;
  const response = await api("/rcs/2/capability-check/query", { sender, phoneNumbers: [phone] });
  if (!response?.ok) {
    if (response) console.error("RCS capability check failed", response.status);
    return "unknown";
  }
  const data = (await response.json().catch(() => null)) as { capabilityCheckResults?: { phoneNumber?: string; code?: string }[] } | null;
  const code = data?.capabilityCheckResults?.[0]?.code;
  if (code !== "ENABLED") console.warn("RCS capability check", code ?? "no code");
  return code ? code === "ENABLED" : "unknown";
}

/** Sends one message. No SMS fallback: the point of the test is to see RCS. */
export async function sendRcs(phone: string, content: Content): Promise<boolean> {
  if (await sendOnce(phone, content)) return true;
  // A carousel, or a calendar or map button, may be turned down where a plain message is not;
  // then the customer gets the same answer as text with ordinary buttons.
  const plain = plainVersion(content);
  if (!plain) return false;
  console.warn("RCS rich message turned down, sending it as text");
  return sendOnce(phone, plain);
}

async function sendOnce(phone: string, content: Content): Promise<boolean> {
  const sender = config()?.sender;
  const response = await api("/rcs/2/messages", { messages: [{ sender, destinations: [{ to: phone }], content }] });
  if (!response?.ok) {
    if (response) console.error("RCS send failed", response.status, (await response.text().catch(() => "")).slice(0, 300));
    return false;
  }
  const data = (await response.json().catch(() => null)) as { messages?: { status?: { groupName?: string; description?: string } }[] } | null;
  const status = data?.messages?.[0]?.status;
  if (status?.groupName === "REJECTED") console.error("RCS send rejected", status.description ?? "");
  return status?.groupName !== "REJECTED";
}

type CmsAnswer<T> = { status: number; data: (T & { error?: string }) | null };

async function cms<T>(path: string, body: unknown): Promise<CmsAnswer<T>> {
  const key = process.env["LEAD_API_KEY"];
  if (!key) return { status: 503, data: null };
  const response = await fetch(`${CMS_URL}/api/rcs-test/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-lead-key": key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  }).catch((error) => (console.error("RCS test to CMS failed", path, error), null));
  if (!response) return { status: 502, data: null };
  return { status: response.status, data: (await response.json().catch(() => null)) as CmsAnswer<T>["data"] };
}

/**
 * Numbers that may always get the test, for our own testing: no limit per visitor and no limit
 * per day. Kept in RCS_TEST_ALWAYS_ALLOW (comma separated) rather than in the code, since the
 * repository is public.
 */
export function alwaysAllowed(phone: string): boolean {
  return (process.env["RCS_TEST_ALWAYS_ALLOW"] ?? "")
    .split(",")
    .map((item) => item.replace(/\D/g, ""))
    .some((item) => item !== "" && item === phone);
}

/** Reserves the number for a test. `recent` and `stopped` are the CMS saying no. */
export async function startTest(phone: string, remind: boolean, again = false): Promise<"ok" | "recent" | "stopped" | "unavailable"> {
  const { status, data } = await cms<{ ok?: boolean }>("start", { phone, remind, again });
  if (status === 201) return "ok";
  return data?.error === "recent" || data?.error === "stopped" ? data.error : "unavailable";
}

export type Recorded = { known: boolean; status: string | null; textReplies: number };

/** Adds a line to the number's record; the answer tells what the record said before. */
export async function recordEvent(phone: string, kind: string, text?: string): Promise<Recorded | undefined> {
  const { status, data } = await cms<Recorded>("event", { phone, kind, text });
  return status === 200 && data ? data : undefined;
}

export async function dueReminders(): Promise<string[]> {
  const { status, data } = await cms<{ phones?: string[] }>("due", {});
  return status === 200 && Array.isArray(data?.phones) ? data.phones : [];
}

/** Compares a secret without leaking where the strings differ. */
export function sameSecret(given: string | null | undefined, expected: string | undefined): boolean {
  if (!given || !expected || given.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < given.length; index++) difference |= given.charCodeAt(index) ^ expected.charCodeAt(index);
  return difference === 0;
}

/** The webhook is called with HTTP Basic; only the password matters. */
export function basicPassword(header: string | null): string | undefined {
  const match = /^Basic\s+(\S+)$/i.exec(header ?? "");
  if (!match?.[1]) return undefined;
  try {
    const decoded = atob(match[1]);
    const colon = decoded.indexOf(":");
    return colon < 0 ? undefined : decoded.slice(colon + 1);
  } catch {
    return undefined;
  }
}

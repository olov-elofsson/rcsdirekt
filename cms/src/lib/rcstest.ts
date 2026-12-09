// The test message on the start page: the website sends the RCS and receives the replies, and
// keeps the record here. Same key as /api/leads, so only the website can call these.
//
// POST /api/rcs-test/start     a number asks for the test; refuses a repeat within a day
// POST /api/rcs-test/event     something happened: a reply, a button, a stop, a failed send
// POST /api/rcs-test/due       the numbers that are due for the one reminder
import type { PayloadHandler, PayloadRequest } from 'payload'

import { keyMatches } from './leads'

const COLLECTION = 'rcstest'
const DAY_MS = 86_400_000
const LOG_MAX = 20_000
/** Swedish mobile numbers in international form without the plus, as the website normalises them. */
const PHONE = /^467\d{8}$/

/** How long after the test the reminder may go out, and when it is too late to be relevant. */
export const REMINDER_AFTER_MS = DAY_MS
export const REMINDER_BEFORE_MS = 3 * DAY_MS

type Status = 'sent' | 'replied' | 'contact' | 'done' | 'stopped' | 'failed'
type Row = {
  id: number | string
  phone: string
  status: Status
  remind?: boolean | null
  remindedAt?: string | null
  lastSentAt?: string | null
  textReplies?: number | null
  log?: string | null
}

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

const stamp = (now: Date) =>
  now.toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm', dateStyle: 'short', timeStyle: 'short' })

/** Adds a line to the log; when it is full the oldest lines go. */
export function appendLog(log: string | null | undefined, line: string, now = new Date()): string {
  const next = `${log ? `${log}\n` : ''}${stamp(now)}  ${line.replace(/\s+/g, ' ')}`
  if (next.length <= LOG_MAX) return next
  const cut = next.slice(next.length - LOG_MAX)
  return cut.slice(cut.indexOf('\n') + 1)
}

/** Whether a new test may be sent to a number that already has a row. */
export function startRefusal(row: Pick<Row, 'status' | 'lastSentAt'> | undefined, now = Date.now()): 'stopped' | 'recent' | undefined {
  if (!row) return undefined
  if (row.status === 'stopped') return 'stopped'
  if (row.status !== 'failed' && row.lastSentAt && now - Date.parse(row.lastSentAt) < DAY_MS) return 'recent'
  return undefined
}

async function body(req: PayloadRequest): Promise<Record<string, unknown> | null> {
  if (!keyMatches(req.headers.get('x-lead-key'))) return null
  return ((await req.json?.().catch(() => null)) as Record<string, unknown> | null) ?? null
}

async function find(req: PayloadRequest, phone: string): Promise<Row | undefined> {
  const found = await req.payload.find({ collection: COLLECTION, where: { phone: { equals: phone } }, limit: 1, overrideAccess: true })
  return found.docs[0] as Row | undefined
}

const forbidden = () => Response.json({ error: 'forbidden' }, { status: 403 })

export const startRcsTest: PayloadHandler = async (req) => {
  const data = await body(req)
  if (!data) return forbidden()
  const phone = text(data.phone, 20)
  if (!PHONE.test(phone)) return Response.json({ error: 'invalid' }, { status: 400 })
  const remind = data.remind === true
  const now = new Date()
  try {
    const row = await find(req, phone)
    // The website sets again for its own test numbers; a stop still holds for them.
    const refusal = data.again === true && row?.status !== 'stopped' ? undefined : startRefusal(row, now.getTime())
    if (refusal) return Response.json({ error: refusal }, { status: refusal === 'stopped' ? 409 : 429 })
    const line = `Testet beställt på startsidan${remind ? ', med ja till en påminnelse' : ''}`
    const values = { status: 'sent' as const, remind, remindedAt: null, lastSentAt: now.toISOString() }
    if (row) {
      await req.payload.update({ collection: COLLECTION, id: row.id, data: { ...values, log: appendLog(row.log, line, now) }, overrideAccess: true })
    } else {
      await req.payload.create({ collection: COLLECTION, data: { phone, ...values, textReplies: 0, log: appendLog('', line, now) }, overrideAccess: true })
    }
  } catch (error) {
    // Two requests for the same new number at once: the unique phone column lets one through.
    req.payload.logger.error({ err: error }, 'Could not start RCS test')
    return Response.json({ error: 'recent' }, { status: 429 })
  }
  return Response.json({ ok: true }, { status: 201 })
}

type Kind = 'button' | 'text' | 'contact' | 'stop' | 'failed' | 'reminded' | 'auto'
const KINDS: Kind[] = ['button', 'text', 'contact', 'stop', 'failed', 'reminded', 'auto']

const LABEL: Record<Kind, string> = {
  button: 'Kunden tryckte',
  text: 'Kunden skrev',
  contact: 'Kunden vill bli kontaktad',
  stop: 'Kunden avregistrerade sig',
  failed: 'Gick inte att skicka',
  reminded: 'Påminnelse skickad',
  auto: 'Vi svarade',
}

/** The status after an event. A stop is final, and a wish for contact is not lowered by later taps. */
export function nextStatus(current: Status, kind: Kind): Status {
  if (current === 'stopped' || kind === 'stop') return 'stopped'
  if (kind === 'contact') return 'contact'
  if (kind === 'failed') return current === 'sent' ? 'failed' : current
  if (kind === 'button' || kind === 'text') return current === 'contact' ? 'contact' : 'replied'
  return current
}

async function notify(req: PayloadRequest, phone: string, kind: Kind, detail: string): Promise<void> {
  const to = process.env.RCS_TEST_NOTIFY_EMAIL || process.env.EMAIL_FROM || 'info@rcsdirekt.se'
  const subject = kind === 'contact' ? `RCS-test: +${phone} vill bli kontaktad` : `RCS-test: svar från +${phone}`
  const lines = [
    kind === 'contact' ? `+${phone} tryckte på "Kontakta mig" i testmeddelandet från startsidan.` : `+${phone} skrev i RCS-chatten:`,
    kind === 'contact' ? '' : `"${detail}"`,
    '',
    'Hela händelseloggen finns i CMS:et under Kunder, RCS-test:',
    'https://cms.rcsdirekt.se/admin/collections/rcstest',
  ]
  await req.payload.sendEmail({ to, subject, text: lines.filter((line, index) => line || index === 2).join('\n') })
}

export const rcsTestEvent: PayloadHandler = async (req) => {
  const data = await body(req)
  if (!data) return forbidden()
  const phone = text(data.phone, 20)
  const kind = KINDS.find((item) => item === data.kind)
  if (!/^\d{6,15}$/.test(phone) || !kind) return Response.json({ error: 'invalid' }, { status: 400 })
  const detail = text(data.text, 600)
  const now = new Date()
  const line = detail ? `${LABEL[kind]}: ${detail}` : LABEL[kind]
  const inbound = kind === 'button' || kind === 'text' || kind === 'contact' || kind === 'stop'
  let row = await find(req, phone)
  const known = Boolean(row)
  const before = { status: row?.status ?? null, textReplies: row?.textReplies ?? 0 }
  try {
    if (!row) {
      // Someone wrote to the sender without ordering the test first. Only what customers do creates a row.
      if (!inbound) return Response.json({ ok: true, known, ...before })
      row = (await req.payload.create({
        collection: COLLECTION,
        data: { phone, status: 'replied', remind: false, textReplies: 0, log: appendLog('', 'Skrev till avsändaren utan att ha beställt testet', now) },
        overrideAccess: true,
      })) as Row
    }
    await req.payload.update({
      collection: COLLECTION,
      id: row.id,
      data: {
        status: nextStatus(row.status, kind),
        log: appendLog(row.log, line, now),
        ...(inbound ? { lastReplyAt: now.toISOString() } : {}),
        ...(kind === 'text' ? { textReplies: (row.textReplies ?? 0) + 1 } : {}),
        ...(kind === 'reminded' ? { remindedAt: now.toISOString() } : {}),
      },
      overrideAccess: true,
    })
  } catch (error) {
    req.payload.logger.error({ err: error }, 'Could not save RCS test event')
    return Response.json({ error: 'unavailable' }, { status: 500 })
  }
  // The answer to the website does not wait for the mail server, and a mail that fails is only logged.
  if ((kind === 'contact' || kind === 'text') && before.status !== 'stopped')
    void notify(req, phone, kind, detail).catch((error) => req.payload.logger.error({ err: error }, 'Could not send RCS test notification'))
  return Response.json({ ok: true, known, ...before })
}

export const dueRcsReminders: PayloadHandler = async (req) => {
  const data = await body(req)
  if (!data) return forbidden()
  const now = Date.now()
  const found = await req.payload.find({
    collection: COLLECTION,
    where: {
      and: [
        { status: { equals: 'sent' } },
        { remind: { equals: true } },
        { remindedAt: { exists: false } },
        { lastSentAt: { less_than: new Date(now - REMINDER_AFTER_MS).toISOString() } },
        { lastSentAt: { greater_than: new Date(now - REMINDER_BEFORE_MS).toISOString() } },
      ],
    },
    limit: 50,
    sort: 'lastSentAt',
    overrideAccess: true,
  })
  return Response.json({ phones: found.docs.map((doc) => (doc as Row).phone) })
}

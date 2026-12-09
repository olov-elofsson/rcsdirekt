// POST /api/leads: the website forwards contact, sign-up and webinar forms here.
// Only the website knows LEAD_API_KEY, so the endpoint cannot be used directly.
import { timingSafeEqual } from 'crypto'
import type { PayloadHandler } from 'payload'

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

export function keyMatches(given: string | null): boolean {
  const expected = process.env.LEAD_API_KEY
  if (!expected || !given) return false
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export const createLead: PayloadHandler = async (req) => {
  if (!keyMatches(req.headers.get('x-lead-key'))) return Response.json({ error: 'forbidden' }, { status: 403 })
  const body = (await req.json?.().catch(() => null)) as Record<string, unknown> | null
  if (!body) return Response.json({ error: 'invalid' }, { status: 400 })
  const type = body.type === 'signup' || body.type === 'webinar' ? body.type : 'contact'
  const data = {
    type,
    status: 'new',
    name: text(body.name, 100),
    company: text(body.company, 120),
    email: text(body.email, 255),
    phone: text(body.phone, 30),
    message: text(body.message, 1000),
  } as const
  if (!data.name || !data.email) return Response.json({ error: 'invalid' }, { status: 400 })
  try {
    await req.payload.create({ collection: 'forfragningar', data, overrideAccess: true })
  } catch (error) {
    req.payload.logger.error({ err: error }, 'Could not save inquiry')
    return Response.json({ error: 'invalid' }, { status: 400 })
  }
  req.payload.logger.info(`New inquiry (${type}) from ${data.email}`)
  return Response.json({ ok: true }, { status: 201 })
}

// POST /api/onboarding: the start-up guide on the website sends its answers here as multipart
// form data, with the files the customer chose. Same key as /api/leads. The files are saved in
// the private collection Underlag and linked to an inquiry of the type onboarding.
const ONBOARDING_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime', 'application/pdf']
export const ONBOARDING_LIMITS = { files: 8, fileBytes: 20 * 1024 * 1024, totalBytes: 28 * 1024 * 1024 }

export const createOnboarding: PayloadHandler = async (req) => {
  if (!keyMatches(req.headers.get('x-lead-key'))) return Response.json({ error: 'forbidden' }, { status: 403 })
  const form = await req.formData?.().catch(() => null)
  if (!form) return Response.json({ error: 'invalid' }, { status: 400 })
  const data = {
    type: 'onboarding',
    status: 'new',
    name: text(form.get('name'), 100),
    company: text(form.get('company'), 120),
    email: text(form.get('email'), 255),
    phone: text(form.get('phone'), 30),
    message: text(form.get('message'), 8000),
  } as const
  if (!data.name || !data.email || !data.company) return Response.json({ error: 'invalid' }, { status: 400 })
  const files = form.getAll('files').filter((item): item is File => typeof item === 'object' && item !== null && 'arrayBuffer' in item)
  const purposes = form.getAll('purposes').map((item) => text(item, 60))
  const total = files.reduce((sum, file) => sum + file.size, 0)
  if (
    files.length > ONBOARDING_LIMITS.files ||
    total > ONBOARDING_LIMITS.totalBytes ||
    files.some((file) => file.size > ONBOARDING_LIMITS.fileBytes || !ONBOARDING_TYPES.includes(file.type))
  )
    return Response.json({ error: 'files' }, { status: 400 })
  try {
    const ids: (number | string)[] = []
    for (const [index, file] of files.entries()) {
      const saved = await req.payload.create({
        collection: 'underlag',
        data: { purpose: purposes[index] ?? '' },
        file: { data: Buffer.from(await file.arrayBuffer()), mimetype: file.type, name: file.name || `fil-${index + 1}`, size: file.size },
        overrideAccess: true,
      })
      ids.push(saved.id)
    }
    await req.payload.create({ collection: 'forfragningar', data: { ...data, files: ids } as never, overrideAccess: true })
  } catch (error) {
    req.payload.logger.error({ err: error }, 'Could not save onboarding answers')
    return Response.json({ error: 'invalid' }, { status: 400 })
  }
  req.payload.logger.info(`New onboarding answers from ${data.email} with ${files.length} files`)
  return Response.json({ ok: true }, { status: 201 })
}

import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

// Our RCS customers in Infobip as a start for Kunder (owner's wish, December 2026). Sender status
// from each account's RCS sender on 17 December 2026; Cardell and Wallenstedt have accounts this
// project cannot read, so only their names are added. Adds a customer only if none has the name.
const CUSTOMERS = [
  {
    name: 'Nercia',
    status: 'active',
    sender: 'approved',
    rhythm: 'month',
    note: 'Nercia Utbildning AB. Avsändaren Nercia är lanserad i Infobip.',
    sent: { name: 'Kundcase och liknande kurser', sendAt: '2026-12-01T09:00:00.000Z', messageType: 'conversation' },
  },
  { name: 'Maptun', status: 'onboarding', sender: 'submitted', rhythm: 'month', note: 'Maptun Performance AB. Avsändaren Maptun väntar på lansering i Infobip.' },
  { name: 'Big Bowl', status: 'onboarding', sender: 'none', rhythm: 'month', note: 'Konto i Infobip, ingen RCS-avsändare än.' },
  { name: 'Cardell', status: 'onboarding', sender: 'none', rhythm: 'month', note: 'Fyll i avsändarens status från Infobip.' },
  { name: 'Wallenstedt', status: 'onboarding', sender: 'none', rhythm: 'month', note: 'Fyll i avsändarens status från Infobip.' },
] as const

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const { sent, ...customer } of CUSTOMERS as readonly any[]) {
    const found = await payload.find({ collection: 'kunder', where: { name: { equals: customer.name } }, limit: 1, depth: 0, req })
    if (found.docs.length) continue
    const created = await payload.create({ collection: 'kunder', data: customer, req })
    if (sent) await payload.create({ collection: 'kampanjer', data: { ...sent, customer: created.id, status: 'sent' }, req })
  }
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  // Removes only customers that still look exactly as added, with their campaigns.
  for (const { name, note } of CUSTOMERS) {
    const found = await payload.find({ collection: 'kunder', where: { and: [{ name: { equals: name } }, { note: { equals: note } }] }, limit: 1, depth: 0, req })
    const doc = found.docs[0]
    if (!doc) continue
    await payload.delete({ collection: 'kampanjer', where: { customer: { equals: doc.id } }, req })
    await payload.delete({ collection: 'kunder', id: doc.id, req })
  }
}

import type { CollectionAfterChangeHook, CollectionConfig } from 'payload'

import { loggedIn } from '../lib/access'
import { RHYTHMS } from '../lib/customers'

// The RCS customers we plan campaigns for (owner's wish, December 2026). Kundöversikt
// (components/admin/CustomerOverview.tsx) shows who needs a campaign planned and what is coming.
export const Customers: CollectionConfig = {
  slug: 'kunder',
  labels: { singular: 'Kund', plural: 'Kunder' },
  admin: {
    group: 'Kunder',
    useAsTitle: 'name',
    defaultColumns: ['name', 'status', 'sender', 'rhythm', 'owner'],
    description: 'Företagen som skickar RCS genom oss. Kundöversikten visar vilka som behöver en ny kampanj.',
  },
  defaultSort: 'name',
  access: { read: loggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  fields: [
    { name: 'name', label: 'Kund', type: 'text', required: true, maxLength: 120 },
    {
      type: 'row',
      fields: [
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          required: true,
          defaultValue: 'onboarding',
          admin: { components: { Cell: '/components/admin/Chip#Chip' } },
          options: [
            { label: 'Startar', value: 'onboarding' },
            { label: 'Aktiv', value: 'active' },
            { label: 'Pausad', value: 'paused' },
            { label: 'Avslutad', value: 'ended' },
          ],
        },
        {
          name: 'sender',
          label: 'Avsändare',
          type: 'select',
          required: true,
          defaultValue: 'none',
          admin: { components: { Cell: '/components/admin/Chip#Chip' }, description: 'Var registreringen av kundens RCS-agent står.' },
          options: [
            { label: 'Ej påbörjad', value: 'none' },
            { label: 'Inskickad', value: 'submitted' },
            { label: 'Godkänd', value: 'approved' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'rhythm',
          label: 'Skickar ungefär',
          type: 'select',
          defaultValue: 'month',
          options: RHYTHMS.map(({ label, value }) => ({ label, value })),
          admin: { description: 'Styr när kunden dyker upp under Behöver planeras.' },
        },
        { name: 'owner', label: 'Ansvarig', type: 'relationship', relationTo: 'users' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'contactName', label: 'Kontaktperson', type: 'text', maxLength: 100 },
        { name: 'email', label: 'E-post', type: 'email' },
        { name: 'phone', label: 'Telefon', type: 'text', maxLength: 30 },
      ],
    },
    { name: 'inquiry', label: 'Från förfrågan', type: 'relationship', relationTo: 'forfragningar' },
    { name: 'note', label: 'Intern anteckning', type: 'textarea' },
    {
      name: 'campaigns',
      label: 'Kampanjer',
      type: 'join',
      collection: 'kampanjer',
      on: 'customer',
      defaultSort: '-sendAt',
      admin: { defaultColumns: ['name', 'sendAt', 'status', 'messageType'] },
    },
  ],
}

/** When an inquiry is marked Kund, the customer is created with its contact details, once. */
export const createCustomerFromInquiry: CollectionAfterChangeHook = async ({ doc, previousDoc, req, operation }) => {
  if (operation !== 'update' || doc.status !== 'customer' || previousDoc?.status === 'customer') return doc
  const existing = await req.payload.count({ collection: 'kunder', where: { inquiry: { equals: doc.id } }, req })
  if (existing.totalDocs) return doc
  await req.payload.create({
    collection: 'kunder',
    data: {
      name: doc.company || doc.name,
      status: 'onboarding',
      sender: 'none',
      rhythm: 'month',
      contactName: doc.name,
      email: doc.email,
      phone: doc.phone,
      inquiry: doc.id,
      owner: typeof doc.owner === 'object' ? doc.owner?.id : doc.owner,
    },
    req,
  })
  return doc
}

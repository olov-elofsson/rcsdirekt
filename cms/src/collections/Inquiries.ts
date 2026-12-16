import type { CollectionConfig } from 'payload'

import { loggedIn } from '../lib/access'
import { createCustomerFromInquiry } from './Customers'

// Messages from the contact form, account requests from "Skapa konto", webinar sign-ups and the answers
// from the start-up guide (/uppstart) on the website. The website sends them through /api/leads and
// /api/onboarding; nobody creates them by hand.
export const Inquiries: CollectionConfig = {
  slug: 'forfragningar',
  labels: { singular: 'Förfrågan', plural: 'Förfrågningar' },
  admin: {
    group: 'Kunder',
    useAsTitle: 'name',
    defaultColumns: ['name', 'company', 'type', 'status', 'owner', 'followUp', 'createdAt'],
    description: 'Det som kommer in från sajten: kontakt, nya konton, webinaranmälningar och uppstartsguiden. Sätt status och ansvarig, och ett datum om någon ska höra av sig igen.',
  },
  defaultSort: '-createdAt',
  hooks: { afterChange: [createCustomerFromInquiry] },
  access: { read: loggedIn, create: () => false, update: loggedIn, delete: loggedIn },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          label: 'Typ',
          type: 'select',
          required: true,
          options: [
            { label: 'Kontakt', value: 'contact' },
            { label: 'Skapa konto', value: 'signup' },
            { label: 'Webinar', value: 'webinar' },
            { label: 'Uppstart', value: 'onboarding' },
          ],
          admin: { readOnly: true, components: { Cell: '/components/admin/Chip#Chip' } },
        },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          admin: { components: { Cell: '/components/admin/Chip#Chip' } },
          required: true,
          defaultValue: 'new',
          // The steps of a lead, so the CMS can stand in for a CRM while there are few customers.
          options: [
            { label: 'Ny', value: 'new' },
            { label: 'Kontaktad', value: 'contacted' },
            { label: 'Pågår', value: 'ongoing' },
            { label: 'Kund', value: 'customer' },
            { label: 'Ej aktuell', value: 'lost' },
            { label: 'Hanterad', value: 'done' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'owner', label: 'Ansvarig', type: 'relationship', relationTo: 'users' },
        {
          name: 'followUp',
          label: 'Följ upp',
          type: 'date',
          admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' }, description: 'Dagen då någon ska höra av sig igen.' },
        },
      ],
    },
    { name: 'name', label: 'Namn', type: 'text', required: true, maxLength: 100, admin: { readOnly: true } },
    { name: 'company', label: 'Företag', type: 'text', maxLength: 120, admin: { readOnly: true } },
    {
      type: 'row',
      fields: [
        { name: 'email', label: 'E-post', type: 'email', required: true, admin: { readOnly: true } },
        { name: 'phone', label: 'Telefon', type: 'text', maxLength: 30, admin: { readOnly: true } },
      ],
    },
    // The start-up guide sends all its answers here, so it needs more room than the other forms.
    { name: 'message', label: 'Meddelande', type: 'textarea', maxLength: 8000, admin: { readOnly: true } },
    {
      name: 'files',
      label: 'Filer',
      type: 'relationship',
      relationTo: 'underlag',
      hasMany: true,
      admin: { readOnly: true, condition: (data) => data?.type === 'onboarding' },
    },
    { name: 'note', label: 'Intern anteckning', type: 'textarea', admin: { description: 'Syns bara här i CMS:et.' } },
  ],
}

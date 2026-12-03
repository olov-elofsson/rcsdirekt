import type { CollectionConfig } from 'payload'

import { loggedIn } from '../lib/access'

// Messages from the contact form, account requests from "Skapa konto", webinar sign-ups and the answers
// from the start-up guide (/uppstart) on the website. The website sends them through /api/leads and
// /api/onboarding; nobody creates them by hand.
export const Inquiries: CollectionConfig = {
  slug: 'forfragningar',
  labels: { singular: 'Förfrågan', plural: 'Förfrågningar' },
  admin: {
    group: 'Kunder',
    useAsTitle: 'name',
    defaultColumns: ['name', 'company', 'type', 'status', 'createdAt'],
    description: 'Meddelanden från kontaktformuläret, kontoförfrågningar, webinaranmälningar och svar från uppstartsguiden på rcsdirekt.se. Markera dem som hanterade när ni har svarat.',
  },
  defaultSort: '-createdAt',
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
          admin: { readOnly: true },
        },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          required: true,
          defaultValue: 'new',
          options: [
            { label: 'Ny', value: 'new' },
            { label: 'Hanterad', value: 'done' },
          ],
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

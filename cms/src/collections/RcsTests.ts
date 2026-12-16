import type { CollectionConfig } from 'payload'

import { loggedIn } from '../lib/access'

// One row per phone number that asked for the test message on the start page. The website creates
// and updates the rows through /api/rcs-test/* (cms/src/lib/rcstest.ts); nobody creates them by hand.
export const RcsTests: CollectionConfig = {
  slug: 'rcstest',
  labels: { singular: 'Test från startsidan', plural: 'Tester från startsidan' },
  admin: {
    group: 'Kunder',
    useAsTitle: 'phone',
    defaultColumns: ['phone', 'status', 'lastReplyAt', 'createdAt'],
    description:
      'Nummer som har provat RCS på startsidan. "Vill bli kontaktad" betyder att personen har tryckt på Kontakta mig och väntar på att ni hör av er.',
  },
  defaultSort: '-updatedAt',
  access: { read: loggedIn, create: () => false, update: loggedIn, delete: loggedIn },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'phone', label: 'Nummer', type: 'text', required: true, unique: true, index: true, maxLength: 20, admin: { readOnly: true } },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          admin: { components: { Cell: '/components/admin/Chip#Chip' } },
          required: true,
          defaultValue: 'sent',
          options: [
            { label: 'Skickat', value: 'sent' },
            { label: 'Har svarat', value: 'replied' },
            { label: 'Vill bli kontaktad', value: 'contact' },
            { label: 'Hanterad', value: 'done' },
            { label: 'Avregistrerad', value: 'stopped' },
            { label: 'Gick inte att skicka', value: 'failed' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'lastSentAt', label: 'Testet skickat', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
        { name: 'lastReplyAt', label: 'Senaste svar', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'remind',
          label: 'Har sagt ja till en påminnelse',
          type: 'checkbox',
          defaultValue: false,
          admin: { readOnly: true },
        },
        { name: 'remindedAt', label: 'Påminnelse skickad', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
      ],
    },
    { name: 'textReplies', type: 'number', defaultValue: 0, admin: { hidden: true } },
    {
      name: 'log',
      label: 'Händelser',
      type: 'textarea',
      maxLength: 20000,
      admin: { readOnly: true, rows: 12, description: 'Det som har skickats och det kunden har svarat, äldst först.' },
    },
    { name: 'note', label: 'Intern anteckning', type: 'textarea', admin: { description: 'Syns bara här i CMS:et.' } },
  ],
}

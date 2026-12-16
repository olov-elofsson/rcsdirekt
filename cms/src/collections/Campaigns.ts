import type { CollectionConfig } from 'payload'

import { loggedIn } from '../lib/access'

// RCS campaigns planned for customers (owner's wish, December 2026). Planning only: the send itself
// is made in the messaging portal, as before. The calendar (components/admin/CampaignCalendar.tsx)
// shows these by day.
export const Campaigns: CollectionConfig = {
  slug: 'kampanjer',
  labels: { singular: 'Kampanj', plural: 'Kampanjer' },
  admin: {
    group: 'Kunder',
    useAsTitle: 'name',
    defaultColumns: ['name', 'customer', 'sendAt', 'status', 'messageType', 'owner'],
    description: 'Planerade RCS-utskick. Själva utskicket görs i portalen. Se dem per dag i Kampanjkalendern.',
  },
  defaultSort: 'sendAt',
  access: { read: loggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  fields: [
    { name: 'name', label: 'Namn', type: 'text', required: true, maxLength: 120 },
    {
      type: 'row',
      fields: [
        { name: 'customer', label: 'Kund', type: 'text', required: true, maxLength: 120 },
        {
          name: 'contact',
          label: 'Kontakt i CRM:et',
          type: 'relationship',
          relationTo: 'forfragningar',
          admin: { description: 'Förfrågan som kampanjen hör till, om det finns en.' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'sendAt',
          label: 'Skickas',
          type: 'date',
          index: true,
          admin: { date: { pickerAppearance: 'dayAndTime', timeIntervals: 15, displayFormat: 'd MMM yyyy HH:mm' } },
        },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          required: true,
          defaultValue: 'idea',
          admin: { components: { Cell: '/components/admin/Chip#Chip' } },
          options: [
            { label: 'Idé', value: 'idea' },
            { label: 'Utkast', value: 'draft' },
            { label: 'Hos kunden', value: 'review' },
            { label: 'Godkänd', value: 'approved' },
            { label: 'Skickad', value: 'sent' },
            { label: 'Inställd', value: 'cancelled' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'messageType',
          label: 'Meddelandetyp',
          type: 'select',
          admin: { components: { Cell: '/components/admin/Chip#Chip' } },
          options: [
            { label: 'Basic', value: 'basic' },
            { label: 'Single', value: 'single' },
            { label: 'Conversation', value: 'conversation' },
          ],
        },
        { name: 'owner', label: 'Ansvarig', type: 'relationship', relationTo: 'users' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'audience', label: 'Mottagare', type: 'text', maxLength: 200, admin: { description: 'Vilken lista eller grupp, i ord.' } },
        { name: 'recipients', label: 'Antal mottagare', type: 'number', min: 0 },
      ],
    },
    { name: 'text', label: 'Meddelandetext', type: 'textarea', maxLength: 3000 },
    { name: 'image', label: 'Bild eller film', type: 'upload', relationTo: 'underlag' },
    {
      name: 'buttons',
      label: 'Knappar',
      type: 'array',
      maxRows: 4,
      labels: { singular: 'Knapp', plural: 'Knappar' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', label: 'Text på knappen', type: 'text', required: true, maxLength: 25 },
            { name: 'action', label: 'Vad den gör', type: 'text', maxLength: 300, admin: { description: 'Länk, telefonnummer eller svar.' } },
          ],
        },
      ],
    },
    { name: 'fallback', label: 'Reservtext (SMS)', type: 'textarea', maxLength: 1000, admin: { description: 'Går som SMS till dem som inte kan ta emot RCS.' } },
    { name: 'note', label: 'Intern anteckning', type: 'textarea' },
  ],
}

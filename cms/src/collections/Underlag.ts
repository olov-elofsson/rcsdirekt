import type { CollectionConfig } from 'payload'

import { loggedIn } from '../lib/access'

// Files customers send with the start-up guide on rcsdirekt.se/uppstart: logo, banner and the
// pictures or film for the first campaign. Private: only logged-in users can see them, and they
// are never published on the website. Created only by the /api/onboarding endpoint.
export const Underlag: CollectionConfig = {
  slug: 'underlag',
  labels: { singular: 'Underlag', plural: 'Underlag' },
  admin: {
    group: 'Kunder',
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'purpose', 'createdAt'],
    description: 'Filer från uppstartsguiden. De hör till en förfrågan av typen Uppstart.',
  },
  defaultSort: '-createdAt',
  access: { read: loggedIn, create: () => false, update: loggedIn, delete: loggedIn },
  upload: {
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime', 'application/pdf'],
  },
  fields: [{ name: 'purpose', label: 'Används till', type: 'text', admin: { readOnly: true } }],
}

import type { CollectionConfig } from 'payload'

import { loggedIn } from '../lib/access'

// Files customers send with the start-up guide on rcsdirekt.se/uppstart: logo, banner and the
// pictures or film for the first campaign. Private: only logged-in users can see them, and they
// are never published on the website. Created by the /api/onboarding endpoint, and by logged-in
// users who attach material to a planned campaign (Kampanjer).
export const Underlag: CollectionConfig = {
  slug: 'underlag',
  labels: { singular: 'Kundfil', plural: 'Kundfiler' },
  admin: {
    group: 'Kunder',
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'purpose', 'createdAt'],
    description: 'Logotyper, bilder och filer från kunderna, från uppstartsguiden eller till en kampanj. De publiceras aldrig på sajten.',
  },
  defaultSort: '-createdAt',
  access: { read: loggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  upload: {
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime', 'application/pdf'],
  },
  fields: [{ name: 'purpose', label: 'Används till', type: 'text', admin: { readOnly: true } }],
}

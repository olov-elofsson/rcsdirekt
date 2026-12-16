import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { gcsStorage } from '@payloadcms/storage-gcs'
import { en } from '@payloadcms/translations/languages/en'
import { sv } from '@payloadcms/translations/languages/sv'
import path from 'path'
import { buildConfig, type CollectionConfig, type GlobalConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Articles } from './collections/Articles'
import { Inquiries } from './collections/Inquiries'
import { RcsTests } from './collections/RcsTests'
import { Campaigns } from './collections/Campaigns'
import { Customers } from './collections/Customers'
import { Underlag } from './collections/Underlag'
import { Media } from './collections/Media'
import { Sources } from './collections/Sources'
import { Users } from './collections/Users'
import { Webinars } from './collections/Webinars'
import { Juridiskt } from './globals/Juridiskt'
import { Priser } from './globals/Priser'
import { Startsida } from './globals/Startsida'
import { rebuildAfterChange, rebuildAfterDelete, rebuildAfterGlobalChange } from './lib/rebuild'
import { createLead, createOnboarding } from './lib/leads'
import { dueRcsReminders, rcsTestEvent, startRcsTest } from './lib/rcstest'
import { buildSiteContent } from './lib/siteContent'

import { migrations } from './migrations'
import { seedIfEmpty } from './seed/seed'

// The endpoint is public, so repeated calls share one result for a few seconds. Builds fetch
// tens of seconds after a save, well after this expires.
const SITE_CONTENT_TTL_MS = 10_000
let siteContent: { at: number; value: ReturnType<typeof buildSiteContent> } | undefined
function cachedSiteContent(payload: Parameters<typeof buildSiteContent>[0]) {
  if (!siteContent || Date.now() - siteContent.at > SITE_CONTENT_TTL_MS) {
    const value = buildSiteContent(payload)
    siteContent = { at: Date.now(), value }
    value.catch(() => { if (siteContent?.value === value) siteContent = undefined })
  }
  return siteContent.value
}

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Every content change starts a new build of the website.
const publishing = (collection: CollectionConfig): CollectionConfig => ({
  ...collection,
  hooks: {
    ...collection.hooks,
    afterChange: [...(collection.hooks?.afterChange ?? []), rebuildAfterChange],
    afterDelete: [...(collection.hooks?.afterDelete ?? []), rebuildAfterDelete],
  },
})
const publishingGlobal = (global: GlobalConfig): GlobalConfig => ({
  ...global,
  hooks: { ...global.hooks, afterChange: [...(global.hooks?.afterChange ?? []), rebuildAfterGlobalChange] },
})

// The CMS answers on cms.rcsdirekt.se and on its Cloud Run address. serverURL stays unset so the
// admin calls the API on whichever address it was opened from; both are trusted for cookie logins.
const trustedOrigins = [
  process.env.SERVER_URL,
  'https://cms.rcsdirekt.se',
  'https://rcsdirekt-cms-631487523529.europe-west1.run.app',
  'http://localhost:3000',
].filter((origin): origin is string => Boolean(origin))

// Email (password resets) goes out over SMTP once SMTP_HOST, SMTP_USER and SMTP_PASS are set on the
// Cloud Run service; SMTP_PORT defaults to 587 (STARTTLS) and EMAIL_FROM to info@rcsdirekt.se. Without
// them Payload only writes the email to the log, as before.
const smtp = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
const smtpPort = Number(process.env.SMTP_PORT || 587)
const email = smtp
  ? nodemailerAdapter({
      defaultFromAddress: process.env.EMAIL_FROM || 'info@rcsdirekt.se',
      defaultFromName: 'rcsdirekt.se',
      transportOptions: {
        host: process.env.SMTP_HOST,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      },
    })
  : undefined

export default buildConfig({
  ...(email ? { email } : {}),
  csrf: trustedOrigins,
  secret: process.env.PAYLOAD_SECRET || '',
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' | rcsdirekt.se CMS' },
    // The site's design (custom.scss); only the light theme is styled.
    theme: 'light',
    // Payload's own avatar; the default one is loaded from Gravatar.
    avatar: 'default',
    components: {
      graphics: { Logo: '/components/admin/Brand#Logo', Icon: '/components/admin/Brand#Icon' },
      beforeDashboard: ['/components/admin/Greeting#Greeting'],
      beforeNavLinks: ['/components/admin/Brand#NavTop'],
      views: {
        kundoversikt: { Component: '/components/admin/CustomerOverview#CustomerOverview', path: '/kundoversikt' },
        kampanjkalender: { Component: '/components/admin/CampaignCalendar#CampaignCalendar', path: '/kampanjkalender' },
      },
    },
    importMap: { baseDir: path.resolve(dirname) },
  },
  i18n: { supportedLanguages: { sv, en }, fallbackLanguage: 'sv' },
  // The order is the menu's: customers first, then what the website shows, then settings.
  collections: [
    Customers,
    Campaigns,
    Inquiries,
    RcsTests,
    Underlag,
    publishing(Articles),
    publishing(Sources),
    publishing(Media),
    publishing(Webinars),
    Users,
  ],
  globals: [publishingGlobal(Startsida), publishingGlobal(Priser), publishingGlobal(Juridiskt)],
  endpoints: [
    {
      // Public: the website reads its content from here while it is being built.
      path: '/site-content',
      method: 'get',
      // x-cms-migration: the newest migration this revision has applied, so a site build can
      // wait for a new content migration before it reads the content (scripts/fetch-content.ts).
      handler: async (req) =>
        Response.json(await cachedSiteContent(req.payload), {
          headers: { 'cache-control': 'no-store', 'x-cms-migration': migrations.at(-1)?.name ?? '' },
        }),
    },
    { path: '/leads', method: 'post', handler: createLead },
    { path: '/onboarding', method: 'post', handler: createOnboarding },
    // The test message on the start page (lib/rcstest.ts).
    { path: '/rcs-test/start', method: 'post', handler: startRcsTest },
    { path: '/rcs-test/event', method: 'post', handler: rcsTestEvent },
    { path: '/rcs-test/due', method: 'post', handler: dueRcsReminders },
  ],
  graphQL: { disable: true },
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    // Production applies the committed migrations on start instead of pushing schema changes.
    push: process.env.NODE_ENV !== 'production',
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [
    gcsStorage({
      enabled: Boolean(process.env.GCS_BUCKET),
      bucket: process.env.GCS_BUCKET || '',
      options: { projectId: process.env.GOOGLE_CLOUD_PROJECT },
      collections: { media: { prefix: 'cms-media' }, underlag: { prefix: 'cms-underlag' } },
    }),
  ],
  onInit: async (payload) => {
    await seedIfEmpty(payload)
  },
})

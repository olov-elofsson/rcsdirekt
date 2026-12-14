import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { triggerSiteRebuild } from '../lib/rebuild'

// Content change (owner's request, December 2026): the hero heading says what the customer gets,
// and the shared questions answer what happens when a phone has no RCS. Changes only the exact
// previous wording, so later edits in the CMS are kept.
export const HERO = {
  old: { title: 'RCS för företag', highlight: 'i Sverige' },
  new: { title: 'Ert namn', highlight: 'i stället för ett nummer' },
}
const OLD_TEXT =
  'Skicka RCS från webben eller via API, med bilder, knappar och verifierad avsändare. Från 0,316 SEK per meddelande och utan månadsavgift.'
export const NEW_TEXT =
  'Skicka RCS till kunder i Sverige från webben eller via API, med bilder, knappar och verifierad avsändare. Från 0,316 SEK per meddelande och utan månadsavgift.'

export const FALLBACK_QUESTION = {
  question: 'Vad händer om mottagaren inte har RCS?',
  answer:
    'Ni kan lägga till en reservtext som skickas som SMS till telefoner som inte tar emot RCS. Utan reservtext får de inget meddelande. Innan ni skickar ser ni hur många som får RCS och hur många som får SMS. [Läs mer om mottagare utan RCS](/blogg/mottagare-utan-rcs)',
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const context = { skipRebuild: true }
  let changed = false

  const startsida = (await payload.findGlobal({ slug: 'startsida', depth: 0, req })) as Record<string, any>
  const hero = { ...startsida.hero }
  const seo = { ...startsida.seo }
  if (hero.title === HERO.old.title && hero.highlight === HERO.old.highlight) Object.assign(hero, HERO.new)
  if (hero.description === OLD_TEXT) hero.description = NEW_TEXT
  if (seo.description === OLD_TEXT) seo.description = NEW_TEXT
  if (JSON.stringify(hero) !== JSON.stringify(startsida.hero) || JSON.stringify(seo) !== JSON.stringify(startsida.seo)) {
    await payload.updateGlobal({ slug: 'startsida', req, context, data: { hero, seo } as never })
    changed = true
  }

  const priser = (await payload.findGlobal({ slug: 'priser', depth: 0, req })) as Record<string, any>
  const faq: { question: string }[] = priser.faq ?? []
  if (!faq.some((item) => item.question === FALLBACK_QUESTION.question)) {
    await payload.updateGlobal({ slug: 'priser', req, context, data: { faq: [...faq, FALLBACK_QUESTION] } as never })
    changed = true
  }

  if (!changed) {
    payload.logger.info('Migration: start page copy already changed.')
    return
  }
  payload.logger.info('Migration: hero heading and the question about phones without RCS.')
  await triggerSiteRebuild(req, 'migration: start page copy')
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: the earlier text is in git history if it is ever needed.
}

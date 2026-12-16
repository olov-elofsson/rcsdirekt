import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import { triggerSiteRebuild } from '../lib/rebuild'
import { FALLBACK_QUESTION, HERO, NEW_TEXT } from './20261214_100000_home_copy'

// Content change (owner's decision, December 2026): the start page goes back to the copy it had
// before 20261214_100000_home_copy. Changes only that migration's exact wording.
const OLD_TEXT =
  'Skicka RCS från webben eller via API, med bilder, knappar och verifierad avsändare. Från 0,316 SEK per meddelande och utan månadsavgift.'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const context = { skipRebuild: true }
  let changed = false

  const startsida = (await payload.findGlobal({ slug: 'startsida', depth: 0, req })) as Record<string, any>
  const hero = { ...startsida.hero }
  const seo = { ...startsida.seo }
  if (hero.title === HERO.new.title && hero.highlight === HERO.new.highlight) Object.assign(hero, HERO.old)
  if (hero.description === NEW_TEXT) hero.description = OLD_TEXT
  if (seo.description === NEW_TEXT) seo.description = OLD_TEXT
  if (JSON.stringify(hero) !== JSON.stringify(startsida.hero) || JSON.stringify(seo) !== JSON.stringify(startsida.seo)) {
    await payload.updateGlobal({ slug: 'startsida', req, context, data: { hero, seo } as never })
    changed = true
  }

  const priser = (await payload.findGlobal({ slug: 'priser', depth: 0, req })) as Record<string, any>
  const faq: { question: string; answer: string }[] = priser.faq ?? []
  const kept = faq.filter((item) => !(item.question === FALLBACK_QUESTION.question && item.answer === FALLBACK_QUESTION.answer))
  if (kept.length !== faq.length) {
    await payload.updateGlobal({ slug: 'priser', req, context, data: { faq: kept } as never })
    changed = true
  }

  if (!changed) {
    payload.logger.info('Migration: start page copy already restored.')
    return
  }
  payload.logger.info('Migration: start page copy restored.')
  await triggerSiteRebuild(req, 'migration: restore start page copy')
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: the earlier text is in git history if it is ever needed.
}

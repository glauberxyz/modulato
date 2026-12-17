import { CHAPTERS } from '../../lib/chapters'

export function meta() {
  return {
    title: 'Docs — Modulato',
    description: CHAPTERS[0].summary,
  }
}

export const scroll = { restore: false }

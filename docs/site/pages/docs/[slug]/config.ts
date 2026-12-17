import type { LoadArgs } from 'modulato'
import { CHAPTERS } from '../../../lib/chapters'

export function load({ params }: LoadArgs) {
  return { slug: params.slug }
}

export function meta({ props }: LoadArgs & { props: ReturnType<typeof load> }) {
  const chapter = CHAPTERS.find((c) => c.slug === props.slug)
  return {
    title: `${chapter?.title ?? 'Not found'} — Modulato docs`,
    description: chapter?.summary,
  }
}

// A chapter always opens at its top — Back included.
export const scroll = { restore: false }

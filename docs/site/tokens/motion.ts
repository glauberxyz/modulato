import { motion } from 'modulato'

/**
 * Shell motion — the docs sidebar and the chapter-to-chapter transition.
 * Transition values drive WAAPI (`element.animate`), so they are
 * milliseconds and CSS easings; the sidebar indicator is GSAP (seconds).
 */
export default motion({
  // Chapter → chapter. The sidebar stays put (it is the shell); only the
  // article swaps: the old one lets go fast, the new one rises in.
  chapter: {
    exit: { duration: 160, ease: 'ease-out' },
    enter: { delay: 80, duration: 620, y: 14, ease: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    reduced: { exit: { duration: 0 }, enter: { delay: 0, duration: 0, y: 0 } },
  },
  // The bar beside the active chapter, sliding the moment navigation starts.
  indicator: {
    duration: 0.55,
    ease: 'expo.out',
    reduced: { duration: 0 },
  },
})

export const keywords: Record<string, string[]> = {
  chapter: ['docs page change', 'chapter swap', 'article fade'],
  indicator: ['sidebar marker', 'active chapter', 'docs nav'],
}

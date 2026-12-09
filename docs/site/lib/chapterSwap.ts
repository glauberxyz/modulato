import { resolveTokens } from 'modulato'
import tokens from '../tokens/motion'

interface Side {
  element: HTMLElement
}

/**
 * Chapter → chapter. The sidebar is shell and does not move, so only the
 * article changes hands: the old page lets go quickly and the new article
 * rises in. Animations start synchronously so the reveal frame is frame 0.
 */
export async function chapterSwap({ from, to }: { from: Side; to: Side }) {
  const { exit, enter } = resolveTokens(tokens).chapter
  const article = to.element.querySelector<HTMLElement>('.docs-page__article') ?? to.element
  await Promise.all([
    from.element.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: exit.duration,
      easing: exit.ease,
      fill: 'forwards',
    }).finished,
    article.animate(
      [
        { opacity: 0, transform: `translateY(${enter.y}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { delay: enter.delay, duration: enter.duration, easing: enter.ease, fill: 'backwards' },
    ).finished,
  ]).catch(() => {})
}

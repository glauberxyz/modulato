import { ArrowLeft, ArrowRight } from 'lucide-react'
import { CHAPTERS, chapterHref } from './chapters'
import { CONTENT } from '../chapters'
import './docs-page.scss'

/** One docs chapter: the centered article column, plus prev/next. */
export function DocsPage({ slug }: { slug: string }) {
  const index = CHAPTERS.findIndex((c) => c.slug === slug)
  const chapter = CHAPTERS[index]
  const Body = chapter && CONTENT[chapter.slug]
  const prev = CHAPTERS[index - 1]
  const next = CHAPTERS[index + 1]

  return (
    <main className="docs-page">
      <article className="docs-page__article">
        {chapter && Body ? (
          <>
            <p className="docs-page__group">{chapter.group}</p>
            <h1 className="docs-page__title">{chapter.title}</h1>
            <Body />
          </>
        ) : (
          <>
            <h1 className="docs-page__title">Not here</h1>
            <p className="lede">
              No chapter called “{slug}”. <a href="/docs">Start from the top.</a>
            </p>
          </>
        )}
        <nav className="docs-page__pager" aria-label="Chapters">
          {prev ? (
            <a href={chapterHref(prev.slug)} data-dir="prev">
              <span>
                <ArrowLeft size={13} aria-hidden="true" /> Previous
              </span>
              {prev.title}
            </a>
          ) : (
            <span />
          )}
          {next && (
            <a href={chapterHref(next.slug)} data-dir="next">
              <span>
                Next <ArrowRight size={13} aria-hidden="true" />
              </span>
              {next.title}
            </a>
          )}
        </nav>
      </article>
    </main>
  )
}

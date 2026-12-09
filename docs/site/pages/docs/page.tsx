import { DocsPage } from '../../lib/DocsPage'
import { CHAPTERS } from '../../lib/chapters'

export default function Docs() {
  return <DocsPage slug={CHAPTERS[0].slug} />
}

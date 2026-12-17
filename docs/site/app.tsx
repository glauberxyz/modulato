import { PageOutlet } from 'modulato'
import { DocsNav } from './shell/DocsNav'
import './styles/global.scss'

export default function App() {
  return (
    <>
      <PageOutlet />
      {/* Shell: the docs sidebar never unmounts; it shows itself on /docs. */}
      <DocsNav />
    </>
  )
}

/**
 * The docs table of contents — metadata only, so the shell's sidebar can
 * import it without pulling every chapter's components into its bundle.
 * Order here is reading order: it drives the sidebar and the prev/next pager.
 * The first chapter lives at /docs; every other one at /docs/<slug>.
 */
export interface ChapterInfo {
  slug: string
  title: string
  group: string
  /** One line, for <meta name="description">. */
  summary: string
}

export const CHAPTERS: ChapterInfo[] = [
  { group: 'Start', slug: 'introduction', title: 'Introduction', summary: 'What Modulato is, in three ideas.' },
  { group: 'Start', slug: 'quick-start', title: 'Quick start', summary: 'From zero to a running site in one command.' },
  { group: 'Start', slug: 'project-layout', title: 'Project layout', summary: 'Where everything lives.' },

  { group: 'Build', slug: 'pages', title: 'Pages', summary: 'A folder with a page.tsx is a route.' },
  { group: 'Build', slug: 'shell', title: 'The shell', summary: 'Persistent, URL-aware components.' },
  { group: 'Build', slug: 'content', title: 'Content', summary: 'A typed content snapshot for every loader.' },
  { group: 'Build', slug: 'server-actions', title: 'Server actions', summary: 'Forms that work with and without JavaScript.' },
  { group: 'Build', slug: 'head', title: 'Head & SEO', summary: 'Server-rendered head tags, site-wide and per page.' },

  { group: 'Motion', slug: 'intros', title: 'Intros', summary: 'First-load choreography.' },
  { group: 'Motion', slug: 'transitions', title: 'Transitions', summary: 'Both pages mounted, one file per route pair.' },
  { group: 'Motion', slug: 'shared-elements', title: 'Shared elements', summary: 'Fly an element from one layout to the next.' },
  { group: 'Motion', slug: 'motion-tokens', title: 'Motion tokens', summary: 'Durations, eases and distances as data.' },
  { group: 'Motion', slug: 'easing', title: 'Easing', summary: 'Custom curves, declared once.' },

  { group: 'Design', slug: 'tweak', title: 'Tweak', summary: 'Edit the site on the page. Save writes the source.' },
  { group: 'Design', slug: 'typography', title: 'Typography', summary: 'A closed, fluid, accessible type scale.' },
  { group: 'Design', slug: 'colors', title: 'Colors', summary: 'The palette as data.' },

  { group: 'GPU', slug: 'shaders', title: 'Shaders', summary: 'WebGPU and WebGL2 passes, one API.' },
  { group: 'GPU', slug: 'planes', title: 'Planes', summary: 'Page elements drawn by the GPU.' },

  { group: 'Ship', slug: 'cli', title: 'CLI', summary: 'Non-interactive, --json everywhere.' },
  { group: 'Ship', slug: 'agents', title: 'Agents', summary: 'An MCP server and a one-file reference.' },
  { group: 'Ship', slug: 'deploy', title: 'Deploy', summary: 'One build, one function, Vercel-ready.' },
]

export const chapterHref = (slug: string) =>
  slug === CHAPTERS[0].slug ? '/docs' : `/docs/${slug}`

/** The chapter a docs route shows: /docs is the first one. */
export const chapterFor = (routeId: string, params: Record<string, string>) =>
  routeId === 'docs' ? CHAPTERS[0] : CHAPTERS.find((c) => c.slug === params.slug)

/** Chapters grouped, in order, for the sidebar. */
export const GROUPS = CHAPTERS.reduce<{ name: string; chapters: ChapterInfo[] }[]>((groups, c) => {
  const last = groups[groups.length - 1]
  if (last?.name === c.group) last.chapters.push(c)
  else groups.push({ name: c.group, chapters: [c] })
  return groups
}, [])

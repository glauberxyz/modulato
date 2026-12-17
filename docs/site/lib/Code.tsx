import { useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import './ui.scss'

/**
 * A code block: optional file name, a copy button, and just enough
 * highlighting to separate comments, strings and keywords — set in the
 * site's ink and gray, never in color.
 */
export function Code({ children, file, lang = 'ts' }: { children: string; file?: string; lang?: 'ts' | 'sh' | 'scss' }) {
  const source = children.replace(/^\n/, '').replace(/\s+$/, '')
  return (
    <figure className="ui-code">
      {file && <figcaption className="ui-code__file">{file}</figcaption>}
      <pre>
        <code>{highlight(source, lang)}</code>
      </pre>
      <CopyButton text={source} />
    </figure>
  )
}

/** Inline-styled copy button; shows a check for two seconds. */
export function CopyButton({ text, label = 'Copy code' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard unavailable — the text is selectable anyway */
    }
  }
  return (
    <button type="button" className="ui-copy" onClick={copy} aria-label={label} data-copied={copied || undefined}>
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
    </button>
  )
}

const KEYWORDS = new Set(
  'import export default from const let function return async await if else new type interface extends true false null undefined'.split(
    ' ',
  ),
)

// comment | string | template | word | anything else
const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(`(?:\\.|[^`\\])*`)|([A-Za-z_$][\w$]*)|([\s\S])/g

export function highlight(source: string, lang: 'ts' | 'sh' | 'scss' = 'ts'): ReactNode[] {
  const out: ReactNode[] = []
  let plain = ''
  const flush = () => {
    if (plain) out.push(plain)
    plain = ''
  }
  for (const m of source.matchAll(TOKEN)) {
    const [text, comment, str, tpl, word] = m
    // `#` is a comment only in shell; in ts/scss it is a hex color or selector.
    if (comment && !(comment.startsWith('#') && lang !== 'sh')) {
      flush()
      out.push(<span key={out.length} className="ui-code__comment">{comment}</span>)
    } else if (str || tpl) {
      flush()
      out.push(<span key={out.length} className="ui-code__string">{text}</span>)
    } else if (word && lang === 'ts' && KEYWORDS.has(word)) {
      flush()
      out.push(<span key={out.length} className="ui-code__keyword">{word}</span>)
    } else {
      plain += text
    }
  }
  flush()
  return out
}

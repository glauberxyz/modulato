import type { ReactNode } from 'react'
import './mini-browser.scss'

/** A tiny browser window — three dots and a URL — for demos that navigate. */
export function MiniBrowser({ url, children, className }: { url: string; children: ReactNode; className?: string }) {
  return (
    <div className={`mini-browser${className ? ` ${className}` : ''}`}>
      <div className="mini-browser__bar">
        <span className="mini-browser__dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="mini-browser__url">{url}</span>
      </div>
      <div className="mini-browser__body">{children}</div>
    </div>
  )
}

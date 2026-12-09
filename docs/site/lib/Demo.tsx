import type { ReactNode } from 'react'
import './ui.scss'

/**
 * The frame every interactive demo sits in: a wash-colored stage, and an
 * optional one-line caption under it. Controls go in <Controls>.
 */
export function Demo({ children, caption, className }: { children: ReactNode; caption?: ReactNode; className?: string }) {
  return (
    <figure className={`ui-demo${className ? ` ${className}` : ''}`}>
      <div className="ui-demo__stage">{children}</div>
      {caption && <figcaption className="ui-demo__caption">{caption}</figcaption>}
    </figure>
  )
}

/** A row of controls under (or beside) a demo's picture. */
export function Controls({ children }: { children: ReactNode }) {
  return <div className="ui-controls">{children}</div>
}

/** A labelled range slider showing its value. */
export function Slider({
  label,
  value,
  min,
  max,
  step = 0.01,
  unit = '',
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (value: number) => void
}) {
  const decimals = step >= 1 ? 0 : step >= 0.1 ? 1 : 2
  return (
    <label className="ui-slider">
      <span className="ui-slider__label">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--fill': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
      />
      <span className="ui-slider__value">
        {value.toFixed(decimals)}
        {unit}
      </span>
    </label>
  )
}

/** A segmented choice — a closed set, like Tweak's selects. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly T[] | { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label?: string
}) {
  const items = (options as (T | { value: T; label: string })[]).map((o) =>
    typeof o === 'string' ? { value: o, label: o } : o,
  )
  return (
    <div className="ui-segmented" role="radiogroup" aria-label={label}>
      {items.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          data-active={o.value === value || undefined}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** A small pill button. */
export function Button({ children, onClick, disabled }: { children: ReactNode; onClick?: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="ui-button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}

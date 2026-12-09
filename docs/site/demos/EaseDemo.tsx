import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { CopyButton, highlight } from '../lib/Code'
import { Demo, Segmented } from '../lib/Demo'
import './ease-demo.scss'

type Curve = [number, number, number, number]

const PRESETS: Record<string, Curve> = {
  swoosh: [0.62, 0.05, 0.01, 0.99],
  settle: [0.34, 1.56, 0.64, 1],
  gentle: [0.25, 0.1, 0.25, 1],
}

// Plot geometry, in viewBox units: the unit square is 200×200, with room
// above and below for curves whose y overshoots (−0.25…1.25).
const W = 240
const H = 300
const X0 = 20
const Y0 = 250
const S = 200
const px = (x: number) => X0 + x * S
const py = (y: number) => Y0 - y * S

const round = (n: number) => Math.round(n * 100) / 100
const bezier = (c: Curve) => `cubic-bezier(${c.join(', ')})`

/** Drag the two handles; the dot runs the curve you drew. */
export function EaseDemo() {
  const [curve, setCurve] = useState<Curve>(PRESETS.swoosh)
  const svgRef = useRef<SVGSVGElement>(null)
  const dotRef = useRef<HTMLSpanElement>(null)
  const ghostRef = useRef<HTMLSpanElement>(null)
  const animRef = useRef<Animation | null>(null)
  const drag = useRef<0 | 1 | null>(null)

  const preset = Object.keys(PRESETS).find((k) => PRESETS[k].every((v, i) => v === curve[i])) ?? 'custom'
  const name = preset === 'custom' ? 'mine' : preset

  const frames = (easing: string): Keyframe[] => [
    { left: '0px', offset: 0, easing },
    { left: 'calc(100% - 14px)', offset: 0.7 },
    { left: 'calc(100% - 14px)', offset: 1 },
  ]

  useEffect(() => {
    const dot = dotRef.current
    const ghost = ghostRef.current
    if (!dot || !ghost || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timing = { duration: 1800, iterations: Infinity }
    const anim = dot.animate(frames(bezier(curve)), timing)
    const linear = ghost.animate(frames('linear'), timing)
    animRef.current = anim
    return () => {
      anim.cancel()
      linear.cancel()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Retune in place — the loop keeps its time, so a drag reads continuously.
  useEffect(() => {
    const effect = animRef.current?.effect as KeyframeEffect | undefined
    effect?.setKeyframes(frames(bezier(curve)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curve])

  const toPoint = (e: PointerEvent) => {
    const rect = svgRef.current!.getBoundingClientRect()
    const x = ((e.clientX - rect.left) * W) / rect.width
    const y = ((e.clientY - rect.top) * H) / rect.height
    return [
      round(Math.min(1, Math.max(0, (x - X0) / S))),
      round(Math.min(1.25, Math.max(-0.25, (Y0 - y) / S))),
    ] as const
  }

  const down = (handle: 0 | 1) => (e: PointerEvent<SVGCircleElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* not an active pointer (synthetic event) — dragging still works while over the handle */
    }
    drag.current = handle
  }
  const move = (e: PointerEvent<SVGCircleElement>) => {
    if (drag.current === null) return
    const [x, y] = toPoint(e)
    const i = drag.current * 2
    setCurve((c) => {
      const next = [...c] as Curve
      next[i] = x
      next[i + 1] = y
      return next
    })
  }
  const up = () => {
    drag.current = null
  }

  const [x1, y1, x2, y2] = curve
  const line = `${name}: '${bezier(curve)}',`
  const source = `// modulato.config.ts\neases: {\n  ${line}\n},`

  return (
    <Demo caption="x stays within 0–1; y may overshoot. Declared once, every motion.ts can name it.">
      <div className="ease-demo">
        <div className="ease-demo__inner">
          <svg
            ref={svgRef}
            className="ease-demo__plot"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Easing curve ${bezier(curve)}`}
          >
            <rect x={X0} y={py(1)} width={S} height={S} className="ease-demo__frame" />
            <line x1={px(0)} y1={py(0)} x2={px(1)} y2={py(1)} className="ease-demo__linear" />
            <line x1={px(0)} y1={py(0)} x2={px(x1)} y2={py(y1)} className="ease-demo__arm" />
            <line x1={px(1)} y1={py(1)} x2={px(x2)} y2={py(y2)} className="ease-demo__arm" />
            <path
              d={`M${px(0)},${py(0)} C${px(x1)},${py(y1)} ${px(x2)},${py(y2)} ${px(1)},${py(1)}`}
              className="ease-demo__curve"
            />
            {([0, 1] as const).map((h) => (
              <circle
                key={h}
                cx={px(h ? x2 : x1)}
                cy={py(h ? y2 : y1)}
                r={9}
                className="ease-demo__handle"
                onPointerDown={down(h)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
              />
            ))}
          </svg>

          <div className="ease-demo__side">
            <div className="ease-demo__tracks" aria-hidden="true">
              <div className="ease-demo__track">
                <span className="ease-demo__dot" ref={dotRef} />
              </div>
              <div className="ease-demo__track ease-demo__track--ghost">
                <span className="ease-demo__dot" ref={ghostRef} />
                <em>linear</em>
              </div>
            </div>

            <Segmented
              label="Preset"
              options={Object.keys(PRESETS)}
              value={preset}
              onChange={(k) => setCurve(PRESETS[k])}
            />

            <figure className="ui-code ease-demo__code">
              <pre>
                <code>{highlight(source)}</code>
              </pre>
              <CopyButton text={line} label="Copy ease" />
            </figure>
          </div>
        </div>
      </div>
    </Demo>
  )
}

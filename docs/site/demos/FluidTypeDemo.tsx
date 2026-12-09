import { useState } from 'react'
import { Controls, Demo, Slider } from '../lib/Demo'
import './fluid-type-demo.scss'

/**
 * A fluid size step, `{ min, max }` across `fluid: { from, to }`. Drag the
 * viewport: the sample resizes, the graph's dot slides along the line, and the
 * clamp() underneath is the one Modulato would emit.
 */

const FROM = 390
const TO = 1440
const VW_MIN = 320
const VW_MAX = 1600

const trim = (n: number, digits: number) => String(Number(n.toFixed(digits)))

export function emitClamp(min: number, max: number, from = FROM, to = TO) {
  const slope = (max - min) / (to - from)
  const intercept = min - slope * from
  return `clamp(${trim(min / 16, 4)}rem, ${trim(intercept / 16, 4)}rem + ${trim(slope * 100, 3)}vw, ${trim(max / 16, 4)}rem)`
}

export function FluidTypeDemo() {
  const [viewport, setViewport] = useState(900)
  const [min, setMin] = useState(44)
  const [max, setMax] = useState(90)
  const hi = Math.max(min, max)
  const t = Math.min(1, Math.max(0, (viewport - FROM) / (TO - FROM)))
  const size = min + (hi - min) * t

  // The graph: x is viewport width, y is size; 0..120 tall, padded.
  const W = 300
  const H = 110
  const yMax = 120
  const x = (v: number) => ((v - VW_MIN) / (VW_MAX - VW_MIN)) * W
  const y = (s: number) => H - (s / yMax) * (H - 10)
  const line = `M0 ${y(min)} L${x(FROM)} ${y(min)} L${x(TO)} ${y(hi)} L${W} ${y(hi)}`

  return (
    <Demo className="fluid-type-demo">
      <div className="fluid-type-demo__sample" style={{ fontSize: `${size}px` }}>
        Fluid type
      </div>
      <div className="fluid-type-demo__readout">
        <span>
          {Math.round(viewport)}px wide → <strong>{size.toFixed(1)}px</strong>
        </span>
      </div>
      <svg className="fluid-type-demo__graph" viewBox={`-6 -4 ${W + 12} ${H + 22}`} aria-hidden="true">
        <line x1={x(FROM)} x2={x(FROM)} y1={0} y2={H} className="fluid-type-demo__guide" />
        <line x1={x(TO)} x2={x(TO)} y1={0} y2={H} className="fluid-type-demo__guide" />
        <text x={x(FROM)} y={H + 14} textAnchor="middle" fontSize={10}>
          {FROM}
        </text>
        <text x={x(TO)} y={H + 14} textAnchor="middle" fontSize={10}>
          {TO}
        </text>
        <path d={line} className="fluid-type-demo__line" />
        <circle cx={x(viewport)} cy={y(size)} r={4.5} className="fluid-type-demo__dot" />
      </svg>
      <div className="fluid-type-demo__code">
        <span className="fluid-type-demo__key">display: </span>
        {`{ min: ${min}, max: ${hi} }`}
        <span className="fluid-type-demo__arrow"> → </span>
        <span>{emitClamp(min, hi)}</span>
      </div>
      <Controls>
        <Slider label="viewport" value={viewport} min={VW_MIN} max={VW_MAX} step={1} unit="px" onChange={setViewport} />
        <Slider label="min" value={min} min={16} max={80} step={1} onChange={(v) => setMin(v)} />
        <Slider label="max" value={hi} min={min} max={120} step={1} onChange={(v) => setMax(v)} />
      </Controls>
    </Demo>
  )
}

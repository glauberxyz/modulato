import { useRef, useState } from 'react'
import { useTicker } from 'modulato'
import { useGpu, type Backend } from '@modulato/gpu'
import { Controls, Demo, Slider } from '../lib/Demo'
import wgsl from './halftone.wgsl'
import glsl from './halftone.frag'
import './shader-demo.scss'

/**
 * A real @modulato/gpu pass: one fragment shader, WGSL on WebGPU and GLSL on
 * WebGL2, its uniforms set from three sliders every frame. With no GPU the
 * canvas stays blank over a CSS dot pattern.
 */
export function ShaderDemo() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [backend, setBackend] = useState<Backend | null>(null)
  const [cell, setCell] = useState(9)
  const [flow, setFlow] = useState(1)
  const [speed, setSpeed] = useState(0.6)
  const values = useRef({ cell, flow, speed })
  values.current = { cell, flow, speed }
  const clock = useRef(0)

  const surface = useGpu(canvas, async (gpu) => {
    setBackend(gpu.backend)
    return { gpu, pass: await gpu.pass({ fragment: { wgsl, glsl } }) }
  })

  useTicker((_time, delta) => {
    const s = surface.current
    const el = canvas.current
    if (!s || !el) return
    const { cell, flow, speed } = values.current
    clock.current += (delta / 1000) * speed
    s.gpu.resize()
    const scale = s.gpu.width / Math.max(1, el.clientWidth)
    s.pass
      .set({ cell: cell * scale, flow, ink: 1.8, time: clock.current })
      .set('resolution', [s.gpu.width, s.gpu.height])
      .draw()
  })

  return (
    <Demo className="shader-demo" caption="One fragment shader on a canvas. Each slider sets a uniform.">
      <div className="shader-demo__frame">
        <canvas ref={canvas} className="shader-demo__canvas" aria-hidden="true" />
        <span className="shader-demo__backend">{backend ?? 'no GPU'}</span>
      </div>
      <Controls>
        <Slider label="cell" value={cell} min={4} max={24} step={1} unit="px" onChange={setCell} />
        <Slider label="flow" value={flow} min={0.3} max={3} step={0.1} onChange={setFlow} />
        <Slider label="speed" value={speed} min={0} max={2} step={0.1} onChange={setSpeed} />
      </Controls>
    </Demo>
  )
}

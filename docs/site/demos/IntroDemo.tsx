import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { Button, Controls, Demo, Slider } from '../lib/Demo'
import './intro-demo.scss'

/** A headline split into letters that rise in, staggered — the classic intro. */
export function IntroDemo() {
  const ref = useRef<HTMLHeadingElement>(null)
  const [run, setRun] = useState(0)
  const [stagger, setStagger] = useState(0.045)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.registerPlugin(SplitText)
    const split = new SplitText(el, { type: 'words,chars', mask: 'chars' })
    const tween = gsap.from(split.chars, { yPercent: 110, duration: 1.2, stagger, ease: 'expo.out' })
    return () => {
      tween.kill()
      split.revert()
    }
    // Replays on the button, and on every stagger change.
  }, [run, stagger])

  return (
    <Demo caption="Runs once, on first load — after fonts are ready, before anything is visible.">
      <div className="intro-demo">
        <h3 className="intro-demo__title" ref={ref}>
          Motion is the message.
        </h3>
      </div>
      <Controls>
        <Button onClick={() => setRun((r) => r + 1)}>↻ Replay</Button>
        <Slider label="stagger" value={stagger} min={0} max={0.15} step={0.005} onChange={setStagger} />
      </Controls>
    </Demo>
  )
}

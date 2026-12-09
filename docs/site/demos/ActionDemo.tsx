import { useFormAction, type FormActionPhase } from 'modulato'
import { Demo } from '../lib/Demo'
import { hello } from '../pages/docs/[slug]/server'
import './action-demo.scss'

/**
 * A real server action — pages/docs/[slug]/server.ts — wired with
 * useFormAction. Submit it empty for the error path.
 */

const PHASES: FormActionPhase[] = ['idle', 'pending', 'ok', 'error']

export function ActionDemo() {
  const { attrs, state, data, error, reset } = useFormAction(hello)

  return (
    <Demo className="action-demo" caption="This form posts to a real server action. Leave it empty to see the error state.">
      <form {...attrs} className="action-demo__form" data-state={state} noValidate>
        <input
          name="name"
          placeholder="Your name"
          autoComplete="off"
          aria-label="Your name"
          onChange={() => state !== 'idle' && state !== 'pending' && reset()}
        />
        <button type="submit" disabled={state === 'pending'}>
          {state === 'pending' ? 'Sending…' : 'Send'}
        </button>
      </form>
      <div className="action-demo__phases" aria-hidden="true">
        {PHASES.map((p, i) => (
          <span key={p} className="action-demo__phase-wrap">
            {i > 0 && <span className="action-demo__arrow">{i === 3 ? '|' : '→'}</span>}
            <span className="action-demo__phase" data-active={p === state || undefined}>
              {p}
            </span>
          </span>
        ))}
      </div>
      <div className="action-demo__result" aria-live="polite" data-state={state}>
        {state === 'ok' && data?.message}
        {state === 'error' && error}
        {(state === 'idle' || state === 'pending') && ' '}
      </div>
    </Demo>
  )
}

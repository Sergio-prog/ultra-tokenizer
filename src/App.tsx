import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { TokenView } from './components/TokenView.tsx'
import { useDebounced } from './hooks/useDebounced.ts'
import { loadModel, MODELS } from './tokenizers/registry.ts'
import type { EncodeResult, LoadedTokenizer, ModelSpec } from './tokenizers/types.ts'

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error'

const utf8 = new TextEncoder()
const format = (n: number) => n.toLocaleString('en-US')

export const eyebrowCls = 'font-mono text-[11px] font-medium tracking-[0.22em] uppercase text-muted'
export const ghostBtnCls =
  'font-mono text-xs text-muted border border-line rounded-md px-2.5 py-[3px] transition-colors hover:text-amber hover:border-amber'

export default function App() {
  const [text, setText] = useState(() => localStorage.getItem('ut:text') ?? '')
  const [selectedId, setSelectedId] = useState(() => {
    const saved = localStorage.getItem('ut:model')
    return MODELS.some((m) => m.id === saved) ? saved! : MODELS[0].id
  })
  const [states, setStates] = useState<Record<string, ModelStatus>>(() =>
    Object.fromEntries(MODELS.map((m) => [m.id, 'idle'])),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [result, setResult] = useState<EncodeResult | null>(null)
  const tokenizers = useRef<Record<string, LoadedTokenizer>>({})

  const debouncedText = useDebounced(text, 120)
  const selected = MODELS.find((m) => m.id === selectedId) ?? MODELS[0]

  const startLoad = useCallback((spec: ModelSpec) => {
    setStates((prev) =>
      prev[spec.id] === 'loading' || prev[spec.id] === 'ready'
        ? prev
        : { ...prev, [spec.id]: 'loading' },
    )
    loadModel(spec)
      .then((tok) => {
        tokenizers.current[spec.id] = tok
        setStates((prev) => ({ ...prev, [spec.id]: 'ready' }))
      })
      .catch((err: unknown) => {
        setErrors((prev) => ({ ...prev, [spec.id]: String(err) }))
        setStates((prev) => ({ ...prev, [spec.id]: 'error' }))
      })
  }, [])

  useEffect(() => {
    localStorage.setItem('ut:model', selected.id)
    startLoad(selected)
  }, [selected, startLoad])

  useEffect(() => {
    localStorage.setItem('ut:text', debouncedText)
    const tok = tokenizers.current[selected.id]
    if (tok && states[selected.id] === 'ready') {
      setResult(tok.encode(debouncedText))
    } else {
      setResult(null)
    }
  }, [debouncedText, states, selected])

  const stats = useMemo(() => {
    const chars = [...debouncedText].length
    const words = debouncedText.trim() ? debouncedText.trim().split(/\s+/).length : 0
    const bytes = utf8.encode(debouncedText).length
    return { chars, words, bytes }
  }, [debouncedText])

  const status = states[selected.id]

  return (
    <div className="mx-auto max-w-[920px] px-7 pt-10 pb-16 max-sm:px-4 max-sm:pt-7 max-sm:pb-12">
      <header className="mb-6 border-b border-line pb-6">
        <p className={eyebrowCls}>Token counting instrument</p>
        <h1 className="mt-1.5 text-[clamp(30px,4.5vw,42px)] leading-none font-[850] tracking-[-0.01em] uppercase font-stretch-[118%]">
          Ultra<span className="mx-[0.06em] font-normal text-amber font-stretch-[80%]">/</span>
          Tokenizer
        </h1>
      </header>

      <main>
        <textarea
          className="min-h-[240px] w-full resize-y rounded-[10px] border border-line bg-panel p-[18px] font-mono text-sm font-light leading-[1.65] text-ink focus:border-amber focus:outline-none max-sm:min-h-[180px]"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type text to count…"
          spellCheck={false}
          autoFocus
          aria-label="Text to tokenize"
        />

        <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Model">
          {MODELS.map((spec) => {
            const isOn = spec.id === selected.id
            const isErr = states[spec.id] === 'error'
            return (
              <button
                key={spec.id}
                role="radio"
                aria-checked={isOn}
                className={`chip-btn flex flex-col items-start gap-px rounded-lg border px-3.5 pt-[7px] pb-2 text-[13.5px] leading-tight font-semibold transition-colors ${
                  isOn
                    ? 'border-amber bg-amber-soft text-amber'
                    : `text-muted hover:border-[#3d4258] hover:text-ink ${isErr ? 'border-[#6b3642]' : 'border-line'}`
                }`}
                title={`${spec.vendor} — ${spec.note}${spec.remote ? ` · ${spec.remote.sizeLabel} download on first use` : ''}`}
                onClick={() => setSelectedId(spec.id)}
              >
                <span className="font-mono text-[9px] font-medium tracking-[0.16em] uppercase opacity-75">
                  {spec.vendor}
                </span>
                <span>
                  {spec.label}
                  {spec.fidelity === 'estimate' && <sup className="ml-0.5 text-[10px]">≈</sup>}
                </span>
              </button>
            )
          })}
        </div>

        <section
          className="mt-5 flex flex-wrap items-baseline justify-between gap-4 rounded-[10px] border border-line bg-panel px-[18px] py-3.5"
          aria-live="polite"
        >
          <div className="flex min-h-11 items-baseline gap-2.5">
            {status === 'ready' && result !== null && (
              <>
                <span className="readout-count font-mono text-[38px] leading-[1.1] font-semibold text-amber tabular-nums [text-shadow:0_0_16px_rgba(255,180,84,0.3)] max-sm:text-3xl">
                  {format(result.count)}
                </span>
                <span className="font-mono text-[13px] text-muted">tokens</span>
                {selected.fidelity === 'estimate' && (
                  <span
                    className="rounded bg-amber-soft px-[7px] py-0.5 font-mono text-[10px] font-medium text-amber"
                    title={selected.note}
                  >
                    ≈ estimate
                  </span>
                )}
              </>
            )}
            {status === 'loading' && (
              <span className="animate-pulse self-center font-mono text-[13px] text-muted">
                loading {selected.label} vocabulary
                {selected.remote ? ` (${selected.remote.sizeLabel})` : ''}…
              </span>
            )}
            {status === 'error' && (
              <span className="self-center font-mono text-[13px] text-[#f4869a]">
                vocabulary failed to load{' '}
                <button className={ghostBtnCls} onClick={() => startLoad(selected)}>
                  retry
                </button>
                <span className="sr-only">{errors[selected.id]}</span>
              </span>
            )}
          </div>
          <p className="m-0 font-mono text-xs text-muted tabular-nums">
            {format(stats.chars)} chars · {format(stats.words)} words · {format(stats.bytes)}{' '}
            bytes
            {result !== null && result.count > 0 && (
              <> · {(stats.chars / result.count).toFixed(2)} chars/token</>
            )}
          </p>
        </section>

        <TokenView spec={selected} status={status} result={result ?? undefined} />
      </main>

      <footer className="mt-7 border-t border-line pt-[18px]">
        <p className="m-0 max-w-[72ch] text-[12.5px] text-muted">
          Everything runs in your browser — nothing is uploaded. Each vocabulary loads once on
          first selection (0.5–5 MB, compressed) and stays cached. Claude and Gemini counts are
          close estimates — Anthropic and Google haven't published their production tokenizers.
        </p>
      </footer>
    </div>
  )
}

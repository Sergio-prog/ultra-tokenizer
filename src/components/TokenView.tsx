import { useState } from 'react'
import { eyebrowCls, type ModelStatus } from '../App.tsx'
import type { EncodeResult, ModelSpec } from '../tokenizers/types.ts'

const MAX_RENDERED = 50000

const HUE_CLASSES = ['bg-tk0', 'bg-tk1', 'bg-tk2', 'bg-tk3', 'bg-tk4', 'bg-tk5']

interface TokenViewProps {
  spec: ModelSpec
  status: ModelStatus
  result?: EncodeResult
}

const noteCls = 'mt-2 text-[12.5px] text-muted'

export function TokenView({ spec, status, result }: TokenViewProps) {
  const [mode, setMode] = useState<'text' | 'ids'>('text')

  const modeBtn = (m: 'text' | 'ids', label: string) => (
    <button
      className={`px-3 py-1 font-mono text-xs ${mode === m ? 'bg-amber-soft text-amber' : 'text-muted'}`}
      onClick={() => setMode(m)}
    >
      {label}
    </button>
  )

  return (
    <section
      className="mt-4 rounded-[10px] border border-line bg-panel px-[18px] pt-4 pb-[18px]"
      aria-label="Token segmentation"
    >
      <header className="mb-3.5 flex items-center gap-4 border-b border-line pb-3">
        <span className={eyebrowCls}>Segmentation</span>
        <span className="flex-1 truncate text-sm font-semibold">
          {spec.vendor} · {spec.label}
        </span>
        <div
          className="mode-toggle flex overflow-hidden rounded-md border border-line"
          role="group"
          aria-label="Display mode"
        >
          {modeBtn('text', 'Text')}
          {modeBtn('ids', 'IDs')}
        </div>
      </header>
      {status !== 'ready' && (
        <p className={noteCls}>
          {status === 'loading'
            ? 'Vocabulary is loading…'
            : status === 'error'
              ? 'This vocabulary failed to load — retry above.'
              : 'The vocabulary loads when the model is selected.'}
        </p>
      )}
      {status === 'ready' && result !== undefined && (
        <>
          <div className="max-h-[60vh] overflow-y-auto font-mono text-[13.5px] leading-[1.7] font-light break-words whitespace-pre-wrap">
            {result.pieces.slice(0, MAX_RENDERED).map((piece, i) => (
              <span
                key={i}
                className={`tk py-0.5 shadow-[inset_0_-2px_0_rgba(0,0,0,0.25)] ${HUE_CLASSES[i % HUE_CLASSES.length]} ${
                  mode === 'ids' ? 'mx-[3px] my-0.5 inline-block px-1.5 text-xs' : ''
                }`}
                title={`id ${piece.id}`}
              >
                {mode === 'text' ? piece.text : piece.id}
              </span>
            ))}
          </div>
          <p className={noteCls}>
            Each shaded span is one token. � marks a token holding part of a multi-byte character.
          </p>
        </>
      )}
    </section>
  )
}

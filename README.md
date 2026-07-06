# Ultra Tokenizer

Pick a model, paste your text, read the token count. A client-side web app — nothing is uploaded.

## Supported tokenizers

| Model | Source | Transfer | Fidelity |
| --- | --- | --- | --- |
| GPT-5.x | o200k_base ranks (OpenAI public) | 1.6 MB | exact |
| GPT-4 / 3.5 | cl100k_base ranks (OpenAI public) | 0.7 MB | exact |
| Claude 3.x/4.x | Anthropic's last published tokenizer | 0.5 MB | estimate — Claude 3+ tokenizer is unpublished |
| Gemini 3 | Gemma 3 `tokenizer.json` | 4.7 MB | estimate — same tokenizer family, production vocabulary unpublished |
| DeepSeek V4 | official `tokenizer.json` (V4-Pro) | 1.7 MB | exact |
| Kimi K2.7 | official `tiktoken.model` (K2.7-Code) | 1.3 MB | exact |
| GLM-5.2 | official `tokenizer.json` | 2.6 MB | exact |

Each vocabulary loads once on first selection and stays in the browser HTTP cache.

## How it works

- `scripts/fetch-vocabs.ts` runs before `dev`/`build`: it downloads every vocabulary from its
  official source, minifies, gzips, and writes `public/vocabs/*.bin` (gitignored). The `.bin`
  extension is deliberate — servers add `Content-Encoding: gzip` to `.gz` files, which breaks
  manual decompression.
- `src/tokenizers/bpe.ts` — byte-level BPE engine for tiktoken rank files, used for GPT-5, GPT-4,
  Claude and Kimi. Kimi's regex needs the ES2024 `v` flag for character-class subtraction.
- `src/tokenizers/adapters.ts` — the two loaders (tiktoken ranks → `TiktokenBpe`, HF
  `tokenizer.json` → transformers.js `PreTrainedTokenizer`) plus the pre-tokenizer patterns.
- `src/tokenizers/registry.ts` — the model registry; every model is a `load(): Promise<LoadedTokenizer>`
  returning `encode(text) → { count, pieces }`.
- Styling is Tailwind CSS v4 (`@theme` tokens in `src/styles.css`).

`ai-tokenizer` and `@anthropic-ai/tokenizer` are dev-only dependencies: reference implementations
for `pnpm validate:bpe`, which asserts the in-repo BPE engine produces identical token ids.

## Develop

```sh
pnpm install
pnpm dev          # fetches vocabs if missing, starts the app
pnpm validate:bpe # check the BPE engine against reference tokenizers
pnpm smoke        # Playwright smoke test against the dev server
pnpm build        # production build
```

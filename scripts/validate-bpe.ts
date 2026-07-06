import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { Tokenizer } from 'ai-tokenizer'
import * as claude from 'ai-tokenizer/encoding/claude'
import * as cl100k from 'ai-tokenizer/encoding/cl100k_base'
import * as o200k from 'ai-tokenizer/encoding/o200k_base'
import { PATTERNS } from '../src/tokenizers/adapters.ts'
import { parseTiktokenRanks, TiktokenBpe } from '../src/tokenizers/bpe.ts'

const vocabDir = join(dirname(fileURLToPath(import.meta.url)), '../public/vocabs')

const SAMPLES = [
  'Hello, world!',
  'The quick brown fox jumps over the lazy dog. 1234567 890',
  '我们正在测试一个多语言分词器，看看它是否正确。日本語のテキストもあります。',
  'const x = { a: 1, b: [2, 3] };\nfunction foo(bar: string): void {}\n\t// indented',
  "emoji test 😀🎉👨‍👩‍👧‍👦 and accents: café naïve résumé Ω≈ç√",
  '   leading spaces\n\n\nmultiple newlines\r\nwindows CRLF   trailing   ',
  "don't can't I'LL WE'RE it'S mixed'D",
  'x'.repeat(500) + ' ' + '好'.repeat(300),
  'Привіт, світ! Ξέρω ελληνικά. مرحبا بالعالم',
  '',
  'a',
]

function loadLocal(file: string, pattern: RegExp): TiktokenBpe {
  const text = gunzipSync(readFileSync(join(vocabDir, file))).toString()
  return new TiktokenBpe(parseTiktokenRanks(text), pattern)
}

const CASES = [
  {
    name: 'gpt5/o200k',
    mine: loadLocal('gpt5.tiktoken.bin', PATTERNS.o200k),
    ref: new Tokenizer(o200k),
    nfkc: false,
  },
  {
    name: 'gpt4/cl100k',
    mine: loadLocal('gpt4.tiktoken.bin', PATTERNS.cl100k),
    ref: new Tokenizer(cl100k),
    nfkc: false,
  },
  {
    name: 'claude',
    mine: loadLocal('claude.tiktoken.bin', PATTERNS.claude),
    ref: new Tokenizer(claude),
    nfkc: true,
  },
]

let failures = 0
for (const { name, mine, ref, nfkc } of CASES) {
  let pass = 0
  for (const raw of SAMPLES) {
    const s = nfkc ? raw.normalize('NFKC') : raw
    const a = mine.encode(s).pieces.map((p) => p.id)
    const b = ref.encode(s, [], [])
    if (a.length === b.length && a.every((v, i) => v === b[i])) pass++
    else {
      failures++
      console.log(
        `${name} MISMATCH on ${JSON.stringify(raw.slice(0, 40))}: mine ${a.length} vs ref ${b.length}`,
      )
    }
  }
  console.log(`${name}: ${pass}/${SAMPLES.length} samples match exactly`)
}

const kimi = loadLocal('kimi.tiktoken.bin', PATTERNS.kimi)
let kimiPass = 0
for (const s of SAMPLES) {
  const roundtrip = kimi.decode(kimi.encode(s).pieces.map((p) => p.id))
  if (roundtrip === s) kimiPass++
  else {
    failures++
    console.log(`kimi ROUNDTRIP FAIL on ${JSON.stringify(s.slice(0, 40))}`)
  }
}
console.log(
  `kimi: ${kimiPass}/${SAMPLES.length} byte roundtrips ok (no JS reference implementation exists)`,
)

process.exit(failures ? 1 : 0)

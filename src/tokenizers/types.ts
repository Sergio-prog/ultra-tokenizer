export interface TokenPiece {
  id: number
  text: string
}

export interface EncodeResult {
  count: number
  pieces: TokenPiece[]
}

export interface LoadedTokenizer {
  encode(text: string): EncodeResult
}

export type Fidelity = 'exact' | 'estimate'

export interface ModelSpec {
  id: string
  vendor: string
  label: string
  fidelity: Fidelity
  note: string
  remote?: { sizeLabel: string }
  load(): Promise<LoadedTokenizer>
}

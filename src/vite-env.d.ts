/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Prod API manzili; boʻsh — sayt bilan bir origin. */
  readonly VITE_API_BASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Prod API manzili; boʻsh — sayt bilan bir origin. */
  readonly VITE_API_BASE?: string
  /** Build versiyasi (CI: commit sha); `version.json` ga ham yoziladi. Devʼda yoʻq. */
  readonly VITE_APP_VERSION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

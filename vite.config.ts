/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * `dist/version.json` — kodga tushgan `VITE_APP_VERSION` bilan bir xil. Ochiq tab
 * uni soʻrab, yangi deploy chiqqanini biladi (`src/lib/app-version.ts`).
 */
function versionFile(version: string | undefined): Plugin {
  return {
    name: 'taqdimchi-version-file',
    apply: 'build',
    generateBundle() {
      if (!version) return
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: `${JSON.stringify({ version })}\n`,
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), tailwindcss(), versionFile(env.VITE_APP_VERSION)],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5173,
      strictPort: true,
      // Dev'da API shu origin ostida — CORS sozlash shart emas.
      proxy: {
        '/api': { target: env.VITE_API_PROXY || 'http://localhost:8000', changeOrigin: true },
      },
    },
    test: {
      // Faqat shu repoda: `.claude/worktrees` dagi boshqa worktreeʼlarning testlari yigʻilmasin.
      include: ['src/**/*.test.{ts,tsx}'],
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      css: false,
    },
  }
})

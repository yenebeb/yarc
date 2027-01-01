import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Arcadia on its own in a browser: pnpm exec vite scripts/arcadia/preview, then /?hour=18.4 */
export default defineConfig({
  root: import.meta.dirname,
  base: './',
  publicDir: resolve(import.meta.dirname, '../../../src/renderer/public'),
  plugins: [react()],
  server: { port: 5198, strictPort: true, fs: { allow: [resolve(import.meta.dirname, '../../..')] } }
})

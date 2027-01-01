import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** The Fjord on its own in a browser: pnpm exec vite scripts/fjord/preview, then /?hour=18.5&day=20801 */
export default defineConfig({
  root: import.meta.dirname,
  base: './',
  publicDir: resolve(import.meta.dirname, '../../../src/renderer/public'),
  plugins: [react()],
  server: { port: 5199, fs: { allow: [resolve(import.meta.dirname, '../../..')] } }
})

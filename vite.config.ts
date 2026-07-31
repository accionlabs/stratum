/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // Served from https://accionlabs.github.io/stratum/ in production; '/' in dev.
  base: command === 'build' ? '/stratum/' : '/',
  plugins: [react(), tailwindcss()],
  // .arch / .func example files are imported as raw strings via ?raw.
  assetsInclude: ['**/*.arch'],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
  },
}))

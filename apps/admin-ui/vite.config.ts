import { defineConfig } from 'vite'
import { sveltekit } from '@sveltejs/kit/vite'
import tailwind from '@tailwindcss/vite'
import { resolve } from 'node:path'

// Local equivalents only. Never forward training data to office endpoints.
const proxy = {
  '/api/v2': { target: 'http://127.0.0.1:3000', changeOrigin: true },
  '/admin-api': { target: 'http://127.0.0.1:3002', changeOrigin: true }
}
export default defineConfig({
  plugins: [tailwind(), sveltekit()],
  resolve: { dedupe: ['svelte'] },
  optimizeDeps: { include: ['@plotlab/constants'] },
  build: {
    sourcemap: 'hidden',
    commonjsOptions: { include: [/node_modules/, /packages[\\/]constants/] }
  },
  server: {
    host: '127.0.0.1', port: 8090, strictPort: true, proxy,
    fs: { allow: [resolve('.'), resolve('../design-system'), resolve('../../packages/constants'), resolve('../../node_modules')] }
  },
  preview: { host: '127.0.0.1', port: 8091, strictPort: true, proxy }
})

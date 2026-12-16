import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import seo from './scripts/seo.js'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    seo(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  test: {
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
})

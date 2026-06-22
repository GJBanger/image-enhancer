import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const repositoryName = 'image-enhancer'

export default defineConfig({
  plugins: [react()],

  base:
    process.env.GITHUB_PAGES === 'true'
      ? `/${repositoryName}/`
      : '/',

  build: {
    chunkSizeWarningLimit: 1200,

    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('heic-to')) {
            return 'heic-decoder'
          }

          if (id.includes('node_modules')) {
            return 'vendor'
          }
        },
      },
    },
  },
})
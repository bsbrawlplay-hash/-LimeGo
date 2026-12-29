import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

let publicPath = '/'
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'limego-public-art',
      enforce: 'pre',
      apply: 'build',
      configResolved(config) {
        publicPath = config.base
      },
      transform(code, id) {
        if (!/[/\\]src[/\\].*\.tsx?$/.test(id) || publicPath === '/') return
        return code.replace(
          /(["'`])\/(art\/|mark\.svg|limego(?:-dark)?\.svg)/g,
          (_, quote, file) => quote + publicPath + file,
        )
      },
    },
  ],
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          if (id.includes('/three/build/three.core')) return 'geometry'
          if (id.includes('/three/build/three.module')) return 'webgl'
        },
      },
    },
  },
})

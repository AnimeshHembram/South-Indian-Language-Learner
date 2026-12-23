import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Relative paths let the built app work from any folder or host.
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'], runtimeCaching: [{ urlPattern: /\/audio\/.*\.(mp3|ogg|m4a|wav)$/, handler: 'CacheFirst', options: { cacheName: 'audio', rangeRequests: true } }] },
      manifest: {
        id: 'south-indian-language-learner',
        name: 'South Indian Language Learner',
        short_name: 'South Indian',
        description: 'Learn Tamil, Telugu, Malayalam and Kannada from the first letter.',
        start_url: '.', scope: '.', display: 'standalone', background_color: '#ffc91f', theme_color: '#ffc91f', categories: ['education'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
})

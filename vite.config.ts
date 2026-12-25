import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

// GitHub Pages uygulamayı alan adının kökünden değil bu yoldan sunar.
const BASE = '/antreman-defteri/'

export default defineConfig(({ mode }) => ({
  base: mode === 'demo' ? './' : BASE,
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist' },
  plugins: [
    react(),
    // Demo: tek HTML dosyası, service worker yok.
    mode === 'demo'
      ? viteSingleFile()
      : VitePWA({
          registerType: 'autoUpdate',
          injectRegister: 'script',
          includeAssets: ['apple-touch-icon.png'],
          workbox: { globPatterns: ['**/*.{js,css,html,png,webp,woff2}'] },
          manifest: {
            name: 'Antreman Defteri', short_name: 'Antreman', lang: 'tr',
            description: 'Set, tekrar ve kilo kaydı',
            id: BASE, start_url: BASE, scope: BASE, display: 'standalone', orientation: 'portrait',
            background_color: '#ffffff', theme_color: '#1b3fa8',
            icons: [
              { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
              { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ],
          },
        }),
  ],
}))

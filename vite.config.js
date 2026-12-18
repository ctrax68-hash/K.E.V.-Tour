import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'node:child_process';

// Build stamp shown on the start screen, so it is obvious which version a phone has.
const sha = (process.env.GITHUB_SHA || (() => { try { return execSync('git rev-parse HEAD').toString(); } catch { return ''; } })()).trim().slice(0, 7);
const BUILD = { n: process.env.GITHUB_RUN_NUMBER || 'dev', sha, date: new Date().toISOString() };

export default defineConfig({
  // Relative base, so the same build works at /K.E.V.-Tour/ on GitHub Pages and at / locally.
  base: './',
  define: { __BUILD__: JSON.stringify(BUILD) },
  // game.js uses top-level await: iOS 15 and later.
  build: { target: ['es2022', 'safari15'], assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
  plugins: [VitePWA({
    registerType: 'prompt',
    injectRegister: false,
    manifest: {
      id: './',
      name: 'K.E.V. Tour',
      short_name: 'K.E.V. Tour',
      description: 'A personal 3D golf game.',
      start_url: './',
      scope: './',
      display: 'standalone',
      orientation: 'portrait',
      theme_color: '#0b4a2d',
      background_color: '#0b4a2d',
      icons: [
        { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      // Precache everything: the game must work in airplane mode.
      globPatterns: ['**/*.{html,js,css,woff2,png,webp,json,webmanifest}'],
      // The default 2 MB limit would silently drop the larger course files.
      maximumFileSizeToCacheInBytes: 16 * 1024 * 1024,
      cleanupOutdatedCaches: true,
      navigateFallback: 'index.html',
    },
  })],
});

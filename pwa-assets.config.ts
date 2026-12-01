import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Genereert de app-iconen (PWA, maskable, Apple, favicon) uit één SVG: `pnpm generate-pwa-assets`.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: '#e5d8fa' } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#e5d8fa' } },
  },
  images: ['public/pwa-icon.svg'],
})

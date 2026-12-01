import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['@pinia/nuxt'],
  css: ['~/assets/css/main.css'],
  devtools: { enabled: false },
  // De budgetdata leeft in localStorage, dus de app draait volledig in de browser.
  ssr: false,
  app: {
    head: {
      title: 'Kuza – laat je budget groeien',
      htmlAttrs: { lang: 'nl-BE' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Kuza helpt je je inkomsten, kosten en spaardoelen overzichtelijk te beheren.' },
        { name: 'theme-color', content: '#f7f5fa' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },
  vite: {
    plugins: [tailwindcss()],
    css: {
      preprocessorOptions: {
        scss: { additionalData: '@use "~/assets/scss/tokens" as *;\n' },
      },
    },
  },
})

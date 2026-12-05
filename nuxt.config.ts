import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { earlyThemeScript } from "./app/utils/theme";

const description =
  "Kuza helpt je je inkomsten, kosten en spaardoelen overzichtelijk te beheren.";

export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  modules: ["@pinia/nuxt", "@vite-pwa/nuxt"],
  hooks: {
    // De gegenereerde service worker kent geen importScripts-optie meer: we laden onze
    // meldingen-code (tikken op een melding, Web Push) er na de build zelf in.
    "nitro:init"(nitro) {
      nitro.hooks.hook("close", () => {
        const sw = join(nitro.options.output.publicDir, "sw.js");

        if (!existsSync(sw)) return;
        const code = readFileSync(sw, "utf8");
        const line = 'importScripts("./sw-notify.js");\n';

        if (!code.startsWith(line)) writeFileSync(sw, line + code);
      });
    },
  },
  css: ["~/assets/css/main.css"],
  devtools: { enabled: false },
  runtimeConfig: {
    public: {
      // Versie van Kuza (semver uit package.json), te zien onderaan Instellingen bij "Wat is er nieuw?".
      appVersion: JSON.parse(readFileSync("package.json", "utf8")).version as string,

      // Komt uit .env (lokaal) of de Environment Variables in Vercel, zie docs/appwrite.md:
      // NUXT_PUBLIC_APPWRITE_ENDPOINT, NUXT_PUBLIC_APPWRITE_PROJECT en NUXT_PUBLIC_APPWRITE_DATABASE.
      // Zonder endpoint en project werkt Kuza gewoon lokaal, zonder account.
      appwriteEndpoint: "",
      appwriteProject: "",
      appwriteDatabase: "kuza",
    },
  },

  // De budgetdata leeft in localStorage, dus de app draait volledig in de browser.
  ssr: false,
  app: {
    pageTransition: { name: 'page-fade', mode: 'out-in' },
    head: {
      title: "Kuza – laat je budget groeien",
      htmlAttrs: { lang: "nl-BE" },
      meta: [
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1, viewport-fit=cover",
        },
        { name: "description", content: description },
        { name: "theme-color", content: "#ffffff" },

        // iOS: als app openen vanaf het beginscherm
        { name: "mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-title", content: "Kuza" },
        { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      ],
      script: [{ innerHTML: earlyThemeScript, tagPosition: "head" }],
      link: [
        { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
        {
          rel: "icon",
          type: "image/svg+xml",
          href: "/favicon.svg",
          sizes: "any",
        },
        { rel: "apple-touch-icon", href: "/apple-touch-icon-180x180.png" },
      ],
    },
  },
  pwa: {
    // Bij een nieuwe versie vragen we eerst of de gebruiker wil herladen.
    registerType: "prompt",
    manifest: {
      id: "/",
      name: "Kuza – laat je budget groeien",
      short_name: "Kuza",
      description,
      lang: "nl-BE",
      dir: "ltr",
      start_url: "/",
      scope: "/",
      display: "standalone",
      theme_color: "#ffffff",
      background_color: "#f7f5fa",
      categories: ["finance", "productivity"],
      icons: [
        { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
        { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
        { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
        {
          src: "maskable-icon-512x512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
      shortcuts: [
        {
          name: "Uitgave noteren",
          short_name: "Noteren",
          url: "/logboek?nieuw=1",
          icons: [{ src: "pwa-192x192.png", sizes: "192x192" }],
        },
        {
          name: "Maandrapport",
          short_name: "Rapport",
          url: "/maandrapport",
          icons: [{ src: "pwa-192x192.png", sizes: "192x192" }],
        },
        {
          name: "Sparen",
          short_name: "Sparen",
          url: "/sparen",
          icons: [{ src: "pwa-192x192.png", sizes: "192x192" }],
        },
        {
          name: "Je groei",
          short_name: "Groei",
          url: "/groei",
          icons: [{ src: "pwa-192x192.png", sizes: "192x192" }],
        },
      ],
    },
    generateSW: {
      // Alles wat de app nodig heeft wordt vooraf bewaard, zodat Kuza ook offline opent.
      globPatterns: ["**/*.{js,css,html,svg,png,ico,json}"],

      // Foutpagina's geven geen 200 terug en zouden de installatie van de service worker breken.
      globIgnores: ["**/200.html", "**/404.html"],
      navigateFallback: "/",
      cleanupOutdatedCaches: true,
    },
    client: {
      // Onthoudt in localStorage als iemand de installatievraag wegklikt.
      installPrompt: "kuza:install-dismissed",
    },
    devOptions: {
      enabled: false,
      type: "module",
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
});

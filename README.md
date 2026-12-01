# Kuza 🌱

*Kuza* is Swahili voor "groeien". Met deze budgetapp zie je in één oogopslag waar je geld naartoe gaat en hoe je spaarpotten groeien.

## Functies

- **Overzicht** met kerncijfers, de verdeling van je inkomen (kosten, sparen, vrij te besteden), kosten per categorie, een spaarprognose voor 12 maanden, een 50/30/20-check, komende betalingen en automatische inzichten
- **Inkomsten**: meerdere bronnen, maandelijks, per kwartaal of per jaar (alles wordt omgerekend naar een maandbedrag)
- **Kosten**: categorie, betaaldag en het onderscheid tussen noodzakelijk en wens, met filters en grafieken
- **Sparen**: meerdere spaardoelen met doelbedrag, maandbedrag en optionele deadline. Kuza berekent hoeveel er per maand nodig is, of je op schema zit en wanneer je je doel haalt. Geld storten of uit een pot halen kan met één klik.
- **Noodfonds**: advies op basis van X maanden vaste kosten (instelbaar)
- **Instellingen**: profiel, back-up exporteren en importeren (JSON), de demo terugzetten of alles leegmaken
- Gegevens blijven in `localStorage` in je browser

Bedragen worden geschreven als `€ 2 563,23`: duizendtallen met een (vaste) spatie, decimalen met een komma.

## Stack

Nuxt 4 · TypeScript · Pinia · Tailwind CSS 4 · daisyUI 5 · SCSS · Vitest

Elk `.vue`-bestand volgt dezelfde volgorde: `<template>`, `<script setup lang="ts">`, `<style scoped lang="scss">`.

## Aan de slag

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm test         # Vitest
pnpm typecheck
pnpm build
```

## Structuur

```
app/
  assets/        globale CSS (Tailwind, daisyUI-thema, 3D-knoppen) en SCSS-tokens
  components/    UI-componenten, grafieken (charts/) en formulieren (forms/)
  pages/         overzicht, inkomsten, kosten, sparen, instellingen
  plugins/       opslag in localStorage
  stores/        Pinia-store voor het budget
  types/         TypeScript-types
  utils/         rekenlogica, opmaak van bedragen, inzichten en demodata
tests/           Vitest-tests
```

## Demogebruiker

Elise Vandenbroucke, met een nettoloon van € 2 563,23, een woonkrediet, vaste kosten, abonnementen en drie spaardoelen.

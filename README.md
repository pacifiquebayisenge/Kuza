# Kuza 🌱

*Kuza* is Kinyarwanda voor "laat groeien". Met deze budgetapp zie je in één oogopslag waar je geld naartoe gaat en hoe je spaarpotten groeien.

## Functies

- **Elke maand opnieuw**: je geeft per maand je inkomsten en kosten in. Een nieuwe maand begin je leeg of vertrek je van de vorige maand: die bronnen komen er dan als voorstel in, en elk bedrag bevestig je zelf (of pas je aan). Een maand sluit je af zodra alles klopt.
- **Gamification**: maandquests met XP, een plant die groeit over 9 levels (van Zaadje tot Woud), een reeks van geslaagde maanden, 11 badges en een felicitatie met confetti bij elke nieuwe mijlpaal. XP wordt afgeleid uit je gegevens, dus het klopt altijd.
- **Geen verdeling over het jaar**: elke inkomst of kost is eenmalig, wekelijks, maandelijks of jaarlijks en telt telkens met het volledige bedrag in de maand waarin ze valt. Wekelijks telt 4 of 5 keer, afhankelijk van de maand. Bij een nieuwe maand komen maandelijkse en wekelijkse bronnen terug als voorstel, jaarlijkse uit dezelfde maand vorig jaar, eenmalige niet.
- **Extra inkomsten en uitgaven**: een premie, bijverdienste, tandarts of herstelling op een datum naar keuze (ook in het verleden of de toekomst). Eenmalig, wekelijks, maandelijks of jaarlijks, en telkens telt het volledige bedrag mee in die maand (niet verdeeld over het jaar). Een herhaling kun je stoppen vanaf een maand zonder het verleden te wijzigen.
- **Uitgegeven**: noteer wat je echt betaalde (ook snel via de knop "Uitgave noteren") en zie per categorie hoeveel er nog over is van je budget. Vaste kosten vink je af als betaald; bij een overschrijding krijg je een waarschuwing.
- **Jaaroverzicht**: verdiend, uitgegeven en gespaard per jaar, je duurste en zuinigste maand, en de evolutie per categorie.
- **Spaarsimulator**: "wat als ik € 50 meer spaar?" toont meteen de nieuwe einddatum van elk doel en wat je nog vrij overhoudt.
- **Kredieten bij je kosten**: vink bij een kost "Dit is een krediet" aan en vul het geleende bedrag, de looptijd, de rente en de eerste afbetaling in. Kuza rekent zoals Belgische banken (gelijkwaardige maandrente) en volgt de maandlast van je bank, zodat kapitaal en intrest op de cent kloppen met je aflossingstabel. Een klik opent de details: hoeveel al betaald en nog open is, opgesplitst in kapitaal en intrest, de totale kost en een aflossingstabel per jaar. Een afbetaald krediet komt niet meer terug in een nieuwe maand.
- **Leningen**: resterende looptijd en intrest van bv. je woonkrediet, en het effect van extra of eenmalig aflossen (inclusief de wederbeleggingsvergoeding bij een hypothecair krediet).
- **Donkere modus** in dezelfde pastels: licht, donker of volgens je toestel.
- **Installeerbaar als app (PWA)**: op Android en desktop via de knop "Installeren", op iPhone/iPad via Deel → Zet op beginscherm (uitleg staat in Instellingen). Werkt offline en meldt het wanneer er een nieuwe versie is.
- **Responsive** van 320 px tot grote schermen: menubalk onderaan op mobiel, formulieren als bottom sheet, grafieken die je kunt aantikken
- **Overzicht** met kerncijfers, de check-in van de maand, je level, de laatste 6 maanden, de verdeling van je inkomen (kosten, sparen, vrij te besteden), kosten per categorie, een spaarprognose voor 12 maanden, een 50/30/20-check, komende betalingen en automatische inzichten
- **Inkomsten**: meerdere bronnen per maand
- **Kosten**: categorie, betaaldag en het onderscheid tussen noodzakelijk en optioneel, met filters en grafieken
- **Sparen**: meerdere spaardoelen met doelbedrag, maandbedrag en optionele deadline. Kuza berekent hoeveel er per maand nodig is, of je op schema zit en wanneer je je doel haalt. Geld storten of uit een pot halen kan met één klik.
- **Noodfonds**: advies op basis van X maanden vaste kosten (instelbaar)
- **Instellingen**: profiel, back-up exporteren en importeren (JSON), de demo terugzetten of alles leegmaken
- Gegevens blijven in `localStorage` in je browser; een budget uit de eerste versie wordt automatisch omgezet

Bedragen worden geschreven als `€ 2 563,23`: duizendtallen met een (vaste) spatie, decimalen met een komma.

## Stack

Nuxt 4 · TypeScript · Pinia · Tailwind CSS 4 · daisyUI 5 · SCSS · Vitest · @vite-pwa/nuxt

Elk `.vue`-bestand volgt dezelfde volgorde: `<template>`, `<script setup lang="ts">`, `<style scoped lang="scss">`.

## Aan de slag

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm test         # Vitest
pnpm typecheck
pnpm build        # statische site in .output/public (nuxt generate)
pnpm preview
pnpm generate-pwa-assets   # app-iconen opnieuw maken uit public/pwa-icon.svg
```

## Publiceren

Kuza draait volledig in de browser, dus `pnpm build` maakt een statische site. Zet de map `.output/public` op een statische host met HTTPS, zoals Netlify, Vercel, Cloudflare Pages of GitHub Pages. HTTPS is nodig om de app te kunnen installeren. De service worker werkt niet in `pnpm dev`; test installeren en offline gebruik dus met `pnpm build` en daarna `pnpm preview`.

## Structuur

```
app/
  assets/        globale CSS (Tailwind, daisyUI-thema, 3D-knoppen) en SCSS-tokens
  components/    UI-componenten, grafieken (charts/), formulieren (forms/), logboek (logbook/), gamification (game/) en PWA (pwa/)
  pages/         overzicht, inkomsten, kosten, logboek, sparen, leningen, groei, jaaroverzicht, instellingen
  plugins/       opslag in localStorage
  stores/        Pinia-store voor het budget
  types/         TypeScript-types
  utils/         rekenlogica (budget, maanden, logboek, leningen, simulator, jaar), XP en badges, thema, opmaak en demodata
  composables/   useTheme (licht/donker)
tests/           Vitest-tests
```

## Demogebruiker

Elise Vandenbroucke, met een nettoloon van € 2 563,23, een woonkrediet, vaste kosten, abonnementen, drie spaardoelen, een woonkrediet en vijf maanden geschiedenis met gelogde uitgaven. De lopende maand wacht nog op een check-in.

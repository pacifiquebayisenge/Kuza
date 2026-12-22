/**
 * Wat er nieuw is in Kuza, kort en zonder technische woorden. Teksten zijn Nederlandse sleutels voor t().
 * Nieuwste versie bovenaan; die moet gelijk zijn aan "version" in package.json (semver).
 */
export interface Release {
  version: string

  /** ISO-datum, bv. 2026-12-05. */
  date: string
  title: string
  items: string[]
}

export const changelog: Release[] = [
  {
    version: '0.7.0',
    date: '2026-12-22',
    title: 'Niets gaat verloren',
    items: [
      '💜 Bleef er op het einde van de maand geld over? Aan het begin van de nieuwe maand vraagt Kuza wat je ermee doet: meenemen, in een spaarpot of niet meenemen.',
    ],
  },
  {
    version: '0.6.22',
    date: '2026-12-12',
    title: 'Een echt weekbudget',
    items: [
      '📅 "Deze week nog vrij" is nu een echt weekbudget: bij het begin van de week wordt wat vrij is verdeeld, en alles wat je deze week uitgeeft gaat er volledig af. Wat je overhoudt of te veel uitgeeft, wordt de week erna herverdeeld.',
    ],
  },
  {
    version: '0.6.21',
    date: '2026-12-11',
    title: 'Soort krediet',
    items: [
      '🏠 Bij een krediet kies je nu meteen het soort: Woonkrediet of Andere lening. Kuza duidt het al aan als het op een woonkrediet lijkt, en rekent bij extra aflossen de juiste vergoeding voor beide (3 maanden intrest of 1 %).',
      '🌙 In donkere modus staan de percentages in je spaarpotten nu gewoon in licht wit.',
    ],
  },
  {
    version: '0.6.20',
    date: '2026-12-11',
    title: 'Beter leesbaar in het donker',
    items: [
      '🌙 In donkere modus zijn het percentage in je spaarpotten, de sluitknop van verhalen en het seizoenslabel van je tuin weer goed leesbaar.',
    ],
  },
  {
    version: '0.6.19',
    date: '2026-12-11',
    title: 'Verhalen als kaart',
    items: [
      '🎨 Verhalen zijn nu afgeronde kaarten in een kader in de kleur van de app. Zo loopt de balk bovenaan je scherm er mooi in over. Op een groot scherm staat het verhaal als staande kaart in het midden.',
    ],
  },
  {
    version: '0.6.17',
    date: '2026-12-11',
    title: 'Klaar voor nieuwjaar',
    items: [
      '🎆 Open je Kuza in januari, dan krijg je meteen je jaarverhaal in plaats van het maandverhaal van december. Ook de meldingen rond de jaarwissel gaan over je hele jaar.',
    ],
  },
  {
    version: '0.6.16',
    date: '2026-12-11',
    title: 'Als een echte app',
    items: [
      '📱 Popups gedragen zich als op je gsm: geen elastisch verspringen meer, en trek je bovenaan naar beneden, dan gaat de popup dicht.',
      '🗂️ Tik bij "Budget per categorie" op een categorie om enkel die betalingen van deze maand te zien.',
      '📅 "Daarvan al uitgegeven" staat nu op datum, nieuwste eerst.',
      '📏 Lange categorienamen lopen niet meer over elkaar.',
    ],
  },
  {
    version: '0.6.15',
    date: '2026-12-09',
    title: 'Vijf tegels',
    items: [
      '📊 Het Overzicht heeft nu een roze tegel Uitgaves. Sparen en Uitgaves tonen welk deel van je inkomen ze zijn. Op gsm staat "Totaal nog vrij te besteden" breed onderaan, op een groot scherm staan de vijf tegels naast elkaar.',
      '🧮 Ook "Totaal nog vrij te besteden" toont nu welk deel van je inkomen het is, en de vier procenten tellen samen precies 100 %.',
    ],
  },
  {
    version: '0.6.12',
    date: '2026-12-09',
    title: 'Stortingen in de verdeling',
    items: [
      '🐷 In "Nog vrij te besteden" zie je bij Sparen nu per spaarpot elke storting en opname van deze maand, en wat er volgens je plan nog moet komen.',
    ],
  },
  {
    version: '0.6.11',
    date: '2026-12-09',
    title: 'Extra stortingen tellen mee',
    items: [
      '💸 Stort je meer dan gepland in een spaarpot, dan gaat dat nu ook af van je vrij te besteden geld, je verdeling en je maandrapport. Haal je geld uit een pot, dan komt het daar terug.',
      '📅 "Over een jaar" en de verwachte datum tellen een storting van deze maand niet meer dubbel.',
    ],
  },
  {
    version: '0.6.10',
    date: '2026-12-09',
    title: 'Terug naar eenvoud',
    items: [
      '🏦 "Wat als je extra aflost?" is terug zonder kader, met de schakelaar en de labels in het midden.',
    ],
  },
  {
    version: '0.6.7',
    date: '2026-12-08',
    title: 'Rustiger aflossen',
    items: [
      '🏦 "Wat als je extra aflost?" is opnieuw ontworpen: bedragen staan boven de schuifbalken, een kleine schakelaar, één overzicht "zoals nu → met extra" en je winst in twee vrolijke labels.',
    ],
  },
  {
    version: '0.6.6',
    date: '2026-12-08',
    title: 'Duidelijker aflossen',
    items: [
      '🏦 Bij Leningen zie je nu in één oogopslag hoeveel jaar je lening korter wordt, wanneer ze klaar is in plaats van wanneer, en hoelang je nog moet aflossen. Geen tikken om te wisselen meer.',
    ],
  },
  {
    version: '0.6.5',
    date: '2026-12-07',
    title: 'Bento',
    items: [
      '🍱 Kaarten rekken niet meer uit: elke kaart is zo hoog als haar inhoud, en onderaan mag een kolom gewoon korter eindigen.',
    ],
  },
  {
    version: '0.6.4',
    date: '2026-12-07',
    title: 'Geen gaten meer',
    items: [
      '📐 Op een groot scherm staan Overzicht en Inkomsten weer in drie kolommen. Kosten, Uitgaves en Sparen houden er twee, zodat niets te smal wordt.',
      '🔧 Bij Uitgaves stonden de rijen van "Budget per categorie" op desktop over elkaar. Opgelost.',
    ],
  },
  {
    version: '0.6.3',
    date: '2026-12-07',
    title: 'De demo spreekt jouw taal',
    items: [
      '🌍 Alle voorbeeldgegevens in de demo volgen nu altijd de gekozen taal, ook een demo die je eerder in een andere taal opende.',
    ],
  },
  {
    version: '0.6.2',
    date: '2026-12-07',
    title: 'Meer confetti',
    items: [
      '🎉 Bij een felicitatie springt de confetti nu vóór de melding uit, zweeft even en dwarrelt rustig naar beneden.',
    ],
  },
  {
    version: '0.6.1',
    date: '2026-12-07',
    title: 'Kijk hem vollopen',
    items: [
      '🪙 Stort je in een spaarpot, dan gaat het venster eerst dicht. Daarna vallen de muntjes er rustig in, stijgt het water en telt het bedrag mee op.',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-07',
    title: 'Jouw Kuza, jouw volgorde',
    items: [
      '✋ Druk lang op een kaart: alles wiebelt en je sleept kaarten waar jij ze wil, of verbergt ze.',
      '🗂️ Instellingen zitten nu in groepen, met een zoekveld bovenaan.',
      '🎈 Felicitaties, verhalen en vragen komen één voor één, nooit meer over elkaar.',
      '✨ Na een update laat Kuza even zien wat er nieuw is.',
    ],
  },
  {
    version: '0.5.3',
    date: '2026-12-06',
    title: 'Een seintje',
    items: [
      '🔔 In de geïnstalleerde app vraagt Kuza of je meldingen wil. Zeg je ja, dan krijg je meteen een welkom.',
      '🏷️ Bij Kosten en Inkomsten staan categorie en frequentie netjes onder elkaar.',
    ],
  },
  {
    version: '0.5.2',
    date: '2026-12-06',
    title: 'Een nieuw icoon',
    items: [
      '🫙 Installeer je Kuza, dan staat er nu een spaarpotje met een plantje op je beginscherm.',
    ],
  },
  {
    version: '0.5.1',
    date: '2026-12-06',
    title: 'Kleine puntjes',
    items: [
      '🏷️ Kosten die niet noodzakelijk zijn heten nu "optioneel" in plaats van "wens".',
      '🌗 Wissel je tussen licht en donker, dan ververst de app zodat alle kleuren kloppen.',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-05',
    title: 'Kuza leeft mee',
    items: [
      '🌱 Je plantje leeft mee met je maand en wil elke dag een slokje water.',
      '🍂 Je tuin kleurt mee met de seizoenen, en op het einde van het jaar krijg je een jaarverhaal.',
      '📖 In een nieuwe maand speelt je maandverhaal vanzelf af.',
      '🪙 Muntjesregen op je loondag, en kleine verrassingen op feestdagen.',
      '🎈 Het menu onderaan veert mee als je van pagina wisselt.',
      '🌍 Kies je taal al bij het inloggen. Een nieuw account begint netjes leeg.',
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-04',
    title: 'Meer zien, minder zoeken',
    items: [
      '✨ Sterrennacht: een nieuw donker thema, met sterren.',
      '📈 Nieuwe tegels bij Inkomsten: je jaar tot nu, aftellen en het weer van je maand.',
      '🙈 Kies zelf welke tegels je op elke pagina ziet.',
      '🧘 Eenvoudige modus: plan alleen met inkomsten, kosten en sparen.',
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-03',
    title: 'Je budget, overal',
    items: [
      '🔐 Maak een account en vind je budget terug op al je toestellen.',
      '🧮 Tik op een tegel en zie hoe Kuza rekent.',
      '🏷️ Kuza raadt de categorie al uit de naam die je typt.',
      '📱 Netter en vlotter op je gsm.',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-02',
    title: 'Kuza leert praten',
    items: [
      '🗣️ Kuza spreekt nu Nederlands, Frans en Engels.',
      '📅 Een weekbudget, een maandrapport en je persoonlijke records.',
      '🎉 Mijlpalen voor je spaarpotten, met confetti.',
      '🏦 Je lening tot op de cent, en zien wat extra aflossen je oplevert.',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-01',
    title: 'Het eerste zaadje',
    items: [
      '🌰 Kuza is geboren: je inkomsten, kosten en spaarpotten, maand per maand.',
      '🎮 Levels, XP en quests maken van budgetteren een spelletje.',
      '📲 Zet Kuza op je beginscherm, net een echte app.',
      '🌙 Een donkere modus voor de avond.',
    ],
  },
]

const SEEN_KEY = 'kuza:seen-version'

/** Of je de nieuwste versie al bekeek in "Wat is er nieuw?". */
export function hasSeen(version: string): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === version
  }
  catch {
    return true
  }
}

export function markSeen(version: string) {
  try {
    localStorage.setItem(SEEN_KEY, version)
  }
  catch {
    // Geen opslag: dan blijft het bolletje gewoon staan.
  }
}

/**
 * Moet "Wat is er nieuw?" vanzelf even opduiken? Alleen als je een eerdere versie al kende.
 * Wie Kuza voor het eerst opent, krijgt geen nieuwtjes: alles is dan nieuw.
 */
export function newsDue(version: string): boolean {
  try {
    const seen = localStorage.getItem(SEEN_KEY)

    if (seen === null) {
      localStorage.setItem(SEEN_KEY, version)

      return false
    }

    return seen !== version
  }
  catch {
    return false
  }
}

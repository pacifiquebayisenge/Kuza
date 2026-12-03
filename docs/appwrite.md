# Kuza koppelen aan Appwrite

Zonder deze stappen werkt Kuza gewoon lokaal (localStorage). Met een account staat je budget
ook online en heb je het op al je toestellen.

## 1. Project

1. Maak op [cloud.appwrite.io](https://cloud.appwrite.io) een project, bv. **Kuza**, in regio **Frankfurt**.
2. Noteer de **Project ID** en het **API endpoint** (Settings), bv. `https://fra.cloud.appwrite.io/v1`.

## 2. Platform (anders blokkeert Appwrite de app)

Overview → **Add platform** → **Web**:

- Hostname `kuza-rho.vercel.app`
- Nog een voor `localhost` als je lokaal ontwikkelt

## 3. Inloggen

Auth → Settings: **Email/Password** staat standaard aan. Meer is niet nodig.

## 4. Database en tabel

Databases → **Create database**

- Database ID: `kuza` (exact zo, of zet je eigen id in `NUXT_PUBLIC_APPWRITE_DATABASE`)

In die database → **Create table**

- Table ID: `budgets` (exact zo)
- Kolom: **`data`**, type **Longtext** (of Text), verplicht (required)

Tabel → **Settings**

- **Permissions**: voeg de rol **Users** (alle ingelogde gebruikers) toe met enkel **Create**
- **Row security**: **aan**

Zo mag iedereen met een account zijn eigen rij aanmaken, en zet Kuza op die rij
lees-, wijzig- en verwijderrechten voor enkel die gebruiker. Niemand anders ziet je budget.

## 5. Vercel

Settings → Environment Variables:

| Naam | Waarde |
| --- | --- |
| `NUXT_PUBLIC_APPWRITE_ENDPOINT` | bv. `https://fra.cloud.appwrite.io/v1` |
| `NUXT_PUBLIC_APPWRITE_PROJECT` | je Project ID |

Daarna **Redeploy**: de waarden worden bij het bouwen in de app gezet.
Lokaal: kopieer `.env.example` naar `.env` en vul dezelfde waarden in.

## Hoe de synchronisatie werkt

- Per gebruiker één rij in `budgets`, met de gebruikers-id als rij-id en je budget als JSON in `data`.
- localStorage blijft de snelle kopie; de app werkt ook offline.
- Een wijziging gaat ±1,5 s later naar Appwrite, en ook als je de app verlaat.
- Terug in de app kijkt Kuza of een ander toestel iets wijzigde (`$updatedAt`).
- Eerste keer inloggen met gegevens op het toestel: Kuza vraagt of je ze meeneemt.
  Hebben je account én het toestel elk een budget, dan kies je zelf welk je houdt.
- Uitloggen stuurt eerst alles door en zet daarna de demo terug op dat toestel.

## Goed om te weten

Op het gratis plan pauzeert Appwrite een project na een week zonder activiteit.
Gewoon de app gebruiken houdt het actief; is het toch gepauzeerd, dan heractiveer je het in de console.
Je budget blijft intussen gewoon in de app op je toestel.

// Verzamelt alle Nederlandse zinnen die vertaald moeten worden.
// Gebruikt door de test die controleert dat Frans en Engels compleet zijn.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../app')

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)

    if (statSync(path).isDirectory()) return name === 'i18n' ? [] : files(path)

    return /\.(vue|ts)$/.test(name) ? [path] : []
  })
}

const unescape = text => text.replace(/\\'/g, '\'').replace(/\\\\/g, '\\')
const str = `'((?:[^'\\\\]|\\\\.)*)'`

export function collectKeys() {
  const keys = new Set()

  for (const file of files(root)) {
    if (file.endsWith('demo.ts')) continue
    const source = readFileSync(file, 'utf8')

    for (const m of source.matchAll(new RegExp(`\\bt\\(\\s*${str}`, 'g'))) keys.add(unescape(m[1]))

    for (const m of source.matchAll(new RegExp(`\\btn\\([^,]+,\\s*${str},\\s*${str}`, 'g'))) {
      keys.add(unescape(m[1]))
      keys.add(unescape(m[2]))
    }

    for (const m of source.matchAll(/<I18nStrong[^>]*?\stext="([^"]+)"/g)) keys.add(m[1])

    // Vaste lijsten die pas bij het tonen vertaald worden.
    const constants = [
      /label: '([^']+)'/g, /title: '([^']+)'/g, /description: '([^']+)'/g, /name: '([^']+)', min:/g,
      /^\s+(?:eenmalig|wekelijks|maandelijks|jaarlijks): '([^']+)'/gm,
    ]

    if (/(categories|colors|extras|options|game|install|withdrawals)\.ts$/.test(file)) {
      for (const re of constants) for (const m of source.matchAll(re)) keys.add(unescape(m[1]))

      if (file.endsWith('withdrawals.ts')) {
        const list = /withdrawalReasons = \[([^\]]+)\]/.exec(source)?.[1] ?? ''

        for (const m of list.matchAll(/'([^']+)'/g)) keys.add(m[1])
      }

      if (file.endsWith('install.ts')) for (const m of source.matchAll(/^\s+'(.+)',$/gm)) keys.add(unescape(m[1]))
    }
  }

  for (const k of ['Nederlands', 'Français', 'English']) keys.delete(k)

  return [...keys].sort()
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(JSON.stringify(collectKeys(), null, 1))

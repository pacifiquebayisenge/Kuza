import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { changelog } from '../app/utils/changelog'

describe('wat is er nieuw', () => {
  it('begint met de versie uit package.json', () => {
    const { version } = JSON.parse(readFileSync('package.json', 'utf8'))

    expect(changelog[0]!.version).toBe(version)
  })

  it('gebruikt semver, van nieuw naar oud', () => {
    const parts = changelog.map(release => release.version.split('.').map(Number))

    for (const [index, version] of parts.entries()) {
      expect(version).toHaveLength(3)
      if (index > 0) expect(version.join('.').localeCompare(parts[index - 1]!.join('.'), undefined, { numeric: true })).toBeLessThan(0)
    }
  })
})

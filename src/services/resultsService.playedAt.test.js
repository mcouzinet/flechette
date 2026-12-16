import { describe, it, expect } from 'vitest'
import { playedAt } from './resultsService.js'

describe('playedAt', () => {
  it("préfère la vraie date d'une victoire importée", () => {
    expect(playedAt({ created: '2026-12-13 01:02:00.000Z', date: '2026-12-06', extra: { date: '2026-12-06T23:46:08.287Z' } })).toBe('2026-12-06T23:46:08.287Z')
  })
  it("prend l'heure d'enregistrement d'une victoire en ligne", () => {
    expect(playedAt({ created: '2026-12-13 02:17:00.000Z', date: '2026-12-13', extra: null })).toBe('2026-12-13T02:17:00.000Z')
  })
  it("garde la date seule quand l'enregistrement est postérieur", () => {
    expect(playedAt({ created: '2026-10-17 10:00:00.000Z', date: '2026-06-02' })).toBe('2026-06-02')
  })
})

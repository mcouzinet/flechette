import { describe, it, expect } from 'vitest'
import { friendlyError } from './errors.js'

describe('friendlyError', () => {
  it('ne laisse jamais passer le message brut du serveur', () => {
    expect(friendlyError({ status: 400, message: 'Something went wrong.' }, 'Code invalide.')).toBe('Code invalide.')
  })
  it('distingue le réseau coupé et le quota', () => {
    expect(friendlyError({ status: 0 }, 'x')).toMatch(/connexion/)
    expect(friendlyError({ status: 429 }, 'x')).toMatch(/Attends/)
  })
})

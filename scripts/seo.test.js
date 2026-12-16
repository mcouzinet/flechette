import { describe, it, expect } from 'vitest'
import { RULES } from '../src/rules.js'
import { PAGES, gamePage, indexPage, sitemap, SITE } from './seo.js'

describe('pages pour les moteurs de recherche', () => {
  it('chaque jeu a sa page, avec toutes ses règles et sa propre adresse', () => {
    expect(PAGES.map((p) => p.id).sort()).toEqual(Object.keys(RULES).sort())
    for (const p of PAGES) {
      const html = gamePage(p)
      expect(html).toContain(`<link rel="canonical" href="${SITE}/regles/${p.slug}/">`)
      expect(html.match(/<dt>/g)).toHaveLength(RULES[p.id].length)
      expect(html.match(/<h1>/g)).toHaveLength(1)
      expect(html).not.toContain('undefined')
      expect(p.description.length).toBeLessThanOrEqual(160)
    }
  })
  it('titres uniques, et tout est dans le sommaire et le sitemap', () => {
    expect(new Set(PAGES.map((p) => p.title)).size).toBe(PAGES.length)
    for (const p of PAGES) {
      expect(indexPage()).toContain(`href="/regles/${p.slug}/"`)
      expect(sitemap()).toContain(`<loc>${SITE}/regles/${p.slug}/</loc>`)
    }
  })
})

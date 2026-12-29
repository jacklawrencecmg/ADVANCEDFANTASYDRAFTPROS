import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { generateSitemap } from './build-sitemap'

describe('production sitemap canonical routes', () => {
  it('uses generated ranking URLs and deduplicates identical directory and landing routes', () => {
    const xml = generateSitemap(['test-player'], ['/guides/league-comparison/'], ['/guides/league-comparison/', '/rankings/superflex/'], '2026-12-29')
    const urls = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), m => m[1])
    expect(urls).toContain('https://fantasydraftpros.com/rankings/superflex/')
    expect(urls).toContain('https://fantasydraftpros.com/rankings/te-premium/')
    expect(urls).not.toContain('https://fantasydraftpros.com/superflex-rankings/')
    expect(urls).not.toContain('https://fantasydraftpros.com/te-premium-rankings/')
    expect(new Set(urls).size).toBe(urls.length)
    expect(xml).toContain('https://fantasydraftpros.com/players/test-player/')
    expect(xml).toContain('<lastmod>2026-12-29</lastmod>')
  })
  it.each(['superflex','te-premium'])('preserves legacy %s ranking destination', (format) => {
    const html = readFileSync(`public/${format}-rankings/index.html`, 'utf8')
    expect(html).toContain(`rel="canonical" href="https://fantasydraftpros.com/rankings/${format}/"`)
    expect(html).toContain(`content="0; url=/rankings/${format}/"`)
    expect(html).toContain('noindex, follow')
  })
})

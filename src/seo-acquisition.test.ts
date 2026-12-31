import { describe, it, expect } from 'vitest'
import { SEASON_2027_PAGES, SEASON_2027_ROUTES, render2027Page, SIGNUP_HREF } from './seo-season-2027'
import { generateSitemap } from './build-sitemap'
import { generateEnhancedPlayerHtml } from './seo-player-pages'
import { RETAINED_PLAYER_SLUGS } from './seo-index-retention'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

describe('2027 search acquisition', () => {
  it('renders three unique indexable, lightweight guides with direct navigation', () => {
    const xml=generateSitemap([...RETAINED_PLAYER_SLUGS],[],[], '2026-12-29')
    expect(new Set(SEASON_2027_ROUTES.map(r=>r.slug)).size).toBe(3)
    for(const page of SEASON_2027_PAGES){
      const html=render2027Page(page)
      expect(html).toContain('href="https://fantasydraftpros.com'+page[0]+'"')
      expect(html).toContain('content="index, follow"')
      expect(html).toContain('href="'+SIGNUP_HREF+'"')
      expect(html.match(/<h1>/g)).toHaveLength(1)
      expect(html).not.toContain('<script')
      expect(html).toContain('No unverified 2027 projections or rankings.')
      expect(xml).toContain('<loc>https://fantasydraftpros.com'+page[0]+'</loc>')
    }
    for(const slug of RETAINED_PLAYER_SLUGS) expect(xml).toContain('/players/'+slug+'/</loc>')
  })

  it('uses an evergreen title, honest unavailable value, accessible viewport and IDP links', () => {
    const opts={name:"D'Andre Test",pos:'DL',team:'FA',age:25,tradeVal:0,posRank:0,rank:0,slug:'d-andre-test',shouldIndex:true,valuesDate:'2026-12-29',valuationStatus:'unavailable',comparablePlayers:[]}
    const html=generateEnhancedPlayerHtml(opts,'','','')
    expect(html).toContain('<title>D&#039;Andre Test Dynasty Value &amp; Trade Analysis | Fantasy Draft Pros</title>')
    expect(html).toContain('AFDP valuation unavailable')
    expect(html).toContain('href="/idp-dynasty-rankings/"')
    expect(html).not.toContain('user-scalable=no')
    expect(html).toContain('href="'+SIGNUP_HREF+'"')
    const json=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/g)].map(m=>JSON.parse(m[1]))
    expect(json[0].name).toBe(opts.name)
    expect(json[0].url).toBe('https://fantasydraftpros.com/players/'+opts.slug+'/')
    expect(html).toContain('content="index, follow')
  })

  it('keeps signup intent separate from checkout and existing player navigation', () => {
    const app=readFileSync(resolve(process.cwd(),'afdp.tsx'),'utf8')
    expect(app).toContain('href:SIGNUP_HREF')
    expect(app).toContain('url.searchParams.get("signup")!=="1"')
    expect(app).toContain('!result.data.session){setAuthMode("signup");setShowAuth(true);}')
    expect(app).toContain('loading:props.size>=64?"eager":"lazy"')
  })
})

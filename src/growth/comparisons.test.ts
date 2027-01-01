import {expect,it} from 'vitest'
import {retainPairs,selectPairs,pathFor,pairHtml,linksFor} from './comparisons'
import {generateSitemap} from '../build-sitemap'
import {ADDITIONAL_PLAYER_SLUGS,RETAINED_PLAYER_SLUGS,isPlayerIndexEligible} from '../seo-index-retention'
const row=(name:string,tradeVal:number)=>{
  const seasonEvidence={name,id:name,team:'BUF',pos:'WR',age:26,actual:{gp:12,ppr:145,std:100},projection:{ppr:201,std:145},injury:null}
  return {...seasonEvidence,seasonEvidence,slug:name,valuationStatus:'projection estimate',tradeVal,rank:10,posRank:4}
}
const a=row('alpha',4000),b=row('beta',4200),c=row('charlie',3900)
const meta={season:'2026',retrievedAt:'2026-12-30T00:00:00Z',source:'Provider',rows:[]}
const now=Date.parse(meta.retrievedAt)
it('selects only adjacent verified peers with canonical stable ordering and profile links',()=>{
  const pairs=selectPairs([a,b,c],meta,now)
  expect(pairs).toEqual(selectPairs([b,c,a],meta,now))
  expect(pairs).toHaveLength(2)
  expect(pairs[0].path).toBe(pathFor('beta','alpha'))
  expect(linksFor(pairs,'alpha')).toContain(pairs[0].path)
  const html=pairHtml(pairs[0],pairs,meta,new Map(),'/asset.js')
  const page=new DOMParser().parseFromString(html,'text/html')
  expect(page.querySelectorAll('h1')).toHaveLength(1)
  expect(page.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe('https://fantasydraftpros.com/compare/alpha/beta/')
  expect(JSON.parse(page.querySelector('script')!.textContent!).itemListElement).toHaveLength(3)
  expect(html).toContain(pairs[1].path)
  expect(html).toContain('145 PPR points in 12 games')
})
it('rejects duplicates, unsupported estimates, wrong roles, missing evidence, large gaps and stale inputs',()=>{
  for(const list of [[a,a,b],[a,{...b,tradeVal:8500}],[a,{...b,pos:'TE'}],[a,{...b,valuationStatus:'unavailable'}],[a,{...b,seasonEvidence:undefined}]]){
    expect(selectPairs(list,meta,now)).toEqual([])
  }
  expect(selectPairs([a,b],meta,now+8*86400000)).toEqual([])
  expect(selectPairs([a,b],meta,now-1)).toEqual([])
})
it('preserves new production profiles while rejecting the registry template',()=>{
  expect(new Set([...RETAINED_PLAYER_SLUGS,...ADDITIONAL_PLAYER_SLUGS]).size).toBe(716)
  for(const slug of ADDITIONAL_PLAYER_SLUGS)expect(isPlayerIndexEligible({slug,tradeVal:0})).toBe(true)
  expect(generateSitemap([],[],[],'')).not.toContain('{slug}')
})
import {assertPage,repairLinks} from './links'
it('checks final HTML instead of accepting a registered but missing destination',()=>{
  const html='<link rel="canonical" href="https://fantasydraftpros.com/"><a href="/rankings/">rankings</a>'
  const exists=(path:string)=>path==='/dynasty-rankings/'
  expect(()=>assertPage(html,'/',exists)).toThrow('Missing internal target')
  expect(()=>assertPage(repairLinks(html,exists),'/',exists)).not.toThrow()
  expect(()=>assertPage(html+html,'/',exists)).toThrow('Ineligible')
})

it('retains published pairs when fresh evidence is missing and refuses duplicate inventory',()=>{
  const [pair]=selectPairs([a,b],meta,now)
  const [updated]=selectPairs([a,{...b,tradeVal:4400}],meta,now)
  expect(retainPairs([pair],[updated])).toEqual([{pair:updated,archived:false}])
  expect(retainPairs([pair],[])).toEqual([{pair,archived:true}])
  expect(retainPairs([],[updated])).toEqual([])
  expect(()=>retainPairs([pair,pair],[])).toThrow()
  expect(pairHtml(pair,[pair],meta,new Map(),'/asset.js',true)).toContain('Archived comparison')
})

it('protects the complete first-release comparison inventory as unique canonical pairs',async()=>{
  const archive=(await import('./retained-comparisons.json')).default
  expect(archive.paths).toHaveLength(44)
  expect(new Set(archive.paths.map(([a,b])=>pathFor(a,b))).size).toBe(44)
  for(const [a,b] of archive.paths){
    expect(a<b).toBe(true)
    expect(archive.players[a].seasonEvidence.pos).toBe(archive.players[b].seasonEvidence.pos)
  }
})

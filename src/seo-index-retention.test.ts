import { describe,it,expect } from 'vitest';
import { RETAINED_PLAYER_SLUGS,isPlayerPageEligible,isPlayerIndexEligible,assertRetainedPlayerPages } from './seo-index-retention';
describe('production SEO retention',()=>{
 const url=(slug:string)=>'https://fantasydraftpros.com/players/'+slug+'/';
 const sitemap=RETAINED_PLAYER_SLUGS.map(slug=>'<loc>'+url(slug)+'</loc>').join('');
 const html=(slug:string)=>'<link rel="canonical" href="'+url(slug)+'" /><meta name="robots" content="index, follow" />';
 const existing=RETAINED_PLAYER_SLUGS[0];
 it('retains all 686 unique observed production player URLs without directory placeholders',()=>{
  expect(RETAINED_PLAYER_SLUGS).toHaveLength(686);
  expect(new Set(RETAINED_PLAYER_SLUGS).size).toBe(686);
  expect(RETAINED_PLAYER_SLUGS.every(s=>/^[a-z0-9-]+$/.test(s))).toBe(true);
  expect(RETAINED_PLAYER_SLUGS).toContain('bijan-robinson');
  expect(RETAINED_PLAYER_SLUGS).not.toContain('qb');
  expect(RETAINED_PLAYER_SLUGS).not.toContain('{slug}');
 });
 it('does not deindex an existing player when AFDP changes the valuation or team',()=>{
  expect(isPlayerPageEligible({slug:existing,team:'FA',pos:'WR'})).toBe(true);
  expect(isPlayerIndexEligible({slug:existing,tradeVal:0,valuationStatus:'unavailable'})).toBe(true);
 });
 it('keeps the value threshold and availability requirement for new player URLs',()=>{
  expect(isPlayerIndexEligible({slug:'new-player',tradeVal:999})).toBe(false);
  expect(isPlayerIndexEligible({slug:'new-player',tradeVal:1000,valuationStatus:'unavailable'})).toBe(false);
  expect(isPlayerIndexEligible({slug:'new-player',tradeVal:1000})).toBe(true);
  expect(isPlayerPageEligible({slug:'new-player',team:'FA',pos:'RB'})).toBe(false);
  expect(isPlayerPageEligible({slug:'new-player',team:'BUF',pos:'K'})).toBe(false);
 });
 it('requires all canonical indexable HTML pages in the final output',()=>{
  expect(assertRetainedPlayerPages(sitemap,html)).toBe(686);
  expect(()=>assertRetainedPlayerPages(sitemap.replace('<loc>'+url(existing)+'</loc>',''),html)).toThrow('missing from sitemap');
  expect(()=>assertRetainedPlayerPages(sitemap,s=>s===existing?html(s).replace('index, follow','noindex, follow'):html(s))).toThrow('not indexable');
  expect(()=>assertRetainedPlayerPages(sitemap,s=>s===existing?html('wrong-player'):html(s))).toThrow('wrong canonical');
  expect(()=>assertRetainedPlayerPages(sitemap,s=>{if(s===existing)throw Error('ENOENT');return html(s);})).toThrow('missing generated page');
 });
});

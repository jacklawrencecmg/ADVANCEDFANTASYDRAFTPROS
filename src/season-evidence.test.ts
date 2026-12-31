import {describe,it,expect} from 'vitest';
import {applySeasonEvidence,SEASON_EVIDENCE,playerEvidenceLabel} from './season-evidence';
import {buildSeasonSnapshot,type SeasonSnapshot,type SeasonRow} from './season-evidence-builder';
import {rankIndependentValues,valuationPoints,seasonPerformanceFactor,injuryFactor,explainIndependentValue} from './afdp-value-intelligence';
import {generateSeoData} from './seo-data';
const context={dynasty:true,superflex:false,ppr:1,tePremium:0,teams:12,idp:true};
const proj={ppr:200,std:150,half:175,gp:16};
const actual={ppr:180,std:140,half:160,gp:12};
const row=(id:string,name:string,overrides:Partial<SeasonRow>={}):SeasonRow=>({id,name,pos:'WR',team:'DET',age:25,injury:null,projection:proj,actual,...overrides});
const snap=(rows:SeasonRow[]):SeasonSnapshot=>({season:'2026',retrievedAt:'2026-12-29T12:00:00Z',source:'test fixture',rows});
const bundled=[{name:'Current WR',pos:'WR',team:'GB',age:24,proj:{PPR:100,Standard:80,Half:90},note:'2026 pick 1',ktcVal:9000},{name:'Archived WR',pos:'WR',team:'GB',age:24,proj:{PPR:120,Standard:100,Half:110},ktcVal:9000}];
describe('authorized season evidence pipeline',()=>{
 it('uses verified exact normalized name and position, updates team/age, retains archived note, appends verified rookies and labels fallback',()=>{
  const r=applySeasonEvidence(bundled,snap([row('1','Current WR'),row('2','New WR')]));
  expect(r).toHaveLength(3);
  expect(r[0]).toMatchObject({team:'DET',age:25,proj:{PPR:200,Half:175,Standard:150},evidenceKind:'authorized season projection',evidenceDate:'2026-12-29'});
  expect(r[0].note).toContain('2026 pick 1');
  expect(r[1].proj.PPR).toBe(120);
  expect(playerEvidenceLabel(r[1])).toContain('archived projection');
  expect(r[2].name).toBe('New WR');
 });
 it('does not guess identity when provider names are ambiguous',()=>{
  const r=applySeasonEvidence(bundled,snap([row('1','Current WR',{team:'DET'}),row('2','Current WR',{team:'MIN'})]));
  expect(r).toHaveLength(2);
  expect(r[0].evidenceKind).toBe('archived projection');
 });
 it('filters incomplete identities, excludes unsupported positions and retains actual negative scores without synthesizing a projection',()=>{
  const x=buildSeasonSnapshot('2026','2026-12-29T12:00:00Z',{'1':{pts_ppr:200,pts_std:150,pts_half_ppr:175},'bad':{pts_ppr:30}}, {'2':{pts_ppr:-1,pts_std:-2,gp:2}}, {'1':{full_name:'A',position:'WR',team:'DET',age:25},'2':{full_name:'B',position:'DE',team:'DET',age:25},bad:{full_name:'C',position:'P'}});
  expect(x.rows).toHaveLength(2);
  expect(x.rows.find(p=>p.id==='2')).toMatchObject({pos:'DL',actual:{ppr:-1,std:-2,gp:2}});
  expect(x.rows.find(p=>p.id==='2')?.projection).toBeUndefined();
 });
 it('uses actual per-game evidence only with real denominators and current injury status with documented model factor',()=>{
  const p={...bundled[0],seasonEvidence:row('1','Current WR')};
  expect(seasonPerformanceFactor(p,context)).toBeGreaterThan(1);
  expect(valuationPoints(p,context)).toBeGreaterThan(200);
  expect(seasonPerformanceFactor({...p,seasonEvidence:row('1','Current WR',{actual:{...actual,gp:undefined}})},context)).toBe(1);
  const injured={...p,seasonEvidence:row('1','Current WR',{injury:'IR'})};
  expect(injuryFactor(injured,context)).toBeLessThan(1);
  expect(injuryFactor(injured,{...context,dynasty:false})).toBeLessThan(injuryFactor(injured,context));
  expect(explainIndependentValue(injured,context).some(x=>x.label==='Provider injury status')).toBe(true);
 });
 it('uses actual-only scores as observed estimates, not forecasts, and only anchors a positive KTC reference',()=>{
  const rows=applySeasonEvidence(bundled,snap([row('1','Current WR',{projection:undefined})]));
  const a=rankIndependentValues(rows,context),b=rankIndependentValues(rows.map(p=>({...p,ktcVal:0})),context);
  expect(a.find(p=>p.name==='Current WR')?.tradeVal).not.toBe(b.find(p=>p.name==='Current WR')?.tradeVal);
  expect(a.find(p=>p.name==='Archived WR')?.tradeVal).not.toBe(b.find(p=>p.name==='Archived WR')?.tradeVal);
  expect(a.find(p=>p.name==='Current WR')?.valuationStatus).toBe('observed-season estimate');
  expect(valuationPoints(rows[0],context)).toBe(180);
  expect(generateSeoData(rows).allPlayers.map(p=>[p.name,p.tradeVal])).toEqual(a.map(p=>[p.name,p.tradeVal]));
 });
 it('contains actual dated authorized season rows with unique ids and current projections and actuals',()=>{
  expect(SEASON_EVIDENCE.season).toMatch(/^20\d{2}$/);
  expect(Number(SEASON_EVIDENCE.season)).toBeGreaterThanOrEqual(2026);
  expect(Date.parse(SEASON_EVIDENCE.retrievedAt)).toBeGreaterThanOrEqual(Date.parse('2026-12-29T00:00:00Z'));
  expect(Date.parse(SEASON_EVIDENCE.retrievedAt)).toBeLessThanOrEqual(Date.now()+60_000);
  expect(new Set(SEASON_EVIDENCE.rows.map(r=>r.id)).size).toBe(SEASON_EVIDENCE.rows.length);
  expect(SEASON_EVIDENCE.rows.filter(r=>r.projection).length).toBeGreaterThan(1000);
  expect(SEASON_EVIDENCE.rows.filter(r=>r.actual).length).toBeGreaterThan(500);
 });
});

import snapshot from './afdp-season-evidence.json';
import type {SeasonSnapshot,SeasonRow} from './season-evidence-builder';
import {VALUES_UPDATED_AT} from './logic';
export const SEASON_EVIDENCE=snapshot as SeasonSnapshot;
export const SEASON_EVIDENCE_DATE=SEASON_EVIDENCE.retrievedAt.slice(0,10);
export const SEASON_VALUE_LABEL=SEASON_EVIDENCE.season+" season evidence retrieved "+SEASON_EVIDENCE_DATE+"; archived fallback "+VALUES_UPDATED_AT;
type Player={name:string;pos:string;team?:string;age?:number;proj?:Record<string,number>;note?:string;[key:string]:any};
const key=(name:string,pos:string)=>name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g,"")+"|"+pos;
export function applySeasonEvidence<T extends Player>(players:T[],data:SeasonSnapshot=SEASON_EVIDENCE){
 const index=new Map<string,SeasonRow[]>();
 for(const row of data.rows){
  const k=row.pos==="DST"&&row.team?"DST|"+row.team:key(row.name,row.pos);
  index.set(k,[...(index.get(k)||[]),row]);
 }
 const used=new Set<string>();
 const names=new Set(players.map(p=>key(p.name,"")));
 const result=players.map(p=>{
  const k=p.pos==="DST"&&p.team?"DST|"+p.team:key(p.name,p.pos);
  const candidates=index.get(k)||[];
  const byTeam=candidates.filter(row=>row.team===p.team);
  const match=candidates.length===1?candidates[0]:byTeam.length===1?byTeam[0]:null;
  if(!match||used.has(match.id))return {...p,evidenceDate:VALUES_UPDATED_AT,evidenceKind:"archived projection"};
  used.add(match.id);
  const projection=match.projection;
  return {...p,...(match.team?{team:match.team}:{}),...(match.age!=null?{age:match.age}:{}),
   ...(projection?{proj:{PPR:projection.ppr,Standard:projection.std,...(projection.half!=null?{Half:projection.half}:{})}}:{}),
   note:data.season+" season evidence retrieved "+data.retrievedAt.slice(0,10)+(match.injury?" · Provider injury status: "+match.injury:"")+(match.actual?" · Observed PPR: "+match.actual.ppr:"")+(p.note?" · Archived note: "+p.note:""),
   seasonEvidence:match,evidenceDate:data.retrievedAt.slice(0,10),evidenceKind:projection?"authorized season projection":"observed season totals"};
 });
 // Add current players with complete projection, verified team and age. Do not
 // invent ambiguous identity matches or overwrite existing canonical player routes.
 for(const row of data.rows){
  if(used.has(row.id)||names.has(key(row.name,""))||!row.projection||row.projection.half==null||!row.team||row.age==null||row.pos==="DST")continue;
  const k=key(row.name,row.pos);
  if((index.get(k)||[]).length!==1)continue;
  names.add(key(row.name,""));used.add(row.id);
  result.push({name:row.name,pos:row.pos,team:row.team,age:row.age,proj:{PPR:row.projection.ppr,Half:row.projection.half,Standard:row.projection.std},note:data.season+" season evidence retrieved "+data.retrievedAt.slice(0,10)+(row.injury?" · Provider injury status: "+row.injury:""),seasonEvidence:row,evidenceDate:data.retrievedAt.slice(0,10),evidenceKind:"authorized season projection"} as any);
 }
 return result as Array<T&{seasonEvidence?:SeasonRow;evidenceDate:string;evidenceKind:string}>;
}
export function playerEvidenceLabel(p:{evidenceKind?:string;evidenceDate?:string}){
 return (p.evidenceKind||"archived projection")+" · "+(p.evidenceDate||VALUES_UPDATED_AT);
}

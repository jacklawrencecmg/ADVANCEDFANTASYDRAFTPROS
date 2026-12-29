/** Minimal authorized season evidence. Only scored rows and verified player identities. */
export type ScoreEvidence={ppr:number;std:number;half?:number;gp?:number};
export type SeasonRow={id:string;name:string;pos:string;team:string|null;age:number|null;injury:string|null;projection?:ScoreEvidence;actual?:ScoreEvidence};
export type SeasonSnapshot={season:string;retrievedAt:string;source:string;rows:SeasonRow[]};
const valid=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n);
const normalizedPos=(p:string)=>({DE:"DL",DT:"DL",EDGE:"DL",NT:"DL",ILB:"LB",OLB:"LB",MLB:"LB",CB:"DB",S:"DB",FS:"DB",SS:"DB",DEF:"DST"} as Record<string,string>)[p]||p;
const supported=new Set(["QB","RB","WR","TE","DL","LB","DB","K","DST"]);
export function buildSeasonSnapshot(season:string,retrievedAt:string,projection:Record<string,Record<string,unknown>>,actual:Record<string,Record<string,unknown>>,directory:Record<string,any>):SeasonSnapshot{
 if(!/^20\d{2}$/.test(season)||!Number.isFinite(Date.parse(retrievedAt)))throw Error("Invalid evidence season or retrieval date.");
 const scores=(row:Record<string,unknown>|undefined,isProjection:boolean):ScoreEvidence|undefined=>{
  if(!row||!valid(row.pts_ppr)||!valid(row.pts_std)||(isProjection&&(row.pts_ppr<0||row.pts_std<0)))return;
  const score:ScoreEvidence={ppr:row.pts_ppr,std:row.pts_std};
  if(valid(row.pts_half_ppr)&&(!isProjection||row.pts_half_ppr>=0))score.half=row.pts_half_ppr;
  if(valid(row.gp)&&row.gp>0&&row.gp<=18)score.gp=row.gp;
  return score;
 };
 const rows:SeasonRow[]=[];
 for(const id of [...new Set([...Object.keys(projection),...Object.keys(actual)])].sort()){
  const p=directory[id];if(!p||typeof p!=="object")continue;
  const pos=normalizedPos(p.position||"");
  const name=p.full_name||p.name||[p.first_name,p.last_name].filter(Boolean).join(" ");
  if(typeof name!=="string"||!name.trim()||!supported.has(pos))continue;
  const proj=scores(projection[id],true),obs=scores(actual[id],false);
  if(!proj&&!obs)continue;
  rows.push({id,name:name.trim(),pos,team:typeof p.team==="string"&&p.team?p.team:null,age:valid(p.age)&&p.age>=18&&p.age<=55?p.age:null,injury:typeof p.injury_status==="string"&&p.injury_status?p.injury_status:null,...(proj?{projection:proj}:{}),...(obs?{actual:obs}:{})});
 }
 if(!rows.some(r=>r.projection)||!rows.some(r=>r.actual))throw Error("Both authorized season projection and actual-stat evidence are required.");
 return {season,retrievedAt,source:"Sleeper authorized scoring API (Rotowire season projections; Sportradar actual stats; Sleeper player directory)",rows};
}

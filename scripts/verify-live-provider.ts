import {writeFileSync,mkdirSync} from 'node:fs';
import {fetchSleeperWeeklyData,fetchSleeperSeasonData,verifySleeperWeeklyActuals} from '../src/sleeper-weekly-data';
import {fetchSleeperInjuries} from '../src/sleeper-injury-report';
import {providerJson,fetchSleeperLeague} from '../src/league-import';
const base=process.env.VITE_AUTHORIZED_SLEEPER_API_BASE||'https://api.sleeper.app/v1';
const results:Array<{check:string;passed:boolean;details:unknown}>=[];
async function check(name:string,run:()=>Promise<unknown>){try{results.push({check:name,passed:true,details:await run()});}catch(e){results.push({check:name,passed:false,details:e instanceof Error?e.message:String(e)});}}
await check('NFL state',async()=>{const s=await providerJson(base,'/state/nfl');if(!s.season||!s.season_type)throw Error('NFL state missing season fields');return {season:s.season,seasonType:s.season_type,week:s.display_week??s.week};});
// Record schema-level diagnostics, not player IDs, names, payload values or credentials.
async function weekly(kind:'projections'|'stats'){
  let diagnostic:unknown=null;
  const requestDiagnostics:unknown[]=[];
  const tracedFetch:typeof fetch=async(input,init)=>{
    const response=await fetch(input,init);
    if(String(input).includes('/'+kind+'/nfl/')){
      try{
        const payload=await response.clone().json();
        const rows=Array.isArray(payload)?payload:payload&&typeof payload==='object'?Object.values(payload):[];
        const objects=rows.filter((r:unknown)=>r!==null&&typeof r==='object'&&!Array.isArray(r));
        const keys=(r:unknown)=>r&&typeof r==='object'&&!Array.isArray(r)
          ?Object.keys(r).filter(k=>/^[a-z][a-z_]{0,39}$/.test(k)).sort().slice(0,60):[];
        diagnostic={httpStatus:response.status,payloadType:Array.isArray(payload)?'array':payload===null?'null':typeof payload,rows:rows.length,objectRows:objects.length,rowFields:[...new Set(objects.slice(0,50).flatMap(keys))].sort(),nestedStatsFields:[...new Set(objects.slice(0,50).flatMap((r:any)=>keys(r.stats)))].sort(),nestedProjectionFields:[...new Set(objects.slice(0,50).flatMap((r:any)=>keys(r.projections)))].sort()};
      }catch{diagnostic={httpStatus:response.status,payloadType:'non-JSON'};}
      requestDiagnostics.push({week:new URL(String(input)).pathname.split("/").pop(),response:diagnostic});
    }
    return response;
  };
  try{
    if(kind==='stats')return {...await verifySleeperWeeklyActuals(base,tracedFetch),requestDiagnostics};
    const d=await fetchSleeperWeeklyData(base,kind,tracedFetch);
    return {season:d.season,week:d.week,rows:Object.keys(d.map).length,diagnostic};
  }catch(e){
    throw new Error((e instanceof Error?e.message:String(e))+' | Schema diagnostics: '+JSON.stringify(requestDiagnostics));
  }
}
await check('Weekly projections',()=>weekly('projections'));
await check('Weekly actual stats',()=>weekly('stats'));
await check('Provider injury directory',async()=>{const d=await fetchSleeperInjuries(base);return {rows:d.rows.length,retrievedAt:d.retrievedAt};});
await check('Regular season projections',async()=>{const d=await fetchSleeperSeasonData(base,'projections');return {season:d.season,rows:Object.keys(d.map).length,completeScoring:Object.values(d.map).filter(r=>r.ppr!=null&&r.std!=null&&r.half!=null).length};});
await check('Regular season actual stats',async()=>{const d=await fetchSleeperSeasonData(base,'stats');return {season:d.season,rows:Object.keys(d.map).length,completeScoring:Object.values(d.map).filter(r=>r.ppr!=null&&r.std!=null&&r.half!=null).length};});
const league=process.env.FDP_TEST_SLEEPER_LEAGUE_ID;
if(league){await check('Authorized read-only league roster import',async()=>{const endpoints:Record<string,number|string>={};
const tracedLeagueFetch:typeof fetch=async(input,init)=>{
 const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);
 const path=url.pathname;
 const label=path.endsWith('/players/nfl')?'player-directory':path.endsWith('/rosters')?'rosters':path.endsWith('/users')?'users':'league-metadata';
 try{const response=await fetch(input,init);endpoints[label]=response.status;return response;}catch{endpoints[label]='network-error';throw Error('League endpoint network failure');}
};
let d:Awaited<ReturnType<typeof fetchSleeperLeague>>;
try{d=await fetchSleeperLeague(league.trim(),base,tracedLeagueFetch);}catch(e){throw Error((e instanceof Error?e.message:'League import failed')+' | Endpoint status (no identifiers): '+JSON.stringify(endpoints));}return {rosters:d.rosters.length,rosterPlayers:d.rosters.reduce((n:number,r:any)=>n+(r.players?.length||0),0),users:d.users.length};});}
else results.push({check:'Authorized read-only league roster import',passed:false,details:'FDP_TEST_SLEEPER_LEAGUE_ID is not configured for CI. No league was invented.'});
mkdirSync('live-provider-evidence',{recursive:true});
writeFileSync('live-provider-evidence/results.json',JSON.stringify(results,null,2));
console.log(JSON.stringify(results,null,2));
if(results.some(r=>!r.passed))process.exitCode=1;

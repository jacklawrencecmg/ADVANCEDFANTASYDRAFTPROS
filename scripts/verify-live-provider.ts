import {writeFileSync,mkdirSync} from 'node:fs';
import {fetchSleeperWeeklyData} from '../src/sleeper-weekly-data';
import {fetchSleeperInjuries} from '../src/sleeper-injury-report';
import {providerJson,fetchSleeperLeague} from '../src/league-import';
const base=process.env.VITE_AUTHORIZED_SLEEPER_API_BASE||'https://api.sleeper.app/v1';
const results:Array<{check:string;passed:boolean;details:unknown}>=[];
async function check(name:string,run:()=>Promise<unknown>){try{results.push({check:name,passed:true,details:await run()});}catch(e){results.push({check:name,passed:false,details:e instanceof Error?e.message:String(e)});}}
await check('NFL state',async()=>{const s=await providerJson(base,'/state/nfl');if(!s.season||!s.season_type)throw Error('NFL state missing season fields');return {season:s.season,seasonType:s.season_type,week:s.display_week??s.week};});
await check('Weekly projections',async()=>{const d=await fetchSleeperWeeklyData(base,'projections');return {season:d.season,week:d.week,rows:Object.keys(d.map).length};});
await check('Weekly actual stats',async()=>{const d=await fetchSleeperWeeklyData(base,'stats');return {season:d.season,week:d.week,rows:Object.keys(d.data).length};});
await check('Provider injury directory',async()=>{const d=await fetchSleeperInjuries(base);return {rows:d.rows.length,retrievedAt:d.retrievedAt};});
const league=process.env.FDP_TEST_SLEEPER_LEAGUE_ID;
if(league){await check('Authorized read-only league roster import',async()=>{const d=await fetchSleeperLeague(league,base);return {rosters:d.rosters.length,rosterPlayers:d.rosters.reduce((n:number,r:any)=>n+(r.players?.length||0),0),users:d.users.length};});}
else results.push({check:'Authorized read-only league roster import',passed:false,details:'FDP_TEST_SLEEPER_LEAGUE_ID is not configured for CI. No league was invented.'});
mkdirSync('live-provider-evidence',{recursive:true});
writeFileSync('live-provider-evidence/results.json',JSON.stringify(results,null,2));
console.log(JSON.stringify(results,null,2));
if(results.some(r=>!r.passed))process.exitCode=1;

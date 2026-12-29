/**
 * Read-only Sleeper integration verification (authorized accounts only).
 * Run with SLEEPER_TEST_USERNAME=<username> npx tsx scripts/verify-sleeper-import.ts
 * Prints aggregate coverage only. Does not save or expose owners or IDs.
 */
import {readFileSync} from "node:fs";
import {providerJson,fetchSleeperLeague,sleeperPlayerMap,normalizeSleeperTeams,leagueMetrics} from "../src/league-import";
import {rankIndependentValues} from "../src/afdp-value-intelligence";
const username=process.env.SLEEPER_TEST_USERNAME;
if(!username)throw Error("Set SLEEPER_TEST_USERNAME.");
const base=process.env.VITE_AUTHORIZED_SLEEPER_API_BASE||"https://api.sleeper.app/v1";
const user=await providerJson(base,"/user/"+encodeURIComponent(username));
const state=await providerJson(base,"/state/nfl");
const season=state.league_season||state.season;
const leagues=await providerJson(base,"/user/"+encodeURIComponent(user.user_id)+"/leagues/nfl/"+season);
if(!Array.isArray(leagues)||!leagues.length)throw Error("No leagues returned.");
const source=readFileSync(new URL("../afdp.tsx",import.meta.url),"utf8");
function readLiteral(marker:string,open:string,close:string){const found=source.indexOf(marker);if(found<0)throw Error("Missing "+marker);const start=source.indexOf(open,found);let depth=0,end=start;for(;end<source.length;end++){if(source[end]===open)depth++;else if(source[end]===close&&--depth===0)break;}return new Function("return "+source.slice(start,end+1))();}
const players=rankIndependentValues(readLiteral("const PLAYERS=[","[","]"),{dynasty:true,superflex:false,ppr:1,tePremium:0,teams:12,idp:false});
const known=readLiteral("const SLEEPER_IDS=","{","}");
const results=[];
for(const league of leagues){
 const r=await fetchSleeperLeague(league.league_id,base);
 const teams=normalizeSleeperTeams(r.rosters,r.users,sleeperPlayerMap(players,r.db,known));
 const metrics=leagueMetrics(teams,r.league.roster_positions);
 const entries=teams.reduce((total,t)=>total+t.players.length,0);
 const unavailable=metrics.teams.reduce((total,t)=>total+t.unvaluedCount,0);
 results.push({teams:teams.length,entries,matched:entries-unavailable,unavailable,ownerMatched:teams.some(t=>t.ownerId===user.user_id)});
}
console.log(JSON.stringify({season,leagueCount:results.length,results},null,2));
if(results.some(r=>!r.ownerMatched))process.exitCode=1;

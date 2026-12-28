import {computeTeamPosValues,computePosRanksForTeams,computeOptimalLineupFromSlots} from "./logic";
type Player={name:string;pos:string;tradeVal?:number;age?:number;[k:string]:any};
type Fetcher=typeof fetch;
export function normalizeName(name:string){return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g,"");}
export function resolvePlayer(name:string,players:Player[]){const matches=players.filter(p=>normalizeName(p.name)===normalizeName(name));return matches.length===1?matches[0]:null;}
export function sleeperPlayerMap(players:Player[],db:Record<string,any>,known:Record<string,string>){
 const out:Record<string,Player>={}; const names=new Map<string,Player|null>(); for(const p of players){const k=normalizeName(p.name);names.set(k,names.has(k)?null:p);}
 for(const p of players){const id=known[p.name];if(id)out[id]=p;}
 for(const [id,p] of Object.entries(db||{})){if(out[id])continue;const name=p.full_name||p.name||[p.first_name,p.last_name].filter(Boolean).join(" ");const match=names.get(normalizeName(name));if(match)out[id]=match;else if(name)out[id]={name,pos:p.position||"?",team:p.team||"—",age:p.age||0,tradeVal:0,unvalued:true};}
 return out;
}
export function manualTeams(text:string,players:Player[]){
 const teams:any[]=[];let team:any=null;const unmatched:string[]=[];const used=new Set<string>();
 for(const line of text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)){
  if(line.startsWith("##")){const name=line.slice(2).trim();if(!name)throw Error("A team heading is missing a name.");team={name,owner:name,ownerId:"manual-"+teams.length,players:[],wins:null,losses:null,record:"Unknown",pickDetails:[]};teams.push(team);continue;}
  if(!team){team={name:"My Team",owner:"",ownerId:"manual-0",players:[],wins:null,losses:null,record:"Unknown",pickDetails:[]};teams.push(team);}
  const p=resolvePlayer(line,players);if(!p){unmatched.push(line);continue;}
  if(used.has(p.name))throw Error("Duplicate roster player: "+p.name);used.add(p.name);team.players.push(p);
 }
 if(unmatched.length)throw Error("Unmatched players: "+unmatched.join(", "));
 if(!teams.length||teams.some(t=>!t.players.length))throw Error("Enter at least one matched player per team.");
 return teams;
}
export function parseSleeperInput(input:string){const s=input.trim();if(/^\d{5,25}$/.test(s))return {id:s};if(/^https:\/\//i.test(s)){const u=new URL(s);if(!["sleeper.com","www.sleeper.com","sleeper.app","www.sleeper.app"].includes(u.hostname))throw Error("Enter a valid Sleeper league URL.");const m=u.pathname.match(/\/(?:leagues?|league)\/(\d{5,25})(?:\/|$)/);if(!m)throw Error("Sleeper URL does not contain a league ID.");return {id:m[1]};}if(!/^[a-zA-Z0-9_.-]{1,80}$/.test(s))throw Error("Enter a Sleeper username, league ID or league URL.");return {username:s};}
export async function providerJson(base:string,path:string,request:Fetcher=fetch){const res=await request(base.replace(/\/$/,"")+path,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error("Provider returned HTTP "+res.status);const data=await res.json();if(data==null)throw Error("Provider returned no data.");return data;}
export async function fetchSleeperLeague(id:string,base:string,request:Fetcher=fetch){
 if(!/^\d{5,25}$/.test(id))throw Error("Invalid Sleeper league ID.");
 const [league,rosters,users,db]=await Promise.all(["/league/"+id,"/league/"+id+"/rosters","/league/"+id+"/users","/players/nfl"].map(p=>providerJson(base,p,request)));
 if(league.league_id!==id||league.sport!=="nfl"||!Array.isArray(rosters)||!rosters.length||!Array.isArray(users)||!db||Array.isArray(db))throw Error("Incomplete NFL league response.");
 return {league,rosters,users,db};
}
export function normalizeSleeperTeams(rosters:any[],users:any[],byId:Record<string,Player>){
 return rosters.map((r,i)=>{const u=users.find(x=>x.user_id===r.owner_id);const players=(r.players||[]).map(id=>byId[id]||{name:"Unmatched Sleeper ID "+id,pos:"?",tradeVal:0,unvalued:true});
 return {idx:i,rosterId:r.roster_id,ownerId:r.owner_id||"roster-"+r.roster_id,name:u?.metadata?.team_name||u?.display_name||"Roster "+r.roster_id,owner:u?.display_name||"",players,wins:r.settings?.wins??null,losses:r.settings?.losses??null,record:r.settings?.wins!=null?r.settings.wins+"-"+r.settings.losses:"Unknown",pickDetails:[]};});
}
export function leagueMetrics(teams:any[],positions:string[]|null){
 const n=teams.length;const supported=["QB","RB","WR","TE","FLEX","SUPER_FLEX"];const rosterSlots=(positions||[]).filter(x=>supported.includes(x));const hasSlotData=rosterSlots.length>0 && (positions||[]).every(p=>supported.includes(p)||["BN","IR","TAXI","K","DEF","DL","LB","DB","IDP_FLEX"].includes(p));
 const slots=Object.fromEntries(supported.map(p=>[p,rosterSlots.filter(x=>x===p).length])) as any;
 const rows=teams.map((t,idx)=>{const players=t.players.filter(p=>!p.unvalued);const posVal=computeTeamPosValues(players);const offensiveVal=Object.values(posVal).reduce((a,b)=>a+b,0);const totalVal=players.reduce((s,p)=>s+(p.tradeVal||0),0);const ages=players.filter(p=>p.age>0);const lineup=hasSlotData?computeOptimalLineupFromSlots(players.filter(p=>["QB","RB","WR","TE"].includes(p.pos)),slots):{starterVal:null,benchVal:null};return {...t,idx,totalVal,offensiveVal,posVal,pickValue:0,...lineup,avgAge:ages.length?ages.reduce((s,p)=>s+p.age,0)/ages.length:null,playerCount:t.players.length,youngCt:ages.filter(p=>p.age<({QB:26,RB:22,WR:23,TE:25}[p.pos]||23)).length,primeCt:ages.filter(p=>p.age>=({QB:26,RB:22,WR:23,TE:25}[p.pos]||23)&&p.age<=({QB:35,RB:27,WR:29,TE:30}[p.pos]||30)).length,postCt:ages.filter(p=>p.age>({QB:35,RB:27,WR:29,TE:30}[p.pos]||30)).length,unvaluedCount:t.players.length-players.length,overallRank:1};});
 // Do not present relative league ranks if roster valuation coverage is incomplete.
 for(const row of rows)row.overallRank=1+rows.filter(t=>t.totalVal>row.totalVal).length;
 const posRanks=computePosRanksForTeams(rows.map(t=>t.posVal));const avg={posVal:Object.fromEntries(["QB","RB","WR","TE"].map(p=>[p,rows.reduce((s,t)=>s+t.posVal[p],0)/n])),starterVal:hasSlotData?rows.reduce((s,t)=>s+t.starterVal,0)/n:null,benchVal:hasSlotData?rows.reduce((s,t)=>s+t.benchVal,0)/n:null};
 return {n,teams:rows,posRanks,avg,hasSlotData,totalStarters:hasSlotData?rosterSlots.length:null};
}

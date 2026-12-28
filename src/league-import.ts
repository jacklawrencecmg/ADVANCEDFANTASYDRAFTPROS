import {computeTeamPosValues,computePosRanksForTeams,computeOptimalLineupFromSlots} from "./logic";
type Player={name:string;pos:string;tradeVal?:number;age?:number;[k:string]:any};
type Fetcher=typeof fetch;

const offenseSlots=["QB","RB","WR","TE","FLEX","SUPER_FLEX","REC_FLEX","WRRB_FLEX"];
const excludedSlots=["BN","IR","TAXI","K","DEF","DL","LB","DB","IDP_FLEX","DE","DT","CB","S"];
export function leagueSlotConfig(positions:string[]|null){
 const hasSlotData=!!positions?.some(p=>offenseSlots.includes(p))&&positions.every(p=>offenseSlots.includes(p)||excludedSlots.includes(p));
 const slots=Object.fromEntries([...offenseSlots,...excludedSlots].map(p=>[p,positions?.filter(s=>s===p).length??0]));
 return {hasSlotData,slots,totalStarters:hasSlotData?offenseSlots.reduce((n,p)=>n+slots[p],0):null};
}
export function offensiveLineup(players:Player[],positions:string[]|null){
 const {hasSlotData,slots}=leagueSlotConfig(positions);
 if(!hasSlotData)return null;
 const eligible=players.filter(p=>["QB","RB","WR","TE"].includes(p.pos));
 if(!slots.REC_FLEX&&!slots.WRRB_FLEX)return computeOptimalLineupFromSlots(eligible,slots as Parameters<typeof computeOptimalLineupFromSlots>[1]);
 // Weighted bipartite matching: add highest-value eligible players first and
 // reroute earlier matches when necessary. Never assign one player twice.
 const allowed:Record<string,string[]>={QB:["QB"],RB:["RB"],WR:["WR"],TE:["TE"],FLEX:["RB","WR","TE"],SUPER_FLEX:["QB","RB","WR","TE"],REC_FLEX:["WR","TE"],WRRB_FLEX:["WR","RB"]};
 const slotList=offenseSlots.flatMap(s=>Array(slots[s]).fill(s));
 const assigned:(Player|null)[]=slotList.map(()=>null);
 function place(p:Player,seen:Set<number>):boolean{
  for(let i=0;i<slotList.length;i++){if(seen.has(i)||!allowed[slotList[i]].includes(p.pos))continue;seen.add(i);
   if(assigned[i]===null||place(assigned[i]!,seen)){assigned[i]=p;return true;}
  }return false;
 }
 for(const p of eligible.slice().sort((a,b)=>(b.tradeVal??0)-(a.tradeVal??0)||a.name.localeCompare(b.name)))place(p,new Set());
 const starterVal=assigned.reduce((sum,p)=>sum+(p?.tradeVal??0),0);
 return {starterVal,benchVal:eligible.reduce((sum,p)=>sum+(p.tradeVal??0),0)-starterVal};
}
export function normalizeLeaguePosition(p:string){if(["DE","DT","EDGE","NT"].includes(p))return "DL";if(["ILB","OLB","MLB"].includes(p))return "LB";if(["CB","S","FS","SS"].includes(p))return "DB";return p==="DEF"?"DST":p;}

export function normalizeName(name:string){return name.toLowerCase().normalize("NFKD").replace(/\s+(jr\.?|sr\.?|ii|iii|iv)$/i,"").replace(/[^a-z0-9]/g,"");}
export function resolvePlayer(name:string,players:Player[]){const matches=players.filter(p=>normalizeName(p.name)===normalizeName(name));return matches.length===1?matches[0]:null;}
export function sleeperPlayerMap(players:Player[],db:Record<string,any>,known:Record<string,string>){
 const out:Record<string,Player>={}; const names=new Map<string,Player|null>(); for(const p of players){const k=normalizeName(p.name);names.set(k,names.has(k)?null:p);}
 for(const p of players){const id=known[p.name];if(id&&!db?.[id])out[id]=p;}
 for(const [id,p] of Object.entries(db||{})){if(out[id])continue;const name=p.full_name||p.name||[p.first_name,p.last_name].filter(Boolean).join(" ");const match=names.get(normalizeName(name))||(p.position==="DEF"?players.find(x=>x.pos==="DST"&&x.team===p.team):null);if(match)out[id]=match.valuationStatus==="unavailable"?{...match,unvalued:true}:match;else if(name)out[id]={name,pos:normalizeLeaguePosition(p.position||"?"),team:p.team||"—",age:p.age||0,tradeVal:0,unvalued:true};}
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
const dbCache=new Map<string,{at:number;data:Record<string,any>}>();
export async function fetchSleeperLeague(id:string,base:string,request:Fetcher=fetch){
 if(!/^\d{5,25}$/.test(id))throw Error("Invalid Sleeper league ID.");
 const cached=request===fetch?dbCache.get(base):null;const dbPromise=cached&&Date.now()-cached.at<86400000?Promise.resolve(cached.data):providerJson(base,"/players/nfl",request).then(data=>{if(request===fetch&&data&&!Array.isArray(data))dbCache.set(base,{at:Date.now(),data});return data;});
 const [league,rosters,users,db]=await Promise.all([...["/league/"+id,"/league/"+id+"/rosters","/league/"+id+"/users"].map(p=>providerJson(base,p,request)),dbPromise]);
 if(league.league_id!==id||league.sport!=="nfl"||!Array.isArray(rosters)||!rosters.length||!Array.isArray(users)||!db||Array.isArray(db))throw Error("Incomplete NFL league response.");
 return {league,rosters,users,db};
}
export function normalizeSleeperTeams(rosters:any[],users:any[],byId:Record<string,Player>){
 return rosters.map((r,i)=>{const u=users.find(x=>x.user_id===r.owner_id);const players=(r.players||[]).map(id=>byId[id]||{name:"Unmatched Sleeper ID "+id,pos:"?",tradeVal:0,unvalued:true});
 return {idx:i,rosterId:r.roster_id,ownerId:r.owner_id||"roster-"+r.roster_id,name:u?.metadata?.team_name||u?.display_name||"Roster "+r.roster_id,owner:u?.display_name||"",players,wins:r.settings?.wins??null,losses:r.settings?.losses??null,record:r.settings?.wins!=null?r.settings.wins+"-"+r.settings.losses:"Unknown",pickDetails:[]};});
}
export function leagueMetrics(teams:any[],positions:string[]|null){
 const n=teams.length;const {hasSlotData,slots,totalStarters}=leagueSlotConfig(positions);
 const rows=teams.map((t,idx)=>{const players=t.players.filter(p=>!p.unvalued&&p.valuationStatus!=="unavailable"&&typeof p.tradeVal==="number"&&Number.isFinite(p.tradeVal)&&p.tradeVal>=0);const posVal=computeTeamPosValues(players);const offensiveVal=Object.values(posVal).reduce((a,b)=>a+b,0);const totalVal=players.reduce((s,p)=>s+(p.tradeVal||0),0);const ages=players.filter(p=>p.age>0);const lineup=offensiveLineup(players,positions)||{starterVal:null,benchVal:null};return {...t,idx,totalVal,offensiveVal,posVal,pickValue:0,...lineup,avgAge:ages.length?ages.reduce((s,p)=>s+p.age,0)/ages.length:null,playerCount:t.players.length,youngCt:ages.filter(p=>p.age<({QB:26,RB:22,WR:23,TE:25}[p.pos]||23)).length,primeCt:ages.filter(p=>p.age>=({QB:26,RB:22,WR:23,TE:25}[p.pos]||23)&&p.age<=({QB:35,RB:27,WR:29,TE:30}[p.pos]||30)).length,postCt:ages.filter(p=>p.age>({QB:35,RB:27,WR:29,TE:30}[p.pos]||30)).length,unvaluedCount:t.players.length-players.length,overallRank:1};});
 // Sort deterministically, keeping stable owner identity and positional rank alignment.
 rows.sort((a,b)=>b.totalVal-a.totalVal||String(a.ownerId).localeCompare(String(b.ownerId)));
 for(const [idx,row] of rows.entries()){row.idx=idx;row.overallRank=1+rows.filter(t=>t.totalVal>row.totalVal).length;row.starterRank=hasSlotData?1+rows.filter(t=>t.starterVal>row.starterVal).length:null;}
 const posRanks=computePosRanksForTeams(rows.map(t=>t.posVal));const avg={totalVal:n?rows.reduce((s,t)=>s+t.totalVal,0)/n:null,posVal:Object.fromEntries(["QB","RB","WR","TE"].map(p=>[p,rows.reduce((s,t)=>s+t.posVal[p],0)/n])),starterVal:hasSlotData?rows.reduce((s,t)=>s+t.starterVal,0)/n:null,benchVal:hasSlotData?rows.reduce((s,t)=>s+t.benchVal,0)/n:null};
 return {n,teams:rows,posRanks,avg,hasSlotData,starterSlots:hasSlotData?slots:null,totalStarters};
}

export function normalizeEspnTeams(data:any,players:Player[]){
 if(!Array.isArray(data?.teams)||!data.teams.length)throw Error("ESPN did not return any teams.");
 const names=new Map<string,Player|null>();for(const p of players){const k=normalizeName(p.name);names.set(k,names.has(k)?null:p);}
 return data.teams.map((t:any,idx:number)=>{
   if(!Array.isArray(t.roster?.entries))throw Error("ESPN roster data incomplete.");
   const owner=data.members?.find((m:any)=>(t.owners||[]).includes(m.id)||m.id===t.primaryOwner);
   const roster=t.roster.entries.map((e:any)=>{const player=e.playerPoolEntry?.player;const name=player?.fullName||"Unmatched ESPN ID "+e.playerId;return names.get(normalizeName(name))||{name,pos:"?",tradeVal:0,unvalued:true};});
   return {idx,ownerId:String(t.id),owner:owner?.displayName||"",name:t.name||[t.location,t.nickname].filter(Boolean).join(" ")||"Team "+t.id,players:roster,wins:t.record?.overall?.wins??null,losses:t.record?.overall?.losses??null,record:t.record?.overall?.wins!=null?t.record.overall.wins+"-"+t.record.overall.losses:"Unknown",pickDetails:[]};
 });
}
export async function fetchEspnPublicLeague(id:string,year:string,endpoint:string,request:Fetcher=fetch){
 if(!/^\d{1,15}$/.test(id)||!/^20\d{2}$/.test(year))throw Error("Enter a valid ESPN league ID and season.");
 const res=await request(endpoint,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({leagueId:id,year}),signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error("ESPN provider returned HTTP "+res.status+". Private leagues require authorized access.");
 const json=await res.json();if(!Array.isArray(json?.teams)||!json.teams.length)throw Error("Incomplete ESPN league response.");
 return json;
}

// Simulate a two-team player exchange only when imported ownership and values are known.
export function simulateRosterTrade(teams:any[]|null,ownerIdx:number|null,a:Player[],b:Player[],positions:string[]|null){
 const unavailable=(warning:string)=>({impact:null,userSide:null,warnings:[warning]});
 const user=ownerIdx==null?null:teams?.[ownerIdx];
 if(!user||!teams||ownerIdx==null||!a.length||!b.length)return {impact:null,userSide:null,warnings:[]};
 const key=(p:Player)=>p.name+"|"+p.pos;
 const owned=new Set<string>(user.players.map(key));
 const aa=a.filter(p=>p.pos!=="PICK"),bb=b.filter(p=>p.pos!=="PICK");
 const all=aa.concat(bb);
 if(new Set(all.map(key)).size!==all.length)return unavailable("Duplicate player assets prevent roster simulation.");
 const isMine=(players:Player[])=>players.length>0&&players.every(p=>owned.has(key(p)));
 const describeMissing=(players:Player[])=>players.map(p=>{const other=teams.find((t,i)=>i!==ownerIdx&&t.players.some(q=>key(q)===key(p)));return p.name+(other?" (on another roster: "+other.name+")":" (not on any imported roster)");}).join(", ");
 const side=isMine(aa)&&bb.every(p=>!owned.has(key(p)))?"A":isMine(bb)&&aa.every(p=>!owned.has(key(p)))?"B":null;
 if(!side){
  const aHas=aa.some(p=>owned.has(key(p))),bHas=bb.some(p=>owned.has(key(p)));
  if(aHas&&bHas)return unavailable("Both sides contain your rostered players; ownership is ambiguous.");
  if(aHas!==bHas){const invalid=(aHas?aa:bb).filter(p=>!owned.has(key(p)));return unavailable("Some outgoing players are not on your roster: "+describeMissing(invalid)+".");}
  return unavailable("Cannot confirm which side belongs to your connected roster.");
 }
 const sent=side==="A"?aa:bb,received=side==="A"?bb:aa;
 const matching=teams.map((t,i)=>({t,i})).filter(({t,i})=>i!==ownerIdx&&received.length>0&&received.every(p=>t.players.some(q=>key(q)===key(p))));
 if(matching.length!==1)return unavailable("Cannot confirm all received players belong to one opposing roster: "+describeMissing(received)+".");
 const partner=matching[0];const sentKeys=new Set(sent.map(key)),receivedKeys=new Set(received.map(key));
 const outgoing:Player[]=user.players.filter(p=>sentKeys.has(key(p)));
 const incoming:Player[]=partner.t.players.filter(p=>receivedKeys.has(key(p)));
 const before:Player[]=user.players;
 const after=before.filter(p=>!sentKeys.has(key(p))).concat(incoming);
 const valued=(p:Player)=>!p.unvalued&&p.valuationStatus!=="unavailable"&&typeof p.tradeVal==="number"&&Number.isFinite(p.tradeVal)&&p.tradeVal>=0;
 if(!before.concat(after).every(valued))return unavailable("Roster impact is unavailable until all affected roster players have AFDP values.");
 const afterTeams=teams.map((t,i)=>i===ownerIdx?{...t,players:after}:i===partner.i?{...t,players:t.players.filter(p=>!receivedKeys.has(key(p))).concat(outgoing)}:t);
 const total=(players:Player[])=>players.reduce((sum,p)=>sum+p.tradeVal!,0);
 const bVal=total(before),aVal=total(after);
 const pgB=computeTeamPosValues(before),pgA=computeTeamPosValues(after);
 const fullyValued=teams.every(t=>t.players.every(valued));
 const prB=fullyValued?computePosRanksForTeams(teams.map(t=>computeTeamPosValues(t.players)))[ownerIdx]:null;
 const prA=fullyValued?computePosRanksForTeams(afterTeams.map(t=>computeTeamPosValues(t.players)))[ownerIdx]:null;
 const supported=leagueSlotConfig(positions).hasSlotData;
 const lineup=(players:Player[])=>{const l=offensiveLineup(players.map(p=>({...p,name:key(p)})),positions);return l?{sv:l.starterVal,bv:l.benchVal}:null;};
 const warnings:string[]=[];
 if(!fullyValued)warnings.push("League-wide positional ranks unavailable because some player values are missing.");
 if(a.concat(b).some(p=>p.pos==="PICK"))warnings.push("Roster impact excludes draft picks; pick ownership and future capital are not verified.");
 return {userSide:side,warnings,impact:{side,team:user.name,bVal,aVal,delta:aVal-bVal,pgA,pgB,prA,prB,lnB:supported?lineup(before):null,lnA:supported?lineup(after):null,ownr:outgoing.map(p=>({name:p.name,onRoster:true,otherTeam:null}))}};
}

import React,{useEffect,useMemo,useState} from "react";
const LABELS:Record<string,string>={h2h:"Moneyline",spreads:"Point spread",totals:"Game total",outrights:"Futures odds",player_pass_yds:"Passing yards",player_pass_tds:"Passing touchdowns",player_rush_yds:"Rushing yards",player_reception_yds:"Receiving yards",player_receptions:"Receptions",player_anytime_td:"Anytime touchdown"};
const stamp=(s:string)=>s?new Date(s).toLocaleString():"Not available";
const american=(n:number)=>n>0?"+"+n:String(n);
export function VegasLive({mode,token,edgeUrl,theme:T}:{mode:string;token?:string;edgeUrl:string|null;theme:any}){
 const [data,setData]=useState<any>(null),[events,setEvents]=useState<any[]>([]),[event,setEvent]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(true),[refresh,setRefresh]=useState(0),[market,setMarket]=useState("all"),[book,setBook]=useState("all"),[search,setSearch]=useState(""),[week,setWeek]=useState(""),[page,setPage]=useState(0);
 const request=async(m:string,id:string,signal:AbortSignal)=>{
   if(!edgeUrl||!token)throw new Error("Sign in to access Vegas.");
   const r=await fetch(edgeUrl+"/afdp-vegas",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({mode:m,eventId:id}),signal});
   if(!r.ok)throw new Error(r.status===401||r.status===403?"An active paid subscription is required.":"Vegas feed temporarily unavailable.");
   return r.json();
 };
 useEffect(()=>{setMarket("all");setBook("all");setSearch("");setPage(0);},[mode,event,week]);
 useEffect(()=>{
   if(mode!=="props")return;
   const c=new AbortController();
   request("events","",c.signal).then(d=>{if(c.signal.aborted)return;const next=(d.events||[]).filter((x:any)=>Date.parse(x.startsAt)>Date.now());setEvents(next);setEvent(old=>next.some((x:any)=>x.id===old)?old:next[0]?.id||"");if(!next.length){setBusy(false);setError(d.reason||"No upcoming NFL games are currently listed.");}}).catch(e=>{if(!c.signal.aborted){setError(e.message);setBusy(false);}});
   return ()=>c.abort();
 },[mode,token,edgeUrl,refresh]);
 useEffect(()=>{
   if(mode==="props"&&!event)return;
   const c=new AbortController();setData(null);setBusy(true);setError("");
   request(mode,event,c.signal).then(d=>{if(!c.signal.aborted){setData(d);if(mode==="history"){const first=(d.archive||[])[0];setWeek(old=>old|| (first?first.nfl_season+"-"+first.nfl_week:d.snapshots?.[0]?.id||""));}}}).catch(e=>{if(!c.signal.aborted)setError(e.message);}).finally(()=>{if(!c.signal.aborted)setBusy(false);});
   return ()=>c.abort();
 },[mode,event,token,edgeUrl,refresh]);
 useEffect(()=>{const t=setInterval(()=>setRefresh(v=>v+1),300000);return()=>clearInterval(t);},[]);
 const historyOptions=useMemo(()=>{const map=new Map<string,string>();for(const r of data?.archive||[])map.set(r.nfl_season+"-"+r.nfl_week,r.nfl_season+" Week "+r.nfl_week+" · archived games");for(const s of data?.snapshots||[])map.set(s.id,stamp(s.fetchedAt)+" · "+s.mode+" snapshot");return [...map];},[data]);
 const snap=mode==="history"?data?.snapshots?.find((s:any)=>s.id===week):null;
 const quotes:any[]=(mode==="history"?snap?.quotes||[]:data?.quotes||[]).filter((q:any)=>mode==="history"||Date.parse(q.startsAt)>Date.now());
 const books=[...new Set<string>(quotes.map(q=>q.book))].sort(),markets=[...new Set<string>(quotes.map(q=>q.market))];
 const filtered=quotes.filter(q=>(market==="all"||q.market===market)&&(book==="all"||q.book===book)&&(!search||[q.player,q.outcome,q.home,q.away,q.competition].join(" ").toLowerCase().includes(search.toLowerCase())));
 const style={padding:"9px 12px",background:T.bgInput,color:T.text,border:"1px solid "+T.border,borderRadius:9,fontSize:13,maxWidth:"100%"};
 const archive=(data?.archive||[]).filter((r:any)=>r.nfl_season+"-"+r.nfl_week===week);
 const currentData=data?.mode===mode;
 const scripts=mode==="lines"?Array.from(new Set(quotes.map(q=>q.eventId))).map(id=>{
   const game=quotes.filter(q=>q.eventId===id), first=game[0];
   const median=(values:number[])=>{const sorted=values.sort((a,b)=>a-b);return sorted.length?sorted.length%2?sorted[Math.floor(sorted.length/2)]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2:null;};
   const spread=median(game.filter(q=>q.market==="spreads"&&q.outcome===first.home&&typeof q.point==="number").map(q=>q.point));
   const total=median(game.filter(q=>q.market==="totals"&&q.outcome==="Over"&&typeof q.point==="number").map(q=>q.point));
   const script=(n:number)=>n<=-7?"Positive Script":n<=-3?"Slight Fav":n>=7?"Negative Script":n>=3?"Slight Dog":"Neutral";
   return {id,home:first.home,away:first.away,spread,total,homeScript:spread===null?"Unavailable":script(spread),awayScript:spread===null?"Unavailable":script(-spread)};
 }):[];
 return <section aria-label="Verified sportsbook markets" style={{background:T.bgCard,border:"1px solid "+T.border,borderRadius:16,padding:16,marginBottom:16,color:T.text}}>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}><div><h3 style={{margin:0,fontSize:17,fontWeight:800}}>{mode==="lines"?"Sportsbook prices":mode==="futures"?"Super Bowl winner":mode==="divisions"?"Division winners":mode==="wintotals"?"Season win totals":mode==="awards"?"NFL awards":mode==="props"?"Player props":"Prior weeks & captured odds"}</h3><div style={{fontSize:12,color:T.textSub,marginTop:5}}>The Odds API · {mode==="history"?"Historical snapshots":data?.stale?"Stale snapshot — not current":currentData&&data?.fetchedAt?"Fetched "+stamp(data.fetchedAt):"Source-backed odds"}</div></div><button style={{...style,cursor:"pointer",fontWeight:700}} onClick={()=>setRefresh(v=>v+1)} disabled={busy}>{busy?"Checking…":"Refresh"}</button></div>
   {mode==="props"&&<label style={{display:"block",marginTop:12,fontSize:12}}>Upcoming game <select aria-label="Upcoming game" style={{...style,display:"block",marginTop:5}} value={event} onChange={e=>{setData(null);setBusy(true);setEvent(e.target.value);}}>{events.map(e=><option key={e.id} value={e.id}>{e.away} @ {e.home} · {stamp(e.startsAt)}</option>)}</select></label>}
   {mode==="history"&&historyOptions.length>0&&<label style={{display:"block",marginTop:12,fontSize:12}}>Archived week or snapshot <select style={{...style,display:"block",marginTop:5}} value={week} onChange={e=>setWeek(e.target.value)}>{historyOptions.map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>}
   {busy?<p role="status">Loading verified odds…</p>:error?<p role="alert">{error}</p>:currentData&&data?.reason?<p role="status" style={{fontSize:13,color:T.textSub}}>{data.reason}</p>:null}
   {currentData&&data?.status==="unavailable"&&!busy&&<p style={{fontSize:13,color:T.textSub}}>No current verified prices available. Older estimates are not shown as live odds.</p>}
   {archive.length>0&&<div style={{overflowX:"auto",marginTop:12}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr><th>Matchup</th><th>Home spread</th><th>Total</th><th>Captured</th></tr></thead><tbody>{archive.map((r:any,i:number)=><tr key={i}><td style={{padding:8}}>{r.away_team} @ {r.home_team}</td><td>{r.home_spread??"—"}</td><td>{r.total??"—"}</td><td>{stamp(r.created_at)}</td></tr>)}</tbody></table></div>}
   {scripts.length>0&&currentData&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:8,marginTop:12}}>{scripts.map(g=><div key={g.id} style={{background:T.bgInput,border:"1px solid "+T.border,borderRadius:12,padding:10,fontSize:12}}><strong>{g.away} @ {g.home}</strong><p style={{margin:"5px 0"}}>Median home spread: {g.spread??"—"} · total: {g.total??"—"}</p><div>{g.home}: {g.homeScript}</div><div>{g.away}: {g.awayScript}</div></div>)}</div>}
   {quotes.length>0&&currentData&&<><div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"14px 0"}}><input aria-label="Search odds" placeholder="Search player or team" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} style={style}/><select aria-label="Market" style={style} value={market} onChange={e=>{setMarket(e.target.value);setPage(0);}}><option value="all">All markets</option>{markets.map(m=><option key={m} value={m}>{LABELS[m]||m}</option>)}</select><select aria-label="Sportsbook" style={style} value={book} onChange={e=>{setBook(e.target.value);setPage(0);}}><option value="all">All sportsbooks</option>{books.map(b=><option key={b} value={b}>{b}</option>)}</select></div>
   <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12,textAlign:"left"}}><thead><tr>{["Selection / event","Market","Book","Line","Odds","Book update"].map(h=><th key={h} scope="col" style={{padding:8,color:T.textSub}}>{h}</th>)}</tr></thead><tbody>{filtered.slice(page*50,page*50+50).map((q,i)=><tr key={i} style={{borderTop:"1px solid "+T.border}}><td style={{padding:8,fontWeight:700}}>{q.player?q.player+" · "+q.outcome:q.outcome}<div style={{fontSize:10,color:T.textSub,fontWeight:400}}>{q.competition||[q.away,q.home].filter(Boolean).join(" @ ")} · {stamp(q.startsAt)}</div></td><td>{LABELS[q.market]||q.market}</td><td>{q.book}</td><td>{q.point??"—"}</td><td style={{fontWeight:800,color:T.text}}>{american(q.price)}</td><td>{stamp(q.updatedAt)}</td></tr>)}</tbody></table></div>
   <div style={{display:"flex",gap:8,justifyContent:"space-between",alignItems:"center",marginTop:12,fontSize:12}}><button style={style} disabled={!page} onClick={()=>setPage(p=>p-1)}>Previous</button><span>{filtered.length?Math.min(page*50+1,filtered.length):0}–{Math.min((page+1)*50,filtered.length)} of {filtered.length}</span><button style={style} disabled={(page+1)*50>=filtered.length} onClick={()=>setPage(p=>p+1)}>Next</button></div></>}
   {mode==="history"&&snap&&<p style={{fontSize:12,color:T.textSub}}>Captured {stamp(snap.fetchedAt)}; not a verified closing line or settled result.</p>}
 </section>;
}

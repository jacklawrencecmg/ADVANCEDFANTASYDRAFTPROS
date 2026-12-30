import React,{useEffect,useMemo,useState} from "react";
import {settleGameQuote} from "../supabase/functions/afdp-vegas/markets";
const LABELS:Record<string,string>={h2h:"Moneyline",spreads:"Point spread",totals:"Game total",outrights:"Futures odds",player_pass_yds:"Passing yards",player_pass_tds:"Passing touchdowns",player_rush_yds:"Rushing yards",player_reception_yds:"Receiving yards",player_receptions:"Receptions",player_anytime_td:"Anytime touchdown"};
const stamp=(s:string)=>s?new Date(s).toLocaleString():"Not available";
const nflWeek=(date:string)=>Math.max(1,Math.min(18,Math.floor((Date.parse(date)-Date.parse("2026-09-10T00:00:00Z"))/604800000)+1));
const american=(n:number)=>n>0?"+"+n:String(n);
export function VegasLive({mode,token,edgeUrl,theme:T}:{mode:string;token?:string;edgeUrl:string|null;theme:any}){
 const [data,setData]=useState<any>(null),[events,setEvents]=useState<any[]>([]),[event,setEvent]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(true),[refresh,setRefresh]=useState(0),[market,setMarket]=useState("all"),[book,setBook]=useState("all"),[search,setSearch]=useState(""),[week,setWeek]=useState(""),[page,setPage]=useState(0),[propHistory,setPropHistory]=useState(false),[legacyProps,setLegacyProps]=useState<any>(null),[legacyError,setLegacyError]=useState(""),[legacyLoading,setLegacyLoading]=useState(false);
 const request=async(m:string,id:string,signal:AbortSignal)=>{
   if(!edgeUrl||!token)throw new Error("Sign in to access Vegas.");
   const r=await fetch(edgeUrl+"/afdp-vegas",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({mode:m,eventId:id}),signal});
   if(!r.ok)throw new Error(r.status===401||r.status===403?"An active paid subscription is required.":"Vegas feed temporarily unavailable.");
   return r.json();
 };
 useEffect(()=>{setMarket("all");setBook("all");setSearch("");setPage(0);},[mode,event,week]);
 useEffect(()=>{
   if(mode!=="props"||propHistory)return;
   const c=new AbortController();
   request("events","",c.signal).then(d=>{if(c.signal.aborted)return;const next=(d.events||[]).filter((x:any)=>Date.parse(x.startsAt)>Date.now());setEvents(next);setEvent(old=>next.some((x:any)=>x.id===old)?old:next[0]?.id||"");if(!next.length){setBusy(false);setError(d.reason||"No upcoming NFL games are currently listed.");}}).catch(e=>{if(!c.signal.aborted){setError(e.message);setBusy(false);}});
   return ()=>c.abort();
 },[mode,token,edgeUrl,refresh,propHistory]);
 useEffect(()=>{
   if(mode==="props"&&!propHistory&&!event)return;
   const c=new AbortController();setData(null);setBusy(true);setError("");
   request(propHistory?"history":mode,event,c.signal).then(d=>{if(!c.signal.aborted){setData(d);if(mode==="history"||propHistory){const first=(d.archive||[])[0];setWeek(old=>{const choices=propHistory?(d.snapshots||[]).filter((s:any)=>s.mode==="props"):(d.snapshots||[]);return choices.some((s:any)=>s.id===old)||(!propHistory&&(d.archive||[]).some((r:any)=>r.nfl_season+"-"+r.nfl_week===old))?old:propHistory?choices[0]?.id||"":first?first.nfl_season+"-"+first.nfl_week:choices[0]?.id||"";});}}}).catch(e=>{if(!c.signal.aborted)setError(e.message);}).finally(()=>{if(!c.signal.aborted)setBusy(false);});
   return ()=>c.abort();
 },[mode,event,token,edgeUrl,refresh,propHistory]);
 useEffect(()=>{const t=setInterval(()=>setRefresh(v=>v+1),300000);return()=>clearInterval(t);},[]);
 const historyOptions=useMemo(()=>{const map=new Map<string,string>();for(const r of (propHistory?[]:data?.archive||[]))map.set(r.nfl_season+"-"+r.nfl_week,r.nfl_season+" Week "+r.nfl_week+" · archived games");for(const s of (data?.snapshots||[]).filter((s:any)=>!propHistory||s.mode==="props"))map.set(s.id,((s.mode==="props"||s.mode==="lines")&&s.quotes?.[0]?.startsAt?"Week "+nflWeek(s.quotes[0].startsAt)+" · ":"")+stamp(s.fetchedAt)+" · "+s.mode+" snapshot");return [...map];},[data,propHistory]);
 const viewingHistory=mode==="history"||propHistory;
 const snap=viewingHistory?data?.snapshots?.find((s:any)=>s.id===week):null;
 const selectedLegacyWeek= /^\d{4}-\d{1,2}$/.test(week)?week: snap?.quotes?.[0]?.startsAt?"2026-"+nflWeek(snap.quotes[0].startsAt):"";
 useEffect(()=>{
   setLegacyProps(null);setLegacyError("");setLegacyLoading(false);
   if(!viewingHistory||!selectedLegacyWeek||!token||!edgeUrl)return;
   const [season,nflWeek]=selectedLegacyWeek.split("-").map(Number);
   const c=new AbortController();setLegacyLoading(true);
   fetch(edgeUrl+"/fetch-grade-props",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({week:nflWeek,season,fetch_only:true}),signal:c.signal}).then(async r=>{if(!r.ok)throw Error("Stored prop results are unavailable for this week.");const d=await r.json();if(!Array.isArray(d.props)||!Array.isArray(d.results))throw Error("Stored prop results are unavailable for this week.");if(!c.signal.aborted)setLegacyProps(d);}).catch(e=>{if(!c.signal.aborted)setLegacyError(e.message);}).finally(()=>{if(!c.signal.aborted)setLegacyLoading(false);});
   return()=>c.abort();
 },[viewingHistory,selectedLegacyWeek,token,edgeUrl]);
 const quotes:any[]=(viewingHistory?snap?.quotes||[]:data?.quotes||[]).filter((q:any)=>viewingHistory||Date.parse(q.startsAt)>Date.now());
 const books=[...new Set<string>(quotes.map(q=>q.book))].sort(),markets=[...new Set<string>(quotes.map(q=>q.market))];
 const filtered=quotes.filter(q=>(market==="all"||q.market===market)&&(book==="all"||q.book===book)&&(!search||[q.player,q.outcome,q.home,q.away,q.competition].join(" ").toLowerCase().includes(search.toLowerCase())));
 const style={padding:"9px 12px",background:T.bgInput,color:T.text,border:"1px solid "+T.border,borderRadius:9,fontSize:13,maxWidth:"100%",minHeight:44,minWidth:100};
 const archive=(data?.archive||[]).filter((r:any)=>r.nfl_season+"-"+r.nfl_week===week);
 const currentData=data?.mode===(propHistory?"history":mode);
 const grade=(q:any)=>settleGameQuote(q,data?.scores?.find((s:any)=>s.eventId===q.eventId));
 const scored=quotes.filter(q=>grade(q)!=="Unverified");
 const totals={favorites:scored.filter(q=>q.market==="spreads"&&q.point<0&&grade(q)==="Covers").length,dogs:scored.filter(q=>q.market==="spreads"&&q.point>0&&grade(q)==="Covers").length,over:scored.filter(q=>q.market==="totals"&&q.outcome==="Over"&&grade(q)==="Wins").length,under:scored.filter(q=>q.market==="totals"&&q.outcome==="Under"&&grade(q)==="Wins").length};

 const scripts=mode==="lines"?Array.from(new Set(quotes.map(q=>q.eventId))).map(id=>{
   const game=quotes.filter(q=>q.eventId===id), first=game[0];
   const median=(values:number[])=>{const sorted=values.sort((a,b)=>a-b);return sorted.length?sorted.length%2?sorted[Math.floor(sorted.length/2)]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2:null;};
   const spread=median(game.filter(q=>q.market==="spreads"&&q.outcome===first.home&&typeof q.point==="number").map(q=>q.point));
   const total=median(game.filter(q=>q.market==="totals"&&q.outcome==="Over"&&typeof q.point==="number").map(q=>q.point));
   const script=(n:number)=>n<=-7?"Positive Script":n<=-3?"Slight Fav":n>=7?"Negative Script":n>=3?"Slight Dog":"Neutral";
   return {id,home:first.home,away:first.away,spread,total,homeScript:spread===null?"Unavailable":script(spread),awayScript:spread===null?"Unavailable":script(-spread)};
 }):[];
 return <section aria-label="Verified sportsbook markets" style={{background:T.bgCard,border:"1px solid "+T.border,borderRadius:16,padding:16,marginBottom:16,color:T.text}}>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}><div><h3 style={{margin:0,fontSize:17,fontWeight:800}}>{mode==="lines"?"Sportsbook prices":mode==="futures"?"Super Bowl winner":mode==="divisions"?"Division winners":mode==="wintotals"?"Season win totals":mode==="awards"?"NFL awards":mode==="props"?(propHistory?"Historical player props":events.find(e=>e.id===event)?"Week "+nflWeek(events.find(e=>e.id===event).startsAt)+" Player Props":"Player Props"):"Prior Weeks Results & captured odds"}</h3><div style={{fontSize:12,color:T.textSub,marginTop:5}}>The Odds API · {viewingHistory?"Historical snapshots":data?.stale?"Stale snapshot — not current":currentData&&data?.fetchedAt?"Fetched "+stamp(data.fetchedAt):"Source-backed odds"}</div></div><button style={{...style,cursor:"pointer",fontWeight:700}} onClick={()=>setRefresh(v=>v+1)} disabled={busy}>{busy?"Checking…":"Refresh"}</button></div>
   {mode==="props"&&<div style={{display:"flex",gap:8,marginTop:12}}><button style={style} aria-pressed={!propHistory} disabled={!propHistory} onClick={()=>{setData(null);setBusy(true);setPropHistory(false);setWeek("");}}>Upcoming games</button><button style={style} aria-pressed={propHistory} disabled={propHistory} onClick={()=>{setData(null);setBusy(true);setPropHistory(true);setWeek("");}}>Prior props</button></div>}
   {mode==="props"&&!propHistory&&<label style={{display:"block",marginTop:12,fontSize:12}}>Upcoming game <select aria-label="Upcoming game" style={{...style,display:"block",marginTop:5}} value={event} onChange={e=>{setData(null);setBusy(true);setEvent(e.target.value);}}>{events.map(e=><option key={e.id} value={e.id}>{e.away} @ {e.home} · {stamp(e.startsAt)}</option>)}</select></label>}
   {viewingHistory&&historyOptions.length>0&&<label style={{display:"block",marginTop:12,fontSize:12}}>Archived week or snapshot <select style={{...style,display:"block",marginTop:5}} value={week} onChange={e=>setWeek(e.target.value)}>{historyOptions.map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>}
   {busy?<p role="status">Loading verified odds…</p>:error?<p role="alert">{error}</p>:currentData&&data?.reason?<p role="status" style={{fontSize:13,color:T.textSub}}>{data.reason}</p>:null}
   {currentData&&data?.status==="unavailable"&&!busy&&<p style={{fontSize:13,color:T.textSub}}>No current verified prices available. Older estimates are not shown as live odds.</p>}
   {viewingHistory&&!busy&&historyOptions.length===0&&<p>No archived {propHistory?"player props":"game odds"} available.</p>}
   {mode==="history"&&data?.scores?.length>0&&<details style={{marginTop:12}}><summary>Verified recent final scores</summary>{data.scores.map((s:any)=><div key={s.eventId} style={{fontSize:12,padding:6}}>{s.away} {s.awayScore} – {s.home} {s.homeScore} · {stamp(s.startsAt)}</div>)}</details>}
   {archive.length>0&&!propHistory&&<div style={{overflowX:"auto",marginTop:12}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr><th>Matchup</th><th>Home spread</th><th>Total</th><th>Captured</th></tr></thead><tbody>{archive.map((r:any,i:number)=><tr key={i}><td style={{padding:8}}>{r.away_team} @ {r.home_team}</td><td>{r.home_spread??"—"}</td><td>{r.total??"—"}</td><td>{stamp(r.created_at)}</td></tr>)}</tbody></table></div>}
   {scripts.length>0&&currentData&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:8,marginTop:12}}>{scripts.map(g=><div key={g.id} style={{background:T.bgInput,border:"1px solid "+T.border,borderRadius:12,padding:10,fontSize:12}}><strong>{g.away} @ {g.home}</strong><p style={{margin:"5px 0"}}>Median home spread: {g.spread??"—"} · total: {g.total??"—"}</p><div>{g.home}: {g.homeScript}</div><div>{g.away}: {g.awayScript}</div></div>)}</div>}
   {viewingHistory&&scored.length>0&&<div style={{fontSize:12,padding:10,background:T.bgInput,borderRadius:10}}>Verified quote results (per sportsbook, not per game): Favorites cover {totals.favorites} · Underdogs cover {totals.dogs} · Over {totals.over} · Under {totals.under}. Pushes shown per quote.</div>}
   {quotes.length>0&&currentData&&<><div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"14px 0"}}><input aria-label="Search odds" placeholder="Search player or team" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} style={style}/><select aria-label="Market" style={style} value={market} onChange={e=>{setMarket(e.target.value);setPage(0);}}><option value="all">All markets</option>{markets.map(m=><option key={m} value={m}>{LABELS[m]||m}</option>)}</select><select aria-label="Sportsbook" style={style} value={book} onChange={e=>{setBook(e.target.value);setPage(0);}}><option value="all">All sportsbooks</option>{books.map(b=><option key={b} value={b}>{b}</option>)}</select></div>
   <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12,textAlign:"left"}}><thead><tr>{["Selection / event","Market","Book","Line","Odds","Book update",...(viewingHistory?["Verified result"]:[])].map(h=><th key={h} scope="col" style={{padding:8,color:T.textSub}}>{h}</th>)}</tr></thead><tbody>{filtered.slice(page*50,page*50+50).map((q,i)=><tr key={i} style={{borderTop:"1px solid "+T.border}}><td style={{padding:8,fontWeight:700}}>{q.player?q.player+" · "+q.outcome:q.outcome}<div style={{fontSize:10,color:T.textSub,fontWeight:400}}>{q.competition||[q.away,q.home].filter(Boolean).join(" @ ")} · {stamp(q.startsAt)}</div></td><td>{LABELS[q.market]||q.market}</td><td>{q.book}</td><td>{q.point??"—"}</td><td style={{fontWeight:800,color:T.text}}>{american(q.price)}</td><td>{stamp(q.updatedAt)}</td>{viewingHistory&&<td>{q.market.startsWith("player_")?"Not verified":grade(q)}</td>}</tr>)}</tbody></table></div>
   <div style={{display:"flex",gap:8,justifyContent:"space-between",alignItems:"center",marginTop:12,fontSize:12}}><button style={style} disabled={!page} onClick={()=>setPage(p=>p-1)}>Previous</button><span>{filtered.length?Math.min(page*50+1,filtered.length):0}–{Math.min((page+1)*50,filtered.length)} of {filtered.length}</span><button style={style} disabled={(page+1)*50>=filtered.length} onClick={()=>setPage(p=>p+1)}>Next</button></div></>}
   {viewingHistory&&selectedLegacyWeek&&<details style={{marginTop:12}}><summary>Stored player prop outcomes · Week {selectedLegacyWeek.split("-")[1]}</summary>{legacyLoading?<p>Loading stored results…</p>:legacyError?<p role="status">{legacyError}</p>:legacyProps?.props?.length?<><p style={{fontSize:12}}>Stored results; legacy grades have not been independently revalidated.{legacyProps.possibly_truncated?" Results may be incomplete.":""}</p>{legacyProps.props.map((p:any)=>{const r=legacyProps.results.find((r:any)=>String(r.prop_id)===String(p.id));return <div key={p.id} style={{fontSize:12,padding:6}}>{p.player_name} · {p.market_key} · {p.line} · {r?String(r.grade)+" · "+String(r.actual_value):"Ungraded"}</div>;})}</>:<p>No stored props available for this week.</p>}</details>}
   {viewingHistory&&snap&&<p style={{fontSize:12,color:T.textSub}}>Captured {stamp(snap.fetchedAt)}; not a verified closing line or settled result.</p>}
 </section>;
}

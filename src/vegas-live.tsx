import React,{useEffect,useMemo,useState} from "react";
import {settleGameQuote} from "../supabase/functions/afdp-vegas/markets";
const LABELS:Record<string,string>={h2h:"Moneyline",spreads:"Point spread",totals:"Game total",outrights:"Futures odds",season_win_total:"Season win total",player_pass_yds:"Passing yards",player_pass_tds:"Passing touchdowns",player_rush_yds:"Rushing yards",player_reception_yds:"Receiving yards",player_receptions:"Receptions",player_anytime_td:"Anytime touchdown"};
Object.assign(LABELS,{player_pass_completions:"Pass completions",player_pass_attempts:"Pass attempts",player_pass_interceptions:"Interceptions thrown",player_rush_attempts:"Rush attempts",player_rush_longest:"Longest rush",player_reception_longest:"Longest reception",player_pass_longest_completion:"Longest completion",player_pass_rush_yds:"Passing + rushing yards",player_rush_reception_yds:"Rushing + receiving yards",player_pass_rush_reception_yds:"Passing + rushing + receiving yards",player_rush_tds:"Rushing touchdowns",player_reception_tds:"Receiving touchdowns",player_rush_reception_tds:"Rushing + receiving touchdowns",player_pass_rush_reception_tds:"Passing + rushing + receiving touchdowns",player_1st_td:"First touchdown",player_last_td:"Last touchdown",player_tds_over:"Touchdowns (over only)",player_tds:"Touchdowns",player_sacks:"Sacks",player_solo_tackles:"Solo tackles",player_tackles_assists:"Tackles + assists",player_assists:"Assists",player_defensive_interceptions:"Defensive interceptions",player_field_goals:"Field goals",player_kicking_points:"Kicking points",player_pats:"Extra points",player_pass_yds_q1:"First quarter passing yards",player_rush_yds_alternate:"Alternate rushing yards",player_reception_yds_alternate:"Alternate receiving yards",player_pass_yds_alternate:"Alternate passing yards",player_receptions_alternate:"Alternate receptions"});
export function VegasPlayer({name,label=name,Avatar}:{name:string;label?:string;Avatar?:React.ComponentType<{name:string;pos:string;size:number}>}){
 return <span style={{display:"inline-flex",alignItems:"center",gap:8}}>{Avatar&&<Avatar key={name} name={name} pos="" size={32}/>}<span>{label}</span></span>;
}
const stamp=(s:string)=>s?new Date(s).toLocaleString():"Not available";
const nflWeek=(date:string)=>Math.max(1,Math.min(18,Math.floor((Date.parse(date)-Date.parse("2026-09-10T00:00:00Z"))/604800000)+1));
// The 2026 regular season starts Sept 9 at 8:20pm ET (Sept 10 UTC).
// Thursday UTC boundaries include the Wednesday opener and each Monday game.
const regularSeasonWeek=(date:string)=>{
 const n=Math.floor((Date.parse(date)-Date.parse("2026-09-10T00:00:00Z"))/604800000)+1;
 return Number.isInteger(n)&&n>=1&&n<=18?n:null;
};
const PROP_WEEKS=Array.from({length:16},(_,i)=>["2026-"+(i+1),"2026 Week "+(i+1)] as const);
const isPropWeek=(value:string)=>PROP_WEEKS.some(([id])=>id===value);
const american=(n:number)=>n>0?"+"+n:String(n);
export function VegasLive({mode,token,edgeUrl,theme:T,Avatar}:{mode:string;token?:string;edgeUrl:string|null;theme:any;Avatar?:React.ComponentType<{name:string;pos:string;size:number}>}){
 const [data,setData]=useState<any>(null),[events,setEvents]=useState<any[]>([]),[event,setEvent]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(true),[refresh,setRefresh]=useState(0),[market,setMarket]=useState("all"),[book,setBook]=useState("all"),[search,setSearch]=useState(""),[week,setWeek]=useState(""),[page,setPage]=useState(0),[propHistory,setPropHistory]=useState(false),[legacyProps,setLegacyProps]=useState<any>(null),[legacyError,setLegacyError]=useState(""),[legacyLoading,setLegacyLoading]=useState(false),[historyPage,setHistoryPage]=useState(0);
 const request=async(m:string,id:string,signal:AbortSignal)=>{
   if(!edgeUrl||!token)throw new Error("Sign in to access Vegas.");
   const r=await fetch(edgeUrl+"/afdp-vegas",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({mode:m,eventId:id,...(m==="history"?{historyPage}:{})}),signal});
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
   request(propHistory?"history":mode,event,c.signal).then(d=>{if(!c.signal.aborted){setData(d);if(mode==="history"||propHistory){const first=(d.archive||[])[0];setWeek(old=>{const choices=propHistory?(d.snapshots||[]).filter((s:any)=>s.mode==="props"):(d.snapshots||[]);return (propHistory&&isPropWeek(old))||choices.some((s:any)=>s.id===old)||(!propHistory&&(d.archive||[]).some((r:any)=>r.nfl_season+"-"+r.nfl_week===old))?old:propHistory?choices[0]?.id||"2026-16":first?first.nfl_season+"-"+first.nfl_week:choices[0]?.id||"";});}}}).catch(e=>{if(!c.signal.aborted)setError(e.message);}).finally(()=>{if(!c.signal.aborted)setBusy(false);});
   return ()=>c.abort();
 },[mode,event,token,edgeUrl,refresh,propHistory,historyPage]);
 useEffect(()=>{const t=setInterval(()=>setRefresh(v=>v+1),300000);return()=>clearInterval(t);},[]);
 const historyOptions=useMemo(()=>{const map=new Map<string,string>();for(const r of (propHistory?[]:data?.archive||[]))map.set(r.nfl_season+"-"+r.nfl_week,r.nfl_season+" Week "+r.nfl_week+" · archived games");for(const s of (data?.snapshots||[]).filter((s:any)=>!propHistory||s.mode==="props"))map.set(s.id,((s.mode==="props"||s.mode==="lines")&&s.quotes?.[0]?.startsAt?"Week "+nflWeek(s.quotes[0].startsAt)+" · ":"")+stamp(s.fetchedAt)+" · "+s.mode+" snapshot");return [...map];},[data,propHistory]);
 const viewingHistory=mode==="history"||propHistory;
 const snap=viewingHistory?data?.snapshots?.find((s:any)=>s.id===week):null;
 const weeklyProps=propHistory&&isPropWeek(week);
 const selectedLegacyWeek= /^\d{4}-\d{1,2}$/.test(week)?week: snap?.quotes?.[0]?.startsAt?"2026-"+nflWeek(snap.quotes[0].startsAt):"";
 useEffect(()=>{
   setLegacyProps(null);setLegacyError("");setLegacyLoading(false);
   if(!viewingHistory||!selectedLegacyWeek||!token||!edgeUrl)return;
   const [season,nflWeek]=selectedLegacyWeek.split("-").map(Number);
   const c=new AbortController();setLegacyLoading(true);
   fetch(edgeUrl+"/fetch-grade-props",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({week:nflWeek,season,fetch_only:true}),signal:c.signal}).then(async r=>{if(!r.ok)throw Error("Stored prop results are unavailable for this week.");const d=await r.json();if(!Array.isArray(d.props)||!Array.isArray(d.results))throw Error("Stored prop results are unavailable for this week.");if(!c.signal.aborted)setLegacyProps(d);}).catch(e=>{if(!c.signal.aborted)setLegacyError(e.message);}).finally(()=>{if(!c.signal.aborted)setLegacyLoading(false);});
   return()=>c.abort();
 },[viewingHistory,selectedLegacyWeek,token,edgeUrl]);
 const weeklyQuotes=weeklyProps?(data?.snapshots||[]).filter((s:any)=>s.mode==="props").flatMap((s:any)=>(s.quotes||[]).filter((q:any)=>typeof q.market==="string"&&q.market.startsWith("player_")&&regularSeasonWeek(q.startsAt)===Number(week.split("-")[1])).map((q:any)=>({...q,capturedAt:s.fetchedAt,capturedProvider:s.provider||data?.provider||"Source not recorded"}))):[];
 const quotes:any[]=(weeklyProps?weeklyQuotes:viewingHistory?snap?.quotes||[]:data?.quotes||[]).filter((q:any)=>viewingHistory||Date.parse(q.startsAt)>Date.now());
 const books=[...new Set<string>(quotes.map(q=>q.book))].sort(),markets=[...new Set<string>(quotes.map(q=>q.market))];
 const filtered=quotes.filter(q=>(market==="all"||q.market===market)&&(book==="all"||q.book===book)&&(!search||[q.player,q.outcome,q.home,q.away,q.competition].join(" ").toLowerCase().includes(search.toLowerCase())));
 const style={padding:"9px 12px",background:"var(--afdp-workspace-inset, "+T.bgInput+")",color:T.text,border:"1px solid var(--afdp-workspace-line, "+T.border+")",borderRadius:9,fontSize:13,maxWidth:"100%",minHeight:44,minWidth:100};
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
 return <section className="afdp-vegas-panel" aria-label="Verified sportsbook markets" style={{color:T.text}}>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}><div><h3 style={{margin:0,fontSize:17,fontWeight:800}}>{mode==="lines"?"Sportsbook prices":mode==="futures"?"NFL futures":mode==="divisions"?"Division winners":mode==="wintotals"?"Season win totals":mode==="awards"?"NFL awards":mode==="props"?(propHistory?(weeklyProps?"Week "+week.split("-")[1]+" Player Props":"Historical player props"):events.find(e=>e.id===event)?"Week "+nflWeek(events.find(e=>e.id===event).startsAt)+" Player Props":"Player Props"):"Prior Weeks Results & captured odds"}</h3><div style={{fontSize:12,color:T.textSub,marginTop:5}}>{viewingHistory?(snap?.provider||data?.provider||"The Odds API"):(data?.provider||"The Odds API")} · {viewingHistory?"Historical snapshots":data?.stale?"Stale snapshot — not current":currentData&&data?.fetchedAt?"Fetched "+stamp(data.fetchedAt):"Source-backed odds"}</div></div><button className="afdp-vegas-refresh" style={style} onClick={()=>setRefresh(v=>v+1)} disabled={busy}>{busy?"Checking…":"Refresh"}</button></div>
   {mode==="props"&&<div className="afdp-vegas-mode" style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:12}}><button style={style} aria-pressed={!propHistory} disabled={!propHistory} onClick={()=>{setData(null);setBusy(true);setPropHistory(false);setWeek("");setHistoryPage(0);}}>Upcoming games</button><button style={style} aria-pressed={propHistory} disabled={propHistory} onClick={()=>{setData(null);setBusy(true);setPropHistory(true);setWeek("");setHistoryPage(0);}}>Prior props</button></div>}
   {mode==="props"&&!propHistory&&<label style={{display:"block",marginTop:12,fontSize:12}}>Upcoming game <select aria-label="Upcoming game" style={{...style,display:"block",marginTop:5}} value={event} onChange={e=>{setData(null);setBusy(true);setEvent(e.target.value);}}>{events.map(e=><option key={e.id} value={e.id}>{e.away} @ {e.home} · {stamp(e.startsAt)}</option>)}</select></label>}
   {viewingHistory&&(propHistory||historyOptions.length>0)&&<label style={{display:"block",marginTop:12,fontSize:12}}>Archived week or snapshot <select style={{...style,display:"block",marginTop:5}} value={week} onChange={e=>setWeek(e.target.value)}>{propHistory&&<optgroup label="2026 regular season">{PROP_WEEKS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</optgroup>}{propHistory?<optgroup label="Individual captured snapshots">{historyOptions.map(([id,label])=><option value={id} key={id}>{label}</option>)}</optgroup>:historyOptions.map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>}
   {viewingHistory&&(historyPage>0||data?.historyHasMore)&&<div style={{display:"flex",gap:8,alignItems:"center",marginTop:8}}><button style={style} disabled={busy||!historyPage} onClick={()=>{setWeek(w=>propHistory&&isPropWeek(w)?w:"");setHistoryPage(p=>p-1);}}>Newer snapshots</button><span style={{fontSize:12}}>Page {historyPage+1}</span><button style={style} disabled={busy||!data?.historyHasMore||historyPage>=500} onClick={()=>{setWeek(w=>propHistory&&isPropWeek(w)?w:"");setHistoryPage(p=>p+1);}}>Older snapshots</button></div>}
   {busy?<p role="status">Loading verified odds…</p>:error?<p role="alert">{error}</p>:currentData&&data?.reason?<p role="status" style={{fontSize:13,color:T.textSub}}>{data.reason}</p>:null}
   {currentData&&data?.status==="unavailable"&&!busy&&<p style={{fontSize:13,color:T.textSub}}>No current verified prices available. Older estimates are not shown as live odds.</p>}
   {viewingHistory&&!busy&&historyOptions.length===0&&<p>No archived {propHistory?"player props":"game odds"} available.</p>}
   {weeklyProps&&currentData&&!busy&&!error&&<p className="afdp-vegas-coverage" role="status">{weeklyQuotes.length?weeklyQuotes.length+" captured player-prop prices for Week "+week.split("-")[1]+". Each row retains its original capture time.":"No verified archived player-prop prices for Week "+week.split("-")[1]+(historyPage>0||data?.historyHasMore?" on this snapshot page. Browse older or newer snapshots for additional coverage.":". Historical prices cannot be reconstructed from current odds.")}</p>}
   {mode==="history"&&data?.scores?.length>0&&<details style={{marginTop:12}}><summary>Verified recent final scores</summary>{data.scores.map((s:any)=><div key={s.eventId} style={{fontSize:12,padding:6}}>{s.away} {s.awayScore} – {s.home} {s.homeScore} · {stamp(s.startsAt)}</div>)}</details>}
   {archive.length>0&&!propHistory&&<div className="afdp-vegas-table" style={{overflowX:"auto",marginTop:12}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr><th>Matchup</th><th>Home spread</th><th>Total</th><th>Captured</th></tr></thead><tbody>{archive.map((r:any,i:number)=><tr key={i}><td style={{padding:8}}>{r.away_team} @ {r.home_team}</td><td>{r.home_spread??"—"}</td><td>{r.total??"—"}</td><td>{stamp(r.created_at)}</td></tr>)}</tbody></table></div>}
   {scripts.length>0&&currentData&&<div className="afdp-vegas-games" aria-label="Matchup summaries">
     {scripts.map(g=><article className="afdp-vegas-game-card" key={g.id}>
       <h4>{g.away} @ {g.home}</h4>
       <dl>
         <div><dt>Median home spread</dt><dd>{g.spread??"—"}</dd></div>
         <div><dt>Total</dt><dd>{g.total??"—"}</dd></div>
       </dl>
       <ul>
         <li><span>{g.home}</span><strong>{g.homeScript}</strong></li>
         <li><span>{g.away}</span><strong>{g.awayScript}</strong></li>
       </ul>
     </article>)}
   </div>}
   {viewingHistory&&scored.length>0&&<div style={{fontSize:12,padding:10,background:"var(--afdp-workspace-inset, "+T.bgInput+")",borderRadius:10}}>Verified quote results (per sportsbook, not per game): Favorites cover {totals.favorites} · Underdogs cover {totals.dogs} · Over {totals.over} · Under {totals.under}. Pushes shown per quote.</div>}
   {mode==="props"&&!propHistory&&currentData&&data?.coverage&&<p style={{fontSize:12,color:T.textSub}}>{markets.length} markets with verified prices · Availability varies by event and sportsbook.</p>}
   {quotes.length>0&&currentData&&<><div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"14px 0"}}><input aria-label="Search odds" placeholder="Search player or team" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} style={style}/><select aria-label="Market" style={style} value={market} onChange={e=>{setMarket(e.target.value);setPage(0);}}><option value="all">All markets</option>{markets.map(m=><option key={m} value={m}>{LABELS[m]||m}</option>)}</select><select aria-label="Sportsbook" style={style} value={book} onChange={e=>{setBook(e.target.value);setPage(0);}}><option value="all">All sportsbooks</option>{books.map(b=><option key={b} value={b}>{b}</option>)}</select></div>
   <div className="afdp-vegas-table" style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12,textAlign:"left"}}><thead><tr>{["Selection / event","Market","Book","Line","Odds","Book update",...(weeklyProps?["Captured / source"]:[]),...(viewingHistory?["Verified result"]:[])].map(h=><th key={h} scope="col" style={{padding:8,color:T.textSub}}>{h}</th>)}</tr></thead><tbody>{filtered.slice(page*50,page*50+50).map((q,i)=><tr key={i} style={{borderTop:"1px solid "+T.border}}><td style={{padding:8,fontWeight:700}}>{q.player&&q.market.startsWith("player_")?<VegasPlayer name={q.player} Avatar={Avatar} label={q.player+" · "+q.outcome}/>:q.player?q.player+" · "+q.outcome:q.outcome}<div style={{fontSize:10,color:T.textSub,fontWeight:400}}>{q.competition||[q.away,q.home].filter(Boolean).join(" @ ")} · {stamp(q.startsAt)}</div></td><td>{LABELS[q.market]||q.market}</td><td>{q.book}</td><td>{q.point??"—"}</td><td style={{fontWeight:800,color:T.text}}>{american(q.price)}</td><td>{stamp(q.updatedAt)}</td>{weeklyProps&&<td>{stamp(q.capturedAt)}<div style={{fontSize:10,color:T.textSub}}>{q.capturedProvider}</div></td>}{viewingHistory&&<td>{q.market.startsWith("player_")?"Not verified":grade(q)}</td>}</tr>)}</tbody></table></div>
   <div style={{display:"flex",gap:8,justifyContent:"space-between",alignItems:"center",marginTop:12,fontSize:12}}><button style={style} disabled={!page} onClick={()=>setPage(p=>p-1)}>Previous</button><span>{filtered.length?Math.min(page*50+1,filtered.length):0}–{Math.min((page+1)*50,filtered.length)} of {filtered.length}</span><button style={style} disabled={(page+1)*50>=filtered.length} onClick={()=>setPage(p=>p+1)}>Next</button></div></>}
   {viewingHistory&&selectedLegacyWeek&&<details className="afdp-vegas-stored" open={weeklyProps||undefined} style={{marginTop:12}}><summary>Stored player prop outcomes · Week {selectedLegacyWeek.split("-")[1]}</summary>{legacyLoading?<p>Loading stored results…</p>:legacyError?<p role="status">{legacyError}</p>:legacyProps?.props?.length?<><p style={{fontSize:12}}>Stored results; legacy grades have not been independently revalidated.{legacyProps.possibly_truncated?" Results may be incomplete.":""}</p>{legacyProps.props.map((p:any)=>{const r=legacyProps.results.find((r:any)=>String(r.prop_id)===String(p.id));return <div key={p.id} style={{fontSize:12,padding:6}}>{typeof p.player_name==="string"&&p.player_name?<VegasPlayer name={p.player_name} Avatar={Avatar} label={[p.player_name,p.market_key,p.line,r?String(r.grade)+" · "+String(r.actual_value):"Ungraded"].join(" · ")}/>: [p.market_key,p.line,r?String(r.grade)+" · "+String(r.actual_value):"Ungraded"].join(" · ")}</div>;})}</>:<p>No stored props available for this week.</p>}</details>}
   {viewingHistory&&data?.historyAccess?.status==="not_authorized"&&<p style={{fontSize:12,color:T.textSub}}>Historical provider backfill is not authorized on the current The Odds API plan. Local captures remain available.</p>}
   {viewingHistory&&snap&&<p style={{fontSize:12,color:T.textSub}}>{snap.source==="provider historical snapshot"?"Provider snapshot":snap.source==="provider weekly pregame prices"?"Provider weekly pregame prices retrieved":"Captured"} {stamp(snap.fetchedAt)}; not a verified closing line or settled result.</p>}
 </section>;
}

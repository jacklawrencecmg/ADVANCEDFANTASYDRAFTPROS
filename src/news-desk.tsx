import React,{useEffect,useState} from "react";
import {uiIcon} from "./pro-icons";
type Headline={id:string;title:string;source:string;url:string;updatedAt:string;categories:string[]};
type Feed={status:string;checkedAt?:string;headlines:Headline[]};
export function NewsDesk({edgeUrl,apiKey,token,playerName,position="All",players=[]}:{edgeUrl:string|null;apiKey:string;token?:string;playerName?:string;position?:string;players?:{name:string;pos:string}[]}){
 const [feed,setFeed]=useState<Feed|null>(null);
 const [revision,setRevision]=useState(0);
 useEffect(()=>{
  setFeed(null);
  if(!edgeUrl||!token)return;
  const controller=new AbortController();
  async function refresh(){
   try{
    const response=await fetch(edgeUrl+"/afdp-news",{method:"POST",headers:{"Content-Type":"application/json",apikey:apiKey,Authorization:"Bearer "+token},body:"{}",signal:controller.signal});
    if(!response.ok)throw new Error("News unavailable");
    const payload=await response.json();
    if(!controller.signal.aborted)setFeed(Array.isArray(payload.headlines)?payload:{status:"unavailable",headlines:[]});
   }catch{if(!controller.signal.aborted)setFeed({status:"unavailable",headlines:[]})}
  }
  void refresh();const timer=setInterval(refresh,60*60*1000);
  return()=>{controller.abort();clearInterval(timer)};
 },[edgeUrl,apiKey,token,revision]);
 if(!token)return null;
 const matches=(title:string,name:string)=>title.toLowerCase().includes(name.toLowerCase());
 const rows=(feed?.headlines||[]).filter(h=>playerName?matches(h.title,playerName):position==="All"||players.some(p=>p.pos===position&&matches(h.title,p.name)));
 const message=!feed?"Checking news provider…":feed.status==="not_configured"?"Live editorial feed awaiting provider activation.":feed.status==="not_authorized"?"News data is not included in the configured provider subscription.":feed.status==="refreshing"?"News refresh in progress.":feed.status==="empty"?"No recent verified headlines returned.":feed.status!=="available"?"Live editorial news temporarily unavailable.":!rows.length?"No recent headlines match this filter.":"";
 return <section className="afdp-injury-panel afdp-live-news"><header><h2>{uiIcon("news")} {playerName?"Latest player headlines":"Latest fantasy football headlines"}</h2><button type="button" onClick={()=>setRevision(n=>n+1)}>Refresh</button></header>{feed?.checkedAt&&<p className="afdp-news-source">Provider checked {new Date(feed.checkedAt).toLocaleString()}</p>}{message&&<p role="status">{message}</p>}<div className="afdp-headlines-grid">{rows.map(h=><article className="afdp-news-card" key={h.id}><div className="afdp-news-source">{h.source} · {new Date(h.updatedAt).toLocaleString()}</div><a href={h.url} target="_blank" rel="noopener noreferrer">{h.title}</a>{h.categories.length>0&&<div className="afdp-news-source">{h.categories.join(" · ")}</div>}</article>)}</div></section>
}

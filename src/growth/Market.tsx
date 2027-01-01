import {WatchAlerts} from './WatchAlerts'
import React,{useState,useEffect} from 'react'
import {SEASON_EVIDENCE} from '../season-evidence'
import {playerSlug} from '../logic'
import {movements,observe,snapshot,type Snapshot} from './market'

export function Market({players,format,watchlist,account}:{account:string,players:Parameters<typeof snapshot>[0],format:string,watchlist:string[]}) {
  const [days,setDays]=useState(7),[filter,setFilter]=useState('All')
  const [state,setState]=useState<{current:Snapshot,history:Snapshot[]}|null>(null)
  const [error,setError]=useState('')
  useEffect(()=>{
    let active=true
    setError('');setState(null)
    try{
      const current=snapshot(players,format,SEASON_EVIDENCE)
      observe(current).then(history=>{if(active)setState({current,history})}).catch(()=>{if(active)setError('Browser history storage unavailable.')})
    }catch(e){setError((e as Error).message)}
    return ()=>{active=false}
  },[players,format])
  const rows=state&&movements(state.current,state.history,days)
  const visible=rows?.filter(r=>filter==='All'||filter===r.pos||(filter==='Watchlist'&&watchlist.includes(r.name)))
  return <details style={{padding:16,lineHeight:1.6}}>
    <summary style={{cursor:'pointer',fontWeight:700}}>Track AFDP model changes on this device</summary>
    <p>{format} · {SEASON_EVIDENCE.season} season · {SEASON_EVIDENCE.retrievedAt}</p>
    <p>Opening Player Values saves one dated model snapshot per format on this device. Only players with season projection evidence count. Changes require matching dates, scoring, source and model. They do not measure market prices.</p>
    <label>Period <select style={{minHeight:44}} value={days} onChange={e=>setDays(Number(e.target.value))}>{[1,7,30,90].map(d=><option value={d} key={d}>{d} day{d===1?'':'s'}</option>)}</select></label>{' '}
    <label>Group <select style={{minHeight:44}} value={filter} onChange={e=>setFilter(e.target.value)}>{['All','Watchlist','QB','RB','WR','TE','DL','LB','DB'].map(p=><option key={p}>{p}</option>)}</select></label>
    <p role="status">{error||(!state?'Reading history…':!rows?'No matching observation '+days+' days earlier.':!visible?.length?'No matching players.':visible.length+' players compared · '+state.current.model)}</p>
    {!!visible?.length&&<div className="growth-columns">{['Gainers','Decliners'].map((label,i)=>{
      const movers=visible.filter(r=>i?r.delta<0:r.delta>0)
      if(i)movers.reverse()
      return <article key={label}><h3>{label}</h3>{movers.length?movers.slice(0,8).map(p=><p key={p.id}><a style={{color:'inherit'}} href={'/players/'+playerSlug(p.name)+'/'}>{p.name}</a> · {p.value} ({p.delta>0?'+':''}{p.delta})</p>):'None observed'}</article>
    })}</div>}
    <WatchAlerts key={account} account={account} watchlist={watchlist} observation={state}/>
  </details>
}

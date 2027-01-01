import React,{useEffect,useState} from 'react'
import {collectAlerts,emptyAlerts,readAlerts,type Preferences,type AlertState} from './alerts'
import type {Snapshot} from './market'

export function WatchAlerts({account,watchlist,observation}:{account:string,watchlist:string[],observation:{current:Snapshot,history:Snapshot[]}|null}) {
  const key='fdp_watch_alerts_v1:'+account
  const [state,setState]=useState<AlertState>(()=>readAlerts(localStorage,key))
  const [message,setMessage]=useState('')
  const {preferences}=state
  function save(next:AlertState){
    try{
      localStorage.setItem(key,JSON.stringify(next))
      setState(next);setMessage('')
    }catch{setMessage('The browser could not save this setting.')}
  }
  useEffect(()=>{
    if(!observation)return
    const next=collectAlerts(state,observation.current,observation.history,Array.isArray(watchlist)?watchlist:[])
    if(next!==state)save(next)
  },[observation,state,watchlist,key])
  function change(update:Partial<Preferences>){save({...state,preferences:{...preferences,...update}})}
  return <section style={{marginTop:16}}>
    <h3>Watchlist value alerts</h3>
    <p>Alerts appear here when Player Values has matching observations on this device.</p>
    <label><input type="checkbox" checked={preferences.enabled} onChange={e=>change({enabled:e.target.checked})}/> Show watchlist alerts</label>{' '}
    <label>Interval <select value={preferences.period} onChange={e=>change({period:e.target.value==='1'?1:7})}><option value="1">1 day</option><option value="7">7 days</option></select></label>{' '}
    <label>Point change <select value={preferences.threshold} onChange={e=>change({threshold:Number(e.target.value)})}>{[100,300,500,1000].map(n=><option key={n}>{n}</option>)}</select></label>
    <p role="status">{message||(!preferences.enabled?'Alerts are off.':state.history.length?'':'No matching watchlist changes recorded.')}</p>
    {state.history.length>0&&<>
      <ul style={{paddingLeft:18}}>{state.history.map(a=><li key={a.key}><a href={'/players/'+a.slug+'/'}>{a.name}</a> · {a.delta>0?'+':''}{a.delta} points · {a.date.slice(0,10)} UTC · {a.context}</li>)}</ul>
      <button className="growth-open" onClick={()=>save({...emptyAlerts(),preferences:{...preferences,enabled:false}})}>Clear history and turn off alerts</button>
    </>}
  </section>
}

import {movements,type Snapshot} from './market'
import {playerSlug} from '../logic'

export type Preferences={enabled:boolean,threshold:number,period:1|7}
type Alert={key:string,name:string,slug:string,delta:number,date:string,model:string,context:string}
export type AlertState={preferences:Preferences,history:Alert[]}

export const emptyAlerts=():AlertState=>({preferences:{enabled:false,threshold:300,period:7},history:[]})
export function collectAlerts(state:AlertState,current:Snapshot,history:Snapshot[],watchlist:string[]):AlertState {
  const {preferences}=state
  if(!preferences.enabled||!Number.isInteger(preferences.threshold)||preferences.threshold<50||preferences.threshold>9999||
    (preferences.period!==1&&preferences.period!==7))return state
  const changes=movements(current,history,preferences.period)
  if(!changes)return state
  const tracked=new Set(watchlist)
  const seen=new Set(state.history.map(row=>row.key))
  const additions:Alert[]=[]
  for(const row of changes){
    if(!tracked.has(row.name)||Math.abs(row.delta)<preferences.threshold)continue
    const key=[current.model,current.context,current.day,row.id,preferences.period].join('|')
    if(seen.has(key))continue
    additions.push({key,name:row.name,slug:playerSlug(row.name),delta:row.delta,date:current.at,model:current.model,context:current.context})
    seen.add(key)
  }
  return additions.length?{...state,history:[...additions,...state.history].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,100)}:state
}

export function readAlerts(storage:Storage,key:string):AlertState {
  try {
    const state=JSON.parse(storage.getItem(key)||'null') as AlertState|null
    if(!state||typeof state.preferences?.enabled!=='boolean'||!Array.isArray(state.history))return emptyAlerts()
    return state
  }catch{return emptyAlerts()}
}

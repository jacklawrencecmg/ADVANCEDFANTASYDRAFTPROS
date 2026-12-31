import {MODEL_ID} from '../afdp-value-intelligence'
import type {SeasonRow,SeasonSnapshot} from '../season-evidence-builder'

type Valued={name:string,pos:string,tradeVal:number,valuationModel?:string,valuationStatus?:string,seasonEvidence?:SeasonRow}
type Point={id:string,name:string,pos:string,value:number,status:string}
export type Snapshot={context:string,day:string,at:string,model:string,source:string,season:string,points:Point[]}
const DAY=86400000

export function snapshot(players:Valued[],format:string,provider:Pick<SeasonSnapshot,'retrievedAt'|'source'|'season'>,now=Date.now()):Snapshot {
  const at=provider.retrievedAt,age=now-Date.parse(at)
  if(!format||!provider.source||!/^20\d\d$/.test(provider.season)||!Number.isFinite(age)||age<0||age>7*DAY||new Date(at).toISOString()!==at)throw Error('Current season evidence is unavailable or stale.')
  const points:Point[]=[]
  const seen=new Set<string>()
  for(const p of players){
    if(!p.seasonEvidence?.projection || p.valuationStatus!=='projection estimate' || p.valuationModel!==MODEL_ID)continue
    const id=p.seasonEvidence.id
    if(!id || seen.has(id)||!Number.isInteger(p.tradeVal)||p.tradeVal<0||p.tradeVal>9999)throw Error('Duplicate identity or invalid estimate.')
    seen.add(id)
    points.push({id,name:p.name,pos:p.pos,value:p.tradeVal,status:p.valuationStatus})
  }
  if(!points.length)throw Error('No verified projections for this format.')
  return {context:format,day:at.slice(0,10),at,source:provider.source,season:provider.season,model:MODEL_ID,points}
}
export function movements(current:Snapshot,history:Snapshot[],days:number) {
  const day=new Date(Date.parse(current.at)-days*DAY).toISOString().slice(0,10)
  const match=history.filter(row=>row.model===current.model&&row.source===current.source&&row.context===current.context&&row.season===current.season&&row.day===day)
  if(match.length!==1)return null
  const old=new Map(match[0].points.map(p=>[p.id,p]))
  if(old.size!==match[0].points.length)return null
  return current.points.flatMap(p=>{
    const prior=old.get(p.id)
    if(!prior||prior.status!==p.status||!Number.isInteger(prior.value)||prior.value<0||prior.value>9999)return []
    return [{...p,delta:p.value-prior.value}]
  }).sort((a,b)=>b.delta-a.delta)
}

// Local observations only. Atomic read + insert, first observation per UTC
// evidence day wins, independent of browser refreshes or concurrent tabs.
export function observe(current:Snapshot):Promise<Snapshot[]> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('afdp-model-observations',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('days',{keyPath:['model','context','day']})
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      const db=request.result
      const tx=db.transaction('days','readwrite')
      const table=tx.objectStore('days')
      const rows=table.getAll(IDBKeyRange.bound([current.model,current.context,''],[current.model,current.context,'9999']))
      tx.onabort=()=>{db.close();reject(tx.error)}
      tx.oncomplete=()=>{db.close();resolve(rows.result)}
      rows.onsuccess=()=>{
        if(!rows.result.some(r=>r.day===current.day))table.add(current)
        for(const row of rows.result)if(Date.parse(current.at)-Date.parse(row.at)>370*DAY)table.delete([row.model,row.context,row.day])
      }
    }
  })
}

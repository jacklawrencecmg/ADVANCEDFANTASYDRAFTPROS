import {tVal, verdict} from '../logic'
import {MODEL_ID} from '../afdp-value-intelligence'

type Asset = {name:string, pos:string, team?:string, tradeVal?:number, est?:number, valuationStatus?:string}
type Side = {players:Asset[], faab:number}
type Trade = {kind:'trade', sides:[Side,Side], budget:number}
type League = {kind:'league', totals:number[]}
export type Report = (Trade|League) & {format:string, date:string, model:string}
export type Track = (event:string)=>void
const valid = (v:unknown,max=1000000):v is number => typeof v==='number' && Number.isFinite(v) && v>=0 && v<=max
function requireField(ok:boolean) {
  if (!ok) throw new Error('Missing or invalid report data.')
}

// Reconstruct a fixed projection on both creation and receipt. Never serialize
// the source objects (which may contain account, owner or AI context).
function side(input:Side):Side {
  requireField(Array.isArray(input.players) && input.players.length<=20 && valid(input.faab) && (input.players.length>0 || input.faab>0))
  return {faab:input.faab, players:input.players.map(p=>{
    const value=p.pos==='PICK'?p.est:p.tradeVal
    requireField(typeof p.name==='string' && /^[\p{L}\p{M}0-9 .’'()#-]{1,64}$/u.test(p.name) &&
      ['QB','RB','WR','TE','K','DST','PICK','DL','LB','DB'].includes(p.pos) &&
      valid(value,100000) && p.valuationStatus!=='unavailable')
    return {name:p.name,pos:p.pos,team:typeof p.team==='string'&&/^[A-Z]{2,3}$/.test(p.team)?p.team:'',
      ...(p.pos==='PICK'?{est:value}:{tradeVal:value})}
  })}
}
export function project(input:Report):Report {
  requireField(typeof input.date==='string' && new Date(input.date).toISOString()===input.date &&
    Date.parse(input.date)<=Date.now()+300000 && input.model===MODEL_ID &&
    typeof input.format==='string' && /^(Dynasty|Redraft) [·] [A-Za-z0-9 ·.+-]{1,90}$/.test(input.format))
  const meta={date:input.date,format:input.format,model:MODEL_ID}
  if(input.kind==='league'){
    requireField(Array.isArray(input.totals)&&input.totals.length>=2&&input.totals.length<=32&&input.totals.every(t=>valid(t)&&t>0))
    return {...meta,kind:'league',totals:input.totals.slice()}
  }
  requireField(input.kind==='trade'&&valid(input.budget)&&input.budget>0&&input.sides.length===2)
  return {...meta,kind:'trade',budget:input.budget,sides:[side(input.sides[0]),side(input.sides[1])]}
}
export function tradeReport(a:Asset[],b:Asset[],faabA:number,faabB:number,budget:number,format:string):Report|null {
  try {
    return project({kind:'trade',sides:[{players:a,faab:faabA},{players:b,faab:faabB}],budget,format,date:new Date().toISOString(),model:MODEL_ID})
  } catch { return null }
}
export function leagueReport(teams:{rosterId:number,totalVal:number,unvaluedCount:number}[],date:string,format:string,paid:boolean):Report|null {
  if(!paid || teams.some(t=>!Number.isInteger(t.rosterId)||t.unvaluedCount!==0) ||
     new Set(teams.map(t=>t.rosterId)).size!==teams.length || Date.now()-Date.parse(date)>86400000) return null
  // Alias numbers correspond to ascending roster order. Neither IDs nor names leave this device.
  try {
    return project({kind:'league',date,format,model:MODEL_ID,totals:teams.slice().sort((a,b)=>a.rosterId-b.rosterId).map(t=>t.totalVal)})
  } catch { return null }
}
const number=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:1})
export function content(report:Report) {
  if(report.kind==='league'){
    const ranked=report.totals.map((total,i)=>({total,i})).sort((a,b)=>b.total-a.total)
    const lines=ranked.map(({total,i})=>'#'+(1+ranked.findIndex(t=>t.total===total))+'  Team '+(i+1)+'   ·   '+number(total))
    const mid=Math.ceil(lines.length/2)
    return {title:'League power rankings',subtitle:'Sleeper • Roster values only, excluding picks',groups:[lines.slice(0,mid),lines.slice(mid)]}
  }
  const [a,b]=report.sides.map(s=>tVal(s.players,s.faab,report.budget))
  const groups=report.sides.map((s,i)=>[
    'Team '+(i?'B':'A')+' gives   ·   '+number(i?b:a),
    ...s.players.map(p=>[p.name,p.pos,p.team,number(p.tradeVal??p.est!)].filter(Boolean).join('  ')),
    ...(s.faab?['$'+s.faab+' FAAB of $'+report.budget]:[])
  ])
  const title=verdict(a,b).txt
  const guidance=title==='Fair Trade'?'Within 8% • decide by roster fit':'Value favors Team '+(a>b?'B':'A')+' • consider a counter'
  return {title,subtitle:'Gap '+number(Math.abs(a-b))+' • '+guidance,groups}
}
export function summary(report:Report) {
  const {title,subtitle,groups}=content(report)
  return ['Fantasy Draft Pros • '+title,report.format,report.date.slice(0,10)+' UTC',...groups.flat(),subtitle,'AFDP model estimates • '+report.model,'https://fantasydraftpros.com/'].join('\n')
}

const encode=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const decode=(s:string)=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
// Self-contained bearer links. The secret and snapshot stay in the fragment,
// out of hosting requests, referrers and analytics. This authenticates the
// ciphertext, not the publisher. Reports are never inputs to paid tools.
export async function reportLink(report:Report,origin:string) {
  const raw=crypto.getRandomValues(new Uint8Array(32))
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt'])
  const plain=new TextEncoder().encode(JSON.stringify(project(report)))
  const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain)
  return origin+'/reports/#v1.'+encode(raw)+'.'+encode(iv)+'.'+encode(new Uint8Array(bytes))
}
export async function openReport(hash:string) {
  if(!/^#v1\.[\w-]{43}\.[\w-]{16}\.[\w-]{20,12000}$/.test(hash))throw Error('Invalid link')
  const [,secret,iv,body]=hash.split('.')
  const key=await crypto.subtle.importKey('raw',decode(secret),'AES-GCM',false,['decrypt'])
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv)},key,decode(body))
  return project(JSON.parse(new TextDecoder().decode(plain)))
}

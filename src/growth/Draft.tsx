import React,{useEffect,useRef} from 'react'
type Player={pos:string,tradeVal:number,name:string}
export type Pick={player:Player,team:string,isUser:boolean,pick:number}
export function seat(pick:number,teams:number,snake:boolean) {
  const slot=(pick-1)%teams+1
  return snake && Math.ceil(pick/teams)%2===0?teams-slot+1:slot
}
export function chooseOpponent(pool:Player[],log:Pick[],team:string,sf:boolean) {
  const roster=log.filter(p=>p.team===team)
  const counts=new Map<string,number>()
  for(const {player} of roster)counts.set(player.pos,(counts.get(player.pos)||0)+1)
  const target:Record<string,number>={QB:sf?2:1,RB:2,WR:3,TE:1}
  const score=(p:Player)=>{
    const filled=counts.get(p.pos)||0
    const limit=target[p.pos]||1
    return p.tradeVal*(filled<limit?1.12:filled===limit?1:0.8)
  }
  return pool.reduce((best,p)=>score(p)>score(best)?p:best)
}
export function rewind<T extends Pick>(log:T[],pool:Player[]){
  let i=log.length-1
  while(i>=0&&!log[i].isUser)i--
  if(i<0)return null
  const history=log.slice(0,i)
  return {history,pick:log[i].pick,roster:history.filter(p=>p.isUser).map(p=>p.player),
    available:[...pool,...log.slice(i).map(p=>p.player)].sort((a,b)=>b.tradeVal-a.tradeVal||a.name.localeCompare(b.name))}
}
// One timer per turn. Cancel on undo, reset, tab switch or unmount.
export function OnClock({pick,advance}:{pick:number,advance:()=>void}){
  const latest=useRef(advance)
  useEffect(()=>{latest.current=advance})
  useEffect(()=>{const timer=setTimeout(()=>latest.current(),350);return ()=>clearTimeout(timer)},[pick])
  return null
}

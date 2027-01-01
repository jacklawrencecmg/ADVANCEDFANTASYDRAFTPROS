import {rosterAdvice,type Goal} from './advice'
import React,{useState} from 'react'
import {computeTeamNeeds} from '../logic'
import type {leagueMetrics} from '../league-import'
import {leagueReport,type Track,type Report} from './report'
import {Share} from './Share'

type Metrics=ReturnType<typeof leagueMetrics>
export function teamOutlook(metrics:Metrics,index:number) {
  const team=metrics.teams[index]
  if(!team||metrics.n<2||metrics.teams.some(t=>t.unvaluedCount>0||t.totalVal<=0))return null
  const needs=computeTeamNeeds(metrics.posRanks[index],team.posVal,metrics.n)
  const weak=needs.filter(n=>n.isNeed).sort((a,b)=>b.rank-a.rank)[0]
  const strength=needs.filter(n=>n.isSurplus&&n.val>0).sort((a,b)=>a.rank-b.rank)[0]
  const partner=weak && strength && metrics.teams.find((t,j)=>j!==index &&
    metrics.posRanks[j][weak.pos]<=Math.ceil(metrics.n/3) &&
    metrics.posRanks[j][strength.pos]>Math.ceil(metrics.n/2))
  const top=Math.ceil(metrics.n/3)
  const tier=!metrics.hasSlotData?'Lineup unavailable':
    team.overallRank<=top&&team.starterRank<=top?'Contender profile':
    team.overallRank>metrics.n-top&&team.starterRank>metrics.n-top?'Rebuild candidate':'Middle tier'
  return {tier,weak:weak?.pos,strength:strength?.pos,partner:partner?.name}
}

export function LeagueReview({metrics,date,format,paid,track,owner=null}:{metrics:Metrics,date:string,format:string,paid:boolean,track:Track,owner?:string|null}){
  const [goal,setGoal]=useState<Goal>('trade')
  const [left,setLeft]=useState(0),[right,setRight]=useState(1)
  const [report,setReport]=useState<Report|null>(null)
  if(!paid || metrics.n<2)return null
  const snapshot=leagueReport(metrics.teams,date,format,paid)
  const teams=metrics.teams.slice().sort((a,b)=>a.rosterId-b.rosterId)
  return <section style={{marginBottom:24,lineHeight:1.55}}>
    <h2>Compare rosters</h2>
    <details style={{marginBottom:16}}>
      <summary style={{fontWeight:700,cursor:'pointer'}}>My roster assistant</summary>
      <label>Review <select value={goal} onChange={event=>setGoal(event.target.value as Goal)}>
        <option value="trade">Trade needs</option><option value="lineup">Starting lineup</option><option value="depth">Bench depth</option>
      </select></label>
      <p role="status">{rosterAdvice(metrics,owner,goal,date).message}</p>
      <small>Based on your imported Sleeper roster and AFDP values in the displayed format. No external AI calls.</small>
    </details>
    <p>Sleeper · {format} · {Number.isFinite(Date.parse(date))?'Imported '+new Date(date).toUTCString():'Import time unavailable'}</p>
    <div className="growth-columns">
      {[left,right].map((index,i)=>{
        const selected=metrics.teams[index]?index:i
        const team=metrics.teams[selected],outlook=teamOutlook(metrics,selected)
        return <article key={i} style={{background:'#102040',color:'#eef5ff',borderRadius:14,padding:14,minWidth:0}}>
          <select aria-label={'Roster '+(i+1)} style={{width:'100%',minHeight:44,color:'#fff',background:'#1b3462'}} value={selected} onChange={e=>{
            const next=Number(e.target.value)
            if(i){setRight(next);if(next===left)setLeft(selected)}
            else {setLeft(next);if(next===right)setRight(selected)}
          }}>{metrics.teams.map((t,j)=><option value={j} key={j}>Team {teams.indexOf(t)+1} · {t.name}</option>)}</select>
          <h3>{outlook?.tier||'Incomplete roster coverage'}</h3>
          <p>Roster {team.totalVal.toLocaleString()} · {team.unvaluedCount} unvalued</p>
          {metrics.hasSlotData&&<p>Offensive starters {team.starterVal?.toLocaleString()} · Bench {team.benchVal?.toLocaleString()}</p>}
          <p>Mean known age {team.avgAge?.toFixed(1)??'unavailable'} · Young {team.youngCt} · Prime {team.primeCt} · Post-prime {team.postCt}</p>
          {outlook&&<><p>{Object.entries(metrics.posRanks[selected]).map(([pos,rank])=>pos+' #'+rank).join(' · ')}</p>
            <p>{outlook.weak?'Prioritize '+outlook.weak+' depth.':'No bottom-half offensive position.'} {outlook.partner&&'Explore a '+outlook.strength+' for '+outlook.weak+' discussion with '+outlook.partner+'.'}</p></>}
        </article>
      })}
    </div>
    <p>AFDP estimates exclude draft capital. Contender and rebuild labels require both total value and optimal offensive starters in the top or bottom third respectively, rounded up. Trade matches pair top-third strengths with bottom-half needs. These are roster comparisons, not playoff odds.</p>
    {snapshot?<button className="growth-open" onClick={()=>{track('growth_share_clicked');setReport(snapshot)}}>Share numbered rankings</button>:
      <p>Sharing requires complete roster valuations and a Sleeper import within 24 hours. Refresh the league to check coverage.</p>}
    {report&&snapshot&&<Share report={report} track={track} close={()=>setReport(null)}/>}
  </section>
}

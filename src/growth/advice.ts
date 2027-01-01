import type {leagueMetrics} from '../league-import'

type Metrics=ReturnType<typeof leagueMetrics>
export type Goal='lineup'|'depth'|'trade'
export function rosterAdvice(metrics:Metrics,owner:string|null,goal:Goal,importedAt:string,now=Date.now()){
  const age=now-Date.parse(importedAt)
  if(!Number.isFinite(age)||age<0||age>86400000)return {message:'Refresh your Sleeper import to review the current roster.'}
  const index=owner?metrics.teams.findIndex(team=>team.ownerId===owner):-1
  if(index<0)return {message:'Select your team in the imported league first.'}
  const team=metrics.teams[index]
  if(team.unvaluedCount>0||team.totalVal<=0)return {message:'Some roster values are unavailable. Review those players before making a decision.'}
  if(goal!=='trade'){
    if(!metrics.hasSlotData||team.starterVal==null||team.benchVal==null)return {message:'The import does not have supported offensive starting slots.'}
    if(goal==='lineup')return {message:'Your optimal offensive lineup has '+team.starterVal.toLocaleString('en-US')+' AFDP value points. Review your lineup before offering a player who currently fills a starting slot.'}
    return {message:'Your offensive bench has '+team.benchVal.toLocaleString('en-US')+' AFDP value points. Check bye-week cover and position eligibility before trading any depth.'}
  }
  if(metrics.n<2||metrics.teams.some(t=>t.unvaluedCount>0||t.totalVal<=0))return {message:'League-wide roster coverage is incomplete.'}
  const positions=['QB','RB','WR','TE']
  const ranks=metrics.posRanks[index]
  const need=positions.filter(p=>ranks[p]>Math.ceil(metrics.n/2)).sort((a,b)=>ranks[b]-ranks[a])[0]
  if(!need)return {message:'No offensive position ranks in the bottom half of the league.'}
  return {position:need,message:need+' ranks '+ranks[need]+' of '+metrics.n+' in modeled roster value. Compare available players and recent values before constructing an offer.'}
}

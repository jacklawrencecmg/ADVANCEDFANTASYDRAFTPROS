import type {SeasonRow,SeasonSnapshot} from '../season-evidence-builder'
import {MODEL_ID} from '../afdp-value-intelligence'
import {playerSlug} from '../logic'

export type Candidate={name:string,team:string,pos:string,age:number,slug:string,tradeVal:number,rank:number,posRank:number,valuationStatus?:string,seasonEvidence?:SeasonRow}
type Verified=Candidate & {seasonEvidence:SeasonRow & Required<Pick<SeasonRow,'projection'|'actual'>>}
export type Pair={a:Verified,b:Verified,path:string}
export const pathFor=(a:string,b:string)=>'/compare/'+[a,b].sort().join('/')+'/'
const good=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>0
function eligible(p:Candidate):p is Verified {
  const e=p.seasonEvidence
  return !!e && !!e.id && /^(QB|RB|WR|TE)$/.test(p.pos) && p.pos===e.pos && p.team===e.team &&
    /^[A-Z]{2,3}$/.test(p.team) && p.team!=='FA' && playerSlug(e.name)===p.slug && playerSlug(p.name)===p.slug &&
    p.age===e.age && p.age>=18 && p.age<=55 && p.valuationStatus==='projection estimate' &&
    p.tradeVal>=1000 && p.tradeVal<=9999 && Number.isInteger(p.tradeVal) && good(p.rank) && good(p.posRank) &&
    good(e.actual?.ppr) && good(e.actual?.gp) && e.actual.gp>=4 && good(e.projection?.ppr)
}
export function selectPairs(players:Candidate[],snapshot:Pick<SeasonSnapshot,'retrievedAt'|'season'>,now=Date.now()):Pair[] {
  const age=now-Date.parse(snapshot.retrievedAt)
  if(!Number.isFinite(age)||age<0||age>7*86400000||!/^20\d\d$/.test(snapshot.season))return []
  const pairs:Pair[]=[]
  const eligiblePlayers=players.filter(eligible)
  const repeated=new Set<string>(),seen=new Set<string>()
  for(const p of eligiblePlayers)for(const key of ['slug:'+p.slug,'id:'+p.seasonEvidence.id]){
    if(seen.has(key))repeated.add(key)
    seen.add(key)
  }
  for(const pos of ['QB','RB','WR','TE']){
    const group=eligiblePlayers.filter(p=>p.pos===pos&&!repeated.has('slug:'+p.slug)&&!repeated.has('id:'+p.seasonEvidence.id))
      .sort((a,b)=>b.tradeVal-a.tradeVal||a.slug.localeCompare(b.slug)).slice(0,12)
    for(let i=1;i<group.length;i++){
      const [a,b]=[group[i-1],group[i]].sort((x,y)=>x.slug<y.slug?-1:1)
      if(Math.min(a.tradeVal,b.tradeVal)<0.8*Math.max(a.tradeVal,b.tradeVal)) continue
      pairs.push({a,b,path:pathFor(a.slug,b.slug)})
    }
  }
  return pairs
}
// Only reviewed, retained URLs publish. If a pair falls out of the fresh
// selection, keep its last approved evidence and display its archive status.
export function retainPairs(inventory:Pair[],fresh:Pair[]){
  const current=new Map(fresh.map(pair=>[pair.path,pair]))
  const paths=new Set<string>()
  return inventory.map(pair=>{
    if(pair.path!==pathFor(pair.a.slug,pair.b.slug)||paths.has(pair.path))throw Error('Invalid retained comparison inventory')
    paths.add(pair.path)
    return {pair:current.get(pair.path)??pair,archived:!current.has(pair.path)}
  })
}
export const esc=(v:string)=>v.replace(/\&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,"&#39;")
export function documentHtml(path:string,title:string,description:string,body:string,measurement:string) {
  const url='https://fantasydraftpros.com'+path
  const breadcrumbs=[['Fantasy Draft Pros','/'],['Players','/players/'],[title,path]]
  const schema={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:breadcrumbs.map(([name,p],i)=>({'@type':'ListItem',position:i+1,name,item:'https://fantasydraftpros.com'+p}))}
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | Fantasy Draft Pros</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}"><meta name="robots" content="index, follow">
<meta property="og:type" content="article"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta name="twitter:card" content="summary"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>
<style>*{box-sizing:border-box}body{background:#081221;color:#eff5ff;margin:0;font:16px/1.6 system-ui}main{max-width:880px;padding:24px 16px;margin:auto}h1{font-size:clamp(28px,5vw,46px);line-height:1.12}a{color:#91ceff;text-underline-offset:4px}nav{display:flex;gap:14px;flex-wrap:wrap;margin:20px 0}nav a{padding:10px 0}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,274px),1fr));gap:16px}article{background:#11223c;border:1px solid #2b4467;border-top:4px solid #43ccff;border-radius:14px;padding:18px}article+article{border-top-color:#b499fa}article h2{margin:0}strong{font-size:34px;display:block}small{color:#b2c4df}footer a{display:inline-block;padding:12px 15px;margin:10px 8px 0 0;border-radius:10px;color:white;background:#214fba;font-weight:700;text-decoration:none}</style>
<script type="module" src="${measurement}"></script></head><body><main>
<nav aria-label="Breadcrumbs"><a href="/">Fantasy Draft Pros</a> / <a href="/players/">Players</a></nav>
<h1>${esc(title)}</h1><p>${esc(description)}</p>${body}
<footer><a href="/#trade">Analyze a trade</a><a href="/?signup=1#trade">Create a free account</a></footer>
<p><small>Fantasy Draft Pros research · <a href="/methodology/">Valuation methodology</a></small></p></main></body></html>`
}
export function linksFor(pairs:Pair[],slug:string,except=''){
  return pairs.filter(p=>p.path!==except&&(p.a.slug===slug||p.b.slug===slug))
    .map(p=>`<a style="color:#91ceff;padding:10px 0;display:inline-block" href="${p.path}">${esc(p.a.name)} vs ${esc(p.b.name)}</a>`).join(' ')
}
export function pairHtml(pair:Pair,pairs:Pair[],snapshot:SeasonSnapshot,sf:Map<string,number>,measurement:string,archived=false) {
  const {a,b,path}=pair
  const gap=Math.abs(a.tradeVal-b.tradeVal)
  const leader=a.tradeVal>b.tradeVal?a:b
  const description=(gap?leader.name+' leads by '+gap+' AFDP value points.':'Both players have the same AFDP estimate.')+' Compare '+a.pos+' production, age and dynasty value in 12-team PPR.'
  const cards=[a,b].map(p=>{
    const {actual,projection}=p.seasonEvidence
    const superflex=sf.get(p.slug)
    return `<article><h2><a href="/players/${p.slug}/">${esc(p.name)}</a></h2>
      ${p.team} · ${p.pos} · Age ${p.age}<strong>${p.tradeVal.toLocaleString('en-US')}</strong>AFDP value · 1QB
      <p>Overall #${p.rank} · ${p.pos} #${p.posRank}<br>Superflex value · ${good(superflex)?superflex.toLocaleString('en-US'):'Unavailable'}</p>
      <p>${snapshot.season} observed · ${actual.ppr} PPR points in ${actual.gp} games<br>Per game · ${(actual.ppr/actual.gp!).toFixed(1)} PPR</p>
      <p>Full-season projection · ${projection.ppr} PPR</p></article>`
  }).join('')
  const [young,older]=a.age<b.age?[a,b]:[b,a]
  const rate=(p:Verified)=>p.seasonEvidence.actual.ppr/p.seasonEvidence.actual.gp!
  const delta=rate(a)-rate(b)
  return documentHtml(path,a.name+' vs '+b.name+' dynasty trade value',description,`
    ${archived?'<p><strong style="font-size:inherit">Archived comparison</strong> Values reflect the evidence date below. Check player profiles for current context.</p>':''}
    <section>${cards}</section>
    <h2>Should you make the swap?</h2>
    <p>The value difference is ${(100*gap/leader.tradeVal).toFixed(1)}% of the higher estimate. ${gap/leader.tradeVal<.08?'That is inside the analyzer’s fair range. Check your lineup needs before adding a pick.':'That is outside the analyzer’s fair range. If you send '+esc(leader.name)+', compare a counteroffer before accepting.'}</p>
    <p>For a contender, ${Math.abs(delta)<.05?'the observed scoring rates are within 0.1 points per game.':esc(delta>0?a.name:b.name)+' has scored '+Math.abs(delta).toFixed(1)+' more PPR points per game.'} Check availability before relying on past production.</p>
    <p>For a rebuild, ${a.age===b.age?'both players are the same age, so age alone gives neither side an edge.':esc(young.name)+' is '+(older.age-young.age)+' year(s) younger. Weigh that longer potential window against the cost of the swap.'}</p>
    <small>Season totals and projections · ${esc(snapshot.source)} · Retrieved ${esc(snapshot.retrievedAt)}. Full-season projections are estimates, not remaining points. AFDP model ${MODEL_ID} uses stored KTC references when available. No TE premium or IDP.</small>
    <nav aria-label="More comparisons">${linksFor(pairs,a.slug,path)} ${linksFor(pairs,b.slug,path)} <a href="/comparisons/${a.pos.toLowerCase()}/">All ${a.pos} comparisons</a></nav>`,measurement)
}

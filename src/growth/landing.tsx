import React from 'react'
import {createRoot} from 'react-dom/client'
import {content,openReport,type Report} from './report'
import {playerSlug} from '../logic'
import {record} from './static'
import './share.css'

function Landing({report,paths}:{report:Report,paths:Set<string>}) {
  const {title,subtitle,groups}=content(report)
  const players=report.kind==='trade'?report.sides.flatMap(s=>s.players).filter(p=>p.pos!=='PICK'):[]
  const positions=[...new Set(players.map(p=>p.pos.toLowerCase()))].filter(p=>['qb','rb','wr','te','dl','lb','db'].includes(p))
  return <main className="growth-share">
    <small>FANTASY DRAFT PROS / SHARED {report.kind.toUpperCase()}</small>
    <h1>{title}</h1>
    <p>{report.format} · {new Date(report.date).toUTCString()}</p>
    <div className="growth-columns">{groups.map((g,i)=><div key={i}>{g.map((row,j)=><div key={j}>{row}</div>)}</div>)}</div>
    <h2>{subtitle}</h2>
    <p>User-shared snapshot. Values are model estimates supplied by the sender, not independently verified or live prices. Model at creation · {report.model}.</p>
    <p>{report.kind==='trade'?'The gap is measured against the higher total. Differences below 8% are within the fair range.':'Ranked by summed roster value. Teams are numbered by roster order. No draft capital or playoff odds are included.'}</p>
    <nav className="growth-actions">
      <a href="/?signup=1#trade">Create a free account</a>
      <a href="/#trade">Analyze another trade</a>
      {report.kind==='league'&&<a href="/#league">Analyze your own league with Pro</a>}
      {players.filter(p=>paths.has(playerSlug(p.name))).map((p,i)=><a key={i} href={'/players/'+playerSlug(p.name)+'/'}>{p.name}</a>)}
      {positions.map(p=><a key={p} href={'/comparisons/'+p+'/'}>Compare {p.toUpperCase()} values</a>)}
    </nav>
  </main>
}
const root=createRoot(document.getElementById('report')!)
async function load() {
  const hash=location.hash
  try {
    const report=await openReport(hash)
    const paths=await fetch('/report-players.json',{referrerPolicy:'no-referrer'}).then(r=>r.json()).catch(()=>[])
    if(hash!==location.hash)return
    document.title=content(report).title+' | Fantasy Draft Pros'
    root.render(<Landing report={report} paths={new Set(Array.isArray(paths)?paths:[])}/>)
    record('growth_report_visit')
  }catch{root.render(<main className="growth-share"><h1>Report unavailable</h1>Open the full original link, including everything after the #. <a href="/">Go to Fantasy Draft Pros</a></main>)}
}
window.addEventListener('hashchange',load)
void load()

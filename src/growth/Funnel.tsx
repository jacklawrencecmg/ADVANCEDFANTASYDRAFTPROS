import React from 'react'
import { funnel } from './events'

export function GrowthFunnel({events}:{events: Parameters<typeof funnel>[0]}) {
  const result = React.useMemo(()=>funnel(events),[events])
  return <section style={{marginBlock:20}}>
    <h2>Acquisition · last 14 days</h2>
    <p>Instrumented browser IDs only. A session expires after 30 minutes of inactivity. Signup sessions exclude pending email confirmations. Checkout starts do not establish payment.</p>
    {!result.sessions ? <p>No measured sessions in this window.</p> : <>
      <p>{result.visitors} browsers · {result.sessions} sessions · {result.returning} repeat browsers · {result.signups} browsers with signup sessions ({(100*result.signups/result.visitors).toFixed(1)}%)</p>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,220px),1fr))',gap:16}}>
        {([['Sources',result.sources],['Top landing pages',result.pages],['Actions',result.features]] as const).map(([label,rows])=>
          <div key={label}><strong>{label}</strong>{rows.map(([key,n])=><div key={key} style={{display:'flex',gap:12,justifyContent:'space-between',paddingBlock:6}}>
            <span style={{overflowWrap:'anywhere'}}>{key.replace(/^growth_/,'').replaceAll('_',' ')}</span><b>{n}</b>
          </div>)}</div>)}
      </div></>}
  </section>
}

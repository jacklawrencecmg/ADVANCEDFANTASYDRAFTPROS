// Legacy injectors reference these topics by internal taxonomy paths.
// Send readers directly to the published resources.
const topics=new Map([
  ['/silo/player-analysis/','/players/'],['/rankings/','/dynasty-rankings/'],
  ['/silo/trading-strategies/','/guides/how-to-value-a-dynasty-trade/'],
  ['/silo/rebuild-strategy/','/guides/rebuild-strategy/'],
  ['/cluster/player-ranking-analysis/','/dynasty-rankings/'],
  ['/cluster/rebuild-contention/','/guides/rebuild-strategy/'],
  ['/cluster/position-scarcity/','/guides/dynasty-draft-strategy/'],
  ['/cluster/dynasty-valuation/','/methodology/'],
  ...['lb','dl','db'].map(pos=>['/dynasty-'+pos+'-rankings/','/rankings/'+pos+'/'] as [string,string])
])
export function repairLinks(html:string,exists:(path:string)=>boolean) {
  return html.replace(/<a\b([^>]*?)href="(?:https:\/\/fantasydraftpros\.com)?(\/[a-z0-9/-]+\/)"([^>]*)>([\s\S]*?)<\/a>/gi,
    (whole,before,path,after,label)=>{
      if(exists(path))return whole
      const target=topics.get(path)
      if(target && exists(target))return '<a'+before+'href="'+target+'"'+after+'>'+label+'</a>'
      // Keep the directory entry, without promising a nonexistent profile.
      if(/^\/players\/[a-z0-9-]+\/$/.test(path))return label
      return whole
    })
}
export function assertPage(html:string,path:string,exists:(url:string)=>boolean) {
  const tags=html.match(/<link[^>]*rel="canonical"[^>]*>/gi)||[]
  if(tags.length!==1||!tags[0].includes('href="https://fantasydraftpros.com'+path+'"')||/<meta name="robots" content="[^"]*noindex/i.test(html))throw Error('Ineligible sitemap route '+path)
  for(const [,data] of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi))JSON.parse(data)
  for(const [,href] of html.matchAll(/<a\b[^>]*href="([^"]*)"/gi)){
    const url=new URL(href,'https://fantasydraftpros.com'+path)
    if(url.origin==='https://fantasydraftpros.com'&&!exists(url.pathname))throw Error('Missing internal target '+url.pathname+' on '+path)
  }
}

import React,{useEffect,useState} from 'react'

type Link = {path:string,label:string}
let pending:Promise<Record<string,Link[]>>|undefined
export function Related({slug}:{slug:string}){
  const [index,setIndex]=useState<Record<string,Link[]>>({})
  useEffect(()=>{
    let current=true
    pending??=fetch('/related-pairs.json').then(r=>r.ok?r.json():{}).catch(()=>{pending=undefined;return {}})
    pending.then(value=>{if(current)setIndex(value)})
    return ()=>{current=false}
  },[])
  const links=index[slug]
  if(!Array.isArray(links)||!links.length)return null
  return <nav aria-label="Head-to-head comparisons" style={{margin:'16px 0'}}>
    <strong>Compare dynasty values</strong>
    {links.map(link=><a key={link.path} style={{display:'block',color:'inherit',padding:'12px 0'}} href={link.path}>{link.label}</a>)}
  </nav>
}

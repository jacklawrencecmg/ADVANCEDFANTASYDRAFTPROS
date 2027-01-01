import {esc,type Pair} from './comparisons'
import type {SeasonSnapshot} from '../season-evidence-builder'

export function comparisonKit(pair:Pair,evidence:Pick<SeasonSnapshot,'retrievedAt'|'season'>) {
  const {a,b,path}=pair
  const url='https://fantasydraftpros.com'+path
  const gap=Math.abs(a.tradeVal-b.tradeVal)
  const headline=a.name+' vs '+b.name
  const context='12-team 1QB dynasty PPR'
  const caption=headline+' · '+a.tradeVal.toLocaleString('en-US')+' vs '+b.tradeVal.toLocaleString('en-US')+
    ' AFDP points · '+context+' · '+gap.toLocaleString('en-US')+' point gap. Season evidence retrieved '+evidence.retrievedAt.slice(0,10)+'.'
  const tracked=(source:string)=>url+'?utm_source='+source+'&utm_medium=social&utm_campaign=afdp_comparisons'
  const widget='/widgets/v1/compare/'+a.slug+'/'+b.slug+'/'
  return {headline,caption,widget,posts:['x','facebook','reddit','discord','instagram','tiktok','youtube'].map(network=>({
    network,text:caption+' '+tracked(network)
  })),storyboard:[
    {seconds:3,visual:headline,voiceover:'Which player fits your dynasty roster?'},
    {seconds:5,visual:a.name+' · '+a.tradeVal+' AFDP',voiceover:a.name+' has an AFDP estimate of '+a.tradeVal+'.'},
    {seconds:5,visual:b.name+' · '+b.tradeVal+' AFDP',voiceover:b.name+' has an AFDP estimate of '+b.tradeVal+'.'},
    {seconds:5,visual:'Compare both at FantasyDraftPros.com',voiceover:'See the scoring context and observed production at Fantasy Draft Pros.'}
  ],iframe:'<iframe src="https://fantasydraftpros.com'+widget+'" title="'+esc(headline)+' dynasty comparison" loading="lazy" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" width="480" height="320" style="max-width:100%;border:0"></iframe>'}
}

export function creatorPages(pair:Pair,evidence:Pick<SeasonSnapshot,'retrievedAt'|'season'>) {
  const kit=comparisonKit(pair,evidence)
  const kitPath=pair.path.replace('/compare/','/creator/compare/')
  const shell=(title:string,body:string)=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, follow"><meta name="referrer" content="no-referrer"><title>${esc(title)} | Fantasy Draft Pros</title><style>*{box-sizing:border-box}body{margin:0;background:#081729;color:#eef6ff;font:16px/1.5 system-ui}main{padding:18px;max-width:650px;margin:auto}h1{font-size:clamp(22px,5vw,30px);line-height:1.18}a{color:#91cfff}textarea{width:100%;min-height:110px;color:#eef6ff;background:#102445;padding:10px;border:1px solid #789ccc;font:14px/1.55 system-ui;border-radius:8px}small{color:#bbd4f2}</style></head><body><main>${body}</main></body></html>`
  const media=shell(kit.headline+' creator kit',`<h1>${esc(kit.headline)} creator kit</h1><p>Review the source date and scoring before publishing.</p><a href="package.json" download="afdp-comparison-package.json">Download captions and 9:16 storyboard</a><h2>Embed this comparison</h2><textarea readonly aria-label="Embed code">${esc(kit.iframe)}</textarea><iframe src="${kit.widget}" title="Widget preview" loading="lazy" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" height="320" width="480" style="max-width:100%;border:0"></iframe><p><a href="${pair.path}">Full comparison and methodology</a></p>`)
  const widget=shell(kit.headline,`<small>FANTASY DRAFT PROS</small><h1>${esc(kit.headline)}</h1><p>${esc(kit.caption)}</p><a href="${pair.path}" target="_blank" rel="noopener noreferrer">See player evidence and methodology</a>`)
  return {kitPath,media,widget,kit}
}

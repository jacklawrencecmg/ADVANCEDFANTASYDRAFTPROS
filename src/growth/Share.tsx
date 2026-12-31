import React,{useEffect,useRef,useState} from 'react'
import {content,reportLink,summary,type Report,type Track} from './report'
import {sizes,download} from './graphic'
import './share.css'

export function Share({report,track,close}:{report:Report,track:Track,close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const [url,setUrl]=useState(''), [message,setMessage]=useState(''), [busy,setBusy]=useState(false)
  const {title,subtitle,groups}=content(report)
  const text=summary(report)
  useEffect(()=>{const el=dialog.current!;el.showModal();return ()=>el.close()},[])
  async function run(work:()=>Promise<void>,notice:string) {
    setMessage('');setBusy(true)
    try { await work();setMessage(notice) }
    catch(e){if((e as Error).name!=='AbortError')setMessage('Could not complete that action. Try a taller image or copy the text manually.')}
    finally {setBusy(false)}
  }
  const link=encodeURIComponent(url),caption=encodeURIComponent('Fantasy Draft Pros • '+title)
  return <dialog className="growth-share" ref={dialog} aria-labelledby="share-title" onCancel={close}>
    <button style={{float:'right'}} onClick={close}>Close</button>
    <small>FANTASY DRAFT PROS</small>
    <h2 id="share-title">{title}</h2>
    <p>{report.format} · {report.date.slice(0,10)} UTC</p>
    <div className="growth-columns">{groups.map((g,i)=><div key={i}>{g.map((item,j)=><div key={j}>{item}</div>)}</div>)}</div>
    <p>{subtitle}</p>
    <p>AFDP model estimates · {report.model}</p>
    <div className="growth-actions">{(Object.keys(sizes) as (keyof typeof sizes)[]).map(size=>
      <button key={size} disabled={busy} onClick={()=>run(async()=>{await download(report,size);track('growth_png')},'PNG created')}>{size} PNG · {sizes[size].join(' × ')}</button>)}
      <button onClick={()=>run(()=>navigator.clipboard.writeText(text),'Summary copied')}>Copy summary for Discord or chat</button>
    </div>
    <p>Anyone with the link can read and forward this snapshot. It cannot be revoked. {report.kind==='league'?'Only numbered teams and totals are included.':'No account details or private AI analysis are included.'}</p>
    {!url?<button disabled={busy} onClick={()=>run(async()=>{setUrl(await reportLink(report,location.origin));track('growth_report_created')},'Report link created')}>Create public link</button>:
    <>
      <input aria-label="Public report link" readOnly value={url} onFocus={e=>e.target.select()}/>
      <div className="growth-actions">
        <button onClick={()=>run(()=>navigator.clipboard.writeText(url),'Link copied')}>Copy link</button>
        {typeof navigator.share==='function'&&<button onClick={()=>run(()=>navigator.share({title,url}),'')}>Share via device</button>}
        <a href={'sms:?body='+caption+'%20'+link}>Text message</a>
        <a href={'https://twitter.com/intent/tweet?text='+caption+'&url='+link} target="_blank" rel="noreferrer">X</a>
        <a href={'https://www.facebook.com/sharer/sharer.php?u='+link} target="_blank" rel="noreferrer">Facebook</a>
        <a href={'https://reddit.com/submit?url='+link+'&title='+caption} target="_blank" rel="noreferrer">Reddit</a>
        <a href={'https://wa.me/?text='+caption+'%20'+link} target="_blank" rel="noreferrer">WhatsApp</a>
      </div>
    </>}
    <div role="status">{message}</div>
    <details><summary>Plain text</summary><pre style={{whiteSpace:'pre-wrap'}}>{text}</pre></details>
  </dialog>
}

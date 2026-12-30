import React,{useEffect,useRef,useState} from "react";
export const GUEST_TRIAL_STORAGE="fdp_guest_trial_v1";
export const GUEST_RESULT_STORAGE="fdp_guest_trade_result_v1";
export function getGuestTrialId(){
 const existing=localStorage.getItem(GUEST_TRIAL_STORAGE);
 if(existing)return existing;
 const id=crypto.randomUUID();localStorage.setItem(GUEST_TRIAL_STORAGE,id);return id;
}
export async function trialFingerprint(payload:unknown){
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(payload)));
 return Array.from(new Uint8Array(hash)).map(x=>x.toString(16).padStart(2,"0")).join("");
}
export function tradeVerdict(a:number,b:number){
 const max=Math.max(a,b),gap=max?Math.abs(a-b)/max*100:0;
 return gap<8?"Fair Trade":a>b?"Team A overpays":"Team B overpays";
}
type Props={theme:any;pool:any[];budget:number;scoring:string;totals:(players:any[],faab:number,budget:number)=>number;edgeUrl:string|null;user:any;showTrial:boolean;onSignup:()=>void;onSignin:()=>void;onUpgrade:(plan:string)=>void;onResult:(event:any)=>void};
export function PremiumLanding({theme:T,pool,budget,scoring,totals,edgeUrl,user,showTrial,onSignup,onSignin,onUpgrade,onResult}:Props){
 const [status,setStatus]=useState("loading"),[a,setA]=useState<any[]>([]),[b,setB]=useState<any[]>([]),[qa,setQa]=useState(""),[qb,setQb]=useState(""),[fa,setFa]=useState(0),[fb,setFb]=useState(0),[result,setResult]=useState<any>(null),[error,setError]=useState("");
 const submitting=useRef(false),visitor=useRef("");
 const eligible=!user&&showTrial;
 const call=async(action:string,fingerprint?:string)=>{
   if(!edgeUrl||!visitor.current)throw Error("Trial verification unavailable.");
   const r=await fetch(edgeUrl+"/guest-trade-trial",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,visitor:visitor.current,fingerprint})});
   if(!r.ok)throw Error("Trial verification unavailable. Please try again.");
   return r.json();
 };
 useEffect(()=>{
   if(!eligible){setStatus("locked");return;}
   let active=true;
   try{visitor.current=getGuestTrialId();}catch{setStatus("error");setError("Enable local storage to use your free analysis.");return;}
   call("status").then(d=>{if(!active)return;setStatus(d.status);if(d.status==="used"){
     try{const saved=JSON.parse(localStorage.getItem(GUEST_RESULT_STORAGE)||"null");if(saved&&saved.visitor===visitor.current)setResult(saved.result);}catch{}
   }}).catch(e=>{if(active){setStatus("error");setError(e.message);}});
   return()=>{active=false;};
 },[eligible,edgeUrl]);
 const analyze=async()=>{
   if(!eligible||status!=="available"||submitting.current||(!a.length&&!fa)||(!b.length&&!fb))return;
   const totalA=totals(a,fa,budget),totalB=totals(b,fb,budget);
   if(!Number.isFinite(totalA)||!Number.isFinite(totalB)||totalA<0||totalB<0){setError("Trade value unavailable.");return;}
   submitting.current=true;setStatus("submitting");setError("");
   try{
     const payload={sideA:a.map(p=>({name:p.name,pos:p.pos})).sort((x,y)=>x.name.localeCompare(y.name)),sideB:b.map(p=>({name:p.name,pos:p.pos})).sort((x,y)=>x.name.localeCompare(y.name)),faabA:fa,faabB:fb,budget,scoring};
     const fingerprint=await trialFingerprint(payload);const response=await call("claim",fingerprint);
     if(response.status!=="granted"){setStatus(response.status==="used"?"used":"error");setError(response.status==="used"?"This browser or network has already used the free analysis.":"Trial verification unavailable. Please try again.");return;}
     const r={...payload,totalA,totalB,verdict:tradeVerdict(totalA,totalB)};
     try{localStorage.setItem(GUEST_RESULT_STORAGE,JSON.stringify({visitor:visitor.current,result:r}));}catch{}
     setResult(r);setStatus("used");if(!response.replayed)onResult(r);
   }catch(e:any){setStatus("available");setError(e.message||"Trial verification failed. Please retry.");}finally{submitting.current=false;}
 };
 const field={background:T.bgInput,color:T.text,border:"1px solid "+T.border,borderRadius:10,padding:12,width:"100%",boxSizing:"border-box" as const};
 const card={background:T.bgCard,border:"1px solid "+T.border,borderRadius:18,padding:18,marginBottom:14};
 const button={border:0,borderRadius:10,padding:"12px 18px",background:"linear-gradient(135deg,#2563eb,#1e40af)",color:"#fff",fontWeight:800,cursor:"pointer"};
 const side=(label:string,selected:any[],change:(p:any[])=>void,q:string,setQ:(s:string)=>void,faab:number,setFaab:(n:number)=>void)=>{
  const hits=q.trim()?pool.filter(p=>String(p.name).toLowerCase().includes(q.trim().toLowerCase())&&!a.concat(b).some(x=>x.name===p.name)).slice(0,8):[];
  return <div style={{minWidth:0}}><h3>{label}</h3><input aria-label={label+" search"} value={q} onChange={e=>setQ(e.target.value)} placeholder="Search players or picks" style={field}/>{hits.map(p=><button key={p.name} onClick={()=>{change([...selected,p]);setQ("");}} style={{...field,textAlign:"left",marginTop:4,cursor:"pointer"}}>{p.name} · {p.pos}</button>)}{selected.map(p=><div key={p.name} style={{display:"flex",gap:8,justifyContent:"space-between",padding:8,borderBottom:"1px solid "+T.border}}>{p.name}<button aria-label={"Remove "+p.name} onClick={()=>change(selected.filter(x=>x.name!==p.name))}>×</button></div>)}<label style={{display:"block",marginTop:12,fontSize:12}}>FAAB<input aria-label={label+" FAAB"} type="number" min={0} max={budget} value={faab} onChange={e=>setFaab(Math.min(budget,Math.max(0,Number(e.target.value)||0)))} style={field}/></label></div>;
 };
 return <div className="afdp-trade-workspace" style={{padding:"16px",color:T.text}}>
 <section className="afdp-hero afdp-electric-hero" aria-labelledby="afdp-hero-title">
 <div className="afdp-hero-copy"><div className="afdp-electric-eyebrow">THE INTELLIGENCE ADVANTAGE</div><h1 id="afdp-hero-title">Make every move<br/><span>a winning move.</span></h1><p>Advanced player intelligence, smarter trades and your entire league in one place.</p><div className="afdp-hero-actions"><button className="afdp-primary-action" onClick={()=>{if(eligible&&status==="available")document.querySelector("[data-guest-trial]")?.scrollIntoView({behavior:"smooth"});else if(!user)onSignup();else onUpgrade("pro");}}>{eligible&&status==="available"?"Try one free trade →":user?"Unlock Pro →":"Create an account →"}</button></div></div>
 <div className="afdp-electric-cards"><button className="afdp-electric-feature" onClick={()=>onUpgrade("pro")}><span>AFDP VALUE INTELLIGENCE · PRO</span><strong>Rankings</strong><span>Unlock player values →</span></button><button className="afdp-electric-feature" onClick={()=>onUpgrade("pro")}><span>LEAGUE INTELLIGENCE · PRO</span><strong>My Teams</strong><span>Unlock league analytics →</span></button></div>
 </section>
 {eligible&&<section data-guest-trial style={card}><h2 style={{marginTop:0}}>One free trade analysis</h2>
 {status==="loading"?<p role="status">Checking trial eligibility…</p>:status==="available"||status==="submitting"?<><p>Compare one trade using AFDP player values. No account required for this preview.</p><p style={{fontSize:12,color:T.textSub}}>{scoring} · player values are revealed only after the analysis</p><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:16}}>{side("Team A",a,setA,qa,setQa,fa,setFa)}{side("Team B",b,setB,qb,setQb,fb,setFb)}</div><button style={{...button,width:"100%",marginTop:16}} disabled={status==="submitting"||(!a.length&&!fa)||(!b.length&&!fb)} onClick={analyze}>{status==="submitting"?"Analyzing…":"Analyze my free trade"}</button></>:null}
 {result&&status==="used"&&<div style={{background:T.bgInput,borderRadius:12,padding:14}}><h3>{result.verdict}</h3><div>Team A · {result.totalA.toLocaleString()} | Team B · {result.totalB.toLocaleString()}</div><p style={{fontSize:12,color:T.textSub}}>{result.sideA.map((p:any)=>p.name).join(", ")} vs {result.sideB.map((p:any)=>p.name).join(", ")} · {result.scoring}</p></div>}
 {status==="used"&&<div style={{marginTop:12}}><h3>Your free analysis has been used.</h3><p>Sign up and choose Pro or Elite for unlimited AI trade analysis and the complete AFDP experience.</p><button style={button} onClick={onSignup}>Create account</button> <button style={button} onClick={onSignin}>Sign in</button></div>}
 {error&&<p role="alert">{error}</p>}{status==="error"&&<button style={button} onClick={onSignup}>Create account</button>}
 </section>}
 <section style={card}><h2 style={{marginTop:0}}>Unlock FantasyDraftPros</h2><p style={{color:T.textSub}}>Full rankings, player values, league imports, Vegas intelligence, news, draft tools, roster and trade analysis.</p><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:12}}>{[["Pro","$2.99","Full fantasy research and unlimited AI trades"],["Elite","$9.99","All Pro tools plus Elite benefits"]].map(([name,price,description])=><div key={name} style={{border:"1px solid "+T.border,borderRadius:12,padding:14}}><h3>{name}</h3><strong style={{fontSize:25}}>{price}<small style={{fontSize:12}}>/mo</small></strong><p style={{fontSize:13,color:T.textSub}}>{description}</p><button style={{...button,width:"100%"}} onClick={()=>onUpgrade(name.toLowerCase())}>Choose {name}</button></div>)}</div></section>
 </div>;
}

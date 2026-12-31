/** Original AFDP valuation model. Authorized season projections, scoring history,
 * and current provider injury status are evidence, not external market valuations.
 * The output is a model estimate, never an observed market price.
 */
import type {SeasonRow,ScoreEvidence} from "./season-evidence-builder";
import {dynastyBonus} from "./logic";
export const MODEL_ID="afdp-ktc-flare-v1";
type Input={name:string;pos:string;age?:number;proj?:Record<string,number>;seasonEvidence?:SeasonRow;evidenceKind?:string;evidenceDate?:string};
export type ValueContext={dynasty:boolean;superflex:boolean;ppr:number;tePremium:number;teams:number;idp:boolean};
const caps:Record<string,number>={QB:6300,RB:9500,WR:9800,TE:7900,DL:4700,LB:4200,DB:3900,K:1000,DST:1000};
const prime:Record<string,[number,number]>={QB:[26,35],RB:[22,27],WR:[23,29],TE:[25,30],DL:[23,30],LB:[23,30],DB:[23,29]};
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
export function projectedPoints(p:Input,c:ValueContext):number|null{
 const std=p.proj?.Standard, ppr=p.proj?.PPR;
 if(!finite(std)||!finite(ppr))return null;
 const receptions=Math.max(0,ppr-std);
 return Math.max(0,std+receptions*Math.max(0,Math.min(3,c.ppr))+(p.pos==="TE"?receptions*Math.max(0,Math.min(3,c.tePremium)):0));
}
function evidencePoints(score:ScoreEvidence|undefined,pos:string,c:ValueContext){
 if(!score||!Number.isFinite(score.std)||!Number.isFinite(score.ppr))return null;
 const rec=Math.max(0,score.ppr-score.std);
 return score.std+rec*Math.max(0,Math.min(3,c.ppr))+(pos==="TE"?rec*Math.max(0,Math.min(3,c.tePremium)):0);
}
export function seasonPerformanceFactor(p:Input,c:ValueContext){
 const projection=p.seasonEvidence?.projection,actual=p.seasonEvidence?.actual;
 const projected=evidencePoints(projection,p.pos,c),observed=evidencePoints(actual,p.pos,c);
 if(projected===null||observed===null||projected<=0||!projection?.gp||!actual?.gp)return 1;
 // Compare per-game scoring only when the provider supplied both denominators.
 // A capped 45% adjustment weight limits overreaction to short samples.
 const ratio=Math.max(.5,Math.min(1.5,(observed/actual.gp)/(projected/projection.gp)));
 return 1+(ratio-1)*Math.min(.45,.45*actual.gp/12);
}
export function injuryFactor(p:Input,c:ValueContext){
 const status=p.seasonEvidence?.injury;
 const factor:Record<string,number>={IR:.88,PUP:.90,Out:.94,Doubtful:.97,Questionable:.99,Sus:.92};
 const base=status?factor[status]??1:1;
 // Dynasty discounts temporary availability less than redraft. Not a medical prognosis.
 return c.dynasty?base:Math.max(.65,1-(1-base)*2);
}
export function valuationPoints(p:Input,c:ValueContext):number|null{
 const evidence=p.seasonEvidence;
 if(evidence?.projection){const n=evidencePoints(evidence.projection,p.pos,c);return n===null?null:Math.max(0,n)*seasonPerformanceFactor(p,c);}
 if(evidence?.actual){const n=evidencePoints(evidence.actual,p.pos,c);return n===null?null:Math.max(0,n);}
 return projectedPoints(p,c);
}
function marketAnchor(p:Input):number|null{
 const ktc=(p as {ktcVal?:unknown}).ktcVal;
 return finite(ktc)&&ktc>0&&ktc<=9999?ktc:null;
}
/** Modest Fantasy Draft Pros adjustment on a stored KeepTradeCut reference.
 * Age, injury, production, and format can move the anchor, but never by more than 18%. */
export function fdpFlareMultiplier(p:Input,c:ValueContext):number{
 let m=1;
 if(c.dynasty&&finite(p.age))m*=1+(dynastyBonus(p.pos,p.age)-1)*.45;
 const injury=injuryFactor(p,c);
 m*=1+(injury-1)*.5;
 const perf=seasonPerformanceFactor(p,c);
 m*=1+(perf-1)*.5;
 if(c.superflex&&p.pos==="QB")m*=1.08;
 if(p.pos==="TE"&&c.tePremium>0)m*=1+Math.min(.1,c.tePremium*.08);
 if(c.idp&&(p.pos==="DL"||p.pos==="LB"||p.pos==="DB"))m*=1.04;
 if(c.ppr<1&&(p.pos==="RB"||p.pos==="WR"||p.pos==="TE"))m*=c.ppr<=0?(p.pos==="RB"?1.03:.96):(p.pos==="RB"?1.015:.98);
 return Math.max(.82,Math.min(1.18,m));
}
export function ageFactor(p:Input,c:ValueContext){if(!c.dynasty||!finite(p.age)||p.age<18||!prime[p.pos])return 1;const [lo,hi]=prime[p.pos];return p.age<lo?1+Math.min(.16,(lo-p.age)*.025):p.age>hi?Math.max(.35,1-(p.age-hi)*.095):1;}
export function rankIndependentValues<T extends Input>(input:T[],c:ValueContext){
 const dedup=new Map<string,T>();for(const p of input){if(!dedup.has(p.name))dedup.set(p.name,p);}
 const grouped=new Map<string,Array<{player:T;points:number;score:number}>>();
 const missing:T[]=[];
 for(const p of dedup.values()){let pts=valuationPoints(p,c);if(pts===null){missing.push(p);continue;}const entries=grouped.get(p.pos)||[];entries.push({player:p,points:pts,score:pts*ageFactor(p,c)*injuryFactor(p,c)});grouped.set(p.pos,entries);}
 const out:Array<T&{tradeVal:number;posRank:number;rank:number;valuationModel:string;valuationStatus:string}>=[];
 for(const [pos,entries] of grouped){entries.sort((a,b)=>b.score-a.score||a.player.name.localeCompare(b.player.name));const top=Math.max(1,entries[0].score);const size=Math.max(2,Math.min(32,c.teams));const slots=pos==="QB"?(c.superflex?2:1):pos==="RB"||pos==="WR"?2:1;const baseline=entries[Math.min(entries.length-1,Math.max(0,size*slots-1))].score;const cap=pos==="QB"&&c.superflex?9800:caps[pos]||2000;
 for(let i=0;i<entries.length;i++){const {player,score}=entries[i];const relative=Math.max(0,Math.min(1,score/top));const scarcity=Math.max(0,(score-baseline)/Math.max(1,top-baseline));const rankDecay=Math.exp(-i/(size*(pos==="TE"?0.7:1.3)));const model=score<=0?0:Math.round(cap*(.50*relative**2+.30*rankDecay+.20*scarcity)*(player.pos==="TE"?1+Math.min(.15,c.tePremium*.08):1));out.push({...player,tradeVal:Math.min(9999,Math.max(0,model)),posRank:i+1,rank:0,valuationModel:MODEL_ID,valuationStatus:player.seasonEvidence?.actual&&!player.seasonEvidence?.projection?"observed-season estimate":"projection estimate"});}
 }
 const modelByPos=new Map<string,number[]>();
 for(const p of out){if(p.tradeVal<=0||marketAnchor(p)===null)continue;const rows=modelByPos.get(p.pos)||[];rows.push(p.tradeVal);modelByPos.set(p.pos,rows);}
 for(const p of out){const anchor=marketAnchor(p);if(anchor===null||p.tradeVal<=0)continue;const rows=(modelByPos.get(p.pos)||[p.tradeVal]).slice().sort((a,b)=>a-b);const mid=rows[Math.floor((rows.length-1)/2)]||p.tradeVal;const prod=1+Math.max(-.08,Math.min(.08,(p.tradeVal/mid-1)*.25));const mult=Math.max(.82,Math.min(1.18,fdpFlareMultiplier(p,c)*prod));p.tradeVal=Math.min(9999,Math.max(0,Math.round(anchor*mult)));}
 for(const p of missing)out.push({...p,tradeVal:0,posRank:0,rank:0,valuationModel:MODEL_ID,valuationStatus:"unavailable"});
 out.sort((a,b)=>b.tradeVal-a.tradeVal||a.name.localeCompare(b.name));return out.map((p,i)=>({...p,rank:i+1}));
}

/** Explain only inputs that actually participate in the independent estimate. */
export function explainIndependentValue(p:Input&{posRank?:number;valuationStatus?:string},c:ValueContext){
 const neutral="neutral" as const,positive="positive" as const,negative="negative" as const;
 const points=valuationPoints(p,c);
 if(points===null||p.valuationStatus==="unavailable")return [{label:"Missing projection",detail:"No estimate is available without a usable projection.",impact:neutral}];
 const age=ageFactor(p,c);
 const anchor=marketAnchor(p);
 if(anchor!==null){
  const mult=fdpFlareMultiplier(p,c);
  const bonus=c.dynasty&&finite(p.age)?dynastyBonus(p.pos,p.age):1;
  return [
   {label:"KTC comparison",detail:"Stored KeepTradeCut reference "+anchor.toLocaleString()+". Fantasy Draft Pros adjustment "+mult.toFixed(3)+"×, capped at 18%. Not a live KeepTradeCut price.",impact:neutral},
   {label:"Age trajectory",detail:c.dynasty?"Age flare "+(1+(bonus-1)*.45).toFixed(3)+"× from the dynasty curve.":"Age adjustment disabled in redraft.",impact:bonus>1?positive:bonus<1?negative:neutral},
   ...(p.seasonEvidence?.injury?[{label:"Provider injury status",detail:p.seasonEvidence.injury+"; half of the availability discount is applied, not a medical forecast.",impact:injuryFactor(p,c)<1?negative:neutral}]:[]),
   ...(p.pos==="QB"&&c.superflex?[{label:"Superflex",detail:"Quarterback values are 8% above the stored reference in superflex.",impact:positive}]:[]),
   ...(p.pos==="TE"&&c.tePremium>0?[{label:"TE premium",detail:"Tight end values receive a capped premium for this scoring setting.",impact:positive}]:[]),
   {label:"Evidence",detail:(p.evidenceKind||"Archived projection estimate")+(p.evidenceDate?" retrieved/as of "+p.evidenceDate:"")+". Model estimate, not a live market price or observed trade.",impact:neutral},
  ];
 }
 return [
  {label:p.seasonEvidence?.actual&&!p.seasonEvidence?.projection?"Observed season points":"Scoring-adjusted projection",detail:points.toFixed(1)+(p.seasonEvidence?.projection?" scoring-adjusted season projection using authorized provider evidence.":p.seasonEvidence?.actual?" observed season points; not a forecast.":" projected fantasy points from archived bundled projection data."),impact:neutral},
  ...(p.seasonEvidence?.projection&&p.seasonEvidence?.actual?[{label:"Observed performance",detail:"Per-game scoring factor "+seasonPerformanceFactor(p,c).toFixed(3)+"×; applied only with provider-supplied games played.",impact:seasonPerformanceFactor(p,c)>1?positive:seasonPerformanceFactor(p,c)<1?negative:neutral}]:[]),
  ...(p.seasonEvidence?.injury?[{label:"Provider injury status",detail:p.seasonEvidence.injury+"; model availability factor "+injuryFactor(p,c).toFixed(3)+"×, not a medical forecast.",impact:injuryFactor(p,c)<1?negative:neutral}]:[]),
  {label:"Position and scarcity",detail:(p.posRank?"Rank "+p.posRank+" at "+p.pos+". ":"")+c.teams+"-team league; the model compares players to their positional baseline.",impact:neutral},
  {label:"Age trajectory",detail:c.dynasty?"Age factor "+age.toFixed(2)+"×.":"Age adjustment disabled in redraft.",impact:age>1?positive:age<1?negative:neutral},
  ...(p.pos==="QB"&&c.superflex?[{label:"Superflex",detail:"Two-QB scarcity and a higher positional value cap.",impact:positive}]:[]),
  ...(p.pos==="TE"&&c.tePremium>0?[{label:"TE premium",detail:"Additional reception scoring and a higher positional cap multiplier.",impact:positive}]:[]),
  {label:"Evidence",detail:(p.evidenceKind||"Archived projection estimate")+(p.evidenceDate?" retrieved/as of "+p.evidenceDate:"")+". Model estimate, not a live market price or observed trade.",impact:neutral},
 ];
}

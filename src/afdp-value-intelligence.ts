/** Original AFDP projection-based model. No external valuation values are inputs.
 * Market observations, injury and historical performance need licensed provenance
 * before inclusion. Never claim a projection estimate is an observed market price.
 */
export const MODEL_ID="afdp-projection-v2";
type Input={name:string;pos:string;age?:number;proj?:Record<string,number>};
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
export function ageFactor(p:Input,c:ValueContext){if(!c.dynasty||!finite(p.age)||p.age<18||!prime[p.pos])return 1;const [lo,hi]=prime[p.pos];return p.age<lo?1+Math.min(.16,(lo-p.age)*.025):p.age>hi?Math.max(.35,1-(p.age-hi)*.095):1;}
export function rankIndependentValues<T extends Input>(input:T[],c:ValueContext){
 const dedup=new Map<string,T>();for(const p of input){if(!dedup.has(p.name))dedup.set(p.name,p);}
 const grouped=new Map<string,Array<{player:T;points:number;score:number}>>();
 const missing:T[]=[];
 for(const p of dedup.values()){let pts=projectedPoints(p,c);if(pts===null){missing.push(p);continue;}const entries=grouped.get(p.pos)||[];entries.push({player:p,points:pts,score:pts*ageFactor(p,c)});grouped.set(p.pos,entries);}
 const out:Array<T&{tradeVal:number;posRank:number;rank:number;valuationModel:string;valuationStatus:string}>=[];
 for(const [pos,entries] of grouped){entries.sort((a,b)=>b.score-a.score||a.player.name.localeCompare(b.player.name));const top=Math.max(1,entries[0].score);const size=Math.max(2,Math.min(32,c.teams));const slots=pos==="QB"?(c.superflex?2:1):pos==="RB"||pos==="WR"?2:1;const baseline=entries[Math.min(entries.length-1,Math.max(0,size*slots-1))].score;const cap=pos==="QB"&&c.superflex?9800:caps[pos]||2000;
 for(let i=0;i<entries.length;i++){const {player,score}=entries[i];const relative=Math.max(0,Math.min(1,score/top));const scarcity=Math.max(0,(score-baseline)/Math.max(1,top-baseline));const rankDecay=Math.exp(-i/(size*(pos==="TE"?0.7:1.3)));const val=score<=0?0:Math.round(cap*(.50*relative**2+.30*rankDecay+.20*scarcity)*(player.pos==="TE"?1+Math.min(.15,c.tePremium*.08):1));out.push({...player,tradeVal:Math.min(9999,Math.max(0,val)),posRank:i+1,rank:0,valuationModel:MODEL_ID,valuationStatus:"projection estimate"});}
 }
 for(const p of missing)out.push({...p,tradeVal:0,posRank:0,rank:0,valuationModel:MODEL_ID,valuationStatus:"unavailable"});
 out.sort((a,b)=>b.tradeVal-a.tradeVal||a.name.localeCompare(b.name));return out.map((p,i)=>({...p,rank:i+1}));
}

/** Explain only inputs that actually participate in the independent estimate. */
export function explainIndependentValue(p:Input&{posRank?:number;valuationStatus?:string},c:ValueContext){
 const neutral="neutral" as const,positive="positive" as const,negative="negative" as const;
 const points=projectedPoints(p,c);
 if(points===null||p.valuationStatus==="unavailable")return [{label:"Missing projection",detail:"No estimate is available without a usable projection.",impact:neutral}];
 const age=ageFactor(p,c);
 return [
  {label:"Scoring-adjusted projection",detail:points.toFixed(1)+" projected fantasy points from the bundled projection data.",impact:neutral},
  {label:"Position and scarcity",detail:(p.posRank?"Rank "+p.posRank+" at "+p.pos+". ":"")+c.teams+"-team league; the model compares players to their positional baseline.",impact:neutral},
  {label:"Age trajectory",detail:c.dynasty?"Age factor "+age.toFixed(2)+"×.":"Age adjustment disabled in redraft.",impact:age>1?positive:age<1?negative:neutral},
  ...(p.pos==="QB"&&c.superflex?[{label:"Superflex",detail:"Two-QB scarcity and a higher positional value cap.",impact:positive}]:[]),
  ...(p.pos==="TE"&&c.tePremium>0?[{label:"TE premium",detail:"Additional reception scoring and a higher positional cap multiplier.",impact:positive}]:[]),
  {label:"Evidence",detail:"Projection estimate, not a live market price or verified current-season valuation.",impact:neutral},
 ];
}

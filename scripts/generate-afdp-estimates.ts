/**
 * AFDP v2 candidate values — offline/audit only.
 * Does not write legacy value-history tables or claim current market prices.
 * A versioned snapshot migration plus current authorized projections is required
 * before these values may be persisted as a new historical series.
 */
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {rankIndependentValues,MODEL_ID} from "../src/afdp-value-intelligence";
import {VALUES_UPDATED_AT} from "../src/logic";
const source=readFileSync(new URL("../afdp.tsx",import.meta.url),"utf8");
const marker=source.indexOf("const PLAYERS=[");
if(marker<0)throw Error("Missing player dataset");
const begin=source.indexOf("[",marker);let end=begin,depth=0;
for(;end<source.length;end++){if(source[end]==="[")depth++;else if(source[end]==="]"&&--depth===0)break;}
const players=new Function("return "+source.slice(begin,end+1))();
const contexts=[{dynasty:true,superflex:false,ppr:1,tePremium:0,teams:12,idp:false},{dynasty:true,superflex:true,ppr:1,tePremium:0,teams:12,idp:false},{dynasty:false,superflex:false,ppr:1,tePremium:0,teams:12,idp:false}];
const results=contexts.map(context=>({context,values:rankIndependentValues(players,context).map(({name,pos,rank,posRank,tradeVal,valuationStatus})=>({name,pos,rank,posRank,tradeVal,valuationStatus}))}));
const artifact={model:MODEL_ID,sourceDataDate:VALUES_UPDATED_AT,generatedAt:new Date().toISOString(),source:"Bundled AFDP projections (not verified current)",publishable:false,results};
mkdirSync(new URL("./output/",import.meta.url),{recursive:true});
writeFileSync(new URL("./output/afdp-v2-candidate.json",import.meta.url),JSON.stringify(artifact,null,2));
console.log(JSON.stringify({model:MODEL_ID,sourceDataDate:VALUES_UPDATED_AT,contexts:results.map(r=>({context:r.context,count:r.values.length,unavailable:r.values.filter(v=>v.valuationStatus==="unavailable").length}))},null,2));

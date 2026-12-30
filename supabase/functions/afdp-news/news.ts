import { easternTimestamp } from "../afdp-vegas/sportsdataio.ts";
export type NewsHeadline={id:string;title:string;source:string;url:string;updatedAt:string;categories:string[]};
export function normalizeNews(input:unknown,now=Date.now()):NewsHeadline[]{
 if(!Array.isArray(input))throw new Error("Invalid news response");
 const byId=new Map<string,NewsHeadline>();
 for(const row of input){
  if(!row||typeof row!=="object")continue;
  const id=typeof row.NewsID==="number"&&Number.isSafeInteger(row.NewsID)?String(row.NewsID):null;
  const title=typeof row.Title==="string"?row.Title.trim():"";
  const source=typeof row.Source==="string"?row.Source.trim():"";
  const ms=easternTimestamp(row.Updated);
  if(!id||!title||title.length>350||!source||source.length>100||ms===null||ms>now||now-ms>14*86400000)continue;
  let url:URL;try{url=new URL(row.Url)}catch{continue}
  if(url.protocol!=="https:"||url.username||url.password)continue;
  const categories=typeof row.Categories==="string"?row.Categories.split(",").map((s:string)=>s.trim()).filter(Boolean).slice(0,10):[];
  const item={id,title,source,url:url.href,updatedAt:new Date(ms).toISOString(),categories};
  if(!byId.has(id)||byId.get(id)!.updatedAt<item.updatedAt)byId.set(id,item);
 }
 return [...byId.values()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,100);
}

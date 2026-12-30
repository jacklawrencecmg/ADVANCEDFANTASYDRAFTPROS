import React from "react";
import {render,screen,fireEvent,waitFor,cleanup} from "@testing-library/react";
import {vi,afterEach} from "vitest";
import {VegasLive} from "./vegas-live";
export {screen,fireEvent,waitFor};
const future=new Date(Date.now()+86400000).toISOString(),past="2026-12-20T20:00:00Z";
export const ev=[{id:"event-a",away:"Away A",home:"Home A",startsAt:future},{id:"event-b",away:"Away B",home:"Home B",startsAt:future}];
export const quote=(eventId:string,player:string,market="player_pass_yds")=>({eventId,home:"Home A",away:"Away A",startsAt:future,book:"Book A",bookKey:"a",market,outcome:"Over",player,point:225.5,price:-110,updatedAt:"2026-12-29T20:00:00Z"});
export const archivedSpreads={...quote("old-a","", "spreads"),startsAt:past,outcome:"Home A",point:-3};
export const archivedTotal={...archivedSpreads,market:"totals",outcome:"Over",point:45.5};
export const history={mode:"history",status:"available",fetchedAt:past,reason:"Only captured snapshots are shown",archive:[{nfl_season:2026,nfl_week:17,home_team:"Newest Home",away_team:"Newest Away",home_spread:-3,total:45,created_at:past},{nfl_season:2026,nfl_week:7,home_team:"Old Home",away_team:"Old Away",home_spread:4,total:42,created_at:past}],snapshots:[{id:"prop-recent",mode:"props",fetchedAt:past,quotes:[{...quote("old-a","Archive Player A"),startsAt:past}]},{id:"prop-old",mode:"props",fetchedAt:"2026-10-01T20:00:00Z",quotes:[{...quote("old-b","Archive Player B"),startsAt:"2026-10-01T20:00:00Z"}]},{id:"game-archive",mode:"lines",fetchedAt:past,quotes:[archivedSpreads,archivedTotal]}],scores:[{eventId:"old-a",home:"Home A",away:"Away A",homeScore:30,awayScore:20,startsAt:past}]};
export function mount(mode:string,overrides:any={}){
 const f=vi.fn(async(url:any,init:any)=>{
 const body=JSON.parse(init.body);
 if(String(url).endsWith("fetch-grade-props"))return {ok:true,json:async()=>({props:[{id:"p1",player_name:"Stored Player",market_key:"Pass Yds",line:210}],results:[{prop_id:"p1",grade:"over",actual_value:240}]})} as any;
 const result=body.mode==="events"?{mode:"events",events:ev}:body.mode==="history"?history:body.mode==="props"?{mode:"props",status:"available",quotes:[quote(body.eventId,body.eventId==="event-a"?"Player A":"Player B"),quote(body.eventId,"Receiver","player_reception_yds")]}:{mode:body.mode,status:"unavailable",quotes:[],reason:"Provider does not advertise this market."};
 const data=overrides[body.mode]??result;return {ok:true,json:async()=>data} as any;
 });
 vi.stubGlobal("fetch",f);render(React.createElement(VegasLive,{mode,token:"test-auth",edgeUrl:"https://example.test",theme:{bgCard:"#fff",bgInput:"#eee",border:"#ccc",text:"#000",textSub:"#555"}}));return f;
}
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
export async function openPriorProps(){await screen.findByText("Player A · Over");fireEvent.click(screen.getByRole("button",{name:"Prior props"}));await screen.findByText("Archive Player A · Over");}

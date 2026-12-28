/** Pure, testable calculations used by the public fantasy tools. */
type ProjectionPlayer = { name: string; pos: string; proj?: Record<string, number>; tradeVal?: number; note?: string };
type WeeklyProjection = { ppr?: number; half?: number; std?: number };
type WeeklyData = { map?: Record<string, WeeklyProjection>; week?: number; season?: string; ts?: number };

export function matchupInputs(players: ProjectionPlayer[], scoring: string, ids: Record<string,string>, live?: WeeklyData | null, now=Date.now()) {
  const weeklyKey = scoring === "Half" ? "half" : scoring === "Standard" ? "std" : "ppr";
  const valid = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
  const fresh = !!(live?.map && live.ts != null && now >= live.ts && now-live.ts < 86400000 && live.week && live.season);
  const weekly = players.map(p => live?.map?.[ids[p.name]]?.[weeklyKey]);
  if (fresh && weekly.every(valid)) return { points: weekly as number[], source: `Week ${live!.week} · ${live!.season} weekly projections`, missing: [] as string[] };
  const season = players.map(p => p.proj?.[scoring]);
  const missing = players.filter((_,i) => !valid(season[i])).map(p => p.name);
  return { points: missing.length ? [] : season.map(v => v! / 17), source: "Estimated per-game average (season projection ÷ 17); not a current-week forecast", missing };
}

export function simulateMatchup(a: number[], b: number[], random = Math.random, simulations=1000) {
  const sum = (v: number[]) => v.reduce((s,p) => s+p,0);
  const projA = sum(a), projB = sum(b);
  let winsA=0;
  for (let i=0;i<simulations;i++) {
    const sample = (v: number[]) => sum(v.map(p => p*(0.7+random()*0.6)));
    const sa=sample(a), sb=sample(b);
    winsA += sa>sb ? 1 : sa===sb ? 0.5 : 0;
  }
  const winPctA=Math.round(winsA/simulations*100);
  const round=(n:number)=>Math.round(n*10)/10;
  return {projA,projB,spread:projA-projB,winPctA,winPctB:100-winPctA,floorA:round(projA*.7),ceilA:round(projA*1.3),floorB:round(projB*.7),ceilB:round(projB*1.3)};
}

export function keeperRecommendations<T extends {pos:string;tradeVal?:number;name:string}>(players:T[], limit:number, cost:number) {
  const count=Number.isFinite(limit)?Math.min(10,Math.max(1,Math.trunc(limit))):1;
  const unit=Number.isFinite(cost)?Math.max(0,cost):0;
  const rows=players.filter(p=>p.pos!=="K"&&p.pos!=="DST"&&Number.isFinite(p.tradeVal)&&p.tradeVal! > unit)
    .sort((a,b)=>b.tradeVal!-a.tradeVal!||a.name.localeCompare(b.name)).slice(0,count)
    .map(player=>({player,cost:unit,net:player.tradeVal!-unit}));
  return {rows,totalValue:rows.reduce((n,r)=>n+r.player.tradeVal!,0),totalCost:rows.reduce((n,r)=>n+r.cost,0)};
}

export function eligibleRookies<T extends ProjectionPlayer>(players:T[], idp:boolean) {
  const positions=["QB","RB","WR","TE",...(idp?["DL","LB","DB"]:[])];
  return players.filter(p=>positions.includes(p.pos)&&/2026\s+(?:pick\s+|#)\d+/i.test(p.note||""))
    .sort((a,b)=>(b.tradeVal||0)-(a.tradeVal||0));
}

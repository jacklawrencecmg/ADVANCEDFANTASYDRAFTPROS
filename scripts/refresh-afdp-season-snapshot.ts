import {writeFileSync,existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fetchSleeperSeasonData} from '../src/sleeper-weekly-data';
import {providerJson} from '../src/league-import';
import {buildSeasonSnapshot} from '../src/season-evidence-builder';
const base=process.env.VITE_AUTHORIZED_SLEEPER_API_BASE||'https://api.sleeper.app/v1';
const [projection,actual,directory]=await Promise.all([
  fetchSleeperSeasonData(base,'projections'),fetchSleeperSeasonData(base,'stats'),providerJson(base,'/players/nfl')
]);
if(projection.season!==actual.season)throw Error('Season changed during provider requests.');
const snapshot=buildSeasonSnapshot(projection.season,new Date().toISOString(),projection.data,actual.data,directory);
const path=resolve(process.argv[2]||'src/afdp-season-evidence.json');
// Reject a sudden same-season collapse in source coverage. Previous production
// deployment remains intact when a scheduled refresh fails this gate.
if(existsSync(path)){
  const previous=JSON.parse(readFileSync(path,'utf8'));
  if(previous.season===snapshot.season&&Array.isArray(previous.rows)){
    for(const kind of ['projection','actual'] as const){
      const before=previous.rows.filter((r:any)=>r[kind]).length;
      const after=snapshot.rows.filter(r=>r[kind]).length;
      if(before>0&&after<Math.ceil(before*.7))throw Error("Provider "+kind+" coverage fell below 70% of the last validated snapshot.");
    }
  }
}
writeFileSync(path,JSON.stringify(snapshot)+'\n');
console.log(JSON.stringify({season:snapshot.season,retrievedAt:snapshot.retrievedAt,players:snapshot.rows.length,projections:snapshot.rows.filter(r=>r.projection).length,actuals:snapshot.rows.filter(r=>r.actual).length}));

/**
 * Player Comparison Pages
 * Head-to-head player matchup analysis for trade decision making
 */

export interface PlayerForComparison {
  name: string;
  pos: string;
  team: string;
  age: number;
  tradeVal: number;
  rank: number;
  slug: string;
}

export function generatePlayerComparisonHtml(
  player1: PlayerForComparison,
  player2: PlayerForComparison,
  appScripts: string,
  appPreloads: string,
  darkModeScript: string
): string {
  const valueDiff = Math.abs(player1.tradeVal - player2.tradeVal);
  const valueDiffPct = ((valueDiff / Math.max(player1.tradeVal, player2.tradeVal)) * 100).toFixed(1);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${player1.name} vs ${player2.name} | Dynasty Trade Comparison | Fantasy Draft Pros</title>
  <meta name="description" content="Head-to-head comparison of ${player1.name} and ${player2.name}. Compare dynasty values and trading guidance.">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="https://fantasydraftpros.com/compare/${player1.slug}/${player2.slug}/">
  ${appPreloads}
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #0f0f15; color: #e0e0e0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.6; }
    .container { max-width: 1000px; margin: 0 auto; padding: 20px; }
    h1 { font-size: 28px; font-weight: 800; margin-bottom: 8px; color: #fff; }
    .comparison-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 32px; }
    .player-card { background: #1a1a24; border: 1px solid #333; border-radius: 12px; padding: 20px; }
    .player-card h2 { font-size: 20px; color: #7c4dff; margin-bottom: 12px; font-weight: 700; }
    .section { background: #1a1a24; border: 1px solid #333; border-radius: 12px; padding: 20px; margin-bottom: 32px; }
    .section h2 { font-size: 18px; color: #7c4dff; margin-bottom: 16px; font-weight: 700; }
    .section p { font-size: 13px; color: #9b96b8; line-height: 1.8; margin-bottom: 12px; }
    a { color: #7c4dff; text-decoration: none; }
  </style>
</head>
<body>
  <div class="container">
    <h1>${player1.name} vs ${player2.name}</h1>
    <div class="comparison-grid">
      <div class="player-card">
        <h2>${player1.name}</h2>
        <p><strong>Position:</strong> ${player1.pos}</p>
        <p><strong>Age:</strong> ${player1.age} | <strong>Rank:</strong> #${player1.rank}</p>
        <p><strong>Value:</strong> <span style="color:#7c4dff;font-weight:700">${player1.tradeVal.toLocaleString()}</span></p>
      </div>
      <div class="player-card">
        <h2>${player2.name}</h2>
        <p><strong>Position:</strong> ${player2.pos}</p>
        <p><strong>Age:</strong> ${player2.age} | <strong>Rank:</strong> #${player2.rank}</p>
        <p><strong>Value:</strong> <span style="color:#7c4dff;font-weight:700">${player2.tradeVal.toLocaleString()}</span></p>
      </div>
    </div>
    <div class="section">
      <h2>Comparison</h2>
      <p>Value difference: ${valueDiffPct}%. Use our <a href="https://fantasydraftpros.com/dynasty-trade-calculator/">trade calculator</a> to evaluate fair trade scenarios.</p>
    </div>
  </div>
  ${darkModeScript}
  ${appScripts}
</body>
</html>`;
}

/** Static position comparison index using the same canonical ranked players as the app. */
export function generatePlayerComparisonPageHtml(
  players: PlayerForComparison[],
  position: string,
  valuesDate: string
): string {
  const escape = (value: unknown) => String(value).replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[c] || c));
  const pos = position.toUpperCase();
  if (!['QB','RB','WR','TE','DL','LB','DB'].includes(pos)) throw new Error('Unsupported comparison position');
  const eligible = players.filter(p => p.pos === pos && Number.isFinite(p.tradeVal) && p.tradeVal > 0 && p.slug)
    .sort((a,b) => b.tradeVal-a.tradeVal || a.name.localeCompare(b.name)).slice(0,50);
  const title = pos + ' Dynasty Player Comparisons | Fantasy Draft Pros';
  const rows = eligible.map((p,i) =>
    '<tr><td>'+ (i+1) +'</td><td><a href="/players/'+encodeURIComponent(p.slug)+'/">'+escape(p.name)+'</a></td><td>'+escape(p.team)+'</td><td>'+p.tradeVal.toLocaleString('en-US')+'</td></tr>'
  ).join('');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+'</title><meta name="description" content="Compare dynasty player values for '+pos+' in standard scoring on Fantasy Draft Pros."><meta name="robots" content="index, follow"><link rel="canonical" href="https://fantasydraftpros.com/comparisons/'+pos.toLowerCase()+'/"><style>:root{color-scheme:dark;--surface:#151e2c;--border:#29374a;--accent-primary-light:#93c5fd;--page:#0b1018;--text:#fff} @media(prefers-color-scheme:light){:root{color-scheme:light;--surface:#fff;--border:#dce3ec;--accent-primary-light:#1e40af;--page:#f5f7fa;--text:#101827}} *{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--text);font:15px/1.6 system-ui,sans-serif}main{max-width:900px;margin:auto;padding:24px}table{width:100%;border-collapse:collapse;background:var(--surface)}td,th{text-align:left;padding:10px;border-bottom:1px solid var(--border)}a{color:var(--accent-primary-light)}.table-wrap{overflow-x:auto}</style></head><body><main><a href="/">Fantasy Draft Pros</a><h1>'+pos+' Dynasty Player Comparisons</h1><p>Standard dynasty values as of '+escape(valuesDate)+'. Values are estimates, not live statistics.</p><p><a href="/#trade">Analyze a trade</a> or choose a player to review their profile.</p><div class="table-wrap"><table><caption>'+pos+' valuation comparison</caption><thead><tr><th scope="col">Position rank</th><th scope="col">Player</th><th scope="col">Team</th><th scope="col">AFDP value</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+(eligible.length?'':'<p>No eligible values are available for this position.</p>')+'</main></body></html>';
}

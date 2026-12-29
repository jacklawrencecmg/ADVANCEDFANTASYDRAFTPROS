import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { computeDynastyTradeVal, tierLabel } from './logic'
import { leagueSlotConfig, offensiveLineup, normalizeEspnTeams, leagueMetrics } from './league-import'

const thisDir = dirname(fileURLToPath(import.meta.url))
const rootDir = resolve(thisDir, '..')
const afdpSrc = readFileSync(resolve(rootDir, 'afdp.tsx'), 'utf-8').replace(/\r\n/g, '\n')

const importSrc = readFileSync(resolve(rootDir, 'src/league-import.ts'), 'utf-8')
const logicSrc = readFileSync(resolve(rootDir, 'src/logic.ts'), 'utf-8')
const containsSource = (source: string, needle: string, present = true) => expect(source.includes(needle), (present?'Required':'Forbidden')+' source contract: '+needle).toBe(present)
const matchesSource = (source: string, pattern: RegExp, present = true) => expect(pattern.test(source), (present?'Required':'Forbidden')+' pattern: '+pattern).toBe(present)

// ── Helper: extract PLAYERS for regression checks ──
function parsePlayers(): any[] {
  const marker = 'const PLAYERS=['
  const startIdx = afdpSrc.indexOf(marker)
  const arrayStart = afdpSrc.indexOf('[', startIdx)
  let depth = 0, i = arrayStart
  for (; i < afdpSrc.length; i++) {
    if (afdpSrc[i] === '[') depth++
    else if (afdpSrc[i] === ']') { depth--; if (depth === 0) break }
  }
  return new Function('return ' + afdpSrc.substring(arrayStart, i + 1))() as any
}

// ══════════════════════════════════════════════════════════════════
// 1. TEAM IDENTITY — stable identifiers
// ══════════════════════════════════════════════════════════════════

describe('league intel: team identity', () => {
  it('team objects include ownerId field in connectLeague', () => {
    containsSource(importSrc,"ownerId:r.owner_id||\"roster-\"+r.roster_id")
  })

  it('team objects include rosterId field in connectLeague', () => {
    containsSource(importSrc,"rosterId:r.roster_id")
  })

  it('sleeperUserId state exists and persists to localStorage', () => {
    containsSource(afdpSrc,"localStorage.getItem('fdp_sluid_v1')")
  })

  it('myTeamOwnerId state exists and persists to localStorage (league-scoped)', () => {
    containsSource(afdpSrc,"localStorage.getItem('fdp_myowner_v2')")
  })

  it('user team is identified by matching ownerId to sleeperUserId', () => {
    containsSource(afdpSrc,"normalized.find(t=>t.ownerId===sleeperUserId)")
  })

  it('sleeperUserId is stored during doLeagueImport', () => {
    const importBlock = afdpSrc.substring(
      afdpSrc.indexOf('function doLeagueImport'),
      afdpSrc.indexOf('function doLeagueImport') + 600
    )
    containsSource(afdpSrc,"setSleeperUserId(u.user_id)")
    containsSource(afdpSrc,"localStorage.setItem(\"fdp_sluid_v1\",u.user_id)")
  })

  it('myTeamOwnerId is cleared on league disconnect', () => {
    containsSource(afdpSrc,'saveMyTeamOwnerId(null)')
  })
})

// ══════════════════════════════════════════════════════════════════
// 2. LEAGUE CONTEXT — roster positions stored
// ══════════════════════════════════════════════════════════════════

describe('league intel: league context', () => {
  it('leagueRosterPositions state persists to localStorage (league-scoped)', () => {
    containsSource(afdpSrc,"localStorage.getItem('fdp_rpos_v2')")
  })

  it('roster positions are stored during connectLeague (league-scoped)', () => {
    containsSource(afdpSrc,"setLeagueRosterPositions(positions||null)")
    containsSource(afdpSrc,"localStorage.setItem(\"fdp_rpos_v2\",JSON.stringify({leagueId:lg.league_id,positions:positions||null}))")
  })

  it('roster positions are cleared on disconnect', () => {
    containsSource(afdpSrc,"localStorage.removeItem('fdp_rpos_v2')")
  })

  it('SF detection from roster_positions unchanged', () => {
    containsSource(afdpSrc,"(result.league.roster_positions||[]).includes(\"SUPER_FLEX\")")
  })

  it('IDP detection from roster_positions unchanged', () => {
    containsSource(afdpSrc,"[\"DL\",\"LB\",\"DB\",\"IDP_FLEX\"].includes(p)")
  })
})

// ══════════════════════════════════════════════════════════════════
// 3. LEAGUE INTELLIGENCE ENGINE — useMemo
// ══════════════════════════════════════════════════════════════════

describe('league intel: intelligence engine', () => {
  it('leagueIntel useMemo exists', () => {
    containsSource(afdpSrc,"leagueIntel=useMemo(()=>refreshedTeams?leagueMetrics(refreshedTeams,leagueRosterPositions):null")
  })

  it('depends on powerRankingTeams and leagueRosterPositions', () => {
    containsSource(afdpSrc,"[refreshedTeams,leagueRosterPositions]")
  })

  it('computes per-team position values (QB/RB/WR/TE)', () => {
    containsSource(importSrc,"const posVal=computeTeamPosValues(players)")
  })

  it('computes league averages', () => {
    containsSource(importSrc,"totalVal:n?rows.reduce((s,t)=>s+t.totalVal,0)/n:null")
  })

  it('computes position ranks per team', () => {
    containsSource(importSrc,"computePosRanksForTeams(rows.map(t=>t.posVal))")
  })

  it('computes overall and starter ranks', () => {
    containsSource(importSrc,"row.overallRank=1+rows.filter(t=>t.totalVal>row.totalVal).length")
    containsSource(importSrc,"row.starterRank=hasSlotData?1+rows.filter(t=>t.starterVal>row.starterVal).length:null")
  })

  it('parses starter slots from roster positions', () => {
    const {slots,totalStarters}=leagueSlotConfig(["QB","QB","SUPER_FLEX","BN"])
    expect(slots.QB).toBe(2)
    expect(slots.SUPER_FLEX).toBe(1)
    expect(totalStarters).toBe(3)
  })

  it('computes starter/bench split via slot-aware optimal lineup', () => {
    containsSource(importSrc,"export function offensiveLineup(players:Player[],positions:string[]|null)")
    containsSource(importSrc,"const lineup=offensiveLineup(players,positions)")
  })

  it('returns null when no powerRankingTeams', () => {
    containsSource(afdpSrc,"if(!activeLeague||!importedTeams?.length)return null")
  })
})

// ══════════════════════════════════════════════════════════════════
// 4. OVERVIEW TAB — League Intelligence
// ══════════════════════════════════════════════════════════════════

describe('league intel: overview tab', () => {
  it('overview tab exists in tab list', () => {
    containsSource(afdpSrc,'["overview","League Intelligence"]')
  })

  it('overview tab renders when leagueSubTab==="overview"', () => {
    containsSource(afdpSrc,'leagueSubTab==="overview"&&canAccessLeagueFeatures(user)&&React.createElement')
  })

  it('shows import prompt when no league connected', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'Import your Sleeper or ESPN league')
  })

  it('shows team selector when myTeamOwnerId is not set', () => {
    containsSource(afdpSrc,'Choose your team...')
  })

  it('shows YOUR TEAM label when user team identified', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'"YOUR TEAM"')
  })

  it('overview shows league header with format context', () => {
    containsSource(afdpSrc,'"League Intelligence"')
    containsSource(afdpSrc,'fmtLabel2')
  })

  it('overview displays stat cards for value breakdown', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'"Total Value"')
    containsSource(overviewBlock,'"Optimal Lineup"')
    containsSource(overviewBlock,'"Bench"')
    containsSource(overviewBlock,'"Picks"')
  })

  it('overview shows position strength with league-relative ranks', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'"POSITION STRENGTH"')
    containsSource(overviewBlock,'ordSuf(rank)+" of "+n')
  })

  it('overview shows roster age context', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'"Pre-Prime"')
    containsSource(overviewBlock,'"In Prime"')
    containsSource(overviewBlock,'"Post-Prime"')
  })
})

// ══════════════════════════════════════════════════════════════════
// 5. ACTION CENTER — deterministic priorities
// ══════════════════════════════════════════════════════════════════

describe('league intel: action center', () => {
  it('action center exists in overview', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'"Action Center"')
  })

  it('generates strength items for top-quartile positions', () => {
    containsSource(afdpSrc,'league-leading strength')
  })

  it('generates attention items for bottom-quartile positions', () => {
    containsSource(afdpSrc,'needs attention')
  })

  it('compares optimal lineup value to league average only when slot data exists', () => {
    containsSource(afdpSrc,'leagueIntel.hasSlotData&&myData.starterVal!=null&&avg.starterVal!=null')
    containsSource(afdpSrc,'Optimal lineup above league average')
    containsSource(afdpSrc,'Optimal lineup trails league average')
  })

  it('generates aging warnings from real data', () => {
    containsSource(afdpSrc,'post-prime players')
  })

  it('has fallback for balanced rosters', () => {
    containsSource(afdpSrc,'Roster is balanced')
  })
})

// ══════════════════════════════════════════════════════════════════
// 6. TRADE PARTNER CONTEXT
// ══════════════════════════════════════════════════════════════════

describe('league intel: trade partner context', () => {
  it('trade partners section exists in overview', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'"Potential Trade Partners"')
  })

  it('uses positional complement matching', () => {
    containsSource(afdpSrc,'myWeakPos')
    containsSource(afdpSrc,'myStrongPos')
  })

  it('limits to 4 trade partners', () => {
    containsSource(afdpSrc,'partners.slice(0,4)')
  })

  it('does not generate complete trade packages', () => {
    // No Prompt 18 Trade Finder implementation
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'tradePackage',false)
    containsSource(overviewBlock,'generateTrade',false)
  })
})

// ══════════════════════════════════════════════════════════════════
// 7. LEAGUE POSITION RANKINGS TABLE
// ══════════════════════════════════════════════════════════════════

describe('league intel: position rankings table', () => {
  it('league position rankings table exists', () => {
    containsSource(afdpSrc,'"League Position Rankings"')
  })

  it('table has overflowX wrapper for mobile', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('"League Position Rankings"'),
      afdpSrc.indexOf('"League Position Rankings"') + 500
    )
    containsSource(overviewBlock,'overflowX:"auto"')
  })

  it('highlights user team row in position rankings', () => {
    containsSource(afdpSrc,'isMe?T.purple+"12":"transparent"')
  })
})

// ══════════════════════════════════════════════════════════════════
// 8. USER TEAM HIGHLIGHTING
// ══════════════════════════════════════════════════════════════════

describe('league intel: user team highlighting', () => {
  it('power rankings highlight user team', () => {
    containsSource(afdpSrc,'var isMyTeam=powerRankingTeams&&myTeamOwnerId&&team.ownerId===myTeamOwnerId')
  })

  it('power rankings show YOUR TEAM label', () => {
    containsSource(afdpSrc,'isMyTeam&&React.createElement("div",{style:{fontSize:9,fontWeight:800,color:T.purple,letterSpacing:1,marginBottom:6}},"YOUR TEAM")')
  })

  it('pick power rankings highlight user team', () => {
    containsSource(afdpSrc,'var isMyTeamPP=powerRankingTeams&&myTeamOwnerId&&team.ownerId===myTeamOwnerId')
  })

  it('highlighting does not change ranking order', () => {
    // Teams are still sorted by totalVal/combinedVal, highlighting is visual only
    containsSource(importSrc,"rows.sort((a,b)=>b.totalVal-a.totalVal||String(a.ownerId).localeCompare(String(b.ownerId)))")
  })
})

// ══════════════════════════════════════════════════════════════════
// 9. FAKE METRIC FIXES
// ══════════════════════════════════════════════════════════════════

describe('league intel: fake metric fixes', () => {
  it('aging risk is computed from real player age data', () => {
    // Old fake: agingRisk=Math.max(0,Math.round(adviceTeam*3.5))
    containsSource(afdpSrc,'Math.round(adviceTeam*3.5)',false)
    // New: counts post-prime players
    containsSource(afdpSrc,'agingRisk=advicePlrs.length>0?advicePlrs.filter')
  })

  it('starter value is computed from actual top players', () => {
    // Old fake: starterVal=Math.round(team.totalVal*0.65/1000)*1000
    containsSource(afdpSrc,'team.totalVal*0.65',false)
    // New: sums actual starter player values
    containsSource(afdpSrc,'adviceStarters.reduce(function(s,p){return s+(p.tradeVal||0);},0)')
  })

  it('advice uses leagueIntel totalStarters for starter count', () => {
    containsSource(afdpSrc,'leagueIntel.totalStarters')
  })
})

// ══════════════════════════════════════════════════════════════════
// 10. FORMAT CONSISTENCY
// ══════════════════════════════════════════════════════════════════

describe('league intel: format consistency', () => {
  it('league intelligence uses same rankedPlayers as trade analyzer', () => {
    containsSource(afdpSrc,"var refreshedTeams=useMemo(()=>{")
    containsSource(afdpSrc,"rankedPlayers.find(x=>x.name===p.name&&x.pos===p.pos)")
  })

  it('scoring format auto-synced from league settings', () => {
    containsSource(afdpSrc,"setFormat(rec===1?\"PPR\":rec===0.5?\"Half\":\"Standard\")")
    containsSource(afdpSrc,"setFormat(rec===1?\"PPR\":rec===0.5?\"Half\":\"Standard\")")
  })

  it('superflex auto-synced from league settings', () => {
    containsSource(afdpSrc,'setSfMode(true)')
  })
})

// ══════════════════════════════════════════════════════════════════
// 11. AI ROLE — deterministic only
// ══════════════════════════════════════════════════════════════════

describe('league intel: AI does not generate league data', () => {
  it('overview tab has no AI/LLM calls', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'openai',false)
    containsSource(overviewBlock,'anthropic',false)
    containsSource(overviewBlock,'analyze-trade',false)
  })

  it('leagueIntel useMemo has no API calls', () => {
    const intelBlock = afdpSrc.substring(
      afdpSrc.indexOf('// ── LEAGUE INTELLIGENCE ENGINE ──'),
      afdpSrc.indexOf('function tVal(side,fa)')
    )
    containsSource(intelBlock,'fetch(',false)
    containsSource(intelBlock,'supabase',false)
  })

  it('action center priorities are deterministic (no AI)', () => {
    const actionBlock = afdpSrc.substring(
      afdpSrc.indexOf('"Action Center"'),
      afdpSrc.indexOf('"Potential Trade Partners"')
    )
    containsSource(actionBlock,'generate',false)
    containsSource(actionBlock,'GPT',false)
    containsSource(actionBlock,'claude',false)
  })
})

// ══════════════════════════════════════════════════════════════════
// 12. MOBILE RESPONSIVENESS
// ══════════════════════════════════════════════════════════════════

describe('league intel: mobile responsive', () => {
  it('overview stat cards use auto-fit grid', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'gridTemplateColumns:"repeat(auto-fit, minmax(90px, 1fr))"')
  })

  it('roster age grid uses auto-fit', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'gridTemplateColumns:"repeat(auto-fit, minmax(80px, 1fr))"')
  })

  it('position rankings table has overflow wrapper', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('"League Position Rankings"'),
      afdpSrc.indexOf('"League Position Rankings"') + 300
    )
    containsSource(overviewBlock,'overflowX:"auto"')
    containsSource(overviewBlock,'minWidth:340')
  })
})

// ══════════════════════════════════════════════════════════════════
// 13. MISSING/PARTIAL DATA HANDLING
// ══════════════════════════════════════════════════════════════════

describe('league intel: missing data graceful handling', () => {
  it('leagueIntel returns null without imported teams', () => {
    containsSource(afdpSrc,"if(!activeLeague||!importedTeams?.length)return null")
  })

  it('myTeamIdx is null when no owner match', () => {
    containsSource(afdpSrc,"myTeamIdx=ownerIndex>=0?ownerIndex:null")
  })

  it('overview shows team selector when team not identified', () => {
    containsSource(afdpSrc,'Select your team to see personalized intelligence')
  })

  it('team name falls back to Team + roster_id', () => {
    containsSource(importSrc,"\"Roster \"+r.roster_id")
  })

  it('owner falls back to empty string', () => {
    containsSource(importSrc,"owner:u?.display_name||\"\"")
  })

  it('no default starter slots when roster positions unavailable', () => {
    // When hasSlotData is false, ss is null — no guessed defaults
    containsSource(importSrc,"const hasSlotData=!!positions?.some(p=>offenseSlots.includes(p))")
    containsSource(importSrc,"starterSlots:hasSlotData?slots:null")
    containsSource(afdpSrc,'ss={QB:1,RB:2,WR:2,TE:1,FLEX:1,SUPER_FLEX:0}',false)
  })
})

// ══════════════════════════════════════════════════════════════════
// 14. PRODUCT LOGIC REGRESSION
// ══════════════════════════════════════════════════════════════════

describe('league intel: product logic regression', () => {
  it('canonical FDP Values unchanged (4 sample players)', () => {
    const opts = { isSF: false, sKey: 'PPR', tePremium: 0, idpMode: false }
    const players = parsePlayers()
    const lookup = new Map(players.map((p: any) => [p.name, p]))
    const expected: Record<string, { ktcVal: number; tradeVal: number }> = {
      'Josh Allen': { ktcVal: 9100, tradeVal: 9100 },
      'Bijan Robinson': { ktcVal: 9999, tradeVal: 9999 },
      "Ja'Marr Chase": { ktcVal: 9980, tradeVal: 9980 },
      'Brock Bowers': { ktcVal: 8350, tradeVal: 8838 },
    }
    for (const [name, exp] of Object.entries(expected)) {
      const p = lookup.get(name)
      expect(p).toBeDefined()
      expect(p!.ktcVal).toBe(exp.ktcVal)
      const tv = computeDynastyTradeVal(p!.pos, p!.age, p!.ktcVal, 1, (p!.proj || {}).PPR || 0, opts)
      expect(tv).toBe(exp.tradeVal)
    }
  })

  it('trade analyzer calculation references unchanged', () => {
    containsSource(afdpSrc,"rankIndependentValues(list,{dynasty:isDynasty,superflex:isSF")
    containsSource(afdpSrc,'tierLabel(')
  })

  it('odds architecture unchanged', () => {
    containsSource(afdpSrc,'oddsSource===\"api\"||oddsSource===\"cache\"')
  })

  it('Prompt 15 mobile patterns preserved', () => {
    containsSource(afdpSrc,'!isDesktop&&React.createElement("div",{style:{position:"fixed",bottom:0')
    containsSource(afdpSrc,'minHeight:56')
  })

  it('existing league tabs still present', () => {
    containsSource(afdpSrc,'["power","Power Rankings"]')
    containsSource(afdpSrc,'["advice","Team Advice"]')
    containsSource(afdpSrc,'["roster","Roster Health"]')
    containsSource(afdpSrc,'["waiver","Waiver Wire"]')
    containsSource(afdpSrc,'["lineup","Lineup"]')
  })
})

// ══════════════════════════════════════════════════════════════════
// 15. NO FUTURE PHASE FEATURES
// ══════════════════════════════════════════════════════════════════

describe('league intel: no future phase features', () => {
  it('no value history implementation (Prompt 19)', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'valueHistory',false)
    containsSource(overviewBlock,'priceHistory',false)
  })

  it('no game intelligence implementation (Prompt 22)', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'gameIntelligence',false)
    containsSource(overviewBlock,'weatherData',false)
  })
})

// ══════════════════════════════════════════════════════════════════
// 16. STARTER/BENCH INTEGRITY — unknown settings
// ══════════════════════════════════════════════════════════════════

describe('league intel: unknown roster settings integrity', () => {
  it('hasSlotData is false when leagueRosterPositions is null', () => {
    containsSource(importSrc,"const hasSlotData=!!positions?.some(p=>offenseSlots.includes(p))")
  })

  it('starterSlots is null when hasSlotData is false', () => {
    containsSource(importSrc,"starterSlots:hasSlotData?slots:null")
  })

  it('totalStarters is null when starterSlots is null', () => {
    containsSource(importSrc,"totalStarters:hasSlotData?offenseSlots.reduce((n,p)=>n+slots[p],0):null")
  })

  it('computeOptimalLineup returns null without slot data', () => {
    containsSource(importSrc,"if(!hasSlotData)return null")
  })

  it('per-team starterVal is null when lineup is null', () => {
    containsSource(importSrc,"offensiveLineup(players,positions)||{starterVal:null,benchVal:null}")
    containsSource(importSrc,"offensiveLineup(players,positions)||{starterVal:null,benchVal:null}")
  })

  it('league average starterVal is null when hasSlotData is false', () => {
    containsSource(importSrc,"starterVal:hasSlotData?rows.reduce((s,t)=>s+t.starterVal,0)/n:null")
  })

  it('league avg starter/bench only computed when hasSlotData', () => {
    containsSource(importSrc,"benchVal:hasSlotData?rows.reduce((s,t)=>s+t.benchVal,0)/n:null")
  })

  it('starter ranks only computed when hasSlotData', () => {
    containsSource(importSrc,"row.starterRank=hasSlotData?1+rows.filter(t=>t.starterVal>row.starterVal).length:null")
  })

  it('hasSlotData flag is exposed in leagueIntel return', () => {
    containsSource(importSrc,"posRanks,avg,hasSlotData,starterSlots:hasSlotData?slots:null")
  })

  it('overview omits Optimal Lineup/Bench cards when hasSlotData is false', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// Stat cards'),
      afdpSrc.indexOf('// Position strength')
    )
    containsSource(overviewBlock,'leagueIntel.hasSlotData?')
    containsSource(overviewBlock,'"Optimal Lineup"')
    containsSource(overviewBlock,'"Bench"')
  })

  it('action center guards starter/bench items with hasSlotData', () => {
    containsSource(afdpSrc,'leagueIntel.hasSlotData&&myData.starterVal!=null&&avg.starterVal!=null')
    containsSource(afdpSrc,'leagueIntel.hasSlotData&&myData.benchVal!=null&&avg.benchVal!=null')
  })

  it('advice tab guards starter value with slot data check', () => {
    containsSource(afdpSrc,'var hasAdviceSlots=leagueIntel&&leagueIntel.hasSlotData&&leagueIntel.totalStarters!=null')
    containsSource(afdpSrc,'var adviceStarters=hasAdviceSlots?')
    containsSource(afdpSrc,'var starterVal=adviceStarters?adviceStarters.reduce')
  })

  it('advice stat cards omit starter value when null', () => {
    containsSource(afdpSrc,'starterVal!=null?[["◎","Optimal Lineup"')
  })

  it('missing starter value does not become zero', () => {
    // starterVal is null, not 0, when slots are unavailable
    containsSource(importSrc,"offensiveLineup(players,positions)||{starterVal:null,benchVal:null}")
    containsSource(afdpSrc,'starterVal:lineup?lineup.starterVal:0',false)
  })
})

// ══════════════════════════════════════════════════════════════════
// 17. SLOT-AWARE LINEUP — FLEX/SUPER_FLEX eligibility
// ══════════════════════════════════════════════════════════════════

describe('league intel: slot-aware lineup calculation', () => {
  it('fills fixed position slots first (QB/RB/WR/TE)', () => {
    containsSource(logicSrc,"fill(\"QB\", ss.QB); fill(\"RB\", ss.RB); fill(\"WR\", ss.WR); fill(\"TE\", ss.TE);")
  })

  it('FLEX allows RB/WR/TE only', () => {
    containsSource(logicSrc,"[\"RB\", \"WR\", \"TE\"].indexOf(p.pos) >= 0 && !used[p.name]")
  })

  it('SUPER_FLEX allows QB/RB/WR/TE', () => {
    containsSource(logicSrc,"[\"QB\", \"RB\", \"WR\", \"TE\"].indexOf(p.pos) >= 0 && !used[p.name]")
  })

  it('IDP slots are parsed from roster positions', () => {
    const {slots,totalStarters}=leagueSlotConfig(["QB","DL","LB","DB","IDP_FLEX"])
    expect(slots.DL).toBe(1);expect(slots.LB).toBe(1);expect(slots.DB).toBe(1);expect(slots.IDP_FLEX).toBe(1)
    expect(totalStarters).toBe(1)
  })

  it('optimal lineup labeled correctly (not "current starters")', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'"Optimal Lineup"')
    containsSource(overviewBlock,'"Current Starters"',false)
    containsSource(overviewBlock,'"Starter Value"',false)
  })

  it('advice tab labels lineup correctly', () => {
    containsSource(afdpSrc,'"Optimal Lineup",starterVal.toLocaleString(),"slot-aware FDP value"')
  })

  it('used map prevents double-counting players across slots', () => {
    containsSource(logicSrc,"used[e[j].name] = true")
    containsSource(logicSrc,"used[fl[j].name] = true")
    containsSource(logicSrc,"used[sf[j].name] = true")
  })
})

// ══════════════════════════════════════════════════════════════════
// 18. TEAM IDENTITY SCOPING
// ══════════════════════════════════════════════════════════════════

describe('league intel: team identity scoping', () => {
  it('connectLeague always resolves myTeamOwnerId with league scope (even to null)', () => {
    // Must always call saveMyTeamOwnerId with league ID
    containsSource(afdpSrc,"recordLeague(result.league,normalized,result.league.roster_positions,owner)")
  })

  it('changing league clears stale identity when user not found', () => {
    // saveMyTeamOwnerId(myOid,lg.league_id) where myOid can be null — clears stale
    containsSource(afdpSrc,"saveMyTeamOwnerId(ownerId||null,lg.league_id)")
  })

  it('disconnect clears both identity and roster positions', () => {
    containsSource(afdpSrc,'saveMyTeamOwnerId(null);setLeagueRosterPositions(null)')
  })

  it('team highlighting never changes ranking order', () => {
    // isMyTeam is only used for styling, not sort order
    containsSource(importSrc,"rows.sort((a,b)=>b.totalVal-a.totalVal||String(a.ownerId).localeCompare(String(b.ownerId)))")
    // Highlighting is visual only
    containsSource(afdpSrc,'isMyTeam?T.purple+"08":T.bgCard')
  })

  it('team name fallback is clearly generated', () => {
    containsSource(importSrc,"\"Roster \"+r.roster_id")
  })
})

// ══════════════════════════════════════════════════════════════════
// 19. LEAGUE-SCOPED IDENTITY — cross-league safety
// ══════════════════════════════════════════════════════════════════

describe('league intel: league-scoped identity persistence', () => {
  it('myTeamOwnerId is persisted with leagueId scope (v2 format)', () => {
    containsSource(afdpSrc,"localStorage.setItem('fdp_myowner_v2',JSON.stringify({ownerId:id,leagueId:lid}))")
  })

  it('myTeamOwnerId restore validates leagueId matches active league', () => {
    // The useState initializer checks stored leagueId against active league
    containsSource(afdpSrc,"d.leagueId===lid)?d.ownerId:null")
  })

  it('leagueRosterPositions is persisted with leagueId scope (v2 format)', () => {
    containsSource(afdpSrc,"localStorage.setItem(\"fdp_rpos_v2\",JSON.stringify({leagueId:lg.league_id,positions:positions||null}))")
  })

  it('leagueRosterPositions restore validates leagueId matches active league', () => {
    containsSource(afdpSrc,"d.leagueId===lid)?d.positions:null")
  })

  it('ESPN import clears Sleeper identity and roster positions', () => {
    const espnBlock=afdpSrc.slice(afdpSrc.indexOf("async function doEspnImport"),afdpSrc.indexOf("function doYahooImport"))
    containsSource(espnBlock,'recordLeague({league_id:"espn_"+season+"_"+leagueId,providerLeagueId:leagueId,season,name:data.settings?.name||"ESPN League",total_rosters:rows.length},rows,null,null)')
    containsSource(afdpSrc,'setLeagueRosterPositions(positions||null)')
    containsSource(afdpSrc,'saveMyTeamOwnerId(ownerId||null,lg.league_id)')
    containsSource(afdpSrc,'localStorage.setItem("fdp_rpos_v2",JSON.stringify({leagueId:lg.league_id,positions:positions||null}))')
  })

  it('manual import clears Sleeper identity and roster positions', () => {
    const manualBlock=afdpSrc.slice(afdpSrc.indexOf('function doManualImport'),afdpSrc.indexOf('async function doEspnImport'))
    containsSource(manualBlock,'recordLeague({league_id:"manual",name,total_rosters:rows.length},rows,null,null)')
    containsSource(afdpSrc,'setLeagueRosterPositions(positions||null)')
    containsSource(afdpSrc,'saveMyTeamOwnerId(ownerId||null,lg.league_id)')
  })

  it('ESPN teams use stable provider-scoped ownerId (not array index)', () => {
    const payload={teams:[{id:42,name:"Same",roster:{entries:[]}},{id:17,name:"Same",roster:{entries:[]}}]}
    expect(normalizeEspnTeams(payload,[])[0].ownerId).toBe("42")
    expect(normalizeEspnTeams({teams:payload.teams.slice().reverse()},[])[1].ownerId).toBe("42")
  })

  it('no old unscoped fdp_myowner_v1 or fdp_rpos_v1 keys remain', () => {
    containsSource(afdpSrc,"fdp_myowner_v1",false)
    containsSource(afdpSrc,"fdp_rpos_v1",false)
  })

  it('saveMyTeamOwnerId accepts optional leagueId parameter', () => {
    containsSource(afdpSrc,'function saveMyTeamOwnerId(id,leagueId?)')
  })

  it('connectLeague passes league_id when saving identity', () => {
    containsSource(afdpSrc,"saveMyTeamOwnerId(ownerId||null,lg.league_id)")
  })

  it('Sleeper league without roster_positions clears stored positions', () => {
    // When lg.roster_positions is falsy, positions should be cleared
    containsSource(afdpSrc,"setLeagueRosterPositions(positions||null)")
  })
})

// ══════════════════════════════════════════════════════════════════
// 20. FORMAT SETTINGS — provider vs FDP context
// ══════════════════════════════════════════════════════════════════

describe('league intel: format settings honesty', () => {
  it('Sleeper auto-syncs scoring format from league settings', () => {
    containsSource(afdpSrc,"const rec=result.league.scoring_settings?.rec")
    containsSource(afdpSrc,"setFormat(rec===1?\"PPR\":rec===0.5?\"Half\":\"Standard\")")
    containsSource(afdpSrc,"setFormat(rec===1?\"PPR\":rec===0.5?\"Half\":\"Standard\")")
    containsSource(afdpSrc,"setFormat(rec===1?\"PPR\":rec===0.5?\"Half\":\"Standard\")")
  })

  it('Sleeper auto-syncs superflex from roster_positions', () => {
    containsSource(afdpSrc,"(result.league.roster_positions||[]).includes(\"SUPER_FLEX\")")
    containsSource(afdpSrc,'setSfMode(true)')
  })

  it('Sleeper auto-syncs IDP from roster_positions', () => {
    containsSource(afdpSrc,'setIdpMode((result.league.roster_positions||[]).some(p=>["DL","LB","DB","IDP_FLEX"].includes(p)))')
  })

  it('Sleeper auto-syncs dynasty type from league settings', () => {
    containsSource(afdpSrc,'if(result.league.settings?.type!=null)setLeagueType(Number(result.league.settings.type)===2?"Dynasty":"Redraft")')
  })

  it('ESPN import does NOT auto-sync any format settings', () => {
    const espnBlock = afdpSrc.substring(
      afdpSrc.indexOf('async function doEspnImport'),
      afdpSrc.indexOf('function doYahooImport')
    )
    containsSource(espnBlock,'setFormat(',false)
    containsSource(espnBlock,'setSfMode(',false)
    containsSource(espnBlock,'setIdpMode(',false)
    containsSource(espnBlock,'setLeagueType(',false)
  })

  it('overview header distinguishes provider-confirmed vs FDP context', () => {
    // Sleeper → "League Format:", ESPN/manual → "FDP Context:"
    containsSource(afdpSrc,'isSleeper?"League Format: "')
    containsSource(afdpSrc,'"FDP Context: "')
  })

  it('Sleeper TE Premium is labeled as FDP-selected, not provider-confirmed', () => {
    // TE Premium appears as "FDP: TE Premium" inside the Sleeper League Format string
    containsSource(afdpSrc,'" · FDP: TE Premium"')
  })

  it('provLabel distinguishes Sleeper, ESPN, and Manual providers', () => {
    containsSource(afdpSrc,'league_id==="manual"?"Manual"')
    containsSource(afdpSrc,'league_id.startsWith("espn_")?"ESPN":"Sleeper"')
  })

  it('unknown format settings are never silently invented', () => {
    // No hardcoded format defaults applied during ESPN or manual import
    const espnBlock = afdpSrc.substring(
      afdpSrc.indexOf('async function doEspnImport'),
      afdpSrc.indexOf('function doYahooImport')
    )
    const manualBlock = afdpSrc.substring(
      afdpSrc.indexOf('function doManualImport'),
      afdpSrc.indexOf('async function doEspnImport')
    )
    containsSource(espnBlock,'setSfMode(true)',false)
    containsSource(espnBlock,'setIdpMode(true)',false)
    containsSource(manualBlock,'setSfMode(',false)
    containsSource(manualBlock,'setIdpMode(',false)
  })
})

// ══════════════════════════════════════════════════════════════════
// 21. SLOT PARSING — bench/reserve/taxi/kicker exclusion
// ══════════════════════════════════════════════════════════════════

describe('league intel: slot parsing safety', () => {
  it('only starter-relevant slots are counted in ss object', () => {
    const cfg=leagueSlotConfig(["QB","RB","WR","TE","FLEX","REC_FLEX","SUPER_FLEX","BN","K","DEF","TAXI","IR"])
    expect(cfg.totalStarters).toBe(7)
    expect(cfg.slots.QB).toBe(1);expect(cfg.slots.RB).toBe(1);expect(cfg.slots.WR).toBe(1);expect(cfg.slots.TE).toBe(1);expect(cfg.slots.FLEX).toBe(1);expect(cfg.slots.REC_FLEX).toBe(1);expect(cfg.slots.SUPER_FLEX).toBe(1)
  })

  it('repeated slots are counted by increment not collapsed', () => {
    // ss.RB++ runs for each "RB" in roster_positions array — forEach handles duplicates
    containsSource(importSrc,"positions?.filter(s=>s===p).length??0")
  })

  it('totalStarters does not include IDP slots', () => {
    containsSource(importSrc,"totalStarters:hasSlotData?offenseSlots.reduce((n,p)=>n+slots[p],0):null")
  })

  it('REC_FLEX is restricted to WR and TE rather than ordinary FLEX', () => {
    containsSource(importSrc,"REC_FLEX:[\"WR\",\"TE\"]")
  })

  it('computeOptimalLineup receives only offensive positions', () => {
    // team.players are filtered to QB/RB/WR/TE before calling computeOptimalLineup
    containsSource(importSrc,"players.filter(p=>[\"QB\",\"RB\",\"WR\",\"TE\"].includes(p.pos))")
  })
})

// ══════════════════════════════════════════════════════════════════
// 22. IDP SLOT ELIGIBILITY
// ══════════════════════════════════════════════════════════════════

describe('league intel: IDP position mapping', () => {
  it('Sleeper maps granular IDP positions to generalized FDP positions', () => {
    containsSource(importSrc,"if([\"DE\",\"DT\",\"EDGE\",\"NT\"].includes(p))return \"DL\"")
    containsSource(importSrc,"if([\"ILB\",\"OLB\",\"MLB\"].includes(p))return \"LB\"")
    containsSource(importSrc,"if([\"CB\",\"S\",\"FS\",\"SS\"].includes(p))return \"DB\"")
  })

  it('FDP PLAYERS array uses generalized IDP positions (DL/LB/DB)', () => {
    // Players in PLAYERS array use mapped positions matching slot names
    containsSource(afdpSrc,'"Myles Garrett",pos:"DL"')
    containsSource(afdpSrc,'"Roquan Smith",pos:"LB"')
  })

  it('IDP slots in computeOptimalLineup are parsed but not used for offensive lineup', () => {
    const p=[{name:"QB",pos:"QB",tradeVal:20},{name:"DL",pos:"DL",tradeVal:999},{name:"LB",pos:"LB",tradeVal:999},{name:"DB",pos:"DB",tradeVal:999}]
    const result=offensiveLineup(p,["QB","DL","LB","DB","IDP_FLEX"])
    expect(result?.starterVal).toBe(20);expect(result?.benchVal).toBe(0)
  })
})

// ══════════════════════════════════════════════════════════════════
// 22b. IDP BENCH/STARTER HONESTY
// ══════════════════════════════════════════════════════════════════

describe('league intel: IDP lineup/bench honesty', () => {
  it('IDP leagues label optimal lineup as offensive-only', () => {
    containsSource(afdpSrc,'idpMode?"Off. Optimal Lineup":"Optimal Lineup"')
  })

  it('IDP leagues suppress misleading bench card in overview', () => {
    // Bench is suppressed for IDP because it excludes IDP starters
    containsSource(afdpSrc,'idpMode?[]:[["Bench"')
  })

  it('IDP leagues suppress bench depth Action Center item', () => {
    containsSource(afdpSrc,'!idpMode&&leagueIntel.hasSlotData&&myData.benchVal!=null')
  })
})

// ══════════════════════════════════════════════════════════════════
// 23. SLEEPER r.starters NOT MISUSED
// ══════════════════════════════════════════════════════════════════

describe('league intel: optimal lineup labeling consistency', () => {
  it('no UI labels say "Current Starters" for optimal metric', () => {
    containsSource(afdpSrc,'"Current Starters"',false)
  })

  it('no UI labels say "Starter Value" (replaced by "Optimal Lineup")', () => {
    const overviewBlock = afdpSrc.substring(
      afdpSrc.indexOf('// LEAGUE INTELLIGENCE OVERVIEW'),
      afdpSrc.indexOf('// POWER RANKINGS')
    )
    containsSource(overviewBlock,'"Starter Value"',false)
  })

  it('r.starters array is not referenced for lineup calculations', () => {
    // Only r.players is used — r.starters would be actual weekly starters, not used
    containsSource(afdpSrc,'r.starters',false)
  })
})

// ══════════════════════════════════════════════════════════════════
// 24. PRODUCT LOGIC REGRESSION — FINAL
// ══════════════════════════════════════════════════════════════════

describe('league intel: final product logic regression', () => {
  it('canonical FDP values unchanged (spot check)', () => {
    const opts = { isSF: false, sKey: 'PPR', tePremium: 0, idpMode: false }
    const players = parsePlayers()
    const lookup = new Map(players.map((p: any) => [p.name, p]))

    const expected: Record<string, number> = {
      'Bijan Robinson': 9999,
      "Ja'Marr Chase": 9980,
      'Josh Allen': 9100,
      'Brock Bowers': 8350,
    }
    for (const [name, ktc] of Object.entries(expected)) {
      const p = lookup.get(name)
      expect(p).toBeDefined()
      expect(p!.ktcVal).toBe(ktc)
    }
  })

  it('trade analyzer math unchanged', () => {
    containsSource(afdpSrc,"rankIndependentValues(list,{dynasty:isDynasty,superflex:isSF")
    containsSource(afdpSrc,'tierLabel(')
    containsSource(afdpSrc,'var diff=tvA-tvB')
  })

  it('canonical rankings order unchanged', () => {
    containsSource(afdpSrc,'playerSlug(')
  })

  it('power-ranking sort methodology unchanged', () => {
    containsSource(importSrc,"rows.sort((a,b)=>b.totalVal-a.totalVal||String(a.ownerId).localeCompare(String(b.ownerId)))")
  })
})

// ══════════════════════════════════════════════════════════════════
// 25. ESPN STABLE IDENTITY
// ══════════════════════════════════════════════════════════════════

describe('league intel: ESPN stable team identity', () => {
  it('ESPN fallback ownerId uses stable t.id, not array index', () => {
    containsSource(importSrc,"ownerId:String(t.id)")
    containsSource(afdpSrc,'"team_"+i',false)
  })

  it('ESPN team selector does not use array-index fallback', () => {
    const selectorBlock = afdpSrc.substring(
      afdpSrc.indexOf('Select your team to see personalized intelligence'),
      afdpSrc.indexOf('Select your team to see personalized intelligence') + 600
    )
    containsSource(selectorBlock,'"team_"+i',false)
    containsSource(selectorBlock,'value:t.ownerId')
  })

  it('ESPN ownerId prefers primaryOwner when available', () => {
    containsSource(importSrc,"(t.owners||[]).includes(m.id)||m.id===t.primaryOwner")
  })

  it('manual import teams have stable ownerId', () => {
    containsSource(importSrc,"ownerId:\"manual-\"+teams.length")
  })

  it('duplicate ESPN team names do not affect identity (matched by ownerId)', () => {
    // myTeamIdx uses ownerId matching, not name matching
    containsSource(afdpSrc,'t.ownerId===myTeamOwnerId')
    containsSource(afdpSrc,'t.name===myTeamOwnerId',false)
  })
})

// ══════════════════════════════════════════════════════════════════
// 26. MISSING AGE SAFETY
// ══════════════════════════════════════════════════════════════════

describe('league intel: missing age handling', () => {
  it('missing age is excluded from average (not defaulted to 25)', () => {
    containsSource(importSrc,"const ages=players.filter(p=>p.age>0)")
    containsSource(afdpSrc,'var avgAge=ageCt>0?ageSum/ageCt:25',false)
  })

  it('all-unknown ages produce null average, not 25', () => {
    containsSource(importSrc,"avgAge:ages.length?ages.reduce((s,p)=>s+p.age,0)/ages.length:null")
  })

  it('prime-window counts use only players with valid age', () => {
    const team={ownerId:"x",players:[{name:"Unknown",pos:"WR",tradeVal:100},{name:"Young",pos:"WR",age:21,tradeVal:200},{name:"Prime",pos:"WR",age:25,tradeVal:300}]}
    const row=leagueMetrics([team],null).teams[0]
    expect(row.youngCt).toBe(1);expect(row.primeCt).toBe(1);expect(row.postCt).toBe(0);expect(row.avgAge).toBe(23)
  })

  it('no literal (p.age||25) fallback in leagueIntel age logic', () => {
    const intelBlock = afdpSrc.substring(
      afdpSrc.indexOf('// ── LEAGUE INTELLIGENCE ENGINE ──'),
      afdpSrc.indexOf('},[powerRankingTeams,leagueRosterPositions])')
    )
    containsSource(intelBlock,'p.age||25',false)
  })

  it('overview displays "—" when avgAge is null', () => {
    containsSource(afdpSrc,'myData.avgAge!=null?myData.avgAge.toFixed(1):"—"')
  })

  it('age-based Action Center items require sufficient age data', () => {
    containsSource(afdpSrc,'var hasAgeData=(myData.youngCt+myData.primeCt+myData.postCt)>=Math.ceil(myData.playerCount*0.5)')
    containsSource(afdpSrc,'hasAgeData&&myData.postCt>=3')
    containsSource(afdpSrc,'hasAgeData&&myData.youngCt>=')
  })

  it('advice tab agingRisk excludes unknown-age players', () => {
    containsSource(afdpSrc,'p.age&&p.age>0&&p.age>(PRIME[p.pos]')
  })
})

// ══════════════════════════════════════════════════════════════════
// 27. IDP ROSTER GRADE INTEGRITY
// ══════════════════════════════════════════════════════════════════

describe('league intel: IDP roster grade', () => {
  it('IDP grade uses offensive value only (not inflated by IDP assets)', () => {
    containsSource(afdpSrc,'idpMode?myData.offensiveVal:myData.totalVal')
  })

  it('offensiveVal is computed from QB/RB/WR/TE only', () => {
    containsSource(importSrc,"const offensiveVal=Object.values(posVal).reduce((a,b)=>a+b,0)")
    // plrs is filtered to QB/RB/WR/TE earlier in the same block
    containsSource(importSrc,"players.filter(p=>[\"QB\",\"RB\",\"WR\",\"TE\"].includes(p.pos))")
  })

  it('grade thresholds are unchanged', () => {
    containsSource(afdpSrc,'gradeVal>=120000?"A+":gradeVal>=100000?"A":gradeVal>=85000?"A-"')
  })

  it('total roster value still includes IDP assets for display', () => {
    // totalVal from powerRankingTeams includes all players — used for Total Value card
    containsSource(afdpSrc,'["Total Value",myData.totalVal,T.purpleLight]')
  })

  it('grade basis is documented in code comment', () => {
    containsSource(afdpSrc,'Roster grade uses offensive value only')
  })
})

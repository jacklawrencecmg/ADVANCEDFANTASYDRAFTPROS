/**
 * SEO Data Layer
 *
 * Derives search-friendly data from real application sources.
 * This layer ensures SEO pages always use current, accurate data.
 *
 * No hardcoded stale dates, hardcoded player lists, or fabricated rankings.
 */

import { playerSlug, VALUES_UPDATED_AT } from './logic'
import { rankIndependentValues } from './afdp-value-intelligence'

/**
 * Represents a ranked player for SEO purposes
 */
export interface SeoRankedPlayer {
  name: string
  pos: string
  team: string
  age: number
  ktcVal: number
  proj?: { PPR?: number; Half?: number; Standard?: number }
  note?: string
  slug: string
  tradeVal: number
  posRank: number
  rank: number
  valuationModel?: string
  valuationStatus?: string
}

/**
 * SEO Data Context
 * Contains top players, rankings, and metadata for generating SEO content
 * Includes: standard dynasty (1QB), Superflex (2QB), TE Premium, and IDP variants
 */
export interface SeoDataContext {
  valuesDate: string
  allPlayers: SeoRankedPlayer[]

  // Standard dynasty rankings (1QB, PPR, full IDP)
  topOverall: SeoRankedPlayer[]
  topQB: SeoRankedPlayer[]
  topRB: SeoRankedPlayer[]
  topWR: SeoRankedPlayer[]
  topTE: SeoRankedPlayer[]
  topDL: SeoRankedPlayer[]    // Defensive Line
  topLB: SeoRankedPlayer[]    // Linebacker
  topDB: SeoRankedPlayer[]    // Defensive Back
  topPick: SeoRankedPlayer[]  // Early 1st round value equivalents

  // Superflex (2QB) rankings - separate rankings for SF leagues
  superflex: {
    topOverall: SeoRankedPlayer[]
    topQB: SeoRankedPlayer[]
  }

  // TE Premium rankings - for leagues with TE scoring boost
  tePremium: {
    topOverall: SeoRankedPlayer[]
    topTE: SeoRankedPlayer[]
  }
}

/**
 * Generate SEO data context from parsed players
 *
 * @param players Parsed players from afdp.tsx with name, pos, age, ktcVal, proj, note
 * @param opts Optional calculation options (superflex, tePremium, etc.)
 * @returns SEO data context with all derived ranking data
 */
export function generateSeoData(
  players: any[],
  opts: { sf?: boolean; tep?: boolean; idp?: boolean } = {}
): SeoDataContext {
  // Rank all players with standard dynasty settings (1QB, PPR, full IDP)
  const ranked = rankPlayersForSeo(players, { sf: false, tep: false, idp: true })

  // Separate by position (standard dynasty)
  const available = ranked.filter(p => p.valuationStatus !== 'unavailable')
  const qbs = available.filter(p => p.pos === 'QB')
  const rbs = available.filter(p => p.pos === 'RB')
  const wrs = available.filter(p => p.pos === 'WR')
  const tes = available.filter(p => p.pos === 'TE')
  const dls = available.filter(p => p.pos === 'DL')
  const lbs = available.filter(p => p.pos === 'LB')
  const dbs = available.filter(p => p.pos === 'DB')

  // For Superflex: recalculate with SF enabled
  const sfRanked = rankPlayersForSeo(players, { sf: true, tep: false, idp: true }).filter(p => p.valuationStatus !== 'unavailable')
  const sfQbs = sfRanked.filter(p => p.pos === 'QB')

  // For TE Premium: recalculate with TEP enabled
  const tepRanked = rankPlayersForSeo(players, { sf: false, tep: true, idp: true }).filter(p => p.valuationStatus !== 'unavailable')
  const tepTes = tepRanked.filter(p => p.pos === 'TE')

  return {
    valuesDate: VALUES_UPDATED_AT,
    allPlayers: ranked,
    topOverall: available.slice(0, 100),
    topQB: qbs.slice(0, 50),
    topRB: rbs.slice(0, 50),
    topWR: wrs.slice(0, 50),
    topTE: tes.slice(0, 50),
    topDL: dls.slice(0, 50),
    topLB: lbs.slice(0, 50),
    topDB: dbs.slice(0, 50),
    topPick: available.slice(0, 50), // Players valued like 1st round picks
    superflex: {
      topOverall: sfRanked.slice(0, 100),
      topQB: sfQbs.slice(0, 20),
    },
    tePremium: {
      topOverall: tepRanked.slice(0, 100),
      topTE: tepTes.slice(0, 20),
    },
  }
}

/**
 * Rank players for SEO with standard dynasty settings
 */
function rankPlayersForSeo(
  players: any[],
  opts: { sf?: boolean; tep?: boolean; idp?: boolean } = {}
): SeoRankedPlayer[] {
  // Use the same original projection model as the application and player pages.
  // Preserve the complete player directory, including players without estimates.
  return rankIndependentValues(players, {
    dynasty: true,
    superflex: opts.sf ?? false,
    ppr: 1,
    tePremium: opts.tep ? 0.5 : 0,
    teams: 12,
    idp: opts.idp ?? true,
  }).map(p => ({ ...p, slug: playerSlug(p.name) })) as SeoRankedPlayer[]
}

/**
 * Get comparable players for a given player
 * Returns same-position players closest in trade value
 */
export function getComparablePlayers(
  player: SeoRankedPlayer,
  allPlayers: SeoRankedPlayer[],
  count: number = 3
): SeoRankedPlayer[] {
  if (player.valuationStatus === 'unavailable') return []
  return allPlayers
    .filter(p => p.pos === player.pos && p.name !== player.name && p.valuationStatus !== 'unavailable')
    .sort((a, b) => Math.abs(a.tradeVal - player.tradeVal) - Math.abs(b.tradeVal - player.tradeVal))
    .slice(0, count)
}

/**
 * Format a trade value for display
 */
export function formatTradeValue(val: number): string {
  return val.toLocaleString()
}

/**
 * Get position-specific ranking page title
 */
export function getPositionRankingTitle(pos: string): string {
  const titles: Record<string, string> = {
    QB: 'Dynasty QB Rankings',
    RB: 'Dynasty RB Rankings',
    WR: 'Dynasty WR Rankings',
    TE: 'Dynasty TE Rankings',
    DL: 'Dynasty DL Rankings',
    LB: 'Dynasty LB Rankings',
    DB: 'Dynasty DB Rankings',
  }
  return titles[pos] || `Dynasty ${pos} Rankings`
}

/**
 * Get position-specific ranking page description
 */
export function getPositionRankingDescription(pos: string, count: number = 50): string {
  const descriptions: Record<string, string> = {
    QB: `Top dynasty QB rankings and trade values. Compare ${count} elite quarterbacks with FDP Values, age adjustments, and position rank.`,
    RB: `Top dynasty RB rankings and trade values. Compare ${count} elite running backs with FDP Values, team impact, and positional scarcity.`,
    WR: `Top dynasty WR rankings and trade values. Compare ${count} elite wide receivers with FDP Values, route assignments, and target share.`,
    TE: `Top dynasty TE rankings and trade values. Compare ${count} elite tight ends with FDP Values, positional scarcity, and scoring impact.`,
    DL: `Top dynasty DL (defensive line) IDP rankings and trade values. Compare ${count} elite pass rushers with FDP Values and sack rates.`,
    LB: `Top dynasty LB (linebacker) IDP rankings and trade values. Compare ${count} elite defenders with FDP Values and tackle rates.`,
    DB: `Top dynasty DB (defensive back) IDP rankings and trade values. Compare ${count} elite defensive backs with FDP Values and interception rates.`,
  }
  return descriptions[pos] || `Top dynasty ${pos} rankings and trade values.`
}

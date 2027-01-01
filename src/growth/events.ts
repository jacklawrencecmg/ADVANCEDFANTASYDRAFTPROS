// Only categorical sources and public paths are recorded. Query strings, hashes,
// league identifiers and account data never belong in the acquisition context.
export function sourceOf(referrer: string, origin: string) {
  if (!referrer) return 'direct'
  try {
    const url = new URL(referrer)
    if (url.origin === origin) return 'internal'
    const host = url.hostname.replace(/^www\./, '')
    if (/^(google\.(com|ca|co\.uk|com\.au)|bing\.com|search\.yahoo\.com|duckduckgo\.com)$/.test(host)) return 'organic'
    if (/(^|\.)(x\.com|t\.co|twitter\.com|facebook\.com|instagram\.com|reddit\.com|discord\.com|youtube\.com|tiktok\.com)$/.test(host)) return 'social'
    return 'referral'
  } catch { return 'direct' }
}

export function publicPath(path: string) {
  return /^\/(?:(?:players|comparisons|compare|rankings|nfl)\/[a-z0-9-]{1,70}(?:\/[a-z0-9-]{1,70})?\/|(?:2027-dynasty-[a-z-]+|dynasty-[a-z-]+|reports|methodology|players|market)\/)?$/.test(path) ? path : 'other'
}

const SESSION = 'fdp_growth_v1'
export function acquisition(storage: Storage, path: string, referrer: string, origin: string, now = Date.now()) {
  let previous
  try { previous = JSON.parse(storage.getItem(SESSION) || 'null') } catch {}
  const source = sourceOf(referrer, origin)
  const fresh = previous && now >= previous.last && now - previous.last < 1800000
  const context = fresh && /^[0-9a-f-]{36}$/.test(previous.session) &&
    ['direct','organic','social','referral','internal','report'].includes(previous.source)
    ? {session: previous.session, landing: publicPath(previous.landing), source: previous.source}
    : {session: crypto.randomUUID(), landing: publicPath(path), source: path === '/reports/' ? 'report' : source}
  storage.setItem(SESSION, JSON.stringify({...context, last: now}))
  return {...context, eventId: crypto.randomUUID(), path: publicPath(path)}
}

export function privacyOptOut() {
  return navigator.doNotTrack === '1' || (navigator as Navigator & {globalPrivacyControl?: boolean}).globalPrivacyControl === true
}

type Event = {visitor_id?: string, event_type: string, event_data?: Record<string,unknown>}
const actions = ['trade_analyzed','growth_signup_click','growth_signup_session','growth_checkout_created',
  'growth_mock_started','growth_league_import','growth_share_clicked','growth_report_created','growth_report_visit','growth_png']
export function funnel(events: Event[]) {
  const seen = new Set<string>(), sessions = new Set<string>(), returning = new Set<string>()
  const visitors = new Map<string,string>(), registrations = new Set<string>()
  const sources = new Map<string,number>(), pages = new Map<string,number>(), features = new Map<string,number>()
  const increment = (m: Map<string,number>, k: string) => m.set(k, (m.get(k) || 0) + 1)
  for (const {visitor_id: id, event_type: type, event_data: data} of events) {
    if (!id || id === 'anonymous' || typeof data?.session !== 'string' || typeof data.eventId !== 'string') continue
    const key = id + '/' + data.eventId
    if (seen.has(key)) continue
    seen.add(key)
    if (actions.includes(type)) increment(features,type)
    if (type === 'growth_signup_session') registrations.add(id)
    if (type !== 'page_view') continue
    if (visitors.has(id) && visitors.get(id) !== data.session) returning.add(id)
    visitors.set(id,data.session)
    const session = id + '/' + data.session
    if (sessions.has(session)) continue
    sessions.add(session)
    increment(pages, publicPath(String(data.landing)))
    increment(sources, ['direct','organic','social','referral','internal','report'].includes(String(data.source)) ? String(data.source) : 'unknown')
  }
  const top = (m: Map<string,number>) => [...m].sort((a,b)=>b[1]-a[1]).slice(0,10)
  return {sessions:sessions.size, visitors:visitors.size, returning:returning.size,
    signups:[...registrations].filter(id=>visitors.has(id)).length, sources:top(sources), pages:top(pages), features:top(features)}
}

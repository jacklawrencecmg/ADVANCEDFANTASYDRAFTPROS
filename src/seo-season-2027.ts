import type { SeoRoute } from './seo-routes'
export const SIGNUP_HREF = '/?signup=1#trade'
export const SEASON_2027_PAGES = [
  [
    "/2027-dynasty-fantasy-football/",
    "2027 Dynasty Fantasy Football Offseason Guide",
    "Prepare for 2027 dynasty fantasy football with a roster audit, trade-value comparisons, draft capital planning and league-specific strategy.",
    [
      [
        "Keep a seasonal review calendar",
        "In January, list expendable depth and future picks. In February and March, log prospect testing and confirmed free-agent moves. Review NFL draft capital in April and rookie tiers in May. Revisit startup builds in June, camp roles in July and preseason availability in August. From September through December, check weekly lineups, waivers and trade deadlines."
      ],
      [
        "Audit before trading",
        "Separate reliable starters, developmental players and replaceable depth. Compare the players you would actually start given Superflex, tight end premium and IDP requirements."
      ],
      [
        "Choose a competitive timeline",
        "Contenders can prioritize near-term lineup production without spending all future picks. Rebuilding teams can exchange replaceable veterans for flexible draft capital while retaining young players with sustainable roles."
      ],
      [
        "Update your baseline",
        "Existing player profiles contain dated model estimates, not confirmed 2027 projections. Reassess after free agency, the NFL draft and roster changes."
      ]
    ],
    [
      [
        "/players/",
        "Browse player profiles"
      ],
      [
        "/dynasty-trade-value-chart/",
        "Compare dynasty trade values"
      ],
      [
        "/2027-dynasty-rookie-draft/",
        "Prepare for the rookie draft"
      ]
    ],
    "Compare your offseason trades"
  ],
  [
    "/2027-dynasty-rookie-draft/",
    "2027 Dynasty Rookie Draft Preparation",
    "Build a 2027 rookie draft plan around draft capital, positional scarcity and roster needs before landing spots and draft capital are confirmed.",
    [
      [
        "Separate testing from draft capital",
        "Create a record for each prospect with a source and date for college production, measured height and weight, official Combine tests, draft round and selection. Leave missing tests blank. Compare production over the same season and distinguish a pro day from Combine testing."
      ],
      [
        "Price a Superflex trade down",
        "List the quarterbacks you would start behind your current pair. Count the managers picking before your new slot who could use a quarterback. If your tier could run out, compare the extra pick with the cost of acquiring a veteran starter instead."
      ],
      [
        "Recheck landing spots",
        "After the NFL Draft, record the selecting team and overall pick. At minicamp and camp, check role reports against the depth chart. Keep an announced signing separate from a projected role. Official 2027 testing, selections and rookie rankings are unavailable here."
      ],
      [
        "Build preliminary tiers",
        "Track draft-eligible prospects and separate confirmed information from speculation. NFL draft capital and landing spots can materially change fantasy value; this guide does not rank unverified 2027 rookies."
      ],
      [
        "Set a price for each pick",
        "Distinguish early and late first-round picks. Compare the expected prospect tier with veterans you could acquire; adjust quarterback demand for Superflex and tight end demand for premium scoring."
      ],
      [
        "Decide on the clock",
        "When several similarly valued prospects remain, consider trading down only when the additional pick offsets the risk of missing your preferred tier. Avoid filling one short-term need at the expense of long-term value."
      ]
    ],
    [
      [
        "/dynasty-draft-pick-values/",
        "Review draft pick values"
      ],
      [
        "/rankings/superflex/",
        "Review Superflex values"
      ],
      [
        "/2027-dynasty-fantasy-football/",
        "Read the offseason guide"
      ]
    ],
    "Compare picks and players"
  ],
  [
    "/2027-dynasty-startup-draft/",
    "2027 Dynasty Startup Draft Strategy",
    "Plan a dynasty startup draft with roster construction, 1QB and Superflex strategy, tier-based decisions and practical trade-down considerations.",
    [
      [
        "Start with league settings",
        "Confirm roster size, scoring, starting slots and whether future picks can be traded. In Superflex, a second starting quarterback changes scarcity; in 1QB, replacement quarterbacks are often easier to find."
      ],
      [
        "Test both ends of the draft",
        "In a snake draft with N teams and slot S, your first two selections are S and 2N + 1 − S. Compare the players likely to remain after that gap with the positions you must fill. Repeat from the opposite end before committing to a startup slot."
      ],
      [
        "Draft by tiers",
        "Use dated existing player estimates as a baseline and group players by expected role and uncertainty. Compare the last player you would start at one position with replacement options at another."
      ],
      [
        "Balance production and flexibility",
        "Do not assume every young prospect will develop or every veteran will decline at the same rate. Evaluate trade-down offers against the likely remaining players and preserve future picks. Update your plan as 2027 information becomes confirmed."
      ]
    ],
    [
      [
        "/dynasty-rankings/",
        "Explore dynasty rankings"
      ],
      [
        "/rankings/te-premium/",
        "Explore TE premium values"
      ],
      [
        "/2027-dynasty-fantasy-football/",
        "Read the offseason guide"
      ]
    ],
    "Compare startup trade scenarios"
  ]
] as const
export const SEASON_2027_ROUTES: SeoRoute[] = SEASON_2027_PAGES.map(([slug,h1,description]) => ({
  slug, h1, description, title: h1 + ' | AFDP', category: 'guide', navGroup: '2027 Planning', priority: .8, changefreq: 'monthly',
}))
function esc(value:string):string {
  return value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]!))
}
export function render2027Page([slug,h1,description,sections,links,cta]: typeof SEASON_2027_PAGES[number]): string {
  const title=esc(h1+' | AFDP'), canonical='https://fantasydraftpros.com'+slug
  return `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${esc(description)}">
<meta name="robots" content="index, follow"><link rel="canonical" href="${canonical}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:type" content="article">
<meta name="twitter:card" content="summary"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${esc(description)}">
<link rel="icon" href="/afdp-brandmark.svg" type="image/svg+xml">
<style>html{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0b1018;color:#e6edf7;font:16px/1.65 system-ui,sans-serif}main,header,footer{max-width:800px;margin:auto;padding:20px}header{display:flex;flex-wrap:wrap;gap:16px;align-items:center}a{color:#9ac7ff}a:focus-visible{outline:3px solid #fff;outline-offset:4px}h1{font-size:clamp(1.8rem,5vw,2.6rem);line-height:1.2}h2{font-size:1.35rem;line-height:1.3}section{margin:24px 0;padding:18px;background:#121e30;border:1px solid #304159;border-radius:12px}nav ul{padding-left:22px}nav li{margin:8px 0}.cta{display:inline-block;padding:12px 18px;background:#235bc0;color:white;border-radius:8px;font-weight:700;text-decoration:none;min-height:44px}small{color:#b8cadf}</style>
</head><body><header><a href="/">Fantasy Draft Pros</a><a href="/players/">Players</a><a href="/dynasty-trade-analyzer/">Trade Analyzer</a></header>
<main><h1>${esc(h1)}</h1><p>${esc(description)}</p><small>2027 preparation guide · No unverified 2027 projections or rankings.</small>
${sections.map(([heading,copy])=>`<section><h2>${esc(heading)}</h2><p>${esc(copy)}</p></section>`).join('')}
<nav aria-label="Related resources"><h2>Continue your research</h2><ul>${links.map(([href,label])=>`<li><a href="${href}">${esc(label)}</a></li>`).join('')}</ul></nav>
<section><h2>${esc(cta)}</h2><p>Compare actual trade scenarios. Account creation does not purchase a subscription; paid tools follow existing plan requirements.</p><a class="cta" href="${SIGNUP_HREF}">Create an account</a><p><a href="/#trade">Explore the trade analyzer first</a></p></section>
</main><footer><a href="/methodology/">Valuation methodology</a></footer></body></html>`
}

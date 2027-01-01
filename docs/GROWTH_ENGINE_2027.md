# AFDP Growth Engine 2027

The first release shipped through [PR #18](https://github.com/jacklawrencecmg/ADVANCEDFANTASYDRAFTPROS/pull/18). Base main was `47c5defd`. Merge `9f6aa671` was deployed and verified on January 1, 2027. The retention follow-up contains the assistant and local alert changes.

## Implementation tracker

| Initiative | Priority | Status | Files and commit | Acceptance and remaining work |
| --- | --- | --- | --- | --- |
| Analytics and conversion instrumentation | P0 | Implemented | `src/growth/events.ts`, `static.ts`, `Funnel.tsx` · `5b9a4b08` | Browser sessions, returning browsers, landing paths, source categories, signup and checkout signals. Test replay deduplication and privacy. Add verified email-confirmed registration and Stripe conversion attribution. |
| Viral trade sharing | P0 | Implemented | `Share.tsx`, `graphic.ts`, `report.ts` · `efa46e7f` | Completed guest and paid comparisons can export three PNG sizes, copy text and share with explicit link creation. Chromium asserts all dimensions and preserves both guest claims. Reports use text and approved trade fields. Report graphics omit portraits. |
| Public report landing | P0 | Implemented | `reports/index.html`, `landing.tsx` · `efa46e7f` | Separate noindex page. Full link carries the snapshot in a fragment. Links cannot be revoked and crawlers receive generic metadata. Verified publisher identity, server-stored report URLs, revocation and per-report previews remain open. |
| Sleeper power rankings and team comparisons | P0 | Implemented | `League.tsx`, `league.test.tsx` · `26933296` | Paid comparison uses computed roster values, offensive starter strength, position ranks, age and possible reciprocal needs. Test missing data and plan enforcement. Add draft-capital and supported IDP lineup comparisons. |
| League report sharing | P0 | Implemented | `League.tsx`, `report.test.ts` · `26933296` | Fresh, fully valued Sleeper rosters only. Reports serialize totals under numbered aliases. Shared team comparisons and authorized member access remain open. |
| Player comparison SEO and internal links | P0 | Implemented | `comparisons.ts`, `Related.tsx`, `links.ts`, `discovery.ts`, `vite.config.ts` · `f9752c15` | 44 crawlable pairs in the verified build, ordered URLs, reverse redirects, player links, two format values and research CTAs. The follow-up pins every published pair and retains labeled historical evidence when current selection changes. Review new pairs before expanding the inventory. |
| Valuation history and dynasty stock market | P1 | Implemented | `Market.tsx`, `market.ts` · `e9d317f3` | Paid local observations use idempotent daily IndexedDB writes and same-model comparisons across 1, 7, 30 and 90 days. Production batch tables had zero rows in the read-only inspection. Shared backend snapshots, charts, market graphics and sufficient history remain open. |
| 2027 dynasty and rookie center | P1 | Implemented | `src/seo-season-2027.ts` · `e9d317f3` | Three existing hubs include a seasonal calendar, rookie evidence workflow, Superflex trade guidance and startup planning. Enable prospect profiles and results when authorized 2027 evidence exists. |
| Mock draft simulator | P1 | Implemented | `afdp.tsx`, `Draft.tsx` · `e9d317f3` | Linear or snake rookie draft, selectable rounds, position-aware startup and rookie opponents, reset and undo. Tests cover seat order, roster selection and undo. Custom roster constraints, observed ADP and results graphics remain open. |
| Social content and short-form video | P1 | Implemented | `creator.ts`, `creator.test.ts`, `vite.config.ts` · `377d843a` | Comparison caption packages with campaign links and timed vertical storyboards. Review, approval, posting credentials, delivery reporting and video rendering remain open. |
| Referral and affiliate acquisition | P1 | Not started | Existing checkout and Stripe reconciliation are dependencies | Require signed first-party attribution, refund and fraud tests, and approved commercial terms before any discounts or commissions. |
| Embeddable widgets | P1 | Implemented | `creator.ts`, `vite.config.ts` · `377d843a` | Static v1 comparison embeds and copyable sandboxed iframe code. Other formats and creator attribution remain open. |
| Fantasy intelligence assistant | P2 | Testing | `advice.ts`, `advice.test.ts`, `League.tsx` | Paid users can review their own imported team using dated, covered Sleeper inputs. Lineup, bench and trade-needs guidance is deterministic. Waivers and start-or-sit advice remain open. |
| Watchlists and alerts | P2 | Testing | `WatchAlerts.tsx`, `alerts.ts`, `alerts.test.ts` | Account-scoped device history, opt-in daily or weekly comparisons, thresholds and duplicate suppression. Account sync, server delivery and email alerts remain open. |
| Community voting | P2 | Not started | Existing trade poll is browser-local | Public votes need separate storage, duplicate controls, moderation and clear model-opinion separation. |
| Newsletter | P2 | Not started | Depends on confirmed consent and delivery configuration | Implement verified signup, preferences, unsubscribe and reporting without recurring spend. |
| Conversion experiments | P2 | Not started | Depends on page and conversion measurement | Require stable assignment, clear consent and outcomes without entitlement changes. |
| Admin growth dashboard | P2 | Implemented | `Funnel.tsx` · `5b9a4b08` | Existing admin authorization serves 14-day acquisition and engagement. Aggregate live paid conversion and retention using verified billing events before showing those rates. |
| SEO, mobile, accessibility and integrity | Continuous | Testing | `seo-index-retention.ts`, `seo-consistency.test.ts`, build, browser workflow · `f9752c15`, `1b9580c3`, `c2f84a34` | Build gates require unique canonicals, local link targets, parseable structured data and retained profiles. Desktop and mobile Chromium exercise sharing, existing entitlements and guided trade workflows. Core Web Vitals field data and Search Console are unverified. |

## Release evidence

- The live December 31 sitemap listed 813 entries. The build preserved every real entry, including 716 individual profiles. The literal `/players/{slug}/` template was removed.
- The verified comparison build emitted 874 sitemap entries including 44 pair pages and a comparison hub. Internal sitemap links all resolved to build files and JSON-LD parsed.
- A read-only production analytics query counted 88 page views and 54 distinct non-anonymous browser IDs over 24 hours ending December 31, 2026 at 16:20 UTC. This is the pre-release baseline.
- GitHub authorized Sleeper import passed. The mandatory live weekly actuals check rejected an empty Week 17 payload because the authorized schedule could not prove the week was unstarted. The schedule and provider requirements remain in force.
- Candidate CI passed all three gates on `dc37321e`. Validation recorded 2,324 regression tests and a separate 26-test public-tool run.
- The [production deploy](https://github.com/jacklawrencecmg/ADVANCEDFANTASYDRAFTPROS/actions/runs/53171092176) passed all 2,324 regression tests, provider verification, build and Pages publication for `9f6aa671`.
- Independent production requests verified all 812 real prior sitemap URLs and 44 comparisons, with zero availability, redirect, canonical or robots failures. The sitemap exposes 874 URLs. The unlisted report landing remains noindex.
- Production Chromium passed the comparison, sandboxed embed, invalid report, signup and guest access checks at 390 and 1440 px. Candidate Chromium exercised paid and guest trade flows with fixture credentials.
- A read-only production analytics query observed instrumented page-view ingestion after release. No signup or checkout events were observed in that 30-minute sample.
- No recurring tools or infrastructure were added.

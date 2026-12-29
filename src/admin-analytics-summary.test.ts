import { describe, expect, it } from 'vitest'
import { summarizeAnalytics, type AnalyticsEvent } from '../supabase/functions/admin-analytics/summary'

const event=(visitor_id:string,event_type:string,created_at:string,event_data:Record<string,unknown>={}):AnalyticsEvent=>({visitor_id,event_type,created_at,event_data})

describe('admin analytics summary',()=>{
  it('deduplicates actual page-view visitor IDs by UTC day and returns the trade feed',()=>{
    const events=[
      event('v1','trade_analyzed','2026-12-29T22:00:00Z',{sideA:['A'],sideB:['B'],city:'Detroit, MI',mode:'free_comparison'}),
      event('v1','tab_change','2026-12-29T21:00:00Z',{tab:'rankings'}),
      event('v1','page_view','2026-12-29T20:00:00Z'),
      event('v1','page_view','2026-12-29T19:00:00Z'),
      event('v2','page_view','2026-12-29T18:00:00Z'),
      event('anonymous','page_view','2026-12-29T17:00:00Z'),
      event('v3','trade_analyzed','2026-12-29T16:00:00Z'),
      event('v1','page_view','2026-12-28T23:59:59Z'),
    ]
    const result=summarizeAnalytics(events,'2026-12-29')
    expect(result.uniqueVisitors).toEqual([
      {visitor_date:'2026-12-29',unique_count:2,total_events:7},
      {visitor_date:'2026-12-28',unique_count:1,total_events:1}
    ])
    expect(result.todayVisitors).toEqual([
      {visitor_id:'v1',last_seen:'2026-12-29T22:00:00Z',page_views:2,trades:1},
      {visitor_id:'v2',last_seen:'2026-12-29T18:00:00Z',page_views:1,trades:0}
    ])
    expect(result.platformTrades).toEqual([events[0],events[6]])
    expect(result.features).toEqual([events[1]])
    expect(result.totalVisitors).toBe(2)
    expect(result.timezone).toBe('UTC')
  })
  it('does not fabricate visitors or trades when data is absent',()=>{
    const result=summarizeAnalytics([],'2026-12-29')
    expect(result.todayVisitors).toEqual([])
    expect(result.platformTrades).toEqual([])
    expect(result.uniqueVisitors).toEqual([])
    expect(result.totalVisitors).toBe(0)
  })
})

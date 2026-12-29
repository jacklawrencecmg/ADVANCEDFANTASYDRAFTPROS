export type AnalyticsEvent = {
  created_at: string;
  visitor_id?: string | null;
  event_type: string;
  event_data?: Record<string, unknown> | null;
};

export function summarizeAnalytics(events: AnalyticsEvent[], today: string) {
  const daily = events.filter(e => e.event_type === "page_view");
  const platformTrades = events.filter(e => e.event_type === "trade_analyzed");
  const days = new Map<string, { visitors: Set<string>; total_events: number }>();
  const todayVisitors = new Map<string, { visitor_id: string; last_seen: string; page_views: number; trades: number }>();
  for (const event of events) {
    const date = event.created_at?.slice(0,10);
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const day = days.get(date) || {visitors:new Set<string>(),total_events:0};
    day.total_events++;
    if (event.event_type === "page_view" && event.visitor_id && event.visitor_id !== "anonymous") day.visitors.add(event.visitor_id);
    days.set(date,day);
    if (date !== today || !event.visitor_id || event.visitor_id === "anonymous") continue;
    const visitor = todayVisitors.get(event.visitor_id) || {visitor_id:event.visitor_id,last_seen:event.created_at,page_views:0,trades:0};
    if (event.created_at > visitor.last_seen) visitor.last_seen=event.created_at;
    if (event.event_type === "page_view") visitor.page_views++;
    if (event.event_type === "trade_analyzed") visitor.trades++;
    todayVisitors.set(event.visitor_id,visitor);
  }
  const uniqueVisitors = Array.from(days.entries()).sort(([a],[b])=>b.localeCompare(a)).map(([visitor_date,day])=>({visitor_date,unique_count:day.visitors.size,total_events:day.total_events}));
  return {
    daily,
    dailyEvents: events,
    userEvents: events.filter(e => e.event_data?.user_email && (e.event_type==="trade_analyzed"||e.event_type==="page_view")),
    recent: events.slice(0,100),
    platformTrades,
    features: events.filter(e=>e.event_type==="tab_change"),
    uniqueVisitors,
    todayVisitors: Array.from(todayVisitors.values()).filter(v=>v.page_views>0).sort((a,b)=>b.last_seen.localeCompare(a.last_seen)),
    totalVisitors: new Set(daily.map(e=>e.visitor_id).filter(v=>v && v!=="anonymous")).size,
    visitorDate: today,
    timezone: "UTC"
  };
}

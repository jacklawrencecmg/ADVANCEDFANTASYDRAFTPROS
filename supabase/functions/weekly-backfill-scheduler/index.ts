// Automatic historical backfill remains stopped until verified provider ingestion is implemented.
// Historical bookmaker odds cannot be reconstructed from final box scores.
// This endpoint stays available but fails closed until a licensed historical odds
// feed is configured and validated. Never manufacture lines or prices.
const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "https://fantasydraftpros.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
Deno.serve((req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return new Response(JSON.stringify({error: "method_not_allowed"}), {status: 405, headers});
  return new Response(JSON.stringify({
    success: false,
    error: "historical_bookmaker_source_unavailable",
    message: "Verified historical bookmaker lines are not available. No lines or prices were generated.",
    total_inserted: 0
  }), { status: 503, headers });
});

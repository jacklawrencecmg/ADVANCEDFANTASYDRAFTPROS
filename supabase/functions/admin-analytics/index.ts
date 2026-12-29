import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";
import { getSupabaseUrl, getSupabaseSecretKey } from "../_shared/supabase-keys.ts";
import { summarizeAnalytics, type AnalyticsEvent } from "./summary.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey",
  "Content-Type": "application/json"
};

Deno.serve(async (req) => {
  console.log("admin-analytics called:", req.method);

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    console.log("Handling preflight");
    return new Response(null, {
      status: 204,
      headers: corsHeaders
    });
  }

  if (req.method !== "POST") {
    console.log("Invalid method:", req.method);
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: corsHeaders
    });
  }

  try {
    console.log("Creating Supabase client with service role");
    // Use service role credentials for admin operations
    const supabase = createClient(getSupabaseUrl(), getSupabaseSecretKey(), {
      auth: { persistSession: false }
    });

    // Get authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      console.log("No auth header");
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: corsHeaders
      });
    }

    const token = authHeader.substring(7);
    console.log("Verifying user token");

    // Verify user and check admin status
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      console.log("Auth error:", authError);
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: corsHeaders
      });
    }

    console.log("User verified");

    // Check admin status - if users table fails, allow through with email check
    let isAdmin = false;
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("is_admin")
      .eq("id", user.id)
      .single();

    if (!userError && userData?.is_admin) {
      isAdmin = true;
      console.log("User is admin via flag");
    } else if (userError) {
      // If query fails, fall back to email check
      const adminEmails = ["admin@fantasydraftpros.com", "jlawrence@cmgfi.com"];
      isAdmin = adminEmails.includes((user.email || "").toLowerCase());
      console.log("User is admin via email:", isAdmin);
    }

    if (!isAdmin) {
      console.log("Admin access denied");
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: corsHeaders
      });
    }

    // Build 14-day date range
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - 14 * 24 * 60 * 60 * 1000);

    console.log("Fetching analytics events from", startDate.toISOString());

    // Read complete 14-day event pages with deterministic ordering.
    // Bound the work for an edge function; the UI explicitly discloses truncation.
    const allEvents: AnalyticsEvent[] = [];
    const PAGE_SIZE = 500;
    const MAX_EVENTS = 100_000;
    let truncated = false;
    for (let offset=0; offset<MAX_EVENTS; offset+=PAGE_SIZE) {
      const {data:page,error} = await supabase.from("analytics_events")
        .select("id, created_at, visitor_id, event_type, event_data")
        .gte("created_at",startDate.toISOString()).lte("created_at",endDate.toISOString())
        .order("created_at",{ascending:false}).order("id",{ascending:false})
        .range(offset,offset+PAGE_SIZE-1);
      if (error) {
        console.error("Analytics query failed", error.code);
        return new Response(JSON.stringify({error:"Failed to fetch analytics events"}),{status:500,headers:corsHeaders});
      }
      allEvents.push(...(page||[]));
      if ((page||[]).length<PAGE_SIZE) break;
      if (offset+PAGE_SIZE>=MAX_EVENTS) truncated=true;
    }

    const {count:tradeCount,error:tradeError} = await supabase.from("analytics_events")
      .select("id",{count:"exact",head:true}).eq("event_type","trade_analyzed");
    if (tradeError) console.error("Trade count failed",tradeError.code);

    const summary=summarizeAnalytics(allEvents,endDate.toISOString().slice(0,10));
    return new Response(JSON.stringify({
      ...summary,
      trades:tradeError?null:tradeCount,
      truncated,
      success:true
    }),{headers:corsHeaders});
  } catch (err) {
    console.error("Admin analytics error:", err);
    return new Response(
      JSON.stringify({
        error: "Internal server error",
        details: String(err)
      }),
      {
        status: 500,
        headers: corsHeaders
      }
    );
  }
});

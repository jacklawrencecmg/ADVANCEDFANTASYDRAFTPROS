import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

describe.each(["backfill-historical-props", "weekly-backfill-scheduler"])("%s integrity", (name) => {
  function loadHandler() {
    let handler: ((req: Request) => Response) | undefined;
    const source = readFileSync(`supabase/functions/${name}/index.ts`, "utf8");
    runInNewContext(source, {
      Deno: { serve: (fn: typeof handler) => { handler = fn; } },
      Response,
      fetch: () => { throw new Error("Unverified provider must not be accessed"); },
    });
    if (!handler) throw new Error("Missing request handler");
    return handler;
  }

  it("reports unavailable historical odds rather than inventing lines or prices", async () => {
    const response = loadHandler()(new Request("https://example.test", { method: "POST" }));
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body).toMatchObject({ success: false, error: "historical_bookmaker_source_unavailable", total_inserted: 0 });
    expect(body).not.toHaveProperty("props");
  });

  it("supports preflight without initiating any provider request", () => {
    const response = loadHandler()(new Request("https://example.test", { method: "OPTIONS" }));
    expect(response.status).toBe(204);
  });

  it("rejects unsupported methods without generating data", () => {
    expect(loadHandler()(new Request("https://example.test")).status).toBe(405);
  });
});

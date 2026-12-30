import {describe,it,expect} from "vitest";
import {readFileSync} from "fs";
import {resolve} from "path";
import {mount,screen,fireEvent,waitFor,history} from "./vegas-test-fixtures";
const app=readFileSync(resolve(__dirname,"../afdp.tsx"),"utf8");
describe("P0: Prior Weeks orphaned variable regression",()=>{
 it("does not use orphaned historical state",()=>{expect(app).not.toMatch(/historicalPropResults\[\s*week\s*\]/);expect(app).not.toMatch(/historicalPropResults,\s*setHistoricalPropResults/);});
 it("loads historical grades without writes and renders selected data safely",async()=>{const f=mount("history");await screen.findByText("Newest Away @ Newest Home");expect(await screen.findByText(/Stored Player · Pass Yds · 210 · over · 240/)).toBeTruthy();expect(f.mock.calls.some(([u,i]:any)=>String(u).endsWith("fetch-grade-props")&&JSON.parse(i.body).fetch_only===true)).toBe(true);});
 it("has no orphaned Graded Props comment or grading-state access",()=>{expect(app).not.toMatch(/Graded Props \(from database\)/);expect(app).not.toMatch(/propGradingInProgress\[\s*week\s*\]/);});
 it("preserves prior weeks section",async()=>{mount("history");expect(await screen.findByRole("heading",{name:/Prior Weeks Results/})).toBeTruthy();});
 it("preserves verified score and settlement display",async()=>{mount("history");expect(await screen.findByText(/Away A 20 – Home A 30/)).toBeTruthy();fireEvent.change(screen.getByLabelText("Archived week or snapshot"),{target:{value:"game-archive"}});expect(await screen.findByText("Covers")).toBeTruthy();expect(screen.getByText("Wins")).toBeTruthy();});
 it("shows accurate favorite, underdog, and O/U summary only for matched scores",async()=>{mount("history");await screen.findByText("Newest Away @ Newest Home");fireEvent.change(screen.getByLabelText("Archived week or snapshot"),{target:{value:"game-archive"}});expect(await screen.findByText(/Favorites cover 1 · Underdogs cover 0 · Over 1 · Under 0/)).toBeTruthy();});
});
import {within} from "@testing-library/react";
import {it,expect} from "vitest";
import {mount,quote,screen} from "./vegas-test-fixtures";

it("renders a themed matchup card with median odds, team context and a refresh control",async()=>{
  mount("lines",{lines:{mode:"lines",status:"available",quotes:[
    {...quote("game","","spreads"),outcome:"Home A",point:-6},
    {...quote("game","","spreads"),outcome:"Home A",point:-7},
    {...quote("game","","totals"),outcome:"Over",point:43.5}
  ]}});
  const card=await screen.findByRole("article");
  expect(card).toHaveClass("afdp-vegas-game-card");
  expect(within(card).getByRole("heading",{name:"Away A @ Home A"})).toBeVisible();
  for(const text of ["Median home spread","-6.5","Total","43.5","Slight Fav","Slight Dog"]){
    expect(within(card).getByText(text,{exact:true})).toBeVisible();
  }
  expect(screen.getByRole("button",{name:"Refresh"})).toHaveClass("afdp-vegas-refresh");
});

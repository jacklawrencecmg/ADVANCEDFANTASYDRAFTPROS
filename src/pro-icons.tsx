import React from "react";
// Original, monochrome line icons; currentColor inherits the active AFDP theme.
const paths:Record<string,string>={
 mail:"M3 5h18v14H3z M3 6l9 7 9-7", eye:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6", eyeOff:"M3 3l18 18 M4 9l-2 3s4 7 10 7c2 0 4-1 5-2 M9 5c1 0 2 0 3 0 6 0 10 7 10 7l-2 3",
 settings:"M12 3v18 M3 12h18 M5 5l14 14 M19 5L5 19 M8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0",
 calendar:"M3 6h18v15H3z M3 10h18 M7 3v6 M17 3v6", trade:"M3 8h17l-4-4 M20 8l-4 4 M21 16H4l4-4 M4 16l4 4",
 chart:"M4 3v17h17 M8 16v-4 M13 16V7 M18 16V4", trend:"M3 18l6-6 4 4 8-10 M16 6h5v5",
 trophy:"M8 3h8v7a4 4 0 0 1-8 0z M8 5H3v3a5 5 0 0 0 5 5 M16 5h5v3a5 5 0 0 1-5 5 M12 14v6 M7 21h10",
 globe:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M2 12h20 M12 2c-6 6-6 14 0 20 6-6 6-14 0-20", pin:"M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z M12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
 phone:"M7 2h10v20H7z M10 18h4", device:"M3 4h18v13H3z M12 17v4 M7 21h10", check:"M4 12l5 5L20 6", search:"M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l6 6",
 football:"M3 20c-3-8 9-20 17-17 3 8-9 20-17 17z M7 17L17 7 M10 10l4 4 M12 8l4 4 M8 12l4 4",
 link:"M10 14l4-4 M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0 M16 8l2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0",
 sun:"M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2",
 moon:"M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z", lock:"M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3",
 refresh:"M20 8A8 8 0 0 0 6 5L3 8 M3 3v5h5 M4 16a8 8 0 0 0 14 3l3-3 M21 21v-5h-5",
 warning:"M12 3L2 21h20z M12 9v5 M12 17v1", vote:"M4 12h16v9H4z M7 12l7-9 5 4-4 5 M8 16h8",
 bulb:"M8 16c0-4-4-4-4-9a8 8 0 0 1 16 0c0 5-4 5-4 9z M9 20h6", target:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10 M12 11v2",
 bolt:"M13 2L4 14h7l-1 8 10-13h-7z", hourglass:"M5 3h14 M5 21h14 M7 3v4l5 5-5 5v4 M17 3v4l-5 5 5 5v4",
 tool:"M5 4l4 4-1 3-3 1-4-4a7 7 0 0 0 10 8l7 7 4-4-7-7A7 7 0 0 0 7 2z", diamond:"M3 9l4-6h10l4 6-9 12z M3 9h18 M7 3l5 18 5-18",
 clipboard:"M8 4H4v17h16V4h-4 M8 2h8v5H8z M8 11h8 M8 15h8", chat:"M3 4h18v13H9l-6 5z M7 9h10 M7 13h7",
 users:"M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M2 21v-3a7 7 0 0 1 14 0v3 M17 4a4 4 0 0 1 0 8 M19 15a5 5 0 0 1 3 5",
 user:"M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4 21v-3a8 8 0 0 1 16 0v3", tag:"M3 3h9l9 9-9 9-9-9z M7 7h1",
 forward:"M4 5l9 7-9 7z M14 5l8 7-8 7z", building:"M3 21V8h7V3h11v18z M7 12h1 M7 16h1 M14 7h1 M17 7h1 M14 12h1 M17 12h1",
 matchup:"M4 4l16 16 M20 4L4 20 M4 4h5 M4 4v5 M20 4h-5 M20 4v5", news:"M3 3h15v18H3z M18 7h3v14h-3 M6 7h9 M6 11h9 M6 15h9",
 flame:"M12 22c-8 0-11-9-4-14-1 5 2 5 3 2 2-4 1-6 2-8 2 5 8 7 8 13a9 9 0 0 1-9 7z", inbox:"M3 4h18v16H3z M3 13h6l2 3h2l2-3h6",
 image:"M3 3h18v18H3z M6 16l5-5 4 4 3-3 3 3 M8 6h2v2H8z", download:"M12 3v12 M7 10l5 5 5-5 M3 16v5h18v-5", upload:"M12 16V4 M7 9l5-5 5 5 M3 16v5h18v-5",
 print:"M6 3h12v6H6z M5 17H3V9h18v8h-2 M6 14h12v7H6z", help:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M9 8a3 3 0 1 1 4 3c-1 1-1 2-1 3 M12 17v1",
 star:"M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z", map:"M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15",
 book:"M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3z M12 6v16", database:"M3 6c0-5 18-5 18 0v12c0 5-18 5-18 0z M3 6c0 5 18 5 18 0 M3 12c0 5 18 5 18 0",
 file:"M5 2h9l5 5v15H5z M14 2v6h5 M8 12h8 M8 16h8", save:"M3 3h15l3 3v15H3z M7 3v7h10V3 M7 14h10v7",
 play:"M6 3l15 9-15 9z", heart:"M12 21 4 13C-4 5 7-1 12 7c5-8 16-2 8 6z", house:"M3 11l9-8 9 8 M5 10v11h14V10",
};
export function uiIcon(name:string):React.ReactElement{
 const glyph=paths[name]||paths.chart;
 return <svg className="afdp-ui-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={glyph}/></svg>
}
export function uiGlyph(value:any):any{return typeof value==="string"&&value.startsWith("afdp-icon:")?uiIcon(value.slice(10)):value}
export function uiLabel(name:string,label:string):React.ReactElement{return <span className="afdp-ui-label">{uiIcon(name)}<span>{label}</span></span>}

// Small heraldic line drawings shared by the Armory, field kits and HUD.
const paths: Record<string,string> = {
  cinderfall:'M3 11 12 2l-2 6 11-5-6 10 6-2-9 10a6.4 6.4 0 0 1-9-9ZM7 13l6-3-2 4 2 1-4 3-3-2Z',
  hollowCrown:'M2 6l6 5 4-9 4 9 6-5-3 12H5ZM6 21h12M12 9l-2 5 2 2 2-2ZM2 2v1m20-1v1',
  bramble:'M12 2q4 4 9 4 0 11-9 16Q3 17 3 6q5 0 9-4ZM12 17V8m0 7-5-5 1 3m4 0 5-5-1 3',
  echo:'M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM8 7q-5 5 0 10M16 7q5 5 0 10M5 4q-8 8 0 16M19 4q8 8 0 16',
  spring:'M5 11 12 3l7 8-7-3ZM5 17l7-5 7 5m-12 4 5-3 5 3',
  mending:'M10 2h4v4h4v4h-4v4h-4v-4H6V6h4ZM2 16q2-2 5 0t5 0 5 0 5 0M5 20q2 2 5 0t5 0 5 0',
  roots:'M12 21V9m0 3Q4 12 4 3q8 0 8 9Zm0-3q0-7 8-7 0 7-8 7ZM3 14h18M12 14l-4 4-4-1-2 3M8 18v4m4-8 4 4 4-1 2 3m-6-2v4',
  veil:'M3 21 21 3M7 17Q1 5 20 4q0 18-13 13Zm2-3V9m2 4h5M2 8V5h3m14 16h3v-3',
  rally:'M5 22V3q4-3 9 0t7 0v10q-3 3-7 0t-9 0M2 22h7m3-17v4m-2-2h4',
  medkit:'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM8 7V3h8v4M12 11v6m-3-3h6',
  repair:'M21 7a6 6 0 0 1-8 6l-7 8-3-3 8-7a6 6 0 0 1 6-8l-4 4 4 4 4-4Z',
  leader:'M3 10h5l11-6-3 15-9-4H3ZM7 15l1 6h4l-2-5m9-7q5 3-1 6M4 5l2 2m4-5v3',
  rifleman:'M2 7q4-6 10 0 6-6 10 0 2 6-10 15C4 16 1 13 2 7ZM1 12h6l3-4 3 8 3-5 2 1h5',
  medic:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6ZM3 6l3-3m12 0 3 3M3 18l3 3m12 0 3-3',
  engineer:'M3 3h4v4h3V3h4v4h3V3h4v7l-2 2v8H5v-8l-2-2ZM10 20v-5a2 2 0 0 1 4 0v5M6 11h12',
  support:'M12 2 2 7v10l10 5 10-5V7ZM2 7l10 5 10-5M12 12v10M7 5l10 5v5',
  marksman:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0ZM1 12h6m10 0h6M12 1v6m0 10v6m-2-11 2-2 2 2-2 2Z',
  scout:'M2 21 15 8M6 17Q5 4 22 2q-1 8-5 10h-5l2 2q-3 4-8 3ZM2 13h1m-1-4h3m-1-4h4',
  crewman:'M10 2h4l1 3 3-1 3 3-1 3 2 1v3l-3 1 1 3-3 3-3-1-1 2h-3l-1-3-3 1-3-3 1-3-2-1v-3l3-1-1-3 3-3 3 1ZM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z',
  thornback:'M12 2 19 6l3-2-1 8-5 7-4 3-4-3-5-7-1-8 3 2ZM6 9l6 5 6-5m-6-3v12',
  frostfang:'M12 1v22M3 6l18 12M3 18 21 6M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m10 14-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1',
  stonemaw:'M2 19 8 8l3 4 4-9 7 16ZM8 18l3-6 4 6m-2-10 2 2 2-2',
  seat:'M5 2q4-1 4 4l1 7 8 1q3 0 3 4H8L4 3ZM8 18l-1 4m10-4 1 4',
  supply:'M2 6h20v14H2ZM7 6v14m10-14v14M2 10h20M10 15h4',
  use:'M7 12V5a1.6 1.6 0 0 1 3.2 0v5-7a1.6 1.6 0 0 1 3.2 0v7-5a1.6 1.6 0 0 1 3.2 0v6-3a1.6 1.6 0 0 1 3.2 0v8L16 22H9l-7-9q0-3 3-1l2 2Z',
};
export function abilityIcon(icon:string):string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[icon] ?? paths.use}"/></svg>`;
}

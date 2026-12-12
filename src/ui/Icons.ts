/** Original line icons for the interface. One stroke weight, 24-unit grid, colour inherited from the text. */
const svg = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${d}</svg>`;

export const ICON = {
  catalog: svg('<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 6 6M7 10h6"/>'),
  campaign: svg('<path d="M3 20V7h4v4h3V4h4v7h3V7h4v13H3ZM10 20v-4a2 2 0 0 1 4 0v4"/>'),
  scenario: svg('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 4v14m6-12v14"/>'),
  play: svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>'),
  battle: svg('<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><path d="M13 5v4M7 10v4M15 15v4"/>'),
  training: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),
  editor: svg('<path d="M3 18l5-7 4 4 3-5 6 8z"/><path d="M15 4l3 3-5 5-3 0 0-3z"/>'),
  custom: svg('<path d="M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3c-.6 1.6-2 2.5-4 2.5S8.600 5.600 8 4z"/>'),
  record: svg('<path d="M8 3h8v6l-4 3-4-3z"/><circle cx="12" cy="16.500" r="4.500"/>'),
  settings: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>'),
  howto: svg('<path d="M4 5h6.500c1 0 1.500.5 1.500 1.500V20c0-1-.5-1.500-1.500-1.500H4zM20 5h-6.500c-1 0-1.500.5-1.500 1.500V20c0-1 .5-1.500 1.500-1.500H20z"/>'),
  about: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v1"/>'),
};

/** The Frontline emblem: a chevron advancing over a horizon line inside a six-sided field marker. */
export const EMBLEM = `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true"><path d="M5 9Q20 10 32 3Q44 10 59 9L56 38Q54 49 32 61Q10 49 8 38Z" fill="#72261f" stroke="currentColor" stroke-width="2"/><path d="M32 6V57Q52 46 53 37L56 12Q44 13 32 6" fill="#912f20"/><path d="M13 16L26 25H38L51 16L47 33L32 49L17 33Z" fill="currentColor"/><path d="M17 32L28 34L30 39ZM47 32L36 34L34 39ZM28 44H36L32 50" fill="#481f16"/><path d="M25 13L29 16L32 11L35 16L39 13L37 20H27Z" fill="#ffe5a8"/></svg>`;

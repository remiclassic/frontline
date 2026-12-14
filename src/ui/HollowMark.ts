/** Moonlit skull and firs. The eye sockets inherit the backing colour. */
const fir = '<path d="M10 25 3 38 7 37 1 47 6 46 0 55 9 53 10 60 13 60 13 53 20 55 15 47 18 47 13 38 16 38Z"/>';

export const hollowMark = `<svg class="hollowMark" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
  <path d="M35 2A25 25 0 0 0 7 24L10 19 15 27Q18 21 25 18A19 19 0 0 1 35 2Z"/>
  <path d="M44 4 46 10 52 12 46 14 44 20 42 14 36 12 42 10ZM55 16 56 19 59 20 56 21 55 24 54 21 51 20 54 19Z"/>
  ${fir}<g transform="translate(64 0) scale(-1 1)">${fir}</g>
  <path fill-rule="evenodd" d="M31 20C19 21 14 31 18 41L22 44 21 48 25 50 26 57 29 60 29 54 31 55 31 62 34 62 34 55 36 54 36 60 39 57 40 50 44 48 43 44 47 41C51 30 43 20 35 20L31 26 35 28 29 34 31 29 27 27Z
    M21 34Q20 46 28 42L30 38ZM44 34Q45 46 37 42L35 38ZM32.5 42 29 49 32.5 48 36 49Z"/>
</svg>`;

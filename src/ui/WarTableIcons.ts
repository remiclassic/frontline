// War table emblems. Keep the cutouts transparent so that the underlying
// button (slate, selected, or illuminated) shows through the metal.
const path = (d: string) => `<path d="${d}" fill-rule="evenodd"/>`;
const bevel = (d: string) => `<path fill="#fff9d9" opacity=".5" d="${d}"/>`;
const shade = (d: string) => `<path fill="#70360b" opacity=".38" d="${d}"/>`;
const flip = (art: string) => `<g transform="translate(64 0) scale(-1 1)">${art}</g>`;
const pair = (art: string) => art + flip(art);

const house = path('M2 29 30 5Q32 3 34 5L44 14V10H51V20L62 29 58 34 32 12 6 34Z M10 35 32 17 54 35V58H39V42H25V58H10Z')
  + bevel('M2 29 32 3 62 29 32 7Z') + shade('M10 35 32 17 54 35V38L32 20 10 38Z');
const flag = path('M9 10a5 5 0 1 1 6 0V60H9Z M18 10C34 3 37 18 61 12L51 24 62 34C42 41 35 27 18 35Z')
  + shade('M34 10Q39 11 43 13L43 34Q38 33 34 32Z') + bevel('M18 10Q26 6 34 10L34 13Q24 10 18 13Z');
const right = path('M15 10 23 2 53 32 23 62 15 54 37 32Z') + bevel('M15 10 23 2 53 32 23 6Z');

const swords =
  path('M4 4 17 8 31 22 22 31 8 17Z M33 42 42 33 48 39 39 48Z M60 4 56 17 25 48 16 39 47 8Z')
  + shade('M4 4 26.5 26.5 22 31 8 17Z M33 42 37.5 37.5 43 43 39 48Z M60 4 56 17 25 48 20 44Z')
  + bevel('M4 4 17 8 31 22 29 24Z M60 4 47 8 16 39 18 41Z')
  + pair(path('M16 44 20 48 11 57Q11 62 6 61L3 58Q2 53 7 53Z M8 36 12 32 32 52 28 56Z')
    + bevel('M8 36 12 32 32 52 12 35Z'));
const arrow = path('M59 6 53 23 49 19 18 50 21 56 16 55 9 62 5 58 12 51 11 46 15 47 46 16 42 12Z')
  + bevel('M59 6 42 12 44 14Z');

const icons: Record<string, string> = {
  home: house, hub: house, missions: flag, play: swords,
  company: pair(path('M19 21a7 8 0 1 1-14 0 7 8 0 1 1 14 0 M2 51V41Q3 33 12 32L17 33Q9 38 10 51Z'))
    + path('M42 18a10 11 0 1 1-20 0 10 11 0 1 1 20 0 M13 55V45C13 27 51 27 51 45V55Z')
    + bevel('M14 43C16 28 46 28 50 43C44 32 22 32 14 43Z'),
  inventory: path('M20 13V6H44V13H39V10H25V13Z M11 16H53L55 27 39 34V29H25V34L9 27Z M28 32H36V40H28Z M9 31 25 38V43H39V38L55 31 60 49Q61 58 51 58H13Q3 58 4 49Z')
    + bevel('M11 16H53L53 19H11Z') + shade('M9 31 25 38V41L8 35Z M55 31 39 38V41L56 35Z'),
  customize: path('M24 5Q32 12 40 5Q32 23 24 5Z M20 6Q32 31 44 6L51 9 62 22 54 33 49 28V57Q32 60 15 57V28L10 33 2 22 13 9Z')
    + shade('M15 28V17L10 33Z M49 28V17L54 33Z M15 50Q32 53 49 50V53Q32 56 15 53Z')
    + bevel('M2 22 13 9 20 6 14 12Z M62 22 51 9 44 6 50 12Z'),
  map: path('M3 14 22 6 42 14 61 6V50L42 58 22 50 3 58Z M15 24 22 17 36 22 40 31 33 33 31 44 22 37 22 31Z M46 24 52 18 55 26 50 32Z')
    + shade('M22 6 42 14V58L22 50V37L31 44 33 33 40 31 36 22 22 17Z'),
  quick: path('M10 7Q10 1 16 4L58 28Q64 32 58 36L16 60Q10 63 10 57Z')
    + shade('M26 27 36 32 26 37Z M10 56Q10 61 17 57L60 33 58 36 16 60Q10 63 10 57Z')
    + bevel('M10 57V7Q10 1 16 4L58 28 16 8Q13 6 13 11Z'),
  skyfall: pair(arrow),
  iron: pair(path('M19 12 11 9 6 14 3 25 10 29 15 21 19 20Z M5 28 12 32 13 39 7 41 1 37Z M22 35 30 41 24 53H27V59H10V54L14 52 15 43Z')
    + bevel('M3 25 6 14 11 9 19 12 11 12 8 16Z'))
    + path('M26 4H38V12H42V23L48 25 43 37 39 34 32 40 25 34 21 37 16 25 22 23V12H26Z M28 10V14H36V10Z M28 23 32 28 36 23Z')
    + shade('M21 31 32 35 43 31 32 40Z'),
  frontier: path('M17 40 33 10 56 54H50L38 31 35 34 31 29 28 31 21 45Z M33 22 30 27 33 26 36 28Z')
    + path('M0 54 15 27 30 54H24L15 38 6 54Z M37 54 50 25 64 54H58L50 37 43 54Z')
    + bevel('M33 10 44 31 33 16 21 33Z'),
  hunts: path('M1 53 10 36 10 33 18 23 27 10 22 24 23 26 14 38 16 38Z M12 62 24 42 23 41 34 26 33 25 48 4 41 23 42 24 32 39 34 39Z M34 60 45 43 44 41 50 33 50 30 63 14 58 29 59 30 53 40 54 42Z'),
  siege: path('M4 10H11V17H16V10H23V25H27V7H37V25H41V10H48V17H53V10H60V25L56 29V49H40V43Q39 36 32 33Q25 36 24 43V49H8V29L4 25Z M13 32V39H17V32Z M47 32V39H51V32Z M30 14V20H34V14Z M3 51H61V57H3Z')
    + shade('M4 25H60L56 29H8Z M21 29H24V49H21Z M40 29H43V49H40Z') + bevel('M3 51H61V53H3Z'),
  conquest: flag,
  campaign: path('M3 11Q17 5 32 11Q47 5 61 11V56Q47 50 32 56Q17 50 3 56Z M9 15V48Q18 45 29 49V16Q19 12 9 15Z M55 15V48Q46 45 35 49V16Q45 12 55 15Z M16 19H21L20 35H17Z M16 38H21V42H16Z M43 20H48L47 29H44Z M42 34 46 30 50 34 46 38Z')
    + shade('M31 11H33V56H31Z'),
  custom: path('M5 11H30V16H5Z M43 11H59V16H43Z M33 6H40V21H33Z M5 29H13V34H5Z M26 29H59V34H26Z M16 24H23V39H16Z M5 47H34V52H5Z M47 47H59V52H47Z M37 42H44V57H37Z')
    + bevel('M33 6H35V20H33Z M16 24H18V38H16Z M37 42H39V56H37Z'),
  left: flip(right), right,
  settings: path('M26 2H38L40 10 45 12 52 8 56 12 52 19 54 24 62 26V38L54 40 52 45 56 52 52 56 45 52 40 54 38 62H26L24 54 19 52 12 56 8 52 12 45 10 40 2 38V26L10 24 12 19 8 12 12 8 19 12 24 10Z M44 32a12 12 0 1 0-24 0 12 12 0 1 0 24 0'),
  close: path('M8 15 15 8 32 25 49 8 56 15 39 32 56 49 49 56 32 39 15 56 8 49 25 32Z'),
  training: path('M61 32a29 29 0 1 0-58 0 29 29 0 1 0 58 0 M55 32a23 23 0 1 0-46 0 23 23 0 1 0 46 0 M49 32a17 17 0 1 0-34 0 17 17 0 1 0 34 0 M43 32a11 11 0 1 0-22 0 11 11 0 1 0 22 0 M38 32a6 6 0 1 0-12 0 6 6 0 1 0 12 0'),
  library: path('M4 11H16V57H4Z M20 5H33V57H20Z M35 13 47 9 61 53 50 57Z M7 17H13V20H7Z M23 11H30V14H23Z M7 47H13V50H7Z M23 47H30V50H23Z M48 45 55 43 56 46 49 48Z'),
  trophy: path('M14 6H50V11H62Q63 33 45 35L36 43V49L48 53V58H16V53L28 49V43L19 35Q1 33 2 11H14Z M8 16Q8 26 16 29L14 16Z M56 16Q56 26 48 29L50 16Z M32 12 38 21 32 30 26 21Z')
    + bevel('M14 6H50V9H14Z M16 53H48V55H16Z'),
  shield: path('M32 3Q48 12 58 12C58 38 51 50 32 61 13 50 6 38 6 12Q16 12 32 3Z')
    + shade('M32 10Q42 16 52 17Q51 42 32 54Z') + bevel('M32 10Q22 16 12 17Q13 42 32 54Z'),
  back: path('M3 32 27 8 34 15 22 27H60V37H22L34 49 27 56Z'),
  camera: path('M7 16H17L22 8H42L47 16H57Q62 16 62 21V50Q62 55 57 55H7Q2 55 2 50V21Q2 16 7 16Z M47 35a15 15 0 1 1-30 0 15 15 0 1 1 30 0 M42 35a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M50 22H57V26H50Z')
    + bevel('M22 8H42L44 11H20Z M25 35Q25 28 32 28Q28 31 25 35Z'),
  shop: path('M9 7H55L62 23Q57 34 47 26Q40 34 32 26Q24 34 17 26Q7 34 2 23Z M9 32H15V52H27V37H39V52H49V32H55V57H9Z')
    +bevel('M12 10H22L18 23H6ZM29 10H35L37 23H27ZM42 10H52L58 23H46Z'),
  // Left laurel. Mirror the entire SVG for the right side of the button.
  laurel: path('M46 62Q-9 53 19 12Q-4 51 46 60Z')
    + path('M17 16Q15 7 28 1Q25 12 17 16Z M13 24Q5 20 10 9Q16 16 13 24Z M10 34Q1 31 2 20Q9 25 10 34Z M13 44Q3 42 1 33Q11 36 13 44Z M20 52Q10 53 5 46Q15 45 20 52Z M31 58Q21 64 14 56Q24 54 31 58Z')
    + path('M13 24Q15 15 25 13Q21 22 13 24Z M10 34Q12 25 22 23Q18 32 10 34Z M13 44Q12 35 21 30Q21 39 13 44Z M20 52Q16 43 23 38Q26 46 20 52Z M31 58Q22 53 27 43Q33 49 31 58Z M42 61Q34 59 33 49Q42 53 42 61Z'),
};

let serial = 0;

export function warIconGradient(id: string) {
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="60">
      <stop stop-color="var(--wt-icon-top,#ffedaf)"/>
      <stop offset=".47" stop-color="var(--wt-icon-mid,#efbd60)"/>
      <stop offset="1" stop-color="var(--wt-icon-bottom,#ca7a29)"/>
    </linearGradient></defs>`;
}

/** Inline SVG paint servers share the document's ID space. Lists can use
 * a common gradient to keep repeated renders small and deterministic. */
export function warIcon(name: string, sharedGradient?: string): string {
  const key = Object.hasOwn(icons, name) ? name : 'shield';
  const id = sharedGradient ?? `wt-gold-${++serial}`;
  return `<svg class="wt-icon" data-icon="${key}" aria-hidden="true" width="1em" height="1em" viewBox="0 0 ${key === 'laurel' ? 48 : 64} 64">
    ${sharedGradient ? '' : warIconGradient(id)}
    <g fill="url(#${id})">${icons[key]}</g>
  </svg>`;
}

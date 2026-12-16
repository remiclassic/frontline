export type AtlasPlace = {
  id: string;
  name: string;
  description: string;
  landmark: string;
} & ({territory:true}|{territory?:false;x:number;y:number});

export type GuidePlace=Pick<AtlasPlace,'id'|'name'|'description'|'landmark'|'territory'>;
export const warcamp:GuidePlace={
  id:'warcamp', name:'Golden Crown Warcamp', landmark:'Valen Kingdoms',
  description:'East of Oakheart Keep, the company gathers at the Grand War Table. Follow the stone avenue from Crown Gate past the hearth to the red steps of the citadel.',
};

// Only the world overview uses printed label positions from page 5.
// The nine territory names follow the buildings at every camera angle.
export const places = [
  {
    id: 'valen', name: 'Valen Kingdoms', x: 642, y: 363,
    landmark: 'Golden Crown Warcamp',
    description: 'Orchards and river towns surround the Golden Crown’s Warcamp. From Frostline to the Broken Coast, the roads of the Western Theater still follow the stonework of a much older empire.',
  },
  {
    id: 'northborn', name: 'Northborn Homelands', x: 615, y: 182,
    landmark: 'Fortified mountain passes',
    description: 'Mountain clans keep the passes open between fortress towns. Around their hearths, the Frostborn still tell the story of the Sundering.',
  },
  {
    id: 'frostreach', name: 'Frostreach', x: 790, y: 86,
    landmark: 'Frostfall',
    description: 'Far beyond the northern passes, snow fills the streets of Frostfall. A few windows still shine in the city so many families left behind.',
  },
  {
    id: 'great-tundra', name: 'Great Tundra', x: 953, y: 200,
    landmark: 'Abandoned research stations',
    description: 'The wind erases tracks almost as soon as they cross the steppe. Old stations and solitary shrines stand above settlements dug into the frozen ground.',
  },
  {
    id: 'heartlands', name: 'Heartlands', x: 967, y: 352,
    landmark: 'River bridges',
    description: 'Rivers divide the farmland around the old imperial capital. Several kingdoms claim its legacy, and few agree on who should hold the bridges.',
  },
  {
    id: 'durn', name: 'Durn Mountains', x: 938, y: 497,
    landmark: 'Deep galleries',
    description: 'Generations of Durn engineers cut passages through the dark mountain stone. The oldest galleries run well beyond the edge of any surface survey.',
  },
  {
    id: 'southern-expanse', name: 'Southern Expanse', x: 683, y: 598,
    landmark: 'Giant sundials',
    description: 'Sand drifts across the fields that once fed the cities of the south. Great stone dials still cast their shadows beside the observatories.',
  },
  {
    id: 'wreckers-coast', name: 'Wreckers Coast', x: 661, y: 788,
    landmark: 'Ship graveyards',
    description: 'The broken hulls of evacuation ships lie among the wrecks of older expeditions. From the headlands, their masts look like a forest at sea.',
  },
  {
    id: 'sunken-vale', name: 'Sunken Vale', x: 963, y: 646,
    landmark: 'Drowned streets',
    description: 'At high water only the towers show. On the lowest tides, roads emerge from the shallows and lead all the way to the old city gates.',
  },
  {
    id: 'eldren', name: 'Eldren Woodlands', x: 1224, y: 262,
    landmark: 'Forest temples',
    description: 'Ancient roots cradle the temples beneath the canopy. Eldren healers have studied the magic of living things here since before the First Kingdom.',
  },
  {
    id: 'forbidden-peaks', name: 'Forbidden Peaks', x: 1287, y: 156,
    landmark: 'High sanctuaries',
    description: 'Smoke curls from the black ridges above the forest. High among the crags stand the sanctuaries where imperial engineers once worked in seclusion.',
  },
  {
    id: 'ashkin', name: 'Ashkin Wastes', x: 1358, y: 394,
    landmark: 'Volcanic forges',
    description: 'Rivers of fire thread the basalt slopes. Ashkin smiths draw heat from the mountains and know the properties of fire amber better than anyone.',
  },
  {
    id: 'black-marsh', name: 'Black Marsh', x: 1308, y: 522,
    landmark: 'Marsh bell towers',
    description: 'In the fog, boat crews steer by the sound of bells. Some swear they have heard a tower ring long after its keeper vanished.',
  },
  {
    id: 'shattered-isles', name: 'Shattered Isles', x: 1552, y: 180,
    landmark: 'Chained islands',
    description: 'Harbours hang over open water on islands held by great chains. Smugglers and descendants of imperial navigators share the routes through the sky.',
  },
  {
    id: 'jadewind', name: 'Jadewind Isles', x: 1230, y: 715,
    landmark: 'Mountain temples',
    description: 'Temple kingdoms rise above the island ports. Their gardens and painted roofs belong to the same tradition that gives Bellgarden its distinctive skyline.',
  },
  {
    id: 'abyssal-sea', name: 'Abyssal Sea', x: 1579, y: 596,
    landmark: 'Great whirlpool',
    description: 'Beyond the eastern islands, the sea turns in a vast spiral. Even veteran pilots give the waters where the leviathans surface a wide berth.',
  },
  {
    id: 'oakheart', name: 'Oakheart Keep', territory: true,
    landmark: 'Royal sawmill',
    description: 'Three walls span the wooded valley above the orchard tracks. On Bell Day, the towns listen for the call from Oakheart and ring their replies.',
  },
  {
    id: 'frost', name: 'Frostline', territory: true,
    landmark: 'Wintergreen garden',
    description: 'A frozen river winds between steep ridges. At the first thaw, families in the pass carry their kettles down to the water for wintergreen tea.',
  },
  {
    id: 'frostwatch', name: 'Frostwatch Citadel', territory: true,
    landmark: 'Silver forge',
    description: 'The road winds uphill through three snowbound courts. Between the watchtowers, split gold seals catch the last of the winter light.',
  },
  {
    id: 'valley', name: 'Green Valley', territory: true,
    landmark: 'Orchard',
    description: 'A stone bridge joins the two farming banks. Ask for a striped apple on either side of the river and you’ll hear two different names.',
  },
  {
    id: 'iron', name: 'Iron District', territory: true,
    landmark: 'Foundry',
    description: 'Tall tenements crowd the streets between the rail yards. On parade night, candlelight shines through the patterns punched into sheets of scrap metal.',
  },
  {
    id: 'alpine', name: 'Alpine Divide', territory: true,
    landmark: 'Fir mill',
    description: 'Fir woods give way to meadows around a high glacial lake. Each spring the mountain stream carries news from the shelters down to the valley.',
  },
  {
    id: 'coast', name: 'Broken Coast', territory: true,
    landmark: 'Apothecary quay',
    description: 'Fishing boats round the lighthouse point on their way into harbour. Sailors heading out take a pinch of salt from the bowl on the quay.',
  },
  {
    id: 'dust', name: 'Dust Basin', territory: true,
    landmark: 'Canyon mine',
    description: 'Dunes surround the walled market town and its lone oasis. A copper cup hangs by a silver chain at the last well before the flats.',
  },
  {
    id: 'sunstone', name: 'Sunstone Fortress', territory: true,
    landmark: 'Sun terraces',
    description: 'Broad sandstone walls shade the fountain courts. On feast days the smell of saffron bread drifts out from the eight ovens in the square.',
  },
] as const satisfies readonly AtlasPlace[];

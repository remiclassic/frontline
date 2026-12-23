import { dailyContract, kingdom, type Kingdom } from '../core/Kingdom';
import { keeps, regions, type Realm } from '../core/Realm';
import { MAPS } from '../world/maps';

const manuscripts=[
  ['The Bellmaker’s Leaf',
    'On the morning of the first bell, the oak split. Everyone heard the crack. Only the smallest mouse heard the answering knock.',
    'A family of woodpeckers had built in the beam. The millwrights left their tools, ate their lunch and found another tree.',
    'Now each new bell bears a little carved leaf. Tap it twice before you ring. Give the neighbours a chance to answer.'],
  ['Tea for the Ferryman',
    'In the high pass, spring begins with a kettle. The ferryman sets it on a stone beside the frozen river and waits.',
    'Sunlight bounces from a hundred scraps of polished tin. Each cottage turns a little mirror toward the stone.',
    'Long before the ice breaks, there is hot wintergreen tea. The first cup is poured into the river to wake it.'],
  ['The Missing Hour',
    'Every silver bell at the citadel sounds the hour except one. The little bell over the kitchen is eight minutes late.',
    'A young smith filed its wheel until the night watch could come down the stairs, sit and eat a bowl of soup together.',
    'The captain caught her with the file. He supplied a larger bowl. Nobody has touched the mechanism since.'],
  ['Two Names for an Apple',
    'On the western bank the striped apples are called Sunthreads. Across the river they are known as Fox Paws.',
    'After a flood the orchard keeper grafted one bough from each shore onto a little tree beside the bridge.',
    'The new apples proved entirely green. The children named them Crocodiles, ending the dispute to nobody’s satisfaction.'],
  ['Pinpricks of Light',
    'The foundry once charged a penny for every lamp it stamped. For a family of field mice, light was a serious expense.',
    'An apprentice brought home the punched sheets that went for scrap. With a candle behind them they made a thousand stars.',
    'On parade night the lamps are turned down low. You can still see the old constellations drifting through the streets.'],
  ['The Wreath Post',
    'Each spring a fir wreath tumbles down the mountain stream. Inside the braided twigs sits a tightly stoppered bottle.',
    'There is always a note from the highest shelter. It says how much flour is left and who is coming down the pass.',
    'One spring the bottle contained a drawing of three kittens. The valley sent up a sled of blankets and a larger bottle.'],
  ['A Measure of Salt',
    'A sailor leaving the quay takes a pinch of salt from the harbour bowl. The bowl is wide enough to bathe a small shrew.',
    'Once a ship found itself becalmed for eleven days. Its cook planted mint in a cracked teapot to cheer the crew.',
    'They brought it ashore alive. These days a fresh leaf goes with every pinch of salt, all from the same teapot.'],
  ['The Stranger’s Cup',
    'At the last well before the flats, a copper cup hangs on a silver chain. A traveller once tried to take it.',
    'Under the rim she read a hundred names, each scratched in a different hand. The very last was her grandmother’s.',
    'She added her own and left the cup. When the copper wears thin, the smiths melt it into the next one.'],
  ['The Ninth Loaf',
    'Eight ovens warm the square at Sunstone. On feast day each baker saves a little saffron dough for the ninth loaf.',
    'A stranger kneads it and chooses an oven. If no strangers have arrived by noon, someone walks out to the road.',
    'The first traveller to taste all eight ovens was a patient tortoise. It took her forty summers. She preferred the third.'],
];
const clues=['Finish the local market errand.','Upgrade this settlement.','Link a trade route here or complete a daily contract here.'];
export function collected(k:Kingdom,i:number) {
  // The three castle merchants can fill missing leaves even after the last
  // siege. A five-battle victory needn't cut off the whole eastern library.
  if(keeps.every(j=>k.towns[j].helped))return [true,true,true];
  const town=k.towns[i];
  return [town.helped,town.level>0,!!town.seal||k.roads.some(road=>road.includes(i))];
}
export const pages=(k:Kingdom)=>k.towns.reduce((n,_,i)=>n+collected(k,i).filter(Boolean).length,0);
export function chronicle(k:Kingdom,selection:number) {
  const book=manuscripts[selection],read=collected(k,selection);
  return `<div class="realmDispatch">Complete the three castle market errands to unlock every missing page. Castle errands · ${keeps.filter(j=>k.towns[j].helped).length}/3</div>
    <section class="chronicle"><div role="group" aria-label="Regional books">
    ${regions.map((id,i)=>`<button data-act="realm-book" data-v="${i}" aria-pressed="${selection===i}">
      ${MAPS[id].name}<span>${collected(k,i).filter(Boolean).length}/3</span></button>`).join('')}
    </div><article aria-live="polite">
      <small>${MAPS[regions[selection]].name} · Local tales</small><h4>${book[0]}</h4>
      ${read.map((open,index)=>`<section class="${open?'':'locked'}"><b>${['I','II','III'][index]}</b><p>${open?book[index+1]:clues[index]}</p></section>`).join('')}
    </article></section>`;
}
export function contractPanel(r:Realm) {
  const offer=dailyContract(r);
  return `<aside class="realmOrder"><b>Daily contract · ${offer.title}</b>
    ${offer.paid?'Completed today. A new contract arrives at local midnight.':offer.goal+' Earn 2 stores, 3 '+offer.good+' and a regional journal page.'}
    <small>Completed ${r.kingdom?.contracts??0}</small></aside>`;
}

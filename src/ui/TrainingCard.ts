import { DRILLS, type TrainingProgress } from '../core/Training';
import { trainingHonors } from '../core/TrainingHonors';
import { EMBLEM } from './Icons';
import { trainingMedal } from './TrainingMedals';

const cream = '#fff4dc', gold = '#ffd285', muted = '#b2bdca';
const serif = 'Georgia, "Times New Roman", serif', sans = 'Bahnschrift, "Segoe UI", sans-serif';
const tierColors = { bronze: '#ffad77', silver: '#dbeaff', gold };

async function image(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
const svg = (markup: string) => image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup));

/** Draw a fixed-size, local keepsake, independent of the player's screen size and HUD settings. */
export async function downloadTrainingCard(progress: TrainingProgress, name: string): Promise<void> {
  const { sections, complete, featured, title } = trainingHonors(progress);
  const count = progress.count;
  const [map, emblem, medals, crown] = await Promise.all([
    image(import.meta.env.BASE_URL + 'training/grounds.webp').catch(() => null),
    svg(EMBLEM.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" color="${gold}" width="64" height="64" `)),
    Promise.all(sections.map(s => s.tier && svg(trainingMedal(s.group, s.tier, 'card' + s.group)))),
    complete ? svg(trainingMedal('Crown', 'gold', 'cardCrown')) : null,
  ]);
  const selected = sections.findIndex(s => s.group === featured);
  const hero = selected < 0 ? crown : medals[selected];
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 900;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Could not draw the training record.');

  const text = (str: string, x: number, y: number, font: string, color: string, tracking = 0, width = 1000) => {
    c.font = font;
    c.fillStyle = color;
    c.letterSpacing = tracking + 'px';
    c.fillText(str, x, y, width);
  };
  const diamond = (x: number, y: number, r: number) => {
    c.fillStyle = gold;
    c.fill(new Path2D(`M${x} ${y-r}l${r} ${r} -${r} ${r} -${r} -${r}Z`));
  };

  // Keep the center of the painted map visible behind the player's banner.
  c.fillStyle = '#24384a';
  c.fillRect(0, 0, 1600, 900);
  if (map) {
    const h = 1600 * map.height / map.width;
    c.drawImage(map, 0, (460 - h) / 2, 1600, h);
  }
  const veil = c.createLinearGradient(0, 0, 1520, 0);
  veil.addColorStop(0, '#091220');
  veil.addColorStop(.46, '#091220e8');
  veil.addColorStop(.8, '#09122029');
  veil.addColorStop(1, '#09122088');
  c.fillStyle = veil;
  c.fillRect(0, 0, 1600, 900);
  const shade = c.createLinearGradient(0, 0, 0, 900);
  shade.addColorStop(0, '#0a111c52');
  shade.addColorStop(.24, '#0a111c00');
  shade.addColorStop(.51, '#101c2b');
  shade.addColorStop(.68, '#192737');
  shade.addColorStop(1, '#09121e');
  c.fillStyle = shade;
  c.fillRect(0, 0, 1600, 900);

  c.drawImage(emblem, 88, 68, 62, 62);
  text('FRONTLINE', 166, 110, 'bold 31px ' + serif, cream, 4);
  diamond(435, 99, 6);
  text('TRAINING RECORD', 467, 108, 'bold 24px ' + sans, gold, 4);
  const player = name.trim().replace(/\s+/gu, ' ') || 'Commander';
  c.font = 'bold 92px ' + serif;
  c.letterSpacing = '0px';
  const size = Math.max(44, 92 * Math.min(1, 946 / c.measureText(player).width));
  c.shadowColor = '#030711ab';
  c.shadowBlur = 14;
  text(player, 92, 241, 'bold ' + size + 'px ' + serif, cream, 0, 946);
  text(title, 96, 303, 'italic bold 42px ' + serif, gold, 0, 946);
  c.shadowBlur = 0;
  text(`${count} / ${DRILLS.length} DRILLS`, 96, 388, 'bold 25px ' + sans, cream, 2);
  const step = 482 / DRILLS.length;
  for (let i = 0; i < DRILLS.length; i++) {
    c.fillStyle = i < count ? gold : '#586475';
    c.fillRect(334 + step * i, 369, step - 3, 17);
  }
  c.textAlign = 'center';
  if (hero) {
    c.save();
    c.shadowColor = '#000b';
    c.shadowBlur = 24;
    c.shadowOffsetY = 10;
    const flag = new Path2D('M1180 0H1480V346L1330 419 1180 346Z');
    c.fillStyle = '#101d30eb';
    c.fill(flag);
    c.strokeStyle = '#dcaf6d';
    c.lineWidth = 3;
    c.stroke(flag);
    c.drawImage(hero, 1234, 59, 192, 252);
    c.restore();
    text((sections[selected]?.group ?? 'Crown').toUpperCase(), 1330, 353, 'bold 25px ' + sans, gold, 4, 240);
  }

  c.fillStyle = '#bf9458';
  c.fillRect(33, 458, 1534, 2);
  diamond(800, 459, 10);
  sections.forEach(({ group, tier, done, total, unit, earned, goal }, i) => {
    const x = 58 + (i + .5) * 1484 / sections.length;
    const medal = medals[i];
    c.save();
    c.translate(x, 596);
    if (medal) {
      c.shadowColor = '#030810';
      c.shadowBlur = 16;
      c.shadowOffsetY = 8;
      c.drawImage(medal, -72, -96, 144, 189);
    } else {
      // An empty socket and padlock cannot be mistaken for a silver medal.
      c.beginPath();
      c.arc(0, 20, 60, 0, Math.PI * 2);
      c.fillStyle = '#101b2a';
      c.fill();
      c.strokeStyle = '#495668';
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = c.strokeStyle = '#7c8897';
      c.lineWidth = 7;
      c.stroke(new Path2D('M-14 13V3a14 14 0 0 1 28 0V13'));
      c.fill(new Path2D('M-22 11H22V46H-22Z M-3 37V30a6 6 0 1 1 6 0V37Z'), 'evenodd');
    }
    c.restore();
    text(group, x, 747, 'bold 31px ' + serif, tier ? cream : muted, 0, 198);
    const label = tier ? tier.toUpperCase() : 'LOCKED';
    const tally = unit === 'step' && earned && !done ? `${earned}/${goal} STEPS` : `${done}/${total}`;
    text(`${label}  ·  ${tally}`, x, 796, 'bold 22px ' + sans, tier ? tierColors[tier] : muted, 1, 194);
  });
  c.strokeStyle = '#dfb875';
  c.lineWidth = 3;
  c.strokeRect(22, 22, 1556, 856);
  c.lineWidth = 1;
  c.strokeRect(32, 32, 1536, 836);
  for (const x of [32, 1568]) for (const y of [32, 868]) diamond(x, y, 10);

  const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!png) throw new Error('Could not save the training record.');
  const link = document.createElement('a');
  link.download = 'Frontline-training-record.png';
  link.href = URL.createObjectURL(png);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

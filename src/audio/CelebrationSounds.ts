import type { SignatureId } from '../core/Celebrations';
import type { AudioManager } from './Audio';
import type { Position } from './LandscapeAudio';
import recording from './celebrations.mp3?url';
import slices from './celebrations.json';

type Sample = keyof typeof slices;
type Beat = readonly [seconds:number, sound:Sample, gain:number, rate?:number];
type Performance = SignatureId | 'cheer' | 'clap';

// Contacts follow CelebrationMotion. A brush starts just before its apex.
// Keep the musical answers brief enough to leave room for the camp score.
const tracks:Record<Performance,readonly Beat[]> = {
  'fox-flourish': [[.65,'tap',.24,.94],[1.37,'sweep',.2],[2.25,'yip',.19,.97]],
  'fox-trot': [[.98,'tap',.29],[1.49,'tap',.23,1.09],[1.77,'tap',.28],[2.29,'tap',.32,.95],[2.74,'yip',.17]],
  'fox-crown': [[1.22,'sweep',.19],[1.4,'yip',.16],[2.21,'chime',.25,1.18]],

  'badger-drum': [[.23,'chest',.34],[.5,'chest',.28,.93],[.79,'chest',.35],[1.06,'chest',.29,1.04],[1.29,'chest',.39],[1.82,'stomp',.45]],
  'badger-lift': [[.75,'dig',.26,.86],[2.29,'heave',.22],[2.74,'chest',.38,.87]],
  'badger-dig': [[.55,'dig',.24],[.83,'dig',.29],[1.11,'dig',.25,1.05],[1.39,'dig',.31],[2.42,'heave',.21,1.12]],

  'rabbit-thump': [[.55,'heel',.39],[1.24,'heel',.47,.95],[1.64,'heart',.23,1.12]],
  'rabbit-heart': [[.8,'hop',.21],[1.12,'heel',.38],[1.72,'sweep',.12],[2.5,'heart',.27]],
  'rabbit-kicks': [[.5,'sweep',.16,1.21],[1.17,'sweep',.18,1.24],[1.79,'sweep',.17,1.2],[2.53,'sweep',.21,1.26],[2.68,'hop',.22]],

  'otter-ripple': [[.5,'drop',.27,.92],[1.25,'drop',.29],[1.9,'drop',.31,1.12]],
  'otter-shell': [[1.07,'drop',.23,1.1],[2.1,'tap',.26],[2.14,'drop',.3,.94]],
  'otter-swim': [[.68,'splash',.3,.93],[1.46,'splash',.33],[2.14,'drop',.21],[2.39,'drop',.25,1.14]],

  'stag-antlers': [[1.54,'horn',.24],[2.42,'call',.26]],
  'stag-prance': [[.72,'hoof',.38],[1.43,'hoof',.36],[2.18,'hoof',.43],[2.77,'horn',.21]],
  'stag-call': [[.74,'horn',.23],[1.65,'call',.28],[2.49,'call',.105]],

  'owl-wings': [[.94,'wing',.23,.88],[1.78,'wing',.27,.93],[2.39,'hoot',.25]],
  'owl-peek': [[.6,'peek',.21],[1.29,'peek',.24],[2.21,'hoot',.29]],
  'owl-clock': [[.21,'tap',.15,1.2],[.63,'tap',.17,.92],[1.02,'tap',.16,1.2],[1.4,'tap',.18,.92],[1.79,'tap',.17,1.2],[2.59,'chime',.27]],

  'squirrel-shuffle': [[.34,'nut',.27],[.62,'nut',.3],[.88,'nut',.27],[1.16,'nut',.34],[2.19,'branch',.18,1.12]],
  'squirrel-spring': [[.59,'branch',.16],[.87,'nut',.31],[1.67,'branch',.19,1.12],[1.99,'nut',.36]],
  'squirrel-swing': [[.65,'nut',.29],[1.07,'nut',.32],[1.49,'nut',.34],[2.3,'branch',.2,1.19]],

  'beaver-timber': [[.66,'log',.36],[1.44,'log',.39,.92],[2.04,'fall',.34]],
  'beaver-stack': [[.65,'log',.34,.86],[1.28,'log',.37],[1.9,'log',.41,1.1],[2.61,'tap',.19]],
  'beaver-roll': [[.42,'log',.26],[.74,'log',.31,1.1],[1.04,'log',.27],[1.39,'log',.32,1.11],[2.3,'log',.46,.81]],

  // One voice, or one pair of hands. Let the last clap trail off.
  cheer: [[.31,'cheer',.265]],
  clap: [[.22,'clap',.235],[.72,'clap',.21],[1.19,'clap',.26],[1.7,'clap',.22],[2.17,'clap',.17]],
};

type Decoder = Pick<BaseAudioContext,'createBuffer'|'decodeAudioData'>;
export class CelebrationSounds {
  private next:Partial<Record<Sample,number>> = {};
  ready:Promise<boolean> = Promise.resolve(false);

  constructor(private audio:Pick<AudioManager,'play'>) {}

  build(ctx:Decoder, buffers:Record<string,AudioBuffer>) {
    this.ready = this.load(ctx,buffers).catch(()=>false);
  }

  private async load(ctx:Decoder, buffers:Record<string,AudioBuffer>) {
    const response = await fetch(recording);
    if (!response.ok) return false;
    const bank = await ctx.decodeAudioData(await response.arrayBuffer());
    const source = bank.getChannelData(0), scale = bank.sampleRate/44100;
    const clips:Record<string,AudioBuffer> = {};
    for (const [name,takes] of Object.entries(slices)) {
      for (const [i,[offset,length]] of takes.entries()) {
        const start = Math.round(offset*scale), n = Math.round(length*scale);
        if (start+n>source.length) return false;
        const clip = ctx.createBuffer(1,n,bank.sampleRate);
        const data = clip.getChannelData(0);
        data.set(source.subarray(start,start+n));
        const fade = Math.round(.002*bank.sampleRate);
        for (let j=0;j<fade;j++) {
          data[j] *= j/fade;
          data[n-1-j] *= j/fade;
        }
        clips['celebration-'+name+i] = clip;
      }
    }
    Object.assign(buffers,clips);
    return true;
  }

  // Trigger only contacts crossed by this frame. No future sounds can leak
  // past a cancelled gesture, a scene change or a replay jump.
  tick(id:string, age:number, dt:number, origin?:Position, level=1, voice=0) {
    if (!(dt>0 && dt<=.2 && age>=0 && level>0) || !Object.hasOwn(tracks,id)) return;
    const now = age+1e-6;
    for (const [at,name,gain,rate=1] of tracks[id as Performance]) {
      if (at>now) break;
      if (at<=now-dt) continue;
      const count = slices[name].length;
      const take = this.next[name] ?? Math.abs(voice)%count;
      this.next[name] = (take+1)%count;
      // Small differences in body size, with a steady pitch within a phrase.
      const colour = 1 + ((Math.abs(voice)*7)%9-4)*.006;
      this.audio.play('celebration-'+name+take,'sfx',level*gain,rate*colour,
        origin?.x,origin ? origin.y+1.1 : undefined,origin?.z,7,16);
    }
  }
}

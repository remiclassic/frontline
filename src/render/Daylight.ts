import { Color, MathUtils } from 'three/webgpu';
import type { TimeOfDay } from '../config';

export const startHour: Record<TimeOfDay, number> = { morning:8, afternoon:16.5, sunset:18.75, night:23 };
export const dayMinutes=36;

type Key = {
  hour:number; dir:[number,number,number]; sun:number; sunI:number; sky:number; ground:number; hemiI:number;
  hor:number; mid:number; zen:number; exp:number; cloud:number; fog:number; night:number;
};

// Solar and lunar keys. Keep rich blue in the shadow fill through the night.
const night:Key={hour:0,dir:[.48,.72,-.44],sun:0x8eaef8,sunI:.84,sky:0x6f88c0,ground:0x383455,hemiI:1.02,
  hor:0x394679,mid:0x18284d,zen:0x080e24,exp:1.18,cloud:0x253362,fog:.82,night:1};
export const DAY:Key[]=[
  night,
  {...night,hour:4.4,dir:[.48,.26,.39]},
  {hour:5.7,dir:[.89,.11,.5],sun:0xff9972,sunI:1.18,sky:0x99afe9,ground:0x8b575a,hemiI:1.08,
    hor:0xffaf98,mid:0x827db6,zen:0x393c84,exp:1.13,cloud:0xffac91,fog:.83,night:.32},
  {hour:8,dir:[.72,.39,.45],sun:0xffd6a7,sunI:2.71,sky:0xb7d7ff,ground:0x866654,hemiI:1.18,
    hor:0xf6d7be,mid:0x94b0d9,zen:0x4a72ba,exp:1.05,cloud:0xffe5db,fog:.94,night:0},
  {hour:12,dir:[.02,1,.34],sun:0xffefda,sunI:2.84,sky:0xc3d9ee,ground:0x916d51,hemiI:1.2,
    hor:0xc5d8e9,mid:0x71a6de,zen:0x345d9d,exp:1,cloud:0xfff8ed,fog:1.14,night:0},
  {hour:16.5,dir:[-.893,.447,.842],sun:0xffd69e,sunI:3.72,sky:0xb8d4ff,ground:0xaa7056,hemiI:1.33,
    hor:0xfbdac4,mid:0x7894cd,zen:0x3d5295,exp:1.085,cloud:0xffdfc9,fog:1.06,night:0},
  {hour:18.75,dir:[-.89,.21,.35],sun:0xffac70,sunI:2.75,sky:0xb3c1f2,ground:0x905957,hemiI:1.19,
    hor:0xffb880,mid:0xac87b9,zen:0x434885,exp:1.14,cloud:0xffad82,fog:.98,night:.19},
  {hour:19.6,dir:[-.87,.13,-.28],sun:0xff9174,sunI:.76,sky:0x929edf,ground:0x744358,hemiI:1.15,
    hor:0xe58079,mid:0x665e9c,zen:0x292b6e,exp:1.15,cloud:0xc88192,fog:.86,night:.68},
  {...night,hour:21,dir:[-.37,.63,-.57]},
  {...night,hour:24}
];

/** Sample the light's position independently of the slower sky and weather updates. */
export function solarArc(hour:number, valley=false) {
  const h=((hour%24)+24)%24;
  const i=DAY.findIndex(k=>k.hour>h);
  const a=DAY[i-1],b=DAY[i], t=(h-a.hour)/(b.hour-a.hour);
  const x=MathUtils.lerp(a.dir[0],b.dir[0],t);
  const y=MathUtils.lerp(a.dir[1],b.dir[1],t);
  const z=MathUtils.lerp(a.dir[2],b.dir[2],t);
  // The camp avenue points towards the western pass. Rotate the solar arc.
  const golden=valley ? MathUtils.smoothstep(h,14,17.4)*(1-MathUtils.smoothstep(h,18.3,19.8)) : 0;
  const dir=valley ? [
    MathUtils.lerp(-z,-.855,golden),
    MathUtils.lerp(y,.348+(17.65-h)*.088,golden),
    MathUtils.lerp(x,-1,golden),
  ] : [x,y,z];
  return {h,a,b,t,dir,golden};
}

export function skyLight({h,a,b,t,dir,golden}:ReturnType<typeof solarArc>) {
  const blend=(left:number,right:number)=>MathUtils.lerp(left,right,t);
  const color=(left:number,right:number)=>new Color(left).lerp(new Color(right),t).getHex();
  const d = {
    hour:h, dir,
    sun:color(a.sun,b.sun), sky:color(a.sky,b.sky), ground:color(a.ground,b.ground),
    hor:color(a.hor,b.hor), mid:color(a.mid,b.mid), zen:color(a.zen,b.zen), cloud:color(a.cloud,b.cloud),
    sunI:blend(a.sunI,b.sunI), hemiI:blend(a.hemiI,b.hemiI), exp:blend(a.exp,b.exp),
    fog:blend(a.fog,b.fog), night:blend(a.night,b.night)
  };
  if (!golden) return d;

  // Retain a cooler, sky-lit fill on the valley's shaded limestone at sundown.
  const mix=(a:number,b:number)=>MathUtils.lerp(a,b,golden);
  const tone=(a:number,b:number)=>new Color(a).lerp(new Color(b),golden).getHex();
  d.sun=tone(d.sun,0xffc78d);
  d.sunI=mix(d.sunI,4.72);
  d.sky=tone(d.sky,0xc1d5ff);
  d.ground=tone(d.ground,0x9a6872);
  d.hemiI=mix(d.hemiI,1.42);
  d.hor=tone(d.hor,0xffbb90);
  d.mid=tone(d.mid,0x788bc1);
  d.zen=tone(d.zen,0x183574);
  d.cloud=tone(d.cloud,0xffbd91);
  d.exp=mix(d.exp,1.03);
  return d;
}

export function daylight(hour:number) {
  return skyLight(solarArc(hour));
}

export function valleyLight(hour:number) {
  return skyLight(solarArc(hour,true));
}

/** Precipitation intensifies in bands. Thunderheads only form in liquid rain. */
export function shower(seconds:number, rain:boolean) {
  const wave=(Math.sin(seconds*.072)+Math.sin(seconds*.167+1.4)*.41)*.38+.51;
  const strength=MathUtils.clamp(wave,.16,1);
  const storm=rain ? MathUtils.smoothstep(strength,.62,.95) : 0;
  const strike=(seconds+3)%17;
  const flash=storm*Math.exp(-strike*6);
  return {strength,storm,flash};
}

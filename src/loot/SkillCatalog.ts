import { POWERS as abilities } from '../sim/Powers';

// Saved gear can refer to devices outside the active class ability bar.
const GADGETS={
  grapple:{name:'Windline',duration:4,cooldown:23,description:'Reel toward a point ahead, up to 16 m. Move 10% faster for 4s. Manual cast.'},
  sentry:{name:'Acorn sentry',duration:9,cooldown:40,description:'Plant a crystal turret. It pulses for 12 damage each second against one visible foot soldier within 18 m.'},
  bulwark:{name:'Amber barricade',duration:8,cooldown:43,description:'Plant a 5 m shield that blocks half the damage to allies on foot, up to 60 damage total.'},
  rally:{name:'Dawn banner',duration:9,cooldown:34,description:'Squadmates within 10 m recover 25% stamina per second and shake off suppression.'},
  recall:{name:'Hearth recall',duration:5,cooldown:85,description:'Return to camp and keep full stamina for 5s. Manual cast. Leave cargo behind before recalling.'},
  tracker:{name:'Trailseeker',duration:12,cooldown:36,description:'Place a sensor that tracks up to four nearby beasts within 90 m every two seconds.'},
  jammer:{name:'Static bloom',duration:4,cooldown:34,description:'Disrupt nearby foot soldiers within 12 m for 4s, suspending their attacks.'},
  cache:{name:'Waystation',duration:12,cooldown:45,description:'Place a supply station. Allies on foot within 5 m recover 30% of their maximum reserves once.'},
} as const;
export const POWERS={...abilities,...GADGETS};
export type PowerId=keyof typeof POWERS;

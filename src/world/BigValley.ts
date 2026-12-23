import { GREEN_VALLEY as base } from './maps';
import type { MapDef } from './MapDef';

// Private hunting ground. Keep the campaign region and workshop keys intact.
export const BIG_VALLEY:MapDef={
  ...base,id:'big-valley',name:'Big Valley',size:800,
  terrain:{...base.terrain,base:12,amp:22,river:undefined,hills:[
    {x:-90,z:145,h:21,r:82},{x:155,z:-170,h:24,r:105},
    {x:-215,z:-195,h:19,r:90},{x:245,z:165,h:22,r:100},
  ]},
  hq:[{x:-364,z:0},{x:364,z:0}],
  objectives:[
    base.objectives[0],{id:'B',name:'South orchard',x:80,z:215,r:22,site:'farm'},
    base.objectives[2],{id:'D',name:'High pasture',x:235,z:-85,r:22,site:'farm'},
  ],
  trenches:[],props:base.props.filter(p=>p.k==='house'||p.k==='fence'),
  roads:[[[-364,0],[-158,-45],[0,-10],[235,-85],[364,0]],[[0,-10],[80,215]]],
  vegetation:{...base.vegetation,rocks:0,forest:.36},
};

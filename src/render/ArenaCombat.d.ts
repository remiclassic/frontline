import {MeleeRig} from './MeleeRig';
import type {Fighter} from '../sim/Melee';
import type {Vector3} from 'three/webgpu';
import type {CrownArena} from '../warcamp/CrownArena';
export class ArenaCombatRig extends MeleeRig {
 static rack(arena:CrownArena,changed:boolean):void;
 static prepare(arena:CrownArena):void;
 static perform(rigs:Iterable<MeleeRig>):void;
 static beat(cam:import('three/webgpu').PerspectiveCamera,e:NonNullable<Fighter['execution']>,side:number):void;
 static sound(f:Fighter,play:(name:string,gain:number,pitch:number)=>void):void;
 events:import('../sim/Melee').MeleeEvent[];
 static impact(r:MeleeRig,at:Vector3,actor:Fighter):number;
}

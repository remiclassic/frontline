import { clamp, smoothstep } from '../core/math';
import type { Vehicle } from '../sim/Vehicle';
import { buildMotorLayers, loadVehicleBank, type Bed } from './VehicleBank';
import { Drivetrain, traffic, vehicleKind, type Ride, type VehicleScene } from './VehicleMotion';

type Listener = { x:number; y:number; z:number; yaw:number; indoor:number };
type Loop = { source:AudioBufferSourceNode; gain:GainNode; last:number };
type Buffers = Record<string, AudioBuffer>;
const motors = {
  rover:     { idle:'idle',   pitch:1,    pull:'pull', body:1 },
  medic:     { idle:'idle',   pitch:.87,  pull:'pull', body:.92 },
  amphibian: { idle:'diesel', pitch:.95,  pull:'pull', body:1 },
  truck:     { idle:'diesel', pitch:.79,  pull:'haul', body:1.13 },
  recovery:  { idle:'diesel', pitch:.73,  pull:'haul', body:1.08 },
  apc:       { idle:'diesel', pitch:.86,  pull:'haul', body:1.16 },
  tank:      { idle:'diesel', pitch:.69,  pull:'haul', body:1.25 },
  atv:       { idle:'idle',   pitch:1.24, pull:'bike', body:.81 },
  sidecar:   { idle:'idle',   pitch:1.08, pull:'bike', body:.93 },
} as const;

/** One persistent submix per vehicle, shared when the listener boards or
 * leaves it. Only start layers that can actually be heard. */
class VehicleVoice {
  private loops = new Map<Bed,Loop>();
  private filter: BiquadFilterNode;
  private pan: StereoPannerNode;
  private volume: GainNode;
  private drive = new Drivetrain();
  private doppler = 1;
  private pitch = 1;
  private local = false;
  private rail = 0;
  private bumpAt = 0;
  private nextRattle = 0;
  private altitude = 0;
  private now = 0;
  private ignitionUntil: number;
  private nextSurfaceCheck = 0;
  private groundType = 'dirt';

  constructor(private ctx: BaseAudioContext, output: AudioNode, private buffers: Buffers,
    private ride: Ride, ignition: boolean) {
    this.ignitionUntil = ignition ? ctx.currentTime+.45 : 0;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.Q.value = -3;
    this.pan = ctx.createStereoPanner();
    this.pan.channelCountMode = 'explicit';
    this.volume = ctx.createGain();
    this.volume.gain.value = 0;
    this.filter.connect(this.pan).connect(this.volume).connect(output);
    if (ride !== 'airship') {
      // Small tuning differences keep a fleet of the same model out of phase.
      this.pitch = 1 + .008*Math.sin(ride.id*4.73);
      this.altitude = ride.alt;
    }
  }

  private bed(name: Bed, gain: number, speed: number) {
    const buffer = this.buffers[name];
    if (!buffer || gain < .002) return;
    const t = this.now;
    let loop = this.loops.get(name);
    const rate = speed * this.doppler;
    if (!loop) {
      const source = this.ctx.createBufferSource(), level = this.ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = rate;
      level.gain.value = 0;
      source.connect(level).connect(this.filter);
      source.start(t, Math.random()*buffer.duration);
      loop = {source, gain:level, last:t};
      this.loops.set(name, loop);
    }
    loop.last = t;
    loop.source.playbackRate.setTargetAtTime(rate,t,.038);
    loop.gain.gain.setTargetAtTime(gain,t,.042);
  }

  private hit(name: string, gain: number, speed: number) {
    if (!this.local || !this.buffers[name]) return;
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    src.buffer = this.buffers[name];
    src.playbackRate.value = speed * (.97 + .06*Math.random());
    g.gain.value = gain;
    src.connect(g).connect(this.filter);
    src.start();
  }

  private position(v: Vehicle, ear: Listener, scene: VehicleScene) {
    const dx = v.pos.x-ear.x, dy = v.pos.y-ear.y, dz = v.pos.z-ear.z;
    const d = Math.hypot(dx,dy,dz), range = v.spec.move === 'air' ? 145 : 78;
    const pan = (dx*Math.cos(ear.yaw)-dz*Math.sin(ear.yaw))/Math.max(4,Math.hypot(dx,dz));
    // Use relative vehicle velocities so travelling in convoy, camera cuts
    // and switching seats cannot cause a false pitch sweep.
    const rider = scene.ride, enclosed = scene.cockpit;
    const own = rider && rider !== 'airship' ? rider.speed*(dx*Math.sin(rider.yaw)+dz*Math.cos(rider.yaw)) : 0;
    const approach = (v.speed*(dx*Math.sin(v.yaw)+dz*Math.cos(v.yaw))-own)/Math.max(1,d);
    this.doppler = clamp(343/(343-approach),.86,1.15);
    const t = this.now;
    this.pan.pan.setTargetAtTime(.88*pan,t,.034);
    const level = .79*13/(13+d) * (1-smoothstep(.57*range,range,d));
    this.volume.gain.setTargetAtTime(level*(enclosed ? .48 : 1-.35*ear.indoor),t,.062);
    this.filter.frequency.setTargetAtTime((enclosed ? 1700 : 8500-5900*ear.indoor)/(1+d/20),t,.075);
  }

  update(dt:number, listener:Listener, scene:VehicleScene) {
    const v = this.ride, t = this.ctx.currentTime, kind = vehicleKind(v);
    // The audio clock can advance during a single JS frame. All layers
    // touched in this update must have the same timestamp for retirement.
    this.now = t;
    this.local = v === scene.ride;
    if (!this.local && v !== 'airship') this.position(v,listener,scene);
    else {
      this.doppler = 1;
      this.pan.pan.setTargetAtTime(0,t,.035);
      this.volume.gain.setTargetAtTime(scene.cockpit ? .83 : 1,t,.06);
      this.filter.frequency.setTargetAtTime(scene.cockpit ? 1550 : 11800,t,.085);
    }

    if (v === 'airship' || kind === 'heli' || kind === 'airship' || kind === 'plane') {
      const speed = v === 'airship' ? 1 : Math.abs(v.speed)/v.spec.maxSpeed;
      const lift = v === 'airship' ? 0 : Math.max(0,v.lift);
      const power = v === 'airship' ? .8 : clamp(.6*Math.abs(v.throttle)+.45*lift+.36*speed,0,1);
      if (kind === 'heli') {
        this.bed('rotor', .16+.085*power, .94+.06*power);
        this.bed('heli', .28+.075*power, .91+.11*power);
      } else if (kind === 'plane') {
        this.bed('prop', .19+.18*power, .68+.59*power);
        this.bed('exhaust', .13+.1*power, .55+.53*power);
      } else {
        this.bed('rotor', .13+.08*power, .33+.05*power);
        this.bed('diesel', .18+.09*power, .77+.15*power);
      }
      if (this.local) this.bed('air', .18*speed+.065*lift, .64+.42*speed);
      if (v !== 'airship') {
        if (this.altitude > .12 && v.alt <= .12) this.hit('chassis',.29,.81);
        this.altitude = v.alt;
      }
    } else if (kind === 'mech') {
      const stride = Math.abs(v.speed)/v.spec.maxSpeed;
      this.bed('servo',.082+.12*stride,.7+.35*stride);
      this.bed('air',.083+.08*stride,.28+.13*stride);
    } else if (kind === 'train') {
      const speed = Math.abs(v.speed)/v.spec.maxSpeed;
      this.bed('steam', .33*Math.sqrt(speed), .34+.92*speed);
      this.bed('air', .1+.12*speed, .48);
      this.bed('road', .22*speed, .65);
      this.rail += Math.abs(v.speed)*dt;
      if (this.rail >= 4.3) {
        this.rail %= 4.3;
        this.hit('rail',.19+.12*speed,.79+.23*speed);
      }
    } else if (kind === 'boat' || kind === 'freighter') {
      const {fraction} = this.drive.update(dt,v,false);
      const pitch = kind === 'freighter' ? .72 : 1;
      this.bed('marine',.17+.21*this.drive.load,(.53+.61*this.drive.rev)*pitch);
      this.bed('exhaust',.13+.08*this.drive.rev,(.54+.55*this.drive.rev)*pitch);
      this.bed('wash',.27*Math.sqrt(fraction),.71+.43*fraction);
    } else {
      if (scene.surfaceAt && Math.abs(v.speed) > .1 && t >= this.nextSurfaceCheck) {
        this.groundType = scene.surfaceAt(v);
        this.nextSurfaceCheck = t + (this.local ? .09 : .22);
      }
      this.ground(dt,v,motors[kind],scene.surface ?? this.groundType);
    }

    // Let inactive textures fade before releasing their source. Keep a brief
    // grace period for fast transitions across terrain boundaries.
    for (const [name,loop] of this.loops) {
      if (loop.last === t) continue;
      loop.gain.gain.setTargetAtTime(0,t,.052);
      if (t-loop.last > .45) {
        loop.source.stop();
        this.loops.delete(name);
      }
    }
  }

  private ground(dt:number, v:Vehicle, motor:typeof motors[keyof typeof motors], surface:string) {
    const t = this.now, tracked = v.type === 'tank', bike = motor.pull === 'bike';
    const motion = this.drive.update(dt,v,!v.afloat && !tracked);
    const {fraction, speed, reverse, slip, stop, shifted, jolt} = motion;
    const {load, rev, shift} = this.drive;
    const rough = clamp((.6-v.mob)*2,0,1);
    const pitch = motor.pitch*this.pitch*(1+(.006+.024*rough)*Math.sin(t*12.6)+.003*Math.sin(t*4.1));
    const firingHz = 51+100*rev;
    const onPower = smoothstep(.04,.62,rev);
    const light = motor.idle === 'idle';
    if (this.ignitionUntil) {
      // Unlocking audio and starting the course can be the same click.
      // Allow a short decode window, but never crank after pulling away.
      const starter = light ? 'starter' : 'crank';
      if (t > this.ignitionUntil || speed > 1.5 || !this.local) this.ignitionUntil = 0;
      else if (this.buffers[starter]) {
        this.hit(starter,.32,bike ? 1.33 : light ? 1.09 : 1);
        this.ignitionUntil = 0;
      }
    }
    this.bed(motor.idle, (.2-(light ? .18 : .1)*onPower)*motor.body, pitch*Math.min(1.86,firingHz/(light ? 50 : 59)));
    this.bed('exhaust', motor.body*(.105+.11*rev+.095*load)*(1-.28*shift), pitch*firingHz/96);
    const recorded = bike ? 112 : motor.pull === 'haul' ? 102 : 130;
    this.bed(motor.pull, onPower*(.13+.16*load)*(1-.45*shift), pitch*firingHz/recorded);
    if (shifted) this.hit('gear',.15,.9+rev*.13);
    if (stop && !light) this.hit('brake',.18,.85);
    if (jolt && t > this.bumpAt) {
      this.hit('chassis',.42,tracked ? .74 : .95);
      this.bumpAt = t+.45;
    }
    if (rough && t >= this.nextRattle) {
      this.hit('gear',.12*rough,.65);
      this.nextRattle = t+.31+Math.random()*.48;
    }
    const roll = Math.sqrt(fraction)*smoothstep(0,1.2,speed);
    if (tracked) this.bed('tracks', (.174+.05*Math.abs(v.steer))*roll, .24+fraction);
    if (v.afloat || surface === 'water') {
      this.bed('wash', .34*roll, .74+fraction*.65);
      return;
    }
    const paved = surface === 'stone' || surface === 'wood';
    const soft = surface === 'snow' || surface === 'sand';
    const wet = surface === 'mud' || surface === 'wet';
    this.bed('road', (.18+.05*slip)*roll, .54+.56*fraction);
    const grit = wet ? .08 : soft ? .09 : surface === 'grass' ? .11 : .155;
    if (!paved) this.bed('grit', (grit+.12*slip)*roll, (soft ? .46 : .64)+.55*fraction);
    if (wet) this.bed('wash',.125*roll,.67+.28*fraction);
    if (!tracked && paved) this.bed('scrub', .124*slip, .57+.21*fraction);
    if (this.local) {
      if (reverse) this.bed('servo', .128*roll, .68+1.9*fraction);
      this.bed('air', .104*fraction*fraction, .84+.46*fraction);
    }
  }

  stop(parking: boolean) {
    const t = this.ctx.currentTime;
    if (parking) this.hit('gear',.2,.65);
    this.volume.gain.setTargetAtTime(0,t,parking ? .081 : .032);
    for (const {source} of this.loops.values()) {
      if (parking) source.playbackRate.setTargetAtTime(.29,t,.165);
      source.stop(t+(parking ? .62 : .25));
    }
  }
}

export class VehicleAudio {
  readonly ready: Promise<boolean>;
  private voices = new Map<Ride,VehicleVoice>();
  private nearby: Vehicle[] = [];
  private selectAt = 0;
  private running = new WeakSet<Vehicle>();

  constructor(private ctx:BaseAudioContext, private output:AudioNode, private buffers:Buffers) {
    buildMotorLayers(ctx,buffers);
    this.ready = loadVehicleBank(ctx,buffers).catch(() => false);
  }

  stop() {
    for (const voice of this.voices.values()) voice.stop(false);
    this.voices.clear();
    this.nearby.length = 0;
    this.selectAt = 0;
  }

  update(dt:number, scene:VehicleScene | undefined, ear:Listener) {
    const t = this.ctx.currentTime, ride = scene?.ride;
    if (!scene?.nearby?.length) {
      this.nearby.length = 0;
      this.selectAt = 0;
    }
    else if (t >= this.selectAt) {
      this.nearby = traffic(scene,this.voices,ear.x,ear.y,ear.z);
      this.selectAt = t+.11;
    }
    for (const [v,voice] of this.voices) {
      const parked = v !== 'airship' && v.parked;
      const selected = v === ride || (v !== 'airship' && this.nearby.includes(v));
      if (!selected || parked || (v !== 'airship' && !v.alive)) {
        voice.stop(parked && v === ride);
        this.voices.delete(v);
        if (v !== 'airship' && (parked || !v.alive || (!v.occupied && !v.walker))) this.running.delete(v);
      }
    }
    if (!scene) return;
    const mix = (v:Ride) => {
      if (v !== 'airship' && (!v.alive || v.parked)) return;
      let voice = this.voices.get(v);
      if (!voice) {
        const start = v === ride && v !== 'airship' && Math.abs(v.speed)<.5 && !this.running.has(v);
        voice = new VehicleVoice(this.ctx,this.output,this.buffers,v,start);
        this.voices.set(v,voice);
        if (v !== 'airship') this.running.add(v);
      }
      voice.update(dt,ear,scene);
    };
    if (ride) mix(ride);
    for (const v of this.nearby) if (v !== ride) mix(v);
  }
}

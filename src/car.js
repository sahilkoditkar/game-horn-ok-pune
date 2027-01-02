// Car physics, seen from above. Steering sets how tightly the way ahead curves, never tighter than the tyres can hold,
// and the body follows that curve on a spring of its own: the tail sways out in a bend under power, swings back by itself
// and gives a push as it straightens. There is no switch between gripping and drifting. Everything a driver does passes
// through a spring as well, so nothing starts or ends with a jolt.
// The body rides on four springs. It squats, dives, leans, floats over crests and can leave the ground.
import { clamp, clamp01, lerp, wrapAngle, damp, smoothstep } from './util.js';

export const G = 9.81;
export const STEP = 1 / 120; // seconds per physics step
const FALL = 15; // a little heavier than real life so jumps feel planted
const MAX_LOCK = 0.6;
export const BITE = 1.36; // brakes stronger than real life: traffic leaves little room
export const PULL = 1.2; // and so is the push in the back
const SPRING = 150, DAMP = 13.5; // ride: about 2 Hz, settles after one bounce
const SAG = FALL / SPRING; // how far the body can rise before the wheels hang free
const TRAVEL = 0.1; // how far it can sink before the bump stops

/** Small bumps, felt through the springs. */
const bumps = (x, z) => Math.sin(x * 1.9 + z * 0.7) * 0.5 + Math.sin(z * 2.7 - x * 1.1) * 0.35 + Math.sin(x * 4.1 + z * 3.3) * 0.15;
// How much each kind of car moves on its springs.
const SOFT = { hatch: 1.05, taxi: 1.4, sedan: 1.4, truck: 1.35, jeep: 1.5 };

// grip: share of the tyre's grip, speed: share of top speed, loose: how readily the tail steps out,
// rough: height of the bumps in metres
export const SURFACE = {
  asphalt: { grip: 1, speed: 1, loose: 0, dust: 0, rough: 0.0015 },
  kerb: { grip: 0.96, speed: 1, loose: 0, dust: 0, rumble: 1, rough: 0.022 },
  dirt: { grip: 0.78, speed: 0.88, loose: 0.3, dust: 1, rough: 0.02 },
  hardsand: { grip: 0.74, speed: 0.84, loose: 0.34, dust: 1, rough: 0.016 },
  cobble: { grip: 0.92, speed: 0.97, loose: 0, dust: 0, rumble: 0.35, rough: 0.009 },
  grass: { grip: 0.6, speed: 0.5, loose: 0.35, dust: 0.5, rumble: 0.5, rough: 0.026 },
  sand: { grip: 0.58, speed: 0.44, loose: 0.4, dust: 1, rumble: 0.4, rough: 0.026 },
  water: { grip: 0.62, speed: 0.24, loose: 0.2, dust: 0, rumble: 0.5, rough: 0.012 },
};

/*
 * How the car feels:
 * hands, fast  how quickly the wheel answers, standing and at 110 km/h (spring, rad/s)
 * grip         share of the car's own grip it may use
 * nose, power  how far the nose leads into a bend, and how much more under power (radians)
 * tail, settle the spring that swings the body round: quickness, and damping (1 = never swings past)
 * tuck         how much tighter the car turns while it is sideways
 * coast, scrub what letting go of the pedal and turning cost (m/s²)
 * slideDrag    how much a slide slows the car, as a share of the grip
 * hold         how far a slide started with the handbrake hangs out (radians)
 * follow       with the wheel let go: how much of a gentle bend the car takes by itself
 * sling        extra push out of a slide (m/s²)
 * lean         how much the body moves on its springs
 */
const T = { hands: 8.5, fast: 5.8, grip: 1.2, nose: 0.13, power: 0.24, tail: 3.7, settle: 0.6, tuck: 0.55, coast: 0.3, scrub: 0.02, slideDrag: 0.2, hold: 0.8, follow: 0.55, sling: 3.2, lean: 1.7 };

/** One step of a weight on a spring: s.x moves towards `to` without ever jumping in speed. z: 1 = never swings past. */
export const ease = (s, to, w, dt, z = 1) => { s.v += ((to - s.x) * w * w - 2 * z * w * s.v) * dt; s.x += s.v * dt; return s.x; };
/** The smaller of two numbers, rounded off where they meet. */
const soft = (a, b) => (a * b) / Math.cbrt(a * a * a + b * b * b);
const rest = () => ({ x: 0, v: 0 });

export class Car {
  constructor(spec) {
    this.setSpec(spec);
    this.input = { throttle: 0, brake: 0, steer: 0, handbrake: false };
    this.wheelH = [0, 0, 0, 0];
    this.g = { y: 0, type: 'asphalt', gx: 0, gz: 0 };
    this.place(0, 0, 0, 0);
  }

  setSpec(spec) {
    this.spec = spec;
    this.halfL = spec.len / 2;
    this.halfW = spec.wid / 2;
    this.radius = Math.hypot(this.halfL, this.halfW);
    this.mass = spec.mass;
    this.inertia = (spec.mass * (spec.len ** 2 + spec.wid ** 2)) / 12;
    this.pm = spec.power;
    this.soft = SOFT[spec.car.body] ?? 1;
    this.roll0 = 0.12;
    // Drag chosen so the car runs out of breath exactly at its top speed.
    this.cd = (this.pm / spec.vTop - this.roll0) / spec.vTop ** 2;
  }

  place(x, y, z, h, v = 0) {
    this.x = this.px = x; this.y = this.py = y; this.z = this.pz = z;
    this.h = this.ph = h;
    this.vx = Math.sin(h) * v; this.vz = Math.cos(h) * v; this.vy = 0;
    this.r = 0;
    this.steer = 0;
    this.wheel = rest(); this.foot = rest(); this.stop = rest(); // hands and feet, each on its own spring
    this.sway = rest(); // how the body means to swing
    this.lead = null; this.aid = rest(); // the road under the car { off: how far the nose points away from it, k: how it bends }, and the help that gives
    this.bend = 0; this.charge = 0; // how fast the way it travels turns, and the push saved up in a slide
    this.slide = 0; this.slip = 0;
    this.vf = v; this.vl = 0; this.speed = v;
    this.gap = 0; this.airTime = 0;
    this.gy = y; this.load = 1; // ground under the wheels, and the share of the weight they carry
    this.wy = [0, 0, 0, 0]; // each wheel's height against the body, for drawing
    this.thr = 0; this.brk = 0; // pedals as the car feels them
    this.delta = 0; this.still = 0; this.touchT = 0; this.blocked = 0;
    this.spin = 0; // 1 just after a hard hit: the tyres have let go
    this.ax = 0; this.ay = 0; // body accelerations, for suspension and camera
    this.pitch = 0; this.rollB = 0; this.pitchV = 0; this.rollV = 0;
    this.gear = 1; this.rpm = 0.2; this.shiftT = 0;
    this.wheelSpin = 0;
    this.off = 0;
    this.surface = 'asphalt';
    this.hint = -1;
    this.nx = 0; this.nz = 0;
    this.hits = null;
  }

  /** Cornering limit in m/s² at speed v on a surface with grip factor sg. */
  latLimit(v, sg = 1) {
    return this.spec.grip * G * sg * (1 + this.spec.aero * (v / 90) ** 2);
  }

  /** The tightest curve it can hold at speed v: the steering lock when slow, the tyres when fast. */
  tightest(v, mu) { return soft(Math.tan(MAX_LOCK) / this.spec.wb, (mu * 0.94) / Math.max(4, v * v)); }

  /** @param env {ground(x, z, car, out)} and optionally {walls(car), wheelY(x, z, car)} */
  step(dt, env) {
    const sp = this.spec, inp = this.input, quick = Math.sqrt(sp.car.hands || 1);
    this.px = this.x; this.py = this.y; this.pz = this.z; this.ph = this.h;
    const g = env.ground(this.x, this.z, this, this.g), surf = SURFACE[g.type] || SURFACE.asphalt;
    this.surface = g.type;
    const rally = surf.grip < 0.95 ? sp.rally : 0, sGrip = lerp(surf.grip, 1, rally * 0.72), sSpeed = lerp(surf.speed, 1, rally * 0.75);
    this.off = surf.grip <= 0.62 ? 1 : 0;
    let fx = Math.sin(this.h), fz = Math.cos(this.h), vf = this.vx * fx + this.vz * fz, vl = this.vx * fz - this.vz * fx;
    const v = Math.hypot(vf, vl), av = Math.abs(vf), contact = clamp01(this.load * 2.5), spin = this.spin;
    const mu = this.latLimit(v, sGrip) * T.grip * Math.pow(clamp(this.load, 0.05, 1.5), 0.85) * lerp(1, 0.45, spin);

    // --- hands and feet: each on its own spring ---
    const want = clamp(inp.steer, -1, 1), back = Math.abs(want) < Math.abs(this.wheel.x) || want * this.wheel.x < 0;
    this.steer = ease(this.wheel, want, lerp(T.hands, T.fast, clamp01(v / 30)) * quick * (back ? 1.25 : 1), dt);
    this.thr = clamp01(ease(this.foot, clamp01(inp.throttle), 9 * quick, dt));
    this.brk = clamp01(ease(this.stop, clamp01(inp.brake), (inp.brake < this.brk ? 14 : vf < 1 ? 16 : 10.5) * quick, dt));
    // A tap is a small correction, holding it turns in fully.
    const a1 = Math.abs(this.steer), st = -this.steer * (0.55 + 0.45 * Math.min(1, a1));

    const slip = v > 2 ? wrapAngle(this.h - Math.atan2(this.vx, this.vz)) : 0, side = Math.abs(slip); // nose left of travel = positive

    // --- pedals ---
    const pressed = inp.brake > 0.05;
    if (!pressed) this.still = av < 0.25 ? 1 : 0; else if (av < 0.5) this.still += dt; else if (vf > 0) this.still = 0;
    const reverse = pressed && inp.throttle < 0.05 && (vf < -0.3 || this.still > 0.18);
    let drive = 0, brake = this.brk;
    if (reverse) { drive = -Math.min(6.5, mu) * brake * (1 - smoothstep(8, 12, -vf)); brake = 0; } else if (this.thr > 0.01) {
      drive = this.thr * (vf < -0.5 ? Math.min(sp.brake * BITE * G, mu * 1.2) : soft(this.pm / Math.max(3, av), mu * sp.awd * 1.1)) * (inp.handbrake ? lerp(0.1, 0.8, clamp01(a1 + side * 5)) : 1); // the handbrake holds it back, except in a bend
    }
    if (!reverse && av > 0.4) drive -= Math.sign(vf) * (1 - this.thr) * (vf < 0 ? 2 : T.coast + 0.006 * av);
    // Full brakes at speed, and a light foot for the last few metres.
    const most = Math.min(sp.brake * BITE * G * (sGrip * 0.9 + 0.1), mu * 1.35);
    let stop = brake * most * lerp(0.62, 1, smoothstep(0.3, 4, v));
    if (inp.handbrake) stop = Math.max(stop, (0.16 + T.slideDrag * 0.5) * G * sGrip);
    const vTop = sp.vTop * sSpeed, cdOff = sSpeed < 1 ? this.pm / vTop ** 3 : this.cd;
    const drag = Math.min(this.roll0 + cdOff * vf * vf, this.cd * vf * vf + 7.5);

    // --- the curve ahead ---
    const pace = smoothstep(4, 13, vf), tight = this.tightest(Math.max(av, 1), mu * (1 + T.tuck * Math.min(0.6, side)) * (inp.handbrake ? 1.15 : 1));
    // A slide begins with the handbrake and lives on while the driver steers into it on the throttle.
    const keep = this.thr > 0.25 && st * Math.sign(slip) > 0.15 && side > 0.15 && this.slide > 0.3;
    this.slide = inp.handbrake && vf > 5 && contact > 0.5 ? damp(this.slide, 1, 9, dt) : keep ? damp(this.slide, 0.85, 0.8, dt) : damp(this.slide, surf.loose * 0.6 * pace, this.thr > 0.25 ? 2.2 : 3.4, dt);
    const use = clamp01((a1 - 0.15) * 1.6), slipWant = st * pace * sp.drift * (T.nose + T.power * this.thr * use + this.slide * (inp.handbrake ? T.hold : T.hold * (0.35 + 0.4 * this.thr)));
    // With the wheel let go the car lines up with the road, and takes gentle bends with it.
    const lead = this.lead, on = lead && Math.abs(lead.off) < 0.4 && side < 0.3 && !inp.handbrake ? clamp01((vf - 4) / 5) : 0;
    ease(this.aid, on ? on * ((1 - smoothstep(0.02, 0.2, a1)) * clamp(lead.off * 1.5, -0.34, 0.34) / Math.max(5, v) + (1 - smoothstep(0.35, 0.95, a1)) * lead.k * T.follow * (1 - smoothstep(0.012, 0.024, Math.abs(lead.k)))) : 0, 6, dt);
    const curve = st * tight + this.aid.x;

    let aLat = 0, a = 0;
    if (vf > 3) {
      // Rolling along: the way the car travels bends, and the body swings after it.
      const grip = mu * Math.sqrt(1 - Math.min(0.5, (stop / (mu * 1.6)) ** 2));
      // `sway` is how the body means to swing. Only what a knock adds to that drags the tyres sideways.
      const w = T.tail * (inp.handbrake ? 1.45 : 1) * Math.sqrt(quick), q = this.sway, had = q.v;
      ease(q, slipWant, w, dt, T.settle);
      const astray = slip - q.x, W = 5.5 * (1 - 0.85 * spin);
      aLat = clamp(v * v * curve + astray * v * 3.2, -grip, grip) * contact;
      const turn = aLat / v;
      let knock = this.r - this.bend - had;
      knock = clamp(knock - (astray * W * W + 2 * W * knock) * dt, -4, 4);
      this.r = lerp(this.r, turn + q.v + knock, contact); this.bend = turn;
      // Out of a slide on the throttle it goes like a stone from a sling.
      this.charge = side > 0.13 && vf > 8 ? Math.min(1, this.charge + side * 1.5 * dt) : Math.max(0, this.charge - dt * 1.1);
      const push = drive * Math.cos(slip) + (T.sling * this.charge * this.thr * smoothstep(0.24, 0.1, side) * (1 - v / vTop));
      a = push * contact - drag * (0.3 + 0.7 * contact) - (T.scrub * Math.abs(aLat) + T.slideDrag * mu * Math.sin(slip) ** 2 * 1.5) * contact;
      const c = Math.atan2(this.vx, this.vz) + turn * dt, cx = Math.sin(c), cz = Math.cos(c);
      a -= G * 0.7 * (g.gx * cx + g.gz * cz) * contact;
      const nv = Math.max(0, v + a * dt - stop * contact * dt);
      this.vx = cx * nv; this.vz = cz * nv;
    } else {
      // Slow, standing or backing up: it goes where the wheels point.
      const turn = vf * curve;
      if (spin < 0.05) this.r += (turn - this.r) * Math.min(1, 12 * dt) * contact; else this.r *= Math.exp(-1.2 * dt);
      this.bend = turn; this.sway.x = this.sway.v = 0;
      aLat = -clamp(vl * 10, -mu * 0.9, mu * 0.9) * contact;
      a = (drive - G * 0.7 * (g.gx * fx + g.gz * fz)) * contact - Math.sign(vf) * drag;
      vf += a * dt; vf -= Math.sign(vf) * Math.min(Math.abs(vf), stop * contact * dt);
      if (v < 0.4 && inp.throttle < 0.02 && !reverse) vf *= 0.86;
      vl += aLat * dt;
      this.vx = fx * vf + fz * vl; this.vz = fz * vf - fx * vl;
      aLat = vf * this.r;
      this.charge = 0;
    }
    if (spin > 0) this.spin = Math.max(0, spin - dt / 0.9);
    this.h = wrapAngle(this.h + this.r * dt);
    this.x += this.vx * dt; this.z += this.vz * dt;

    this._ride(dt, env, surf);
    this.touchT = Math.max(0, this.touchT - dt);
    env.walls?.(this, dt);
    this.blocked = this.touchT > 0 && inp.throttle > 0.5 && Math.hypot(this.vx, this.vz) < 1.6 ? this.blocked + dt : 0;

    // --- for sound, camera and looks ---
    fx = Math.sin(this.h); fz = Math.cos(this.h);
    this.vf = this.vx * fx + this.vz * fz; this.vl = this.vx * fz - this.vz * fx; this.speed = Math.hypot(this.vx, this.vz);
    this.slip = this.speed > 2 && this.vf > 0 ? wrapAngle(this.h - Math.atan2(this.vx, this.vz)) : 0;
    // The front wheels point where the car is going, so they steer against a slide.
    this.delta = damp(this.delta, lerp(st * MAX_LOCK, clamp(-this.slip + (sp.wb * 0.5 * this.r) / Math.max(3, v) + st * 0.12, -MAX_LOCK, MAX_LOCK), pace), 16, dt);
    this.ax = damp(this.ax, clamp(a - stop * Math.sign(this.vf) * (av > 0.3 ? 1 : 0), -22, 16) * contact, 10, dt);
    this.ay = damp(this.ay, clamp(aLat, -30, 30), 10, dt);
    const W = 8.5 / Math.sqrt(0.6 + 0.4 * this.soft), D = 1.3 * W;
    this.pitchV += ((clamp(-this.ax * 0.0042 * this.soft * T.lean, -0.085, 0.085) - this.pitch) * W * W - this.pitchV * D) * dt;
    this.rollV += ((clamp(this.ay * 0.0056 * this.soft * T.lean, -0.13, 0.13) - this.rollB) * W * W - this.rollV * D) * dt;
    this.pitch += this.pitchV * dt; this.rollB += this.rollV * dt;
    this.wheelSpin += (this.vf / sp.car.wheel) * dt;
    this._gears(dt, this.thr);
  }

  /** Height and attitude: the body on its springs over the ground under each wheel. */
  _ride(dt, env, surf) {
    const g = env.ground(this.x, this.z, this, this.g), H = this.wheelH, half = this.spec.wb / 2, tr = this.halfW * 0.86;
    const fx = Math.sin(this.h), fz = Math.cos(this.h), rough = surf.rough * clamp01(this.speed / 6);
    let mean = 0, felt = 0;
    for (let i = 0; i < 4; i++) {
      const f = i < 2 ? half : -half, l = i % 2 ? -tr : tr, dx = fx * f + fz * l, dz = fz * f - fx * l;
      const y = env.wheelY ? env.wheelY(this.x + dx, this.z + dz, this) : g.y + g.gx * dx + g.gz * dz;
      H[i] = y;
      mean += y / 4;
      felt += (rough * bumps(this.x + dx, this.z + dz)) / 4;
    }
    const pf = (H[0] + H[1] - H[2] - H[3]) / (4 * half), pl = (H[0] + H[2] - H[1] - H[3]) / (4 * tr);
    const gy = mean + felt, most = 2 + this.speed * 0.7, rise = clamp((gy - this.gy) / dt, -most, most);
    this.gy = gy;
    const air = this.y - gy > SAG;
    const push = Math.max(0, FALL + SPRING * (gy - this.y) + DAMP * (clamp(rise, -9, 9) - this.vy)) * (air ? 0 : 1);
    this.load = damp(this.load, Math.min(2, push / FALL), 60, dt);
    this.vy += (push - FALL) * dt;
    this.y += this.vy * dt;
    if (this.y < gy - TRAVEL) {
      if (this.airTime > 0.25 && rise - this.vy > 2.5) this.landed = Math.max(this.landed || 0, rise - this.vy);
      this.y = gy - TRAVEL;
      // A kerb or a ledge jolts the car; only a real slope may carry it upwards.
      this.vy = Math.max(this.vy, Math.min(rise, Math.max(0, this.nx * this.vx + this.nz * this.vz) + 0.5));
    }
    if (this.airTime > 0.25 && !air) { this.event('land', clamp01(Math.max(this.landed || 0, rise - this.vy) / 12)); this.landed = 0; }
    this.gap = Math.max(0, this.y - gy - SAG);
    this.airTime = air ? this.airTime + dt : 0;
    const gx = pf * fx + pl * fz, gz = pf * fz - pl * fx, k = air ? 0.5 : 20;
    this.nx = damp(this.nx, air ? 0 : gx, k, dt);
    this.nz = damp(this.nz, air ? 0 : gz, k, dt);
    // Where each wheel sits against the body, so the tyres stay on the ground while the body moves.
    const bf = this.nx * fx + this.nz * fz, bl = this.nx * fz - this.nz * fx;
    for (let i = 0; i < 4; i++) this.wy[i] = clamp(H[i] - (this.y + bf * (i < 2 ? half : -half) + bl * (i % 2 ? -tr : tr)), -0.11, 0.13);
  }

  _gears(dt, throttle) {
    const n = 6, top = this.spec.vTop, v = Math.abs(this.vf);
    const upAt = (g) => top * Math.pow(g / n, 0.82) * (g === n ? 1.1 : 0.97);
    this.shiftT = Math.max(0, this.shiftT - dt);
    if (this.gear < n && v > upAt(this.gear) && this.shiftT <= 0) { this.gear++; this.shiftT = 0.12; this.event('shift', 1); }
    else if (this.gear > 1 && v < upAt(this.gear - 1) * 0.8) this.gear--;
    const lo = this.gear === 1 ? 0 : upAt(this.gear - 1) * 0.62, hi = upAt(this.gear);
    let t = clamp01((v - lo) / (hi - lo));
    if (this.gear === 1 && throttle > 0.2) t = Math.max(t, 0.3 * throttle);
    if (this.slide > 0.4 && throttle > 0.3) t = Math.min(1, t + 0.12);
    this.rpm = damp(this.rpm, 0.16 + 0.84 * t, 14, dt);
  }

  event(type, power) { (this.hits ||= []).push({ type, power, x: this.x, z: this.z }); }

  /** Smoothed pose between physics steps. */
  pose(alpha, out) {
    out.x = lerp(this.px, this.x, alpha);
    out.y = lerp(this.py, this.y, alpha);
    out.z = lerp(this.pz, this.z, alpha);
    out.h = this.ph + wrapAngle(this.h - this.ph) * alpha;
    return out;
  }
}

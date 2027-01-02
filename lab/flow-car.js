// A second way to drive: the car bends its direction of travel along a smooth curve and the body follows it.
// There is no switch between gripping and drifting. Steering sets how tightly the way ahead curves, never tighter than
// the tyres can hold, and `slip` (how far the nose points into the bend) swings on a spring of its own.
// Everything a driver does passes through a spring as well, so nothing starts or ends with a jolt.
import { Car, SURFACE, G, BITE } from '../src/car.js';
import { clamp, clamp01, lerp, wrapAngle, damp, smoothstep } from '../src/util.js';

/*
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
export const GLIDE = { hands: 9, fast: 6, grip: 1.14, nose: 0.05, power: 0.03, tail: 5.2, settle: 1, tuck: 0.15, coast: 0.45, scrub: 0.05, slideDrag: 0.5, hold: 0.62, follow: 0.8, sling: 0, lean: 1.1 };
export const SWING = { hands: 8.5, fast: 5.8, grip: 1.2, nose: 0.13, power: 0.24, tail: 3.7, settle: 0.6, tuck: 0.55, coast: 0.3, scrub: 0.02, slideDrag: 0.2, hold: 0.8, follow: 0.55, sling: 3.2, lean: 1.7 };

/** One step of a weight on a spring: s.x moves towards `to` without ever jumping in speed. */
export const ease = (s, to, w, dt, z = 1) => { s.v += ((to - s.x) * w * w - 2 * z * w * s.v) * dt; s.x += s.v * dt; return s.x; };
/** The smaller of two numbers, rounded off where they meet. */
const soft = (a, b) => (a * b) / Math.cbrt(a * a * a + b * b * b);

export class FlowCar extends Car {
  constructor(spec, feel) { super(spec); this.feel = feel; }

  place(x, y, z, h, v = 0) {
    super.place(x, y, z, h, v);
    this.wheel = { x: 0, v: 0 }; this.foot = { x: 0, v: 0 }; this.stop = { x: 0, v: 0 }; this.aid = { x: 0, v: 0 }; this.sway = { x: 0, v: 0 };
    this.bend = 0; this.charge = 0; this.road_ = null;
  }

  /** The tightest curve it can hold at speed v: the steering lock when slow, the tyres when fast. */
  tightest(v, mu) { return soft(Math.tan(0.6) / this.spec.wb, (mu * 0.94) / Math.max(4, v * v)); }

  step(dt, env) {
    const sp = this.spec, inp = this.input, T = this.feel, quick = Math.sqrt(sp.car.hands || 1);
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

    // --- pedals ---
    const pressed = inp.brake > 0.05;
    if (!pressed) this.still = av < 0.25 ? 1 : 0; else if (av < 0.5) this.still += dt; else if (vf > 0) this.still = 0;
    const reverse = pressed && inp.throttle < 0.05 && (vf < -0.3 || this.still > 0.18);
    let drive = 0, brake = this.brk;
    if (reverse) { drive = -Math.min(6.5, mu) * brake * (1 - smoothstep(8, 12, -vf)); brake = 0; } else if (this.thr > 0.01) {
      drive = this.thr * (vf < -0.5 ? Math.min(sp.brake * BITE * G, mu * 1.2) : soft(this.pm / Math.max(3, av), mu * sp.awd * 1.1)) * (inp.handbrake ? lerp(0.25, 0.8, clamp01(T.sling)) : 1);
    }
    if (!reverse && av > 0.4) drive -= Math.sign(vf) * (1 - this.thr) * (vf < 0 ? 2 : T.coast + 0.006 * av);
    // Full brakes at speed, and a light foot for the last few metres.
    const most = Math.min(sp.brake * BITE * G * (sGrip * 0.9 + 0.1), mu * 1.35);
    let stop = brake * most * lerp(0.62, 1, smoothstep(0.3, 4, v));
    if (inp.handbrake) stop = Math.max(stop, (0.16 + T.slideDrag * 0.5) * G * sGrip);
    const vTop = sp.vTop * sSpeed, cdOff = sSpeed < 1 ? this.pm / vTop ** 3 : this.cd;
    const drag = Math.min(this.roll0 + cdOff * vf * vf, this.cd * vf * vf + 7.5);

    // --- the curve ahead ---
    const slip = v > 2 ? wrapAngle(this.h - Math.atan2(this.vx, this.vz)) : 0, side = Math.abs(slip);
    const pace = smoothstep(4, 13, vf), tight = this.tightest(Math.max(av, 1), mu * (1 + T.tuck * Math.min(0.6, side)) * (inp.handbrake ? 1.15 : 1));
    // A slide begins with the handbrake and lives on while the driver steers into it on the throttle.
    const keep = this.thr > 0.25 && st * Math.sign(slip) > 0.15 && side > 0.15 && this.slide > 0.3;
    this.slide = inp.handbrake && vf > 5 && contact > 0.5 ? damp(this.slide, 1, 9, dt) : keep ? damp(this.slide, 0.85, 0.8, dt) : damp(this.slide, surf.loose * 0.6 * pace, this.thr > 0.25 ? 2.2 : 3.4, dt);
    const use = clamp01((a1 - 0.15) * 1.6), slipWant = st * pace * sp.drift * (T.nose + T.power * this.thr * use + this.slide * (inp.handbrake ? T.hold : T.hold * (0.35 + 0.4 * this.thr)));
    // With the wheel let go the car lines up with the road, and takes gentle bends with it.
    const lead = this.road_, on = lead && Math.abs(lead.off) < 0.4 && side < 0.3 && !inp.handbrake ? clamp01((vf - 4) / 5) : 0;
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
      if (T.sling) this.charge = side > 0.13 && vf > 8 ? Math.min(1, this.charge + side * 1.5 * dt) : Math.max(0, this.charge - dt * 1.1);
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
    this.under = 0;
    // The front wheels point where the car is going, so they steer against a slide.
    this.delta = damp(this.delta, lerp(st * 0.6, clamp(-this.slip + (sp.wb * 0.5 * this.r) / Math.max(3, v) + st * 0.12, -0.6, 0.6), pace), 16, dt);
    this.ax = damp(this.ax, clamp(a - stop * Math.sign(this.vf) * (av > 0.3 ? 1 : 0), -22, 16) * contact, 10, dt);
    this.ay = damp(this.ay, clamp(aLat, -30, 30), 10, dt);
    const W = 8.5 / Math.sqrt(0.6 + 0.4 * this.soft), D = 1.3 * W;
    this.pitchV += ((clamp(-this.ax * 0.0042 * this.soft * T.lean, -0.085, 0.085) - this.pitch) * W * W - this.pitchV * D) * dt;
    this.rollV += ((clamp(this.ay * 0.0056 * this.soft * T.lean, -0.13, 0.13) - this.rollB) * W * W - this.rollV * D) * dt;
    this.pitch += this.pitchV * dt; this.rollB += this.rollV * dt;
    this.wheelSpin += (this.vf / sp.car.wheel) * dt;
    this._gears(dt, this.thr);
  }
}

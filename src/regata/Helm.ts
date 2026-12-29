import { bearing, clear, D, delta, dist, KN, offset, type P, type Setup } from './course';
import { frame, lookup, start, wind, type Heat } from './race';
import type { Row } from './visual';

export class Helm {
  heading: number;
  rudder = 0;
  position: P;
  leg = 0;
  kn = 0;
  distance = 0;
  finished = false;
  grounded = false;
  last = start;
  trail: { t: number; p: P }[] = [];
  constructor(
    public setup: Setup,
    public heat: Heat,
    public track = heat.tracks[0],
  ) {
    const launch = frame(track, start);
    this.position = launch.p;
    this.heading = launch.heading;
    this.kn = launch.kn;
  }
  step(t: number): Row {
    const tr = this.track;
    const dt = Math.max(0, Math.min(0.4, t - this.last));
    this.last = t;
    const w = wind(this.setup, t, this.heat.index, this.position);
    this.heading = (this.heading + this.rudder * dt * 24 + 360) % 360;
    const speed = lookup(w.kn, delta(this.heading - w.dir));
    this.kn += ((speed - this.kn) * dt) / 3;
    const target = this.heat.targets[this.leg];
    const next = offset(this.position, this.heading, this.kn * dt * KN);
    this.grounded = !clear(this.position, next, 3);
    if (!this.grounded && !this.finished) {
      this.distance += dist(next, this.position);
      this.position = next;
    }
    if (!this.trail.length || t - this.trail.at(-1)!.t >= 2) {
      this.trail.push({ t, p: this.position });
      if (this.trail.length > 30) this.trail.shift();
    }
    if (dist(this.position, target) < 14) {
      if (this.leg === this.heat.targets.length - 1) this.finished = true;
      else this.leg++;
    }
    return {
      ...frame(tr, t),
      track: tr,
      trail: this.trail.map((x) => x.p),
      p: this.position,
      heading: this.heading,
      kn: this.kn,
      leg: this.leg,
      distance: this.distance,
      remaining: dist(this.position, target),
    };
  }
}

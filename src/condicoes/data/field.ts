/** Three bytes per cell, north to south, ordered by frame. Metadata gives vector scales.
 * Third byte zero masks missing data. Wind stores gusts offset by one (255 if missing),
 * waves store peak period in tenths of a second and valid current cells store 1.
 */
import type { FlowKind } from './ramp';

export interface FieldMeta {
  cols: number;
  rows: number;
  lonMin: number;
  latMax: number;
  dlon: number;
  dlat: number;
  /** Epoch seconds of frame 0. */
  start: number;
  stepSeconds: number;
  frames: number;
  kind?: FlowKind;
  uvScale?: number;
  extraScale?: number;
  /** The third byte is 0 off the model's sea. */
  masked?: boolean;
  source?: string;
}

export const MS_TO_KN = 1.9438444924406;

export interface WindSample {
  kn: number;
  gustKn: number | null;
  /** Direction the wind blows from, degrees true. */
  from: number;
}
export interface CurrentSample {
  kn: number;
  /** The way the water goes, degrees true. */
  to: number;
}
export interface WaveSample {
  /** Significant height, metres. */
  m: number;
  /** Peak period, seconds. */
  s: number;
  /** Where the waves come from, degrees true. */
  from: number;
}

const DEG = 180 / Math.PI;

export class Field {
  readonly kind: FlowKind;
  private readonly uv: number;
  private readonly extra: number;

  constructor(
    readonly meta: FieldMeta,
    private readonly bytes: Uint8Array,
  ) {
    this.kind = meta.kind ?? 'wind';
    this.uv = meta.uvScale ?? 0.32;
    this.extra = meta.extraScale ?? 0.2;
  }

  covers(epoch: number) {
    return epoch >= this.meta.start && epoch <= this.meta.start + (this.meta.frames - 1) * this.meta.stepSeconds;
  }

  at(epoch: number): { i0: number; i1: number; t: number } {
    const f = Math.min(this.meta.frames - 1, Math.max(0, (epoch - this.meta.start) / this.meta.stepSeconds));
    const i0 = Math.floor(f);
    return { i0, i1: Math.min(this.meta.frames - 1, i0 + 1), t: f - i0 };
  }

  /** One frame as (u, v, sea, 0) per cell, ready for an RGBA16F texture: sea is 1 where the model has values, else 0. */
  frame(i: number): Float32Array {
    const n = this.meta.cols * this.meta.rows;
    const out = new Float32Array(n * 4);
    const masked = this.meta.masked;
    for (let k = 0, p = i * n * 3; k < n; k++, p += 3) {
      const sea = !masked || this.bytes[p + 2]! > 0;
      out[k * 4] = sea ? (this.bytes[p]! - 128) * this.uv : 0;
      out[k * 4 + 1] = sea ? (this.bytes[p + 1]! - 128) * this.uv : 0;
      out[k * 4 + 2] = sea ? 1 : 0;
    }
    return out;
  }

  /**
   * (u, v, third value) at a point and time, blended over the model's sea around it; null off the grid or where less
   * than half the blend is sea (the strands stop at the same line).
   */
  private raw(lon: number, lat: number, epoch: number): [number, number, number] | null {
    const { cols, rows, lonMin, latMax, dlon, dlat, masked } = this.meta;
    if (!this.covers(epoch)) return null;
    const x = (lon - lonMin) / dlon;
    const y = (latMax - lat) / dlat;
    if (x < 0 || y < 0 || x >= cols - 1 || y >= rows - 1) return null;
    const { i0, i1, t } = this.at(epoch);
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    let u = 0;
    let v = 0;
    let e = 0;
    let w = 0;
    let missingGust = false;
    for (const [frame, wt] of [
      [i0, 1 - t],
      [i1, t],
    ] as const) {
      for (const [dx, dy, wc] of [
        [0, 0, (1 - fx) * (1 - fy)],
        [1, 0, fx * (1 - fy)],
        [0, 1, (1 - fx) * fy],
        [1, 1, fx * fy],
      ] as const) {
        const p = ((frame * rows + y0 + dy) * cols + x0 + dx) * 3;
        if (masked && this.bytes[p + 2] === 0) continue;
        const k = wc * wt;
        if (k > 0 && this.kind === 'wind' && this.bytes[p + 2] === 255) missingGust = true;
        u += k * (this.bytes[p]! - 128) * this.uv;
        v += k * (this.bytes[p + 1]! - 128) * this.uv;
        e += k * this.bytes[p + 2]! * this.extra;
        w += k;
      }
    }
    if (w < 0.5) return null;
    return [u / w, v / w, missingGust ? NaN : e / w - (this.kind === 'wind' ? this.extra : 0)];
  }

  /** The wind (on a wind field). */
  sample(lon: number, lat: number, epoch: number): WindSample | null {
    const r = this.raw(lon, lat, epoch);
    if (!r) return null;
    const [u, v, gust] = r;
    return {
      kn: Math.hypot(u, v) * MS_TO_KN,
      gustKn: Number.isFinite(gust) ? gust * MS_TO_KN : null,
      from: (Math.atan2(-u, -v) * DEG + 360) % 360,
    };
  }

  /** The current (on a current field). */
  current(lon: number, lat: number, epoch: number): CurrentSample | null {
    const r = this.raw(lon, lat, epoch);
    return r && { kn: Math.hypot(r[0], r[1]) * MS_TO_KN, to: (Math.atan2(r[0], r[1]) * DEG + 360) % 360 };
  }

  /** The waves (on a wave field). */
  wave(lon: number, lat: number, epoch: number): WaveSample | null {
    const r = this.raw(lon, lat, epoch);
    return r && { m: Math.hypot(r[0], r[1]), s: r[2], from: (Math.atan2(r[0], r[1]) * DEG + 540) % 360 };
  }
}

/** The wind's field: the same reader. */
export type WindField = Field;

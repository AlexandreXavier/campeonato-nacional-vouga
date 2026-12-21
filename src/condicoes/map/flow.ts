const FLOW_LOOK = { width: 1, alpha: 1, length: 1, speed: 1, life: 1, taper: 0.15 };
/**
 * The Fluxo's strands: a MapLibre custom layer, for the wind, the current or the waves (one field at a time).
 *
 * 1. Particle heads live in a float texture (x, y, age, life) and are advected through the field at 30 Hz.
 * 2. A trail pass traces each head *backwards* through the same field, so a strand is the streamline behind it.
 * 3. Each strand is drawn as one instanced, tapered, anti-aliased ribbon coloured by the field at its head; a wave is
 *    drawn instead as a short crest across the way it travels, bowed forward like a breaking crest seen from above.
 *
 * The sea's fields stop where their model has no sea (the Ria, the first kilometre or two off the beach): strands
 * fade out as they reach that line and never cross it.
 *
 * Positions are "anchor pixels": CSS px at `refZoom`, relative to a Mercator anchor, so panning and zooming
 * only change a 2D transform and strands stay attached to the map.
 *
 * The layer sits under the land polygons, which is what clips it to water.
 */
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl';
import { MS_TO_KN, type Field } from '../data/field';
import { rampTexture, SCALE, type FlowKind, type Theme } from '../data/ramp';

const TW = 64; // state texture width
const SIM_HZ = 30;

/**
 * Values measured on the original (uniforms recorded while it drew, see ../../../probes/flow-gl.json).
 * What is ours is the code that uses them.
 */
export interface FlowParams {
  /** Screen area per strand, CSS px². */
  areaPerStrand: number;
  /** Screen px a head moves per 30 Hz tick per m/s. */
  headPx: number;
}

const TRAIL = {
  points: 14,
  /** Screen px between trail points per m/s. */
  stepPx: 0.5918,
  /** Longer strands are squeezed between these lengths, CSS px. */
  cap: [45, 60],
  /** Shorter ones fade out between these. */
  minLength: [3, 10],
  width: 1.148,
  /** Device px. */
  minWidth: 1.6,
  alpha: 0.943,
  alphaCap: 0.86,
  /** Width at the tail as a share of the head, and the opacity falloff towards it. */
  taper: 0.15,
  tailPow: 1.3,
} as const;
/** Seconds: shortest life, random extra, and the time a strand takes to reel out and back in. */
const LIFE = { min: 2.5, span: 3.5, reel: 0.6 } as const;

/**
 * What changes with the field. The wind's values are the original's; the current's trail lengths and lives too
 * (current [24, 34] px, 2-6 s); the rest is ours, set by eye at the Barra.
 */
interface KindLook {
  /** Field units (m/s; metres of height for the waves) -> the ramp's (knots; metres). */
  vscale: number;
  /** Screen pace per field unit, as a share of the wind's: a 0.4 m/s current must still be seen to move. */
  pace: number;
  /** The slowest pace on screen, field units (the colour keeps the true value). */
  minPace: number;
  cap: readonly [number, number];
  life: { min: number; span: number; reel: number };
  /** Crests: length at 0 m and per metre of height (CSS px), forward bow as a share of the length; null: strands. */
  crest: readonly [number, number, number] | null;
  /** Share of the strands drawn: crests and the current's short strands read as hair packed as close as the wind's. */
  keep: number;
}
const KINDS: Record<FlowKind, KindLook> = {
  wind: { vscale: MS_TO_KN, pace: 1, minPace: 2, cap: TRAIL.cap, life: LIFE, crest: null, keep: 1 },
  current: {
    vscale: MS_TO_KN,
    pace: 14,
    minPace: 0.3,
    cap: [24, 34],
    life: { min: 2, span: 4, reel: 0.8 },
    crest: null,
    keep: 0.6,
  },
  wave: {
    vscale: 1,
    pace: 1.4,
    minPace: 1.2,
    cap: TRAIL.cap,
    life: { min: 1.8, span: 1.6, reel: 0.5 },
    crest: [7, 2.6, 0.16],
    keep: 0.5,
  },
};
/** Strands also fill a margin around the view so short pans do not reveal empty water, CSS px. */
const MARGIN = 120;

const QUAD_VS = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

/**
 * Shared field lookup: anchor px -> Mercator -> lon/lat -> (u, v, sea) blended between two frames. Off the model's sea
 * the texels hold (0, 0, 0), so the blend's sea share says how much of it is real: the values are divided by it, and a
 * point with less than half is off the field.
 */
const FIELD = `
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D u_f0, u_f1;
uniform float u_ft;
uniform vec4 u_grid;    // lonMin, latMax, dlon, dlat
uniform vec2 u_gsize;   // cols, rows
uniform vec2 u_anchor;  // Mercator 0..1
uniform float u_ascale; // anchor px per Mercator unit
uniform float u_minms;
const float PI = 3.141592653589793;
vec4 blendAt(vec2 p) {
  vec2 m = u_anchor + p / u_ascale;
  vec2 ll = vec2(m.x * 360.0 - 180.0, degrees(atan(sinh(PI * (1.0 - 2.0 * m.y)))));
  vec2 g = vec2(ll.x - u_grid.x, u_grid.y - ll.y) / u_grid.zw;
  if (g.x < 0.0 || g.y < 0.0 || g.x > u_gsize.x - 1.0 || g.y > u_gsize.y - 1.0) return vec4(0.0);
  vec2 uv = (g + 0.5) / u_gsize;
  return mix(texture(u_f0, uv), texture(u_f1, uv), u_ft);
}
vec3 fieldAt(vec2 p) {
  vec4 a = blendAt(p);
  return a.b < 0.5 ? vec3(0.0) : vec3(a.rg / a.b, 1.0);
}
/* 1 well inside the field, falling to 0 at its edge. */
float edgeAt(vec2 p) { return smoothstep(0.5, 0.92, blendAt(p).b); }
/* Screen velocity: y grows south; light air keeps a minimum pace. */
vec2 paced(vec2 v) {
  float s = length(v);
  return s < 1e-3 ? vec2(0.0) : v * (max(s, u_minms) / s) * vec2(1.0, -1.0);
}
/* Midpoint step. */
vec3 advance(vec2 p, float h) {
  vec3 a = fieldAt(p);
  if (a.z < 0.5) return vec3(p, 0.0);
  vec3 b = fieldAt(p + paced(a.xy) * h * 0.5);
  if (b.z < 0.5) return vec3(p, 0.0);
  return vec3(p + paced(b.xy) * h, 1.0);
}`;

const UPDATE_FS = `#version 300 es
${FIELD}
uniform sampler2D u_state;
uniform vec4 u_domain;  // x0, y0, x1, y1 in anchor px
uniform float u_step;   // anchor px per m/s this tick
uniform float u_dt;
uniform vec3 u_life;    // min, span, fade
uniform uint u_seed;
uniform int u_reset;
out vec4 o;
uint hash(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
float rnd(uint id, uint k) { return float(hash(id * 0x9E3779B9u + k * 0x85EBCA6Bu + u_seed) >> 8) / 16777216.0; }
void main() {
  ivec2 ij = ivec2(gl_FragCoord.xy);
  uint id = uint(ij.y * ${TW} + ij.x);
  vec4 s = texelFetch(u_state, ij, 0);
  bool out_ = s.x < u_domain.x || s.y < u_domain.y || s.x > u_domain.z || s.y > u_domain.w;
  vec3 next = u_reset == 1 ? vec3(0.0) : advance(s.xy, u_step);
  if (u_reset == 1 || out_ || s.z >= s.w || next.z < 0.5) {
    vec2 p = mix(u_domain.xy, u_domain.zw, vec2(rnd(id, 1u), rnd(id, 2u)));
    float life = u_life.x + u_life.y * rnd(id, 3u);
    /* A full reset, or a strand the camera left behind, starts mid-life so the view never empties and refills in step. */
    float age = (u_reset == 1 || out_) ? life * rnd(id, 4u) : 0.0;
    o = vec4(p, age, life);
    return;
  }
  o = vec4(next.xy, s.z + u_dt, s.w);
}`;

/** Block k of the trail texture (rows k*TH..) holds point k of every strand. */
const TRAIL_FS = `#version 300 es
${FIELD}
uniform sampler2D u_state;
uniform int u_th;
uniform float u_step;
out vec4 o;
void main() {
  ivec2 ij = ivec2(gl_FragCoord.xy);
  int k = ij.y / u_th;
  vec4 s = texelFetch(u_state, ivec2(ij.x, ij.y - k * u_th), 0);
  vec2 p = s.xy;
  float ok = 1.0;
  for (int i = 0; i < k; i++) {
    vec3 n = advance(p, -u_step);
    if (n.z < 0.5) { ok = 0.0; break; }
    p = n.xy;
  }
  o = vec4(p, ok * edgeAt(p), length(fieldAt(s.xy).xy));
}`;

const DRAW_VS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D u_state, u_trail, u_ramp;
uniform int u_th, u_k, u_still;
uniform float u_scale;   // CSS px per anchor px
uniform vec2 u_offset;   // CSS px
uniform vec2 u_rot;      // cos, sin of the bearing
uniform vec2 u_view;     // CSS px
uniform float u_dpr, u_width, u_minw, u_alpha, u_cap_a, u_fade, u_taper, u_tailpow;
uniform float u_vscale, u_vmax; // field units -> the ramp's, and the ramp's top
uniform vec4 u_crest;           // on, length at 0 m, length per metre, bow
uniform float u_keep;           // share of the strands drawn
uniform vec2 u_cap, u_minlen;
out vec4 v_color;
out float v_across, v_half;
vec4 point(int i, int k) { return texelFetch(u_trail, ivec2(i % ${TW}, i / ${TW} + k * u_th), 0); }
vec4 along(int i, float k) {
  int a = int(floor(k));
  vec4 p = point(i, a), q = point(i, min(a + 1, u_k - 1));
  return vec4(mix(p.xy, q.xy, fract(k)), min(p.z, q.z), p.w);
}
void main() {
  int i = gl_InstanceID;
  int k = gl_VertexID >> 1;
  float side = float(gl_VertexID & 1) * 2.0 - 1.0;
  vec4 st = texelFetch(u_state, ivec2(i % ${TW}, i / ${TW}), 0);
  vec4 head = point(i, 0);
  float last = float(u_k - 1);
  /* The strand reels out from where it was born and reels in again at the end of its life. */
  float reel = u_still == 1 ? 1.0 : clamp(min(st.z, st.w - st.z) / u_fade, 0.0, 1.0);
  float value = head.w * u_vscale;
  float keep = step(fract(sin(float(i) * 12.9898) * 43758.5453), u_keep);
  float w, alpha, h;
  vec2 s;
  if (u_crest.x > 0.5) {
    /* A crest: the strand's points laid across the way the wave travels (its head minus the point behind), bowed
       forward at the middle, longer for a higher sea; round ends. */
    vec2 dv = (head.xy - point(i, 1).xy) * u_scale;
    float dl = length(dv);
    vec2 fwd = dl > 1e-4 ? dv / dl : vec2(1.0, 0.0);
    vec2 acr = vec2(-fwd.y, fwd.x);
    float L = u_crest.y + u_crest.z * min(value, 6.0);
    float c = 2.0 * float(k) / last - 1.0;
    vec2 tang = acr * 0.5 * L - fwd * (2.0 * u_crest.w * L * c);
    vec2 n = normalize(vec2(-tang.y, tang.x));
    float want = u_width * mix(0.35, 1.0, sqrt(max(0.0, 1.0 - c * c)));
    w = max(want, u_minw / u_dpr);
    alpha = min(u_cap_a, u_alpha) * (want / w) * head.z * reel * keep * step(1e-4, dl);
    h = 0.5 * w + 0.75 / u_dpr;
    s = head.xy * u_scale + acr * (0.5 * L * c) - fwd * (u_crest.w * L * c * c) + u_offset + n * side * h;
  } else {
    float full = length((head.xy - point(i, u_k - 1).xy) * u_scale);
    float over = max(full - u_cap.x, 0.0);
    float span = min(full, u_cap.x) + (u_cap.y - u_cap.x) * (1.0 - exp(-over / (u_cap.y - u_cap.x)));
    float share = reel * (full > 1e-3 ? span / full : 0.0);
    vec4 here = along(i, float(k) * share);
    vec2 d = (along(i, max(float(k) - 1.0, 0.0) * share).xy - along(i, min(float(k) + 1.0, last) * share).xy) * u_scale;
    float len = length(d);
    vec2 n = len > 1e-4 ? vec2(-d.y, d.x) / len : vec2(0.0, 1.0);
    float progress = 1.0 - float(k) / last;            // 1 at the head, 0 at the tail
    float want = u_width * mix(u_taper, 1.0, progress);
    w = max(want, u_minw / u_dpr);
    /* A strand thinner than the pixel floor is drawn at the floor and gives up opacity instead. */
    alpha = min(u_cap_a, u_alpha) * (want / w) * here.z * keep * pow(progress, u_tailpow) * smoothstep(u_minlen.x, u_minlen.y, span * reel);
    h = 0.5 * w + 0.75 / u_dpr;
    s = here.xy * u_scale + u_offset + n * side * h;
  }
  vec2 c = s - 0.5 * u_view;
  s = 0.5 * u_view + vec2(u_rot.x * c.x + u_rot.y * c.y, -u_rot.y * c.x + u_rot.x * c.y);
  gl_Position = vec4(s.x / u_view.x * 2.0 - 1.0, 1.0 - s.y / u_view.y * 2.0, 0.0, 1.0);
  v_color = vec4(texture(u_ramp, vec2(clamp(value / u_vmax, 0.0, 1.0), 0.5)).rgb, alpha);
  v_across = side * h;
  v_half = 0.5 * w;
}`;

const DRAW_FS = `#version 300 es
precision highp float;
uniform float u_dpr;
in vec4 v_color;
in float v_across, v_half;
out vec4 o;
void main() {
  float a = v_color.a * clamp((v_half - abs(v_across)) * u_dpr + 0.5, 0.0, 1.0);
  o = vec4(v_color.rgb * a, a);
}`;

interface Program {
  id: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
}

const mercX = (lng: number) => (lng + 180) / 360;
const mercY = (lat: number) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;

/** True when WebGL runs on the CPU: the layer then shows one still frame instead of animating, as the original does. */
export function isSoftwareGl(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|software|basic render|softpipe/i.test(name);
}

export class FlowLayer implements CustomLayerInterface {
  readonly id = 'flow';
  readonly type = 'custom' as const;
  readonly renderingMode = '2d' as const;

  private map: MapLibreMap | null = null;
  private gl!: WebGL2RenderingContext;
  private update!: Program;
  private trail!: Program;
  private draw!: Program;
  private vao!: WebGLVertexArrayObject;
  private fbo!: WebGLFramebuffer;
  private states: [WebGLTexture, WebGLTexture] | null = null;
  private trailTex: WebGLTexture | null = null;
  private rampTex!: WebGLTexture;
  private frames = new Map<number, WebGLTexture>();

  private th = 0;
  private count = 0;
  private cur = 0;
  private anchor: [number, number] = [0, 0];
  private refZoom = 11;
  private needsReset = true;
  private stillDirty = true;
  private lastTick = 0;
  private seed = 1;
  private timer = 0;
  private ready = false;
  /** Frame-by-frame capture (src/share): the strands move one step per step() instead of with the clock. */
  private manual: 'still' | 'moving' | null = null;
  private stepDue = false;

  constructor(
    private field: Field,
    private theme: Theme,
    private time: number,
    private params: FlowParams,
    private readonly still: boolean,
  ) {}

  private get kind(): KindLook {
    return KINDS[this.field.kind];
  }

  /** Another Fluxo: its frames upload on first use, its ramp now, and the strands start afresh. */
  setField(field: Field) {
    if (field === this.field) return;
    this.field = field;
    if (!this.ready) return;
    for (const t of this.frames.values()) this.gl.deleteTexture(t);
    this.frames.clear();
    this.uploadRamp();
    this.needsReset = true;
    this.stillDirty = true;
    this.map?.triggerRepaint();
  }

  /** Still strands on screen (reduced motion, software GL) or in a still capture. */
  private get isStill(): boolean {
    return this.manual ? this.manual === 'still' : this.still;
  }

  /**
   * Hands the clock to a capture: 'still' draws the strands at rest, 'moving' advances them exactly one simulation step
   * (1/SIM_HZ s) per step(), however long a frame takes to make. null gives the clock back.
   */
  capture(mode: 'still' | 'moving' | null) {
    this.manual = mode;
    clearTimeout(this.timer);
    this.timer = 0;
    this.needsReset = true;
    this.stillDirty = true;
    this.map?.triggerRepaint();
  }

  /** In a 'moving' capture: the next frame drawn is one step further on. */
  step() {
    this.stepDue = true;
    this.map?.triggerRepaint();
  }

  setTime(epoch: number) {
    this.time = epoch;
    this.stillDirty = true;
    this.map?.triggerRepaint();
  }

  setParams(params: FlowParams) {
    this.params = params;
    if (this.ready) this.resize();
  }

  setTheme(theme: Theme) {
    this.theme = theme;
    if (this.ready) this.uploadRamp();
    this.map?.triggerRepaint();
  }

  /** The WebGL context is gone with everything this layer made in it; a new layer replaces this one once it is back. */
  detach() {
    this.map?.off('resize', this.resize);
    this.map?.off('move', this.onMove);
    clearTimeout(this.timer);
    this.ready = false;
    this.map = null;
  }

  onAdd(map: MapLibreMap, gl: WebGL2RenderingContext) {
    this.map = map;
    this.gl = gl;
    if (!gl.getExtension('EXT_color_buffer_float')) {
      console.warn('flow: this browser cannot render to float textures; the strands are off');
      return;
    }
    this.update = this.program(QUAD_VS, UPDATE_FS);
    this.trail = this.program(QUAD_VS, TRAIL_FS);
    this.draw = this.program(DRAW_VS, DRAW_FS);
    this.vao = gl.createVertexArray()!;
    this.fbo = gl.createFramebuffer()!;
    this.rampTex = gl.createTexture()!;
    this.uploadRamp();
    this.ready = true;
    this.resize();
    map.on('resize', this.resize);
    map.on('move', this.onMove);
  }

  onRemove(map: MapLibreMap, gl: WebGL2RenderingContext) {
    map.off('resize', this.resize);
    map.off('move', this.onMove);
    clearTimeout(this.timer);
    if (!this.ready) return;
    for (const p of [this.update, this.trail, this.draw]) gl.deleteProgram(p.id);
    for (const t of [...(this.states ?? []), this.trailTex, this.rampTex, ...this.frames.values()]) gl.deleteTexture(t);
    gl.deleteFramebuffer(this.fbo);
    gl.deleteVertexArray(this.vao);
    this.frames.clear();
    this.ready = false;
    this.map = null;
  }

  private onMove = () => {
    this.stillDirty = true;
  };

  private resize = () => {
    const { clientWidth: w, clientHeight: h } = this.map!.getCanvas();
    const th = Math.max(8, Math.ceil(((w + 2 * MARGIN) * (h + 2 * MARGIN)) / this.params.areaPerStrand / TW));
    if (th === this.th) return;
    const gl = this.gl;
    for (const t of [...(this.states ?? []), this.trailTex]) if (t) gl.deleteTexture(t);
    this.th = th;
    this.count = TW * th;
    this.states = [this.floatTexture(TW, th), this.floatTexture(TW, th)];
    this.trailTex = this.floatTexture(TW, th * TRAIL.points);
    this.needsReset = true;
  };

  /** Offscreen passes run before the map is drawn. */
  prerender(gl: WebGL2RenderingContext, _args: CustomRenderMethodInput) {
    if (!this.ready || !this.states || !this.trailTex) return;
    const map = this.map!;
    if (this.needsReset) {
      const c = map.getCenter();
      this.anchor = [mercX(c.lng), mercY(c.lat)];
      this.refZoom = map.getZoom();
    }
    const now = performance.now();
    const still = this.isStill;
    const due = this.needsReset || (this.manual ? this.stepDue : now - this.lastTick >= 1000 / SIM_HZ - 2);
    if (still ? !this.stillDirty && !this.needsReset : !due) return;
    const dt = this.needsReset || this.manual ? 1 / SIM_HZ : Math.min(0.1, (now - this.lastTick) / 1000);
    this.lastTick = now;
    this.stepDue = false;

    const { scale, offset } = this.view();
    const canvas = map.getCanvas();
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    // The rotated view's bounding box, in anchor px.
    const a = (map.getBearing() * Math.PI) / 180;
    const hw = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h) / 2 + MARGIN;
    const hh = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * h) / 2 + MARGIN;
    const cx = (w / 2 - offset[0]) / scale;
    const cy = (h / 2 - offset[1]) / scale;
    const domain = [cx - hw / scale, cy - hh / scale, cx + hw / scale, cy + hh / scale] as const;

    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.CULL_FACE);
    gl.colorMask(true, true, true, true);

    const look = FLOW_LOOK;
    const kind = this.kind;
    const step = (TRAIL.stepPx * look.length * kind.pace) / scale;
    const reset = this.needsReset || (still && this.stillDirty);

    this.bindField(this.update);
    this.bindTexture(2, this.states[this.cur]!, this.update.u.u_state);
    gl.uniform4f(this.update.u.u_domain!, ...domain);
    gl.uniform1f(this.update.u.u_step!, ((this.params.headPx * look.speed * kind.pace) / scale) * dt * SIM_HZ);
    gl.uniform1f(this.update.u.u_dt!, dt);
    gl.uniform3f(this.update.u.u_life!, kind.life.min * look.life, kind.life.span * look.life, kind.life.reel);
    gl.uniform1ui(this.update.u.u_seed!, still ? 7 : (this.seed = (this.seed * 1664525 + 1013904223) >>> 0));
    gl.uniform1i(this.update.u.u_reset!, reset ? 1 : 0);
    this.target(this.states[1 - this.cur]!, TW, this.th);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.cur = 1 - this.cur;

    this.bindField(this.trail);
    this.bindTexture(2, this.states[this.cur]!, this.trail.u.u_state);
    gl.uniform1i(this.trail.u.u_th!, this.th);
    gl.uniform1f(this.trail.u.u_step!, step);
    this.target(this.trailTex, TW, this.th * TRAIL.points);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindVertexArray(null);
    this.needsReset = false;
    this.stillDirty = false;
  }

  render(gl: WebGL2RenderingContext, _args: CustomRenderMethodInput) {
    if (!this.ready || !this.states || !this.trailTex || this.needsReset) return;
    const map = this.map!;
    const canvas = map.getCanvas();
    const { scale, offset } = this.view();
    const a = (map.getBearing() * Math.PI) / 180;
    const { u } = this.draw;
    const look = FLOW_LOOK;
    const kind = this.kind;
    gl.useProgram(this.draw.id);
    gl.bindVertexArray(this.vao);
    this.bindTexture(0, this.states[this.cur]!, u.u_state);
    this.bindTexture(1, this.trailTex, u.u_trail);
    this.bindTexture(2, this.rampTex, u.u_ramp);
    gl.uniform1i(u.u_th!, this.th);
    gl.uniform1i(u.u_k!, TRAIL.points);
    gl.uniform1i(u.u_still!, this.isStill ? 1 : 0);
    gl.uniform1f(u.u_scale!, scale);
    gl.uniform2f(u.u_offset!, ...offset);
    gl.uniform2f(u.u_rot!, Math.cos(a), Math.sin(a));
    gl.uniform2f(u.u_view!, canvas.clientWidth, canvas.clientHeight);
    gl.uniform1f(u.u_dpr!, canvas.width / canvas.clientWidth);
    gl.uniform1f(u.u_width!, TRAIL.width * look.width);
    gl.uniform1f(u.u_minw!, TRAIL.minWidth);
    gl.uniform1f(u.u_alpha!, Math.min(1, TRAIL.alpha * look.alpha));
    gl.uniform1f(u.u_cap_a!, TRAIL.alphaCap);
    gl.uniform2f(u.u_cap!, kind.cap[0] * look.length, kind.cap[1] * look.length);
    gl.uniform2f(u.u_minlen!, ...TRAIL.minLength);
    gl.uniform1f(u.u_fade!, kind.life.reel);
    gl.uniform1f(u.u_vscale!, kind.vscale);
    gl.uniform1f(u.u_vmax!, SCALE[this.field.kind].max);
    gl.uniform4f(u.u_crest!, kind.crest ? 1 : 0, ...(kind.crest ?? [0, 0, 0]));
    gl.uniform1f(u.u_keep!, kind.keep);
    gl.uniform1f(u.u_taper!, look.taper);
    gl.uniform1f(u.u_tailpow!, TRAIL.tailPow);
    // Depth testing stays as MapLibre set it: opaque land above this layer is drawn first and only depth hides the strands there.
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, TRAIL.points * 2, this.count);
    gl.bindVertexArray(null);

    if (!this.isStill && !this.manual && !this.timer) {
      // The whole map redraws with the strands, so pace it at the simulation rate rather than the display's.
      this.timer = window.setTimeout(() => {
        this.timer = 0;
        if (!document.hidden) this.map?.triggerRepaint();
        else document.addEventListener('visibilitychange', () => this.map?.triggerRepaint(), { once: true });
      }, 1000 / SIM_HZ);
    }
  }

  /** CSS px per anchor px, and where the anchor sits on the unrotated screen. */
  private view(): { scale: number; offset: [number, number] } {
    const map = this.map!;
    const canvas = map.getCanvas();
    const scale = 2 ** (map.getZoom() - this.refZoom);
    const world = 512 * 2 ** map.getZoom();
    const c = map.getCenter();
    const pad = map.getPadding();
    return {
      scale,
      offset: [
        canvas.clientWidth / 2 + ((pad.left ?? 0) - (pad.right ?? 0)) / 2 - (mercX(c.lng) - this.anchor[0]) * world,
        canvas.clientHeight / 2 + ((pad.top ?? 0) - (pad.bottom ?? 0)) / 2 - (mercY(c.lat) - this.anchor[1]) * world,
      ],
    };
  }

  private bindField(p: Program) {
    const gl = this.gl;
    const m = this.field.meta;
    const { i0, i1, t } = this.field.at(this.time);
    gl.useProgram(p.id);
    this.bindTexture(0, this.frameTexture(i0), p.u.u_f0);
    this.bindTexture(1, this.frameTexture(i1), p.u.u_f1);
    gl.uniform1f(p.u.u_ft!, t);
    gl.uniform4f(p.u.u_grid!, m.lonMin, m.latMax, m.dlon, m.dlat);
    gl.uniform2f(p.u.u_gsize!, m.cols, m.rows);
    gl.uniform2f(p.u.u_anchor!, ...this.anchor);
    gl.uniform1f(p.u.u_ascale!, 512 * 2 ** this.refZoom);
    gl.uniform1f(p.u.u_minms!, this.kind.minPace);
  }

  private bindTexture(unit: number, tex: WebGLTexture, loc: WebGLUniformLocation | null | undefined) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, tex);
    this.gl.uniform1i(loc ?? null, unit);
  }

  private target(tex: WebGLTexture, w: number, h: number) {
    const gl = this.gl;
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, w, h);
  }

  private floatTexture(w: number, h: number): WebGLTexture {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h);
    this.filter(gl.NEAREST);
    return t;
  }

  private filter(mode: number) {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mode);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mode);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private resetUnpack() {
    const gl = this.gl;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }

  /** Frames upload on first use; RGBA16F is linearly filterable in core WebGL2. */
  private frameTexture(i: number): WebGLTexture {
    const hit = this.frames.get(i);
    if (hit) return hit;
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    this.resetUnpack();
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA16F,
      this.field.meta.cols,
      this.field.meta.rows,
      0,
      gl.RGBA,
      gl.FLOAT,
      this.field.frame(i),
    );
    this.filter(gl.LINEAR);
    this.frames.set(i, t);
    return t;
  }

  private uploadRamp() {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.rampTex);
    this.resetUnpack();
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      256,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      rampTexture(this.theme, this.field.kind),
    );
    this.filter(gl.LINEAR);
  }

  private program(vs: string, fs: string): Program {
    const gl = this.gl;
    const id = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`flow shader: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(id, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(`flow program: ${gl.getProgramInfoLog(id)}`);
    const u: Program['u'] = {};
    for (let i = 0, n = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) as number; i < n; i++) {
      const name = gl.getActiveUniform(id, i)!.name;
      u[name] = gl.getUniformLocation(id, name);
    }
    return { id, u };
  }
}

/** Independent scales for wind (kn), surface current (kn) and waves (m). */
export type Theme = 'day' | 'night' | 'red';
export type Stop = readonly [value: number, hex: string];
export type RGB = [number, number, number];
/** What a ramp colours: the wind or the current in knots, the waves' height in metres. */
export type FlowKind = 'wind' | 'current' | 'wave';

export const RAMP_MAX_KN = 50;

const KNOTS = [0, 3, 5, 10, 15, 20, 25, 30, 40, 50] as const;
const COLOURS: Record<'day' | 'night', readonly string[]> = {
  night: ['#66adff', '#64acff', '#10c7f1', '#31df43', '#ffe023', '#ff9718', '#ff4130', '#ca2635', '#986168', '#a5a5a5'],
  day: ['#084285', '#074d9c', '#006caa', '#087923', '#947500', '#c25100', '#bf100f', '#890b19', '#231416', '#666666'],
};
/** Red (night-vision) theme is a stepped monochrome ramp (the wind's steps every 5 kn); the page-level filter turns it red. */
const RED_STEPS = ['#333333', '#505050', '#6d6d6d', '#8a8a8a', '#a7a7a7', '#c4c4c4', '#e1e1e1', '#ffffff'];

/** Checked with the dataviz palette validator: one hue, steady lightness steps, the lowest step clear of the map. */
const SEA: Record<'current' | 'wave', { at: readonly number[]; night: readonly string[]; day: readonly string[] }> = {
  current: {
    at: [0, 0.25, 0.5, 1, 1.5, 2, 3, 4],
    night: ['#2b7068', '#23877d', '#099f92', '#07b6a7', '#04cdbd', '#45e2d2', '#89f2e5', '#c8fff7'],
    day: ['#66b8b7', '#33a7a7', '#049393', '#097e7e', '#036969', '#055555', '#024242', '#003030'],
  },
  wave: {
    at: [0, 0.5, 1, 2, 3, 4, 6, 8],
    night: ['#685796', '#7c64ba', '#9272df', '#a782ff', '#b89fff', '#cbbbfe', '#ded6fe', '#f2effe'],
    day: ['#b1a6d6', '#9e8dd2', '#8d75cc', '#7c5bc6', '#6c42ba', '#5a31a0', '#472383', '#351666'],
  },
};

/** The top of each scale, the ticks a legend prints and the unit. */
export const SCALE: Record<FlowKind, { max: number; ticks: readonly number[]; unit: string }> = {
  wind: { max: RAMP_MAX_KN, ticks: [0, 10, 20, 30, 40, 50], unit: 'kn' },
  current: { max: 4, ticks: [0, 1, 2, 3, 4], unit: 'kn' },
  wave: { max: 8, ticks: [0, 2, 4, 6, 8], unit: 'm' },
};

const redStops = (max: number): Stop[] => {
  const step = max / RED_STEPS.length;
  return RED_STEPS.flatMap((c, i): Stop[] =>
    i
      ? [
          [i * step - max / 4000, RED_STEPS[i - 1]!],
          [i * step, c],
        ]
      : [[0, c]],
  );
};

export const windStops = (theme: Theme): Stop[] =>
  theme === 'red' ? redStops(40) : KNOTS.map((kn, i): Stop => [kn, COLOURS[theme][i]!]);

export function flowStops(kind: FlowKind, theme: Theme): Stop[] {
  if (kind === 'wind') return windStops(theme);
  if (theme === 'red') return redStops(SCALE[kind].max);
  const s = SEA[kind];
  return s.at.map((v, i): Stop => [v, s[theme][i]!]);
}

export const hexToRgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;

export function sampleRamp(stops: readonly Stop[], value: number): RGB {
  if (value <= stops[0]![0]) return hexToRgb(stops[0]![1]);
  const last = stops[stops.length - 1]!;
  if (value >= last[0]) return hexToRgb(last[1]);
  let i = 1;
  while (stops[i]![0] < value) i++;
  const [k0, c0] = stops[i - 1]!;
  const [k1, c1] = stops[i]!;
  const t = (value - k0) / (k1 - k0);
  const a = hexToRgb(c0);
  const b = hexToRgb(c1);
  return a.map((v, j) => Math.round(v + (b[j]! - v) * t)) as RGB;
}

export const windColour = (theme: Theme, kn: number) => `rgb(${sampleRamp(windStops(theme), kn).join(', ')})`;
export const flowColour = (kind: FlowKind, theme: Theme, value: number) =>
  `rgb(${sampleRamp(flowStops(kind, theme), value).join(', ')})`;

export const rampGradient = (theme: Theme, kind: FlowKind = 'wind') => {
  const { max } = SCALE[kind];
  return `linear-gradient(90deg, ${flowStops(kind, theme)
    .filter(([v]) => v <= max)
    .map(([v, hex]) => `${hex} ${((v / max) * 100).toFixed(1)}%`)
    .join(', ')})`;
};

/** RGBA8 lookup texture for the flow shader: 0 at the left, the scale's top at the right. */
export function rampTexture(theme: Theme, kind: FlowKind = 'wind', size = 256): Uint8Array {
  const stops = flowStops(kind, theme);
  const out = new Uint8Array(size * 4);
  for (let i = 0; i < size; i++) out.set([...sampleRamp(stops, (i / (size - 1)) * SCALE[kind].max), 255], i * 4);
  return out;
}

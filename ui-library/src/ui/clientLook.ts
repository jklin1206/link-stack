type Values = Record<`--part-${string}`, string>;
export type Look = { base?: Values; light?: Values; dark?: Values };
export type ClientLookOptions = {
  /** The brand color as six-digit hex, such as "#0b6e4f". */
  accent: string;
  font?: string;
  /** Turns the greys a little toward this color, such as a warm sand for a studio. Six-digit hex. */
  tint?: string;
  /** Corner of a card in pixels. Buttons, keys and labels follow it. */
  radius?: number;
};

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a) + 0.05, luminance(b) + 0.05];
  return Math.max(x, y) / Math.min(x, y);
};
const mix = (from: string, to: string, share: number) => {
  const target = channels(to);
  const mixed = channels(from).map((c, at) => Math.round(c + (target[at]! - c) * share));
  return `#${mixed.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
};
const leastLineContrast = 3;
const mixUntilVisible = (
  color: string,
  face: string,
  toward: string,
  least = leastLineContrast,
) => {
  for (let share = 0; share < 1; share += 0.05) {
    const shade = mix(color, toward, share);
    if (contrast(shade, face) >= least) return shade;
  }
  return toward;
};

/** The greys of the look, each turned toward the tint. Text on them keeps a contrast of 4.5. */
const greys = (tint: string, isDark: boolean): Values => {
  const [soft, side] = isDark
    ? [mix('#303137', tint, 0.08), mix('#16171a', tint, 0.05)]
    : [mix('#f3f3f5', tint, 0.055), mix('#fafafb', tint, 0.045)];
  return {
    '--part-soft': soft,
    '--part-side': side,
    '--part-fill': isDark ? mix('#28292e', tint, 0.06) : mix('#f7f7f9', tint, 0.04),
    '--part-line': isDark ? mix('#323339', tint, 0.08) : mix('#eeeef1', tint, 0.08),
    '--part-ink': isDark ? mix('#f5f5f6', tint, 0.03) : mix('#1a1a1d', tint, 0.07),
    '--part-mute': isDark
      ? mixUntilVisible(mix('#a5a6b0', tint, 0.1), soft, '#ffffff', 4.6)
      : mixUntilVisible(mix('#6b6b73', tint, 0.14), soft, '#000000', 4.6),
  };
};

/** A client's look from one brand color. Buttons keep the exact color; their text stays readable. */
export function clientLook({ accent, tint, font, radius }: ClientLookOptions): Look {
  for (const color of tint === undefined ? [accent] : [accent, tint]) {
    if (!/^#[0-9a-f]{6}$/i.test(color)) {
      throw new Error(`clientLook needs a six-digit hex color, got "${color}"`);
    }
  }
  const colors = (face: string, toward: string): Values => {
    const line = mixUntilVisible(accent, face, toward);
    return {
      '--part-accent': accent,
      '--part-on-accent': contrast(accent, '#ffffff') >= 4.5 ? '#ffffff' : '#000000',
      '--part-accent-line': line,
      '--part-focus': line,
      '--part-link': mixUntilVisible(accent, face, toward, 4.6),
      '--part-chart-solo': line,
      ...(tint && greys(tint, face !== '#ffffff')),
    };
  };
  const base: Values = {};
  if (font) base['--part-font'] = font;
  if (radius !== undefined) {
    base['--part-radius'] = `${radius}px`;
    base['--part-radius-control'] = `${radius / 2}px`;
    base['--part-radius-key'] = `${radius / 4}px`;
    base['--part-radius-tag'] = radius < 12 ? `${radius / 2}px` : '999px';
  }
  return { base, light: colors('#ffffff', '#000000'), dark: colors('#1f2024', '#ffffff') };
}

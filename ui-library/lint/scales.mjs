/** The steps of `patterns/spacing.rules.md`, and the CSS that each scale is for. */
export const scales = {
  spacing: {
    of: /^(padding|margin|gap|row-gap|column-gap|--part-pad)/,
    steps: [0, 1, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96],
  },
  text: { of: /^font(-size)?$/, steps: [12, 13, 14, 16, 20, 24, 28, 32] },
  corners: { of: /radius/, steps: [0, 1, 2, 4, 6, 8, 12, 16, 24, 999] },
};

/**
 * The sizes in one line of CSS that are not on its scale. What stands after a slash in `font` is
 * the height of the line.
 * @param {string} name @param {string} value
 */
export function offScale(name, value) {
  const text = name === 'font' ? value.replace(/\/\s*[\d.]+px/g, '') : value;
  const sizes = [...text.matchAll(/(?<![\d.])(\d*\.?\d+)px/g)].map(([, size]) => Number(size));
  return Object.entries(scales)
    .filter(([, { of }]) => of.test(name))
    .flatMap(([scale, { steps }]) =>
      [...new Set(sizes)]
        .filter((size) => !steps.includes(size))
        .map((size) => ({ size: `${size}px`, scale, steps })),
    );
}

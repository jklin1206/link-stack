const step = { x: 1.5076, y: 1.5153 };
/** Land as dots. Each text is a row from north to south, with four dots in each letter. */
const rows =
  '0000797c3ff000401ffffff8 07f7fb8e3fe001e07fffffffe 0fffe3c63fc003f0ffffffffe 1fffffe7bf8007ffffffffffe 1fffffef9e0c07ffffffffffe 1fffffcf1e0c0fffffffffffe 0fffff830e001dffffffffffe 0fffff0f0c001fffffffffffc 071fff0f80009e7ffffffff6 0007ff8f800084ffffffff06 0007ffefc001ddfffffffe0e 0003ffffc001dfffffffff8c 0003ffffe000ffffffffff88 0001ffff20003fffffffff8 0001ffff20007fffffffff 0001fffe00007fcffffffe 0001fffe0001e1fefffffc 0001fff80001c07effffe8 0000fff80000f87fffffeb8 00007ff00001f81fffffe 00007fe00001fffffffff 00003e000003ffffffffe 00000e000007fffffffff 00000e480007ffffc7df 00000f820007fff7c3df1 000000e00007ffff0307 0000002f8003ffff0105 0000001fe003ffff000408 0000000ff0000ffe00044 0000001ff8000ffc0004d 0000001ffe000ff80002438 0000001fff0007f0000000e4 0000000fff0007f00000002 0000000ffe0007f900000e 00000007fe0007fb00001fc 00000003fe0007f600003fe 00000003fc0007f600007fe 00000003f80007e000007ff 00000003f00003c000007ff 00000003f00003c000007ff 00000003c0000000000001e 00000007c0000000000000e02 0000000780000000000000006 0000000700000000000000008 0000000f00000000000000008 0000000e 00000006 00000006'.split(
    ' ',
  );

/** The part of the drawing that has dots. */
export const world = { left: 2, top: -1, width: 148, height: 73 };

/** One path that draws every dot, with a round line of no length. */
export const worldPath = rows
  .flatMap((row, down) =>
    [...row].flatMap((letter, at) =>
      [0, 1, 2, 3]
        .filter((bit) => parseInt(letter, 16) & (8 >> bit))
        .map((bit) => {
          const x = 0.375 + (at * 4 + bit + (down % 2) / 2) * step.x;
          return `M${x.toFixed(1)} ${(0.375 + down * step.y).toFixed(1)}h0`;
        }),
    ),
  )
  .join('');

const share = (value: number) => Math.max(0.01, Math.min(0.99, value));

/** Where a place stands, as a share of the width and of the height. */
export function placeOf(lat: number, lng: number) {
  const north = Math.log(
    Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * Math.PI) / 360),
  );
  const x = ((((lng + 180) % 360) + 360) % 360) * 0.41611 + 0.253;
  const y = 45.13 - north * 24.97;
  return { x: share((x - world.left) / world.width), y: share((y - world.top) / world.height) };
}

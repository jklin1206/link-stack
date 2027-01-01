# Motion

Ask first how often people see it. What a key starts, and a menu opened all day such as a context menu or the command palette, is there at once.

- **The larger it is, the longer it takes**: a tooltip 150 ms, a menu 250, a dialog or a drawer 350. They close in 150, a tooltip in 80, and a drawer as fast as the swipe.
- **The larger it is, the less it grows**: a menu from 0.96, a dialog from 0.98. Both close to 0.99.
- A pressed button goes to 0.96 in 150 ms, every button the same. A row, a card and a checkbox keep a size of their own.
- An icon that changes in place, such as copy to a check, fades into the new one: `SwapIcon`.
- **Motion says where a thing came from or went.** When it says nothing, leave it out.
- One thing moves at a time. When rows change place, nothing else in view does.
- The next action can stop every motion, which goes on from where it is on screen.
- What a hand holds follows it 1 to 1. Nothing bounces, unless a flick caused it.
- A chart moves when its data changes, not when it first shows. Growth at first says nothing and delays reading.
- With reduced motion nothing travels or grows. What opens over the page, and an icon that changes, fades in 150 ms. The rest changes at once.
- Replay new motion at a tenth of its speed before you call it done. Speed hides a jump, a cut edge and a late text.

The parts bring their own motion. For an app's own thing, use `motion.ts`: `glideRows` for rows that change place, `fadeOut` for a row that leaves a list, `driftFromPress` for a box that opens in the middle.

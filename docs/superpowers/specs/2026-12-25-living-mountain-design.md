# Living mountain background

**Status:** approved and built 2026-12-25.

## Why
Make the portfolio feel snowy and snowboard-themed. My reading: it should show Tai'veyon's personality while the text stays the focus.

## What visitors see
- Layered snow-capped ridges behind the text, with an open slope across the lower part of the page.
- Line-drawn pines that grow in when the page loads, replacing the current branching trees.
- A small rider in an orange jacket linking S-turns down the slope. The track fades over 60 seconds. After each run there is a 3-second pause, then a new run.
- Light falling snow, and spray off the board on hard turns.
- **Light mode:** bluebird day. **Dark mode:** night riding, with stars and lamp-lit snow.
- Text and accent colors shift to cooler, higher-contrast shades; the peach tint goes.

## Rules
- Text stays readable: far trees and ridges are faint, and the scene never blocks clicks.
- Phones get fewer, fainter trees, fewer snowflakes and fewer ridges.
- With "reduce motion" on, visitors get a still scene with a partly carved run.
- Switching theme repaints the scene without restarting the run.

## Approaches considered
1. **Living mountain (picked):** strongest snowboard feel and fits the simulation interest; moderate work.
2. **Trail map:** most personality, but a full redesign and sparse with two projects.
3. **Just snowfall:** quickest, but reads as winter, not snowboarding.

## How it is built
- Plain canvas, no libraries or build step, on the existing `#root-bg` canvas.
- New `js/mountain.js` holds the scene; the old tree code in `js/main.js` goes.
- The unused double-pendulum code (its canvas is no longer on the page) goes too.
- The rider is a small simulation: gravity along the board drives speed, and edge angle sets turn radius.
- Colors change in `styles/styles.css`.

## Small fixes included
- On phones, the footer currently draws over the bottom menu; the menu should sit on top.
- The footer email link uses the browser's default blue; it should use the site's accent color.

## Not included
Trail rating badges, the conditions report, and changes to wording, layout or logo.

## Done when
Day, night, phone and reduced-motion views have been checked in a browser with no console errors, and text contrast meets WCAG AA.

## Update: side-on slopestyle (2026-12-25)
Requested after review; replaces the rider coming down toward the viewer. The run now crosses the bottom of the page from left to right, with the rider side-on: jump, rail, bigger jump (phones get one rail and one jump). The rider boardslides rails and does a random spin or flip off each jump, some with a grab. On wide screens the jumps sit either side of the footer text. The reduced-motion scene holds one frame, mid-grab over a jump.

## Update: rider character (2026-12-25)
The rider is now an original yeti with a Santa hat and scarf, built from 3D blocks and shown as pixel art. Flips are off-axis (corks): the body turns around a diagonal axis in 12 frames, with a crouch, stretch, tuck and landing squash. Diagonal flips are the most common trick, and the bigger jump can draw a double.

## Update: more riders and crashes (2026-12-25)
Four original riders take turns, one per run: yeti, penguin, reindeer and snowman. About one jump in four ends in a crash, at most once per run: the rider under-rotates, tumbles, loses the board, sits dazed under circling stars, shakes it off and hops back on.

## Update: pixel-art run toward the viewer (2026-12-25)
Requested with two snowboarding animations as references; replaces the side-on run, its physics and the smooth scenery. The whole background is now pixel art at one grid size. The rider drops in from a peak, carves down, slides a rail, throws a diagonal double flip toward the viewer, and lands large in the foreground with arms up and a glint on the goggles. All four riders wear striped beanies and goggles. Night has slow northern lights and a crescent moon. About one run in four ends in a crash. Animation runs at 20 frames a second. The riders and scenery are drawn from scratch: no frames, code or characters from the references are used. Reduced motion shows one still frame after the landing.

## Update: side-on double backflip (2026-12-25)
The user pointed to one specific post as the target, so the run now follows its choreography: a large rider seen three-quarters on goes nose down, through a dip, off a kicker, does two diagonal backflips and lands in a burst of snow. This replaces the rail and the flip toward the viewer. Riders wear a chunky knit beanie with a bobble and one-piece banded goggles, and the scene runs at 12 frames a second. Characters and pixels are still drawn from scratch; no frames from the post are used.

## Update: one looping rider (2026-12-25)
The user wants only the snowboarding animation for now, one step at a time. A single rider (the yeti) repeats the post's trick on the spot in the bottom-right foreground, about 3.75 seconds a loop. The full run, the other riders and crashes are kept in `js/mountain.js` behind `LOOP = false`. The post itself was briefly embedded and then removed.

The yeti's gear is a charcoal knit beanie, amber goggles and a purple board with a pink base, chosen by the user. The character itself stays original.

## Update: the rider crosses the page (2026-12-25)
The clip used as a reference was cropped to follow the rider, so the loop sat in one spot. The full video shows them crossing the frame, and the loop now does too: in from the left, down a hill, through a dip, off a lip just past the middle, two diagonal backflips, a landing on the right, then off screen. Each pass takes about four seconds, with a one-second gap.

## Update: joints (2026-12-25)
The rider was a stiff block. Legs, body length, both arms, lean, twist, board angle and the hat's tip now move separately, driven by the `MOVES` table in `js/mountain.js`: level body over a tilting board, crouch in the dip, spring at the lip with arms up, board leading the flip, grab, legs reaching for the snow, then a deep landing. The flip spins across the screen and tips on the way, so the board stays broad, and it hangs briefly on the sides. The poses were written by hand after watching the reference; no frames were copied.

The spine also bends (`arch` in the same table): curled in before the lip, then hips forward and head thrown back through the takeoff and both flips. The bend sits in the torso so the head and hat keep their shape.

## Update: the head and hat finish the arch (2026-12-25)
The head is now its own part (`buildHead`), turning on a neck at the top of the body. The `SPIN` table sets, for each point of a flip, the board's swing on screen, how far the head leads the body, how the hat's tip trails, and how far the body falls toward the tail. The takeoff is tall and straight; the arch opens just after it. `drawModel` takes several parts and keeps the nearest one at each pixel.

## Update: the jump sits right of the footer links (2026-12-25)
On wide pages `placeJump` moves the lip right until the flips clear the centered footer links, and `along` stretches the path to match. Poses and their timing are unchanged. Phones keep the jump in the middle, since text fills their width.

## Update: five riders, five tricks (2026-12-25)
Riders now take turns crossing the page, one at a time: yeti, penguin, reindeer, snowman and a new fox with a tail. The tricks are in the `TRICKS` table: double backflip, 720 spin, method grab, front flip and cork. Each lap of the riders shifts the tricks by one (`nextUp`), so there are 25 pairings. The snowman's head (`pops`) floats off during any trick and drops back on before the landing.

## Update: riding in pairs (2026-12-25)
On every third run `nextUp` adds a mate, who follows `GAP` seconds behind the first rider on a different trick. Everything else about the run is the same. The mate is off the page before the next run starts. Windows under 1200px stay solo: the flight is too short there and the two overlap.

## Update: animation craft pass (2026-12-25)
What the research said, and what changed because of it:
- Parts should not all start and arrive together; loose parts drag (Cooper, https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games). `LATE` offsets each joint; `dragAt` hangs hats and the fox's tail on a spring.
- Squash and stretch should keep volume (same source). Bodies widen as they shorten and thin as they lengthen; heads scale with them.
- Hold strong poses in the follow-through; a short stop on contact sells weight (same source, and https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026). The wind-up and the stomp now hold, then the rider rebounds past standing and settles.
- Smears fill the gap in very fast moves, used sparingly (https://rebusfarm.net/blog/smear-frames-in-animation-how-animators-create-fast-and-dynamic-motion). `drawSmear` leaves a half-see-through board on the fastest frames only.
- A method is pushed further the longer it is held, trailing arm high, board flat to the viewer (https://whitelines.com/snowboarding-advice/trick-tips/kicker/how-to-do-a-method.html). All grabs now keep moving while held.
- Riders look where they are going. `look` turns the head to the jump, then out at the viewer after landing.
- `heightAt` flattens the top of the jump for hang time. Snow bursts slow in the air and settle on the ground.
- Not done: W3C's rule for movement over five seconds beside other content asks for a pause control (https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide). Only the reduced-motion setting is respected so far.

## Update: smaller scene, longer jump (2026-12-25)
Art pixels are now 3 screen pixels (2 on phones), so riders, trees, hill and snow are all smaller. The jump covers more of the page and lasts 1.5 times as long: poses are still keyed to `BEAT`, and `keyTime` stretches the clock while riders are in the air. Pairs now appear from 1100px wide.
On wide pages the takeoff is now at 40% of the width and the landing at 93%. This replaces the earlier rule that flips stay clear of the footer links: riders now pass behind them, as the owner chose.

## Update: ten tricks, snow that answers the cursor (2026-12-25)
- New tricks: tail grab, superman, shifty, wildcat and misty. `TRICKS` gained `swing` (twist out one way and back the other) and `counter` (how much the head resists it). `nextUp` moves the tricks on by two each lap, so all 50 rider and trick combinations come round.
- Falling snow is on its own canvas (`#snow-bg`) at 30 FPS, so it responds quickly while the riders stay at 12. Flakes within `REACH` of the cursor part around it and are swept along when it moves. Touch is ignored, and reduced motion keeps the still picture.

## Update: the full trick list (2026-12-25)
- 32 tricks, from the owner's list plus the earlier ones: corks (720, 900, double 1080, triple 1440, quad 1800), frontside and backside rodeo, misty, underflip, flat spins (FS 720, BS 1080, cab 540, switch BS 900), wildcat, double wildcat, tamedog, backflips, front flip, eleven grabs, shifty and superman.
- A trick can now flip about an axis (`turns`) and spin about the rider's spine (`spins`) at once, which is what makes a cork. Both must finish on whole turns, except that a half spin lands switch: the rider leaves the page backwards. `switched` tricks ride in backwards.
- `reach` closes a hand on a chosen spot on the board. Heel-side grabs also turn the rider (`face`) so the hand can be seen.
- One version of each spin, not every rotation from 360 to 2160: at 12 frames a second, a flat 2160 would move about 80 degrees a frame and flicker.

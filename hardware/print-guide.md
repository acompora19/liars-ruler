# Printing the Bobber reference ball

The ball is what the app measures against, so the goal is a round ball of a known size. This is the "Bobber" look: red top, gold bottom, nothing painted. You can print up to five, numbered 1 to 5.

## Files

**NFC version (current):**

- `bobber_nfc_top_1.stl` to `bobber_nfc_top_5.stl`: the red tops, one per number.
- `bobber_nfc_plug.stl`: the plug that carries the NFC sticker.
- `bobber_bottom.stl`: the gold bottom. The same bottom fits every top.
- Three `_plate.3mf` files hold five tops, five plugs or five bottoms at once.

**Solid-top version (fallback, no tag):** the `bobber_top_*` files.

Print one ball first to check the fit.

The design scripts are `bobber.py` and `nfcball.py` (`ball.py` is the earlier plain version). To make the files again:
`pip install "manifold3d<4" trimesh numpy matplotlib`, then `python hardware/bobber.py hardware/out 5 nfc`.
Leave off `nfc` for solid tops. The number is how many numbered tops. It needs a bold TTF font; the path is at the top of `bobber.py`.

The scripts are not in this repo yet. They live in the 3D Print project under `claude/fish-measuring-ball/`; copy them into this `hardware/` folder.

## The design

| Item | Value |
|---|---|
| Nominal diameter | 50.0 mm (1.97 in) |
| Build | Two halves, printed flat face down, no supports. Glued on three 1.75 mm filament pins |
| Top half | Red. A pike on the side, and a ring with the ball's number (1 to 5) on top. Engraved 0.6 mm deep so it shows without paint. Nothing stands proud of the sphere |
| NFC tag | The top half has a 26 mm chamber, 19 mm deep, open at the flat face. A printed plug (25.4 x 17.6 mm) carries a 25 mm round NFC sticker on its top and is glued in flush, which puts the tag 3 to 7 mm under the top of the ball. Thinnest plastic over the chamber is 2.0 mm |
| Bottom half | Gold. One engraved stripe |
| Cord | 4.5 mm tunnel straight through the bottom half's cap; the cord ties in a loop |
| Equator | 0.4 mm chamfer on each half, so first-layer squish doesn't make the ball read wide |

## Print settings

- **Material:** PLA is fine for a late-June Canada trip. Keep the ball out of direct sun. PLA softens around 140 °F, and a warped ball measures wrong.
- **Color:** tops in Sparkle red, bottoms in Sparkle gold. Both stand out from green fish and dark water. The plug can be any color; it ends up hidden.
- **Layers:** 0.12 mm (smoother dome, rounder ball).
- **Walls:** 4. **Infill:** 15% gyroid. **Supports:** off.
- **No brim.** A brim leaves a ridge right at the equator, which is the edge that matters.

## Tag and plug

1. Write the tag first. The link for each ball is in the app under Settings → Ball tags.
2. Stick the NFC sticker (25 mm round, NTAG213 or NTAG215) flat on one end of the plug.
3. Slide the plug, sticker first, into the chamber in the red half. It should sit flush with the flat face with a little room above the sticker.
4. **Test the tap before gluing.** Tap the top of the phone to the top of the ball.
5. Glue the plug in with a little epoxy around its side. If the plug is too tight, sand its side, not the ball.

## Assembly

1. Push three short pieces of 1.75 mm filament into one half's holes. Each is about 11 mm long, half in each side.
2. Check the fit dry.
3. Glue with 5-minute epoxy around the face.
4. Line up the seam and hold it until it sets.

## Float test

At about 30 g of plastic in a 65 cm³ ball, a sealed ball floats. Drop it in a bucket. If it slowly sinks or bubbles at the seam, add epoxy along the seam.

## Cord

Thread 2 to 4 mm cord through the tunnel in the gold half, tie it in a loop, and add a small snap or clip.

## Don't sand it

Knock down a seam bump if there is one, and nothing more. Sanding changes the diameter.

## Then measure it

Type each ball's real size into the app under Settings → Ball sizes, next to its number.

- **Calipers:** measure across the equator in two directions and once across the seam. Average the three.
- **No calipers:** wrap a thin paper strip around the ball at its widest (across the seam, not along it), mark where it overlaps, and measure the strip. Diameter = strip length ÷ 3.1416. The app does this division for you under "How to measure a ball".

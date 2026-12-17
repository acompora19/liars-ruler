# Printing the 50 mm reference ball

The ball is what the app measures against, so the goal is a round ball of a known size.

## Files

- `ball_50mm_plate.3mf` has both halves on one plate. You can also print `half_A` and `half_B` separately.
- The design script is `ball.py`. To make the files again:
  `pip install "manifold3d<4" trimesh numpy`, then `python hardware/ball.py hardware/out 50`.
  The last number is the diameter in millimeters.

`ball.py` is not in this repo yet. It lives in the 3D Print project as `claude/fish-measuring-ball/ball.py`; copy it here as `hardware/ball.py`.

## The design

| Item | Value |
|---|---|
| Nominal diameter | 50.0 mm (1.97 in) |
| Build | Two solid halves, printed flat face down, no supports. Glued on three 1.75 mm filament dowels |
| Cord channel | 4.5 mm, pole to pole. Half B has an 8 mm x 4 mm pocket for the knot |
| Equator | 0.4 mm chamfer on each half, so first-layer squish doesn't make the ball read wide |

## Print settings

- **Material:** PETG if you have it. PLA works, but keep the ball out of direct sun. PLA softens around 140 °F, and a warped ball measures wrong.
- **Color:** a bright color that stands out from green fish and dark water. Red is a good pick.
- **Layers:** 0.12 mm (smoother dome, rounder ball).
- **Walls:** 4. **Infill:** 15% gyroid. **Supports:** off.
- **No brim.** A brim leaves a ridge right at the equator, which is the edge that matters.

## Assembly

1. Push three short pieces of 1.75 mm filament into half A's holes. Each is about 11 mm long, half in each side.
2. Check the fit dry.
3. Glue with 5-minute epoxy around the face. Keep it out of the cord hole.
4. Line up the seam and hold it until it sets.

## Float test

At about 30 g of plastic in a 65 cm³ ball, a sealed ball floats. Drop it in a bucket. If it slowly sinks or bubbles at the seam, add epoxy along the seam.

## Cord

Thread 2 to 4 mm cord through, tie an overhand knot that sits in half B's pocket, and add a small snap or clip on the other end.

## Don't sand it

Knock down a seam bump if there is one, and nothing more. Sanding changes the diameter.

## Then measure it

Type the real size into the app under Settings → Ball size.

- **Calipers:** measure across the equator in two directions and once across the seam. Average the three.
- **No calipers:** wrap a thin paper strip around the ball at its widest (across the seam, not along it), mark where it overlaps, and measure the strip. Diameter = strip length ÷ 3.1416. The app does this division for you under "How to measure it".

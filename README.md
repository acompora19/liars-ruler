# Liar's Ruler

*The ball doesn't lie.*

Measure a fish from one phone photo. Set a printed ball of known size next to the fish, take a picture, fit a circle to the ball and tap the nose and tail. The app knows how big the ball really is, so it can turn the distance in the photo into inches.

Live at https://acompora19.github.io/liars-ruler/

- **Works with no signal.** Add it to the Home Screen, open it once with signal, and it runs from the phone after that.
- **Photos stay on the phone.** Nothing is uploaded. There are no accounts, no keys and no paid services.
- **Shows its range.** Every reading comes with a ± so nobody has to argue about the last half inch.
- **Catch log.** Saves a card with the photo, measuring line, length, species, date and notes. Share the card from the phone's share sheet.

For legal size limits or slot rules, measure on a real measuring board. This app is for logging and bragging.

## Putting it on the iPhone

1. Open the site in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it from the Home Screen once while you have signal.
4. Go to **Settings** in the app. Under "Offline copy" it should say "Saved on this phone."
5. Test it: turn on airplane mode and open it again.

Catches are stored inside the Home Screen app. Deleting the icon deletes the log, so share the cards you want to keep to Photos first.

## How the number is worked out

- **Scale:** millimeters per pixel = ball diameter in mm ÷ ball diameter in pixels.
- **Length:** the pixel distance from nose to tail (through any bend points), times that scale. Inches = mm ÷ 25.4.
- **Range:** a careful circle fit is good to about 2 pixels. The share that 2 pixels is of the ball's width is the share the length could be off. Ball 170 px across: 2 px is about 1.2%, or ±0.5 in on a 40 in pike. A bigger ball in the photo means a tighter range. Under 100 px the app warns you.
- **Tap-the-edge fit:** a least-squares circle through three or more tapped points (Kåsa's method for a first guess, then Gauss-Newton steps on the true distance). Taps that cover less than a quarter of the rim are refused.
- **Big photos:** iPhone photos can be 24 megapixels and iOS Safari won't draw anything that large, so the photo is shrunk once to about 12 megapixels before any measuring. The ball and fish shrink together, so the answer doesn't change.

## Calibration

Type your ball's real size under Settings → Ball size. See `hardware/print-guide.md` for how to measure it.

Before the trip, photograph the ball next to a tape measure laid flat, measure 12 in and 36 in in the app, and write down what it said. The target is within 2% at 36 in (35.3 to 36.7).

| Date | Ball size entered | Lens | 12 in read as | 36 in read as | Notes |
|---|---|---|---|---|---|
| | | | | | |

## Files

- `index.html`: the whole app (screens, photo editor, catch log).
- `ruler-core.js`: the measuring math, with no page code in it. Checked by `node tests/core.test.mjs`.
- `sw.js` and `manifest.json`: what lets it install and open offline. **Bump `VERSION` in `sw.js` and in `index.html` on every release**, or phones keep the old copy.
- `fonts/`: IM Fell English, Work Sans and Courier Prime (SIL Open Font License), shipped with the app so it looks right offline.
- `hardware/`: print guide for the ball.

## Not checked yet

- The tape-measure test on a real phone (table above).
- Airplane mode on the iPhone after Add to Home Screen.
- Sharing a card from the iPhone's share sheet.
- That iOS hands the page an upright photo. Desktop Chrome does; confirm with one portrait and one landscape photo.

## Ideas for later

- Find the ball automatically and pre-place the circle.
- A correction for a ball sitting lower than the fish, if the tape tests show it matters.
- A shared leaderboard for the group.
- A weight estimate from length, once species formulas are researched and cited.

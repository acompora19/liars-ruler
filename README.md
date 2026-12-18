# Liar's Ruler

*The ball doesn't lie.*

Measure a fish from one phone photo. Set a printed ball of known size next to the fish, take a picture, fit a circle to the ball and tap the nose and tail. The app knows how big the ball really is, so it can turn the distance in the photo into inches.

Live at https://acompora19.github.io/liars-ruler/

- **Works with no signal.** Add it to the Home Screen, open it once with signal, and it runs from the phone after that.
- **Photos stay on the phone.** Nothing is uploaded. There are no accounts, no keys and no paid services. The one thing that ever leaves the phone is the weather spot, and only once you pick one (see Weather below).
- **Weather for the boat.** Wind and gusts with a plain boat call, thunderstorms, pressure and its trend, the next 24 hours and the week, plus first light, sunrise, sunset, last light and the moon. The forecast is saved on the phone, so it still shows on the lake with no signal.
- **Weather on every catch.** Each catch keeps the temperature, wind, pressure trend, sky and moon phase for the hour it was caught.
- **Typical weight.** For pike, walleye and bass, the catch screen shows what an average fish that long weighs.
- **Finds the ball for you.** Tap the ball and the app locates its edge on the full-size photo, to a fraction of a pixel. You can still fit it by hand.
- **Allows for the lens.** A ball away from the middle of a photo looks slightly stretched; the app corrects for it.
- **Shows its range.** Every reading comes with a ± so nobody has to argue about the last half inch.
- **Catch log.** Saves a card with the photo, measuring line, length, species, date and notes. Share the card from the phone's share sheet.
- **Backup file.** One tap packs every catch and card into a single zip file to keep in Files or iCloud Drive. Any phone or computer can load it back in.
- **Who caught it.** Each catch can carry a name. It prints on the card, shows in the log, and feeds a standings list: each person's fish count and biggest fish. Names already used are one tap away.
- **Numbered balls.** Each printed ball (1 to 5) has its own measured size. Pick the ball with one tap; the app remembers the last one and saves the ball number with each catch.
- **Tap to open (optional).** An NFC tag inside each ball can open the app with that ball already picked. The app works the same with no tags.

For legal size limits or slot rules, measure on a real measuring board. This app is for logging and bragging.

## Taking the photo

The usual shot is the grip-and-grin: whoever caught the fish holds it up with the ball next to it, and someone else takes the picture.

1. Hold the fish side-on to the camera, level and as straight as you can.
2. Hold the ball beside the fish, just under its belly or over its back, the same distance from the camera. Not on the side facing the camera: there its middle sits an inch or more in front of the fish.
3. Keep fingers off the ball's edge. Let it hang from its cord, or pinch it from behind, so most of its outline shows. If a hand hides part of it, use "Tap the edge" and tap only the parts you can see.
4. Back up as far as you can, then zoom until the fish fills the picture (1× in a small boat, 2× when there's room). Phone at the fish's height, aimed square at its middle. The ball can look small; the auto fit works on the original photo and is fine down to about 60 pixels across.
5. Get the whole fish and the whole ball in frame.

A fish in the net or on the deck works too: lay the ball touching it and shoot from straight above.

**What throws the number off, and by how much:**

- **Ball not at the fish's distance.** A ball closer to the camera than the fish makes the fish read short; a ball behind it makes it read long. The size of the miss is the gap divided by the distance to the camera. From 8 feet, every inch of gap is about 1%; from 4 feet it's about 2%. So 4 inches of gap from 8 feet is about 4%, or 1.6 in on a 40 in pike. Standing farther back shrinks it.
- **Fish turned toward or away from the camera.** It reads short: about 1.5% at 10 degrees and 6% at 20 degrees.
- **Fish sagging or curled.** A straight nose-to-tail line reads short. Add bend points so the line follows the body.

The ± the app shows has two parts: how well the outline fits the ball, and an allowance for the ball sitting an inch nearer or farther than the fish. The second part depends on how far away the camera was, which the app works out from the lens and how big the ball looks (when a photo has no lens info it assumes an ordinary 1× lens). Up close the range is wide and the app says so; from 8 feet it is about 1%. It can't see a fish turned away from the camera or a sagging fish.

**The foolproof way to hold the ball:** don't hold it. Let it hang on its cord from the hand that's under the fish (or from the jaw gripper). Gravity puts it beside the fish, at the fish's distance, with no fingers over its edge.

- Hang it from a **finger or the knuckles** of the hand under the fish, not far up the wrist. A wrist sits a couple of inches back toward your body, and a ball that hangs behind the fish makes it read long (about 1% per inch from 8 ft).
- Keep the cord **short**, so the ball hangs 2 to 4 in below the hand, stays in the photo and stops swinging quickly.
- Let it **hang still** and make sure the whole ball shows, not half hidden behind the fish or an arm.

## Putting it on the iPhone

1. Open the site in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it from the Home Screen once while you have signal.
4. Go to **Settings** in the app. Under "Offline copy" it should say "Saved on this phone."
5. Test it: turn on airplane mode and open it again.

Catches are stored inside the Home Screen app and nowhere else. Deleting the icon deletes the log, so make a backup first (below).

Safari and the Home Screen app keep **separate** catch logs on an iPhone. Always log from the Home Screen app. If the app notices it is running in a Safari tab on an iPhone, it says so at the top of the screen.

## Backing up the log

The log lives only inside the app on one phone. The website has nothing to show on any other device, because nothing is ever uploaded. A backup file is how the log gets anywhere else, and how it survives a lost phone or a deleted icon.

**To back up**

1. Open the **Log** screen and scroll to "Back up the log".
2. Tap **Back up my log**. The phone's share sheet opens.
3. Tap **Save to Files** and pick iCloud Drive (or anywhere you'll find it again).

If the share sheet doesn't open on the first tap, the button changes to **Save the backup file**. Tap it once more.

**To load a backup** (same phone, a new phone, or a computer)

1. Open the app, or the website on a computer, and go to **Log**.
2. Tap **Load a backup** and pick the zip file.

Loading only adds catches that aren't there yet. It never removes or replaces anything, so loading the same file twice is harmless, and two phones can swap backups to end up with the same log. Ball sizes come along too, but only for balls the device doesn't have or hasn't had a size typed for.

The Log screen says when the last backup was made and how many catches aren't in it yet.

**What the file is.** A plain zip named `liars-ruler-backup-<date>-<time>.zip`. Inside: a `cards` folder with every catch card as a normal JPEG, `backup.json` with the details of each catch, and a short read-me. The cards can be opened without the app. The file holds everything in the log, including notes and any saved locations, so treat it like the log itself.

**One log for the whole group, with no accounts.** Put a name on each catch. At the end of the day or the trip, everyone makes a backup and sends the file to one person (AirDrop works with no signal). Loading each file into that one phone adds the catches it doesn't have yet, and the standings list covers everybody. That phone can then back up the combined log and send it round, so every phone ends up with the same one.

**Safari and the Home Screen app are not "shared" and "personal".** They are two separate private copies on the same phone. Neither one is visible to anyone else. A log that other people can see on the website needs an online store, which this app doesn't have (see Ideas).

**Moving catches out of Safari.** If some fish were logged in a Safari tab by mistake, back up there, then load that file in the Home Screen app.

When loading, the app treats the file as untrusted: it checks each picture against the zip's checksum, keeps only the fields it knows, and refuses anything that isn't a Liar's Ruler backup.

## Weather

Open the **Weather** tab and pick where you fish: tap **Use where I am now**, type a town, or type a latitude and longitude. The app remembers the last five spots, each with its own saved forecast.

**What it shows**

- **Boat call.** Easy water, Choppy, Rough for a small boat, or Stay off the lake, from steady wind and gusts. A thunderstorm is always Stay off the lake.
- **Right now.** Temperature, sky, chance of rain, pressure and whether it is rising or falling, and a few plain notes: storms on the way, when the wind builds or eases, which shore the wind is blowing onto.
- **The next 24 hours**, one card an hour, and **the week ahead**, one line a day with the calmest stretch of daylight.
- **Sun and moon.** First light, sunrise, sunset, last light, the low-light windows, moon phase, moonrise and moonset, and when the moon is overhead and underfoot.
- **Barometer.** The pressure now, its trend, and a chart of the last 24 hours and the next 24, with where it's heading.
- **Compass.** Tap **Turn on the compass** and the dial turns as you turn. With a saved forecast, a red arrow shows which way the wind is blowing and a line says where it's hitting you ("in your face", "from your left").

**With no signal.** Each update saves 10 days back and 16 days ahead on the phone. The app refreshes it whenever it is opened with signal (at most every 3 hours, or every 30 minutes while the Weather tab is open). On the lake it shows the saved forecast and says how old it is. **Update it the last time you have signal before a trip.** A forecast more than three or four days old is a rough guide, and after 16 days it runs out. Sun and moon are worked out on the phone and never run out.

**The barometer is the forecast's, not the phone's.** An iPhone has a pressure sensor, but only App Store apps can read it; a web app like this one can't. So the barometer shows the saved forecast's pressure for your spot. It works with no signal, and it's good for the trend over a day, but it won't show a change the forecast missed, and it gets less reliable as the saved forecast ages. A true live barometer would mean a native app.

**The compass is the phone's own.** It reads the phone's compass directly, so it needs no signal and no forecast. The iPhone asks permission the first time you turn it on in each session. Hold the phone flat, away from the motor, the tackle box and anything steel. A phone compass can be several degrees off map north, which is fine for wind and shorelines and not for navigating. It turns itself off when you leave the Weather tab.

**What leaves the phone.** Nothing, until you pick a spot. After that the app asks [Open-Meteo](https://open-meteo.com), a free weather service with no account or key, for the forecast at that spot rounded to two decimal places (under a mile). Typing a town sends that name to Open-Meteo's place search. Photos and catches never leave the phone.

**Weather on a catch.** Saving a catch copies that hour's weather from the saved forecast for the current spot. If the forecast was made before the fish was caught, the catch says so, and the next update with signal (within 10 days) replaces it with the weather as it turned out. The catch time is read from the photo's own date, so a fish photographed on the water and measured at camp keeps the time it was caught. Weather goes into backups with the catch.

**How the boat call is set.** Limits are in `BOAT_LIMITS` in `weather-core.js`, as steady wind / gusts in mph: Choppy from 10 / 15, Rough from 15 / 22, Stay off the lake from 20 / 30. These are rules of thumb, not a safety rating, and the lake in front of you overrules them:

- Western Australia's transport department rates [winds up to 8 knots (9 mph) as safe for a 3 m boat and over 20 knots (23 mph) as unsafe](https://transport.wa.gov.au/wind-warning-for-skippers).
- A US Coast Guard commander [puts whitecaps at about 15 to 20 knots, with a swamping risk for small boats](https://www.yahoo.com/news/respect-weather-respect-water-coast-201914350.html).
- Boatsetter's guide calls [0 to 12 mph fine for small boats and 13 to 24 mph the range where small boats may become unstable](https://www.boatsetter.com/boating-resources/how-much-wind-for-boating).

A big open lake gets rough sooner than these numbers; a sheltered bay, later.

**What is and isn't proven about fish and weather.** The app sticks to what holds up and labels the rest:

- **Low light and walleye: solid.** Minnesota DNR: walleye [see and feed well in low light and usually feed in shallow water at dawn and dusk](https://dnr.state.mn.us/fish/walleye/biology.html), and stay more active by day under cloud or chop.
- **Pressure: a sign of weather, not a switch.** Falling pressure means a front is coming, and many anglers fish hard ahead of one. Evidence that pressure itself moves fish is thin; one small fisheries experiment [found no link between feeding and either pressure or moon periods](https://magazine.outdoornebraska.gov/?p=88976). So the app shows the trend and what weather it means, and gives no "bite score".
- **Wind onto a shore: a rule of thumb**, labelled as one.
- **Solunar times (moon overhead and underfoot): tradition.** Shown because anglers ask for them, with a line saying they aren't proven.

**How good the sun and moon math is.** Checked against the astral and ephem astronomy libraries for Wawa, Ontario (Jun 24, 2026) and Columbus, Ohio (Dec 18, 2026): sun times within 1 minute, moonrise, moonset, overhead and underfoot within 12 minutes, and the share of the moon that is lit within 2 points (76% against 76%, and 67% against 65%).

**Typical weight.** `typicalWeightLb` in `ruler-core.js` uses the average length-to-weight lines for Michigan fish: log10(pounds) = a + b × log10(inches of total length), with a / b of -3.85333 / 3.14178 for northern pike, -3.53280 / 3.03606 for walleye, -3.31934 / 3.02635 for smallmouth bass and -3.43162 / 3.12735 for largemouth bass. Source: Schneider, Laarman and Gowing, [Length-Weight Relationships](https://www2.dnr.state.mi.us/Publications/PDFS/IFR/manual/SMII%20Chapter17.pdf), chapter 17 of the Manual of Fisheries Survey Methods II, Michigan DNR Fisheries Special Report 25 (2000), table 17.1. The test reproduces the chapter's own worked example (a 20 in largemouth bass, 4.34 lb). It is an average: a fat or thin fish can be well off it, it isn't printed on the card, and it is only shown for total length. No line for saugeye.

**Units.** Weather is in °F, mph and inches of mercury only, for now.

## How the number is worked out

- **Scale:** millimeters per pixel = ball diameter in mm ÷ ball diameter in pixels.
- **Length:** the pixel distance from nose to tail (through any bend points), times that scale. Inches = mm ÷ 25.4.
- **Finding the ball:** a tap starts a quick search of the area around it for something round (every edge "votes" for where a circle's center would be), at three window sizes so a busy background doesn't drown the ball out. Each candidate circle then has to pass the exact fit below, and the outermost one that passes is the ball. Then, on the original photo at full size, the app looks along 240 lines out from the center for the spot where the color changes fastest, and fits the ball's outline through those spots. Spots that landed on a finger, the fish or a shadow are thrown out. On test images this lands within a tenth of a pixel.
- **The lens:** away from the middle of a photo, a ball's image is a slightly stretched oval, stretched along the line toward the photo's center, while flat things at the same distance keep their true scale. The oval's narrow width is the one that matches. Near the corner of a 1× photo the stretch is about 15%, and fitting a plain circle there makes a fish read about 6% short. The app reads which lens was used from the photo's info and fits the true oval. If the photo has no lens info, or the outline plainly disagrees with it (a cropped photo), it works the lens out from the ball's own stretch. A circle placed by hand gets the same correction when the photo has lens info.
- **Range:** an auto fit is good to under a pixel; a careful hand fit to about 2 pixels. The share that 2 pixels is of the ball's width is the share the length could be off. Ball 170 px across: 2 px is about 1.2%, or ±0.5 in on a 40 in pike. A bigger ball in the photo means a tighter range. Under 100 px the app warns you.
- **By hand:** "Fix the circle by hand" brings back the draggable circle, and "Snap to edge" re-runs the exact fit from wherever you left it.
- **Tap-the-edge fit:** a least-squares circle through three or more tapped points (Kåsa's method for a first guess, then Gauss-Newton steps on the true distance). Taps that cover less than a quarter of the rim are refused.
- **Big photos:** iPhone photos can be 24 megapixels and iOS Safari won't draw anything that large, so the photo is shrunk once to about 12 megapixels before any measuring. The ball and fish shrink together, so the answer doesn't change.

## Calibration

Type each ball's real size next to its number under Settings → Ball sizes. See `hardware/print-guide.md` for how to measure it. If all the balls measure within about 0.2 mm of each other, using one size for all of them is fine.

Before the trip, photograph the ball next to a tape measure, measure 12 in and 36 in in the app, and write down what it said. The target is within 2% at 36 in (35.3 to 36.7).

**Raise the tape to the middle of the ball.** Lay the tape on a board or book about 1 in thick, with the ball on the table beside it, and shoot from straight above. A tape lying flat on the table is an inch farther from the camera than the widest part of the ball, and from 3 feet up that alone makes lengths read about 2.7% short.

No calipers and only a tape measure? Use the paper strip (Settings → Ball sizes → How to measure a ball). A strip read to the nearest 1/16 in gives the diameter to about 0.25 mm, which is about 0.2 in on a 40 in fish. A strip around a true 50.0 mm ball is 157.1 mm (6 3/16 in), about 1 mm longer than a dollar bill. Printer paper is about 0.1 mm thick, so take 0.1 mm off the answer.

| Date | Ball size entered | Lens | 12 in read as | 36 in read as | Notes |
|---|---|---|---|---|---|
| | | | | | |

## NFC tags in the balls

Each tag holds the app's address with the ball's number on the end:

`https://acompora19.github.io/liars-ruler/?ball=N`

Settings → Ball tags lists the exact link for each ball with a Copy button. Write it with a free tag-writing app such as NFC Tools.

When the app opens with `?ball=N` it picks that ball, says "Ball N selected", and tidies the address. If N isn't in the ball list yet, it offers to add it. Anything that isn't a whole number from 1 to 99 is ignored.

**The goal is that a tap opens the Home Screen app, not Safari**, because the two keep separate logs. In the order to try:

1. **Plain link on the tag.** If a tap opens the Home Screen app, nothing else is needed.
2. **If the tag opens Safari:** a Shortcuts automation on the phone, started by that NFC tag, set to run without asking, with one "Open URLs" step set to `webapp://acompora19.github.io/liars-ruler/?ball=N`. Settings lists these links too, under "If a tap opens Safari instead". Each phone needs its own automation for each ball.
3. **If neither works:** drop the tags and pick the ball number in the app. Don't move the logging into Safari.

What's known as of Dec 16, 2026. All of it comes from user reports on the web. None of it is documented by Apple and none of it has been tested on this phone:

- Older reports say a link tag tapped on an iPhone opens Safari.
- Reports from iOS 26 say a normal link to a site that is installed on the Home Screen opens the installed web app on its own.
- Reports from iOS 26 also say a Shortcuts "Open URLs" step with `webapp://` in front of the address opens the installed web app.
- Not known: whether a tag tap is routed the same way as a tapped link, whether `?ball=` survives the trip, and how iOS chooses between several web apps on the same domain (`/mangia-mangia/`, `/mias-almanac/`, `/liars-ruler/` and the rest).

### Tests to run before any ball is glued shut

| # | Test | Result (Home Screen app or Safari? did the ball get picked?) |
|---|---|---|
| 1 | With the app on the Home Screen, text yourself `https://acompora19.github.io/liars-ruler/?ball=1` and tap it | Dec 16, 2026, iPhone 16, tried twice (before and after the Home Screen app had been opened): **Safari opened** both times, not the Home Screen app. The ball number came through ("Ball 1 selected"). |
| 2 | Write a bare sticker (25 mm round NTAG213 or NTAG215) with that link and tap it | |
| 3 | Set the sticker on the plug, drop the printed red half over it, and tap the top of the phone to the top of the ball. Does it read through the plastic? | |
| 4 | Only if test 2 opened Safari: set up the Shortcuts automation and tap again | |

## Files

- `index.html`: the whole app (screens, photo editor, catch log).
- `ruler-core.js`: the measuring math, with no page code in it. Checked by `node tests/core.test.mjs`.
- `weather-core.js`: the weather, sun and moon math, also with no page code. Checked by `node tests/weather.test.mjs` against a made-up forecast (`tests/mock-weather.mjs`). `npm test` runs both.
- `sw.js` and `manifest.json`: what lets it install and open offline. **Bump `VERSION` in `sw.js` and in `index.html` on every release**, or phones keep the old copy.
- `fonts/`: IM Fell English, Work Sans and Courier Prime (SIL Open Font License), shipped with the app so it looks right offline.
- `hardware/`: print guide for the Bobber ball. The design scripts (`bobber.py`, `nfcball.py`) still need copying in from the 3D Print project.

## Checked on the iPhone

- Dec 18, 2026 (v7): the same 45 in desk read **46.8 in ± 1.3** (4% long) at about 4 ft, this time with a **hand fit**, the ball on the desktop behind the front edge, and a photo with no lens info. Cause not pinned down; a thumb-placed circle a couple of pixels tight and the ball sitting at least its own radius behind the edge would each add about 2%. v8 tidies a hand-placed circle onto the ball's real edge when a clean edge is there.

- Dec 18, 2026 (v6): a 45 in desk edge read **46.9 in** (4.2% long) at 1× from about 5.4 ft, with the ball on the desktop roughly 3 in behind the edge being measured (about 1.5% per inch at that distance). The app also warned that the ball was too small at 91 px across; that warning dated from hand fitting and was wrong for an auto fit. v7 only warns when the ball is under about 60 px across on the original photo.

- Dec 18, 2026 (v5): a 13.5 in ledge read **13.5 in** with the ball sitting on the ledge at the same distance as the edge being measured, shot at 1× from about 4 ft. The photo's lens info came through ("26 mm lens"), which it had not on v4; v5 added reading it from non-JPEG photos.

- Dec 18, 2026 (v4): the same stand read **9.3 in** (3.3% long) with the ball moved beside it, shot from about 2.3 ft looking down. From that close an inch of ball position is 3.6%, so the two readings (8.7 and 9.3) are the ball sitting about an inch in front and then about an inch behind the measured edge, in the camera's line of sight. Not confirmed on the original photos. A 9 in object forces a close shot; a 40 in fish at 2× is shot from about 7 ft, where an inch is about 1.2%.
- Dec 18, 2026 (v4): a 9 in stand read **8.7 in** (3.3% short) with the ball sitting on the counter **in front of** it, shot from about 2.5 to 3 ft. The auto fit worked first try. The miss matches the ball's middle being about an inch closer to the camera than the edge being measured (1 in ÷ 30 in ≈ 3.3%), so it is a ball-placement error, not a fitting error. The photo arrived with no lens info ("lens worked out from the ball").

- Dec 16, 2026: with airplane mode on, the Home Screen app opened (version `lr-v2`). An earlier try failed with "Safari can't open the page" before the Home Screen app had been opened once with signal; Safari visits don't count, because the two keep separate storage.

## Not checked yet

- **Weather against the real service.** The workspace the app is built in can't reach Open-Meteo, so the Weather screen has only been run against a made-up forecast in a desktop browser. The request uses the same address and measurement names as the live weather app (Mia's Almanac), with one addition, sea-level pressure; if the service refuses that, the app asks again without it. First real check: pick a spot on the phone and compare the numbers with any weather app.
- **Weather on the iPhone:** "Use where I am now" (location permission in the Home Screen app), and the photo date being read from a real iPhone photo.
- **The compass on a real phone.** It has only been run with stand-in compass readings in a desktop browser (iPhone-style and Android-style). On the iPhone, check the permission prompt appears and that north on the dial matches the built-in Compass app.

- **Backup on a real iPhone.** In a desktop browser the whole round trip is tested (back up, load on a clean device, cards byte for byte the same, offline). On the phone, two steps rely on iOS and haven't been tried: the share sheet accepting a zip file, and the file picker offering it back.

- The tape-measure test on a real phone (table above).
- Sharing a card from the iPhone's share sheet.
- The NFC tag tests above.
- That iOS hands the page an upright photo. Desktop Chrome does; confirm with one portrait and one landscape photo.

## Ideas for later

- Find the ball automatically and pre-place the circle.
- A correction for a ball sitting lower than the fish, if the tape tests show it matters.
- A shared online log for the group (the recipe app's free Firebase setup would do it). Not built: it needs signal to sync and stores the cards online. The backup file covers moving and protecting the log without either.
- A shared leaderboard for the group.
- Weather in °C and km/h when the app is set to centimeters.
- A "ball in front of the fish by N in" adjuster.

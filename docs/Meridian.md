# Pacifica International Raceway and Meridian Links

## Driving there

The new westbound road leaves Cliff Walk at the 936 m junction on Pacifica. Follow signs to Meridian Links or continue past the club to the paddock. GPS destinations include Pacifica International Raceway, PIR • Pit Lane, Meridian Links and Driving Range. On the island map, zoom in on the country club for the numbered holes and cart paths.

## On track

Pause and choose **Explore**, then **Pacifica International Raceway**. You can drive onto the circuit in free roam, run practice, qualify, do a solo time trial or race a field of 4, 12 or 24 cars. Practice is open to new career drivers. Scored events unlock at driver level 10. Return to Pacifica and finish any active trip first.

| Layout | Length | Character |
| --- | ---: | --- |
| Grand Prix | 7.665 km | 19 main bends, 16 m wide, 45.8 m elevation change |
| Ridge | 5.952 km | Leaves the main course before the summit climb |
| Club | 4.518 km | Short infield return |

A qualifying run sets a grid position for that layout and vehicle for the session. Without a qualifying time you start at the back. Choose one, three or five laps with a standing or rolling start. Select rain, storm or night rain from the existing weather controls for a wet session. The guide line changes color as your speed approaches or exceeds the corner target. Switch it off in Explore.

Drive through the timing points in order. A missed gate or a long excursion triggers an automatic return near your last valid position. The clock continues and damage stays on the car. Complete each third of a lap to get a sector split. The game saves personal records for each layout and car in this browser. Practice repeats until **Leave race**. On a timed run, the clock for a flying lap starts when you cross the gantry.

The pit entrance is on the right after the tunnel and the final corner. Follow the lane alongside the numbered garages and stop for three seconds for race fuel and fresh tread. Free Roam also repairs damage. In Career, stop in the pits or finish the event and pay for collision repairs in **P → Fleet**. The event's fuel gauge is separate from career fuel. The assisted start and service are automatic. Pit speed signs are advisory.

## Country club

Meridian Links is a par-72, 7,017-yard course. Visit from **Explore → Clubhouse** in any car. In Free Roam choose **Drive cart** to take the electric cart. In Career, buy the Links Cart and choose a club trip on Pacifica for the Meridian loop. Aurelia retains the original Ocean Links trip. The club is also in the resort destination pool for rides, valet jobs and deliveries. Golf itself is scenery.

## Assets and checks

The electric cart is [Golf Cart by Tevy](https://tevy.dev/models/golf-cart) under CC0 1.0. The [LOD1 source](https://tevy.dev/models/golf-cart/v1/lod1.glb) was converted with `tools/links-cart.mjs` for offline rendering with independent wheels. Race infrastructure, signs, course layout and landscaping were built for Sundrive.

After building the game, run `node tests/meridian.js` with `linkedom` and `@napi-rs/canvas` installed. For software screenshots, set `SCENES` to an existing directory. The test checks road geometry, GPS connectivity, cart movement, route offers, track measurements, qualifying, race configurations, sector records and pit stops. It follows the centerline by placing the player at successive coordinates to test timing and scoring. It is not a benchmark or a human-driven lap.


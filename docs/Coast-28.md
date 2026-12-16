# SunDrive 28

## Quick start

In **Fly United**, hover over an aircraft or tap the preview label to change the view. Choose an aircraft to board on the main runway. For assisted flight, press **T**, **B**, then **Space**. On touch, select **ATC**, **AP**, then **Brake**. For manual flight, leave AP off. **C** or **View** cycles through the eight camera positions. The full airport flow, ground operations and career progression remain under **P → Flight**. The airport reference points are 5.00 statute miles apart. Starting 1,640 m before midfield puts the other airport center 6.02 miles ahead on the GPS.

Open **Free Roam → Pause → Garage** for 152 builds across 35 brands. A separate entry loads the BMW X7 M60i. Open it on a browser with WebGL 2 and graphics acceleration available. Use **C** or the camera button for the chase view. Adjust the driver’s eye point under Garage. The speed display switches to MPH while the original BMW is active. Choose another model to restore the usual units.

For offline play, extract the entire download and open **SunDrive.html** in a desktop browser. Keep the adjacent folders. For hosting, serve the contents of **dist** and retain the relative URLs. The JavaScript loader requests the full vehicle and sound files on demand. **M** or the speaker button toggles sound.

## Vehicles and aviation

The 49 new open-license cars bring the regular garage to 149 distinct base cars and three additional tunes. No previous selectable car was removed. See [the garage credits](Real-Cars.md) for source artists and individual licenses. The standard game uses adapted materials, fitted lamps and shared instruments. Traffic uses a smaller selection of reduced meshes with moving wheels.

The X7 is a separate, player-supplied [BMW X7 M60i by KOElkast1007](https://sketchfab.com/3d-models/bmw-x7-m60i-5664218111d345c6b79c64ae48c6dd8b). The creator describes the source as a BeamNG mod. The player supplies a local copy under its own terms. No open license is assumed. The public game imports the original glTF ZIP locally and does not upload it. A personal build may include a separate, converted payload for private use. The model contains 437,850 triangles and five textures. Each wheel uses 8,014 triangles, with a separate 7,777-triangle steering assembly. The project preserves the authored materials, screen and mirror surfaces. The center display and mirrors are static. The original body is excluded from the standard cosmetic damage system. Collision response still applies.

The 737 MAX 9 replaces the former Vantage 8 mesh and the 787-9 replaces Voyager 9. The DC-10-10 adds a new slot. Fifteen aircraft are playable. The United 737 model is by harshut, the retro DC-10 is by Avaiator, and the 787-9 adapts mudkipz321’s Singapore Airlines aircraft with United graphics from harshut’s MAX. These three works use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The sources, conversion notes and modifications are in [Aircraft](Aircraft.md) and the [aircraft manifest](../tools/air-sources.json). These are community models. Aircraft share instruments and some mechanical parts are reconstructed.

## World, physics and audio

- Airport hotels, shuttle stops, parking lots, approaches, terminal canopies and residential streets use ten new CC0 assets by Innerscene Corp. The [building manifest](../tools/architecture-sources.json) identifies the conversions. Aurelia adds 710 residential sites. Building interiors provide visible depth from the road.
- Fourteen [Poly Haven vegetation sources](../tools/botany_sources.json) contribute to the tree, canopy and planting variants. Fifteen additional [scanned materials](../tools/scans.json) provide 29 maps for asphalt, grass, beach and shoreline. Both collections use [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Planting is a mix of authored and procedural geometry with distant simplifications.
- The two existing pedestrian rigs now include a second clothing mesh. The courses have reshaped sand and green edges, marked tees and revised planting. Visit the pit boxes at the raceway in Pacifica.
- The simulation accounts for off-center impacts, glancing contact, brake heat and surface grip. Damage is limited to affected areas. A repair restores the stored body shape. This is a game model, with no engineering or real vehicle performance guarantees.
- [Audio credits](Sound.md) cover 97 recordings, 43 added in this release. Recorded layers and synthesis share the mix. Some engine sounds use related vehicles. The 787 uses a 787 recording, the MAX uses 737 family recordings and the DC-10 uses an MD-11 sample.

## Build and verification

Run `bash build.sh` and then `python3 tools/offline.py /path/to/empty-folder` for a disk build. The source includes a prebuilt WebAssembly engine and the local ZIP reader in the public edition. To rebuild the public reader use Three.js 0.170.0, fflate 0.8.2 and esbuild with `--bundle --minify --format=iife --global-name=OriginalDriver --outfile=dist/coach/driver.js` on `tools/public-driver.js`. Personal builds use `tools/original-driver.js` and a converted `dist/coach/x7.sdc` from `tools/x7-cabin.py`. Keep personal payloads out of public distributions.

The scripts below run after the game build. See the README for dependencies.

- `node --expose-gc tests/collection.js --record` checks all 152 regular builds, lamp positions, front steering, rolling wheels, vehicle selection and bridge-level lighting.
- `node tests/departures.js` checks the three United aircraft in both directions, on wet and dry runways. `node tests/airways.js` covers 60 assisted journeys. `node tests/air-models.js` checks geometry.
- `node tests/impact-work.js`, `node tests/dynamics.js` and `node tests/crumple.js` cover body contact, steering, suspension and repairs.
- `node tests/sidewalk.js` checks 1,032 animated poses. `node tests/meridian.js` covers the circuit, pits and course distances.
- `node tests/mobile.js`, `node tests/presets.js` and `node tests/auto.js` check gesture handling, manual quality retention and automatic recovery.
- `node tests/journey.js --campus --drive --traffic --airways --memory` exercises the airport routes and tracks process memory. `FRAMES=26 node tests/bench.js` measures the software fallback on the city route. Its results do not measure an accelerated browser.
- `python3 tests/surfaces.py` and `python3 tests/edges.py` exercise the graphics programs under Mesa. Water and paint use environment and planar reflections. The renderer uses rasterization.

The screenshots in the aircraft chooser were captured with the game renderer.

# Airframes and airport assets

The flight renderer uses converted glTF meshes for the player, other aircraft, passenger bridges and two satellite terminals. The two islands share each geometry buffer. The main terminal halls, maintenance buildings, radar installations and gate equipment mix original game geometry with the assets listed here.

## Credits and modifications

The in-game editions adapt the credited models with changes to scale, geometry, materials, rigging and animation. ShareAlike adaptations retain their respective licenses. NonCommercial restrictions apply where marked. The flight dynamics use simulation parameters. The triangle counts below include all variants bundled for WebGL.

| Slot | Source | Creator | License | Packaged geometry |
| ---: | --- | --- | --- | ---: |
| 0 | [Cessna172](https://sketchfab.com/3d-models/cessna172-d1b15841c29c43d0862667300bad55a4) | [KOG_THORNS](https://sketchfab.com/ioai25312) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 311,433 triangles |
| 1 | [ATR 72 - 600](https://sketchfab.com/3d-models/atr-72-600-1e1a7186f7444d288675262fcee44744) | [Oyan3D](https://sketchfab.com/oyan3D) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 8,946 triangles |
| 2 | [Embraer ERJ-135](https://sketchfab.com/3d-models/embraer-erj-135-25fdc7d3befd41f193a0d5293e644cf6) | [OUTPISTON](https://sketchfab.com/outpiston) | [CC-BY-NC-SA-4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | 22,732 triangles |
| 3 | [F-15E Strike Eagle - Fighter Jet - Free](https://sketchfab.com/3d-models/f-15e-strike-eagle-fighter-jet-free-fff7d75490474e9b964d90cc031c8d01) | [bohmerang](https://sketchfab.com/bohmerang) | [CC-BY-NC-SA-4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | 41,808 triangles |
| 4 | [Air France Airbus A318-100](https://sketchfab.com/3d-models/air-france-airbus-a318-100-2105e12ae2fa4ad4ba9c83c050291d50) | [OUTPISTON](https://sketchfab.com/outpiston) | [CC-BY-NC-SA-4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | 2,942 triangles |
| 5 | [Delta Airlines Airbus A350-900](https://sketchfab.com/3d-models/delta-airlines-airbus-a350-900-b108d460122f4113960e000fc6f2ad44) | [Dave Love SketchFab](https://sketchfab.com/Tyler_Dave) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 20,547 triangles |
| 6 | [Airbus A380-800](https://sketchfab.com/3d-models/airbus-a380-800-9cc4aa572fa745f19d19ec8ee9826c21) | [OUTPISTON](https://sketchfab.com/outpiston) | [CC-BY-NC-SA-4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | 6,778 triangles |
| Structure 7 | [Telescoping boarding bridge](https://www.innerscene.com/tools/library/3d-parts/passenger-boarding-bridge-jet-bridge-3-tunnels-b39e2720) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 1,180 triangles |
| Structure 8 | [Airport terminal](https://www.innerscene.com/tools/library/3d-parts/airport-terminal-dac2ab00) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 8,134 triangles |
| Structure 9 | [Regional terminal and control tower](https://www.innerscene.com/tools/library/3d-parts/regional-airport-terminal-120-x-40-m-with-control-tower-gene-6611226e) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 3,258 triangles |

## Free Flight

Choose **Free Flight** to preview and board an aircraft. In WebGL 2, the selected model and nearby airport traffic stream the original meshes and paint sheets. The aircraft can appear in lower detail during the download. The Cessna downloads in three parts totaling 23.6 MB, including its detailed cabin. Press **C** or tap **View** for a different camera.

The seven UV2 models contain 415,186 triangles and 26 original base-color images. Their UV coordinates and triangle connectivity match the original exports. The game scales and orients each aircraft, animates controls and gear, and uses its own lighting and reflections. Some aircraft supply alternative gear covers or fan poses, so the renderer selects the appropriate set at each instant. The ERJ, A318 and A380 get supplemental wheels while on the ground. The flight-deck camera uses the game's instrument panel.

Phones decode large sheets one at a time, with a maximum of 2,048 pixels per side. The Cessna keeps all ten sheets and 311,433 triangles. The base paint maps take 25 MiB of uncompressed RGBA on mobile, down from 97 MiB at full resolution. A phone releases the flight textures when you collect a vehicle.

The game shares geometry and texture buffers across aircraft of the same type. It releases inactive models when you leave the area. Distant traffic uses the small embedded atlas. Safe mode, software rendering and failed downloads use the AIR1 geometry with color sampled by triangle, so small decals lose detail on those paths.

## Handling and instruments

At 120 simulation steps per second the game resolves lift perpendicular to the relative wind and wing span, drag against airflow, and a side force from sideslip. Wind affects both the banked wing and the speed available for rotation. Pulling the nose too high can separate airflow even at high speed. Ease the nose down and roll level to recover. A separate low-speed message warns when the aircraft is slow with attached airflow.

Wheel braking depends on tire load and runway wetness. Spoilers transfer weight to the wheels. The gear compresses and rebounds on arrival, and landing grades use the hardest contact. The Flight panel shows angle of attack, sideslip and load factor. Response rates are tuned for gameplay and the short island routes.

## Building the aircraft

The game includes the converted packs. The Cessna uses three consecutive slices of the same UV2 data. The first two contain 8 MiB each and the third contains the remaining bytes. The loader joins `flight-0-0.uv`, `flight-0-1.uv` and `flight-0-2.uv` in order before decoding. All six other aircraft use one UV2 file each. To rebuild from the original Sketchfab glTF ZIPs, install NumPy, Pillow, SciPy and meshoptimizer, then run these commands from the repository root. The final step reuses the three airport structures from the existing atlas.

~~~sh
for name in c172 atr erj eagle a318 a350 a380
do
  python3 tools/designer.py "$name" /path/to/exports /tmp/air
done
python3 tools/airline.py /tmp/air
bash build.sh
~~~

For a WebGL-only rebuild, leave the existing AIR1 assets in place and set `UV_ONLY=1` on each `tools/designer.py` invocation, with `dist/aircraft` as the output directory. Skip the final `tools/airline.py` command in that case.

To render the seven menu previews, install Blender with Cycles and run these commands from the repository root. The Blender script reads the same mesh and livery files used for flight.

~~~sh
python3 -m pip install oidn numpy Pillow
for slot in 0 1 2 3 4 5 6
do
  blender -b -t 6 -P tools/hangar.py -- "$slot" 2304 /tmp/hangar
done
python3 tools/finish_previews.py /tmp/hangar
bash build.sh
~~~

## Checks

- `python3 tests/air-assets.py /path/to/exports` compares every aircraft's UV coordinates, triangle connectivity and base-color image hashes against the original ZIPs. Omit the path to check the packaged files alone.
- `node tests/air-webgl.js` compiles both WebGL shader variants and renders every original aircraft in an isolated draw pass. Install Playwright and set `CHROMIUM` to a working Chromium executable. The isolated pass excludes scenery and supplemental landing gear.
- `node tests/air-models.js` runs the software path with linkedom and @napi-rs/canvas available. Set `SCENES` to an existing directory for rendered views from either Node test.

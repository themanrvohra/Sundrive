# Airframes and airport assets

The flight renderer uses converted glTF meshes for the player, other aircraft, passenger bridges and two satellite terminals. The two islands share each geometry buffer. The main terminal halls, maintenance buildings, radar installations and gate equipment mix original game geometry with the assets listed here.

## Credits and modifications

The in-game editions adapt the credited models with changes to scale, geometry, materials, rigging and animation. ShareAlike adaptations retain their respective licenses. NonCommercial restrictions apply where marked. The game’s driving and flight specifications are fictional.

| Slot | Source | Creator | License | Packaged geometry |
| ---: | --- | --- | --- | ---: |
| 0 | [Cessna172](https://sketchfab.com/3d-models/cessna172-d1b15841c29c43d0862667300bad55a4) | [KOG_THORNS](https://sketchfab.com/ioai25312) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 60,000 triangles |
| 1 | [ATR 72 - 600](https://sketchfab.com/3d-models/atr-72-600-1e1a7186f7444d288675262fcee44744) | [Oyan3D](https://sketchfab.com/oyan3D) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 60,000 triangles |
| 2 | [Embraer ERJ-135](https://sketchfab.com/3d-models/embraer-erj-135-25fdc7d3befd41f193a0d5293e644cf6) | [OUTPISTON](https://sketchfab.com/outpiston) | [CC-BY-NC-SA-4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | 58,053 triangles |
| 3 | [F-15E Strike Eagle - Fighter Jet - Free](https://sketchfab.com/3d-models/f-15e-strike-eagle-fighter-jet-free-fff7d75490474e9b964d90cc031c8d01) | [bohmerang](https://sketchfab.com/bohmerang) | [CC-BY-NC-SA-4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | 51,556 triangles |
| 4 | [Air France Airbus A318-100](https://sketchfab.com/3d-models/air-france-airbus-a318-100-2105e12ae2fa4ad4ba9c83c050291d50) | [OUTPISTON](https://sketchfab.com/outpiston) | [CC-BY-NC-SA-4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | 60,000 triangles |
| 5 | [Delta Airlines Airbus A350-900](https://sketchfab.com/3d-models/delta-airlines-airbus-a350-900-b108d460122f4113960e000fc6f2ad44) | [Dave Love SketchFab](https://sketchfab.com/Tyler_Dave) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 58,249 triangles |
| 6 | [Airbus A380-800](https://sketchfab.com/3d-models/airbus-a380-800-9cc4aa572fa745f19d19ec8ee9826c21) | [OUTPISTON](https://sketchfab.com/outpiston) | [CC-BY-NC-SA-4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | 59,744 triangles |
| Structure 7 | [Telescoping boarding bridge](https://www.innerscene.com/tools/library/3d-parts/passenger-boarding-bridge-jet-bridge-3-tunnels-b39e2720) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 1,180 triangles |
| Structure 8 | [Airport terminal](https://www.innerscene.com/tools/library/3d-parts/airport-terminal-dac2ab00) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 8,134 triangles |
| Structure 9 | [Regional terminal and control tower](https://www.innerscene.com/tools/library/3d-parts/regional-airport-terminal-120-x-40-m-with-control-tower-gene-6611226e) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 3,258 triangles |

## Free Flight

Select Free Flight and choose an aircraft to board. The same seven types appear on the aprons and in the air. Selecting an aircraft streams its higher detail version. Livery colors are sampled into a face palette. Small decals can lose detail. The game synthesizes engine and propeller sounds separately for each type.

## Building the aircraft

The game includes the converted packs. To rebuild from the original Sketchfab glTF ZIPs, install NumPy, Pillow, SciPy and meshoptimizer, then run these commands from the repository root. The final step reuses the three airport structures from the existing atlas.

~~~sh
for name in c172 atr erj eagle a318 a350 a380
do
  python3 tools/designer.py "$name" /path/to/exports /tmp/air
done
python3 tools/airline.py /tmp/air
bash build.sh
~~~

To check all seven in the game renderer, run `node tests/air-models.js` with linkedom and @napi-rs/canvas available. Set SCENES to an existing directory to save the rendered views.

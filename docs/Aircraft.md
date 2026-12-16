# Airframes and airport assets

The flight renderer uses converted glTF meshes for the player, other aircraft, passenger bridges and two satellite terminals. The two islands share each geometry buffer. The main terminal halls, maintenance buildings, radar installations and gate equipment mix original game geometry with the assets listed here.

## Credits and modifications

The following works were converted, reduced, aligned, scaled, recolored and adapted with new control weights, windows, livery, lighting and ground equipment where applicable. No manufacturer affiliation or endorsement is implied. Keep these credits with redistributed builds. The pause menu includes the attribution links.

| Slot | Source | Creator | License | Packaged geometry |
| ---: | --- | --- | --- | ---: |
| 0 | [High-wing four-seat trainer](https://www.innerscene.com/tools/library/3d-parts/high-wing-4-seat-light-aircraft-tricycle-gear-a5cb4424) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 4,310 triangles |
| 1 | [Low-wing four-seat light aircraft](https://www.innerscene.com/tools/library/3d-parts/low-wing-4-seat-light-aircraft-6b6636a0) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 3,926 triangles |
| 2 | [Single-engine propeller aircraft](https://www.innerscene.com/tools/library/3d-parts/single-engine-propeller-aircraft-d6091ef1) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 8,106 triangles |
| 3 | [Twin turboprop](https://www.innerscene.com/tools/library/3d-parts/twin-turboprop-aircraft-f8c5fa80) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 10,452 triangles |
| 4 | [Light T-tail business jet](https://www.innerscene.com/tools/library/3d-parts/business-jet-light-6-seat-t-tail-a8395995) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 8,144 triangles |
| 5 | [Large long-range business jet](https://www.innerscene.com/tools/library/3d-parts/business-jet-large-long-range-aeadb119) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 8,144 triangles |
| 6 | [Narrow-body airliner](https://www.innerscene.com/tools/library/3d-parts/narrow-body-airliner-8c1aee2c) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 12,066 triangles |
| 7 | [United 737 MAX 9](https://sketchfab.com/3d-models/united737max9-eb887a47cb5b4081bd0d36d2ab118d05) | harshut | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 49,573 triangles |
| 8 | [Wide-body airliner](https://www.innerscene.com/tools/library/3d-parts/wide-body-airliner-0560b943) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 14,338 triangles |
| 9 | [Airbus A350](https://github.com/amvlab/aircraft-models) | amvlab | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 6,798 triangles |
| 10 | [Boeing 747](https://sketchfab.com/3d-models/boeing-747-d234e311a36f475395ed44d3b9518ff5) | amanda_98 | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 14,900 triangles |
| 11 | [Airbus A380](https://github.com/amvlab/aircraft-models) | amvlab | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 7,734 triangles |
| 12 | [Boeing 787-9, United repaint](https://sketchfab.com/3d-models/boeing-787-9-singapore-airlines-d383b7e3b858407e8cff7365820cc4dd) | mudkipz321 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 47,074 triangles |
| 13 | [Airbus A320](https://github.com/amvlab/aircraft-models) | amvlab | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 6,562 triangles |
| 14 | [United DC-10-10, historical colors](https://sketchfab.com/3d-models/dc-10-with-united-livery-old-free-252a20cb6f4743e48a7c9e3a9196318a) | Avaiator | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 36,579 triangles |
| Structure 14 | [Telescoping boarding bridge](https://www.innerscene.com/tools/library/3d-parts/passenger-boarding-bridge-jet-bridge-3-tunnels-b39e2720) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 1,180 triangles |
| Structure 15 | [Airport terminal](https://www.innerscene.com/tools/library/3d-parts/airport-terminal-dac2ab00) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 8,134 triangles |
| Structure 16 | [Regional terminal and control tower](https://www.innerscene.com/tools/library/3d-parts/regional-airport-terminal-120-x-40-m-with-control-tower-gene-6611226e) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 3,258 triangles |

The 787-9 uses a Singapore Airlines airframe by mudkipz321. Its United repaint adapts the titles and tail graphics from harshut’s 737 MAX 9. Both sources are CC BY 4.0. The artists supplied the airframes. The terminal and traffic versions share scaled, rigged, simplified geometry. The DC-10 has historical colors. Two earlier generic airframes remain in the source history.

The mesh count excludes procedural accessories, strobes and landing gear on aircraft supplied without wheels. Original URLs, download locations and SHA-256 checksums are recorded in [air-sources.json](../tools/air-sources.json). Null entries retain source indices for two unused candidates.

## How to reproduce

The checked-in binaries are sufficient to build and play. To regenerate them, place each non-null source GLB in a cache folder under its listed filename. The converter verifies the file contents before processing. It expects the specific model layouts recorded in the manifest.

```sh
python3 -m pip install numpy pillow "shapely>=2.1" meshoptimizer==0.2.30a0
python3 tools/pack_aircraft.py /path/to/glb-cache
STANDALONE=standalone.html bash build.sh
node tests/air-models.js dist/index.html
node tests/air-models.js standalone.html
```

To rebuild just the three United aircraft, add `--united-only` to the converter command and use a folder containing `United737MAX9.glb`, `UnitedDC10.glb` and `B7879Mudkip.glb`. The existing packed structures stay in place.

The Node test uses the same linkedom and @napi-rs/canvas dependencies as tests/mobile.js. Set SCENES to an existing folder to save software-rendered views. Use PROBE=1 for a geometry budget sweep at both airports. The software captures do not exercise WebGL reflections, cloud lighting or GPU timings.

The AIR1 payload stores triangle indices, a palette, positions, normals, rig channels and hinge weights. The shared atlas carries distant silhouettes and airport structures. The web build fetches individual detailed airframes locally on demand and keeps up to four detailed meshes in memory. The standalone build embeds every payload. Distant versions remain usable while offline or after a failed fetch.

## Interpretation

The dimensions and flight envelopes are the game's own. Generic trainer, utility, business jet and airliner models represent their categories. They do not reproduce an exact certified aircraft variant. Aircraft share a functional game cockpit. Some control hinges, wheel assemblies and engine fans were fitted to simplified exterior meshes. Jet bridges track the two gate positions through the automated stop and pushback cycle. Ground services are scenery. This is a driving and flight game, unsuitable for flight training or navigation.

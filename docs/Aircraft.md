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
| 7 | [Boeing 737](https://github.com/amvlab/aircraft-models) | amvlab | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 9,026 triangles |
| 8 | [Wide-body airliner](https://www.innerscene.com/tools/library/3d-parts/wide-body-airliner-0560b943) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 14,338 triangles |
| 9 | [Airbus A350](https://github.com/amvlab/aircraft-models) | amvlab | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 6,798 triangles |
| 10 | [Boeing 747](https://sketchfab.com/3d-models/boeing-747-d234e311a36f475395ed44d3b9518ff5) | amanda_98 | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 14,900 triangles |
| 11 | [Airbus A380](https://github.com/amvlab/aircraft-models) | amvlab | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 7,734 triangles |
| 12 | [Boeing 787](https://github.com/amvlab/aircraft-models) | amvlab | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 6,134 triangles |
| 13 | [Airbus A320](https://github.com/amvlab/aircraft-models) | amvlab | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | 6,562 triangles |
| 14 | [Telescoping boarding bridge](https://www.innerscene.com/tools/library/3d-parts/passenger-boarding-bridge-jet-bridge-3-tunnels-b39e2720) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 1,180 triangles |
| 15 | [Airport terminal](https://www.innerscene.com/tools/library/3d-parts/airport-terminal-dac2ab00) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 8,134 triangles |
| 16 | [Regional terminal and control tower](https://www.innerscene.com/tools/library/3d-parts/regional-airport-terminal-120-x-40-m-with-control-tower-gene-6611226e) | Innerscene Corp | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 3,258 triangles |

The mesh count excludes procedural accessories, strobes and landing gear on aircraft supplied without wheels. Original URLs, download locations and SHA-256 checksums are recorded in [air-sources.json](../tools/air-sources.json). Null entries retain source indices for two unused candidates.

## How to reproduce

The checked-in binaries are sufficient to build and play. To regenerate them, place each non-null source GLB in a cache folder under its listed filename. The converter verifies the file contents before processing. It expects the specific model layouts recorded in the manifest.

```sh
python3 -m pip install numpy meshoptimizer==0.2.30a0
python3 tools/pack_aircraft.py /path/to/glb-cache
STANDALONE=standalone.html bash build.sh
node tests/air-models.js dist/index.html
node tests/air-models.js standalone.html
```

The Node test uses the same linkedom and @napi-rs/canvas dependencies as tests/mobile.js. Set SCENES to an existing folder to save software-rendered views. Use PROBE=1 for a geometry budget sweep at both airports. The software captures do not exercise WebGL reflections, cloud lighting or GPU timings.

The AIR1 payload stores triangle indices, a palette, positions, normals, rig channels and hinge weights. The shared atlas carries distant silhouettes and airport structures. The web build fetches individual detailed airframes locally on demand and keeps up to four detailed meshes in memory. The standalone build embeds every payload. Distant versions remain usable while offline or after a failed fetch.

## Interpretation

The dimensions and flight envelopes are the game's own. Generic trainer, utility, business jet and airliner models represent their categories. They do not reproduce an exact certified aircraft variant. Aircraft share a functional game cockpit. Some control hinges, wheel assemblies and engine fans were fitted to simplified exterior meshes. Jet bridges track the two gate positions through the automated stop and pushback cycle. Ground services are scenery. This is a driving and flight game, unsuitable for flight training or navigation.

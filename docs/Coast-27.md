# Five miles to Aurelia

Choose **Free Roam** for the whole garage. Press **J** to visit Pacifica Intl or Pacifica International Raceway. **P** opens the phone, airfield and job menus. A flight still unlocks Aurelia. The inter-island route now measures **5.00 statute miles**, or **8,046.72 m**, from the center of PCA to the center of AUR. The chart deliberately expands the water between the airports. The runway you choose, taxiing and turns change distance flown.

Old 39-mile save positions in Aurelia shift west by 34 miles on load. An attached trailer moves with the vehicle. Local roads, jobs, vehicle ownership and progress keep their original identifiers. A player in the retired Ferzor defaults to the Taycan in the same electric fleet slot. Export your career before moving between browsers or different hosts. Local storage belongs to each origin.

## What's in the build

| Area | Result | Details and attribution |
| --- | --- | --- |
| Garage | 100 source car meshes and 3 tuned builds across 32 makes. 44 added imports, one removal, 43 more builds. | [Sources and creators](Real-Cars.md) · [Conversion](Coachwork.md) |
| Air | 14 playable aircraft including three new flight profiles. Adapted exteriors, shared cockpit and some shared geometry. | [Flight assets](Aircraft.md) · [Flight controls](Islands.md) |
| Scenery | 35 Poly Haven assets including 18 meshes and 17 material sources, 3 airport structures and a golf cart. The walking characters are counted separately. | [Scans and vegetation](Landscape.md) · [Airport](Aircraft.md) · [Cart](Meridian.md) |
| Driving | 120 Hz collision and driving updates, four handling modes, body damage, vehicle condition and optional career repair costs. | [Dynamics and limitations](Dynamics.md) |
| Recreation | Three racing layouts, a pit lane, qualifying, timed sessions, grids of up to 24 rivals and the 18-hole Meridian Links on Pacifica. | [Raceway and golf guide](Meridian.md) |
| Sound | 54 CC0 recordings, 75 cues and 15 local sound banks alongside synthesis. Shared source material within engine families. | [Cue credits](Sound.md) · [Four-car audio demo](Sundrive-Powertrains.mp3) |

The previous car catalog had 57 source models and 60 garage options. Of the 44 added adaptations, 42 use CC BY 4.0 and two use CC BY-SA 4.0. Keep attribution and share-alike notices with any redistributed adaptations. The catalog contains fan and community work. Brand and model names identify the reference vehicles.

### Traffic and pedestrians

The traffic converter builds near and distant versions of 15 existing car meshes. Each uses separate wheel geometry. Source IDs are `m2`, `m5`, `cx5`, `tucson`, `a8`, `sprinter`, `volvo`, `micra`, `defender`, `raptor`, `urus-2019`, `nine11`, `f488`, `camaro` and `r34`. The adaptations retain the original [car credits and licenses](Real-Cars.md), including the share-alike terms for the Porsche. See [traffic_models.py](../tools/traffic_models.py) and [traffic_mesh.py](../tools/traffic_mesh.py).

The two walking meshes are Innerscene Corp's [Sam](https://www.innerscene.com/tools/library/3d-parts/locomotion-collection-sam-3d-person-animated-dc23800f) and [Maya](https://www.innerscene.com/tools/library/3d-parts/locomotion-collection-maya-3d-person-animated-1499b2fd), both [CC0](https://creativecommons.org/publicdomain/zero/1.0/). [footpaths.py](../tools/footpaths.py) converts the rig and animation for local playback. Nearby people have animated walking poses. Distant figures use cheaper representations. Pedestrians remain scenery.

## Observations and fixes

- The broken concept car had exposed wheels and gaps in the body. Its replacement uses a separate source model. Rear brackets now account for top versus center measurements. The 44 recent imports convert coordinate handedness, face winding and normals together so small badges and lettering read in the correct direction. Fine text can still soften after mesh reduction.
- The airport screenshots showed flickering surface layers, bare walls and large empty aprons. The new layout adds terminal models, jet bridges, service frontage, hangar roof profiles and airside markings. The two airports still share infrastructure. Runway lengths are 4,419.6, 3,657.6, 3,048 and 2,560.32 m at each airport. The two wider runways are 60.96 m wide and the other two are 45.72 m.
- The old chart made long-distance assumptions. Both airfields now share a moving map. The runway aiming point is 530 m past the threshold and the approach lights follow the same geometry. The route can include a climb followed immediately by a descent.
- The driving renderer reuses intact body and glass buffers between frames on WebGL. Impact and rollover geometry take the dynamic path. The title screen skips the hidden 3D pass. The loader overlaps atlas decoding with engine preparation, skips empty spans in tree shadow masks and avoids readbacks for generated cloud and foliage pixels. Manual presets persist. Auto adjusts the rendering budget only while selected.
- Asphalt, sand, grass, trees, shop interiors, rooflines and estate details use a mix of scans, converted meshes and procedural geometry. Blocks and room sets repeat. Reflections use probes, planar rendering and shader approximations. No hardware ray tracing. Deformation is localized, with limited detachment and simpler reactions on traffic vehicles.

## Reproduction and results

The checks used the assembled game, the included engine, offline Node test harnesses and headless GLES tests. Use the dependencies in the [build instructions](../README.md), then run `bash build.sh`. The stand-alone version embeds the same archives as the hosted game. Hosted detailed models and recordings stream on demand.

| Test | Result |
| --- | --- |
| `node tests/flight.js` and `node tests/airways.js` | 82 direct and 56 alternate route combinations. Both directions passed. Largest alternate-route vertical speed at touchdown was 1.01 m/s. |
| `node tests/journey.js dist/index.html --drive` | Scripted driving and assisted flights. Career round trip completed with eight receipts and both islands accessible. Both flights included taxiing, with 345.7 s outbound and 347.7 s returning. |
| `node tests/journey.js <standalone> --fleet --traffic` | Packaged round trip including save migration, invalid imports, trailer resume and service jobs. Most ground stops staged in this test. |
| `node tests/meridian.js` | Circuit geometry, pit service, wet trials, qualification, gate order, grid starts, cart and GPS. Timing tests move the vehicle to scripted positions. No manual full lap. |
| `node tests/collection.js` | Full 103-build integration and wheel animation sweep, followed by targeted plate and lettering checks and a new 103-tile studio render. |
| `node tests/air-models.js` | All 14 flyable slots loaded and generated geometry. |
| `node tests/dynamics.js` and `node tests/handling.js` | Dry and wet braking, impacts, rollover and stabilization. Realistic mode took 37.60 m dry and 48.17 m wet to stop from 60 mph in the test configuration. |
| `CRASH_ALL=1 node --max-old-space-size=340 tests/crumple.js` | Minor and major impacts across all 103 builds. Tests checked deformation bounds, unhit rear panels, lamp damage, rollover pose and byte-for-byte repair. |
| `node tests/motors.js --garage --recorded` and `node tests/flight-sound.js` | Offline output and level checks for 103 builds and 14 aircraft. |
| `node tests/journey.js dist/index.html --drive --campus` | Both airport parkways, ten garage bays and four shuttle routes. |
| `node tests/mobile.js --safe --pointers` | Simulated touch, multi-pointer input, rotation, missing release, GPS, pan and pinch. |
| `node tests/presets.js` | Nine manual choices persisted through slow and fast intervals and a simulated reload. Auto backed off under load. |
| `python3 tests/surfaces.py` and `python3 tests/edges.py` | Mesa compiled and linked the shaders. Test cases covered glass, reflection, wet roads, paint, shadows on different bridge levels and edge smoothing. |
| `node tests/scenarios.js shots` | Generated matched city, highway, tunnel, mountain, coast, rain and night scenes. |

### CPU renderer measurements

`FRAMES=40 node --expose-gc tests/bench.js` used a local BMW M2, the downtown approach, traffic and pedestrians. The old build used an adapter for its boolean quality selector and the same render dimensions. Each preset drew four warm-up frames and 40 timed frames. The test moves the camera through town. It measures rendering without network, browser presentation or full physics updates.

| Setting | Render size | v26 FPS | v27 FPS | v27 p95 |
| --- | --- | ---: | ---: | ---: |
| Low | 801 × 370 | 11.96 | 12.88 | 130.0 ms |
| Balanced | 1040 × 481 | 6.95 | 7.21 | 205.6 ms |
| High | 1055 × 488 | 4.51 | 6.36 | 242.8 ms |
| Ultra High | 1055 × 488 | 3.44 | 4.88 | 294.1 ms |

One run on shared infrastructure is sensitive to CPU scheduling. The v27 menu appeared after 8.015 s of local script initialization, the first driving frame at 8.311 s, and selecting the M2 took 201 ms. The previous menu took 7.446 s. Sampled process RSS rose from 616–653 MiB to 770–792 MiB, including the harness. The engine address space grew from 524 to 559 MiB. The software fallback remains slow.

A scripted career run with `SCENES=/tmp/roadtrip node --expose-gc tests/journey.js dist/index.html --drive --memory --fleet` collected 30 samples over 3,657 simulated seconds. Create the output directory first. After explicit garbage collection the process used 741 MiB early, 846 MiB after the first flight and 855 MiB after the return flight. The JavaScript heap went from 78 to 84 MiB. Frames were sampled at waypoints, so this does not measure an hour of continuous rendering or rule out leaks.

An earlier integrated Chrome preview entered Free Roam at Bay Bridge. It was slow and the title was visible by the 83-second observation. The menu and setup paths changed afterward. The test host has no representative hardware measurement for the final browser, an RTX 4070, a physical phone or sustained long-session memory use. Rendering and audio tests cannot establish real device frame rate or speaker quality.

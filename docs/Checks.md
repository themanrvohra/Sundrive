# Pacifica Island testing notes

## What the build uses

The single player game runs in a browser. JavaScript builds the island and runs the 120 Hz driving simulation. C++ compiled to WebAssembly batches the scene and provides a software renderer. WebGL 2 draws the main accelerated view. Compatible devices can also run the separate rain effect on WebGPU. The game does not require a GPU vendor extension to launch.

The sun maps combine precomputed shadows with two local WebGL cascades in clear conditions on the higher settings. Paint, glass, wet streets and ocean water use a mix of reflected views, environment captures and material shading. The game has no hardware path tracer, fully simulated global illumination or fluid simulation. Vegetation, buildings, people and cars are procedural. Some geometry and room layouts repeat. The visual quality varies with distance and rendering path.

Blender generates wheel sections through tools/forge_wheels.py. Three.js generates the harbor equipment through tools/marina.mjs. Each file includes the regeneration command. These are offline authoring tools. The output ships inside the game along with the existing project fonts.

## Driving tests

The numbers below come from tests/handling.js with the Aera GT using Street handling, stock tires, ABS on, gas assist off and an initial speed of 60 mph. They are simulation results on level ground and exclude driver reaction time.

| Road condition | Stopping distance |
| --- | ---: |
| Dry | 31.67 m |
| Rain | 37.16 m |
| Storm | 41.68 m |

A second test applies full steering for the first 0.53 seconds under braking. In a storm the Aera stops in 43.55 m with ABS and 58.32 m with locked wheels. The model approximates each tire's slip and modulates braking independently. Steering assistance, grip and gas thrust are game tuning choices.

The tests cover all 16 vehicles, steering release from 150 mph, the gas reservoir, four wheel speeds, terrain transitions, crash recovery and turning traffic. The fixed map contains 6,233 connected navigation nodes and 6,748 edges with about 190 km of route geometry. That figure sums graph edges and does not measure unique road length. The route checks sample the pier approaches, beach entrances, airstrip, tunnels and four event routes. The separate endless modes are tested across the moving world origin.

## Rendering checks

In the development browser the earlier live driving test used software rendering, around 2 FPS at the falls and 3–6 FPS around the runway. That was too slow for comfortable driving. The final reconnect timed out. Accelerated Chrome performance, GPU utilization and phone thermals remain unmeasured. For a local check open Settings, turn on Show FPS and try Balanced. The meter reports frame times, resolution and renderer, plus GPU time when supported. Use Performance if necessary.

An offscreen run of the final build produced 30 scene images including downtown, night rain, the cockpit, the beach and the runway. The software test used 519.4 MiB of WebAssembly address space and the Node process reported about 883 MiB resident at the end. This includes the testing canvas and the game. The gallery uses those game renders without the HUD. The car sheet comes from a separate four-angle run for each vehicle. Neither measures real device GPU performance.

Run the basic commands in the README first. The following extra checks use @napi-rs/canvas in Node and EGL with GLES 3 for the Python pixel check.

    node tests/scenarios.js /tmp/pacifica
    node tests/scenarios.js /tmp/vehicle-views cars
    node tests/batches.js
    python3 tests/surfaces.py

The batch recorder verifies buffer capacity, pass selection and texture feedback. The GLES test compiles the shaders and checks actual pixel changes under rain, wake displacement, reflection, paint and shadow variations. A separate Dawn validation run compiled the WebGPU rain pipeline with a null adapter. These checks cannot establish 60 FPS on a gaming PC.

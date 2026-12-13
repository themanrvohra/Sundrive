# Sundrive • Pacifica Island

Open dist/index.html directly for offline play in a desktop browser. It includes the WebAssembly engine, fonts, procedural assets and all game code. You can keep just that file. The game is single-player free driving.

For the installable edition, serve all files in dist together from HTTPS or localhost. For local development run `python3 -m http.server 8080 --directory dist` and visit http://localhost:8080. The browser controls app installation. Use Settings → Add to Home Screen or the browser’s install menu. On iOS, use Safari’s Share menu. Offline behavior depends on the host, storage availability and browser support.

## Drive

- WASD or arrows to drive. Brake to a stop, release, then brake again to reverse when Brake hold is on.
- Space for the handbrake, H for handling, B for manual brake assist, Z and X to shift when manual transmission is selected.
- C for camera, drag to look, Q to look back, L for headlights, M for sound, N for the horn, V for rain, T for a photo, F to hide the HUD.
- G for the map and destination list, R to repair and reset, E to service at a garage, Esc or P to open the menu.
- On touch screens, drag the joystick left or right and hold a pedal with your other thumb. Touch options are in Settings.
- On slower devices start with Performance. Try the higher settings if motion stays smooth. WebGL 2 and the software renderer use different lighting and reflection techniques.

Explore lists three endless drives separately from the fixed island. Choosing a Pacifica Island location takes you back. Neon · City lights adds warm storefronts downtown and local lighting in urban areas. It becomes regular night on the bridge, in the suburbs and on country roads. For a long drive, start at Boardwalk and route to Cape Aurora in GPS. Save here stores one bookmark locally in the current browser, including the selected mode and weather.

## Rain and handling

V toggles rain. Use J to select Rain, Storm or Night rain. In the driver’s seat, choose Auto, Slow, Fast or Off for the wipers. Set Visible rain to zero to keep wet handling without streaks or windshield beads. Tire spray is a separate effect.

Each axle samples water on both sides of the car. Braking distance and cornering grip depend on water, speed and tire choice. The road dries inside tunnels. Damped pitch and roll follow acceleration, steering and vehicle height. The weather model uses a repeating drainage pattern and temporary wheel tracks. It does not simulate fluid flow.

Balanced and higher WebGL settings use a second camera for wet reflections on flatter island roads. Hills, endless drives and Performance use environment reflections. The software renderer has simpler water and paint. For lower frame rates, try Balanced with the FPS meter on, then Performance if needed.

## Harbor update

Press J to open Explore. Crown Estates starts on Ocean View between the larger homes. Use the driveway entrances to see the patios and pools from behind the houses. Golf Club has two landscaped blocks west of the bridge. Ferry Pier faces the eastern deck. The six piers end at a safety rail. The short lanes through downtown blocks are drivable shortcuts outside GPS routing.

Balanced adapts pixel resolution to sustained frame times while preserving the High draw distance. It also uses a smaller environment map. Ultra and Super Ultra retain full-rate reflection updates. Car contact shading uses a shared lighting texture. The WebGL path adds twin headlamp beams and animated pool highlights. The software fallback has simpler headlamps and still pool water.

## Supercars

Open Garage and choose Ion E-X for electric acceleration, Flux EV for nimble all-wheel drive, Strada V12 for a rear-biased power split or Kestrel R for a lightweight rear-drive setup. Paint, wheel finishes and trim are selectable. Vehicle names and specifications for these four cars are fictional.

## Build and test

Use Bash, Python 3, Node.js, Clang 19 with the wasm32 target and LLD 19. The prebuilt dist folder is ready to use without these tools. The build optionally looks for a local LLVM toolchain in /tmp/toolchain and also searches PATH. Without LLVM the build uses vendor/engine.wasm from the previous release. Install the compiler and linker when changing src/engine.cpp.

    bash build.sh
    node tests/handling.js
    node tests/weather.js
    node tests/drive.js

On Linux with Mesa EGL and GLES 3, run `python3 tests/surfaces.py` for a separate offscreen check of wet asphalt, reflections, tire tracks and paint. It uses controlled inputs and does not benchmark browser performance.

Build before running the engine tests. They use /tmp/sun.wasm. The game’s graphics and driving dynamics are approximations. The compressed-gas launch and brake assist are fictional. Font license files are in src.

## Traffic

Under World, toggle Traffic and Walkers independently.

## Racing

Press J or open Explore. Pick Bay Bridge Sprint, Downtown Circuit or Oakwood Loop. After the countdown, follow the gold markers in order and cross the checkered finish line. Each course has three opponents and its own local best time. Your traffic setting returns after the race. Use J and Leave race to quit early. Resetting, changing cars or traveling to a new location also ends the race.

Traffic tire rotation follows distance traveled. The steering model accounts for different turning radii at each front wheel, using the curvature of the car's path.

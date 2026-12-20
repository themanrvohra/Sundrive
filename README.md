# SunDrive 34.1 • Island travel and flight dynamics

Fly between Pacifica and Aurelia, now **8.00 statute miles (12,874.752 m)** between airport reference points. For the fastest start choose **Free Roam**. Use **J** to explore the island, **P** for the airport, map and jobs, or **Esc → Garage** for 152 regular builds and 16 Designer vehicles. Visit Pacifica International Raceway and the 18-hole Meridian Links west of Cliff Walk.

## What to try in V34.1

- **Return to Pacifica.** In Free Roam on Aurelia, choose **Pause → Explore → Teleport to Pacifica**. The same shortcut is in **Phone → World** or **GPS → To Pacifica**. Finish any trip, race, rental or test drive first. You keep your car and discoveries, and your next Free Roam session starts downtown. Career still requires a flight.
- **Fly by hand.** Try the same bank input in the Cessna and the A380. The larger jet rolls more slowly. Try a crosswind approach and watch the load factor, sideslip and angle of attack in the Flight panel. A firm landing can bounce, and wet runways need more space to stop.
- **Resume on a phone.** Continue Career gives the saved car up to two seconds to load before bringing in a local substitute. A late download can still finish. Free Flight skips the parked car. Large aircraft paint sheets are scaled for mobile while retaining the original mesh.

## Surface detail in V34

- **Drive past a café at an angle.** Look at the mortar between bricks, the inset apartment windows, the shop counters and the joints between sidewalk slabs. Switch on rain with **V** to see the finish change.
- **Visit Heron Falls.** Compare wet rock, bark, hedges, grass and beach sand as you move from a close view to the chase camera. The lake, pools and falling water have separate ripple and highlight patterns.
- **Switch to Driver view.** Compare leather, walnut and metal with the exterior paint. The Designer vehicles use their own materials, including a fine carbon weave on matching parts. The aircraft retain their original markings.
- **Compare the [surface samples](docs/Landscape.md).** Balanced and higher settings add view-dependent depth. Performance uses a shorter detail range. Safe mode skips the extra material atlas.

## Racing journey and flight controls

- **Create a driver.** Open **P → Career → Edit avatar**. Pick a race number, name, helmet or hairstyle, suit and glasses. The profile saves with this career.
- **Enter the championship.** Open **Career → Racing journey** on Pacifica. Set your qualifying time, line up against three rivals and earn licences through 11 events. The finale runs for two laps at Pacifica International Raceway. Earn 36 points, win the finale and top the table for the $35,000 title bonus.
- **Fly the new route.** Free Flight follows Reef S-turns. The chart guides you past Reef, Channel and Beacon before the final approach. Use **G** for retractable landing gear in flight, **Shift+M** for the flight map and **G** for GPS on the road.
- **Set up a G920.** Open **Esc → Driving → Racing wheel**. The [wheel guide](docs/Wheel.md) covers calibration, bindings and the optional desktop helper for steering force feedback.
- **Check the road.** In Driver view, turn to look behind you in a storm. The wipers, windshield drops and cracks stay on the front glass. Nearby traffic now moves at the 120 Hz physics rate. Grass has a new blade texture with height, dry tips and patches of visible soil.

## More to explore

- **Race right away.** Start a Career and open the phone with **P → Cup**. The Coast Cup starts at level 1. Race, weave through precision gates, bank time and chain drifts. Stars unlock three prize cars.
- **Build two businesses.** In **P → Career**, hire taxi drivers at level 5 and pilots after flight training at level 20. Name the companies, choose routes, train staff and compare net fares. See the [career guide](docs/Islands.md).
- **Take a road trip.** **P → World → Scenic passport** has 24 stops. Slow down at each destination to collect stamps. Six on one island earn a garage and twelve earn a hangar.
- **Choose your opponents.** In **Pause → Explore**, select Easy, Novice, Average, Hard, Very Hard, Ultra Hard or Impossible. The game matches full garage cars to your performance before the lights go out. Aurelia now has both races and solo trials.
- **Compare repair costs.** The fourth car stat shows the price to repair 10% body damage before insurance. A BMW M2 costs $104 at that damage level, plus wear.
- **Pay for repairs in Career.** Stop and open **P → Fleet** to see the bill. Choose **Repair car** to pay from your balance. Resetting your position keeps damage. Free Roam still has free repairs.
- **Try Auto · 30 FPS** in Graphics for a higher detail target. Aircraft shadows follow the airframe and sunlight. The Audi Nuvolari's wheels now turn about the measured hubs.

## Exploring the islands

- **Fly by tilting your phone.** In Free Flight tap **Tilt** on a secure site. Grant motion access and hold still until the button turns green. Pull the top edge toward you to climb and lower one edge to bank. **Center** resets your grip. Leave AP off to fly manually. See [sensitivity and controls](docs/Tilt.md).
- **Land on Aurelia.** Choose **Explore Aurelia** after parking or open **Pause → Explore** while driving on that island. The [island guide](docs/Aurelia.md) covers all 17 stops. Start with Osprey Bridge, Veil Falls and Starwatch Observatory on the [highland roads](docs/Highlands.md).
- **Run a time trial.** The [motor park](docs/RacePark.md) has a 6.95 km paved circuit and a 10.94 km dirt rally. Each saves lap and split times by vehicle.
- **Drive through town at dusk.** Look for 18 apartment interiors with darker glass and lighting that varies by unit. The [windows](docs/Windows.md) use layered artwork. Moving and parked [traffic](docs/Traffic.md) uses 36 garage models at three distances.

## Getting started

![F40 at Bay Bridge, captured from the game](src/pacifica.webp)

[Performance data for all 168 builds](docs/Performance.md) · [Designer credits](docs/Designer.md) · [Pilot and career guide](docs/Islands.md) · [Raceway and golf](docs/Meridian.md) · [Car credits](docs/Real-Cars.md) · [Vehicle dynamics](docs/Dynamics.md) · [Audio](docs/Sound.md) · [Aircraft](docs/Aircraft.md) · [Landscape](docs/Landscape.md)

**FSD** follows a route in Free Roam. Press **G** or tap the map, choose a destination on your island and select **Start FSD**. Press **Y**, tap its status, steer or use a pedal to take over. Blocked lanes and unusual junctions can need manual input.

**Aircraft detail** uses the original meshes and 26 paint textures for the seven aircraft up close in WebGL 2. A lighter model can appear while loading, for distant traffic or in software mode. See [Aircraft](docs/Aircraft.md) for the source credits.

On phones, look for **V34.1** next to Pacifica and Aurelia on the start screen. In portrait mode, the flight controls and instruments sit below the aircraft. The game loads your aircraft first, then nearby traffic. If the aircraft is still loading on the runway, the status above the plane shows its progress.

Select **Free Flight** to choose from seven aircraft, from the Cessna 172 to the Airbus A380. Hover over a choice or tap the preview label to switch images. Select the aircraft to board. Press **T**, **B**, then **Space** for the assisted flight. On touch, tap ATC, AP, then Brake. Use **C** or **View** to change cameras.

Choose **Free Roam → Esc or Pause → Garage → Designer** to choose an imported car. Try **Driver view** and drag to see the cabin. WebGL 2 is required. Press C to change views.

The GitHub checkout includes a complete web build. Run `bash build.sh` to rebuild it after editing the source. Serve the entire `dist` folder, including its vehicle, aircraft, audio and coach directories. To play from disk, run `python3 tools/offline.py /path/to/empty-folder`, then open `SunDrive.html` in that folder. Keep all the folders beside the HTML. The on-demand loader avoids expanding the entire collection on startup.

For the installable edition, serve all files in dist together from HTTPS or localhost. For local development run `python3 -m http.server 8080 --directory dist` and visit http://localhost:8080. The browser controls app installation. Use Settings → Add to Home Screen or the browser’s install menu. On iOS, use Safari’s Share menu. Offline behavior depends on the host, storage availability and browser support.

[Airport screenshots and career results](docs/Airport.md) · [Eight views around Pacifica](docs/Sundrive-Gallery.jpg) · [Garage gallery](src/gallery.webp) · [Test notes](docs/Checks.md)

On phones, the game keeps smaller shadow maps and only the material levels the renderer can display. The game marks vehicle changes, flight loading and the return to Pacifica in session storage. If a tab closes during one of these transitions and the browser retains the marker, reopening in the same tab starts in Safe Mode. This leaves your saved graphics preference and Career intact.

The game caps render targets separately from display density on phones. It queues large car decodes and avoids allocating a second full-size display during a rotation. **Auto · 30 FPS** targets detail on devices that have room to spare. Switch to **Performance** or **Safe** if the browser still runs out of memory.

## Startup recovery

Choose **Use safe mode** on the loading screen or append `?safe=1` to the game URL to skip WebGL and use the software renderer at reduced resolution. If the tab closes during graphics setup, a reload in the same tab can recover automatically when session storage survives. Your graphics preset stays saved.

## Island update

Press J to open Explore. Start at Sunset for a free drive or set a 12 or 30 minute day. The Local time slider moves the sun and starts a cycle. Choosing a weather preset freezes time again. Rain leaves water on the surface as it clears. Drivers join and leave traffic outside the visible area as the day progresses.

- Coastal run starts on a continuous east–west strip of sand. Eight cross streets connect it to South Beach. Watch for groynes near the buoy line and look for runners, bicycles and carts along the Cycleway.
- Drive down to the pier at Heron Falls, follow the coast to the freight docks, or head north to the airfield. Runway is a straight strip for testing launches and brakes.
- For more steering grip at high speeds, try Sport. Street models the tradeoff between braking and cornering. Drift lets the rear break loose under power. In Driving you can change tire grip, power, driven wheels, anti-lock braking and traction control independently.
- On a new profile the game starts in Street with ABS on and gas assist off. A returning player keeps saved preferences. With Brake hold enabled, release the brake and press it again to reverse.

## Drive

- WASD or arrows to drive. Brake to a stop, release, then brake again to reverse when Brake hold is on.
- Space for the handbrake, H for handling, B for manual brake assist, Z and X to shift when manual transmission is selected.
- C for camera, drag to look, Q to look back, L for headlights, M for sound, N for the horn, V for rain, T for a photo, F to hide the HUD.
- G for GPS and the world chart, R to reset, E to interact or service, Esc for Settings and P for transport apps.
- On touch screens, drag the joystick left or right and hold a pedal with your other thumb. Lift your thumb to center the steering. You can switch to arrow buttons in Settings.
- Tap the minimap or the folded map icon to open GPS. Drag to pan, pinch to zoom and tap a road to pick a destination. Choose Drive to resume. Island shows the whole map and My car zooms back in.
- On slower devices start with Performance. Try the higher settings if motion stays smooth. WebGL 2 and the software renderer use different lighting and reflection techniques.

Explore lists three endless drives separately from the fixed island. Choosing a Pacifica Island location takes you back. Neon · City lights adds warm storefronts downtown and local lighting in urban areas. It becomes regular night on the bridge, in the suburbs and on country roads. For a long drive, start at Boardwalk and route to Cape Aurora in GPS. Save here stores one bookmark locally in the current browser, including the selected mode and weather.

## Sound

Start driving or tap the speaker to enable sound. Tap it again or press M to mute. Open **Pause → Settings → Sound & volume** to preview the current engine or rain. The engine slider follows the car you pick in Garage. The master, weather, tires and wind, traffic, city and water, and effects levels apply to every car. The browser remembers your mix and mute choice on this device.

**Rev car** plays a short acceleration and lift-off in the mixer. Engine pitch follows gear ratio, throttle and tire slip. Turbo cars build boost and release it on shifts. Electric cars have separate motor and regeneration tones. All sounds are synthesized.

[Archive of the original 16 engines](docs/Sundrive-Engines.mp3) in 4.5-second clips. Each row covers 18 seconds in the demo.

| Start | First | Second | Third | Fourth |
| --- | --- | --- | --- | --- |
| 0:00 | Aera GT | Crest SUV | Vela Spider | Tesla Roadster |
| 0:18 | Ridge V8 | Comet RS | Falcon 68 | Arc One |
| 0:36 | Corsa R | Terra 4x4 | Solstice S | Kyoto XR |
| 0:54 | Ion E-X | Strada V12 | Kestrel R | Flux EV |

## Rain and handling

V toggles rain. Use J to select Rain, Storm or Night rain. In the driver’s seat, choose Auto, Slow, Fast or Off for the wipers. Set Visible rain to zero to keep wet handling without streaks or windshield beads. Tire spray is a separate effect.

Each axle samples water on both sides of the car. Braking distance and cornering grip depend on water, speed and tire choice. The road dries inside tunnels. Damped pitch and roll follow acceleration, steering and vehicle height. The weather model uses a repeating drainage pattern and temporary wheel tracks. It does not simulate fluid flow.

Balanced and higher WebGL settings use a second camera for wet reflections on flatter island roads. Hills, endless drives and Performance use environment reflections. The software renderer has simpler water and paint. For lower frame rates, try Balanced with the FPS meter on, then Performance if needed.

## Harbor update

Press J to open Explore. Crown Estates starts on Ocean View between the larger homes. Use the driveway entrances to see the patios and pools from behind the houses. Golf Club has two landscaped blocks west of the bridge. Ferry Pier faces the eastern deck. The six piers end at a safety rail. The short lanes through downtown blocks are drivable shortcuts outside GPS routing.

Auto adapts to sustained frame times. Manual quality choices stay fixed, subject to the displayed pixel cap. Performance targets a sharp image with a smaller draw distance. High and above limit total pixel count and refresh parts of the environment map each frame. Use Restart with GPU in settings to leave Safe Mode. The lighting texture keeps the elevated roadway and the ground below it in separate layers. The WebGL path adds twin headlamp beams and animated pool highlights. The software fallback has simpler headlamps and still pool water.

## Garage controls

Start **Free Roam** and open **Pause → Garage** for the full collection. Career uses the vehicles you own. The Club, Circuit and R builds share a source mesh with their road versions and have different tuning. Each build has its own synthesized sound profile. The cabins use custom instruments, steering badges and trim. These are artistic interpretations of the cars and their sounds.

- **Cars** shows each build in the studio. Filter by make to compare models.
- **Customize** stores color and finish on this device for each build. Choose Satin or Matte in black, dark blue, white, silver or red. Traffic uses the same palette, with one supercar slot in each group of 50 spawns.
- **Inspect** lets you drag to rotate, check the cabin or zoom in with Detail. Select Day, Beams, Brake, Turn or Reverse to see the fitted lamps. Choose Street to see how the car looks in the current weather.

![F40 in the studio](docs/Sundrive-Studio.webp)
![M4 Club rear badge and brake lights](docs/Sundrive-M4.webp)

See [model artists and adaptation licenses](docs/Real-Cars.md) for the underlying meshes.

## Build and test

Use Bash, Python 3 and Node.js. To rebuild WebAssembly, install Clang 19 with the wasm32 target and LLD 19 or set ZIG to a Zig executable. The existing dist folder is ready to serve without these tools. The build optionally looks for a local LLVM toolchain in /tmp/toolchain and also searches PATH. Without either compiler, the build uses the included vendor/engine.wasm. Install the compiler and linker when changing src/engine.cpp.

    bash build.sh
    node tests/performance.js
    FULL_PILOT=1 node tests/pilot.js
    node tests/handling.js
    node tests/weather.js
    node tests/day.js
    node tests/drive.js

Run `node tests/flight-dynamics.js` for manual handling checks and `node tests/airways.js` for all 42 assisted crossings with variable winds. With Playwright and `CHROMIUM` set to the browser path, run `node tests/mobile-load.js` for a touch browser session spanning a delayed Career load, flight, car recovery, island return and rapid car choices. Use `node tests/air-webgl.js --compact` for the seven mobile aircraft and `node tests/finish-browser.js --compact` for Designer car loading.

Run `node tests/mobile.js` with `linkedom` and `@napi-rs/canvas` installed to check touch controls, interrupted gestures, GPS routes and rotation in the offline build. With `web-audio-engine` installed, run `node tests/mobile.js --audio` for the offline sound checks.

Run `node tests/repairs.js` and `node tests/condition.js` with the same dependencies to test collisions, billing, insurance, service, resale and saved damage.

With the same canvas and DOM dependencies, run `node tests/collection.js` to exercise all 152 builds, wheel motion, light modes and saved selection. Pass a standalone HTML path to test the offline version. Add `--record` to exercise the WebGL call recorder or set `FINISHES=1` for paint checks. To regenerate the selector images from the software renderer, run `GALLERY=src/gallery.webp node tests/collection.js` and rebuild.

Run `node tests/motors.js --garage` with `node-web-audio-api` installed for the 152-build audio check. Run `node tests/mobile.js --recover --audio` or `node tests/mobile.js --safe --pointers` to test startup recovery. `node tests/batches.js` records graphics upload checkpoints and validates draw calls.

On Linux with Mesa EGL and GLES 3, run `python3 tests/surfaces.py` for a separate offscreen check of wet asphalt, reflections, tire tracks, paint, studio lighting and shadow separation between road levels. It uses controlled inputs and does not benchmark browser performance.

Build before running the engine tests. They use /tmp/sun.wasm. The game’s graphics and driving dynamics are approximations. The compressed-gas launch and brake assist are fictional. Font license files are in src.

## Traffic

Under World, toggle Traffic and Walkers independently.

## Racing

Open **Explore** with **J**. Pacifica has eight street events, three raceway layouts and a choice of 4, 12 or 24 cars at the raceway. Choose a 4-car event or solo time trial on either course at Aurelia Motor Park. Street time trials, drift and speed traps are solo. Choose **Leave race** to quit. The game restores your traffic setting afterward.

Pass the gates in order. If you miss one or stray well outside the course, you return automatically near your last valid position. **R** or **Back on track** can request an earlier return. Your clock keeps running. Damage, tire wear and earned checkpoints carry through the return. A brief collision shield lets you pull away.

Rivals share the four-tire physics solver and have separate steering, suspension, impacts and damage. Heavy crashes can retire a vehicle. A critical hit can lead to a fire and, in extreme cases, an explosion. Each grid selects up to four distinct full garage models from 100 compatible cars, reusing geometry across paint schemes without reducing distant race cars to street-traffic models. Difficulty affects launch reaction, speed, braking, corner choices and following distance. The class and any speed limit for unusually slow vehicles are set before the start.

Traffic tire rotation follows distance traveled. The steering model accounts for different turning radii at each front wheel, using the curvature of the car's path.

### Auto graphics

Auto · 60 FPS is the WebGL default. Auto · 30 FPS allows roughly 33 ms per frame, starts at higher detail and can raise detail to Extra High when the device has headroom. Both options use observed frame intervals and GPU timings when available. These are adaptive targets. Frame rates can go above or below them. The five steps in the FPS display run from Light (1) through Efficient, Balanced, High and Ultra (5). The controller cuts scenery and reflection work before scaling below the base resolution. Resolution is capped by total pixels and your scale slider. Manual presets are saved separately from older graphics preferences. Choose Auto again to restart the measurement. The edge filter runs on the 3D scene before the dashboard overlay.

Run `node tests/auto.js` for controller timing traces and `python3 tests/edges.py` on Linux with Mesa to verify the edge filter.

On desktop hardware supporting four samples, Auto tier 5 and manual Ultra or above use 4× MSAA up to 3.7 million pixels. Auto trades these extra samples for speed before lowering resolution. Compact rendering and larger targets keep the edge filter alone.

The game defaults to Auto on first use. Manual presets stay selected through slow frames and reloads. Only selecting Auto re-enables automatic detail changes. Manual WebGL presets render at the device pixel ratio times the user’s scale setting. The software fallback has a separate pixel budget. The HUD shows the active mode and build when the FPS counter is enabled. The Auto scale floor is 90% of the pixel budget after accounting for the resolution slider and device dimensions.

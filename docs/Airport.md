# SunDrive 23 • Airport and crossing notes

## Finding the new road

From Cape Loop, take the eastbound road signed PCA. The bridge starts level with the island and descends over the water. Follow the double yellow lines. After the bridge, turn left at the academy junction for aircraft. For the terminals, stay on the main road through the first curve. Take the rising road on the right for departures or keep going to the ground-level arrivals loop. At Aurelia the route is mirrored.

The ground floor of each parking garage contains a service bay. Stop at the marker and use **E** to service the car. For a bus route, choose the Metro Shuttle in **Fleet**, then **Work → Bus** and an airport circuit. Open the doors with **E** at a stop and close them again after boarding. The overhead train serves the five stations as moving scenery. Players drive the shuttle.

| Cape Loop to the bridge | Parkway bend |
| --- | --- |
| ![Signed airport approach](airport/causeway.png) | ![Parkway entering the terminal district](airport/curve.png) |
| **Flight Academy** | **Departures** |
| ![Gold aircraft pickup zone](airport/academy.png) | ![Upper deck at Terminal 3](airport/check-in.png) |
| **Arrivals** | **Washington Street on Aurelia** |
| ![Lower pickup lane with station and garage](airport/lower.png) | ![Street ending at the waterfront](airport/washington.png) |

These are unretouched frames from the packaged game. The screenshot test stages the car at fixed viewpoints, uses the software renderer with traffic, and captures the scene canvas without the driving HUD. Run `SCENES=/tmp node tests/journey.js --traffic --approach` after building for all 26 viewpoints. For controls, installation and other tests see the [driver and pilot guide](Islands.md).

## Why the old approach looked wrong

The airport platform and the island have different elevations. The old approach started descending over solid ground. The road and car could sink into the island before reaching the shoreline. The approach now samples the same ground at the road edges, centerline, wheels and camera. The terminal ramps use their own elevation function. The two directions keep separate lanes across both curves, both grades and the upper deck.

The campus test samples 501 longitudinal positions at nine lateral offsets. It checks uninterrupted road coverage, level contact up to the shoreline, a maximum vertical change below 6.6 cm per horizontal meter, and a match to the terminal platform. The scripted driver then enters ten garage bays and completes arrivals and departures shuttle circuits on both islands. Each bay and route starts at a staged approach. There is a separate cross-island drive with no staged stops between starting the career and returning.

## Career test

The packaged HTML ran in the Node browser harness with a seeded accelerated career, a scripted driver, traffic disabled and assisted flight at 120 simulation steps per second. Rendering was sampled. The test did not spend 46 minutes waiting for both flights in real time.

| Requested sequence | Observed result |
| --- | --- |
| 1–8 · Starter car and food orders | Started with $15,000 and bought the Comet RS for $8,500. Tested request rejection and expiration. Drove to pickups, waited for preparation and delivered the first order for $114.70. Verified pay, XP and rating bounds. Completed a stacked order. |
| 9–11 · SunRide and airport road | Completed an Economy ride, refueled downtown and earned enough experience to enroll. Drove to the academy at Pacifica International. |
| 12–17 · Training flight | Enrolled, boarded cold, powered up, requested clearance, engaged autopilot and released the brake. The trainer taxied, turned onto the runway and flew to Aurelia. The license is awarded on successful completion of this training flight. |
| 18–21 · Aurelia arrival | Reached final approach, flared, touched down, rolled out and parked. Verified license and island unlock, collected the vehicle and selected Drive. |
| 22–25 · Ground jobs | Drove through Hudson Heights and delivered from East Roast to 1120 Garden Street. Continued through Willow Hills and Billionaire Row. Rented an SUV and completed a chauffeur trip to Solstice Resort. |
| 26–29 · Cart and save | Purchased the $6,200 Links Cart, drove the six-stop country club circuit, bought garage space, saved and continued. Checked position, XP, balance, ownership, island, unlock, job, history and aircraft state. |
| 30 · Return | Flew back to Pacifica. Verified two completed flights, nine paid ground jobs and two owned vehicles. |

Additional staged checks covered a 30-stop parcel route, trailer attachment, reverse delivery, a scheduled bus, valet service, fleet dispatch, invalid saves, and JSON backup and restore using a simulated file picker.

## Flight measurements

These historical results use the old 39-mile crossing. For the current five-mile crossing see [version 27](Coast-27.md). The recorded distance includes taxiing and runway operations. The table shows elapsed time in the simulation. Vertical speed is the magnitude at touchdown.

| Trainer leg | Distance | Time | Touchdown |
| --- | ---: | ---: | ---: |
| Pacifica → Aurelia | 64,063.9 m | 1,375.9 s | 0.89 m/s |
| Aurelia → Pacifica | 64,058.8 m | 1,384.3 s | 0.91 m/s |

The flight tests also checked 70 direct aircraft and runway combinations and 44 flights over the two alternate routes with changing wind and payload. These are game tests. Aircraft dynamics, navigation, damage, radio and airport traffic are simplified.

## Rendering and audio

The WebGL recorder measured 294,228,040 bytes of dynamic vertex uploads using the version 21 upload path and 114,311,800 after buffer reuse in version 22. That is a 61.1% reduction across seven pairs of test frames. Recorded view, reflection and shadow counts matched. The test measures bytes submitted, not FPS.

The four fixed graphics presets survived forced slow frames and reloads. Auto adjusted under load. The terrain worker produced the same 50,480 triangles for the 880 neighborhood blocks as the fallback builder. Offline audio tests covered 20 road vehicles and 11 aircraft. The engine mixer test checked audible output, mute, unmute and aircraft-specific settings.

In a version 23 software run at 942 × 435, the median of four warm redraws was 60.2 ms at the academy, 24.0 ms over the ocean, 104.9 ms in Hudson Heights and 32.1 ms at Ocean Links. Other tests were running on the same machine. These are individual scene costs. An earlier live browser session on the remote software path ran at about 1 FPS. Performance on an accelerated desktop GPU or a physical phone remains unmeasured. A 60 FPS target has not been verified.

## Scope

The five passenger terminals and the Flight Academy have different entrances. Garage upper floors, train stations, the skyline across the channel and the piers are scenery. Aurelia uses a repeating grid and shared architectural components. The airport occupies more than 5% of that island. The map is stylized and its land-use proportions are approximate. The car and flight systems are designed for browser play. There is no walking, playable golf, police or pursuit system. The game uses procedural materials, rasterized lighting and reflections. It does not include hardware ray tracing, a full airliner flight computer, or a fully simulated air traffic network.

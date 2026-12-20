# Visiting Aurelia

In **Free Flight**, check the departure line shows Pacifica to Aurelia. A Free Roam save on Aurelia already starts there, so in that case choose **Free Roam**. On a fresh save, choose an aircraft and use **ATC**, **AP** and **Brake** for the assisted trip. To fly by hand, follow [phone tilt](Tilt.md).

After parking at Aurelia, tap **Explore Aurelia**. On the road use **Pause → Explore** or **J**. Choose **Route** for driving directions. In Free Roam, **Go** puts you on a nearby road facing the attraction. Finish any current trip or rental first. To go home, finish your current race or test drive and select **Teleport to Pacifica** at the top of Explore. You can also open the phone’s **World** tab or use **To Pacifica** in GPS. The game parks your current car in Downtown Pacifica and clears the old route. Your discoveries and unlocks stay in your Free Roam save. Career travel still requires a flight in either direction.

## A first drive

1. Select **Osprey Bridge**. Take Kingfisher Drive to the red towers over Lake Kingfisher.
2. Visit **Veil Falls**, then **Red Cedar Grove**. Look up for the canopy walk, or switch to the hood camera to follow the curves.
3. Follow Starwatch Pass up to **Starwatch Observatory**. The ridge has a working cable line. Head on to **Glacier Lake** for a wide view of the peaks.
4. Set a route for **Silver Cascade** or **Larch Basin** to try unpaved mountain driving. Start braking earlier on the loose surface.
5. Head south for a [timed lap](RacePark.md) at **Aurelia Grand Prix** or **Red Bluff Rally**. The paddock and rally service park have separate GPS pins.

The [highland roads](Highlands.md) also appear from the air. AGL shows clearance over the terrain below the aircraft. The warning looks ahead along the flight path. A warning is advisory and does not steer the aircraft.

## In town

| Destination | What to look for |
| --- | --- |
| Wavecrest Hall | The twin sails above the performance hall and entry plaza |
| North Quay Wheel | The moving observation wheel and its 24 cabins after dark |
| Orchid Gardens | Glass domes, tropical plants and flower beds |
| Meridian Spire | An elevated observation deck visible along the avenue |
| Willow Run | A winding stream with trees, parkland and footbridges between neighborhoods |

The **Places visited** counter includes eight highland stops, five urban stops and four destinations at the tracks. Driving close to a pin or using Go counts as a visit. Passing overhead in a plane does not. A check mark appears in Explore. The counter is part of the current save.

The landmarks are scenery. See [room layouts](Windows.md) for how the apartment views work, and [traffic models](Traffic.md) for how the game draws nearby and distant cars.

## Development checks

After building, run the following commands from the project directory. The Node integration tests use linkedom and @napi-rs/canvas. Browser checks require Playwright with a Chromium executable. Set the CHROMIUM environment variable if needed.

```sh
node tests/aurelia.js
node tests/highlands.js --drive
node tests/racepark.js --stress
node tests/landmarks.js
node tests/landmarks-webgl.js
node tests/tilt.js
node tests/tilt-browser.js
node tests/traffic.js
node tests/traffic-views.js
node tests/windows.js --webgl
node tests/journey.js
node tests/home-screen.js
```

The Home Screen test starts a local web server with a synthetic shell and test assets and reopens a persistent Chromium profile offline. The tilt test simulates permission responses and motion input. A physical phone is needed to check the native dialog and how the controls feel in hand.

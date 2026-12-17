# Flying with phone tilt

Choose **Free Flight**, select an aircraft and tap **Tilt** at the top left. If your phone asks for motion access, allow it. Hold the phone still at your normal viewing angle until the amber button turns green. This takes about a quarter of a second with a live orientation signal.

* Lower the right edge to bank right. Lower the left edge to bank left.
* Pull the top edge toward you to raise the nose. Push it away to lower the nose.
* Tap **Center** when you change your grip. Hold still while the button is amber. Switching between portrait and landscape automatically starts a fresh calibration.
* Tap **Tilt** again to return to touch controls. Each new flight starts with tilt off.

## Taking off

From the runway, tap **ATC**, release **Brake** and hold **Power +**. Use the yaw buttons to steer on the ground. As the airspeed approaches the indicated rotation speed, pull back gently to lift the nose. Bank becomes effective in the air.

The dot inside the Tilt button previews your input while parked. The parked camera stays still while you practice. Dragging the view takes priority over tilt. Touch buttons, keyboard keys and gamepad axes override the corresponding tilt axis. Throttle, flaps, gear and rudder remain separate controls.

**AP** keeps control while engaged. To fly manually again, tap **AP** and hold your phone steady while tilt recenters. Opening **Flight**, opening **Map** or leaving the tab pauses motion input. Resuming the same flight starts a new calibration.

## Adjusting the controls

In **Flight → Phone tilt**, raise **Sensitivity** to steer with smaller movements, or lower it for gentler turns. The range is 50% to 175%, with a default of 100%. **Invert pitch** swaps the nose-up and nose-down gestures. The game saves these two preferences locally when browser storage is available. Sensor readings and the current grip stay in memory for the flight.

## If the button stays amber or switches off

Open the game over HTTPS in a browser that supports phone motion. If access was denied, check the site's motion permission in your browser before trying again. A blocked sensor or an absent signal leaves the touch buttons and drag controls available. Tap **Tilt** to try again.

The controller uses orientation events first. If the browser only reports motion or stops sending angle updates while the phone is still, it can use gravity from motion events. Both paths use the current screen rotation. A small dead zone around center and a time-based filter applied during each physics step reduce hand tremor. A lost signal fades toward neutral, then turns tilt off.

## Regression checks

Run `node tests/tilt.js` from the game directory. It uses synthetic sensor streams and the game's flight integrator, including manual departures in every aircraft and assisted landings in both directions.

After building the game, run `node tests/tilt-browser.js` with Playwright and Chromium installed. Pass a built HTML path as the first argument to test a private build. Set `CHROMIUM` to use a specific browser binary or `SCENES` to save screenshots to an existing directory. The browser test simulates touch, sensor readings, permissions and safe areas. A physical phone is still needed to judge hand feel and native browser prompts.

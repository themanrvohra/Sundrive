# SunDrive • Logitech G920

## Steering and pedals

1. Connect the wheel to power and USB. Let it finish its startup rotation. Press a wheel button in the game.
2. Enter a car and open **Esc → Driving → Racing wheel**. For force feedback, start the [desktop helper](#force-feedback-on-windows) first.
3. Press and release both pedals once. Select **Calibrate**. Record five samples in order. Start with the wheel centered and both feet off the pedals. Turn fully right, then fully left. Center the wheel and press only the gas, then only the brake.
4. Release both pedals. Check the live steering, gas and brake readings. Select **Downshift**, then pull the left paddle. Repeat with **Upshift** and the right paddle. You can also bind the handbrake, camera, reset, pause and boost. Use a manual transmission for paddle shifting.
5. Center the wheel and release both pedals before resuming. After reconnecting or switching tabs, return to neutral before driving.

The game saves a profile on this device. It can learn separate or combined pedals and either axis direction. **Clear profile** erases the current device calibration. Browser and helper inputs have separate profiles because their axis order can differ. When using the helper, calibrate while connected to it.

If the browser reports a generic device, disconnect other controllers and check **Use first controller**. If no axes appear, try the desktop helper.

## Force feedback on Windows

This optional program reads the wheel through SDL 2 and sends signed steering forces to a G920 that supports constant-force effects. It runs only while the helper is open. A browser alone can still use steering and pedals if it exposes the wheel.

1. Install the Logitech wheel driver and check that the G920 responds in Windows. Close other racing games. Use a securely mounted wheel.
2. Save [wheel_bridge.py](https://raw.githubusercontent.com/themanrvohra/Sundrive/main/tools/wheel_bridge.py) in a folder on your PC. Use Python 3.11 or 3.12. Open PowerShell in that folder. From a repository checkout, use the **tools** folder.
3. Run the following commands. The first two are for initial setup.

```powershell
py -m venv .wheel
.\.wheel\Scripts\python.exe -m pip install "websockets>=14,<17" pysdl2-dll
.\.wheel\Scripts\python.exe wheel_bridge.py
```

4. Leave PowerShell open. Open [SunDrive](https://sundrive-9a0.pages.dev/) in a desktop browser. Under **Esc → Driving → Racing wheel**, select **Connect helper**. Allow the browser to reach the local helper if prompted. Check that the status shows the G920, then calibrate.
5. Choose **Enable force feedback**. It starts at a 5% limit. At walking speed, gently turn the wheel. If it pulls farther into a turn, pause, disable feedback and choose **Reverse force direction** before trying again. Keep the setting low until you know the direction is correct.
6. To stop, select **Disable force feedback** or **Disconnect helper**. Press **Ctrl+C** in PowerShell to quit. The helper only accepts a single SunDrive tab at a time.

Steering resistance varies with speed, slip and steering rate. Rough ground and bumps add short changes in force. The game suppresses feedback when paused, in menus, in aircraft and while FSD is driving. Effects expire after 120 ms without fresh commands. The helper caps requests at 20% of the SDL range.

The helper listens only on 127.0.0.1 port 18492. Allowed sites are the production game and local development servers on ports 8000 and 8080. It sends wheel inputs to the connected game tab. If the browser blocks local access, the helper reports steering only, or your wheel disconnects, check the driver and restart the helper. For local development, run the game from the repository root with `python -m http.server 8080 --bind 127.0.0.1 --directory dist`.

## Test coverage

Run `node tests/wheel.js` with linkedom installed and `python tests/wheel_bridge.py` with websockets installed. The tests use synthetic input and a simulated motor. Physical G920 behavior, driver compatibility and steering polarity still need verification on hardware. The helper implements steering and pedal input with optional force feedback. It does not emulate a console driver or an H-pattern shifter.

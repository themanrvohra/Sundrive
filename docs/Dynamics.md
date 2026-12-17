# Vehicle dynamics and crash testing

Open **Driving → Driving physics** to switch between Arcade, Balanced, Realistic and Simulation. The setting persists locally. Balanced keeps the previous quick steering feel. Arcade further reduces mechanical consequences and prevents tipping. Realistic and Simulation integrate individual wheel forces. Simulation reduces the amount of automatic correction. Select Street with gas brake assist off to compare tire-only stopping distances. The drive mode, tire compound, drive axle, traction, ABS, transmission and steering controls remain independent.

Open **Driving → Vehicle condition** for corner temperatures, tread remaining, impact energy, health, faults and the current repair bill. In Career, **Reset position** rights the car and keeps damage. You can right an overturned car during a job without skipping the delivery. Free Roam keeps **Repair & reset** at no cost.

**P → Fleet → Repair car** charges the displayed total before restoring the car. The estimate combines the rate per 10% body damage with a separate maintenance charge. Insurance covers 90% of collision costs above $250 and reduces maintenance costs. A $624 collision costs $287.40 after insurance, before maintenance. Buying fuel alone leaves damage unchanged.

When loading a V32 save, the game keeps existing bills for players who enabled Workshop rates. It discards old estimates that were never payable. New damage stays with each owned car through resets, vehicle changes and reloads.

## Implementation and limits

- The 120 Hz solver uses swept translation of oriented rectangles, paired contact impulses, friction, inverse mass and yaw inertia. Angular orientation is sampled once per tick. Rollover uses a gravity and energy model around the contact edge. Traffic cars take impulses and recover toward their lane.
- Realistic and Simulation integrate four loaded wheels with combined slip, pressure modulation under ABS, traction cuts, selective wheel braking for stability, individual rim speeds, clutch engagement, gear reductions, engine drag or EV regen, speed-dependent drag and downforce, load transfer and tire heat/wear. Values are tuned estimates. Arcade and Balanced use assisted steering. Legacy launch and gas brakes are fictional assists.
- The active player's mesh is backed up on the first deformation and rebuilt from that pristine copy only on new hits or changes to the cabin or model. A bounded pressure field handles compression and panel buckling. Confirmed protruding mirror housings can detach. Integrated mirrors remain. Contact streaks are based on the strongest impact. Windshield cracks appear from the cabin. This is a lightweight model with no structural beam network, loose articulated doors or dynamic per-triangle collision.
- Traffic vehicles react to impacts using rigid motion. The full deformation and component system applies to the player. Large specialty rigs are excluded from rollover. Flat tires, alignment, coolant, gearbox and braking degrade performance. The impact readout reports the player share of normal collision energy.

## Regression checks

Build the HTML and WebAssembly from the same sources first. Run from the repository root with the project's Node test dependencies installed.

```sh
node tests/dynamics.js
node tests/handling.js
node tests/drive.js
node tests/mobile.js
python3 tests/surfaces.py
node --max-old-space-size=350 tests/crumple.js
```

Set `CRASH_ALL=1` to check every model using the active catalog. Set `CRASH_DIR` to an existing directory to also render garage, street, cockpit, side strike, rollover and repaired views. By default the mesh test covers the M2, M4, F40 and Urus if available.

Development results included 37.60 m dry and 48.17–48.18 m wet from 60 mph in the reference GT, with no gas braking. After a 24 m/s central impact with stationary 1,100 kg and 2,850 kg traffic cars, that GT retained 12.65 and 6.48 m/s respectively. These are repeatable game measurements and have no claim to real-world calibration.

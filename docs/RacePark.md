# Aurelia Motor Park

## Getting there

On Aurelia, pause and open **Explore**. Pick **Route** for GPS directions to either start line, choose **Race** for a four-car grid, or **Time trial** for one solo lap. Finish any active trip or rental first.

Both circuits are open for free driving. Two west entrances connect to the city. Highland Link runs north to South Gate Road. Follow the Motor Park signs along Paddock Avenue to reach the garages or the service tents. The **At the track** list in Explore includes the paddock and service park. Free Roam also offers **Go** for these stops.

| Circuit | Lap distance | Turns | Road width | Checkpoints |
| --- | ---: | ---: | ---: | ---: |
| Aurelia Grand Prix | 6.952 km / 4.32 mi | 21 | 16.2 m | 114 |
| Red Bluff Rally | 10.937 km / 6.80 mi | 41 | 12.5 m | 249 |

**Aurelia Grand Prix** starts eastbound on the long paved straight. Use the 150, 100 and 50 metre boards to judge the braking zone before turn one. The red and white kerbs mark corner edges. The gravel traps and tyre walls sit outside the fastest approaches. The separate pit lane runs beside the numbered garages on the right of the start straight.

**Red Bluff Rally** runs clockwise through the quarry. Follow the yellow chevrons and course tape through the early switchbacks. The loose surface reduces grip and increases rolling resistance. Try **Driving → Tires → All-terrain** for extra grip on dirt. Look for the coloured canopies beside the service road.

The pit lane, paddock, service road and parking rows are drivable. Service equipment is scenery. Entering the pits during a timed lap takes you outside the course.

## Running a lap

1. Wait for the lights to go green. The clock starts as you cross the line 29 metres ahead of your grid position.
2. Pass between the gold markers in order. Teal markers show the next gates. The display gives the next turn, checkpoint count and distance.
3. Cross both sector banners. Each split shows the time for that sector. After your first completed lap in the same vehicle, the signed difference compares your elapsed time with your best lap at that point.
4. Return through the chequered finish. The final time already includes any penalties.

A gate counts on a forward crossing. After a missed gate or a major excursion, the game places the car back on the approach to the next required gate. Staying beyond the course edge and its 1.1 metre allowance for 0.55 seconds adds two seconds. A continuous excursion incurs the penalty once.

During the lap, press **R** or use **Back on track** to return sooner. Timing, penalties and damage carry over. To end a run without saving a time, choose **Explore → Leave race**. Leaving or finishing restores the previous traffic setting.

The game remembers each course and vehicle's best lap and sector splits in browser storage. If the browser blocks storage, records remain available until the game reloads.

## Verification

After building, run the following from the game directory with Node, linkedom and @napi-rs/canvas available.

    node tests/racepark.js

The test checks both course loops, the GPS connection to the airport, the three entrances, the parking and pit roads, surface types, edge clearance, mesh budgets and height bounds. It also exercises the Explore controls, reverse and missed gates, track penalties, reset, best times and sector comparisons.

For each full lap a steering controller follows a target point ahead on the road using only accelerator and steering inputs. The game's 120 Hz physics solver moves the car. These are automated driveability checks at modest speeds. For software-rendered screenshots of both starts, first bends and split lines, set SCENES to an existing output directory.

Run the optional extended check with the following command.

    node tests/racepark.js --stress

It checks the scenery at intervals across both tracks using six triangle budgets, including the distant aircraft view. The controller accelerates on straights and brakes for turns based on their radii.

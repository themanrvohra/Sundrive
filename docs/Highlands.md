# Aurelia Highlands

In Free Roam on Aurelia, open Explore and choose **Route** to drive to a stop or **Go** to start on the road there. Each stop has an initial view of its landmark. The camera turns back to the road as you drive.

For a paved circuit, follow Kingfisher Drive east from the city, take Starwatch Pass up to the observatory and continue north to Glacier Lake. Return on North Face Highway and Red Cedar Road. Take the short side road to Veil Falls or cross Osprey Bridge for a quicker return. The two dirt roads start in the high basin. South Gate Road connects to the motor park.

## Places to visit

| Stop | Road elevation | What to look for |
| --- | --- | --- |
| Lake Kingfisher | 61 m | Timber lodge, dock, canoes and the suspension bridge across the water |
| Osprey Bridge | 72 m | Twin towers and a 1,120 m deck over the lake |
| Veil Falls | 78 m | A 171 m drop from a granite ledge into Lake Kingfisher |
| Starwatch Observatory | 335 m | Telescope dome, radio dishes and moving gondolas on the ridge |
| Glacier Lake | 256 m | Campsite and views of snow-covered peaks across the upper lake |
| Larch Basin | 290 m | Timber fire lookout on the unpaved loop |
| Silver Cascade | 227 m | Water dropping 52 m to a rock shelf and another 78 m into Glacier Lake |
| Red Cedar Grove | 77 m | A suspended walkway between giant trees over the road |

The gondolas and buildings are scenery. The roads, bridge and trails are driveable.

## Routes

The nine routes cover 17.33 km. The highest road point is at 335 m and the highest terrain point is about 595 m. Road lengths include approaches and use horizontal map distance.

| Route | Distance | Surface | Elevation range |
| --- | --- | --- | --- |
| South Gate Road | 834 m | Paved | 34.8–44 m |
| Kingfisher Drive | 2,021 m | Paved | 34.8–72 m |
| Red Cedar Road | 2,044 m | Paved | 34.8–77 m |
| Veil Falls Road | 433 m | Paved | 77–78 m |
| Osprey Bridge | 1,290 m | Paved | 72 m |
| Starwatch Pass | 6,142 m | Paved | 72–335 m |
| North Face Highway | 2,182 m | Paved | 34.8–211 m |
| Larch Basin Trail | 2,096 m | Dirt | 211–290 m |
| Silver Cascade Spur | 284 m | Dirt | 227–245 m |

## Implementation

The layout in `src/highlands.js` uses local coordinates east and north of the airport reference point. Its public API uses world coordinates. The two city junctions are at local (6150, 0) and (6150, 1920). The southern junction is at (6390, -800). All three meet the neighboring regions at 34.8 m.

- Horizontal curves use chord-length tangents. Monotone elevation tangents preserve crests and limit grades. Road centerlines, navigation junctions and destination headings all come from these curves.
- The terrain triangulation includes both verges, lake banks, ridge samples and the coast. Physics uses the plane of each rendered facet. Over Lake Kingfisher, an explicit 72 m deck takes precedence over the 54 m water. The upper lake is at 214 m.
- The engine receives one packed terrain buffer and streams nearby detail within the scene budget. The detailed terrain and cliffs take about 21,400 triangles. Distant terrain and cliffs take about 4,700. A shared texture atlas contains the cedar, larch and broadleaf silhouettes, distant stands and signs.
- The streaming cache holds both waterfall curtains, the bridge, structures and trees. The water shader scrolls the current. Spray, rings on the lake and two cable cars update independently of the cache.
- Guardrails, lake banks and the two ocean edges feed the normal vehicle collision solver. The terrain test checks the bridge crossing separately so the lake boundary cannot cut across its deck.

## Verification

Build the current game and install the Node test dependencies described in `tests/mobile.js`. From the repository root run

```sh
node tests/highlands.js
node tests/highlands.js --drive
```

The first command checks the navigation graph, the eight Go buttons, camera settings, terrain seams, triangle limits and animated geometry. It compares 31,068 lane samples against the rendered WebAssembly road triangles and the physical collision boundaries. The second command also drives all nine routes using only steering and throttle inputs through the 120 Hz vehicle solver.

To save the eight starting views from the software renderer, use an existing output directory.

```sh
mkdir -p /tmp/highland-views
SCENES=/tmp/highland-views node tests/highlands.js
```

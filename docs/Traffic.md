# Road vehicles

SunDrive 31 uses 36 models from the garage for moving traffic, parked vehicles and race opponents. The [vehicle credits](Real-Cars.md) cover the original meshes. Each road car keeps its model, paint, finish, wheelbase, tire radius and impact history as the camera moves. The commuter mix still reserves one slot in each group of 50 for a supercar.

## What changes with distance

Each vehicle has three versions of the same body. The middle and distant versions ship in the page. One compressed file supplies the close versions after play starts. Without that file, approaching traffic keeps the middle version and the same wheel animation.

The following distances are in metres from the player's vehicle for a typical car. The renderer adjusts them by up to 14% for the size of the vehicle. A retreating car keeps its current detail for about 13% farther to avoid switching repeatedly at the boundary.

| Graphics tier | Close body | Middle body | Distant body |
| --- | ---: | ---: | ---: |
| Low | under 13 | 13–28 | beyond 28 |
| Balanced and High | under 27 | 27–55 | beyond 55 |
| Ultra High | under 39 | 39–75 | beyond 75 |
| Extra High and Cinematic | under 48 | 48–92 | beyond 92 |

Pacifica draws nearby cars first. When the frame approaches its geometry limit, the renderer selects a smaller version that fits. It accounts for four wheels and the driver before adding the car. Aurelia uses the same body and wheel renderer and remembers the current detail by the vehicle's road key.

## Asset pipeline

The exporter reads the same compact vehicle packs as the garage. It mirrors imports into the game's coordinate system, joins nearby panel seams and samples each mesh from 18 viewpoints. A second pass through the glazing identifies visible upholstery. A quadric edge collapse keeps the original material of each surviving triangle, with extra weight along panel edges, mirrors and glass. Sharp body creases split the normals used for reflections.

Each lamp channel is reduced separately. The exporter checks the projected area on both sides of each end and widens the thinnest light strips at longer distances. Plate brackets use the garage's mounting positions. The plate itself uses the same texture as the player's car and bends with the bumper. Sparse cabins receive seats and a dashboard behind the windows. Six wheel families keep their spoke pattern and rotation between detail levels.

The existing STR1 package contains one length-prefixed close body per model, in the order of the resident fleet. Each packet contains a vertex and triangle count, signed positions, signed normals, triangle indices and one material per triangle. Material 6 stores plate UV coordinates in the first two normal bytes. All packets fit the renderer's 160,000-byte and 10,000-vertex limits.

## Rebuilding and checking

Run these commands from the project root with Python 3, NumPy, SciPy and a C++17 compiler. The regular game build uses the generated assets directly. Rebuilding them is necessary only after changing a donor or the exporter.

```sh
g++ -std=c++17 -O3 -fPIC -shared tools/traffic_collapse.cpp tools/visible.cpp -o /tmp/traffic.so
TRAFFIC_LIB=/tmp/traffic.so python3 tools/traffic_models.py
bash build.sh
```

The exporter writes `src/roadfleet.js` and matching copies of `vehicles/streets.bin` and `dist/vehicles/streets.bin`. The tests use Node.js, `linkedom` and `@napi-rs/canvas`.

```sh
node tests/traffic.js
node tests/traffic-views.js
```

The first test checks the 108 body packets, light channels, changes of detail, wheel travel, collision response, plate deformation and streamed traffic. The second renders each car from the front and rear with the software renderer, switches the lamps and checks the resulting pixels on both sides. Set `SCENES` to an existing directory to save four comparison sheets. The first three columns show equal magnification at each detail level. The last two use a 960-pixel focal length at 80 and 150 metres.

# Looking through the windows

Pacifica and Aurelia share the same residential and office interiors. The masonry rows above Aurelia’s shops now have individual rooms behind the sash windows. Houses keep residential layouts even when the builder picks a glass finish also used on an office tower.

## What changes as you move

The glass and frames sit at the outside of the building. Curtains and shades sit just inside, with furniture farther back and a furnished wall at the rear. A ray through the opening can also hit the ceiling, floor or side wall. Street-level views leave room to see furniture on the upper floors. Slats and folds soften with distance to reduce flicker.

The scene behind a given window is stable across visits. Each group of nine neighbouring bays uses a permutation of the nine positions on a texture page. Different floors, building placements and sides of a house contribute to the layout. Nearby pairs of rooms share some of their light schedule, with separate choices of lamps, glass treatments and curtains. During a moving day the lights come on at different times around sunset and fewer rooms stay lit around midnight.

The shading is an exterior visual effect. The furniture uses layered artwork and there is no walkable space behind the glass. On high settings the reflections use the vehicle’s nearby environment capture, so a reflection can shift slightly from the position of the true reflected building.

## Room catalogue

The four existing 512 × 512 textures hold 35 painted scenes in three-by-three grids. The final terminal cell remains unused.

| Page | Rooms |
| --- | --- |
| Home 1 | Sitting room, bookcase bedroom, home office, fitted kitchen, television den, laundry, breakfast nook, sunroom, painter’s studio |
| Home 2 | Dining room, keyboard studio, reading corner, dressing room, bunks, record collection, primary suite, mudroom, galley |
| Office | Shared desks, conference room, private study, reception, drafting studio, staff kitchen, equipment room, phone booths, waiting area |
| Terminal | Check-in, bag drop, departure board, lounge, café, duty free, baggage claim, arrivals |

## Rendering budget

- No new texture layers, geometry, draw passes or reflection captures are needed.
- The RGB channels hold the room art. The alpha channel of the first three pages stores nine foreground silhouettes. High detail samples this layer only where the ray reaches it, fading it out from 15 to 38 metres.
- High detail can also reuse the vehicle reflection capture out to 64 metres. Reflection captures never sample themselves. The QUICK shader skips both extra lookups.
- Low detail on WebGL blends the interiors into the underlying facade from 94 to 160 metres. Reduced software rendering transitions from 64 to 96 metres. The underlying wall texture preserves the window outlines.
- The room generators use local random streams. The original city generator consumes the same sequence as before. The integer UV offsets mark office, masonry and terminal openings without changing the source texture repeats.
- On rotated instances, a flat attribute carries the lot identifier and the window tangent. The CPU and GPU paths both use this tangent for the view through the opening.
- Adjacent software-rendered pixels reuse the last room’s layout and light calculation. A change of room, weather or sun angle invalidates that entry.

## Checks

Run from the game directory with Node and `@napi-rs/canvas`. The default software engine is `vendor/engine.wasm`. Set `WASM` to point at a freshly compiled engine during development. The browser test also needs Playwright and a WebGL 2 browser. Set `CHROMIUM` to the browser executable if it is outside `/usr/bin/chromium`. Set `SCENES` to an existing folder to save the rendered test frames.

```sh
node tests/windows.js
WASM=/tmp/sun.wasm CHROMIUM=/usr/bin/chromium node tests/windows.js --webgl
```

The test paints all four pages, checks each scene for unique artwork, verifies foreground coverage and checks the random sequence. It renders residential, office, masonry and terminal windows in daylight and at night. It also checks the reduced renderer, two placements of a quarter-turned building, a repeat visit, and the change from evening to midnight.

The WebGL test builds the artwork in Chromium and compiles both production shaders. It compares average brightness per opening against the software render under fixed lighting. The test wall uses an empty reflection background. For a full street check, view the apartment windows beside the Ocean sign in Pacifica and the floors above Elm Coffee and Jade Wok on opposite sides of the street in Aurelia. Both storefronts should read correctly from the street.

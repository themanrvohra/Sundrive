# Landscape and street assets

The terrain and neighborhood pack uses [Poly Haven assets](https://polyhaven.com/license) released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The credits below identify each artist. The machine-readable manifest in `tools/scans.json` lists the original asset pages, downloaded files, license and SHA-256 digests. Catalog preview renders and the original large meshes are excluded.

## V34 surface comparison

These are frames from a test scene using the in-game camera, shaders and texture generators. Both captures use the same panel positions and daylight. The upper row shows rock, masonry, tree bark, roofing and a hedge. The lower row shows cedar, a brick window surround, tile, a plain wall and walnut.

### V34

![Ten in-game material samples in V34](Sundrive-Surfaces-V34.webp)

### V33

![The same ten material samples in V33](Sundrive-Surfaces-V33.webp)

## Runtime data

- `src/landscape.webp` is a 2048 by 3072 atlas. Its tiles include asphalt and concrete albedo, surface normal and roughness channels, vegetation cutouts, bark, architectural surfaces, street furnishings and beach materials. The browser decodes it locally. The original paint functions remain available when WebP decoding fails.
- `src/relief.webp` contains sixteen 320 by 320 surface maps and four base colors. The red and green channels encode the surface slope in image coordinates. Blue stores relative elevation. The last row contains the roof, wood, leather and plaster colors for both rendering paths. The source scans are listed in `tools/scans.json`.
- Each surface map has its own mip levels in the existing WebGL texture array. The renderer matches a profile to each texture as it loads, using a lookup row on layer zero. A smaller 256-pixel upload on touch and low-memory devices uses about 5.33 MiB for all sixteen maps, including mip levels. Desktop uses 512-pixel layers. Safe mode, unavailable WebP decoders and insufficient array depth have fallback paths.
- Balanced and higher settings use the mesh UVs to offset nearby surface samples as the camera moves. Higher presets refine the intersection and check nearby ridges for shadows. Glass, markings, signs and cutout silhouettes stay in place. Window recesses follow the existing opening and interior coordinates.
- `src/botany.bin` stores 28 mesh records in little-endian order. Each header contains four unsigned 16-bit values giving vertex count, triangle count, presence of UVs and crown count. Signed positions use 8192 units per metre. Optional UVs use unsigned normalized 16-bit pairs. Triangle indices are unsigned 16-bit triples. The optional crown records contain two signed XYZ positions for each foliage cluster and its associated branch.
- The new assets share prototype buffers and reuse the existing visibility system. Tree crowns retain their branch origins between detail levels. Decorative street models and ground cover have shorter individual drawing ranges. The custom buildings use imported architectural parts, textures and furnishings. The assemblies and palm fronds remain procedural.

## Rebuilding the assets

Ordinary builds already embed the baked files and need no asset downloads. To regenerate them from the source files, use Python 3 with NumPy, SciPy, Pillow with WebP support and fast-simplification. From the repository root run the following commands.

```sh
python tools/fetch_scans.py
python tools/landscape.py
python tools/relief.py
python tools/botany.py
bash build.sh
```

Run `node tests/materials-browser.js` and repeat with `--compact` to compare each material with its normal and height response enabled and disabled. The test checks for visible changes and WebGL errors. Set `CHROMIUM` to a Chromium executable and optionally `SCENES` to an existing output folder.

The fetch script verifies the cached files before reuse. Keep the source cache in `scans/` outside of the published game. To render representative views, run `node tests/scenarios.js previews`. Add `--fallback` to check the original texture painters.

## Credits

| Use | Asset | Artist |
| --- | --- | --- |
| Landscape model | [Coast Rocks 03](https://polyhaven.com/a/coast_rocks_03) | Rob Tuytel, Rico Cilliers |
| Landscape model | [Fern 02](https://polyhaven.com/a/fern_02) | Rob Tuytel, Rico Cilliers |
| Landscape model | [Flower Ursinia](https://polyhaven.com/a/flower_ursinia) | Jenelle van Heerden, Rico Cilliers |
| Landscape model | [Grass Medium 02](https://polyhaven.com/a/grass_medium_02) | Rico Cilliers |
| Landscape model | [Island Tree 01](https://polyhaven.com/a/island_tree_01) | Rob Tuytel, Rico Cilliers |
| Landscape model | [Lambis Shell](https://polyhaven.com/a/lambis_shell) | Kuutti Siitonen |
| Landscape model | [Pine Sapling Small](https://polyhaven.com/a/pine_sapling_small) | Rob Tuytel, Rico Cilliers |
| Landscape model | [Sand Rocks Small 01](https://polyhaven.com/a/sand_rocks_small_01) | Rob Tuytel, Rico Cilliers |
| Landscape model | [Shrub 03](https://polyhaven.com/a/shrub_03) | Rico Cilliers |
| Landscape model | [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Rico Cilliers |
| Material | [Aerial Asphalt 01](https://polyhaven.com/a/aerial_asphalt_01) | Rob Tuytel |
| Material | [Asphalt 07](https://polyhaven.com/a/asphalt_07) | Charlotte Baglioni |
| Material | [Asphalt Track](https://polyhaven.com/a/asphalt_track) | Dimitrios Savva |
| Material | [Brick Wall 08](https://polyhaven.com/a/brick_wall_08) | Amal Kumar |
| Material | [Brushed Concrete ](https://polyhaven.com/a/brushed_concrete) | Dario Barresi, Dimitrios Savva |
| Material | [Coast Sand 02](https://polyhaven.com/a/coast_sand_02) | Rob Tuytel |
| Material | [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02) | Charlotte Baglioni |
| Material | [Concrete Tile Facade](https://polyhaven.com/a/concrete_tile_facade) | Charlotte Baglioni |
| Material | [Dark Brick Wall](https://polyhaven.com/a/dark_brick_wall) | Dario Barresi, Dimitrios Savva |
| Material | [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni |
| Material | [Grey Roof Tiles 02](https://polyhaven.com/a/grey_roof_tiles_02) | Rob Tuytel |
| Material | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni |
| Material | [Palm Bark](https://polyhaven.com/a/palm_bark) | Charlotte Baglioni |
| Material | [Rock Face 04](https://polyhaven.com/a/rock_face_04) | Dimitrios Savva |
| Material | [Sand 02](https://polyhaven.com/a/sand_02) | Charlotte Baglioni |
| Material | [Sparse Grass](https://polyhaven.com/a/sparse_grass) | Amal Kumar |
| Material | [Tree Bark 03](https://polyhaven.com/a/tree_bark_03) | Rob Tuytel |
| Street model | [Exterior Aircon Unit](https://polyhaven.com/a/exterior_aircon_unit) | Monsta3D |
| Street model | [Fire Hydrant](https://polyhaven.com/a/fire_hydrant) | Gonçalo Felício |
| Street model | [Modular Urban Apartments Facade](https://polyhaven.com/a/modular_urban_apartments_facade) | James Ray Cock |
| Street model | [Outdoor Table Chair Set 01](https://polyhaven.com/a/outdoor_table_chair_set_01) | James Ray Cock |
| Street model | [Planter Box 02](https://polyhaven.com/a/planter_box_02) | James Ray Cock |
| Street model | [Street Lamp 01](https://polyhaven.com/a/street_lamp_01) | Josh Dean |
| Street model | [Utility Box 02](https://polyhaven.com/a/utility_box_02) | James Ray Cock |
| Street model | [Wooden Picnic Table](https://polyhaven.com/a/wooden_picnic_table) | Ulan Cabanilla |

# Landscape and street assets

The terrain and neighborhood pack uses [Poly Haven assets](https://polyhaven.com/license) released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The credits below identify each artist. The machine-readable manifest in `tools/scans.json` lists the original asset pages, downloaded files, license and SHA-256 digests. Catalog preview renders and the original large meshes are excluded.

## Runtime data

- `src/landscape.webp` is a 2048 by 2048 atlas. Its 16 tiles include asphalt and concrete albedo, surface normal and roughness channels, vegetation cutouts, bark, architectural surfaces, street furnishings and beach materials. The browser decodes it locally. The original paint functions remain available when WebP decoding fails.
- `src/botany.bin` stores 28 mesh records in little-endian order. Each header contains four unsigned 16-bit values giving vertex count, triangle count, presence of UVs and crown count. Signed positions use 8192 units per metre. Optional UVs use unsigned normalized 16-bit pairs. Triangle indices are unsigned 16-bit triples. The optional crown records contain two signed XYZ positions for each foliage cluster and its associated branch.
- The new assets share prototype buffers and reuse the existing visibility system. Tree crowns retain their branch origins between detail levels. Decorative street models and ground cover have shorter individual drawing ranges. The custom buildings use imported architectural parts, textures and furnishings. The assemblies and palm fronds remain procedural.

## Rebuilding the assets

Ordinary builds already embed the two files above and need no asset downloads. To regenerate them from the source files, use Python 3 with NumPy, SciPy, Pillow with WebP support and fast-simplification. From the repository root run the following commands.

```sh
python tools/fetch_scans.py
python tools/landscape.py
python tools/botany.py
bash build.sh
```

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

# Fitting vehicles for SunDrive

The garage contains 100 distinct source meshes and three tuned variants. The new set has 44 community models from Sketchfab, accessed through the Allen Institute for AI's Objaverse archive. The game requests a compressed local mesh only when selected. Gallery tiles are rendered offline with the game's own camera and lighting.

[Vehicle credits](Real-Cars.md) and the game's credits identify the creators. The [source manifest](../tools/model-sources.json) includes the complete embedded credit, license, SHA-256 and pinned author upload for each addition. Forty-two carry CC BY 4.0 declarations and two carry CC BY-SA 4.0. Adapted mesh files retain their respective licenses. Declarations are those supplied by uploaders. These are unofficial community models, with no manufacturer endorsement.

## Rebuild the 44 new meshes

The runtime uses the checked-in binaries. The import tools are optional. Run from the repository root with Python 3, NumPy, SciPy, Pillow, a C++ compiler and [meshoptimizer v0.23](https://github.com/zeux/meshoptimizer/tree/v0.23). Set MESHOPT to the path to its src directory.

```sh
mkdir -p work
g++ -O3 -shared -fPIC tools/viewfit.cpp -o work/viewfit.so
g++ -O3 -shared -fPIC "$MESHOPT"/simplifier.cpp "$MESHOPT"/allocator.cpp -o work/libmesh.so
export OPENBLAS_NUM_THREADS=1
python tools/prepare-cars.py --download --check-only
python tools/prepare-cars.py
```

Pass space-separated model IDs after the command to rebuild a subset. The importer checks embedded author and license records and file hashes before transforming any source. It also supports refreshing the M2 and S-Class headlights on the existing vehicle meshes. The archive is only needed for offline rebuilding. The game has no dependency on an external asset host.

## Authoring

The fit sheet uses metric dimensions with a signed length to express the source facing direction. Width is the half-width. Numeric material lists identify bodywork, glass, trim, lights, upholstery and discarded materials in each GLB. Front and rear lamp tuples use centimeters. The last field selects a shape such as a ring, double projector, segmented LED strip or vertical array. Plate height is measured from the ground to the upper edge. Badge dimensions give height and width.

The importer resolves node transforms, picks the axle centers from tire contact points, fits rolling radii, clears stock wheel geometry, simplifies material groups and quantizes positions to 0.1 mm. The lamp fitter samples the reduced car's surface from each end and cuts out triangles spanning discontinuities. Indexed face counts, both ends of each indicator pair and both sides of each light type are checked during conversion.

The importer writes measured .fit and .mount records under work. If a model is changed, transfer those values to the matching catalogue and modelFittings entries in src/collection.js. Reinspect the logo mounting pads, lamps and glass before publishing. The exterior uses the game's metallic, carbon, glass and trim materials. The functional dashboard is shared by vehicle family. Steering, tires, lights, propulsion and cockpit placement are tuned in-game approximations.

## Rebuild gallery and test

Build the game first, then run the Node commands with linkedom and @napi-rs/canvas available. The second build embeds the refreshed sheet.

```sh
bash build.sh
node tools/garage-atlas.js
bash build.sh
node --expose-gc tests/collection.js
```

The gallery generator uses isolated batches of 26 cars. Set BATCH to a smaller number if needed. The driving test accepts FROM and TO for a zero-based half-open range of garage indexes. It checks load, steering, rotation at all four wheels, front and rear lights, cockpit switching and saved selections.


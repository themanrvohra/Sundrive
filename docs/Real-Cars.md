# SunDrive 24 • Real cars

Open **Free Roam → Esc → Garage → Real cars**. On mobile tap Pause, then Garage. You can also open the garage from **P → Fleet → Real cars**. Select a car and drag to orbit. Pick a paint color or wheel finish, then press Resume. All SunDrive originals are available below the new group.

| Imported vehicle | Model creator and source | Career ownership | Mesh triangles |
| --- | --- | --- | ---: |
| Lamborghini Aventador | [Lamborghini Aventador with Interior](https://skfb.ly/ovA69) by BlackCube | Strada V12 | 61,793 |
| Ferrari F40 | [Ferrari f40](https://skfb.ly/oRnMV) by Black Snow | Corsa R | 54,976 |
| BMW M4 Competition | [BMW M4 Competition M Package](https://sketchfab.com/3d-models/bmw-m4-competition-m-package-5c0a2dafb1ad408d9fc9eeef9aee531b) by [𝙎𝙍𝙏 𝙋𝙚𝙧𝙛𝙤𝙢𝙖𝙣𝙘𝙚™](https://sketchfab.com/TheRealSRT) | Kyoto XR | 73,080 |

All three community models are licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The adapted vehicle meshes in dist/vehicles/ retain those credits. The Lamborghini and Ferrari came via [supercar3d](https://github.com/supercar3d/supercar_3D_asssets/tree/5948d1307f673e98aedae591c0d78c834f184713/basic). The BMW came via [lukaizj](https://github.com/lukaizj/car-mod-saas/blob/main/public/models/ATTRIBUTION.md). Manufacturer names identify the vehicles. These are unofficial models.

The meshes were transformed into SunDrive coordinates, simplified for browser rendering, given new materials and normals, adapted to individual suspension and wheel rotation, and compressed. Body paint, trim, tire materials and lights differ from the source models. Physics values are game tuning. Each variant shares upgrades, audio and the interactive cockpit view with the listed original. It has its own exterior, wheelbase, weight and power. All three can be used immediately in Free Roam. No existing save requires conversion.

## Garage views

![Aventador](cars/aventador.png)

![F40](cars/f40.png)

![M4](cars/m4.png)

## Checking an installation

Build with Bash and use Node 24 with linkedom and @napi-rs/canvas.

- `node tests/collection.js` loads the packaged asset files with a local fetch adapter.
- `node tests/collection.js --record` checks buffer submission using a WebGL recorder.
- `SCENES=/tmp node tests/collection.js Sundrive-Real-Cars.html` exercises the embedded edition and captures game frames without the menus.

The test reads back transformed mesh vertices, verifies steering is confined to the front axle, checks rotation in all four wheel groups, switches views and returns to the original cars.

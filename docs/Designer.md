# SunDrive 29 · Designer

Enter **Free Roam → Pause → Garage → Designer**. Choose a card and then Drive or Driver view. Cars load on demand in WebGL 2. Drag to look around, hold **Q** or use **Look back**, and tap **Center** to face forward. The game saves the selected finish for each vehicle. Interior coverage varies by model.

The Nuvolari uses corrected tire centres and separate front and rear rolling radii. Fixed wheel wells and calipers stay with their mounting points. The packer runs `tools/nuvolari.py` on the original Audi export. Run `node tests/nuvolari.js` with Playwright and Chromium to check both sides through a complete revolution, steering and reverse.

The Roadster features a new yoke, speed and tank displays. Apply full throttle from rest on pavement with at least 30% pressure for the simulated cold-gas launch. The tank also supplies assisted braking. Use **Repair & reset** to clear damage. Impact deformation depends on contact location, direction and energy. The visual damage is a localized approximation.

Traffic uses simplified versions of 36 garage models in three levels of detail. Wheels rotate with distance traveled and steer on bends. The closest bodies share an on-demand package. The lower two levels are available even if that download fails. Pedestrians use leg and arm motion tied to walking distance and planted footsteps. The airport uses commercial bays and 3D check-in fixtures. Window lighting varies by building, floor and room.

Vehicle sounds use engine-family samples and synthesis to approximate each drivetrain. See [audio sources](Sound.md) and [aircraft models](Aircraft.md).

## Designer model credits

The in-game editions adapt the credited models with changes to scale, geometry, materials, rigging and animation. ShareAlike adaptations retain their respective licenses. NonCommercial restrictions apply where marked. The game’s driving and flight specifications are fictional.

| Game key | Source | Artist | License |
| --- | --- | --- | --- |
| x7 | [BMW X7 M60i](https://sketchfab.com/3d-models/bmw-x7-m60i-5664218111d345c6b79c64ae48c6dd8b) | [KOElkast1007](https://sketchfab.com/koelkastasbers) | [SKETCHFAB Standard](https://sketchfab.com/licenses) |
| tesla | [Tesla Roadster 2020](https://sketchfab.com/3d-models/tesla-roadster-2020-1fbf29e297bd4a17ac39a00a378441d8) | [metarex.4d](https://sketchfab.com/metarex.4d) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) |
| lucid | [Lucid Air Sapphire (2024)](https://sketchfab.com/3d-models/lucid-air-sapphire-2024-06159f1e901840e4ac938536fcd742e0) | [geyges](https://sketchfab.com/geyges) | [SKETCHFAB Standard](https://sketchfab.com/licenses) |
| u9 | [2024 BYD Yangwang U9](https://sketchfab.com/3d-models/2024-byd-yangwang-u9-9f9d82e405ca4382a1c9ff442f5862c2) | [Ddiaz Design](https://sketchfab.com/ddiaz-design) | [CC-BY-NC-SA-4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| jesko | [2021 Koenigsegg Jesko Absolut](https://sketchfab.com/3d-models/2021-koenigsegg-jesko-absolut-f93822254a23482e9113df079b6d6475) | [Ddiaz Design](https://sketchfab.com/ddiaz-design) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) |
| p1 | [AC - Mclaren P1 [FREE]](https://sketchfab.com/3d-models/ac-mclaren-p1-free-747cedadc302451db61deafc85941395) | [Meshava](https://sketchfab.com/7093) | [SKETCHFAB Standard](https://sketchfab.com/licenses) |
| cent | [Lamborghini Centenario LP-770 Interior SDC](https://sketchfab.com/3d-models/lamborghini-centenario-lp-770-interior-sdc-d679af35b5694301a185c7454a700c73) | [SDC PERFORMANCE™️](https://sketchfab.com/3Duae) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) |
| chiron | [Free Bugatti Chiron](https://sketchfab.com/3d-models/free-bugatti-chiron-374890e62c5a44e9a739ca638b6e0a18) | [ALIEEEN](https://sketchfab.com/ALIEEEN) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) |
| rtr | [2019 Ford Mustang RTR Spec3](https://sketchfab.com/3d-models/2019-ford-mustang-rtr-spec3-3d005089037f4b3cbbfed3d6ba188466) | [Ddiaz Design](https://sketchfab.com/ddiaz-design) | [CC-BY-NC-SA-4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| audi | [Audi Novulari](https://sketchfab.com/3d-models/audi-novulari-e957da9a57d5453493e8c44a0cb62d93) | [hartwelkisaka](https://sketchfab.com/hartwelkisaka) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) |
| may | [2021 Mercedes-Benz S-Class Maybach](https://sketchfab.com/3d-models/2021-mercedes-benz-s-class-maybach-53c739ff5512413e8d6c373c65b95047) | [Ddiaz Design](https://sketchfab.com/ddiaz-design) | [CC-BY-NC-4.0](https://creativecommons.org/licenses/by-nc/4.0/) |
| ghost | [Rolls-Royce Ghost](https://sketchfab.com/3d-models/rolls-royce-ghost-4a590f4afa094fa8b407a14db77a63a8) | [Black Snow](https://sketchfab.com/BlackSnow02) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) |
| lin | [Lincoln Navigator 2023](https://sketchfab.com/3d-models/lincoln-navigator-2023-8f72b01824884c67bc9cfdf2d4dfe82b) | [mvp.blend](https://sketchfab.com/mvp.blend) | [CC-BY-SA-4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| urus | [2023 Lamborghini Urus Performante](https://sketchfab.com/3d-models/2023-lamborghini-urus-performante-23dd7730fc244eba997cf60afa70177e) | [Outlaw Games™](https://sketchfab.com/Outlaw_Games) | [CC-BY-NC-4.0](https://creativecommons.org/licenses/by-nc/4.0/) |
| raptor | [Ford F150 Raptor](https://sketchfab.com/3d-models/ford-f150-raptor-5bde9684bf6d40e0902ee8e482ad1063) | [Outlaw Games™](https://sketchfab.com/Outlaw_Games) | [CC-BY-NC-4.0](https://creativecommons.org/licenses/by-nc/4.0/) |
| scania | [Scania Touring (2026)](https://sketchfab.com/3d-models/scania-touring-2026-24153002d63147b08241d5fa0812478d) | [geyges](https://sketchfab.com/geyges) | [SKETCHFAB Standard](https://sketchfab.com/licenses) |

## Material detail

The active vehicle shares one 128-pixel texture for paint grain, leather, rubber, brushed metal and carbon weave. The renderer uses the original part coordinates so the material follows wheel rotation and body deformation. The detail fades as it gets smaller than a screen pixel. Glass, displays, lights and decals keep their original maps. The map is released when the vehicle changes.

Run `node tests/finish-browser.js` with `CHROMIUM` set to a local Chromium executable to load and draw each SDC model. The check catches shader errors, missing bodywork and duplicate grain maps.

## Build and test

The runtime models ship with the project. To regenerate an SDC2 pack from its Sketchfab glTF ZIP, run `python3 tools/designer.py tesla /path/to/exports dist/coach` with the appropriate game key. The X7 retains its original SDC format. To rebuild the renderer with Three.js 0.170.0, fflate 0.8.2 and esbuild 0.24.0, run `esbuild tools/original-driver.js --bundle --global-name=OriginalDriver --minify --outfile=dist/coach/driver.js`. Copy that file to `coach/driver.js` for the repository root. Then run `bash build.sh`. Serve the entire dist directory. See [the main guide](../README.md) for the disk build.

Run `node tests/designer-impact.js` for a head-on collision, side impact and repair on each of the 16 models. Check driving and damage with the handling, dynamics, crumple and impact-work tests in the tests folder. Run `node tests/traffic.js` to test the 36 traffic models, `node tests/motors.js --designer --recorded` for road audio, and `node tests/flight-sound.js --recorded` for the aircraft.

# Sundrive audio

Field recordings and sound design samples are layered with synthesis. Related cars and aircraft share material. The game uses excerpts mixed to mono, filtered, normalized, looped where applicable and encoded as logarithmic PCM.

All 54 sound sources are [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The table identifies authors and the upstream pages. See [the production manifest](../tools/audio-sources.json) for checksums, source files, in/out points and processing. Freesound excerpts come from their MP3 versions. The game serves only local files.

## Playback

Driving input or the sound button unlocks Web Audio. The mixer stores one engine gain for each vehicle and aircraft plus shared channel settings. **Synth only** stops the sampled layers and clears their decoded buffers. The web build loads local banks on demand and keeps at most seven decoded. The standalone HTML embeds the same banks. Each SFX1 packet holds an ASCII cue directory followed by mono log-companded PCM at 12, 16 or 22.05 kHz.

The firing model handles engine order and crank speed. Recorded RPM regions crossfade with load and revs. Cold and warm starts share starter recordings with different gain and pitch. Fuel exhaustion triggers combustion shutdown. Electric and hybrid drive tones follow the axle. Gearbox, pops, ABS, hydraulics and warnings use synthesized sound design, sometimes layered with recorded transients. Auxiliary power follows the battery of a grounded jet. Aircraft types share recordings within their families. This is an interpreted mix and does not promise a dedicated recording for every model.

## Verification

Run `node tests/sound-banks.js` and `node tests/motors.js --garage --recorded` with `node-web-audio-api` available. Run `node tests/sound-drive.js --recover` with `linkedom`, `@napi-rs/canvas` and `web-audio-engine` to verify on-demand loading, mute, per-vehicle recall and the layer switch against the built web game. Supply a standalone HTML path as an additional argument to exercise embedded playback.

## Source list

| Author | Source | Bank and cue |
| --- | --- | --- |
| Aj_ | [Bird, cricket, frog and mosquito sounds · Cricket 2](https://opengameart.org/content/birdcricketfrog-and-mosquito-sounds) | countryside/crickets |
| Andreabarata | [AUDIO M4 WAV.wav](https://freesound.org/people/Andreabarata/sounds/335345/) | six/m4, six/i6 |
| avrahamy | [Glass Break](https://freesound.org/people/avrahamy/sounds/141563/) | contact/glass |
| Bashar from Skirmish.io (https://skirmish.io/bashar) | [Mild Wind Background Noise](https://opengameart.org/content/mild-wind-background-noise) | countryside/wind |
| bojan_t95 | [Diesel car engine](https://freesound.org/people/bojan_t95/sounds/507014/) | diesel/idle |
| C-V | [Jet Engine Start Cart.wav](https://freesound.org/people/C-V/sounds/704945/) | jet/spin, jet/idle, jet/reverse, jet/apu |
| chlund | [Diesel engine starting revving and stopping](https://freesound.org/people/chlund/sounds/500193/) | diesel/high, diesel/shutdown |
| claytonkb | [Electric Vehicle - EV Chord Dark V8 Rumble](https://freesound.org/people/claytonkb/sounds/794221/) | electric/avas |
| craigsmith | [G03-09-Light Plane Cessna Idles.wav](https://freesound.org/people/craigsmith/sounds/437757/) | prop/idle |
| craigsmith | [G37-07-Ford V-8 Horn.wav](https://freesound.org/people/craigsmith/sounds/438612/) | contact/horn |
| Daveshu88 | [Airplane inside ambient- cessna 414. condenser .mp3](https://freesound.org/people/Daveshu88/sounds/325845/) | prop/cabin |
| Dienamyte | [Car engine starting.wav](https://freesound.org/people/Dienamyte/sounds/548468/) | compact/start |
| Dokuta_Gerovv | [car_engine_mini_cooper_1976.wav](https://freesound.org/people/Dokuta_Gerovv/sounds/686742/) | compact/mini |
| drewkelly | [DR0000_0029.mp3](https://freesound.org/people/drewkelly/sounds/127095/) | prop/takeoff |
| editboy23 | [Import car revs on Chassis Dyno with Turbo.wav](https://freesound.org/people/editboy23/sounds/496171/) | contact/gate, six/supra, six/high |
| fredless | [audiwhistle.mp3](https://freesound.org/people/fredless/sounds/181165/) | contact/turbo |
| GiocoSound | [SFX_Car_Engine_Outside_Start.wav](https://freesound.org/people/GiocoSound/sounds/401558/) | diesel/start |
| gladkiy | [idle_mitsubishi_lancer_exhaust_rear_side.wav](https://freesound.org/people/gladkiy/sounds/332387/) | compact/lancer |
| Henaway | [Big Block V8 Rev.mp3](https://freesound.org/people/Henaway/sounds/127980/) | eight/ford |
| Henaway | [Big Block V8 Rev 2.mp3](https://freesound.org/people/Henaway/sounds/127981/) | eight/muscle |
| highflyer500 | [King Air 350 Takeoff](https://freesound.org/people/highflyer500/sounds/502670/) | prop/turbine |
| HootOwl | [Lockheed Electra turboprop flyover](https://freesound.org/people/HootOwl/sounds/464893/) | flyby/kilo |
| jasinski, edited by qubodup | [Beach Ocean Waves](https://opengameart.org/content/beach-ocean-waves) | coast/break |
| joanfelipsound | [engine start BMW 320 VG91.wav](https://freesound.org/people/joanfelipsound/sounds/57939/) | six/start, six/sedan, contact/shutdown |
| jtvdb | [Ferrari_motor_idle](https://freesound.org/people/jtvdb/sounds/857147/) | super/ferrari |
| Kinoton | [Car, BMW M6, Start, Idle, Accelerate](https://freesound.org/people/Kinoton/sounds/478597/) | eight/start, eight/m6 |
| kyles | [engine idle van diesel exhaust CBC microwave truck side4 nearby.flac](https://freesound.org/people/kyles/sounds/453995/) | diesel/van |
| kyles | [truck big diesel engine work up a hill sustained rev and pass by2.flac](https://freesound.org/people/kyles/sounds/637914/) | diesel/mid |
| looneybits | [Car Blinker SFX](https://opengameart.org/content/car-blinker-sfx) | contact/blinker |
| magnuswaker | [Car Crash (with Glass)](https://freesound.org/people/magnuswaker/sounds/592388/) | contact/crush |
| marcelweiss | [S63 AMG V8 Engine Revs](https://freesound.org/people/marcelweiss/sounds/505321/) | eight/merc, eight/high |
| Marschal | [Single-Engine Turboprop KODIAK 100 inside cabin during  flight .mp3](https://freesound.org/people/Marschal/sounds/696392/) | prop/kodiak |
| mmplisskin | [Porsche.MP3](https://freesound.org/people/mmplisskin/sounds/90404/) | six/flat, six/boxer |
| modusmogulus | [Airplane Propeller Loop](https://freesound.org/people/modusmogulus/sounds/789390/) | prop/blade |
| myeclecticself | [Car Engine: Maserati GranTurismo Switch to Sport Mode and Launch](https://freesound.org/people/myeclecticself/sounds/585215/) | super/trident, super/sport |
| nickpursehouse | [Traffic medium city dry road xy 90 degrees recording.wav](https://freesound.org/people/nickpursehouse/sounds/110310/) | city/avenue |
| Noizemaker | [NZP BMW 1150GS switches.wav](https://freesound.org/people/Noizemaker/sounds/23220/) | contact/switch, contact/click |
| Pack489 | [Fokker 50 Turboprop Aircraft Descent Landing and Pilot PA Announcement.mp3](https://freesound.org/people/Pack489/sounds/457132/) | prop/twin |
| pauliuw | [Forest bird sounds](https://opengameart.org/content/forest-bird-sounds) | countryside/birds |
| Peludo | [Water Splash and sand footsteps · sand](https://opengameart.org/content/water-splash-and-sand-footsteps) | surface/sand |
| Peludo | [Water Splash and sand footsteps · splash](https://opengameart.org/content/water-splash-and-sand-footsteps) | surface/spray |
| PritzProductions | [Ferrari 360 Spider - engine sound](https://freesound.org/people/PritzProductions/sounds/241083/) | super/start, super/f360, super/high |
| qubodup | [Clank Car Crash Collision](https://freesound.org/people/qubodup/sounds/151624/) | contact/metal |
| qubodup | [Jet Turbine Noise.flac](https://freesound.org/people/qubodup/sounds/205581/) | jet/power |
| RandomMind | [Sea and river wave sounds · Vistula](https://opengameart.org/content/sea-and-river-wave-sounds) | countryside/ripples |
| Robo9418 | [2019 Porsche Cayenne Slowly Revving](https://freesound.org/people/Robo9418/sounds/840305/) | contact/traffic, eight/mid |
| Robo9418 | [Porsche Cayenne Idling](https://freesound.org/people/Robo9418/sounds/840317/) | eight/cayenne |
| tferrino | [electric car - bmw i3 - driving - M+S 48k24b.WAV](https://freesound.org/people/tferrino/sounds/405285/) | contact/road, electric/i3 |
| TheLittleCrow | [Car Engine Contact Recording-Mini Cooper S 2019_Gear Shift.wav](https://freesound.org/people/TheLittleCrow/sounds/669623/) | compact/rev, compact/high |
| TinyWorlds | [Storm & Siren · filtered storm tail](https://opengameart.org/content/storm-siren) | weather/rumble |
| TinyWorlds | [Different steps · Gravel and leaves](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) | surface/gravel, surface/grass |
| TyberiusGames | [Waterflow Sound](https://opengameart.org/content/waterflow-sound) | countryside/falls |
| ulose2piranha | [WRX - Exhaust sounds](https://freesound.org/people/ulose2piranha/sounds/273334/) | compact/wrx, compact/sport |
| XeonFolf | [AMB Rain Loop 1](https://opengameart.org/content/amb-rain-loop-1) | weather/drops |

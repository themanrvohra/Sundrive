# Sundrive audio

Field recordings and sound design samples are layered with synthesis. Related cars and aircraft share material. The game uses excerpts mixed to mono, filtered, normalized, looped where applicable and encoded as logarithmic PCM.

All 97 sound sources are [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The table identifies authors and the upstream pages. See [the production manifest](../tools/audio-sources.json) for checksums, source files, in/out points and processing. Freesound excerpts come from their MP3 versions. The game serves only local files.

## Playback

Press M or use the speaker control to unmute. Web Audio needs a gesture. Individual cars and aircraft keep their own engine gain. A shared mixer controls rain, wind, impacts, exhaust, road noise, cockpit mechanisms and other channel groups. Synth only releases the sampled layers.

97 CC0 recordings supply 121 cues in 15 local banks. The decoded cache targets seven banks and a 2.2 MB source payload budget. The live voice count, decoded floats and other nodes add memory. Family recordings supplement individual engine profiles. In particular, the MAX uses 737 family recordings and the DC-10 uses an MD-11 recording.

## Verification

Install `node-web-audio-api` for the offline graph checks. Run `node tests/sound-banks.js`, `node tests/motors.js --garage --recorded` and `node tests/flight-sound.js --recorded` from the repository root. Set `SAMPLES` to an existing directory for 44.1 kHz mono float output from the last two commands. Use `node tests/sound-drive.js` for browser controls with linkedom, @napi-rs/canvas and web-audio-engine installed.

## Sources

| Author | Recording | Bank and cue |
| --- | --- | --- |
| 13FPanska_Sychra_Petr | [bus_engine_start_inside.wav](https://freesound.org/people/13FPanska_Sychra_Petr/sounds/379386/) | diesel/transit |
| Aj_ | [Bird, cricket, frog and mosquito sounds · Cricket 2](https://opengameart.org/content/birdcricketfrog-and-mosquito-sounds) | countryside/crickets |
| AlexanderChe | [car, engine, start and stop, Chevrolet Lacetti 1.4](https://freesound.org/people/AlexanderChe/sounds/362944/) | compact/budget |
| Andreabarata | [AUDIO M4 WAV.wav](https://freesound.org/people/Andreabarata/sounds/335345/) | six/m4, six/i6 |
| audible-edge | [AE0091 Volvo 740 GLE handbrake turn 02.flac](https://freesound.org/people/audible-edge/sounds/76805/) | contact/braking |
| audible-edge | [Nissan Maxima burnout (04-25-2009).wav](https://freesound.org/people/audible-edge/sounds/71740/) | contact/burnout |
| avrahamy | [Glass Break](https://freesound.org/people/avrahamy/sounds/141563/) | contact/glass |
| Bashar from Skirmish.io (https://skirmish.io/bashar) | [Mild Wind Background Noise](https://opengameart.org/content/mild-wind-background-noise) | countryside/wind |
| bojan_t95 | [Diesel car engine](https://freesound.org/people/bojan_t95/sounds/507014/) | diesel/idle |
| C-V | [Jet Engine Start Cart.wav](https://freesound.org/people/C-V/sounds/704945/) | jet/spin, jet/idle, jet/reverse, jet/apu |
| C-V | [Closing Wing Vortices.wav](https://freesound.org/people/C-V/sounds/647511/) | jet/wake |
| cheesepuff | [Lambo idle and rev.mp3](https://freesound.org/people/cheesepuff/sounds/112075/) | super/lp670 |
| cheesepuff | [lambo rev.mp3](https://freesound.org/people/cheesepuff/sounds/112076/) | super/v12 |
| chlund | [Diesel engine starting revving and stopping](https://freesound.org/people/chlund/sounds/500193/) | diesel/high, diesel/shutdown |
| claytonkb | [Electric Vehicle - EV Chord Dark V8 Rumble](https://freesound.org/people/claytonkb/sounds/794221/) | electric/avas |
| craigsmith | [G03-09-Light Plane Cessna Idles.wav](https://freesound.org/people/craigsmith/sounds/437757/) | prop/idle |
| craigsmith | [G37-07-Ford V-8 Horn.wav](https://freesound.org/people/craigsmith/sounds/438612/) | contact/horn |
| craigsmith | [R02-39-Airplane Taxi In.wav](https://freesound.org/people/craigsmith/sounds/479506/) | jet/turbofan |
| Daveshu88 | [Airplane inside ambient- cessna 414. condenser .mp3](https://freesound.org/people/Daveshu88/sounds/325845/) | prop/cabin |
| devy32 | [PlanecabininteriorAirbus320.wav](https://freesound.org/people/devy32/sounds/459372/) | jet/shortCabin |
| Dienamyte | [Car engine starting.wav](https://freesound.org/people/Dienamyte/sounds/548468/) | compact/start |
| Dokuta_Gerovv | [car_engine_mini_cooper_1976.wav](https://freesound.org/people/Dokuta_Gerovv/sounds/686742/) | compact/mini |
| drewkelly | [DR0000_0029.mp3](https://freesound.org/people/drewkelly/sounds/127095/) | prop/takeoff |
| Drummered64 | [881_(2010) Aerologic (DHL)_Boeing 777-FZN_D-AALF_LEJ26L_06-03-2021.wav](https://freesound.org/people/Drummered64/sounds/562206/) | jet/departure |
| editboy23 | [Import car revs on Chassis Dyno with Turbo.wav](https://freesound.org/people/editboy23/sounds/496171/) | contact/gate, six/supra, six/high |
| EduFigueres | [Plane taking off (Scoot airlines, Boeing 787-900, Singapore-Melbourne)](https://freesound.org/people/EduFigueres/sounds/454669/) | jet/wideCabin |
| Eelke | [nissan-leaf](https://freesound.org/people/Eelke/sounds/170421/) | electric/leaf |
| ElevatorFan2020 | [Takeoff – Cabin Ambience](https://freesound.org/people/ElevatorFan2020/sounds/845957/) | jet/cabinThrust |
| evsecrets | [Electric car start-up and drive away](https://freesound.org/people/evsecrets/sounds/324119/) | electric/peugeot |
| EwanPenman11 | [Ferrari start up and drive off.WAV](https://freesound.org/people/EwanPenman11/sounds/659560/) | super/ignition |
| flood-mix | [Embraer 175: Take off and climb (more engine)](https://freesound.org/people/flood-mix/sounds/504723/) | jet/spooling |
| florianreichelt | [Sound of a Lamborghini Engine Start up and Kick Down](https://freesound.org/people/florianreichelt/sounds/457559/) | super/v12mid |
| ForgeProductions | [Commercial Jet Takeoff Exterior](https://freesound.org/people/ForgeProductions/sounds/868153/) | jet/airbus |
| fredless | [audiwhistle.mp3](https://freesound.org/people/fredless/sounds/181165/) | contact/turbo |
| GiocoSound | [SFX_Car_Engine_Outside_Start.wav](https://freesound.org/people/GiocoSound/sounds/401558/) | diesel/start |
| gladkiy | [idle_mitsubishi_lancer_exhaust_rear_side.wav](https://freesound.org/people/gladkiy/sounds/332387/) | compact/lancer |
| greatsoundstube | [gear select.wav](https://freesound.org/people/greatsoundstube/sounds/629324/) | contact/select |
| Guran89 | [Engine start](https://freesound.org/people/Guran89/sounds/459367/) | compact/volvo |
| Henaway | [Big Block V8 Rev.mp3](https://freesound.org/people/Henaway/sounds/127980/) | eight/ford |
| Henaway | [Big Block V8 Rev 2.mp3](https://freesound.org/people/Henaway/sounds/127981/) | eight/muscle |
| highflyer500 | [King Air 350 Takeoff](https://freesound.org/people/highflyer500/sounds/502670/) | prop/turbine |
| HootOwl | [Lockheed Electra turboprop flyover](https://freesound.org/people/HootOwl/sounds/464893/) | flyby/kilo |
| Hoscalegeek | [Boeing 777 200 plane flying by at 300 m](https://freesound.org/people/Hoscalegeek/sounds/315661/) | flyby/jetPass |
| jasinski, edited by qubodup | [Beach Ocean Waves](https://opengameart.org/content/beach-ocean-waves) | coast/break |
| joanfelipsound | [engine start BMW 320 VG91.wav](https://freesound.org/people/joanfelipsound/sounds/57939/) | six/start, six/sedan, contact/shutdown |
| jtvdb | [Ferrari_motor_idle](https://freesound.org/people/jtvdb/sounds/857147/) | super/ferrari |
| KieranKeegan | [Plane taxing](https://freesound.org/people/KieranKeegan/sounds/436056/) | jet/roll |
| Kinoton | [Car, BMW M6, Start, Idle, Accelerate](https://freesound.org/people/Kinoton/sounds/478597/) | eight/start, eight/m6 |
| kyles | [engine idle van diesel exhaust CBC microwave truck side4 nearby.flac](https://freesound.org/people/kyles/sounds/453995/) | diesel/van |
| kyles | [truck big diesel engine work up a hill sustained rev and pass by2.flac](https://freesound.org/people/kyles/sounds/637914/) | diesel/mid |
| kyles | [auto performance corvette ext top open shift into gear, start, idle, rev from engine.flac](https://freesound.org/people/kyles/sounds/637184/) | eight/vette, eight/usStart |
| kyles | [delivery truck engine start close and idle.flac](https://freesound.org/people/kyles/sounds/455736/) | diesel/truck, diesel/cargo |
| kyles | [auto car or van stop brake skid gravel short.flac](https://freesound.org/people/kyles/sounds/637161/) | contact/gravelStop |
| lmbubec | [Ford Mustang Engine (1985).wav](https://freesound.org/people/lmbubec/sounds/119449/) | eight/pony |
| lmbubec | [17_1985_Ford_Mustang_Horn.wav](https://freesound.org/people/lmbubec/sounds/118807/) | contact/american |
| looneybits | [Car Blinker SFX](https://opengameart.org/content/car-blinker-sfx) | contact/blinker |
| magnuswaker | [Car Crash (with Glass)](https://freesound.org/people/magnuswaker/sounds/592388/) | contact/crush |
| marcelweiss | [S63 AMG V8 Engine Revs](https://freesound.org/people/marcelweiss/sounds/505321/) | eight/merc, eight/high |
| Marschal | [Single-Engine Turboprop KODIAK 100 inside cabin during  flight .mp3](https://freesound.org/people/Marschal/sounds/696392/) | prop/kodiak |
| Marschal | [In the cabin of an Airbus A350-900 landing flaps are adjusted during the approach for landing](https://freesound.org/people/Marschal/sounds/787790/) | jet/flaps |
| martian | [car park skiding corner.wav](https://freesound.org/people/martian/sounds/178889/) | contact/slide |
| mmplisskin | [Porsche.MP3](https://freesound.org/people/mmplisskin/sounds/90404/) | six/flat, six/boxer |
| modusmogulus | [Airplane Propeller Loop](https://freesound.org/people/modusmogulus/sounds/789390/) | prop/blade |
| myeclecticself | [Car Engine: Maserati GranTurismo Switch to Sport Mode and Launch](https://freesound.org/people/myeclecticself/sounds/585215/) | super/trident, super/sport |
| neilraouf | [Airbus A320 Ambience during flight (48/24)](https://freesound.org/people/neilraouf/sounds/479266/) | jet/a320Cabin |
| nickpursehouse | [Traffic medium city dry road xy 90 degrees recording.wav](https://freesound.org/people/nickpursehouse/sounds/110310/) | city/avenue |
| Noizemaker | [NZP BMW 1150GS switches.wav](https://freesound.org/people/Noizemaker/sounds/23220/) | contact/switch, contact/click |
| NomadApe | [Wind through trees (loop)](https://freesound.org/people/NomadApe/sounds/444921/) | countryside/canopy |
| P%C3%B3l | [S011_Gear_Change_Mono.wav](https://freesound.org/people/P%C3%B3l/sounds/385936/) | contact/shift |
| Pack489 | [Fokker 50 Turboprop Aircraft Descent Landing and Pilot PA Announcement.mp3](https://freesound.org/people/Pack489/sounds/457132/) | prop/twin |
| papedo | [A319 takeoff airport ambience.wav](https://freesound.org/people/papedo/sounds/478217/) | jet/regional |
| pauliuw | [Forest bird sounds](https://opengameart.org/content/forest-bird-sounds) | countryside/birds |
| Peludo | [Water Splash and sand footsteps · sand](https://opengameart.org/content/water-splash-and-sand-footsteps) | surface/sand |
| Peludo | [Water Splash and sand footsteps · splash](https://opengameart.org/content/water-splash-and-sand-footsteps) | surface/spray |
| PritzProductions | [Ferrari 360 Spider - engine sound](https://freesound.org/people/PritzProductions/sounds/241083/) | super/start, super/f360, super/high |
| qubodup | [Clank Car Crash Collision](https://freesound.org/people/qubodup/sounds/151624/) | contact/metal |
| qubodup | [Jet Turbine Noise.flac](https://freesound.org/people/qubodup/sounds/205581/) | jet/power |
| RandomMind | [Sea and river wave sounds · Vistula](https://opengameart.org/content/sea-and-river-wave-sounds) | countryside/ripples |
| Robo9418 | [2019 Porsche Cayenne Slowly Revving](https://freesound.org/people/Robo9418/sounds/840305/) | contact/traffic, eight/mid |
| Robo9418 | [Porsche Cayenne Idling](https://freesound.org/people/Robo9418/sounds/840317/) | eight/cayenne |
| rozhkovkirill | [aircraft boeing 767-300, parking on the strip, parked, dubai.WAV](https://freesound.org/people/rozhkovkirill/sounds/616369/) | jet/groundHum |
| Sam-Mortley | [electric car](https://freesound.org/people/Sam-Mortley/sounds/807728/) | electric/pedestrian |
| Shamrock132 | [chime.wav](https://freesound.org/people/Shamrock132/sounds/245851/) | jet/chime |
| Sonicwave32 | [Boeing 777F takeoff.wav](https://freesound.org/people/Sonicwave32/sounds/465060/) | jet/ge90 |
| Sonicwave32 | [Antonov An-124 takeoff.wav](https://freesound.org/people/Sonicwave32/sounds/648575/) | jet/quad |
| Sonicwave32 | [Airbus A330 takeoff.wav](https://freesound.org/people/Sonicwave32/sounds/436511/) | jet/wide |
| Sonicwave32 | [MD-11 takeoff.wav](https://freesound.org/people/Sonicwave32/sounds/435455/) | jet/trifan, jet/tripower |
| SoundsLikeYukon | [Air North 737 take-off](https://freesound.org/people/SoundsLikeYukon/sounds/732866/) | jet/boeing |
| SoundsLikeYukon | [Air North 737 touchdown - interior](https://freesound.org/people/SoundsLikeYukon/sounds/796060/) | jet/reverser |
| tferrino | [electric car - bmw i3 - driving - M+S 48k24b.WAV](https://freesound.org/people/tferrino/sounds/405285/) | contact/road, electric/i3 |
| TheLittleCrow | [Car Engine Contact Recording-Mini Cooper S 2019_Gear Shift.wav](https://freesound.org/people/TheLittleCrow/sounds/669623/) | compact/rev, compact/high |
| TinyWorlds | [Storm & Siren · filtered storm tail](https://opengameart.org/content/storm-siren) | weather/rumble |
| TinyWorlds | [Different steps · Gravel and leaves](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) | surface/gravel, surface/grass |
| TyberiusGames | [Waterflow Sound](https://opengameart.org/content/waterflow-sound) | countryside/falls |
| ulose2piranha | [WRX - Exhaust sounds](https://freesound.org/people/ulose2piranha/sounds/273334/) | compact/wrx, compact/sport |
| wshintani | [airplane landing](https://freesound.org/people/wshintani/sounds/166205/) | flyby/arrival |
| XeonFolf | [AMB Rain Loop 1](https://opengameart.org/content/amb-rain-loop-1) | weather/drops |

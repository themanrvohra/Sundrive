# SunDrive vehicle performance

Select a car in **Garage → Cars** or **Garage → Designer** to see the 0–60 mph time and top speed below its name. These are stock targets. The garage also shows the game's power and mass, which can differ from the selected reference vehicle.

- **Reference** uses published 0–60 mph data and speed limits. These can include manufacturer claims, instrumented tests, editorial estimates or published simulations. Model years, tire packages, gearing, rollout and electronic limiters vary. Treat small differences between cars cautiously.
- **Est.** uses a published 0–100 km/h or 0–62 mph time. The game multiplies by 0.9656 and rounds to one decimal for an approximate 0–60 mph target. The speed conversion uses 1 mph = 1.609344 km/h.
- **Game tune** marks a fictional build, proxy or an unverified figure. A linked source may cover only a base model, engine output or one of the two numbers.

The two Tesla Roadsters show the original concept reference. With enough pressure, full throttle from rest activates the game's fictional **0.6-second launch**. The classic Fiat 500 F cannot reach 60 mph. The original 2024 Yangwang U9 uses BYD's launch specification, separate from later record-setting versions.

## Reproduce the test

Run `node tests/performance.js` at the repository root. The test steps the actual driving solver at 120 Hz with **Balanced** physics, **Street** handling, automatic transmission and a stock setup. It simulates a straight, level, dry road without obstacles or wind by resetting the road position each step. It checks 167 launches, including both boosted Roadsters, within 0.12 seconds of target. A separate run from rest checks that all 168 builds reach their listed top speeds to the nearest mph within 110 seconds. This tests the speed limits and launch tuning in controlled conditions. Realistic and Simulation modes use a different tire model. Wear, grades, rain, shifts, modifications and collisions can change the result.

`src/specs.js` supplies each model's speed cap, drive force and low-speed longitudinal grip factor. The limiter reduces applied torque near top speed. Automatic downshift hysteresis keeps low-power vehicles from repeatedly shifting between the same two gears. Run `node tests/performance.js --fit` to recompute the last two columns of the tuning table after changing the underlying physics.

## Designer · 16 builds

| Vehicle | 0–60 mph (s) | Top (mph) | Basis | Configuration | Sources |
| --- | ---: | ---: | --- | --- | --- |
| Audi Nuvolari | 4 | 155 | Reference | 2003 concept, published targets | [ultimatecarpage.com](https://www.ultimatecarpage.com/spec/1624/Audi-Nuvolari-Quattro-Concept.html) |
| BMW X7 M60i | 4.5 | 155 | Reference | M60i, 250 km/h configuration | [bmwusa.com](https://www.bmwusa.com/content/bmw/marketUS/bmwusa_com/en_US/vehicles/m-series/x7-m60i/bmw-x7-m60i.html) · [press.bmwgroup.com](https://www.press.bmwgroup.com/global/article/attachment/T0378353EN/555266#page=2) |
| Bugatti Chiron | 2.4 | 261 | Reference | Original Chiron | [caranddriver.com](https://www.caranddriver.com/news/a35105452/bugatti-chiron-tested-quickest-car-ever/) |
| Ford F-150 Raptor | 5.2 | 114 | Reference | V6, 37-inch tires | [caranddriver.com](https://www.caranddriver.com/reviews/a40059355/2021-ford-f-150-raptor-37-performance-package-by-the-numbers/) |
| Ford Mustang RTR Spec 3 | 3.8 | 163 | Game tune | 2019 Spec 3, game estimate based on 700 hp configuration | [rtrvehicles.com](https://www.rtrvehicles.com/blogs/news/2019-ford-mustang-rtr-offers-700-horsepower-adjustable-suspension) |
| Koenigsegg Jesko Absolut | 2.3 | 310 | Game tune | Jesko Absolut with simulated speed cap, no verified top speed | [fastestlaps.com](https://fastestlaps.com/models/koenigsegg-jesko-absolut) · [koenigsegg.com](https://www.koenigsegg.com/model/jesko-absolut) |
| Lamborghini Centenario | 2.8 | 217 | Reference | V12 coupe | [autoweek.com](https://www.autoweek.com/news/sports-cars/a1851406/watch-770-hp-lamborghini-centenario-test-nardo-technical-center/) |
| Lamborghini Urus Performante | 3 | 190 | Reference | 2023 Performante | [caranddriver.com](https://www.caranddriver.com/reviews/a43720085/2023-lamborghini-urus-performante-by-the-numbers/) |
| Lincoln Navigator | 5.3 | 124 | Reference | 2022 4×4 as reference | [caranddriver.com](https://www.caranddriver.com/lincoln/navigator-2023) |
| Lucid Air Sapphire | 1.89 | 205 | Reference | 2024 Sapphire, manufacturer claim | [lucidmotors.com](https://lucidmotors.com/media/document/lucid-air-sapphire-technical-specs-2024.pdf#page=1) |
| McLaren P1 | 2.6 | 217 | Reference | P1 hybrid, McLaren Chicago sprint and manufacturer limiter | [mclarenchicago.com](https://www.mclarenchicago.com/mclaren-guide/mclaren-p1) · [mclaren.com](https://www.mclaren.com/cars/gl_en/ultimate-models/mclaren-p1) |
| Mercedes-Maybach S-Class | 4.3 | 130 | Reference | US S 680, manufacturer estimate | [media.mbusa.com](https://media.mbusa.com/news/the-new-mercedes-maybach-s-class-true-class-runs-deep) |
| Rolls-Royce Ghost | 4.6 | 155 | Reference | 2021 AWD, manufacturer claim | [press.bmwgroup.com](https://www.press.bmwgroup.com/czech/article/attachment/T0315726CS/459264#page=16) |
| Scania Touring | 32 | 62 | Game tune | Touring coach, game estimate and 100 km/h governor | [scania.com](https://www.scania.com/group/en/home/products-and-services/buses-and-coaches/travel-operations/touring.html) |
| Tesla Roadster | 1.9 | 250 | Reference | Original concept target of 250+ mph. Boosted time is fictional. | [tesla.com](https://www.tesla.com/es_pr/roadster) |
| Yangwang U9 | 2.3 | 192 | Est. | Original 2024 U9, 2.36 s to 100 km/h | [byd.com](https://www.byd.com/us/news-list/YANGWANG-Launched-the-U9-Priced-at-1-68-Million-RMB) |

## Cars · 152 builds

| Vehicle | 0–60 mph (s) | Top (mph) | Basis | Configuration | Sources |
| --- | ---: | ---: | --- | --- | --- |
| Aston Martin DB10 | 4.2 | 193 | Est. | Movie prototype, 4.3 s to 100 km/h | [en.wikipedia.org](https://en.wikipedia.org/wiki/Aston_Martin_DB10) |
| Aston Martin DB11 | 3.6 | 200 | Reference | 2017 V12 | [caranddriver.com](https://www.caranddriver.com/reviews/a15088424/2017-aston-martin-db11-test-review/) |
| Audi A8 | 3.9 | 131 | Reference | A8L 4.0T, 2013 road test | [caranddriver.com](https://www.caranddriver.com/reviews/a15115944/2013-audi-a8l-40t-test-review/) |
| Audi e-tron | 5.3 | 125 | Reference | 2019 quattro | [caranddriver.com](https://www.caranddriver.com/reviews/a27534631/2019-audi-e-tron-by-the-numbers/) |
| Audi Q3 Sportback | 6.3 | 145 | Est. | 45 TFSI Sportback quattro 230 PS · 0–100 km/h in 6.5 s | [uploads.audi-mediacenter.com](https://uploads.audi-mediacenter.com/system/production/uploaded_files/15495/file/5099d23ee98438129664204b0181bbc953b87a35/en_Press_Information_Audi_Q3_Sportback.pdf?1568125296=&disposition=attachment#page=13) |
| Audi Q7 Quattro | 5.5 | 128 | Reference | 2017 3.0T | [caranddriver.com](https://www.caranddriver.com/reviews/a15102509/2017-audi-q7-30t-instrumented-test-review/) |
| Audi Quattro | 6.7 | 137 | Reference | 1980, published simulation | [automobile-catalog.com](https://www.automobile-catalog.com/make/audi/quattro/quattro/1980.html) |
| Audi Quattro Rally | 3 | 137 | Est. | Sport Quattro S1, approximate rally gearing · 0–100 km/h in 3.1 s | [ableitet.no](https://www.ableitet.no/audi-sport-quattro-s1/) |
| Audi R8 LMS GT3 | 3.2 | 199 | Game tune | LMS GT3 track configuration, 320 km/h reference, gearing varies | [lapmeta.com](https://lapmeta.com/en/model/1649) |
| Audi RS5 Coupé | 4.4 | 178 | Reference | 2013 V8, Car and Driver test | [caranddriver.com](https://www.caranddriver.com/reviews/a15118696/2013-audi-rs5-road-test-review/) |
| Bentley Continental GTC | 4.4 | 195 | Reference | 2012 W12 convertible | [autocatalogarchive.com](https://autocatalogarchive.com/wp-content/uploads/2016/07/Bentley-Continental-GT-GTC-W12-2012.pdf#page=56) · [caranddriver.com](https://www.caranddriver.com/reviews/a15122998/2012-bentley-continental-gtc-convertible-review/) |
| BMW i8 Roadster | 4.2 | 155 | Reference | 2019 Roadster | [press.bmwgroup.com](https://www.press.bmwgroup.com/usa/article/detail/T0276421EN_US/the-first-ever-2019-bmw-i8-roadster-and-new-2019-bmw-i8-coupe?language=en_US) |
| BMW M1 Procar | 4.3 | 193 | Est. | 470 hp Procar · 0–62 mph in 4.5 s | [hagerty.co.uk](https://www.hagerty.co.uk/articles/how-the-bmw-m1-procar-championship-was-dreamed-up-over-beer-and-whisky/) |
| BMW M2 | 3.9 | 155 | Reference | 2023 automatic, standard limiter | [press.bmwgroup.com](https://www.press.bmwgroup.com/usa/article/attachment/T0404581EN_US/568106#page=5) |
| BMW M3 | 3.4 | 155 | Reference | 2025 Competition xDrive | [kbb.com](https://www.kbb.com/bmw/m3/2025/competition-xdrive/) |
| BMW M3 E36 | 5.3 | 155 | Est. | European 3.2 coupe, 321 PS · 0–100 km/h in 5.5 s | [bmwgroup-classic.com](https://www.bmwgroup-classic.com/en/models/bmw-classics/product-description-page.ad-1518-1.bmw-m3-coupe-e36-321-hp.html) · [bind.lt](https://bind.lt/en/technical-specifications/bmw/m3-2/e36/coupe-2-doors/3-2-mt-321-hp) |
| BMW M4 Competition | 3.6 | 155 | Reference | 2021 Competition RWD, standard limiter | [caranddriver.com](https://www.caranddriver.com/reviews/a35799625/2021-bmw-m4-competition-drive/) |
| BMW M4 Competition Club | 3.2 | 170 | Game tune | Fictional SunDrive upgrade. See base model. | [caranddriver.com](https://www.caranddriver.com/reviews/a35799625/2021-bmw-m4-competition-drive/) |
| BMW M5 | 3.1 | 155 | Reference | 2019 Competition | [bimmeramerica.com](https://bimmeramerica.com/news/2018/5/10/bmw-unveils-the-most-powerful-m5-super-sedan-ever) |
| BMW M8 Competition | 2.5 | 189 | Reference | 2020 coupe with raised limiter | [caranddriver.com](https://www.caranddriver.com/reviews/a33237440/2020-bmw-m8-competition-by-the-numbers/) |
| BMW X5 M Competition | 3.7 | 155 | Reference | Competition, standard limiter | [press.bmwgroup.com](https://www.press.bmwgroup.com/usa/article/attachment/T0301383EN_US/439125#page=2) |
| Bugatti Bolide | 2.2 | 236 | Reference | Low-downforce setting | [backoffice.rmsothebys.com](https://backoffice.rmsothebys.com/auctions/mi26/lots/r0076-2024-bugatti-bolide/) · [newsroom.bugatti.com](https://newsroom.bugatti.com/en/press-releases/redefining-the-performance-experience-with-the-bugatti-bolide-1) |
| Bugatti Chiron | 2.4 | 261 | Reference | Original Chiron | [caranddriver.com](https://www.caranddriver.com/news/a35105452/bugatti-chiron-tested-quickest-car-ever/) |
| Bugatti Veyron 16.4 | 2.4 | 253 | Est. | Standard 16.4, 407 km/h · 0–100 km/h in 2.5 s | [newsroom.bugatti.com](https://newsroom.bugatti.com/en/press-releases/the-birth-of-a-legend) |
| Buick Riviera | 7.1 | 117 | Reference | 1965, published simulation | [automobile-catalog.com](https://www.automobile-catalog.com/make/buick/riviera_1gen/riviera_1gen/1965.html) |
| Cadillac CT5 | 4.6 | 168 | Game tune | 2020 Premium Luxury 3.0T RWD, simulated figures without limiter | [automobile-catalog.com](https://www.automobile-catalog.com/make/cadillac/ct5/ct5_sedan/2020.html) |
| Cadillac CTS | 6 | 144 | Reference | 2014 3.6 V6 | [caranddriver.com](https://www.caranddriver.com/reviews/a15111161/2014-cadillac-cts-36l-v-6-sedan-test-review/) |
| Cadillac Escalade EXT | 6.5 | 108 | Reference | 2007 EXT, FastestLaps acceleration and KBB maximum | [fastestlaps.com](https://fastestlaps.com/models/cadillac-escalade-ext) · [kbb.com](https://www.kbb.com/cadillac/escalade-ext/2007/sport-utility-pickup-4d-5-1-4-ft/) |
| Cadillac Escalade Platinum | 5.6 | 113 | Reference | 2015 6.2 eight-speed | [caranddriver.com](https://www.caranddriver.com/reviews/a15106464/2015-cadillac-escalade-62l-8-speed-automatic-test-review/) |
| Chevrolet Camaro SS | 3.9 | 165 | Reference | 2016 SS, estimated maximum | [caranddriver.com](https://www.caranddriver.com/reviews/a15106129/2016-chevrolet-camaro-ss-automatic-test-review/) |
| Chevrolet Chevelle SS 396 | 6 | 130 | Game tune | SS 396 L78, approximate 375 hp setup | [motogallery.com](https://motogallery.com/blogs/automotive-resource-guide/1968-1970-chevrolet-chevelle-ss-396) |
| Chevrolet Corvette C6 | 4.3 | 190 | Reference | 2008 LS3 paddle-shift automatic | [zipcorvette.com](https://www.zipcorvette.com/c6/2008/) |
| Chevrolet Corvette Stingray | 2.8 | 184 | Reference | 2020 Stingray Z51 | [caranddriver.com](https://www.caranddriver.com/features/a29798592/10best-2020-chevrolet-corvette/) |
| Chevrolet Silverado SS | 6.3 | 109 | Reference | 2003 Silverado SS | [caranddriver.com](https://www.caranddriver.com/reviews/a15135571/2003-chevrolet-silverado-ss-road-test/) |
| Dacia Duster | 10.4 | 111 | Reference | TCe 125 4×4, published simulation | [automobile-catalog.com](https://www.automobile-catalog.com/car/2018/2607155/dacia_duster_tce_125_4x4.html) |
| Dodge B-Series Custom | 6.2 | 123 | Game tune | 1953 custom V8 conversion, no standard production figures | No verified figures |
| Dodge Challenger Demon | 2.3 | 168 | Reference | 2018 SRT Demon with drag radials, low end of estimated range | [caranddriver.com](https://www.caranddriver.com/reviews/a15091649/2018-dodge-challenger-srt-demon-first-drive-review/) · [roadandtrack.com](https://www.roadandtrack.com/new-cars/a18208762/dodge-demon-top-speed-run/) |
| Dodge Charger R/T 1968 | 4.8 | 156 | Reference | 1968 Hemi, estimated maximum | [caranddriver.com](https://www.caranddriver.com/reviews/a15143000/1968-dodge-charger-hemi-archived-instrumented-test-review/) |
| Ferrari 12Cilindri | 2.7 | 211 | Reference | Coupe, editorial estimate | [caranddriver.com](https://www.caranddriver.com/ferrari/12cilindri) |
| Ferrari 250 GTO | 5.6 | 174 | Reference | 250 GTO, gearing varies | [accelerationtimes.com](https://accelerationtimes.com/models/ferrari-250-gto) |
| Ferrari 488 Pista Spider | 2.7 | 211 | Reference | Pista Spider | [fastestlaps.com](https://fastestlaps.com/models/ferrari-488-pista-spider) |
| Ferrari 812 Superfast | 2.7 | 211 | Reference | Coupe | [caranddriver.com](https://www.caranddriver.com/reviews/a22792556/2018-ferrari-812-superfast-by-the-numbers/) |
| Ferrari Enzo | 3.3 | 218 | Reference | 2003 Enzo | [caranddriver.com](https://www.caranddriver.com/reviews/a71175169/2003-ferrari-enzo-ferrari-archive-test/) · [caranddriver.com](https://www.caranddriver.com/reviews/a15137011/ferrari-enzo-first-drive-review/) |
| Ferrari F40 | 4.2 | 197 | Reference | 1991 US test | [caranddriver.com](https://www.caranddriver.com/reviews/a32983963/tested-1991-ferrari-f40/) |
| Ferrari F430 | 3.5 | 196 | Reference | Hagerty F430 profile | [assets.ctfassets.net](https://assets.ctfassets.net/x8mrk904j4k6/5RCcu0A12HoBT4RoeGhRJ2/441cf339402c5572c6e84e82a42c58d4/2006_Ferrari_F430_2024-11-20.pdf#page=2) |
| Ferrari LaFerrari | 2.5 | 218 | Reference | LaFerrari coupe | [caranddriver.com](https://www.caranddriver.com/reviews/a15107243/ferrari-laferrari-hypercar-tested-review/) |
| Ferrari Roma | 3.1 | 199 | Reference | 2021 coupe | [caranddriver.com](https://www.caranddriver.com/reviews/a34659411/2021-ferrari-roma-us-drive/) |
| Ferrari SF90 XX Stradale | 1.9 | 199 | Reference | XX, editorial estimate | [caranddriver.com](https://www.caranddriver.com/reviews/a45807218/2024-ferrari-sf90-xx-stradale-drive/) |
| Fiat 500 | N/A | 59 | Reference | 500 F, factory maximum 95 km/h, cannot reach 60 mph | [media.stellantis.com](https://www.media.stellantis.com/uk-en/fiat/press/preview-the-new-fiat-500) |
| Fiat Ducato | 15.5 | 98 | Game tune | 150 MultiJet van, in-game sprint and 157 km/h factory reference | [media.stellantis.com](https://www.media.stellantis.com/uploads/em/2014/schede_tecniche/DucatoPersoneConv_CT_ENG.pdf#page=4) |
| Ford Baja Trophy Truck | 4.7 | 142 | Game tune | Game sprint, reference top speed from MacCachren’s trophy truck | [digitaltrends.com](https://www.digitaltrends.com/cars/follow-the-50th-bfgoodrich-tires-score-baja-1000-off-road-race/) |
| Ford Bronco Wildtrak | 6.2 | 100 | Reference | 2021 Wildtrak | [caranddriver.com](https://www.caranddriver.com/reviews/a39937813/2021-ford-bronco-4-door-wildtrak-by-the-numbers/) |
| Ford Expedition | 5.7 | 115 | Reference | 2018 4×4 | [caranddriver.com](https://www.caranddriver.com/reviews/a15076649/2018-ford-expedition-4x4-test-review/) |
| Ford F-150 Raptor | 5.2 | 114 | Reference | V6, 37-inch tires | [caranddriver.com](https://www.caranddriver.com/reviews/a40059355/2021-ford-f-150-raptor-37-performance-package-by-the-numbers/) |
| Ford F-150 SuperCrew | 6.3 | 106 | Reference | 2016 Lariat 5.0 4x4 SuperCrew | [caranddriver.com](https://www.caranddriver.com/reviews/a15103371/2016-ford-f-150-lariat-supercrew-50l-4x4-test-review/) |
| Ford Focus ST | 5.7 | 148 | Reference | 2013 Focus ST 2.0 | [caranddriver.com](https://www.caranddriver.com/reviews/comparison-test/a15115073/2015-volkswagen-gti-vs-2013-ford-focus-st-comparison-test/) |
| Ford Fusion Sport | 6.7 | 126 | Game tune | 2010 Sport 3.5, AWD test as proxy | [caranddriver.com](https://www.caranddriver.com/reviews/a16579625/2010-ford-fusion-sport-awd-instrumented-test/) |
| Ford Mustang Fastback 1967 | 7.3 | 124 | Reference | 1967 390 GT/A, estimated maximum | [caranddriver.com](https://www.caranddriver.com/reviews/a15142852/1967-ford-mustang-gt-automatic-review/) |
| Ford Mustang GT | 5.2 | 149 | Reference | 2005 GT, archived road test | [contour.org](https://www.contour.org/ubbthreads/ubbthreads.php?Number=1120082&ubb=showflat) |
| Ford Mustang Shelby GT500 | 4.1 | 155 | Reference | 2011 GT500, factory limiter | [caranddriver.com](https://www.caranddriver.com/reviews/a15129054/2011-ford-mustang-shelby-gt500-road-test-review/) · [mustangspecs.com](https://www.mustangspecs.com/wp-content/uploads/2020/05/2011-Ford-Shelby-GT500-Supplement.pdf#page=13) |
| Ford Ranger Raptor | 10.2 | 105 | Est. | 2019 2.0 diesel · 0–62 mph in 10.6 s | [motor1.com](https://www.motor1.com/reviews/349950/ford-ranger-raptor-review/) |
| Honda Civic EG6 | 7 | 134 | Est. | 1.6 VTi VTEC · 0–100 km/h in 7.3 s | [fastestlaps.com](https://fastestlaps.com/models/honda-civic-1-6-vti-vtec) |
| Honda Civic Type R EK9 | 6.4 | 146 | Est. | 1997–2000 Type R, unrestricted · 0–62 mph in 6.6 s | [pistonheads.com](https://www.pistonheads.com/features/ph-features-heroes/honda-civic-type-r-ek9--ph-heroes/35148) |
| Honda Integra Type R | 6.3 | 145 | Reference | DC2 | [fastestlaps.com](https://fastestlaps.com/models/honda-integra-type-r) |
| Honda NSX | 5.1 | 169 | Reference | 1991 US NSX | [caranddriver.com](https://www.caranddriver.com/reviews/comparison-test/a28930414/2019-honda-civic-type-r-vs-1991-acura-nsx/) |
| Hyundai i30 FD | 10.2 | 127 | Est. | FD 2.0 143 hp hatchback · 0–100 km/h in 10.6 s | [assets.adac.de](https://assets.adac.de/image/upload/Autodatenbank/GWInfo/gw0293-hyundai-i30-2007-2012-bericht.pdf#page=3) · [auto-data.net](https://www.auto-data.net/en/compare?carId1=13724&carId2=&carId3=) |
| Hyundai Kona Electric | 7.3 | 104 | Est. | 150 kW Kona, 7.6 s to 100 km/h | [hyundai.news](https://www.hyundai.news/newsroom/dam/de/Pressemappen/Kona_Elektro/hyundai-kona-elektro-sep2018-technische-daten.pdf#page=3) |
| Hyundai Tucson | 7.6 | 120 | Reference | 2016 1.6T AWD, estimated maximum | [caranddriver.com](https://www.caranddriver.com/reviews/a15106012/2016-hyundai-tucson-16t-test-review/) |
| Hyundai Venue | 8.5 | 115 | Reference | 2020 Venue, estimated maximum | [caranddriver.com](https://www.caranddriver.com/reviews/a30588940/2020-hyundai-venue-us-drive/) |
| Jaguar F-Type | 3.5 | 186 | Reference | 2021 R | [caranddriver.com](https://www.caranddriver.com/jaguar/f-type-2021) |
| Jeep Grand Cherokee Trackhawk | 3.5 | 180 | Reference | 2018 | [caranddriver.com](https://www.caranddriver.com/reviews/a15078588/2018-jeep-grand-cherokee-trackhawk-full-test-review/) |
| Koenigsegg Gemera | 2 | 248 | Game tune | HV8, game tune based on published output | [koenigsegg.com](https://www.koenigsegg.com/index.php/technical-specifications-gemera-2023) |
| Koenigsegg One:1 | 2.5 | 273 | Game tune | E85, published forecast with theoretical maximum | [epa.gov](https://www.epa.gov/sites/default/files/2015-05/documents/050515mstrs_standlee.pdf#page=22) · [topgear.com](https://www.topgear.com/car-news/supercar/koenigsegg-rendered-dubai-cop-car) |
| Lamborghini Aventador | 2.9 | 217 | Reference | LP700-4 | [cars.com](https://www.cars.com/research/lamborghini-aventador-2012/) |
| Lamborghini Bravo | 7.2 | 170 | Game tune | 1974 Bravo concept, published approximations | [supercars.net](https://www.supercars.net/blog/1974-lamborghini-bravo-concept/) |
| Lamborghini Countach LP500 S | 5.6 | 164 | Reference | LP500 S, Autocar figures | [mobile.autozine.org](https://mobile.autozine.org/Archive/Lamborghini/classic/Countach.html) |
| Lamborghini Countach LPI 800-4 | 2.7 | 221 | Est. | LPI 800-4, 355 km/h · 0–100 km/h in 2.8 s | [lamborghini.com](https://www.lamborghini.com/en-en/models/few-off/countach-lpi-800-4) · [lamborghinimontreal.com](https://lamborghinimontreal.com/en/models/series-limitees/countach-lpi-800-4) |
| Lamborghini Estoque | 4.2 | 186 | Game tune | Concept, game tune only | [lamborghini.com](https://www.lamborghini.com/en-en/models/concept/estoque?sword_list%255B0%255D=Lamborghini) |
| Lamborghini Gallardo | 3.5 | 202 | Reference | LP560-4 | [caranddriver.com](https://www.caranddriver.com/reviews/a15146526/2009-lamborghini-gallardo-lp560-4-review/) |
| Lamborghini Huracán EVO | 2.4 | 202 | Reference | 2020 AWD, editorial estimate | [caranddriver.com](https://www.caranddriver.com/reviews/a26012939/2020-lamborghini-huracan-evo-drive/) |
| Lamborghini Lanzador | 2.8 | 180 | Game tune | Concept, game tune only | [lamborghini.com](https://www.lamborghini.com/en-en/newsroom/news/lamborghini-at-monterey-car-week-history-and-premieres) |
| Lamborghini Lanzador R | 2.5 | 196 | Game tune | Fictional SunDrive upgrade. See base model. | [lamborghini.com](https://www.lamborghini.com/en-en/newsroom/news/lamborghini-at-monterey-car-week-history-and-premieres) |
| Lamborghini Miura P400 | 6.2 | 172 | Reference | Original 1967–69 P400 | [ultimatecarpage.com](https://www.ultimatecarpage.com/spec/238/Lamborghini-Miura-P400.html) |
| Lamborghini Revuelto | 2.2 | 217 | Reference | AWD hybrid | [caranddriver.com](https://www.caranddriver.com/lamborghini/revuelto-2025) |
| Lamborghini Temerario | 2.4 | 213 | Reference | Editorial estimate | [caranddriver.com](https://www.caranddriver.com/reviews/a65463484/2026-lamborghini-temerario-drive/) |
| Lamborghini Urus | 3.1 | 190 | Reference | Original Urus | [caranddriver.com](https://www.caranddriver.com/lamborghini/urus-2023) |
| Lamborghini Urus SE | 2.9 | 194 | Reference | SE hybrid | [caranddriver.com](https://www.caranddriver.com/lamborghini/urus) |
| Land Rover Range Rover | 4.8 | 136 | Reference | 2017 supercharged | [caranddriver.com](https://www.caranddriver.com/reviews/a15079473/2017-range-rover-supercharged-test-review/) |
| Land Rover Range Rover Sport SVR | 4.3 | 176 | Reference | SVR | [di-uploads-pod6.dealerinspire.com](https://di-uploads-pod6.dealerinspire.com/landrovercoloradosprings/uploads/2017/12/2018MY-Range-Rover-Sport-Order-Guide.pdf#page=1) |
| Land Rover Series III | 25.7 | 70 | Game tune | Series III estimate using Santana 88 petrol as a proxy | [48to16.com](https://www.48to16.com/models/series-3-88) · [automobile-catalog.com](https://www.automobile-catalog.com/performance/1985/3043250/santana_land-rover_88_super_gasolina_2_25_lit.html) |
| Lexus LC 500 | 4.4 | 168 | Reference | 2022 V8 coupe, limited | [downloads.regulations.gov](https://downloads.regulations.gov/NHTSA-2023-0022-0088/attachment_15.pdf#page=3) |
| Lexus SC300 | 7.4 | 137 | Reference | 1992 manual, published simulation | [automobile-catalog.com](https://www.automobile-catalog.com/performance/1992/1423580/lexus_sc_300_5-speed.html) |
| Lincoln Navigator | 5.4 | 115 | Reference | 2018 | [caranddriver.com](https://www.caranddriver.com/reviews/a22562116/2018-lincoln-navigator-4x4-test-review/) |
| Mazda 3 Hatchback | 7.3 | 131 | Reference | 2019 2.5 FWD manual reference | [caranddriver.com](https://www.caranddriver.com/reviews/comparison-test/a28254044/2019-mazda-3-vs-2019-volkswagen-golf/) |
| Mazda 6 Sport | 7.8 | 121 | Reference | 2.5 i Sport manual, 2009 test and 2010 factory limit | [motortrend.com](https://www.motortrend.com/reviews/2009-mazda6-isport-first-test) · [news.mazdausa.com](https://news.mazdausa.com/download/2010-MAZDA6-specs.pdf#page=10) |
| Mazda CX-5 | 7.9 | 124 | Reference | 2.5 AWD | [fastestlaps.com](https://fastestlaps.com/models/mazda-cx-5-2-5) |
| Mazda MX-5 Miata | 9.2 | 116 | Reference | 1990 1.6, first generation | [caranddriver.com](https://www.caranddriver.com/features/a38015568/buy-1990-1997-mazda-mx-5-miata/) |
| Mazda RX-7 FD | 5 | 156 | Reference | 1993–95 US model | [motortrend.com](https://www.motortrend.com/features/third-gen-fd-mazda-rx7-market-watch-sale-price) |
| McLaren 570S | 3.1 | 204 | Reference | McLaren coupe | [caranddriver.com](https://www.caranddriver.com/reviews/a15104105/2016-mclaren-570s-review/) · [webarchive-beta.loc.gov](https://webarchive-beta.loc.gov/playback-services/general/20240224035358mp_/https%3A/cars.mclaren.press/pt-br/press-kits/mclaren-570s-coupe) |
| McLaren Artura | 2.6 | 205 | Reference | 2023 coupe | [caranddriver.com](https://www.caranddriver.com/reviews/a43099357/2023-mclaren-artura-by-the-numbers/) |
| McLaren Elva | 2.6 | 203 | Reference | Editorial estimate | [caranddriver.com](https://www.caranddriver.com/mclaren/elva) |
| McLaren F1 LM | 2.9 | 225 | Reference | LM specification | [ultimatecarpage.com](https://www.ultimatecarpage.com/spec/351/McLaren-F1-LM.html) |
| McLaren GT | 2.8 | 203 | Reference | 2020 GT | [caranddriver.com](https://www.caranddriver.com/reviews/a31934076/2020-mclaren-gt-by-the-numbers/) |
| McLaren P1 | 2.6 | 217 | Reference | P1 hybrid, McLaren Chicago sprint and manufacturer limiter | [mclarenchicago.com](https://www.mclarenchicago.com/mclaren-guide/mclaren-p1) · [mclaren.com](https://www.mclaren.com/cars/gl_en/ultimate-models/mclaren-p1) |
| McLaren Senna GTR | 2.5 | 211 | Game tune | Track-only GTR, LapMeta estimates, gearing varies | [lapmeta.com](https://lapmeta.com/en/model/472/1015) · [supercars.net](https://www.supercars.net/blog/car-of-the-day-2019-mclaren-senna-gtr/) |
| Mercedes-Benz 300 SL | 7.7 | 163 | Reference | Longest final drive for speed, ratio-dependent | [newportcarmuseum.org](https://newportcarmuseum.org/1955-mercedes-benz-300-sl-gullwing/) |
| Mercedes-Benz A45 AMG | 4.1 | 155 | Est. | 2015 W176 381 PS · 0–100 km/h in 4.2 s | [auto-data.net](https://www.auto-data.net/en/mercedes-benz-a-class-w176-facelift-2015-amg-a-45-381hp-4matic-7g-dct-23381) |
| Mercedes-Benz AMG GT Black Series | 3.1 | 202 | Reference | 2021 Black Series | [media.mbusa.com](https://media.mbusa.com/news/2021-mercedes-amg-gt-black-series-quick-reference-guide) |
| Mercedes-Benz GLS | 4.7 | 130 | Reference | 2020 GLS580 | [caranddriver.com](https://www.caranddriver.com/mercedes-benz/gls-class-2023) |
| Mercedes-Benz S-Class | 3.9 | 129 | Reference | S580 4Matic | [caranddriver.com](https://www.caranddriver.com/reviews/a36792352/2021-mercedes-benz-s580-4matic-sedan-drive/) |
| Mercedes-Benz SLR McLaren | 3.6 | 207 | Reference | 2005 SLR coupe | [caranddriver.com](https://www.caranddriver.com/reviews/a15131765/mercedes-benz-slr-mclaren-road-test/) |
| Mercedes-Benz SLS AMG Roadster | 3.7 | 197 | Reference | 2012 convertible | [autoweek.com](https://www.autoweek.com/news/a1984226/2012-mercedes-benz-sls-amg-roadster-new-photos/) |
| Mercedes-Benz Sprinter 2006 | 14.1 | 82 | Game tune | 2006, short US Dodge Sprinter as a proxy | [0-60-time.com](https://0-60-time.com/0-60-times/dodge/sprinter-van-2500/2006/) · [sprinter-rv.com](https://www.sprinter-rv.com/wp-content/uploads/2015/12/2006_Sprinter_Owners_Manual.pdf#page=213) |
| Mitsubishi Mirage | 10.9 | 102 | Reference | 2014 ES CVT | [caranddriver.com](https://www.caranddriver.com/reviews/comparison-test/a15110099/new-vs-old-2014-mitsubishi-mirage-es-vs-2005-volkswagen-phaeton-comparison-test/) |
| Nissan 300ZX Twin Turbo | 5.5 | 153 | Reference | 1990 twin turbo | [caranddriver.com](https://www.caranddriver.com/reviews/a64233541/1990-nissan-300zx-turbo-archive-test/) |
| Nissan Fairlady 240Z | 7.8 | 109 | Reference | 1970 US-market 240Z | [caranddriver.com](https://www.caranddriver.com/reviews/a15143644/datsun-240z-road-test/) |
| Nissan GT-R | 2.9 | 196 | Reference | 2017 Premium, published claim | [carscore.com](https://www.carscore.com/c49206) |
| Nissan Micra | 10.5 | 114 | Est. | IG-T 100, 10.9 s to 62 mph | [lookers.co.uk](https://www.lookers.co.uk/nissan/used-car/micra/1-0-ig-t-100-acenta-5dr/id/743959) |
| Nissan Murano V6 | 7.7 | 130 | Est. | 2009 Z51 4WD, 210 km/h · 0–100 km/h in 8 s | [automobile-catalog.com](https://www.automobile-catalog.com/make/nissan/murano_2gen/murano_z51_4wd/2009.html) |
| Nissan Rogue | 8.1 | 116 | Reference | 2.5 AWD | [fastestlaps.com](https://fastestlaps.com/models/nissan-rogue) |
| Nissan Silvia S13 | 6.6 | 141 | Est. | S13 K’s 205 PS, unrestricted · 0–100 km/h in 6.8 s | [fastestlaps.com](https://fastestlaps.com/models/nissan-silvia-s13-ks) |
| Nissan Skyline GT-R C110 | 8.4 | 124 | Reference | KPGC110 5-speed, published simulation | [automobile-catalog.com](https://www.automobile-catalog.com/performance/1973/138785/nissan_skyline_hardtop_2000_gt-r.html) · [automobile-catalog.com](https://www.automobile-catalog.com/car/1973/138785/nissan_skyline_hardtop_2000_gt-r.html) |
| Nissan Skyline GT-R R32 | 5.3 | 155 | Reference | R32, unrestricted | [mobile.autozine.org](https://mobile.autozine.org/Archive/Nissan/classic/Skyline.html) |
| Nissan Skyline GT-R R34 | 4.8 | 165 | Reference | UK V-Spec | [evo.co.uk](https://www.evo.co.uk/nissan/skyline/21176/nissan-skyline-gt-r-r34-review-history-and-specs-of-an-icon) |
| Nissan Stagea 260RS | 5.6 | 155 | Est. | WC34 Autech, unrestricted · 0–62 mph in 5.8 s | [encycarpedia.com](https://www.encycarpedia.com/nissan/98-stagea-autech-260rs-estate) |
| Nissan Z Proto | 4.3 | 155 | Game tune | Prototype using the production Nissan Z automatic as a proxy | [caranddriver.com](https://www.caranddriver.com/reviews/a43987884/2023-nissan-z-automatic-by-the-numbers/) |
| Porsche 718 Cayman GT4 | 4.2 | 189 | Reference | 718 GT4 manual, 304 km/h | [newsroom.porsche.com](https://newsroom.porsche.com/dam/jcr%3A9d46f6de-fbb6-42d8-b474-7295ec4e7e96/PAG_718_Cayman_GT4_EN.pdf.PDF#page=4) |
| Porsche 911 Carrera 4S | 2.8 | 190 | Reference | 2020 4S | [caranddriver.com](https://www.caranddriver.com/reviews/a30368393/2020-porsche-911-carrera-4s-by-the-numbers/) |
| Porsche 911 Carrera 4S Circuit | 2.6 | 204 | Game tune | Fictional SunDrive upgrade. See base model. | [caranddriver.com](https://www.caranddriver.com/reviews/a30368393/2020-porsche-911-carrera-4s-by-the-numbers/) |
| Porsche 911 GT3 | 3.2 | 197 | Reference | PDK | [newsroom.porsche.com](https://newsroom.porsche.com/dam/jcr%3A15fa49de-7fc3-4770-a09d-1b8bf451ddbd/PAG-992-911GT3-PDK-EN.pdf#page=4) |
| Porsche Taycan Turbo S | 2.6 | 162 | Reference | Launch Control | [newsroom.porsche.com](https://newsroom.porsche.com/dam/jcr%3A9ca8d085-14c8-4016-a865-ad0d8d29edc1/PAG_TaycanTurboS_EN.pdf#page=3) |
| Renault Stella | 22 | 78 | Game tune | 1930s Stella, Nervastella used only as a top speed reference | [theoriginals.renault.com](https://theoriginals.renault.com/en/nervastella-binder) |
| Renault Tanga | 17.5 | 91 | Game tune | 1930s Tanga model, no verified production specifications | No verified figures |
| Rolls-Royce Ghost | 4.7 | 155 | Reference | First-generation 6.6 V12, quicker brochure rating | [xr793.com](https://xr793.com/wp-content/uploads/2022/08/2010-Rolls-Royce-Ghost.pdf#page=33) |
| Shelby Cobra 427 | 4.3 | 165 | Reference | 1965 Cobra 427 | [caranddriver.com](https://www.caranddriver.com/reviews/a15141361/1965-shelby-cobra-427-road-test/) |
| Tesla Cybertruck | 2.6 | 130 | Reference | Cyberbeast | [tesla.com](https://www.tesla.com/cybertruck) |
| Tesla Model 3 Performance | 2.9 | 163 | Reference | 2024 Performance AWD | [tesla.com](https://www.tesla.com/model3-performance) · [kbb.com](https://www.kbb.com/tesla/model-3/2024/performance-sedan-4d/) |
| Tesla Model S | 4.2 | 155 | Reference | 2018 100D | [evspecifications.com](https://www.evspecifications.com/en/model-speed/e5d03c) |
| Tesla Model X Plaid | 2.5 | 163 | Reference | Plaid tri-motor | [tesla.com](https://www.tesla.com/modelx) |
| Tesla Roadster Concept | 1.9 | 250 | Reference | Original concept target of 250+ mph. Boosted time is fictional. | [tesla.com](https://www.tesla.com/es_pr/roadster) |
| Toyota Camry Stock Car | 3.4 | 200 | Game tune | Cup Series approximation, gearing depends on track | [vehiclecodex.com](https://vehiclecodex.com/how-fast-do-nascar-cars-go-0-60/) |
| Toyota Chaser Tourer V | 5.9 | 159 | Reference | 1996 automatic, calculated unrestricted maximum | [automobile-catalog.com](https://www.automobile-catalog.com/car/1996/3618890/toyota_chaser_2_5_tourer_v_automatic.html) |
| Toyota Corolla AE86 | 8.6 | 118 | Reference | GT Coupe, first test quoted | [autozine.org](https://www.autozine.org/Archive/Toyota/classic/AE86.html) |
| Toyota Corolla E80 | 8.6 | 122 | Est. | AE82 GT 16v · 0–62 mph in 8.9 s | [encycarpedia.com](https://www.encycarpedia.com/us/toyota/85-corolla-gt-16v-compact-hatch) |
| Toyota Fortuner | 11 | 112 | Est. | 2020 2.8 D-4D 204 PS · 0–100 km/h in 11.4 s | [fastestlaps.com](https://fastestlaps.com/models/toyota-fortuner-2-8-diesel) |
| Toyota GR Supra | 3.8 | 160 | Reference | 2021 3.0 | [caranddriver.com](https://www.caranddriver.com/reviews/a33605235/2021-toyota-supra-30-by-the-numbers/) |
| Toyota Hilux D-4D | 11.6 | 109 | Est. | 3.0 D-4D five-speed automatic · 0–62 mph in 12 s | [bluelightcars.co.uk](https://www.bluelightcars.co.uk/wp-content/uploads/Toyota-Hilux.pdf#page=22) |
| Volkswagen Beetle | 18.4 | 79 | Reference | 1971 Super Beetle, Road & Track | [thesamba.com](https://www.thesamba.com/vw/archives/lit/magazines/Road%20And%20Track%20March%201971%20Super%20Beetle.pdf#page=3) |
| Volkswagen Jetta | 9.2 | 130 | Est. | 2.0 TDI 140 PS manual · 0–62 mph in 9.5 s | [autocatalogarchive.com](https://autocatalogarchive.com/wp-content/uploads/2019/06/VW-Jetta-2012-UK.pdf#page=26) |
| Volkswagen Type 2 | 31.5 | 78 | Reference | 1973 manual | [vw-t2-bulli.de](https://www.vw-t2-bulli.de/data/books/brochures/1973-xx-vw-t2-bus-usa-ad.pdf#page=8) |
| Volvo 240 | 11.1 | 109 | Est. | 240 DL manual, 11.5 s to 100 km/h | [cars-data.com](https://cars-data.com/en/volvo/240/1985-sedan/dl-2-3-6810--6810) |
| Volvo XC90 | 9.2 | 130 | Est. | 2.5T manual · 0–62 mph in 9.5 s | [volvoclub.org.uk](https://www.volvoclub.org.uk/press/releases/2004/36744-a-vol.pdf#page=1) |

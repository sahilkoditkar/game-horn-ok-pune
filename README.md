# Horn OK Pune

Drive for hire around a little Pune, in your browser. Take a white cab and move people, or a painted truck and move cargo. Every job is about how you drive. Plain JavaScript modules and a vendored copy of Three.js: no build step, no server code. Every model, texture and sound is generated in code, and progress is kept in `localStorage`.

**Play it:** https://sahilkoditkar.github.io/game-horn-ok-pune/

## Ways to play

- **People OK**: the white cab, with yellow number plates and red and yellow radium down its sides. A late student wants speed, Aaji wants a smooth ride, and Mr. Kulkarni is on a call and wants both. Now and then somebody has to share with Aaji and her full pot of kadhi.
- **Cargo OK**: the truck. Misal slops over in hard corners, the Ganpati idol hates bumps, and the firecrackers go off if you jolt them. Hens hate the horn, and marigolds blow away at speed.
- **Roam OK**: your own car, one of four, with no jobs and no clock; the top corner counts the kilometres of the drive instead of rupees. It is kept apart from the other two. (Taking over a parked taxi or truck in the middle of a drive works, but is switched off: see `SWAP` in `roam.js`.)

There are 23 kinds of passengers and 23 loads. Every shift has a board of 20 different jobs, drawn afresh: who, from where, to where, the fare, and the odd twist (in a hurry, a bad back, just ate six vada pavs). Four of them, picked at random, are yours: two in the city, one out of town (to Sinhagad, Lonavala, Jejuri, Alandi, Chakan, Saswad or the jatra), and one that wants to come back from there. Take them in any order. The last ones do not come straight back in the next shift. A card says how each one wants to be driven (go fast, no rush or go slow, the speed, the rules), and turns red while you are upsetting them. When patience or the load runs out nobody gets out: they pay for the share of the way done by then, at least half the fare, with no tip. Only the firecrackers end a trip early.

The other 16 jobs really happen. Autos and trucks drive to those customers, pick them up, take them along the roads to where they are going and drop them off, and the shift report says how many they managed.

The city keeps itself busy: crowds, stalls, shop signs, rickshaw stands, a dhol-tasha pathak, a wedding baraat, the palkhi near Alandi, dogs that chase you and pigeons that do not like horns. People always jump clear: nobody can be run over.

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Drive | WASD or arrows | Left stick, RT, LT |
| Horn | H | Left stick press |
| Another customer | Enter | X |
| Brake, then reverse | S or down (keep holding) | LT |
| Handbrake (press in a bend to drift) | Space | A |
| Camera, look back | C, B | Y, LB |
| Map | M | Back |
| Back on the road | R | B |
| Pause | Esc | Start |

On a phone, hold it sideways and pick one of four layouts in Settings: slide to steer, steering wheel, tilt, or two-thumb buttons. A lever on the right sets the speed; the car holds it and slows down for the next stop. A mark on the lever shows the fastest the customer can stand.

## Running it yourself

Browsers do not load JavaScript modules from `file://`, so serve the folder with any static file server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Run the tests with `npm test` (Node 20 or newer, nothing to install).

## The map

Stops such as Aundh, Swargate and Hadapsar stand where the real places are. So do the places out of town, as closely as the roads allow.

The island is Pune district at 1:32. Its coast is the district's border, the rivers and dam lakes are the real ones (made wider, so you can see them), the highways follow the real main roads, and the city fills the real municipal outline, with the Mula and Mutha meeting in the middle. Side streets, buildings and hills are made up.

`src/pune.js` holds that data. `tools/make-map.py` made it, and you only need it to rebuild the map from the sources.

- District outline: [DataMeet India community](https://github.com/datameet/maps/tree/master/Districts), [CC BY 2.5 IN](https://creativecommons.org/licenses/by/2.5/in/). Simplified and rescaled.
- City outline: [Pune electoral wards 2022](https://github.com/datameet/Municipal_Spatial_Data/tree/master/Pune), digitised by SeerMaps for Nikhil VJ, published by DataMeet, MIT. Merged and simplified.
- Rivers and lakes: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), by way of [Overture Maps](https://overturemaps.org). `src/pune.js` is available under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).

## Where things are

| Files in `src/` | What they do |
|---|---|
| `main.js`, `ui.js`, `hud.js`, `map.js` | App shell, menus, driving display, map screen |
| `folk.js`, `jobs.js`, `hire.js` | Passengers and loads with their lines; places, drawing and scoring; the shift itself |
| `roam.js` | Parked taxis and trucks by the road, and your own car |
| `car.js`, `crash.js`, `traffic.js`, `ahead.js`, `others.js`, `nav.js` | Driving model, collisions, traffic, how drivers look ahead and give way, the drivers who do the other jobs, GPS |
| `worlddef.js`, `pune.js`, `world.js`, `towns.js` | The island: layout, map data, scene, places out of town |
| `citylife.js`, `figures.js`, `beasts.js`, `loads.js`, `freight.js`, `vehicles.js` | Street life; people; animals; cargo; everything with wheels |
| `clay.js`, `sculpt.js`, `body.js`, `decals.js`, `troop.js` | The modelling tools: smooth shapes at three levels of detail, one skin over a set of bones, bodies and faces, lettering, and drawing crowds of them |
| `shapes.js` | Building a shape only when somebody is about to see it, plainer versions for shadows, keeping equal numbers once, and letting go of the last shift |
| `data.js`, `save.js` | The two vehicles and the regions; what is kept between visits |
| `input.js`, `touch.js`, `audio.js`, `carmodel.js`, `fx.js` | Controls, sound, car models, effects |

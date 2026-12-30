# Horn OK Pune

Drive for hire around a little Pune, in your browser. Take a yellow taxi and move people, or a painted truck and move cargo. No races, no rivals: every job is about how you drive. Plain JavaScript modules and a vendored copy of Three.js: no build step, no server code. Every model, texture and sound is generated in code, and progress is kept in `localStorage`.

**Play it:** https://sahilkoditkar.github.io/game-turbo-tour-2/

## Ways to play

- **People OK**: the yellow taxi. A late student wants speed, Aaji wants a smooth ride, and Mr. Kulkarni is on a call and wants both. The shift ends with a trip that carries Mr. Kulkarni and a pot of kadhi together.
- **Cargo OK**: the truck. Misal slops over in hard corners, the Ganpati idol hates bumps, and the firecrackers go off if you jolt them.

The game this grew out of, a racing career called Turbo Tour, is still here: open `index.html?classic`. It keeps its own save.

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Drive | WASD or arrows | Left stick, RT, LT |
| Horn | H | Left stick press |
| Another customer | Enter | X |
| Handbrake | Space | A |
| Camera, look back | C, B | Y, LB |
| Map | M | Back |
| Back on the road | R | B |
| Pause | Esc | Start |

On a phone, hold it sideways and pick one of four layouts in Settings: slide to steer, steering wheel, tilt, or two-thumb buttons. The car goes by itself and slows down for the next stop.

## Running it yourself

Browsers do not load JavaScript modules from `file://`, so serve the folder with any static file server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Run the tests with `npm test` (Node 20 or newer, nothing to install).

## The map

Stops such as Aundh, Swargate and Hadapsar stand where the real places are.

The island is Pune district at 1:32. Its coast is the district's border, the rivers and dam lakes are the real ones (made wider, so you can see them), the highways follow the real main roads, and the city fills the real municipal outline, with the Mula and Mutha meeting in the middle. Side streets, buildings and hills are made up.

`src/pune.js` holds that data. `tools/make-map.py` made it, and you only need it to rebuild the map from the sources.

- District outline: [DataMeet India community](https://github.com/datameet/maps/tree/master/Districts), [CC BY 2.5 IN](https://creativecommons.org/licenses/by/2.5/in/). Simplified and rescaled.
- City outline: [Pune electoral wards 2022](https://github.com/datameet/Municipal_Spatial_Data/tree/master/Pune), digitised by SeerMaps for Nikhil VJ, published by DataMeet, MIT. Merged and simplified.
- Rivers and lakes: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), by way of [Overture Maps](https://overturemaps.org). `src/pune.js` is available under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).

## Where things are

| Files in `src/` | What they do |
|---|---|
| `main.js`, `ui.js`, `hud.js`, `map.js` | App shell, menus, driving display, map screen |
| `car.js`, `crash.js`, `ai.js`, `traffic.js` | Driving model, collisions, opponents, traffic |
| `jobs.js`, `hire.js` | Horn OK Pune: passengers, loads and scoring; the shift itself |
| `vehicles.js`, `citylife.js` | Taxi, truck, rickshaws and scooters; people, stalls, bunting and Shaniwar Wada |
| `worlddef.js`, `pune.js`, `world.js`, `openworld.js` | The island: layout, map data, scene, and the racing career |
| `trackdefs.js`, `trackscene.js`, `race.js`, `racesim.js` | Race tracks and races |
| `data.js`, `save.js` | Cars, prices, events, progression |
| `input.js`, `touch.js`, `audio.js`, `carmodel.js`, `fx.js` | Controls, sound, car models, effects |

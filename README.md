# KALINGA 751

Walk and drive through KIIT and 10 km of Bhubaneswar, in 3D, in the browser.

**Play: https://govindtech-official.github.io/kalinga-751/** (about 13 MB, works on phone and laptop)

![KIIT Square on a rainy night](pictures/kiit-square-night-rain.jpg)

Kalinga is the old name of this land. 751 is how every Bhubaneswar PIN code begins.

Free mode is open. The story comes later.

![Start screen](pictures/start.jpg)

## Free mode

- Money, health, energy, a phone, a radio, a camera, and the game is saved in your browser
- Jobs: food delivery, auto driver and a race
- Get into any vehicle. Take one that is not yours and a witness may phone security. If nobody sees it, nobody comes. Push the caller and the call stops
- Every vehicle has an inside. Press V and you drive from the driver's seat
- One to five stars: security and police first, then helicopter and roadblocks, special force, and the army at five. You can break through a closed road, but it costs speed. Stay out of sight and they give up
- Caught, you pay a fine at the police station. Faint, and you wake up at KIMS with a bill
- College runs from 9 to 5. At 5 the students walk home from every campus and buses take the others
- A shuttle from Campus 6 to Campus 25 that you can ride
- Cricket, football and tennis on the grounds
- Play online with friends or whoever is there
- From two stars the police carry a taser, from three stars rubber bullets, and they aim at legs and arms only. Hit in the leg you limp, hit in the arm you drop your blaster. Nobody dies and there is no blood, because the college is a real one
- Cheat code GUNSORG: type it while you play, or give it to the phone. Ten toy blasters for a mad Holi, with colour, water, balloons, bubbles, samosas and more. Nobody gets hurt

![5 pm at Campus 6](pictures/campus-6-five-pm.jpg)

## Play online

Press Play online on the start screen, write a name and choose what you wear.

- Public server: you meet whoever is there, up to 24 players in one. When it is full the next one opens
- Your own server: you get a code of six letters and digits and a link for your friends. Whoever made it can set the time of day, lock it and send somebody out
- You see each other walk, drive and jump. Stand next to a friend's vehicle and press F to ride along. With GUNSORG you can throw colour at each other
- There is no free chat, only 16 ready sentences
- People, traffic and police are your own, the others do not see them
- The server passes on your name, your look and where you are. It forgets them when you leave
- It runs on a free plan. After a very busy day online play can stop until 5:30 am Indian time, playing alone always works

![A group at Campus 6, here with test players](pictures/online.jpg)

## What is in the world

- All KIIT campuses with their gates and closed boundaries, and everything within 10 km of Campus 6
- KIIT Square, Patia Square and Damana Square, with traffic lights that the traffic obeys
- One year of recorded weather, 26 December 2025 to 25 December 2026. Pick a date and an hour, and it rains when it rained
- Day, evening and night, fog, wet roads, puddles and reflections
- Traffic with Indian vehicles, and people who remember how you treated them
- Search in English and Hinglish, a card for every building, and the way to any place
- Campus security: guards who open the gate when you ask, vehicle checks near Campus 6 and 25, one vehicle on its round and one that goes where something happens

| | |
|---|---|
| ![KIIT Square](pictures/kiit-square-day.jpg) | ![Patia Square in the rain](pictures/patia-square-rain.jpg) |
| ![Damana Square](pictures/damana-square-day.jpg) | |

## Controls

Press Free mode on the start screen. From the map, press the walking figure to go down to the street.

| Key | What it does |
|---|---|
| W A S D | Walk or drive |
| Shift | Run |
| Space | Jump, handbrake |
| F | Get into or out of a vehicle, ride the shuttle |
| B | Get a vehicle |
| T | Phone |
| X | Push |
| O | Radio |
| J | Leave the job |
| K | Show all actions |
| P | Pause |
| V | Own eyes or from behind, in a vehicle the driver's seat |
| E, N, C | Talk, namaste, call out |
| G | Ask the guard to open a gate |
| L, Y | Online: who is here, say something |
| H | Horn |
| R | Back on the road |
| / | Find a place |
| GUNSORG | Blasters on or off. Click to fire, right button to aim, 1 to 0 to change |
| M | Map |

On a phone there is a stick and two pedals.

## Run it on your computer

There is nothing to install or build.

```
python -m http.server 8000
```

Then open http://localhost:8000. It needs a browser with WebGL2.

### Your own game server

The server in `server/` is a Cloudflare Worker with Durable Objects. To try it on your computer you need Node.js:

```
cd server
npx wrangler dev --port 8787
```

Then open http://localhost:8000/?server=http://127.0.0.1:8787. The tests run with `node --test test/rooms.test.mjs`. To put a server of your own online, use `npx wrangler deploy`, write its address into `SERVER` in `net.js` and the address of your page into `PAGES` in `server/src/worker.js`.

## How it is made

Plain JavaScript and WebGL2, no engine and no library. Online play uses one small server. Vehicles, people, trees and surfaces are made in code; no model, photo or texture was taken from anywhere else.

| File | What it does |
|---|---|
| `kiit.bin` | The map: buildings, roads, trees, lamps, names |
| `scene.js`, `shaders.js`, `effects.js` | Drawing, light, fog, reflections, colour |
| `weather.js`, `weather.bin` | The recorded year of weather |
| `traffic.js`, `cars.js` | Roads, traffic and vehicles |
| `people.js`, `brain.js`, `life.js` | People and how they react (rules, not a language model) |
| `gait.js` | How people walk, run and stand |
| `squares.js` | The three squares |
| `player.js`, `drive.js`, `units.js` | Walking, driving, special vehicles |
| `inside.js`, `cabin.js`, `cabs.js`, `cabcars.js`, `cabwork.js`, `hands.js` | The inside of every vehicle, the dials and your arms |
| `free.js`, `jobs.js`, `radio.js`, `start.js` | Free mode, phone, jobs, radio, start screen |
| `force.js`, `crime.js`, `duty.js`, `patrol.js` | Stars, police, thieves, campus security |
| `rang.js`, `toys.js` | The blasters of GUNSORG and the colour they leave |
| `lawkit.js`, `lawfire.js` | Taser and rubber bullets of the police |
| `college.js`, `sport.js` | The college day, buses, shuttle, sports |
| `net.js`, `mates.js`, `online.js` | Online: the line to the server, the other players, the menus |
| `server/` | The game server and its tests |

## How exact it is

Not everything is exact, and the page says so under "About KALINGA 751".

- In 12 places picked at random, about 91 of 100 buildings on the satellite picture are in the map too, counted by eye
- Roads are drawn wider than they are, and most widths are estimated
- Where a wall from the open map stood across a car road, it was opened by rule, not after a look at the place
- The insides of the vehicles are made by eye, after looking at photos of such vehicles
- Step rate and joint angles of walking and running follow published measurements, the rest of the movement is set by eye
- Most shop names come from one open list and are not checked
- Street lamps, kinds of trees, bushes, people and traffic are placed by rule or invented
- Class times, buses, the shuttle with its stops and fare, and how many police come are made up for the game
- Only the people near you are drawn, about 200 at most
- Rain and fog come from reports of Bhubaneswar airport. How hard it rained is partly estimated

## Data and licences

- Roads, buildings, names: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL
- Buildings and places: [Overture Maps Foundation](https://docs.overturemaps.org/attribution/), ODbL and CDLA Permissive 2.0
- Building heights: [Google Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal/), CC BY 4.0
- Trees: [Canopy Height Maps](https://registry.opendata.aws/dataforgood-fb-forests/), Meta and World Resources Institute, CC BY 4.0
- Ground: [Copernicus DEM GLO-30](https://dataspace.copernicus.eu/), © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA, all rights reserved
- Ground colour and water: contains modified [Copernicus Sentinel](https://sentinels.copernicus.eu/) data 2026
- Weather: [Open-Meteo.com](https://open-meteo.com/), CC BY 4.0, and airport reports from the [Iowa Environmental Mesonet](https://mesonet.agron.iastate.edu/)
- Names of hostels, canteens and sports places: [KIIT Navigator](https://digital.kiit.ac.in/map)

The map data in `kiit.bin` is built from OpenStreetMap and is available under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/).

## Not official

This is a student project. It is not made, checked or approved by KIIT. Names belong to their owners, and nobody in it is a real person, except the other players online.

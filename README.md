# Engineering Island

An Atlantic-inspired driving portfolio for Yash Roushan, a software engineer in Halifax. Explore eight districts in a survey rover, inspect five project exhibitions, repair a simulated network, or race the six-gate Beacon Circuit. The conventional portfolio opens immediately and works without JavaScript.

[GitHub Pages address](https://yashroushan.github.io/engineering-island/) · [Text portfolio address](https://yashroushan.github.io/engineering-island/portfolio.html) · [Test report and screenshots](docs/QA.md)

![Rover at Welcome Plaza](docs/screenshots/driving.webp)

## Explore

| District | Exhibits |
| --- | --- |
| Welcome Plaza | Island directory, driving controls and Yash’s professional background |
| Software District | Stock Portfolio Tracker, Productivity Task Manager, DalChess and Quick Cash exhibitions |
| AI Research Laboratory | Local IT Help Desk Chatbot, pathfinding, cellular automata and an offline field guide |
| Network Operations Centre | A fictional network with interactive link failure and recovery |
| Career Avenue | Expandable experience timeline with roles, accomplishments and technologies |
| Education Centre | Computer science at Dalhousie, coursework and academic awards |
| Beacon Circuit | Timed laps, ordered checkpoints, local records and the personal-best ghost |
| Contact Harbour | Lighthouse, public résumé and contact links |

Career Avenue has six employer plaques and seven roles. The Network Operations Centre also shows the IMP Solutions and Irving Oil roles. The AI Research Laboratory covers freelance work at Outlier AI. Open the timeline to read the responsibilities for each job.

The island map shows the rover and all eight districts. Choose a district below the map to travel to it. Fifteen achievements and five survey markers track exploration. Settings, discoveries and racing records stay in the current browser. The game synthesises its engine, tyres, horn, music and coastal ambience with the Web Audio API.

Drive into a building to open its exhibit beside the rover, or below it on a phone. The stock tracker, task planner and help desk chatbot open their live demos when available. **Details** shows the project notes. Use **×** to resume driving. You can still press **E** or tap **Explore** nearby. During timed laps the rover can hit a building without opening a panel.

## Driving in changing weather

In **Menu → Settings**, set **Weather** to **Rain** or **Fog** to switch on the automatic headlights. Try **Morning** for long shadows or **Night** to follow the streetlights into Contact Harbour. The rear wiper sweeps in rain unless reduced motion is enabled. Puddles reflect the rover and nearby scenery on Medium and High. Low uses the sky colour to keep the road sheen without a second scene render.

The suspension samples the surface under each tyre. Braking on wet asphalt takes more distance, and cutting onto grass reduces cornering grip. The body leans into the suspension as you brake or turn. Engine pitch drops on a gear change, and the tyres sound different on wet roads and loose ground.

![Wet pavement at Welcome Plaza](docs/screenshots/rain.webp)

## Local development

Use Node.js 22.18 or later and npm.

```bash
git clone https://github.com/YashRoushan/engineering-island.git
cd engineering-island
npm ci
npm run dev
```

Open `http://localhost:5173/engineering-island/`. For a production preview, run `npm run build` followed by `npm run preview`, then open `http://localhost:4173/engineering-island/`.

## Controls

| Action | Keyboard and pointer | Standard gamepad |
| --- | --- | --- |
| Accelerate, brake, reverse | W/S or up/down | Right/left trigger |
| Steer | A/D or left/right | Left stick |
| Drift, boost | Space, Shift | X, B |
| Inspect a stop | E or Enter | A |
| Map, menu | M, P or Escape | View, Menu |
| Recover to a road | R | Y |
| Look around, recentre | Pointer drag, C | Right stick, right-stick click |
| Horn | H | Right bumper |
| Headlights, fullscreen | L, F | On-screen controls |

Touch controls support simultaneous steering and pedals. On the full map, select a district to fast travel. Tab, Enter and Escape operate menus. On a controller use the directional pad, A and B. Settings includes follow, overview and cinematic cameras, time of day, weather, shadows, render scale, speed units, reduced motion and separate sound levels.

## Architecture

```mermaid
flowchart TD
  Entry["Landing page"] --> Text["Conventional HTML portfolio"]
  Entry -->|Explore| Game["Game loop"]
  Input["Keyboard, touch and gamepad"] --> Game
  Data["World and portfolio data"] --> Text
  Data --> World["Landscape and district buildings"]
  Data --> UI["Atlas and exhibit panels"]
  Game --> Physics["Rapier fixed-step vehicle"]
  Physics --> View["Three.js camera and renderer"]
  World --> View
  Game --> Sound["Web Audio synthesis"]
  Game --> UI
  Game --> Save["Zustand and localStorage"]
  UI --> Save
```

The TypeScript game loop advances Rapier in bounded 1/60-second steps and interpolates visual transforms between steps. The original rover GLB has four independently articulated wheels. Three.js renders seeded terrain, merged architecture and instanced vegetation. GSAP drives the opening camera transition. The map and collisions share coordinates with the rendered world. DOM panels remain readable over the paused game.

`src/data/portfolio.ts` feeds both game panels and the conventional portfolio. After editing it, run `node scripts/generate-portfolio.mjs`. The `--check` option checks the generated HTML. The rover generator uses only the Python standard library. [Project sources and image credits](SOURCES.md)

## Tests and deployment

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Browser tests run against the built site at its repository subpath. Set `ISLAND_TEST_URL` to test a deployed base URL or `ISLAND_CHROME` to use an existing Chromium executable. Performance measurements and browser captures are in the [test report](docs/QA.md).

GitHub Pages publishes the root of the `gh-pages` branch. The [workflow](.github/workflows/pages.yml) tests each pull request. On `main`, it uploads the tested static build, commits that artifact to `gh-pages`, and requests the native Pages build. A final browser job waits for the public release marker to match the source commit and runs the browser suite against the deployed URL. The workflow also supports manual runs from the Actions tab.

## Performance, accessibility and limitations

The landing page loads the game engine and physics only when the visitor selects Explore. The HTML portfolio can be used without WebGL. The game caps pixel density, pools effects, bounds physics catch-up, and supports a lower graphics preset for touchscreens. Starting with Low graphics skips multisampling to reduce the load on slower devices. Sound starts by default when a visitor selects Explore island. The landing checkbox and in-game speaker remember a saved mute. Menus support keyboard focus, touch, controller input and reduced motion.

Device and browser support determines fullscreen and gamepad availability. Mobile testing uses emulated touch input, and controller tests use the standard Gamepad API. See the test report for measured performance and test conditions. Project exhibits link public demonstrations and source where available. DalChess and Quick Cash use verified captures and descriptions. The network exercise contains fictional infrastructure.

## Licences

The island, rover, architecture, cover image and synthesised audio are original to this project. The [MIT licence](LICENSE) covers the source code. The two bundled typefaces include their licences. Rights to project screenshots and portraits remain with their respective owners. [Asset provenance and font credits](SOURCES.md)

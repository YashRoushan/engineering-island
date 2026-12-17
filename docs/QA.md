# Engineering Island verification

## Production build

The static production build, TypeScript checks, ESLint, 25 Vitest cases and nine Playwright scenarios passed. The browser scenarios ran against the built site at `/engineering-island/`. The conventional portfolio was also opened in a fresh context with JavaScript disabled.

| Area | Verified behaviour |
| --- | --- |
| Vehicle | Four-wheel suspension settles. Acceleration, steering, reverse, braking, boost, drift, solid collisions and recovery are covered by the Rapier tests. Browser tests drove the production rover with keyboard, touch and simulated standard gamepad input. |
| Road surfaces | A flat-ground braking test from 54 km/h to below 1.62 km/h measured 10.7 m on dry asphalt, 14.3 m on wet asphalt, 13.0 m on dry grass and 15.8 m on wet grass. Tests check the relative distances, the inside wheel’s tighter steering angle and the rear wiper’s response to rain and reduced motion. |
| Lighting and weather | The driving scenario monitors shader errors and invalid graphics calls. Visual checks covered daylight, morning, sunset, night, cloud, fog and rain, including puddle reflections at Welcome Plaza and Contact Harbour. |
| Wayfinding | The map opens directly to eight travel buttons. Desktop and touch checks cover the map, zoom controls and arrival at Career Avenue. Only the work experience plaques remain as freestanding signs. |
| Building contact | Keyboard and touch tests drive into buildings. Checks cover half-screen sizing, an interactive test frame, notes, closing without retriggering and an unavailable demo. Publication checks the real demo hosts separately. |
| Experience | The timeline lists seven roles across six employers. Desktop checks open both current roles and their district panels. The touch test expands IMP Solutions and checks horizontal fit. The text portfolio includes both current roles without JavaScript. |
| Sound | A fresh visit starts the audio context on entry. Muting persists after a reload, and restoring defaults re-enables audio. |
| Navigation | All eight fast-travel spawns landed on navigable ground. Each destination opened an exhibit, and all eight discoveries appeared in the field log. Project galleries, previous/next navigation, map controls and modal dismissal worked. |
| Racing | Countdown, gate order, direction, off-course cancellation, a continuous lap around the track and lap formatting passed. The browser started and cancelled a race through the normal controls. |
| Experiments and persistence | Integer-grid route finding, cellular evolution, link-state propagation and offline responses passed unit tests. A browser test restored a failed link, reloaded the page and checked the resulting achievement and saved speed units. |
| Resilience | The game handles unavailable WebGL. The text portfolio loaded its project cards, screenshots, experience and contact links with JavaScript disabled. No 3D engine bundles were requested on the landing page before entering the game. |
| Layout | Browser checks covered 1920 × 1080, 1440 × 900, 1280 × 720, 768 × 1024, 390 × 844 and 844 × 390. The touch test held the accelerator, measured a change in world position and travelled using the map. |

The three linked project demos, their three public repositories, the public résumé and project case-study pages returned HTTP 200. LinkedIn returned 999 to the automated request. Its URL matches the one published in Yash’s portfolio.

## Measured rendering performance

Chromium 143 used ANGLE’s **SwiftShader software renderer**. The benchmark sampled 60 animation frames at Welcome Plaza after a three-second warm-up. The scene used each device profile’s default graphics and adaptive resolution.

| Viewport | Mean FPS | Median frame | 95th-percentile frame | Draw calls at sample end |
| --- | ---: | ---: | ---: | ---: |
| Desktop, 1440 × 900 | 4.2 | 200.0 ms | 566.7 ms | 51 |
| Touch, 390 × 844 | 15.6 | 50.0 ms | 183.3 ms | 46 |

These short software-rendered measurements fell below the 60 FPS desktop and 30 FPS mobile targets. Hardware-accelerated desktop systems, physical phones and physical gamepads still need device testing. The production build estimates roughly 8.5 KB gzip for the entry script, 148 KB for Three.js and 830 KB for Rapier. The game and physics load after the visitor enters the island. [Raw measurements](performance.json)

To reproduce the sample, run `npm ci`, `npm run build`, `npx playwright install chromium`, then `node scripts/benchmark.mjs docs/performance.json`. The script intentionally selects a software renderer. To capture screenshots while running the browser suite, set `ISLAND_SCREENSHOTS` to an output directory.

## Screenshots

| Desktop | Touch |
| --- | --- |
| [Island overview](screenshots/overview.webp) | [Mobile opening screen](screenshots/mobile-overview.webp) |
| [Driving from Welcome Plaza](screenshots/driving.webp) | [Driving with touch controls](screenshots/mobile-driving.webp) |
| [Welcome Plaza in rain](screenshots/rain.webp) | |
| [Island map](screenshots/map.webp) | |
| [Career Avenue work experience plaques](screenshots/career.webp) | |
| [Outlier AI on Career Avenue](screenshots/experience.webp) | [Mobile view of IMP Solutions](screenshots/experience-mobile.webp) |
| [Stock Portfolio Tracker exhibit](screenshots/project.webp) | |
| [Interactive harbour network](screenshots/experiment.webp) | |
| [Contact Harbour after dark](screenshots/harbour-night.webp) | |
| [Conventional HTML portfolio](screenshots/text-portfolio.webp) | |

![The rover overlooking Contact Harbour on a rainy night](screenshots/harbour-night.webp)


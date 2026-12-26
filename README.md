# Orrery Autoclave — G0645

**Orrery Autoclave** is a single-screen 2D steampunk-celestial adventure game built with pure HTML5 Canvas, CSS3, and Vanilla ES6 JavaScript.

> Control epicycle-arm autoclave networks within brass celestial orreries to sterilize sealed trays within safe pressure bands without waking sound-sensitive sentries patrolling the central walkway, timing every adjustment around retrograde planetary arms.

---

## Game Concept

Set inside an intricate brass celestial observatory, you operate mechanical epicycle-arm autoclaves flanked by a central walkway patrolled by clockwork sound-sensitive sentries. Success relies on coordinating five interacting mechanical systems:

- **Epicycle-Arm Alignment**: Rotate each lane's articulated brass arm into the highlighted coupling tolerance arc around the autoclave port.
- **Safe-Band Pressure Control**: Regulate each chamber's manifold pressure within the labeled `SAFE` region (`LOW`, `SAFE`, `HIGH`, `CRITICAL`). Active sterilization warms the chamber and slowly raises pressure; sustained `CRITICAL` pressure causes an overpressure rupture.
- **Sealed Tray Sterilization**: Sterilization progresses only when the chamber is engaged while aligned, within the `SAFE` pressure band, and clear of retrograde planetary transit interference.
- **Retrograde Planetary Cycles**: Celestial orbits cycle predictably through `PROGRADE`, `WARNING`, and `RETROGRADE`. During retrograde phases, planetary arms reverse direction, increase arm drift, amplify mechanical adjustment noise, and temporarily block ports during direct transit sweeps.
- **Mechanical Noise & Sound-Sensitive Sentries**: Adjusting arms, pumping or venting pressure, or triggering interruptions emits visible acoustic waves. Pausing adjustments lets noise decay so patrolling sentries along the central walkway return from `SUSPICIOUS` or `ALERT` back to `PATROLLING`.

---

## Implemented Features

- **Custom 2D HTML5 Canvas Engine**: Responsive `1280 × 720` logical canvas with device-pixel-ratio scaling, aspect-ratio preservation, and accurate screen-to-logical pointer coordinate conversion.
- **Modular Vanilla ES6 Architecture**: Separated core loop, state manager, gameplay systems, entities, level configurations, programmatic Canvas renderers, and accessible UI overlays.
- **Two Distinct Playable Levels**:
  - **Level 1 — Controlled Calibration**: Guided single-lane tutorial room with contextual step-by-step guidance and an initial pre-retrograde calibration window.
  - **Level 2 — Divided Orbits**: Split-lane dual-target challenge across West and East orreries with tighter alignment tolerances, continuous retrograde cycling, two patrolling sentries, and an orbital time limit.
- **Dual Keyboard & Mouse Controls**: Full keyboard support alongside clickable/holdable bottom-deck brass controls, clickable HUD utilities, direct click-to-select orreries, and click-to-engage autoclave chambers.
- **Complete State Architecture**: `MENU`, `HOW_TO_PLAY`, `LEVEL_INTRO`, `PLAYING`, `PAUSED`, `LEVEL_COMPLETE`, `GAME_OVER`, and `VICTORY`, with instant zero-reload restart (`R`).
- **Real-Time Telemetry HUD & Visual Feedback**: Orbital phase countdown dial, noise and sentry awareness meter, per-lane vertical pressure columns, bottom segmented manifold gauge, expanding sound-wave ripples, alignment lock rings, and steam particles.
- **Procedural Web Audio API Feedback**: Optional synthesized clockwork sound effects with persistent mute toggle (`M` or UI button), initialized after user interaction.

---

## Technologies Used

- **HTML5** (Semantic structure & Canvas element)
- **CSS3** (Custom properties, responsive viewport framing, accessible focus states)
- **Vanilla JavaScript (ES6 Modules)** — zero frameworks, zero bundlers, zero npm dependencies
- **HTML5 Canvas 2D API** (Programmatic brass sprites, offscreen background caching, transforms)
- **Native Browser APIs** (`requestAnimationFrame`, Web Audio API, `localStorage`)
- **Git & GitHub**

---

## Controls

| Input | Action |
|---|---|
| `A` / `D` or `Left` / `Right` Arrow | Rotate selected epicycle arm counter-clockwise / clockwise |
| `W` / `S` or `Up` / `Down` Arrow | Increase / vent selected autoclave chamber pressure |
| `Space` / `E` | Engage or disengage sterilization on selected chamber |
| `Tab` / `Q` | Switch active autoclave lane (Level 2) |
| `P` / `Escape` | Pause or resume gameplay (also closes How to Play) |
| `R` | Instant restart of the current level |
| `M` | Toggle procedural audio mute |
| `Enter` | Confirm focused button or advance intro/summary screens |
| **Mouse Click on Orrery** | Select that autoclave lane |
| **Mouse Click on Chamber** | Select lane and toggle sterilization when ready |
| **Mouse Hold on Deck Buttons** | Continuously rotate arm (`◀ A` / `D ▶`) or adjust pressure (`▼ S` / `W ▲`) |
| **Mouse Click on Top HUD** | Toggle audio (`SFX`/`MUTE`), Pause, or Instant Restart |

---

## Gameplay Instructions

1. Select an active lane (Lane A is selected automatically; switch between Lane A and Lane B in Level 2 using `Tab`, `Q`, or clicking either orrery).
2. Rotate the epicycle arm (`A`/`D` or `←`/`→`) until the tip locks inside the green coupling arc on the autoclave port.
3. Adjust chamber pressure (`W`/`S` or `↑`/`↓`) into the teal `SAFE` band on the manifold gauge.
4. Engage sterilization (`Space`, `E`, or click the chamber / `ENGAGE` lever).
5. Keep the arm aligned and gently vent pressure (`S`) as active sterilization warms the chamber.
6. Watch the **Noise** meter and **Orbital Cycle** dial—pause adjustments briefly if a central walkway sentry turns suspicious (`?`) or alert (`!`), and time trim adjustments around `RETROGRADE` reversals.
7. Sterilize all required sealed trays (`1/1` in Level 1, `2/2` in Level 2) to complete the expedition.

---

## Level Overview

### Level 1 — Controlled Calibration
- **Focus**: Controlled tutorial room to master basic epicycle-arm alignment and safe-band pressure control before retrograde planetary arms begin cycling.
- **Setup**: Single active West Wing autoclave (`TRAY A-01`), East Wing Reserve Bay with dynamic 5-step contextual tutorial card, generous alignment tolerance (`16°`), wide safe pressure band (`34–70 kPa`), 20-second pre-retrograde calibration window, and one patrolling walkway sentry.

### Level 2 — Divided Orbits
- **Focus**: Split-lane dual-target challenge across West and East brass celestial orreries under tighter timing without waking patrolling sentries.
- **Setup**: Two active split lanes (`TRAY A-01` and `TRAY B-02`), tighter alignment tolerances (`12°`), narrower safe bands (`38–64` and `40–65 kPa`), immediate continuous retrograde cycles, two offset sentries patrolling the central walkway, and a 2:15 (`135s`) orbital sterilization window.

---

## Project Structure

```text
orrey autoclave/
├── index.html
├── README.md
├── .gitignore
├── css/
│   ├── style.css
│   ├── layout.css
│   ├── menu.css
│   └── responsive.css
└── js/
    ├── main.js
    ├── config.js
    ├── core/
    │   ├── CanvasManager.js
    │   ├── Game.js
    │   ├── GameLoop.js
    │   └── GameState.js
    ├── entities/
    │   ├── Autoclave.js
    │   ├── EpicycleArm.js
    │   ├── SealedTray.js
    │   └── Sentry.js
    ├── levels/
    │   ├── LevelManager.js
    │   ├── level1.js
    │   └── level2.js
    ├── rendering/
    │   ├── BackgroundRenderer.js
    │   ├── EffectsRenderer.js
    │   ├── HUDRenderer.js
    │   ├── MenuRenderer.js
    │   ├── OrreryRenderer.js
    │   └── SpriteRenderer.js
    ├── systems/
    │   ├── ArmSystem.js
    │   ├── AudioSystem.js
    │   ├── AutoclaveSystem.js
    │   ├── CollisionSystem.js
    │   ├── InputManager.js
    │   ├── NoiseSystem.js
    │   ├── OrrerySystem.js
    │   ├── PressureSystem.js
    │   ├── RetrogradeSystem.js
    │   ├── SentrySystem.js
    │   └── SterilizationSystem.js
    ├── ui/
    │   ├── Menu.js
    │   ├── Notifications.js
    │   ├── PauseMenu.js
    │   └── Tutorial.js
    └── utils/
        ├── colors.js
        ├── helpers.js
        └── math.js
```

---

## How to Run Locally

Because the project uses native ES6 JavaScript modules (`<script type="module">`), modern browsers require serving the static files over HTTP rather than opening `index.html` via `file://`.

Start any lightweight static file server from the project root—for example, using Python's built-in static file server (used strictly to serve static HTML/CSS/JS files, not as an application backend):

```bash
python -m http.server 8000
```

Then open your desktop browser to:

```text
http://localhost:8000/
```

No package installation, build step, or backend server is required.

---

## Verification & Browser Compatibility

- Designed for modern desktop browsers supporting HTML5 Canvas 2D, CSS3 custom properties, ES6 modules, and Web Audio API (e.g., current Chromium, Firefox, Edge, and Safari desktop releases).
- Automated static import/export graph validation, `1280 × 720` layout bounding-box checks, and headless ES6 runtime simulations verified all 32 modules, state transitions, boundary conditions, failure triggers, instant restart resets, and full Level 1 and Level 2 completion flows.
- Interactive desktop browser DevTools testing should be performed locally by launching the static server above and opening the game in your preferred desktop browser (automated Chrome DevTools attachment was not active in the development environment).

---

## Future Improvements

- Optional colorblind-friendly pattern fills on gauge bands and orbital phase arcs.
- Additional celestial chambers or custom sandbox parameter presets.
- Subtle ambient clockwork tick bed alongside the procedural sound effects.

---

## License

No license file has been added yet. All rights remain with the repository owner until a license is explicitly chosen.

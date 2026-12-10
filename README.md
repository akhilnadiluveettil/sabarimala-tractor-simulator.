# V1.7 update
Space or P toggles parking brake. The supplied Ganapathi Nadayil Thengayudachu recording is the default looping soundtrack. Playback starts on user interaction; change volume or choose another track in settings. The WebGL edition adds procedural terrain textures and contact shadows; the software fallback adds grain and more scenery. These are original procedural models, not photorealistic assets. Permission is needed for public music distribution.

# Release candidate 1.0

Read [RELEASE_NOTES.md](RELEASE_NOTES.md) for the latest installation, hosting, and testing information. The following is the V0.5 historical guide.

# Sabarimala Tractor Simulator — v0.5 / Milestone 5

Free, original 3D browser prototype. The 911 m mountain route is fictional and Sabarimala-inspired. The red tractor is based on visual cues from the supplied photograph, not measured specifications. The rear trailer is a prototype design.

## Play without installing dependencies
Open `play-offline.html` in a WebGL-enabled Chrome or Edge browser. On Android, download and open the HTML in a browser supporting local HTML; landscape recommended. No network assets or paid services. If local HTML fails, serve the project on your PC and use the Vite network URL on your phone.

## Developer setup
Install Node.js 22.12+ and open the extracted folder in VS Code:

```sh
npm install
npm run dev
```
Open http://localhost:5173 (or the URL printed by Vite). For production: `npm run build`, then `npm run preview`. For tests: `npm test` (no dependencies required). Regenerate standalone HTML after changes: `python scripts/build-offline.py` (Windows: `py scripts/build-offline.py`).

## Mission 01: Goods transport
1. Select cargo: supply boxes (1,200 kg), food (850 kg), or materials (1,600 kg); these masses are fictional gameplay values.
2. Start journey. Attach the parked trailer, then load goods. Detach is available only before loading. Attachment is a staged action, not a free-driving hitch alignment simulation.
3. Drive to the destination. W/Up accelerator, S/Down/Space brake, A/D or left/right steer, 1–5 gears, R reverse, N neutral, C camera, P/Esc pause, E mission action. Mobile controls support holding.
4. Stop at the final delivery marker and press Unload. Reaching the end alone does not finish the mission.
5. Review score: 75% cargo condition + 25% time-weighted stability minus 3 points per recovery, clamped to 0–100. Time is recorded but not scored. Fuel is a scaled gameplay resource, not actual consumption data; stop and request emergency fuel if empty.

Continue Journey restores saved mission state, cargo selection, position, fuel and scores. Autosave every five seconds of active gameplay, plus pause, mission actions and page hide. Save is local to the browser/origin and may be unavailable for local file URLs/private browsing. Starting a new journey replaces the previous save. The garage shows the single playable tractor and trailer; fullscreen settings work where browser allows. Settings now include weather, rendering resolution, audio levels, steering and camera sensitivity. Cargo choices share the same placeholder crate visuals; actual mass changes. Cargo geometry is hidden when unloaded.

## Source modules
- `src/game/mission.js`: shared mission state machine, fuel, scoring, save validation and visual state.
- `src/game/drive.js`: kinematic vehicle/trailer solver and slope/load effects.
- `src/game/world.js`: original road, terrain, forest, loading yards and procedural meshes.
- `src/game/Scene.tsx`: React Three Fiber scene and kinematic Rapier colliders.
- `src/game/webgl.js`: standalone WebGL renderer.
- `src/components/HUD.tsx`, `src/store/gameStore.ts`: React menu, HUD and state.
- `scripts/offline-template.html`, `src/game/offline.js`: standalone menu and controller.
- `scripts/*.test.js`: shared numerical driving and mission tests.

## Milestone 5 — environment and audio
- Five weather/lighting presets: day, cloudy, monsoon rain, fog, night. Rain is a screen overlay; weather does not affect traction. Night lighting and fog change the 3D renderer.
- H / Horn and L / Lights: procedural horn and forward headlight illumination. Both available as touch buttons.
- Engine tone changes with RPM and throttle; synthesized wind, rain, rolling/brake sounds, gear shift and occasional bird chirps. Independent engine, environment and UI/horn volume. Browser audio unlocks on Start/Continue or Horn. Audio is muted during pause except explicit horn.
- Low/medium/high graphics resolution caps (0.75/1/1.5 device pixel ratio); settings persisted separately from mission progress. Steering and camera sensitivity are adjustable. Vehicle meshes have added steel carrier ribs and reflectors. No paid assets.
- Shared modules: `src/game/polish.js`, `src/game/audio.js`, React settings UI in `src/components/Polish.tsx`.

## Verification and limitations
28 automated Node tests pass: 22 existing tests plus six settings, environment and audio fallback tests. Standalone JavaScript and TS/TSX syntax checked. Chromium software EGL initialization still fails here, so rendered weather, actual sound playback, Android gameplay and dependency-aware React build are not verified. Weather, headlight and audio systems are implemented but not visually/audibly tested. No dynamic shadows, real texture assets, rain grip or full dynamic Rapier hitch; existing vehicle solver remains kinematic. Scenery is not independently collidable. Loading/unloading remains button-driven. Route is fictional. Next: release verification and performance testing.

## V1.2 transmission update
The former dropdown has been replaced by direct R/N/F buttons and sequential +/− controls. F selects first gear, Q/Z shift up/down, and R/N/1–5 still work. Direction changes against movement are rejected above 0.2 m/s. Neutral removes engine traction but does not act as a parking brake. Downshifts preserve momentum and apply progressive engine braking. The reference diesel audio remains included. The transmission and previous regression tests pass (39 total); Chromium smoke tests passed in desktop and emulated portrait/landscape viewports using the software renderer. Native Android, React dependency build and WebGL are not verified.

## V1.3 reference-inspired environment update

Open `play-offline.html` directly, or serve `release/` as a static website. For developer mode run `npm install` and `npm run dev`; `npm test` runs the automated suite. Use `python scripts/build-release.py` (Python and Pillow) to rebuild the static edition.

New: original low-poly Pamba river/ghats and shrine structures; Sannidhanam-inspired golden-roofed shrine, steps and courtyard; brown rough road with ruts, surface variation, rolling resistance and visual vibration; roadside railings, lighting poles, shops and animated pilgrims with head bundles or prasadam containers. Pilgrims stay outside the driving lane. Select any of four shop delivery missions or a separate downhill return to Pamba (empty crates) from the cargo menu. Existing diesel sample and gear buttons are preserved. Delivery actions require stopping near the selected route distance.

Verification: 43 Node tests pass; Chromium software-renderer browser smoke checks at 960x540, 844x390, 390x844 pass; shop unload UI verified. Screenshots use debug positioning to show landmarks, not a continuous human driving session. WebGL, actual Android hardware, React production build and PWA installation not verified. Geometry is low-poly and fictional, not survey-accurate. Shops and people are not physically interactive apart from location-based delivery; no collision bodies for pedestrians/shops, no spoken chants or Malayalam signboards yet. Roughness is visual and simple drag, not full suspension or mud physics. River is static. Existing supplied recording needs permission for public redistribution.

## V1.4 — Pilgrims and wildlife
Rounded procedural pilgrim models with four walking poses, groups of three including child-size models, varied clothing, head bundles and prasadam containers. Pilgrims stay outside the drivable corridor. Elephant groups with calves, monkey troops and deer move on scripted forest paths, at least 9 m from the road center. Additional rounded foliage and rocks. Software mode caps nearby crowd rendering to reduce load. No wildlife collision/avoidance AI or photorealistic assets; real-device performance and WebGL/React builds are unverified. All 46 logic tests passed. Desktop and mobile landscape software-renderer gear smoke tests passed on the initial V1.4 revision; portrait timed out. Engine sample requires permission before public distribution.

## V1.6 public address and music
Roadside speakers play six original synthesized Malayalam clips with distance attenuation. Example pooja timings are fictional, not actual temple information. Use Settings → Choose your music to play a local audio file; selection lasts for the session and music ducks under announcements. No music track is bundled. Engine volume is independent.


## V1.8 multiplayer
Read MULTIPLAYER.md. Start the updated browser edition with `npm start`; no dependency installation is needed. The React development entry is a legacy prototype.

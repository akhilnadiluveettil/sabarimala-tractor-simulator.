# V3.0.3 release report

V3.0.3 carries forward the V3.0.2 gameplay build and adds the About/branding work listed at the end. The terrain, mission, route and system changes below were already in V3.0.2; they are included in this package, but they are not new V3.0.3 gameplay changes.

## Terrain and arrival

The old route-side placement and landscape could disagree on elevation. V3.0 builds one terrain surface and interpolates the exact mesh triangles for placement. The fine grid covers the road and facilities. A coarser continuous perimeter extends the mountain backdrop. Both WebGL and Canvas use that landscape. Paved shoulders connect to the earth, and the summit courtyard sits on a graded terrace with food, rest and water buildings. Stone steps, seating and railings surround the summit pond. Sannidhanam is a fictional, Kerala-inspired layout.

## Route and gameplay

The road centreline measures 2,000 m in three dimensions. Nine switchbacks lead to a level final approach. A compact and expandable map follows the actual road and shows the destination, crossings, landmarks and online drivers. Expanded controls support zoom and close. Players can hide the mini-map or select a compact HUD. Start a fresh journey for the revised geography. V2.5 saves remain stored under their old key. Settings and cargo choices retain their original keys.

Choose Safe pilgrim delivery to drive the safety mission. Three groups can cross when approaching vehicles have left a gap. Their departure timestamps are shared in online rooms. Tractor and trailer contact triggers failure and a retry from the last eligible 250 m checkpoint. The results include cargo condition, crossing encounters, collisions, safety score and a collision-free bonus.

Automatic weather cycles through sun, cloud, light rain and heavy rain. Sky colour, fog and light blend between stages. Online rooms follow synchronized time. Rain uses bounded particle counts, gradual wetness and drying, projected wheel spray and pond ripples. Low, Medium, High, Ultra and automatic resolution options are available. WebGL culls spatial batches of terrain, road and props.

## Preserved features

Five camera modes including 360-degree orbit and free movement, silencer exhaust, soft horn, wheel and hitch animation, multiplayer interpolation, yielding traffic, keyboard and touch controls, room voice and audio relay are present. The existing wildlife populations include elephant families and isolated tigers.

## V3.0.2 screenshot bug fixes (carried forward)

V3.0.2 narrowed the Pamba river and clips the water surface against the actual ground contour. The terrain now forms a gradual riverbank. Water is excluded from tree and wildlife spawning. The mobile expanded action menu is fixed to the viewport with a width cap and safe-area spacing, so controls remain on screen. Sign letter glyphs and signpost placement are checked.

A Settings control accepts up to six user-provided male Malayalam recordings in the displayed caption order. The audio clips are kept in browser storage and played in place of the existing PA clips. No new human recording is bundled. A real human performance cannot be generated inside this workspace. The recordings must come from an available human speaker. Built-in clips remain as fallback.

## Verification

- Production and standalone builds generated successfully. All 19 Node tests passed, including shoreline bounds, river to road clearance, sign glyphs and viewport menu sizing.
- The geometry test compared sampled terrain triangles against object-placement heights and checked road clearance at three lateral positions every 2 m.
- A simulated driver hauled 1,600 kg through all nine bends with the production tractor and trailer physics and stopped in the unloading zone.
- Tests cover wildlife separation, crossing starts, tractor and trailer contact, close passes and checkpoint retry. Multiplayer tests cover ordered updates, packet gaps, interpolation, trailer geometry, separate spawn positions and yielding traffic. Audio tests cover soft horn PCM, bidirectional relay, voice negotiation and room isolation.
- On Windows desktop Chrome the offline game initialized WebGL, attached a trailer, loaded cargo, showed a live destination and opened the expanded route map. The final packaged HTML was reloaded and reached Ready in WebGL.
- Selection persistence and the offline and hosted scripts are covered by automated checks. ZIP contents were read back and verified using CRC.

## Performance and open acceptance checks

The QA desktop reported an AMD Ryzen 7 5800HS with Radeon Graphics. A short windowed WebGL sample at the loading yard showed 60 animation callbacks per second with a loaded trailer. This was measured before the final rendering refinements. It is a frame-callback sample, not a route-wide GPU benchmark. Physical Android and iOS frame rates, heat, memory over long sessions and two-device microphone capture remain unmeasured. Test your phone and laptop on the same HTTPS room before promoting to production.

The package uses procedural stylized meshes. Photorealistic vegetation, full physically based materials, animated foliage, simulated puddle depth, thunder, full building collision volumes, and motion capture for drivers remain outside this build. The tests do not establish that every object is visually clear from every camera, every pilgrim avoids every vehicle, or every network remains smooth. Existing roadside pilgrims and designated crossing groups have different behavior. The safety mission checks the crossing groups. Pedestrian collision with other online players is evaluated by each driver's own mission.

## Files and deployment

Core changes are in release/index.html, src/game/world.js, src/game/crossings.js, server.mjs, scripts/build-offline.py and scripts/route.test.js. The oversized river strip and clipped action menu fixes were part of V3.0.2 and are carried into this V3.0.3 package. V3.0.3 adds the About/branding changes below. The offline page was regenerated, and the package metadata, manifest and service worker cache use V3.0.3.

1. Extract the ZIP. The project root contains package.json and server.mjs.
2. Upload the extracted contents to a new GitHub branch. Open a pull request into your deployment branch and review the game checks.
3. On Render use a Node web service, select the branch containing this release, use npm ci as the build command and npm start as the start command. The server reads PORT. Use one service instance because rooms are held in memory.
4. Open the service's HTTPS URL on each device and use the same room code. Allow microphone access separately on each device. Render deployment and the GitHub merge were not performed in this build.
5. For a local check, npm test runs the suite and npm start serves the multiplayer game. Opening play-offline.html starts the standalone game. Python 3 is used only when regenerating bundled HTML.


## V3.0.3 changes

- Added a short, non-blocking Zingronix startup splash and main-menu footer.
- Replaced the outdated About copy with game details, current version, developer credits, feature list, copyright year and fictional-simulation disclaimer.
- Added About Game navigation in Settings and a return-to-previous-page button.
- Used a compact Zingronix text mark because no standalone Zingronix logo was present in the supplied build.

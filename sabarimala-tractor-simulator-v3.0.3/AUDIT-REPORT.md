# Sabarimala Tractor Simulator V3.0.3 — Audit Report

**Audit date:** 12 December 2026  
**Audited build:** V3.0.3 (Zingronix branding update)

## Summary

Version clarification: V3.0.2 is the latest complete gameplay baseline in the workspace. V3.0.3 packages that same gameplay plus the requested About/branding update; it does not contain new gameplay fixes. The production HTML and offline HTML were rebuilt. All 19 existing automated tests passed. Static release checks found all 10 menu navigation targets resolve to an existing page; all 33 ID-bearing static buttons have a direct script reference. Branding checks passed for the splash, home footer, About page, Settings link, version, copyright year, disclaimer and return button.

No reproducible gameplay defect was identified by the available automated tests or static checks in this pass. No unverified runtime feature is marked as passed. This was a code and test audit, not a complete visual/device certification.

## Verified

- Production/offline build completed with `npm run build`.
- Regression suite: 19 passed, 0 failed.
- Route tests cover the continuous 2,000 m route, nine hairpins, loaded uphill driving, unloading, terrain grounding, bounded river geometry, crossings, wildlife separation and collision/retry behavior.
- Multiplayer tests cover state interpolation, packet gaps, departure handling, room spawn assignment, stale-write rejection, traffic yielding and remote tractor/trailer synchronization.
- Voice tests cover relay room isolation, opt-in audio delivery, mute/room isolation, late microphone enable and local/remote playback routing.
- Button and navigation static scan: 33/33 ID-bearing buttons referenced; 10/10 navigation targets map to a declared page.
- Branding static scan: About content, dynamic version/year, fictional-simulation notice, Settings entry, back action, non-blocking splash and responsive About CSS are present.
- The V3.0.3 package includes both `release/index.html` and generated `play-offline.html`.

## Not verified in this environment

- A live visual playthrough from every camera angle. The available in-app browser could not connect to the local game server, and the local server was not reachable across the isolated command/browser boundary.
- The requested representative mobile, tablet, desktop and ultrawide resolutions, orientation changes, browser safe areas, and touch-control overlap.
- Chrome/Edge/Firefox/Safari/Samsung Internet and Android WebView or APK behavior.
- Real device microphone permissions, mobile voice chat, network reconnection, host departure and multi-device end-to-end sessions.
- FPS/frame-time, CPU/GPU/RAM, bandwidth, extended-session memory growth, and before/after visual captures; no target device or performance instrumentation was available.
- The full 2 km visual inspection, every weather/camera setting, and all mission flows in a playable browser session.

## Known limits and next validation

The project is primarily a large single-file HTML game with generated offline HTML. The automated suite exercises route and multiplayer logic, but does not replace a rendered browser/device QA pass. No APK package is present in the repository. A real device/browser session is still required to assess the reported sky-coloured terrain gaps, UI cropping, camera clipping, visual scale, and mobile voice behavior. These items are not claimed fixed by this audit.

## Files

The release uses `release/index.html`, source helpers under `src/game/`, the generated `play-offline.html`, existing scripts under `scripts/`, `server.mjs`, and the PWA manifest/service worker. This audit pass added this report; it did not make speculative terrain or physics changes without a rendered reproduction.

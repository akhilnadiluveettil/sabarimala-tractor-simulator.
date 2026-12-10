# Sabarimala Tractor Simulator V1.8 — Multiplayer edition

## Quick start (Windows / Linux / macOS)
1. Install Node.js 22 or newer if you do not already have it.
2. Extract this ZIP to a normal folder (do not run from inside the ZIP).
3. In that folder open a terminal and run `npm start` (no npm install required for this static multiplayer edition). Windows users can double-click `START-MULTIPLAYER.bat`.
4. Open http://localhost:8080. Choose **Online multiplayer**, type a driver name, choose a Malayalam tractor name, and select **Create room**.
5. Copy the six-character code or invite link. Friends must open the SAME server's reachable web address, select Online multiplayer, enter their names, and join. An invite link opens the room screen and fills the code, but does not join without the user's click.
6. Back to main menu → Start journey → attach trailer and load cargo. Each player has their own mission and fuel. Up to eight drivers can join one room.

## Play with friends over Wi-Fi or the internet
- Same Wi-Fi: run `ipconfig` on the host PC and find its IPv4 address. Friends open `http://HOST-IP:8080` and enter the room code. Allow Node.js on the private network in Windows Firewall if prompted. A localhost invitation only works on the host PC; send friends the reachable server address with `?room=CODE` instead.
- Internet: deploy this Node server to a suitable Node.js host, or use a private network/tunnel that you control. All friends must use the same HTTPS/public server URL. Static-only hosting (including GitHub Pages) cannot provide the multiplayer API. Free hosting is subject to provider restrictions. No public server is deployed by this package. Do not publish music or audio recordings unless you have the required rights.
- Server listens on `PORT` or 8080. Rooms are stored in memory, disappear on server restart, and are cleaned up when inactive (45-second player timeout). Room codes are convenience invitations, not strong access control. Player tokens protect state updates; there is no account, anti-cheat or public matchmaking. Server is a prototype for private friends, not a hardened production service.
- If you only want single-player, open `play-offline.html`; no server or internet is required. The traffic simulation still works. Select a tractor name in the online menu even when offline, then return to the main menu.

## Changes in V1.8
- Code/link room creation and joining, 8 players per room, server-mediated tractor/trailer snapshots at about 4 updates/second. Other players' display names and cargo appear above their vehicles. The local player sees their name in the room status badge.
- Scripted incoming/outgoing AI tractors, with varied supplies, food sacks, construction sacks, water containers, empty crates and empty trailers. AI follows opposite sides of the road with a local proximity braking aid. This is not full dynamic traffic or server-authoritative collision physics.
- Seated 3D driver meshes, Malayalam tractor names as projected front nameplate decals in both renderers. Malayalam fonts depend on installed device fonts. The nameplates may be hidden by nearby geometry or too small at a distance.
- All V1.7 offline features and supplied audio retained.

## Validation
`npm test` runs 62 tests including server creation, joining, state sync, room isolation, token rejection, leave, traffic, cargo models and previous gameplay. Browser smoke test used in-memory HTML and reduced-detail software rendering with an injected peer. Direct localhost navigation was blocked by the test browser; actual two-browser multiplayer over a real network, Android, WebGL and React production build are unverified. The updated game is the static/offline renderer; the legacy React prototype in src is included for reference and is not the multiplayer entry point. Use `npm start`, not `npm run dev`, for the online game.

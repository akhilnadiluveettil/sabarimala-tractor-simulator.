# Sabarimala Tractor Simulator V3.0.3

Press C or tap the camera button to cycle Chase, High, Driver, 360° Orbit and Free move. Drag to look. In Orbit, pinch or scroll to zoom. In Free move, use I/J/K/L to travel and U/O for height, or slide two fingers to travel and pinch to change altitude.

See [the V3.0.3 release report](RELEASE-REPORT.md) for terrain, mission, weather and map changes, test results and Render settings.

## Run the game

- **Offline.** Open `play-offline.html` in a browser and select **Start Journey**.
- **Multiplayer.** Use Node.js 20 or later. Run `npm start`, open `http://localhost:8080`, and create or join a room. Start the server once for all players. Remote players must open the same hosted address.
- **Hosting.** Deploy as a Node web service with `npm start` and the host-provided `PORT`. Serve HTTPS for mobile microphone access. GitHub can host the source and the offline build. Online rooms and voice signaling require the Node server.
- **Voice.** Open the voice controls in a room and allow microphone access. The server supplies STUN by default. For networks needing a relay, configure `TURN_URL`, `TURN_USERNAME` and `TURN_CREDENTIAL` on the host. Use short-lived TURN credentials from your provider when available.

## V2.5 changes

Updated forest canopy, road shoulders and animal meshes. Multiplayer now holds peers through packet gaps, orders driver updates, and gives new arrivals separate starting positions. The horn plays locally and signals nearby drivers. Camera, cargo, audio preferences and voice controls are remembered per browser. Voice uses negotiated bidirectional audio and a room-scoped server relay when a direct call is unavailable. The relay buffers short audio frames in memory. A physical phone-to-laptop microphone test remains pending.

## Earlier changes

- Sends vehicle snapshots every 100 ms with a playback buffer and short, bounded extrapolation. Tractor and trailer pitch, headings, steering, wheel travel, brake lights and cargo follow the buffered state. Trailer interpolation maintains the drawbar length after attachment.
- Oncoming traffic eases off, moves toward the shoulder, stops when its lane is blocked, and resumes once clear. Online rooms share server-simulated traffic. Offline driving runs the same traffic rules locally.
- Replaces the horn with a short, softer two-tone beep. Touch devices start on Low graphics, with capped rendering resolution and 30 FPS on Low. The simulation continues at 60 Hz during play.
- Restores server startup, adds the missing install manifest and icons, and updates the offline cache version. The existing journey-save format and WebRTC voice controls are retained.

## Development and checks

```sh
npm ci
npm run build
npm test
npm start
```

The build requires Python 3.10 or later. The editable browser entry is `release/index.html`. The build inserts the shared route, traffic and snapshot modules and regenerates `play-offline.html`. GitHub Actions checks the generated files and runs the tests.

Automated checks cover both browser bundles' JavaScript syntax, shared traffic stopping and resuming, interpolation across heading wrap and reverse travel, trailer drawbar length, a two-client room exchange, install assets and authenticated voice signaling. For device acceptance, join one HTTPS room from two devices. Check tyre movement during forward and reverse driving, front steering, trailer attachment and turns, traffic yielding, touch controls, horn loudness and two-way voice. The two-phone run and live audio were not verified during this build.

The embedded V2.0 recordings and music remain in the supplied game. Verify their redistribution rights before making the repository public.

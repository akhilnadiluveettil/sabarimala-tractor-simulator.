# Sabarimala Tractor Simulator V3.0.3

**Version status:** V3.0.2 is the gameplay baseline. V3.0.3 is built from that complete game and adds the Zingronix splash, main-menu footer, and About Game page. It does not claim additional gameplay or A–Z visual fixes beyond V3.0.2.

Press C or tap the camera button to cycle Chase, High, Driver, 360° Orbit and Free move. Drag to look. In Orbit, pinch or scroll to zoom. In Free move, use I/J/K/L to travel and U/O for height, or slide two fingers to travel and pinch to change altitude.

See [RELEASE-REPORT.md](RELEASE-REPORT.md) for inherited V3.0.2 gameplay, the V3.0.3 branding changes, test coverage and remaining validation limits.

## Run the game

- **Offline:** Open `play-offline.html` in a browser and select **Start Journey**.
- **Multiplayer:** Use Node.js 20 or later. Run `npm start`, open `http://localhost:8080`, and create or join a room. Start one server for all players. Remote players must open the same hosted address.
- **Render:** Create a Node web service connected to the GitHub branch containing the extracted project. Use `npm ci` as the build command and `npm start` as the start command. The server reads the host-provided `PORT`. Use one service instance because multiplayer rooms are held in memory. HTTPS is required for mobile microphone access.
- **Voice:** Join the same HTTPS room on both devices and allow microphone access on each. For networks requiring a relay, configure `TURN_URL`, `TURN_USERNAME` and `TURN_CREDENTIAL` on the host.

## Version history

- **V3.0.3:** About Game screen with current version/year, credits, features and fictional-simulation disclaimer; About entry in Settings; short non-blocking Zingronix splash; Zingronix main-menu footer. This is a branding/documentation update based on V3.0.2.
- **V3.0.2:** Full gameplay baseline with the 2 km route, nine hairpins, terrain/river work, safe delivery mission, weather, map/HUD options, traffic, wildlife, cameras, multiplayer synchronization and voice systems. See the release report for the detailed scope and tests.

## Build and checks

```sh
npm ci
npm run build
npm test
npm start
```

The build requires Python 3.10 or later. The editable browser entry is `release/index.html`; the build regenerates `play-offline.html`. GitHub Actions runs the game checks.

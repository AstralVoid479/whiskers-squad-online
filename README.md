# Whiskers Squad — Update 1 (alpha)

This package is a patched Update 1 build of the supplied Whiskers Squad Online alpha. It contains HTML/JavaScript game changes and the Node.js + Socket.IO room server.

## Included in this patch

- Host-only multiplayer pause. A non-host pause request is rejected; the room receives the `Game paused by Host` notification when the host pauses.
- Host-only multiplayer restart, broadcast to all clients. Restart also clears the Game Over / Pause modal.
- Join/leave notifications for players in the room.
- Spectator release and server-side atomic assignment of the next free character when leaving Spectator mode. If none is free, the player remains a spectator.
- Server-side character claiming remains atomic, preventing two clients from claiming the same character at once.
- Spectators do not send movement/ability input because the server has no assigned character for them; observing does not transfer ownership.
- Keyboard ability shortcuts are ignored while an input, textarea, select, or contenteditable element is focused.
- Chat stays closed initially and is positioned below the top HUD. The multiplayer panel (labelled Console in the game UI) opens at startup as requested in the Update 1 bonus notes and collapses after entering a room.
- Bath Car boarding no longer clears existing seat assignments when another cat boards; this fixes a concrete seat-state corruption path. It does not replace full multiplayer stress-testing of the vehicle.
- World snapshots include additional wave/progression/game-over state.
- The small browser client adapter now uses the server's actual character-claim and input event formats.

## Still not implemented / not verified from the full request

This is **not a complete implementation of every bullet in the supplied checklist**. In particular, the host-only Console → Extra command suite (enemy/world/wave/player/fun/server controls), full status badges for AVAILABLE/TAKEN/DEAD/SPECTATING, complete server-authoritative simulation/interpolation, reliable reconnect recovery after network loss, and cross-network live tests are not complete. Weather/day-night/arena reset and enemy spawn/progression controls are also not implemented as a complete Extra feature set.

The Bath Car issue has a specific seat-state fix, but its intermittent death report still needs reproduction and playtesting before it can be marked fully resolved.

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:3000`. For public testing, deploy the repository using the included `render.yaml`. The service uses in-memory rooms; rooms disappear when the server restarts or sleeps.

## Validation performed

- `node --check` passed for `server/server.js`.
- `node --check` passed for `client/whisker-online-client.js`.
- `node --check` passed for the inline JavaScript extracted from `public/game.html`.
- No live Render deployment or multi-device network test was performed in this environment. Install dependencies with `npm install` before running the server.


## Update 2 — Balancing Alpha

- Room capacity increased to 5 players.
- Milo swing arc widened and AI aim made more direct.
- Player ability damage increased by 15%; Hazel Bloodlust increased to 20%.
- Sugar cloud grants 20% damage reduction; Sugar AI avoids damaging floor zones while carrying allies.
- Toffi Flower Shield lasts 8.5s, fully protects allies in its aura, blocks enemy projectiles, and repels enemies.
- Stormy mode 6 is a single homing shot; Rainbow Barrage shots have light homing.
- Enemy health scaling reduced; added Mini, Frost Howler, and Prism Archer enemies.
- Boss waves choose from four boss variants.
- Enemy projectiles now have visible, outlined bullet visuals.

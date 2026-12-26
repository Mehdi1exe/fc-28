# FC 28 ULTIMATE — Full Pitch & Camera Fix 1.0

Fan-made browser football prototype. Not affiliated with EA SPORTS.


## What changed in 1.0 — full-pitch camera fix

- Fixed a critical double-scaling bug: `app.js` already publishes camera coordinates in metres, but the Three.js renderer multiplied those coordinates by the pitch scale a second time. This placed the camera outside the stadium behind the large side/end walls. The Three.js camera now consumes the published world coordinates unchanged.
- Repositioned the default TV camera to the upper side stand, inside the stadium perimeter, with a tighter broadcast field of view and gentle ball tracking.
- Reworked the wide camera to show the full regulation pitch from an elevated sideline angle.
- Kept the portrait camera above the end stand roof instead of behind its wall.
- Increased formation width so both teams use more of the 68 m pitch width and have more running lanes.
- The pitch remains a full-size 105 × 68 m football field, with 7.32 × 2.44 m goals. A 1000 × 1000 m field would be far beyond real football dimensions and would make players and goals look tiny; the fix makes the actual full-size pitch visible and playable.

## What changed in 0.9

- Added a Ronaldo legend card based on the provided HTML/CSS concept.
- Activating the card replaces the selected home team striker with Cristiano Ronaldo (#7, ST, prototype rating 99) and updates the team preview and in-match HUD.
- Fixed GLB loading: the athlete files use `EXT_meshopt_compression`; `GLTFLoader` now receives Three.js `MeshoptDecoder`.
- Service worker cache updated to 0.9 and can cache the Wikimedia card photo after its first online load.

## What changed in 0.8

- Replaced the procedural capsule/sphere footballers with licensed, rigged GLB athlete models using PBR materials and skinned animation.
- Loads up to three distinct athlete models (01, 02, 03) so the teams do not consist of identical primitive figures.
- Uses compatible idle, walk, run, cheer and other animation clips available in the models.
- Rebuilt the stadium stands as visible stepped terraces; spectator rows are no longer hidden inside solid concrete blocks.
- The Three.js scene renders a full-size 105 × 68 m pitch and 7.32 × 2.44 m goals. Camera coordinates are converted from gameplay simulation units to real metres.
- Broadcast, player and wide cameras remain available through `C` and the camera button.
- Uses Three.js 0.188.0 through a pinned CDN import map.
- GLB player assets are fetched on first online launch and cached in browser Cache Storage where the browser permits it.

## Publish to GitHub Pages

1. Unzip the package.
2. Replace the old repository root contents with every file from this folder, including `real-engine.js` and `THIRD_PARTY_ASSETS.md`.
3. Commit to `main` and use `Settings → Pages → Deploy from a branch → main → /(root)`.
4. Open the published site online once. The Three.js runtime and 3D player models are fetched and cached where supported. Close and reopen the installed app after the first successful load.
5. If an old build remains visible, close the PWA and reload the GitHub Pages URL with a hard refresh.

## CR7 legend card

The card uses a photo of Cristiano Ronaldo in Al Nassr kit from 2023. The 99 overall value is a custom FC 28 fantasy rating, not an official EA rating. Selecting the card inserts Ronaldo as the home-team striker in this prototype. The portrait does not turn the generic 3D athlete into a photorealistic Ronaldo face model. Image attribution is documented in `THIRD_PARTY_ASSETS.md`.

## Controls

- `W/S`: forward/back · `A/D`: left/right · `SHIFT`: sprint
- `SPACE`: pass · `F`: shoot · `←/→`: aim · `↑`: chip
- `E`: tackle · `J`: jump · `C`: cycle camera · `ESC`: pause

## Graphics truthfully

This version uses full rigged 3D athlete characters with embedded textures and animation support rather than the previous home-built primitive figures. The source models are optimized low-poly real-time assets, not photogrammetry scans or photoreal EA FC player scans. This is a material visual upgrade, but it does not claim to match EA FC 27's proprietary character models, motion capture, lighting, or production assets. The game package stays compact because the Three.js runtime and GLB model files are downloaded separately and cached by the browser.

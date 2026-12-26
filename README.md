# FC 28 ULTIMATE — Big Match Feel Update 1.2

Fan-made browser football prototype. Not affiliated with EA SPORTS.

## What changed in 1.2 — space, kits and movement

- Expanded the 4-3-3 and 4-2-3-1 formations across almost the full pitch width, with deeper defensive, midfield and forward lanes.
- Added a lightweight same-team player-separation pass so teammates do not pile into the same few metres around the ball, without blocking opponent tackles.
- Added visible team-coloured jersey overlays, short sleeves, shorts, socks, boots, trim and shirt numbers for all 22 players. This guarantees both teams have a clear kit even when an external model has inconsistent material names.
- Increased the normalized player height to approximately 1.90 m while keeping realistic human proportions.
- Added procedural fallback animation for models without named walk/run/idle clips: alternating leg and arm movement, lowered shoulders for T-pose exports, idle motion, jump/fall poses, sprint cycles and goal-celebration poses where the source skeleton exposes common bone names.
- Reframed TV and wide cameras from elevated positions beyond the stadium. At a 2.92:1 desktop viewport, the four pitch corners remain in the camera frustum while the pitch uses nearly the full width of the match view.
- Retained the real 105 × 68 m pitch and regulation-size goals; the camera zoom, not unrealistic field dimensions, makes the field larger on screen.
- Bumped the PWA shell and 3D model cache to 1.2.0 so GitHub Pages and installed copies replace the previous version.

## What changed in 1.1 — pitch fills the game view

- Fixed the camera placement that made the stadium appear as a small black box: the old wide camera was at x = -42 m, inside the side-stand seating rows.
- The default TV camera now sits outside and above the near stand roof at approximately (-72, 65, centreZ), looking directly toward midfield.
- The wide camera now sits at (-74, 68, centreZ), framing the full regulation pitch much larger in the game window.
- Reduced the tall solid side/end retaining walls so they no longer dominate the camera view.
- Reduced the oversized dark apron surrounding the stadium.
- Kept the pitch at realistic regulation dimensions: 105 × 68 m, with 7.32 × 2.44 m goals. The pitch now fills substantially more of the visible frame; it is not changed to an unrealistic 1000 × 1000 m.
- Updated the PWA shell cache to 1.1.0 so an installed copy fetches the corrected camera and stadium files.

## Earlier update 0.9 — CR7 legend integration

- Added a Ronaldo legend card based on the provided HTML/CSS concept.
- Activating the card replaces the selected home team striker with Cristiano Ronaldo (#7, ST, prototype rating 99) and updates the team preview and in-match HUD.
- Fixed GLB loading: the athlete files use `EXT_meshopt_compression`; `GLTFLoader` now receives Three.js `MeshoptDecoder`.
- Service worker cache was updated for the 0.9 CR7 card integration and could cache the Wikimedia card photo after its first online load.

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

## Notes on player clothing and animation

The new jersey/shorts/socks/boots layer is procedurally generated in Three.js for each of the 22 athletes and tinted from the selected team's kit palette. It is an added visual layer over the rigged athlete models; source-model meshes are retained, and the extra shell guarantees a visible team uniform even if an external GLB's material labels do not identify its shirt correctly. The procedural movement fallback drives commonly named Mixamo-style leg, arm, forearm and spine bones when the corresponding clip is not available. Exact motion still depends on the bones and animation clips provided by each external GLB.

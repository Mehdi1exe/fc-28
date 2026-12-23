# FC 28 ULTIMATE — Real Human Player Engine 0.8

Fan-made browser football prototype. Not affiliated with EA SPORTS.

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

## Controls

- `W/S`: forward/back · `A/D`: left/right · `SHIFT`: sprint
- `SPACE`: pass · `F`: shoot · `←/→`: aim · `↑`: chip
- `E`: tackle · `J`: jump · `C`: cycle camera · `ESC`: pause

## Graphics truthfully

This version uses full rigged 3D athlete characters with embedded textures and animation support rather than the previous home-built primitive figures. The source models are optimized low-poly real-time assets, not photogrammetry scans or photoreal EA FC player scans. This is a material visual upgrade, but it does not claim to match EA FC 27's proprietary character models, motion capture, lighting, or production assets. The game package stays compact because the Three.js runtime and GLB model files are downloaded separately and cached by the browser.

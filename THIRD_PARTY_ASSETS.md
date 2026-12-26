# Third-party assets and generated textures

- Three.js 0.188.0 and its GLTFLoader, MeshoptDecoder and SkeletonUtils modules are loaded from jsDelivr under the Three.js MIT license.
- Three rigged athlete models are loaded from `models.codelove.in` as documented in `real-engine.js`; their source is not bundled in the ZIP and therefore requires network access on first use.
- The 28 club-colour kit textures and stadium/material textures in `textures/` are generated specifically for this fan prototype and are genuinely referenced by the rendering code. They are not empty padding.
- Club names and player names identify real sports teams/players; ratings in this prototype are custom game-balancing values, not official ratings.

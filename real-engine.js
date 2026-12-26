/* FC 28 ULTIMATE - REAL 3D PLAYER + BROADCAST ENGINE
 * Three.js renderer, PBR stadium and rigged player models.
 * Player asset: Male Athlete 02, models.codelove.in, MIT license.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/utils/SkeletonUtils.js';

(() => {
  'use strict';

  const FRAME = document.getElementById('frame');
  const OLD_CANVAS = document.getElementById('gl');
  if (!FRAME || !OLD_CANVAS) return;

  const MODEL_SOURCES = [
    { id: 'athlete-01', url: 'https://models.codelove.in/models/sports-male-01.glb' },
    { id: 'athlete-02', url: 'https://models.codelove.in/models/sports-male-02.glb' },
    { id: 'athlete-03', url: 'https://models.codelove.in/models/sports-male-03.glb' }
  ];
  // Match dimensions mirror app.js. The camera transform remains controlled by app.js and is unchanged.
  const FIELD_W = 105;
  const FIELD_L = 160;
  const GOAL_WIDTH = 14.64;
  const GOAL_HEIGHT = 4.88;
  const SRC_W = 52;
  const SRC_L = 84;
  const sx = FIELD_W / SRC_W;
  const sz = FIELD_L / SRC_L;

  let renderer, scene, camera, fieldGroup, ballMesh, playerTemplates = [];
  let players = new Map();
  const kitTextureLoader = new THREE.TextureLoader();
  const kitTextureCache = new Map();
  function loadKitTexture(path) {
    if (!path) return null;
    if (kitTextureCache.has(path)) return kitTextureCache.get(path);
    const texture = kitTextureLoader.load(new URL(path, import.meta.url).href);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    kitTextureCache.set(path, texture);
    return texture;
  }
  let lastFrameTime = performance.now();
  let active = false;
  let resized = false;
  let appliedQualityScale = 0;
  const poseEuler = new THREE.Euler();
  const poseQuaternion = new THREE.Quaternion();
  const poseZAxis = new THREE.Vector3(0, 0, 1);

  const playerCanvas = document.createElement('canvas');
  playerCanvas.id = 'real-players-canvas';
  playerCanvas.setAttribute('aria-hidden', 'true');
  playerCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;z-index:0;pointer-events:none;visibility:hidden;';
  FRAME.insertBefore(playerCanvas, OLD_CANVAS.nextSibling);

  function setEngineLabel(text, good = false) {
    const status = document.querySelector('.online-status span');
    const dot = document.querySelector('.online-status i');
    if (status) status.textContent = text;
    if (dot) {
      dot.style.background = good ? '#54e6a8' : '#f0b857';
      dot.style.boxShadow = good ? '0 0 10px #54e6a8' : '0 0 10px #f0b857';
    }
  }

  function makeGrassTexture() {
    const tex = new THREE.TextureLoader().load(new URL('./textures/stadium-grass.jpg', import.meta.url).href);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 16;
    return tex;
  }

  function addBox(parent, x, y, z, w, h, d, material, rx = 0, ry = 0, rz = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh); return mesh;
  }

  function addLine(parent, points, material, radius = .045) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, points.length * 3), radius, 6, false), material);
    mesh.castShadow = false; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }

  function addFieldLine(parent, x1, z1, x2, z2, material, width = .09) {
    const dx = x2 - x1, dz = z2 - z1;
    const length = Math.hypot(dx, dz);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, .025, length), material);
    mesh.position.set((x1 + x2) / 2, .035, (z1 + z2) / 2);
    mesh.rotation.y = Math.atan2(dx, dz);
    parent.add(mesh);
    return mesh;
  }

  function buildPitch() {
    const group = new THREE.Group();
    const grass = makeGrassTexture();
    const pitchMat = new THREE.MeshStandardMaterial({ map: grass, color: 0xffffff, roughness: .92, metalness: 0 });
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(FIELD_W, FIELD_L), pitchMat);
    pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0; pitch.receiveShadow = true; group.add(pitch);

    const lineMat = new THREE.MeshStandardMaterial({ color: 0xf1f4e9, roughness: .8 });
    const halfW = FIELD_W / 2, halfL = FIELD_L / 2;
    addFieldLine(group, -halfW, -halfL, halfW, -halfL, lineMat);
    addFieldLine(group, -halfW, halfL, halfW, halfL, lineMat);
    addFieldLine(group, -halfW, -halfL, -halfW, halfL, lineMat);
    addFieldLine(group, halfW, -halfL, halfW, halfL, lineMat);
    addFieldLine(group, -halfW, 0, halfW, 0, lineMat);

    const centerCircle = new THREE.Mesh(new THREE.TorusGeometry(9.15, .055, 5, 128), lineMat);
    centerCircle.rotation.x = -Math.PI / 2; centerCircle.position.y = .045; group.add(centerCircle);
    const centerSpot = new THREE.Mesh(new THREE.CircleGeometry(.12, 24), lineMat);
    centerSpot.rotation.x = -Math.PI / 2; centerSpot.position.y = .046; group.add(centerSpot);

    for (const sign of [-1, 1]) {
      const goalZ = sign * halfL;
      const boxDepth = 16.5, boxW = 40.32, goalAreaDepth = 5.5, goalAreaW = 18.32;
      const boxFront = goalZ - sign * boxDepth;
      addFieldLine(group, -boxW / 2, goalZ, -boxW / 2, boxFront, lineMat);
      addFieldLine(group, boxW / 2, goalZ, boxW / 2, boxFront, lineMat);
      addFieldLine(group, -boxW / 2, boxFront, boxW / 2, boxFront, lineMat);
      const goalFront = goalZ - sign * goalAreaDepth;
      addFieldLine(group, -goalAreaW / 2, goalZ, -goalAreaW / 2, goalFront, lineMat);
      addFieldLine(group, goalAreaW / 2, goalZ, goalAreaW / 2, goalFront, lineMat);
      addFieldLine(group, -goalAreaW / 2, goalFront, goalAreaW / 2, goalFront, lineMat);
      const penaltySpot = new THREE.Mesh(new THREE.CircleGeometry(.12, 20), lineMat);
      penaltySpot.rotation.x = -Math.PI / 2; penaltySpot.position.set(0, .05, goalZ - sign * 11); group.add(penaltySpot);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(9.15, .055, 5, 72, Math.PI), lineMat);
      arc.rotation.x = -Math.PI / 2; arc.rotation.z = sign > 0 ? Math.PI : 0;
      arc.position.set(0, .045, goalZ - sign * 16.5); group.add(arc);

      buildGoal(group, sign);
      // Corner quarter-circles, four in total.
      for (const side of [-1, 1]) {
        const arcCorner = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 5, 24, Math.PI / 2), lineMat);
        arcCorner.rotation.x = -Math.PI / 2;
        arcCorner.position.set(side * (halfW - 1), .045, goalZ - sign * 1);
        arcCorner.rotation.z = side * sign > 0 ? 0 : Math.PI / 2;
        group.add(arcCorner);
      }
    }
    return group;
  }

  function buildGoal(parent, sign) {
    const goal = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0xf5f6f1, metalness: .35, roughness: .3 });
    const netMat = new THREE.LineBasicMaterial({ color: 0xe9f1f1, transparent: true, opacity: .48 });
    const z = sign * (FIELD_L / 2);
    const goalWidth = 14.64, halfGoal = goalWidth / 2, goalHeight = 4.88, goalDepth = 4.6;
    const back = sign * goalDepth;
    const postR = .095;
    for (const x of [-halfGoal, halfGoal]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, goalHeight, 18), metal);
      post.position.set(x, goalHeight / 2, z); post.castShadow = true; goal.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, goalWidth, 18), metal);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, goalHeight, z); bar.castShadow = true; goal.add(bar);
    const netPoints = [];
    const frontZ = z + sign * .09;
    for (let i = 0; i <= 16; i++) {
      const x = -halfGoal + goalWidth * i / 16;
      netPoints.push(new THREE.Vector3(x, .05, frontZ), new THREE.Vector3(x, goalHeight, frontZ));
      netPoints.push(new THREE.Vector3(x, goalHeight, frontZ), new THREE.Vector3(x, goalHeight, z + sign * goalDepth));
    }
    for (let i = 0; i <= 8; i++) {
      const y = .05 + (goalHeight - .05) * i / 8;
      netPoints.push(new THREE.Vector3(-halfGoal, y, frontZ), new THREE.Vector3(halfGoal, y, frontZ));
      netPoints.push(new THREE.Vector3(-halfGoal, y, frontZ), new THREE.Vector3(-halfGoal, y, z + sign * goalDepth));
      netPoints.push(new THREE.Vector3(halfGoal, y, frontZ), new THREE.Vector3(halfGoal, y, z + sign * goalDepth));
    }
    const netGeo = new THREE.BufferGeometry().setFromPoints(netPoints);
    goal.add(new THREE.LineSegments(netGeo, netMat));
    parent.add(goal);
  }

  function rowsForStands() { return (innerWidth || 1200) < 800 ? 9 : 15; }

  function buildStandAndCrowd() {
    const stadium = new THREE.Group();
    const concrete = new THREE.MeshStandardMaterial({ color: 0x182936, roughness: .88, metalness: .08 });
    const deepConcrete = new THREE.MeshStandardMaterial({ color: 0x0b1722, roughness: .94 });
    const seatGeo = new THREE.BoxGeometry(.52, .22, .58);
    const bodyGeo = new THREE.CapsuleGeometry(.085, .27, 3, 6);
    const headGeo = new THREE.SphereGeometry(.075, 8, 6);
    const seatTexture = new THREE.TextureLoader().load(new URL('./textures/stadium-seats.jpg', import.meta.url).href);
    seatTexture.colorSpace = THREE.SRGBColorSpace; seatTexture.wrapS = seatTexture.wrapT = THREE.RepeatWrapping; seatTexture.repeat.set(.20,.20); seatTexture.anisotropy = 8;
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x5b7182, map: seatTexture, roughness: .82 });
    const crowdMaterials = [
      new THREE.MeshStandardMaterial({ color: 0x275f8a, roughness: .88 }),
      new THREE.MeshStandardMaterial({ color: 0x9c2834, roughness: .88 }),
      new THREE.MeshStandardMaterial({ color: 0xe3e6e8, roughness: .92 }),
      new THREE.MeshStandardMaterial({ color: 0xd4ad4b, roughness: .9 }),
      new THREE.MeshStandardMaterial({ color: 0x172b3b, roughness: .9 }),
      new THREE.MeshStandardMaterial({ color: 0x438263, roughness: .9 })
    ];
    const halfW = FIELD_W / 2, halfL = FIELD_L / 2;
    const rows = rowsForStands();
    // Long stepped sideline stands surround the entire one-kilometre touchlines.
    for (const side of [-1, 1]) {
      for (let r = 0; r < rows; r++) {
        const x = side * (halfW + 12 + r * 1.35);
        const y = 2.58 + r * .91;
        addBox(stadium, x, y, 0, 1.15, .30, halfL + 18, concrete);
        addBox(stadium, x - side * .34, y + .18, 0, .12, .10, halfL + 17, deepConcrete);
      }
      // Keep the outside retaining edge low so it cannot block a broadcast view from the touchline.
      addBox(stadium, side * (halfW + 34), 1.55, 0, 1.6, 3.1, FIELD_L + 72, deepConcrete);
      if (side > 0) addBox(stadium, side * (halfW + 32.5), 24.9, 0, 2.8, .8, FIELD_L + 76, deepConcrete);
    }
    // Matching end stands, still low enough for the overhead mega-field camera.
    for (const sign of [-1, 1]) {
      for (let r = 0; r < rows; r++) {
        const z = sign * (halfL + 12 + r * 1.35);
        const y = 2.50 + r * .88;
        addBox(stadium, 0, y, z, halfW + 18, .30, 1.15, concrete);
        addBox(stadium, 0, y + .18, z - sign * .34, halfW + 17, .10, .12, deepConcrete);
      }
      addBox(stadium, 0, 6.5, sign * (halfL + 34), FIELD_W + 72, 13, 1.5, deepConcrete);
      addBox(stadium, 0, 24.0, sign * (halfL + 32), FIELD_W + 76, .8, 3.2, deepConcrete);
    }

    let seed = 44;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const crowdPoints = [];
    const addRow = (x, y, z, axis, count, span) => {
      for (let j = 0; j < count; j++) {
        const along = (j / Math.max(1, count - 1) - .5) * span + (rnd() - .5) * .22;
        const lift = (rnd() - .5) * .08;
        const color = Math.floor(rnd() * crowdMaterials.length);
        crowdPoints.push({ x: x + (axis === 'x' ? along : (rnd() - .5) * .16), y: y + lift, z: z + (axis === 'z' ? along : (rnd() - .5) * .16), color });
      }
    };
    const compact = (innerWidth || 1200) < 800;
    const sideCount = Math.ceil((FIELD_L + 18) / (compact ? 2.1 : 1.65));
    const endCount = Math.ceil((FIELD_W + 18) / (compact ? 2.1 : 1.65));
    for (const side of [-1, 1]) {
      for (let r = 0; r < rows; r++) {
        const x = side * (halfW + 12 + r * 1.35);
        addRow(x, 3.2 + r * .91, 0, 'z', sideCount, FIELD_L + 18);
      }
    }
    for (const sign of [-1, 1]) {
      for (let r = 0; r < rows; r++) {
        const z = sign * (halfL + 12 + r * 1.35);
        addRow(0, 3.1 + r * .88, z, 'x', endCount, FIELD_W + 18);
      }
    }

    const total = crowdPoints.length;
    const seatMesh = new THREE.InstancedMesh(seatGeo, seatMat, total);
    const bodyMeshes = crowdMaterials.map(m => new THREE.InstancedMesh(bodyGeo, m, total));
    const headMeshes = crowdMaterials.map(m => new THREE.InstancedMesh(headGeo, m, total));
    const dummy = new THREE.Object3D();
    const countBy = new Array(crowdMaterials.length).fill(0);
    const posBy = crowdMaterials.map(() => []);
    crowdPoints.forEach((p, i) => {
      dummy.position.set(p.x, p.y - .28, p.z);
      dummy.rotation.y = (rnd() - .5) * .18;
      dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      seatMesh.setMatrixAt(i, dummy.matrix);
      const idx = countBy[p.color]++;
      posBy[p.color].push({ ...p, idx });
    });
    seatMesh.instanceMatrix.needsUpdate = true;
    stadium.add(seatMesh);
    for (let c = 0; c < crowdMaterials.length; c++) {
      const body = bodyMeshes[c], head = headMeshes[c];
      for (const p of posBy[c]) {
        dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, (rnd() - .5) * .22, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); body.setMatrixAt(p.idx, dummy.matrix);
        dummy.position.set(p.x, p.y + .22, p.z); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); head.setMatrixAt(p.idx, dummy.matrix);
      }
      body.count = countBy[c]; head.count = countBy[c];
      body.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true;
      stadium.add(body, head);
    }

    const adBlue = new THREE.MeshStandardMaterial({ color: 0x063d69, emissive: 0x087dc4, emissiveIntensity: 1.25, roughness: .44 });
    const adRed = new THREE.MeshStandardMaterial({ color: 0x61232d, emissive: 0xc52e3e, emissiveIntensity: 1.1, roughness: .48 });
    for (const side of [-1, 1]) {
      addBox(stadium, side * (halfW + 1.5), .72, 0, .48, .85, FIELD_L + 2, adBlue);
      addBox(stadium, side * (halfW + 1.5), .72, -FIELD_L * .17, .5, .82, FIELD_L * .34, adRed);
      addBox(stadium, side * (halfW + 1.5), .72, FIELD_L * .17, .5, .82, FIELD_L * .34, adBlue);
      for (let i = -4; i <= 4; i++) addBox(stadium, side * (halfW + 22 + i * .38), 22.8 + i * .12, 0, .22, .30, FIELD_L + 18, deepConcrete);
    }
    for (const sign of [-1, 1]) addBox(stadium, 0, .72, sign * (halfL + 1.5), FIELD_W + 2, .85, .48, adBlue);

    const roofMat = new THREE.MeshStandardMaterial({ color: 0x111f2a, roughness: .74, metalness: .26 });
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x51616d, roughness: .48, metalness: .6 });
    // Keep the far-side canopy for stadium atmosphere, but leave the near touchline open.
    // A 7 m deep beam on the camera-side stand sat directly in the TV sightline and hid the field.
    const farSide = 1;
    addBox(stadium, farSide * (halfW + 31), 27.1, 0, 7, .85, FIELD_L + 74, roofMat, 0, 0, farSide * -.08);
    for (let z = -halfL - 30; z <= halfL + 30; z += 125) addBox(stadium, farSide * (halfW + 27), 25.3, z, .28, 4.8, .28, beamMat, 0, 0, farSide * .14);
    for (const sign of [-1, 1]) addBox(stadium, 0, 26.4, sign * (halfL + 32), FIELD_W + 74, .8, 7, roofMat, sign * .07, 0, 0);
    return stadium;
  }

  function buildLights(scene) {
    scene.add(new THREE.HemisphereLight(0xcbeaff, 0x243b2c, 1.35));
    const key = new THREE.DirectionalLight(0xfff0d9, 3.0);
    key.position.set(-FIELD_W * .36, FIELD_W * .72, -FIELD_L * .24); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -FIELD_W * .62; key.shadow.camera.right = FIELD_W * .62;
    key.shadow.camera.top = FIELD_L * .62; key.shadow.camera.bottom = -FIELD_L * .62;
    key.shadow.camera.near = 1; key.shadow.camera.far = 2500;
    key.shadow.bias = -0.00025; key.shadow.normalBias = .025;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x83baff, 1.0);
    fill.position.set(FIELD_W * .48, FIELD_W * .42, FIELD_L * .30); scene.add(fill);
    for (const x of [-1, 1].map(s => s * (FIELD_W / 2 + 38))) for (const z of [-1, 1].map(s => s * (FIELD_L / 2 + 38))) {
      const spot = new THREE.SpotLight(0xd8efff, 2200, 175, Math.PI / 4.0, .72, 1.25);
      spot.position.set(x, 34, z);
      spot.target.position.set(x * .52, 0, z * .52);
      spot.castShadow = false; scene.add(spot, spot.target);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 2.25, 4), new THREE.MeshStandardMaterial({ color: 0xd4e7f2, emissive: 0xa2d7ff, emissiveIntensity: 2.4, roughness: .35 }));
      deck.position.copy(spot.position); deck.lookAt(spot.target.position); scene.add(deck);
    }
  }

  function createBall() {
    const group = new THREE.Group();
    const ballTexture = new THREE.TextureLoader().load(new URL('./textures/football-leather.jpg', import.meta.url).href);
    ballTexture.colorSpace = THREE.SRGBColorSpace; ballTexture.anisotropy = 8;
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f5ee, map: ballTexture, roughness: .46, metalness: 0 });
    const black = new THREE.MeshStandardMaterial({ color: 0x10151a, roughness: .68 });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(.345, 32, 24), white);
    sphere.castShadow = true; sphere.receiveShadow = true; group.add(sphere);
    // Small black panels give the ball a real football silhouette even without a remote texture.
    const patchGeo = new THREE.CircleGeometry(.102, 5);
    for (let i = 0; i < 12; i++) {
      const phi = Math.acos(1 - 2 * (i + .5) / 12);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const n = new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
      const patch = new THREE.Mesh(patchGeo, black);
      patch.position.copy(n.clone().multiplyScalar(.339)); patch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); group.add(patch);
    }
    return group;
  }

  function chooseClip(clips, requested) {
    const normalized = name => (name || '').toLowerCase().replace(/[^a-z]/g, '');
    for (const key of requested) {
      const match = clips.find(c => normalized(c.name).includes(key));
      if (match) return match;
    }
    return null;
  }

  function teamColorHex(rgb) {
    if (!Array.isArray(rgb)) return 0x246db6;
    return new THREE.Color().setRGB(
      Math.max(0, Math.min(1, rgb[0])),
      Math.max(0, Math.min(1, rgb[1])),
      Math.max(0, Math.min(1, rgb[2])),
      THREE.SRGBColorSpace
    ).getHex();
  }

  function applyTeamKit(root, rgb) {
    const tint = new THREE.Color(teamColorHex(rgb));
    root.traverse(obj => {
      if (!obj.isMesh) return;
      obj.castShadow = true; obj.receiveShadow = true; if (obj.isSkinnedMesh) obj.frustumCulled = false;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const newMats = mats.map(source => {
        if (!source) return source;
        const material = source.clone();
        const label = `${material.name || ''} ${obj.name || ''}`.toLowerCase();
        const nonKit = /(skin|face|head|hair|eye|teeth|mouth|hand|glove|boot|shoe|sock|stud|ball|body)/.test(label);
        if (!nonKit) {
          material.color.copy(tint);
          material.roughness = Math.max(.58, material.roughness ?? .78);
          material.metalness = Math.min(.06, material.metalness ?? 0);
        }
        if ('envMapIntensity' in material) material.envMapIntensity = .8;
        return material;
      });
      obj.material = Array.isArray(obj.material) ? newMats : newMats[0];
    });
  }

  async function fetchModelBuffer(source) {
    const cacheKey = new Request(new URL(`./__fc28_${source.id}.glb`, location.href).href);
    if ('caches' in window) {
      try {
        const cache = await caches.open('fc28-realism-assets-v1.7.0');
        const cached = await cache.match(cacheKey);
        if (cached) return await cached.arrayBuffer();
      } catch (err) { console.warn('FC 28 model-cache read:', err); }
    }
    const response = await fetch(source.url, { mode: 'cors', credentials: 'omit', cache: 'force-cache' });
    if (!response.ok) throw new Error(`${source.id} konnte nicht geladen werden (${response.status}).`);
    const copy = response.clone();
    if ('caches' in window) {
      try {
        const cache = await caches.open('fc28-realism-assets-v1.7.0');
        await cache.put(cacheKey, copy);
      } catch (err) { console.warn('FC 28 model-cache write:', err); }
    }
    return await response.arrayBuffer();
  }

  async function loadOneModel(loader, source) {
    const buffer = await fetchModelBuffer(source);
    return await new Promise((resolve, reject) => loader.parse(buffer, '', resolve, reject));
  }

  function loadPlayerModels() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    return Promise.allSettled(MODEL_SOURCES.map(source => loadOneModel(loader, source)))
      .then(results => results.filter(result => result.status === 'fulfilled').map(result => result.value))
      .then(models => {
        if (!models.length) throw new Error('Keines der lizenzierten Spielermodelle konnte geladen werden.');
        return models;
      });
  }

  const kitNumberTextures = new Map();
  function rgbColor(rgb, fallback = 0x246db6) {
    if (!Array.isArray(rgb) || rgb.length < 3) return new THREE.Color(fallback);
    return new THREE.Color().setRGB(
      THREE.MathUtils.clamp(rgb[0], 0, 1),
      THREE.MathUtils.clamp(rgb[1], 0, 1),
      THREE.MathUtils.clamp(rgb[2], 0, 1),
      THREE.SRGBColorSpace
    );
  }

  function makeNumberTexture(number, textColor) {
    const key = `${number}-${textColor}`;
    if (kitNumberTextures.has(key)) return kitNumberTextures.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.font = '900 italic 92px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,.24)';
    ctx.strokeText(String(number || 10), 64, 67);
    ctx.fillStyle = textColor; ctx.fillText(String(number || 10), 64, 67);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    kitNumberTextures.set(key, texture);
    return texture;
  }

  // Add a visible, team-coloured match kit over source models whose clothing materials
  // are inconsistent. The shell is scaled back to metres so every player gets the same kit fit.
  function createKitOverlay(root, playerData, modelScale, groundLocalY = 0) {
    const kit = playerData.teamKit || { kit: playerData.teamColor };
    const shirtColor = rgbColor(kit.kit || playerData.teamColor);
    const trimColor = rgbColor(kit.trim, 0xf2f5f8);
    const shortsColor = rgbColor(kit.shorts, 0x172b3b);
    const socksColor = rgbColor(kit.socks || kit.kit || playerData.teamColor);
    const ink = (shirtColor.r * .2126 + shirtColor.g * .7152 + shirtColor.b * .0722) > .53 ? '#102032' : '#f7fbff';
    const knit = new THREE.TextureLoader().load(new URL('./textures/kit-knit.jpg', import.meta.url).href);
    knit.colorSpace = THREE.SRGBColorSpace; knit.wrapS = knit.wrapT = THREE.RepeatWrapping; knit.repeat.set(2, 2); knit.anisotropy = 8;
    const clubTexture = loadKitTexture(kit.texture || playerData.kitTexture);
    const fabric = new THREE.MeshStandardMaterial({ color: clubTexture ? 0xffffff : shirtColor, map: clubTexture || knit, bumpMap: knit, bumpScale: .012, roughness: .82, metalness: .01, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const trim = new THREE.MeshStandardMaterial({ color: trimColor, roughness: .72 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: shortsColor, roughness: .86 });
    const socksMat = new THREE.MeshStandardMaterial({ color: socksColor, roughness: .84 });
    const skinMat = new THREE.MeshStandardMaterial({ color: [0xc38d68,0x936348,0xe0b28f,0x69432f,0xd4a17a][playerData.skinTone || 0], roughness: .9, bumpMap: knit, bumpScale: .006 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x101b23, roughness: .56, metalness: .04 });
    const group = new THREE.Group();
    group.name = 'FC28-team-kit';
    // GLB roots can be centred at the pelvis. Move the kit overlay to the actual model ground.
    group.position.y = groundLocalY;
    group.scale.setScalar(.5 / Math.max(.0001, modelScale));
    group.renderOrder = 5;
    const addCloth = (geometry, material, position, rotation = [0, 0, 0]) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position); mesh.rotation.set(...rotation);
      mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); return mesh;
    };
    const jersey = addCloth(new THREE.CapsuleGeometry(.46, .60, 8, 24), fabric, [0, 1.27, 0]);
    jersey.renderOrder = 6;
    const collar = addCloth(new THREE.TorusGeometry(.112, .022, 8, 24), trim, [0, 1.66, 0]); collar.rotation.x = Math.PI / 2;
    addCloth(new THREE.BoxGeometry(.045, .54, .024), trim, [-.19, 1.29, .354]);
    addCloth(new THREE.BoxGeometry(.045, .54, .024), trim, [.19, 1.29, .354]);
    addCloth(new THREE.CylinderGeometry(.255, .225, .35, 20, 1), shortsMat, [0, .735, 0]);
    for (const side of [-1, 1]) {
      addCloth(new THREE.CylinderGeometry(.076, .082, .43, 14, 1), socksMat, [side * .125, .355, 0]);
      addCloth(new THREE.BoxGeometry(.18, .105, .30), shoeMat, [side * .125, .105, .055]);
      addCloth(new THREE.BoxGeometry(.028, .25, .020), trim, [side * .125, .355, .086]);
    }
    const numberMat = new THREE.MeshBasicMaterial({ map: makeNumberTexture(playerData.number || 10, ink), transparent: true, depthWrite: false, side: THREE.DoubleSide });
    addCloth(new THREE.PlaneGeometry(.245, .28), numberMat, [0, 1.31, -.365], [0, Math.PI, 0]);
    addCloth(new THREE.PlaneGeometry(.245, .28), numberMat, [0, 1.31, .365]);
    const crestMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: .7, metalness: .05 });
    addCloth(new THREE.CircleGeometry(.065, 18), crestMat, [-.225, 1.44, .352]);
    // Both arms are independent articulated kit parts; they animate even if a source GLB has no arm clips/bones.
    const makeArm = side => {
      const pivot = new THREE.Group(); pivot.position.set(side * .405, 1.47, 0); group.add(pivot);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(.145, .36, 6, 16), fabric); upper.position.y = -.175; upper.castShadow = true; upper.renderOrder = 7; pivot.add(upper);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.125, .115, .085, 16), trim); cuff.position.y = -.345; cuff.renderOrder = 7; pivot.add(cuff);
      const forearmPivot = new THREE.Group(); forearmPivot.position.y = -.36; pivot.add(forearmPivot);
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(.105, .31, 6, 14), fabric); forearm.position.y = -.14; forearm.castShadow = true; forearm.renderOrder = 7; forearmPivot.add(forearm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(.082, 14, 12), skinMat); hand.position.set(0, -.34, .018); hand.castShadow = true; hand.renderOrder = 8; forearmPivot.add(hand);
      return { pivot, forearmPivot, upper, forearm, hand };
    };
    const leftArm = makeArm(-1), rightArm = makeArm(1);
    root.add(group);
    return { group, groundLocalY, jersey, leftArm, rightArm, fabric, trim, shortsMat, socksMat, numberMat, shoeMat, phase: 0 };
  }

  function refreshPlayerKit(instance, playerData) {
    const kit = playerData.teamKit || { kit: playerData.teamColor };
    const signature = JSON.stringify([kit.kit, kit.trim, kit.shorts, kit.socks, kit.number, kit.texture, playerData.kitTexture, playerData.number]);
    if (instance.kitSignature === signature) return;
    const palette = instance.uniform;
    const shirtTexture = loadKitTexture(kit.texture || playerData.kitTexture);
    palette.fabric.map = shirtTexture || null;
    palette.fabric.color.copy(shirtTexture ? new THREE.Color(0xffffff) : rgbColor(kit.kit || playerData.teamColor));
    palette.fabric.needsUpdate = true;
    palette.trim.color.copy(rgbColor(kit.trim, 0xf2f5f8));
    palette.shortsMat.color.copy(rgbColor(kit.shorts, 0x172b3b));
    palette.socksMat.color.copy(rgbColor(kit.socks || kit.kit || playerData.teamColor));
    const shirt = rgbColor(kit.kit || playerData.teamColor);
    const ink = (shirt.r * .2126 + shirt.g * .7152 + shirt.b * .0722) > .53 ? '#102032' : '#f7fbff';
    palette.numberMat.map = makeNumberTexture(playerData.number || 10, ink);
    palette.numberMat.needsUpdate = true;
    instance.root.traverse(obj => {
      if (!obj.isMesh) return;
      // Do not tint any part of the custom overlay: keep the 28 club texture maps at full colour.
      let insideKitOverlay = false;
      for (let node = obj; node; node = node.parent) {
        if (node === palette.group) { insideKitOverlay = true; break; }
      }
      if (insideKitOverlay) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const material of mats) {
        if (!material || !material.color) continue;
        const label = `${material.name || ''} ${obj.name || ''}`.toLowerCase();
        if (!/(skin|face|head|hair|eye|teeth|mouth|hand|glove|boot|shoe|sock|stud|ball|body)/.test(label)) {
          material.color.copy(shirt);
          material.needsUpdate = true;
        }
      }
    });
    instance.kitSignature = signature;
  }

  function findPlayerBones(root) {
    const all = [];
    root.traverse(obj => { if (obj.isBone) all.push(obj); });
    const normalized = value => (value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const find = patterns => all.find(bone => patterns.some(pattern => pattern.test(normalized(bone.name)))) || null;
    const entries = {
      leftThigh: find([/leftupleg$/, /leftthigh$/, /thighl$/, /uplegl$/]),
      rightThigh: find([/rightupleg$/, /rightthigh$/, /thighr$/, /uplegr$/]),
      leftShin: find([/leftleg$/, /leftcalf$/, /calfl$/, /lowerlegl$/]),
      rightShin: find([/rightleg$/, /rightcalf$/, /calfr$/, /lowerlegr$/]),
      leftArm: find([/leftarm$/, /upperarml$/, /arml$/]),
      rightArm: find([/rightarm$/, /upperarmr$/, /armr$/]),
      leftForearm: find([/leftforearm$/, /forearml$/, /lowerarml$/]),
      rightForearm: find([/rightforearm$/, /forearmr$/, /lowerarmr$/]),
      spine: find([/spine2$/, /chest$/, /spine1$/, /spine$/])
    };
    const rest = new Map();
    for (const bone of Object.values(entries)) if (bone && !rest.has(bone)) rest.set(bone, bone.quaternion.clone());
    return { entries, rest };
  }

  function createPlayerInstance(gltf, playerData, key) {
    const root = SkeletonUtils.clone(gltf.scene);
    root.name = `FC28-player-${key}`;
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3(); box.getSize(size);
    const desiredHeight = .95 * (playerData.heightScale || 1);
    const modelScale = desiredHeight / Math.max(.01, size.y);
    root.scale.setScalar(modelScale);
    root.position.y = -box.min.y * modelScale;
    applyTeamKit(root, playerData.teamColor);
    const uniform = createKitOverlay(root, playerData, modelScale, box.min.y);
    const bones = findPlayerBones(root);
    const mixer = new THREE.AnimationMixer(root);
    const clips = gltf.animations || [];
    const animations = {
      idle: chooseClip(clips, ['idle', 'stand']),
      walk: chooseClip(clips, ['walk', 'jog']),
      run: chooseClip(clips, ['run', 'sprint']),
      cheer: chooseClip(clips, ['cheer', 'celebr', 'clap', 'dance']),
      jump: chooseClip(clips, ['jump', 'cheer', 'wave']),
      fall: chooseClip(clips, ['fall', 'hit', 'hurt', 'down'])
    };
    const phaseSeed = key.split('').reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);
    const phase = (phaseSeed % 1000) / 1000 * Math.PI * 2;
    uniform.phase = phase;
    const instance = { root, mixer, animations, bones, uniform, current: null, action: null, key, baseScale: modelScale, baseY: -box.min.y * modelScale, modelVariant: playerData.modelVariant || 0, phase, data: playerData, kitSignature: null };
    refreshPlayerKit(instance, playerData);
    root.userData.fc28 = instance;
    return instance;
  }

  function setAnimation(instance, clip, fade = .2) {
    if (!clip || instance.current === clip) return;
    const next = instance.mixer.clipAction(clip);
    next.reset(); next.setEffectiveTimeScale(1); next.setEffectiveWeight(1);
    next.fadeIn(fade);
    if (instance.action) instance.action.fadeOut(fade);
    next.play(); instance.action = next; instance.current = clip;
  }

  function getDesiredAnimation(instance, p) {
    const a = instance.animations;
    if (p.celebrating) return a.cheer || a.run || a.idle;
    if (p.action === 'jump') return a.jump || a.run || a.idle;
    if (p.action === 'foul' || p.action === 'slide' || p.action === 'dive') return a.fall || a.idle || a.walk;
    if ((p.anim || 0) > .62) return a.run || a.walk || a.idle;
    if ((p.anim || 0) > .10) return a.walk || a.idle;
    return a.idle || a.walk || a.run;
  }

  function applyProceduralPose(instance, p, now) {
    const { entries, rest } = instance.bones;
    const moving = (p.anim || 0) > .10;
    const sprinting = (p.anim || 0) > .62;
    const stride = sprinting ? .76 : moving ? .42 : .035;
    const statRate = THREE.MathUtils.clamp(p.animationRate || (.66 + (p.pace || 75) * .0039 + (p.overall || 75) * .001 + (p.dribbling || 75) * .00055 + (p.physical || 75) * .00035), .68, 1.48);
    const phase = now * (sprinting ? .013 : moving ? .009 : .0018) * statRate + instance.phase;
    const swing = Math.sin(phase) * stride;
    const jump = p.action === 'jump' ? .34 : 0;
    const cheer = p.celebrating ? 1 : 0;
    const fall = (p.action === 'foul' || p.action === 'slide' || p.action === 'dive') ? 1 : 0;
    const setPose = (name, x = 0, y = 0, z = 0) => {
      const bone = entries[name];
      if (!bone) return;
      poseEuler.set(x, y, z, 'XYZ');
      poseQuaternion.setFromEuler(poseEuler);
      bone.quaternion.copy(rest.get(bone)).multiply(poseQuaternion);
    };
    setPose('leftThigh', swing + jump + fall * .40);
    setPose('rightThigh', -swing + jump + fall * .40);
    setPose('leftShin', Math.max(0, -Math.cos(phase)) * stride * .95);
    setPose('rightShin', Math.max(0, Math.cos(phase)) * stride * .95);
    // Many lightweight athlete assets are exported in a T-pose. Lower the shoulders
    // to a natural stance, then swing the arms opposite to the legs while running.
    const shoulderDrop = moving ? .72 : 1.02;
    setPose('leftArm', -swing * .40, 0, shoulderDrop);
    setPose('rightArm', swing * .40, 0, -shoulderDrop);
    setPose('leftForearm', moving ? .12 + Math.max(0, swing) * .26 : .04);
    setPose('rightForearm', moving ? .12 + Math.max(0, -swing) * .26 : .04);
    if (fall) {
      setPose('leftArm', -.18, 0, .35);
      setPose('rightArm', .18, 0, -.35);
    }
    if (cheer) {
      setPose('leftArm', -.12, 0, -1.24);
      setPose('rightArm', .12, 0, 1.24);
    }
    if (entries.spine) {
      const bone = entries.spine;
      poseQuaternion.setFromAxisAngle(poseZAxis, moving ? Math.sin(phase) * .045 : Math.sin(now * .001 + instance.phase) * .012);
      bone.quaternion.copy(rest.get(bone)).multiply(poseQuaternion);
    }
  }

  function updatePlayers(state, dt) {
    const present = new Set();
    const now = performance.now();
    for (const p of state.players || []) {
      const key = `${p.team}-${p.number}-${p.name}`;
      present.add(key);
      let instance = players.get(key);
      if (!instance) {
        let hash = 0;
        for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
        const modelIndex = p.user ? Math.max(0, playerTemplates.length - 1) : Math.abs(hash) % playerTemplates.length;
        instance = createPlayerInstance(playerTemplates[modelIndex], { ...p, modelVariant: modelIndex }, key);
        players.set(key, instance); scene.add(instance.root);
      }
      refreshPlayerKit(instance, p);
      const x = (p.x || 0) * sx;
      const z = (p.z || 0) * sz;
      instance.root.position.x += (x - instance.root.position.x) * Math.min(1, dt * 13.5);
      instance.root.position.z += (z - instance.root.position.z) * Math.min(1, dt * 13.5);
      instance.root.rotation.y = p.dir || 0;
      const widthScale = p.bodyWidth || 1;
      instance.root.scale.set(instance.baseScale * widthScale, instance.baseScale, instance.baseScale * widthScale);

      const desired = getDesiredAnimation(instance, p);
      const wantsRun = (p.anim || 0) > .62;
      const wantsWalk = (p.anim || 0) > .10;
      const needsProcedural = (wantsRun && !instance.animations.run) || (wantsWalk && !instance.animations.walk) || (!wantsWalk && !instance.animations.idle) || (p.action === 'jump' && !instance.animations.jump) || ((p.action === 'foul' || p.action === 'slide' || p.action === 'dive') && !instance.animations.fall) || (p.celebrating && !instance.animations.cheer);
      const statRate = THREE.MathUtils.clamp(p.animationRate || (.66 + (p.pace || 75) * .0039 + (p.overall || 75) * .001 + (p.dribbling || 75) * .00055 + (p.physical || 75) * .00035), .68, 1.48);
      if (desired && !needsProcedural) setAnimation(instance, desired, .2);
      else if (instance.action) {
        instance.action.fadeOut(.14);
        instance.action = null; instance.current = null;
      }
      if (instance.action) {
        instance.action.setEffectiveTimeScale((p.action === 'jump' ? .95 : .92 + (p.anim || 0) * .34) * statRate);
        if (!instance.phaseApplied) { instance.mixer.setTime(instance.phase); instance.phaseApplied = true; }
      }
      instance.mixer.update(dt);
      if (needsProcedural || !desired) applyProceduralPose(instance, p, now);

      const phase = now * (.004 + (p.anim || 0) * .010) * statRate + instance.uniform.phase;
      const bob = (p.anim || 0) > .10 ? Math.abs(Math.sin(phase * 2)) * .028 : Math.sin(phase) * .007;
      const targetY = (p.action === 'jump') ? .25 : (p.action === 'foul' || p.action === 'slide') ? -.08 : 0;
      instance.root.position.y += ((instance.baseY + targetY + bob) - instance.root.position.y) * Math.min(1, dt * 14);
      instance.uniform.group.position.y = instance.uniform.groundLocalY + bob * .28;
      instance.uniform.group.rotation.z = (p.anim || 0) > .1 ? Math.sin(phase) * .018 : Math.sin(phase) * .004;
      const moving = (p.anim || 0) > .10, sprint = (p.anim || 0) > .62;
      const armSwing = Math.sin(phase + Math.PI) * (sprint ? 1.22 : moving ? .92 : .12);
      const elbowFlex = moving ? .30 + Math.max(0, Math.cos(phase)) * .48 : .14;
      const left = instance.uniform.leftArm, right = instance.uniform.rightArm;
      if (p.celebrating) {
        left.pivot.rotation.set(-.12, 0, -2.05); right.pivot.rotation.set(.12, 0, 2.05);
        left.forearmPivot.rotation.x = -.35; right.forearmPivot.rotation.x = -.35;
      } else if (p.action === 'jump') {
        left.pivot.rotation.set(-.25, 0, -1.55); right.pivot.rotation.set(.25, 0, 1.55);
        left.forearmPivot.rotation.x = -.45; right.forearmPivot.rotation.x = -.45;
      } else if (p.action === 'foul' || p.action === 'slide' || p.action === 'dive') {
        left.pivot.rotation.set(-.45, 0, -.55); right.pivot.rotation.set(.45, 0, .55);
        left.forearmPivot.rotation.x = -.2; right.forearmPivot.rotation.x = -.2;
      } else {
        left.pivot.rotation.set(armSwing, 0, -.055 + Math.sin(phase * .5) * .035);
        right.pivot.rotation.set(-armSwing, 0, .055 - Math.sin(phase * .5) * .035);
        left.forearmPivot.rotation.x = elbowFlex + Math.max(0, armSwing) * .28;
        right.forearmPivot.rotation.x = elbowFlex + Math.max(0, -armSwing) * .28;
      }

      if (p.action === 'slide' || p.action === 'foul') {
        instance.root.rotation.z = THREE.MathUtils.damp(instance.root.rotation.z, p.action === 'slide' ? .65 : 1.15, 8, dt);
      } else {
        instance.root.rotation.z = THREE.MathUtils.damp(instance.root.rotation.z, 0, 8, dt);
      }
      instance.data = p;
    }
    for (const [key, instance] of players) {
      if (!present.has(key)) { scene.remove(instance.root); players.delete(key); }
    }
  }

  function makeStadiumEnvironment() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#07111f');
    sky.addColorStop(.38, '#1b3544');
    sky.addColorStop(.58, '#607582');
    sky.addColorStop(.68, '#172d3a');
    sky.addColorStop(1, '#07121b');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1024, 512);
    // Broad soft stadium-light panels create a believable reflection field on skin and fabric.
    for (const x of [115, 275, 512, 749, 909]) {
      const glow = ctx.createRadialGradient(x, 210, 4, x, 210, 105);
      glow.addColorStop(0, 'rgba(230,246,255,.82)');
      glow.addColorStop(.18, 'rgba(163,210,239,.28)');
      glow.addColorStop(1, 'rgba(70,130,165,0)');
      ctx.fillStyle = glow; ctx.fillRect(x - 110, 105, 220, 220);
    }
    ctx.fillStyle = 'rgba(4,12,19,.78)'; ctx.fillRect(0, 300, 1024, 212);
    const stands = ctx.createLinearGradient(0, 310, 0, 490);
    stands.addColorStop(0, 'rgba(55,91,109,.42)');
    stands.addColorStop(1, 'rgba(4,13,20,.96)');
    ctx.fillStyle = stands; ctx.fillRect(0, 310, 1024, 182);
    const env = new THREE.CanvasTexture(canvas);
    env.mapping = THREE.EquirectangularReflectionMapping;
    env.colorSpace = THREE.SRGBColorSpace;
    env.needsUpdate = true;
    return env;
  }

  function initScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x071723);
    scene.fog = new THREE.FogExp2(0x0a1c29, .00010);
    scene.environment = makeStadiumEnvironment();
    scene.environmentIntensity = .62;
    camera = new THREE.PerspectiveCamera(56, 1, .1, 3500);
    buildLights(scene);

    fieldGroup = buildPitch(); scene.add(fieldGroup);
    scene.add(buildStandAndCrowd());

    // Thin perimeter apron only. The previous +180 m floor became a giant foreground slab
    // in the TV camera and visually hid most of the pitch.
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(FIELD_W + 12, FIELD_L + 12), new THREE.MeshStandardMaterial({ color: 0x172733, roughness: .98 }));
    apron.rotation.x = -Math.PI / 2; apron.position.y = -.12; apron.receiveShadow = true; scene.add(apron);

    // Broadcast tunnel and corner service structures.
    const tunnelMat = new THREE.MeshStandardMaterial({ color: 0x142d3c, roughness: .8, metalness: .18 });
    for (const sign of [-1, 1]) {
      addBox(scene, 0, .9, sign * (FIELD_L / 2 + 12), 34, 6.8, 9.2, tunnelMat);
      addBox(scene, sign * (FIELD_W / 2 + 12), 1.3, 0, 4.8, 10.4, 18, tunnelMat);
    }

    ballMesh = createBall(); scene.add(ballMesh);

    // Invisible shadow catcher lets rigged players cast believable ground shadows over the existing pitch.
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(FIELD_W, FIELD_L), new THREE.ShadowMaterial({ color: 0x07120e, opacity: .29 }));
    shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.position.y = .028; shadowPlane.receiveShadow = true; scene.add(shadowPlane);

    renderer = new THREE.WebGLRenderer({ canvas: playerCanvas, alpha: false, antialias: true, powerPreference: 'high-performance', stencil: false, depth: true });
    const mobileDevice = matchMedia('(pointer:coarse)').matches || (innerWidth || 1200) < 800;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileDevice ? 1.1 : 1.75) * (window.FC28QualityScale || 1));
    renderer.setSize(FRAME.clientWidth, FRAME.clientHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !mobileDevice || (navigator.deviceMemory || 4) >= 6;
    renderer.shadowMap.type = mobileDevice ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x071723, 1);

    const resize = () => {
      if (!renderer) return;
      const w = Math.max(1, FRAME.clientWidth), h = Math.max(1, FRAME.clientHeight);
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, (matchMedia('(pointer:coarse)').matches || w < 800) ? 1.1 : 1.75) * (window.FC28QualityScale || 1));
      camera.aspect = w / h; camera.updateProjectionMatrix();
      resized = true;
    };
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(FRAME);
    else window.addEventListener('resize', resize);
    resize();
  }

  function updateCamera(state) {
    const c = state.camera;
    if (!c) return;
    const [ex, ey, ez] = c.eye, [tx, ty, tz] = c.target;
    // app.js already converts match coordinates to regulation metres before publishing
    // FC28RenderState.camera. Scaling them again moved the camera outside the stadium.
    camera.position.set(ex, ey, ez);
    if (Array.isArray(c.up) && c.up.length === 3) camera.up.set(c.up[0], c.up[1], c.up[2]);
    else camera.up.set(0, 1, 0);
    camera.lookAt(tx, ty, tz);
    camera.fov = THREE.MathUtils.radToDeg(c.fov || (Math.PI / 3.1));
    camera.aspect = c.aspect || FRAME.clientWidth / Math.max(1, FRAME.clientHeight);
    camera.updateProjectionMatrix();
  }

  function render() {
    if (!active) return;
    const requestedScale = window.FC28QualityScale || 1;
    if (Math.abs(requestedScale - appliedQualityScale) > .015) {
      const mobileDevice = matchMedia('(pointer:coarse)').matches || FRAME.clientWidth < 800;
      const cap = mobileDevice ? 1.1 : 1.75;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap) * requestedScale);
      renderer.setSize(FRAME.clientWidth, FRAME.clientHeight, false);
      appliedQualityScale = requestedScale;
    }
    const now = performance.now();
    const dt = Math.min(.05, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    const state = window.FC28RenderState;
    if (state) {
      updateCamera(state);
      updatePlayers(state, dt);
      if (state.ball && ballMesh) {
        ballMesh.position.set(state.ball.x * sx, Math.max(.37, state.ball.y || .37), state.ball.z * sz);
        ballMesh.rotation.x += (state.ball.vz || 0) * dt * 1.4;
        ballMesh.rotation.z -= (state.ball.vx || 0) * dt * 1.4;
      }
    }
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }

  async function start() {
    setEngineLabel('3D-SPIELERMODELLE WERDEN GELADEN', false);
    initScene();
    playerTemplates = await loadPlayerModels();
    if (!playerTemplates.some(gltf => gltf.scene && gltf.scene.children.length)) throw new Error('Die 3D-Spielermodelle sind leer.');
    const state = window.FC28RenderState;
    if (state) updatePlayers(state, .016);

    active = true;
    window.FC28ThreeRendererActive = true;
    OLD_CANVAS.style.visibility = 'hidden';
    playerCanvas.style.visibility = 'visible';
    setEngineLabel(`REAL 3D · ${playerTemplates.length} SPIELERMODELLE`, true);
    const foot = document.querySelector('.copyright');
    if (foot) foot.textContent = 'FC 28 ULTIMATE · RIGGED 3D FOOTBALLERS · PBR STADIUM';
    lastFrameTime = performance.now();
    requestAnimationFrame(render);
  }

  start().catch(error => {
    console.error('FC 28 Realism Engine:', error);
    setEngineLabel('LOKALER 3D-MODUS', false);
    const toast = document.getElementById('event-toast');
    if (toast) {
      toast.textContent = '3D-SPIELERMODELLE NICHT GELADEN · INTERNET / CACHE PRÜFEN';
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 4800);
    }
    // Leave the previous WebGL engine visible and playable if a remote asset cannot load.
  });
})();

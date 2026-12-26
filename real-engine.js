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
  const FIELD_W = 68;
  const FIELD_L = 105;
  const SRC_W = 52;
  const SRC_L = 84;
  const sx = FIELD_W / SRC_W;
  const sz = FIELD_L / SRC_L;

  let renderer, scene, camera, fieldGroup, ballMesh, playerTemplates = [];
  let players = new Map();
  let lastFrameTime = performance.now();
  let active = false;
  let resized = false;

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
    const c = document.createElement('canvas');
    c.width = 512; c.height = 1024;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#17633c'; ctx.fillRect(0, 0, c.width, c.height);
    const stripeW = c.width / 12;
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? '#1a7044' : '#155b38';
      ctx.fillRect(i * stripeW, 0, stripeW + 1, c.height);
    }
    let seed = 907;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 42000; i++) {
      const x = rnd() * c.width, y = rnd() * c.height;
      const v = rnd();
      ctx.fillStyle = v > .5 ? 'rgba(125,190,115,.10)' : 'rgba(0,20,8,.12)';
      ctx.fillRect(x, y, .7 + rnd() * 1.5, 2 + rnd() * 4);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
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
    const pitchMat = new THREE.MeshStandardMaterial({ map: grass, color: 0xc7dfbf, roughness: .92, metalness: 0 });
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
    const z = sign * 52.5;
    const back = sign * 2.35;
    const postR = .075;
    for (const x of [-3.66, 3.66]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, 2.44, 16), metal);
      post.position.set(x, 1.22, z); post.castShadow = true; goal.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, 7.32, 16), metal);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 2.44, z); bar.castShadow = true; goal.add(bar);
    const netPoints = [];
    const frontZ = z + sign * .09;
    for (let i = 0; i <= 12; i++) {
      const x = -3.66 + 7.32 * i / 12;
      netPoints.push(new THREE.Vector3(x, .05, frontZ), new THREE.Vector3(x, 2.44, frontZ));
      netPoints.push(new THREE.Vector3(x, 2.44, frontZ), new THREE.Vector3(x, 2.44, z + sign * 2.35));
    }
    for (let i = 0; i <= 6; i++) {
      const y = .05 + 2.39 * i / 6;
      netPoints.push(new THREE.Vector3(-3.66, y, frontZ), new THREE.Vector3(3.66, y, frontZ));
      netPoints.push(new THREE.Vector3(-3.66, y, frontZ), new THREE.Vector3(-3.66, y, z + sign * 2.35));
      netPoints.push(new THREE.Vector3(3.66, y, frontZ), new THREE.Vector3(3.66, y, z + sign * 2.35));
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
    const seatGeo = new THREE.BoxGeometry(.30, .20, .42);
    const bodyGeo = new THREE.CapsuleGeometry(.064, .22, 3, 6);
    const headGeo = new THREE.SphereGeometry(.055, 8, 6);
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1d3850, roughness: .82 });
    const crowdMaterials = [
      new THREE.MeshStandardMaterial({ color: 0x275f8a, roughness: .88 }),
      new THREE.MeshStandardMaterial({ color: 0x9c2834, roughness: .88 }),
      new THREE.MeshStandardMaterial({ color: 0xe3e6e8, roughness: .92 }),
      new THREE.MeshStandardMaterial({ color: 0xd4ad4b, roughness: .9 }),
      new THREE.MeshStandardMaterial({ color: 0x172b3b, roughness: .9 }),
      new THREE.MeshStandardMaterial({ color: 0x438263, roughness: .9 })
    ];
    // Stepped terraces leave every spectator row visible instead of hiding it inside solid blocks.
    for (const side of [-1, 1]) {
      for (let r = 0; r < rowsForStands(); r++) {
        const x = side * (37.5 + r * .78);
        const y = 2.58 + r * .91;
        addBox(stadium, x, y, 0, .92, .30, 121, concrete);
        addBox(stadium, x - side * .30, y + .18, 0, .12, .10, 120, deepConcrete);
      }
      // Low outer retaining wall: keep the stadium open instead of a tall black concrete block.
      addBox(stadium, side * 51.0, 7.0, 0, 1.6, 14, 126, deepConcrete);
      addBox(stadium, side * 49.8, 24.9, 0, 2.8, .8, 128, deepConcrete);
    }
    for (const sign of [-1, 1]) {
      for (let r = 0; r < rowsForStands(); r++) {
        const z = sign * (54.5 + r * .73);
        const y = 2.50 + r * .88;
        addBox(stadium, 0, y, z, 91, .30, .88, concrete);
        addBox(stadium, 0, y + .18, z - sign * .29, 90, .10, .12, deepConcrete);
      }
      // Keep the goal-end facade low enough that elevated broadcast cameras see the pitch clearly.
      addBox(stadium, 0, 6.5, sign * 67.0, 96, 13, 1.5, deepConcrete);
      addBox(stadium, 0, 24.0, sign * 65.0, 98, .8, 3.2, deepConcrete);
    }

    let seed = 44;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const crowdPoints = [];
    const addRow = (x, y, z, axis, count) => {
      for (let j = 0; j < count; j++) {
        const along = (j - (count - 1) / 2) * .69 + (rnd() - .5) * .16;
        const lift = (rnd() - .5) * .08;
        const color = Math.floor(rnd() * crowdMaterials.length);
        crowdPoints.push({ x: x + (axis === 'x' ? along : (rnd() - .5) * .12), y: y + lift, z: z + (axis === 'z' ? along : (rnd() - .5) * .12), color });
      }
    };
    const compact = (innerWidth || 1200) < 800;
    const rows = rowsForStands();
    for (const side of [-1, 1]) {
      for (let r = 0; r < rows; r++) {
        const x = side * (37.5 + r * .78);
        const y = 3.2 + r * .91;
        addRow(x, y, 0, 'z', compact ? 118 : 156);
      }
    }
    for (const sign of [-1, 1]) {
      for (let r = 0; r < rows; r++) {
        const z = sign * (54.5 + r * .73);
        const y = 3.1 + r * .88;
        addRow(0, y, z, 'x', compact ? 88 : 118);
      }
    }

    // Seat and crowd instances keep the stadium detailed without thousands of draw calls.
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
        dummy.position.set(p.x, p.y + .19, p.z); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); head.setMatrixAt(p.idx, dummy.matrix);
      }
      body.count = countBy[c]; head.count = countBy[c];
      body.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true;
      stadium.add(body, head);
    }

    // LED advertising ring and roof trusses.
    const adBlue = new THREE.MeshStandardMaterial({ color: 0x063d69, emissive: 0x087dc4, emissiveIntensity: 1.25, roughness: .44 });
    const adRed = new THREE.MeshStandardMaterial({ color: 0x61232d, emissive: 0xc52e3e, emissiveIntensity: 1.1, roughness: .48 });
    for (const side of [-1, 1]) {
      addBox(stadium, side * 35.1, .72, 0, .48, .85, 104, adBlue);
      addBox(stadium, side * 35.1, .72, -17, .5, .82, 34, adRed);
      addBox(stadium, side * 35.1, .72, 17, .5, .82, 34, adBlue);
      for (let i = -4; i <= 4; i++) {
        addBox(stadium, side * (42.5 + i * .38), 22.8 + i * .12, 0, .22, .30, 118, deepConcrete);
      }
    }
    for (const sign of [-1, 1]) {
      addBox(stadium, 0, .72, sign * 53.2, 68, .85, .48, adBlue);
    }

    // Roof lips, trusses and floodlight decks.
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x111f2a, roughness: .74, metalness: .26 });
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x51616d, roughness: .48, metalness: .6 });
    for (const side of [-1, 1]) {
      addBox(stadium, side * 48.5, 27.1, 0, 7, .85, 128, roofMat, 0, 0, side * -.08);
      for (let z = -54; z <= 54; z += 18) {
        addBox(stadium, side * 44.6, 25.3, z, .28, 4.8, .28, beamMat, 0, 0, side * .14);
      }
    }
    for (const sign of [-1, 1]) addBox(stadium, 0, 26.4, sign * 66, 98, .8, 7, roofMat, sign * .07, 0, 0);

    return stadium;
  }

  function buildLights(scene) {
    scene.add(new THREE.HemisphereLight(0xcbeaff, 0x243b2c, 1.35));
    const key = new THREE.DirectionalLight(0xfff0d9, 3.0);
    key.position.set(-38, 68, -24); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -78; key.shadow.camera.right = 78;
    key.shadow.camera.top = 86; key.shadow.camera.bottom = -86;
    key.shadow.camera.near = 1; key.shadow.camera.far = 180;
    key.shadow.bias = -0.00025; key.shadow.normalBias = .025;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x83baff, 1.0);
    fill.position.set(48, 34, 28); scene.add(fill);
    for (const x of [-46, 46]) for (const z of [-59, 59]) {
      const spot = new THREE.SpotLight(0xd8efff, 1650, 155, Math.PI / 4.0, .72, 1.25);
      spot.position.set(x, 30, z);
      spot.target.position.set(x * .52, 0, z * .5);
      spot.castShadow = false; scene.add(spot, spot.target);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, .45, .8), new THREE.MeshStandardMaterial({ color: 0xd4e7f2, emissive: 0xa2d7ff, emissiveIntensity: 2.4, roughness: .35 }));
      deck.position.copy(spot.position); deck.lookAt(spot.target.position); scene.add(deck);
    }
  }

  function createBall() {
    const group = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f5ee, roughness: .46, metalness: 0 });
    const black = new THREE.MeshStandardMaterial({ color: 0x10151a, roughness: .68 });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(.115, 32, 24), white);
    sphere.castShadow = true; sphere.receiveShadow = true; group.add(sphere);
    // Small black panels give the ball a real football silhouette even without a remote texture.
    const patchGeo = new THREE.CircleGeometry(.034, 5);
    for (let i = 0; i < 12; i++) {
      const phi = Math.acos(1 - 2 * (i + .5) / 12);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const n = new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
      const patch = new THREE.Mesh(patchGeo, black);
      patch.position.copy(n.clone().multiplyScalar(.113)); patch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); group.add(patch);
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
        const nonKit = /(skin|face|head|hair|eye|teeth|mouth|hand|body|boot|shoe|sock|stud|ball)/.test(label);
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
        const cache = await caches.open('fc28-realism-assets-v0.9');
        const cached = await cache.match(cacheKey);
        if (cached) return await cached.arrayBuffer();
      } catch (err) { console.warn('FC 28 model-cache read:', err); }
    }
    const response = await fetch(source.url, { mode: 'cors', credentials: 'omit', cache: 'force-cache' });
    if (!response.ok) throw new Error(`${source.id} konnte nicht geladen werden (${response.status}).`);
    const copy = response.clone();
    if ('caches' in window) {
      try {
        const cache = await caches.open('fc28-realism-assets-v0.9');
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

  function createPlayerInstance(gltf, playerData, key) {
    const root = SkeletonUtils.clone(gltf.scene);
    root.name = `FC28-player-${key}`;
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3(); box.getSize(size);
    const desiredHeight = 1.84 * (playerData.heightScale || 1);
    const modelScale = desiredHeight / Math.max(.01, size.y);
    root.scale.setScalar(modelScale);
    root.position.y = -box.min.y * modelScale;
    applyTeamKit(root, playerData.teamColor);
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
    const instance = { root, mixer, animations, current: null, action: null, key, baseScale: modelScale, baseY: -box.min.y * modelScale, modelVariant: playerData.modelVariant || 0, phase: (phaseSeed % 1000) / 1000 * 2.4, phaseApplied: false, data: playerData };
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

  function updatePlayers(state, dt) {
    const present = new Set();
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
      const x = (p.x || 0) * sx;
      const z = (p.z || 0) * sz;
      instance.root.position.x += (x - instance.root.position.x) * Math.min(1, dt * 18);
      instance.root.position.z += (z - instance.root.position.z) * Math.min(1, dt * 18);
      instance.root.rotation.y = p.dir || 0;
      const widthScale = p.bodyWidth || 1;
      instance.root.scale.set(instance.baseScale * widthScale, instance.baseScale, instance.baseScale * widthScale);
      const targetY = (p.action === 'jump') ? .28 : (p.action === 'foul' || p.action === 'slide') ? -.08 : 0;
      const desiredY = instance.baseY + targetY;
      instance.root.position.y += (desiredY - instance.root.position.y) * Math.min(1, dt * 14);
      const desired = getDesiredAnimation(instance, p);
      setAnimation(instance, desired, .18);
      if (instance.action) {
        if (!instance.phaseApplied) { instance.mixer.setTime(instance.phase); instance.phaseApplied = true; }
        const speed = p.action === 'jump' ? .92 : p.action === 'foul' || p.action === 'slide' ? .82 : .88 + (p.anim || 0) * .30;
        instance.action.setEffectiveTimeScale(speed);
      }
      if (p.action === 'slide' || p.action === 'foul') {
        instance.root.rotation.z = THREE.MathUtils.damp(instance.root.rotation.z, p.action === 'slide' ? .65 : 1.15, 8, dt);
      } else {
        instance.root.rotation.z = THREE.MathUtils.damp(instance.root.rotation.z, 0, 8, dt);
      }
      instance.mixer.update(dt);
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
    scene.fog = new THREE.FogExp2(0x0a1c29, .00145);
    scene.environment = makeStadiumEnvironment();
    scene.environmentIntensity = .62;
    camera = new THREE.PerspectiveCamera(56, 1, .1, 320);
    buildLights(scene);

    fieldGroup = buildPitch(); scene.add(fieldGroup);
    scene.add(buildStandAndCrowd());

    // External pitch apron and tunnel-level floor.
    // A compact service apron frames the stadium without becoming a giant dark foreground slab.
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(132, 160), new THREE.MeshStandardMaterial({ color: 0x172733, roughness: .98 }));
    apron.rotation.x = -Math.PI / 2; apron.position.y = -.12; apron.receiveShadow = true; scene.add(apron);

    // Broadcast tunnel and corner service structures.
    const tunnelMat = new THREE.MeshStandardMaterial({ color: 0x142d3c, roughness: .8, metalness: .18 });
    for (const sign of [-1, 1]) {
      addBox(scene, 0, .9, sign * 57.5, 8.5, 1.7, 2.3, tunnelMat);
      addBox(scene, sign * 37.5, 1.3, 0, 1.2, 2.6, 4.5, tunnelMat);
    }

    ballMesh = createBall(); scene.add(ballMesh);

    // Invisible shadow catcher lets rigged players cast believable ground shadows over the existing pitch.
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(68, 105), new THREE.ShadowMaterial({ color: 0x07120e, opacity: .29 }));
    shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.position.y = .028; shadowPlane.receiveShadow = true; scene.add(shadowPlane);

    renderer = new THREE.WebGLRenderer({ canvas: playerCanvas, alpha: false, antialias: true, powerPreference: 'high-performance', stencil: false, depth: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, (innerWidth || 1200) < 800 ? 1.35 : 1.75));
    renderer.setSize(FRAME.clientWidth, FRAME.clientHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x071723, 1);

    const resize = () => {
      if (!renderer) return;
      const w = Math.max(1, FRAME.clientWidth), h = Math.max(1, FRAME.clientHeight);
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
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
    camera.lookAt(tx, ty, tz);
    camera.fov = THREE.MathUtils.radToDeg(c.fov || (Math.PI / 3.1));
    camera.aspect = c.aspect || FRAME.clientWidth / Math.max(1, FRAME.clientHeight);
    camera.updateProjectionMatrix();
  }

  function render() {
    if (!active) return;
    const now = performance.now();
    const dt = Math.min(.05, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    const state = window.FC28RenderState;
    if (state) {
      updateCamera(state);
      updatePlayers(state, dt);
      if (state.ball && ballMesh) {
        ballMesh.position.set(state.ball.x * sx, Math.max(.12, state.ball.y || .12), state.ball.z * sz);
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

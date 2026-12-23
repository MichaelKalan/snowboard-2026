import * as THREE from 'three';
import { HALF_WIDTH, centerX, groundY, seeded, type Course } from './course.ts';
import { HORIZON, createSky } from './sky.ts';
import { inkMaterial, inked, inkedMesh, textTexture, toonMaterial, type Part } from './toon.ts';
import { PAD, createVenues, nearVenue, venueSpots, type Venue } from './venues.ts';

const rand = seeded(7);

export function place(object: THREE.Object3D, d: number, lat: number, height = 0) {
  object.position.set(centerX(d) + lat, groundY(d) + height, -d);
}

function terrain(length: number, venues: Venue[]) {
  const columns = [-110, -60, -36, -24, -18, -HALF_WIDTH, -9, -4.5, 0, 4.5, 9, HALF_WIDTH, 18, 24, 36, 60, 110];
  const step = 4;
  const rows = Math.ceil((length + 460) / step);
  const positions: number[] = [];
  const colors: number[] = [];
  const index: number[] = [];
  const color = new THREE.Color();
  const sunlit = new THREE.Color('#fffaf0');
  const shade = new THREE.Color('#cfdfff');
  const wild = new THREE.Color('#b9ccf2');
  for (let row = 0; row < rows; row++) {
    const d = -80 + row * step;
    columns.forEach((lat) => {
      const out = Math.max(0, Math.abs(lat) - HALF_WIDTH);
      const bank = out * 0.22 + (out > 4 ? rand() * 2.8 : 0);
      // Level the snow under each venue.
      const venue = out > 0 && out < 24 && venues.find((v) => v.side === Math.sign(lat) && Math.abs(d - v.d) <= 11);
      positions.push(centerX(d) + lat, venue ? groundY(venue.d) + PAD : groundY(d) + bank, -d);
      const patch = 0.5 + 0.5 * Math.sin(d * 0.07 + lat * 0.21) * Math.sin(d * 0.031 - lat * 0.13);
      color.copy(sunlit).lerp(out > 0 ? wild : shade, out > 0 ? 0.35 + patch * 0.65 : patch * 0.7);
      colors.push(color.r, color.g, color.b);
    });
    if (row === 0) continue;
    for (let c = 1; c < columns.length; c++) {
      const a = (row - 1) * columns.length + c - 1;
      const b = row * columns.length + c - 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, toonMaterial);
}

function spot(d: number, lat: number, height: number, scale: number, turn = rand() * Math.PI * 2) {
  const object = new THREE.Object3D();
  place(object, d, lat, height);
  object.scale.setScalar(scale);
  object.rotation.y = turn;
  object.updateMatrix();
  return object.matrix;
}

function copies(geometry: THREE.BufferGeometry, material: THREE.Material, matrices: THREE.Matrix4[]) {
  const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
  matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
  mesh.computeBoundingSphere();
  return mesh;
}

/** Stretches of hillside drawn separately, so that only the ones near the camera cost anything. */
const CHUNK = 200;

function chunked(geometry: THREE.BufferGeometry, material: THREE.Material, matrices: THREE.Matrix4[]) {
  const chunks = new Map<number, THREE.Matrix4[]>();
  for (const matrix of matrices) {
    const key = Math.floor(-matrix.elements[14] / CHUNK);
    if (!chunks.has(key)) chunks.set(key, []);
    chunks.get(key)!.push(matrix);
  }
  return [...chunks].map(([key, group]) => {
    const mesh = copies(geometry, material, group);
    mesh.userData.from = key * CHUNK;
    return mesh;
  });
}

function scatter(parts: Part[], matrices: THREE.Matrix4[], line?: number) {
  const { fill, ink } = inked(parts, line);
  return [...chunked(fill, toonMaterial, matrices), ...chunked(ink, inkMaterial, matrices)];
}

function pine(): Part[] {
  const tiers: [number, number, number, string][] = [
    [1.45, 1.7, 1.55, '#1d6457'],
    [1.12, 1.55, 2.5, '#2a8567'],
    [0.78, 1.35, 3.4, '#43a878'],
  ];
  return [
    { geometry: new THREE.CylinderGeometry(0.2, 0.34, 1, 7), color: '#7a4a2a', at: [0, 0.5, 0] },
    ...tiers.flatMap(([r, h, y, color]): Part[] => [
      { geometry: new THREE.ConeGeometry(r, h, 9), color, at: [0, y, 0] },
      { geometry: new THREE.ConeGeometry(r * 0.48, h * 0.44, 9), color: '#f4f8ff', at: [0, y + h * 0.3, 0] },
    ]),
  ];
}

const stoneSpots = (length: number) =>
  Array.from({ length: Math.floor(length / 190) }, (_, i) => ({ d: 130 + i * 190, side: i % 2 ? 1 : -1 }));

function forest(course: Course, venues: Venue[]) {
  const matrices: THREE.Matrix4[] = [];
  const stones = stoneSpots(course.length);
  for (let d = -40; d < course.length + 300; d += 3.4) {
    for (const side of [-1, 1]) {
      const out = 3 + rand() * rand() * 34;
      if (out < 12 && stones.some((s) => s.side === side && Math.abs(s.d - d) < 9)) continue;
      if (out < 25 && nearVenue(venues, d, side, 24, 12)) continue;
      matrices.push(spot(d + rand() * 3, side * (HALF_WIDTH + out), out * 0.2, 0.8 + rand() * 1.1));
    }
  }
  return scatter(pine(), matrices, 0.05);
}

/** Rocks stay off the piste. */
function rocks(course: Course, venues: Venue[]) {
  const matrices: THREE.Matrix4[] = [];
  for (let d = 20; d < course.length + 100; d += 9 + rand() * 12) {
    const side = rand() < 0.5 ? -1 : 1;
    const out = 2 + rand() * 7;
    if (!nearVenue(venues, d, side, 14, 12)) matrices.push(spot(d, side * (HALF_WIDTH + out), out * 0.2, 0.6 + rand() * 0.7));
  }
  return scatter(
    [
      { geometry: new THREE.DodecahedronGeometry(0.95).scale(1.15, 0.75, 1), color: '#6f7da6' },
      { geometry: new THREE.DodecahedronGeometry(0.62).scale(1.2, 0.45, 1.05), color: '#f4f8ff', at: [0, 0.5, 0] },
    ],
    matrices,
    0.06,
  );
}

function drifts(course: Course, venues: Venue[]) {
  const matrices: THREE.Matrix4[] = [];
  for (let d = 0; d < course.length + 200; d += 11) {
    const side = rand() < 0.5 ? -1 : 1;
    const at = spot(d, side * (HALF_WIDTH + 1.5 + rand() * 9), 0.1, 0.6 + rand() * 1.4);
    if (!nearVenue(venues, d, side, 12, 12)) matrices.push(at);
  }
  const geometry = inked([{ geometry: new THREE.IcosahedronGeometry(1, 1).scale(1.5, 0.5, 1), color: '#eef4ff' }]).fill;
  return chunked(geometry, toonMaterial, matrices);
}

function flags(course: Course) {
  return ['#e4533d', '#f2c14e'].flatMap((cloth, i) => {
    const matrices: THREE.Matrix4[] = [];
    for (let d = 0; d < course.length; d += 26) matrices.push(spot(d, (i ? 1 : -1) * (HALF_WIDTH + 0.7), 0, 1, i ? Math.PI : 0));
    return scatter(
      [
        { geometry: new THREE.CylinderGeometry(0.07, 0.09, 2.6, 6), color: '#7a4a2a', at: [0, 1.3, 0] },
        { geometry: new THREE.ConeGeometry(0.3, 1.1, 3).scale(1, 1, 0.2), color: cloth, at: [0.6, 2.3, 0], turn: [0, 0, -Math.PI / 2] },
        { geometry: new THREE.OctahedronGeometry(0.14), color: '#f2c14e', at: [0, 2.7, 0] },
      ],
      matrices,
    );
  });
}

function standingStones(course: Course, venues: Venue[]) {
  const matrices = stoneSpots(course.length)
    .filter((s) => !nearVenue(venues, s.d, s.side, 25, 25))
    .map((s) => spot(s.d, s.side * (HALF_WIDTH + 6), 0.6, 1, Math.PI / 4));
  const stones = scatter(
    [
      { geometry: new THREE.CylinderGeometry(0.75, 1.15, 5.4, 4), color: '#8d93a8', at: [0, 2.7, 0] },
      { geometry: new THREE.ConeGeometry(1.05, 1, 4), color: '#f4f8ff', at: [0, 5.9, 0] },
      { geometry: new THREE.CylinderGeometry(1.5, 1.7, 0.7, 8), color: '#6f7690', at: [0, 0.2, 0] },
    ],
    matrices,
    0.07,
  );
  const runes = new THREE.CylinderGeometry(0.93, 0.98, 0.28, 4).translate(0, 3, 0);
  return [...stones, ...chunked(runes, new THREE.MeshBasicMaterial({ color: '#6ff2ff' }), matrices)];
}

function finishGate(d: number) {
  const span = HALF_WIDTH + 0.5;
  const parts: Part[] = [];
  for (const x of [-span, span])
    parts.push(
      { geometry: new THREE.CylinderGeometry(0.35, 0.5, 10.4, 8), color: '#7a4a2a', at: [x, 5.2, 0] },
      { geometry: new THREE.OctahedronGeometry(0.7), color: '#f2c14e', at: [x, 11, 0] },
    );
  parts.push({ geometry: new THREE.CylinderGeometry(0.22, 0.22, span * 2, 8), color: '#7a4a2a', at: [0, 10.2, 0], turn: [0, 0, Math.PI / 2] });
  for (let x = -span + 2; x < span - 1; x += 2)
    parts.push({ geometry: new THREE.ConeGeometry(0.55, 0.9, 3).scale(1, 1, 0.15), color: '#e4533d', at: [x, 7.6, 0], turn: [Math.PI, 0, 0] });
  const group = inkedMesh(parts, 0.07);
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(span * 2 - 1, 1.9),
    new THREE.MeshBasicMaterial({
      map: textTexture('◆  FINISH  ◆', 1024, 68, '#14506a', '#f2c14e'),
      transparent: true,
      side: THREE.DoubleSide,
    }),
  );
  banner.position.y = 9;
  group.add(banner);
  place(group, d, 0);
  return group;
}

export function createWorld(course: Course) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(HORIZON, 75, 330);
  scene.add(new THREE.HemisphereLight('#d9ecff', '#7f8fd0', 1.5));
  const sun = new THREE.DirectionalLight('#ffe2ad', 1.9);
  sun.position.set(-1, 1.4, 0.7);
  scene.add(sun);

  const sky = createSky();
  const venues = venueSpots(course.length);
  const bars = createVenues(course.length);
  const scenery = [
    ...forest(course, venues),
    ...rocks(course, venues),
    ...drifts(course, venues),
    ...flags(course),
    ...standingStones(course, venues),
  ];
  scene.add(sky.group, terrain(course.length, venues), ...scenery, ...bars.objects, finishGate(course.length));

  function update(camera: THREE.Camera, dt: number) {
    const cameraD = -camera.position.z;
    for (const mesh of scenery) mesh.visible = mesh.userData.from + CHUNK > cameraD - 20 && mesh.userData.from < cameraD + 340;
    bars.update(cameraD, dt);
    sky.update(camera, dt);
  }

  return { scene, update };
}

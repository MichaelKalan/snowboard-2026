import * as THREE from 'three';
import type { Look, RiderName } from './config.ts';
import { SLOPE, centerX } from './course.ts';
import { CRASH_TIME, cursing, type Rider } from './sim.ts';
import { inkedMesh, type Part } from './toon.ts';
import { place } from './world.ts';

const PITCH = -Math.atan(SLOPE);
const DARK = '#1b1c24';
const LEATHER = '#7a4a2a';
const SKIN = '#eebc93';
const WHITE = '#f4f4f1';

const ball = (r: number) => new THREE.SphereGeometry(r, 12, 9);
const dome = (r: number) => new THREE.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
const limb = (r: number, length: number) => new THREE.CapsuleGeometry(r, length, 3, 8);
const tube = (top: number, bottom: number, h: number) => new THREE.CylinderGeometry(top, bottom, h, 12);
const ring = (r: number, thick: number, arc = Math.PI * 2) => new THREE.TorusGeometry(r, thick, 6, 16, arc);
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const cone = (r: number, h: number) => new THREE.ConeGeometry(r, h, 8);
const flat: [number, number, number] = [Math.PI / 2, 0, 0];

// The head is centred on y = 1.68 and faces -z; the chest faces +x and the back -x.
const beard = (color: string): Part[] => [
  { geometry: ball(0.22).scale(1.12, 0.6, 1), color, at: [0, 1.51, -0.12] },
  { geometry: box(0.11, 0.028, 0.03), color: '#f4d9c4', at: [0, 1.545, -0.34] },
];

const goggles = (frame: string, lens: string): Part[] => [
  { geometry: ring(0.29, 0.045), color: frame, at: [0, 1.73, 0], turn: flat },
  { geometry: limb(0.1, 0.24).rotateZ(Math.PI / 2), color: frame, at: [0, 1.73, -0.25] },
  { geometry: limb(0.072, 0.22).rotateZ(Math.PI / 2), color: lens, at: [0, 1.73, -0.3] },
];

const helmet = (color: string): Part[] => [
  { geometry: dome(0.345), color, at: [0, 1.75, 0] },
  { geometry: ring(0.34, 0.03), color: DARK, at: [0, 1.76, 0], turn: flat },
];

/** Neck gaiter pulled up over mouth and nose. */
const gaiter = (color: string): Part[] => [
  { geometry: ball(0.305).scale(1, 0.62, 1), color, at: [0, 1.54, -0.015] },
];

const EXTRAS: Record<RiderName, () => Part[]> = {
  // Dark helmet, blue mirrored goggles, face mask.
  Michael: () => [
    ...helmet('#59614f'),
    ...goggles(DARK, '#3f97ee'),
    ...gaiter('#232b45'),
    { geometry: ring(0.27, 0.025), color: '#e0475a', at: [0, 1.48, 0], turn: flat },
    ...[-0.38, 0.38].map((z): Part => ({ geometry: box(0.3, 0.05, 0.1), color: '#e0475a', at: [0.02, 0.36, z] })),
  ],
  // Husky helmet cover, purple goggles, tie-dye jacket and board.
  Rimma: () => [
    { geometry: dome(0.34), color: '#9aa0ab', at: [0, 1.75, 0] },
    { geometry: ball(0.23), color: '#9aa0ab', at: [0, 2.08, -0.02] },
    { geometry: ball(0.14).scale(1, 0.75, 1.1), color: WHITE, at: [0, 2.02, -0.2] },
    { geometry: ball(0.055), color: DARK, at: [0, 2.05, -0.36] },
    ...[-1, 1].flatMap((s): Part[] => [
      { geometry: cone(0.1, 0.24), color: '#6d7380', at: [s * 0.17, 2.3, 0.02], turn: [0, 0, -s * 0.3] },
      { geometry: ball(0.038), color: DARK, at: [s * 0.09, 2.14, -0.21] },
      { geometry: cone(0.11, 0.36).rotateX(Math.PI), color: '#9aa0ab', at: [s * 0.33, 1.66, 0.03] },
      { geometry: limb(0.08, 0.24), color: '#9a6a45', at: [s * 0.2, 1.44, 0.14] },
    ]),
    ...goggles(WHITE, '#6b4be8'),
    ...([
      [-0.14, 1.2, 0.26], [0.18, 1.0, 0.25], [-0.24, 0.92, -0.2], [0.26, 1.22, -0.1], [-0.27, 1.16, -0.02],
    ] as const).map(([x, y, z], i): Part => ({ geometry: ball(0.09), color: i % 2 ? '#8f3b55' : '#f4dcd8', at: [x, y, z] })),
    ...[-0.62, 0.05, 0.58].map((z): Part => ({ geometry: ball(0.1).scale(1, 0.15, 1.4), color: WHITE, at: [0.03, 0.14, z] })),
  ],
  // Grey vented helmet with camera mount, white goggles, black gaiter and backpack.
  Roman: () => [
    ...helmet('#a3a9b1'),
    ...[-0.13, 0.13].map((x): Part => ({ geometry: box(0.05, 0.05, 0.2), color: '#4a4f57', at: [x, 2.05, 0], })),
    { geometry: box(0.14, 0.12, 0.12), color: DARK, at: [0, 2.14, -0.04] },
    ...goggles(WHITE, '#3a4458'),
    ...gaiter(DARK),
    { geometry: limb(0.2, 0.26), color: DARK, at: [-0.36, 1.13, 0] },
    ...[-0.17, 0.17].map((z): Part => ({ geometry: box(0.04, 0.4, 0.07), color: DARK, at: [0.29, 1.19, z], turn: [0, 0, 0.2] })),
  ],
  // Teal helmet with pompom, goggles, long auburn hair, fur-trimmed hood, purple scarf.
  Danna: () => [
    { geometry: box(0.11, 0.028, 0.03), color: '#b4505f', at: [0, 1.56, -0.28] },
    { geometry: limb(0.21, 0.4).scale(1.3, 1, 0.65), color: '#6d2c22', at: [0, 1.4, 0.21] },
    ...[-0.26, 0.26].map((x): Part => ({ geometry: limb(0.085, 0.42), color: '#6d2c22', at: [x, 1.45, -0.02] })),
    ...helmet('#1ea7b0'),
    ...goggles(WHITE, '#8a4fd8'),
    { geometry: ball(0.13), color: DARK, at: [0, 2.14, 0.06] },
    { geometry: ring(0.18, 0.07), color: '#7a3575', at: [0, 1.43, 0], turn: flat },
    { geometry: ring(0.27, 0.1), color: '#ded3bd', at: [0, 1.34, 0.02], turn: flat },
    { geometry: ball(0.23).scale(1.1, 0.8, 0.7), color: '#90949e', at: [0, 1.2, 0.27] },
  ],
  // Orange helmet and goggles over curly dark hair, short beard, wool jacket, market mug.
  Paul: () => [
    ...beard('#4a2c1c'),
    ...helmet('#e8792b'),
    ...goggles(DARK, '#ffb400'),
    ...([
      [0.29, 1.72, 0.06], [-0.29, 1.72, 0.06], [0.2, 1.67, 0.22], [-0.2, 1.67, 0.22], [0, 1.65, 0.27],
    ] as const).map(([x, y, z]): Part => ({ geometry: ball(0.11), color: '#3b2316', at: [x, y, z] })),
    { geometry: ring(0.21, 0.07), color: '#bdbab3', at: [0, 1.42, 0], turn: flat },
    { geometry: tube(0.25, 0.27, 0.14), color: '#44382e', at: [0, 1.34, 0] },
    { geometry: tube(0.1, 0.09, 0.18), color: '#b3372f', at: [0.06, 1.16, -0.7] },
    { geometry: ring(0.06, 0.022), color: '#b3372f', at: [0.17, 1.16, -0.7] },
    { geometry: tube(0.075, 0.075, 0.02), color: '#f4e3c1', at: [0.06, 1.26, -0.7] },
  ],
  // Black helmet, silver mirrored goggles, face gaiter, black-and-grey jacket, white mittens with a black band.
  Dan: () => [
    ...helmet('#262830'),
    ...goggles(DARK, '#c3cedd'),
    ...gaiter('#2b2e37'),
    // Pulled right up to the goggles.
    { geometry: tube(0.298, 0.26, 0.17), color: '#2b2e37', at: [0, 1.6, 0] },
    ...[-0.34, 0.34].map((x): Part => ({ geometry: box(0.02, 0.07, 0.13), color: WHITE, at: [x, 1.85, -0.04] })),
    { geometry: ring(0.21, 0.08), color: '#c6c8c6', at: [0, 1.39, 0], turn: flat },
    { geometry: tube(0.368, 0.39, 0.11), color: '#17181f', at: [0, 0.77, 0] },
    { geometry: box(0.03, 0.035, 0.2), color: '#17181f', at: [0.29, 1.19, -0.04] },
    ...[-0.68, 0.68].map((z): Part => ({ geometry: ball(0.135).scale(1, 0.3, 1), color: '#17181f', at: [0, 1.0, z] })),
  ],
};

function figure(look: Look) {
  const sides = [-1, 1];
  return inkedMesh([
    { geometry: limb(0.23, 1.3).rotateX(Math.PI / 2).scale(1, 0.24, 1), color: look.board, at: [0, 0.08, 0] },
    { geometry: box(0.12, 0.02, 1.15), color: look.stripe, at: [0, 0.14, 0] },
    ...sides.flatMap((s): Part[] => [
      { geometry: limb(0.14, 0.16).rotateZ(Math.PI / 2), color: look.boots, at: [0.02, 0.26, s * 0.38] },
      { geometry: limb(0.12, 0.42), color: look.pants, at: [0, 0.57, s * 0.29], turn: [-s * 0.27, 0, 0] },
      { geometry: limb(0.095, 0.4), color: look.sleeves, at: [0, 1.17, s * 0.45], turn: [-s * 0.95, 0, 0] },
      { geometry: ball(0.12), color: look.gloves, at: [0, 1.0, s * 0.68] },
    ]),
    { geometry: tube(0.23, 0.38, 0.68), color: look.jacket, at: [0, 1.06, 0] },
    { geometry: tube(0.325, 0.34, 0.1), color: look.belt ?? LEATHER, at: [0, 0.95, 0] },
    { geometry: ball(0.29), color: SKIN, at: [0, 1.68, 0] },
    ...EXTRAS[look.name](),
  ]);
}

/** Overhead name as a slanted dark plate with a rider-colored underline, matching the HUD. */
function nameTag(name: string, color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 68;
  const ctx = canvas.getContext('2d')!;
  const plate = (top: number, bottom: number, fill: string) => {
    const lean = (y: number) => 20 * (1 - y / canvas.height);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(lean(top), top);
    ctx.lineTo(236 + lean(top), top);
    ctx.lineTo(236 + lean(bottom), bottom);
    ctx.lineTo(lean(bottom), bottom);
    ctx.fill();
  };
  plate(2, 66, '#101117');
  plate(52, 62, color);
  ctx.font = 'italic 40px Impact, Haettenschweiler, "Arial Narrow", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.toUpperCase(), 128, 29, 200);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const bubbleSize = { width: 5.2, height: 2.9 };
let bubbleSkin: THREE.SpriteMaterial | undefined;

/** Comic-book speech bubble, its tail pointing down at whoever is talking. One drawing shared by all riders. */
function speechBubble() {
  if (!bubbleSkin) {
    const canvas = document.createElement('canvas');
    canvas.width = 520;
    canvas.height = 290;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#101117';
    ctx.lineWidth = 12;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.ellipse(260, 115, 250, 105, 0, Math.PI * 0.62, Math.PI * 2.52);
    ctx.lineTo(205, 282);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#101117';
    ctx.font = 'bold 62px "Comic Sans MS", "Chalkboard SE", "Marker Felt", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FUCKING', 260, 80, 400);
    ctx.fillText('SKIERS!', 260, 152, 400);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    bubbleSkin = new THREE.SpriteMaterial({ map, depthTest: false, fog: false });
  }
  const sprite = new THREE.Sprite(bubbleSkin);
  // Anchored at the tail's tip.
  sprite.center.set(205 / 520, 0);
  sprite.renderOrder = 3;
  sprite.visible = false;
  return sprite;
}

export function createRiderModel(look: Look) {
  const body = figure(look);
  const scaled = new THREE.Group().add(body);
  scaled.scale.setScalar(1.4);

  const board = new THREE.Group().add(scaled);
  board.rotation.order = 'YXZ';

  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: nameTag(look.name, look.accent),
      depthTest: false,
    }),
  );
  label.scale.set(2.6, 0.69, 1);
  label.renderOrder = 2;

  const marker = new THREE.Group();
  const gold = new THREE.MeshBasicMaterial({ color: '#ffd45c' });
  const circle = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.09, 4, 40), gold);
  circle.rotation.x = -Math.PI / 2 + PITCH;
  const gem = inkedMesh([{ geometry: new THREE.OctahedronGeometry(0.4).scale(0.8, 1.3, 0.8), color: '#ffd45c' }], 0.07);
  marker.add(circle, gem);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1, 18),
    new THREE.MeshBasicMaterial({ color: '#3a4f9a', transparent: true, opacity: 0.28, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2 + PITCH;

  const hit = new THREE.Mesh(new THREE.SphereGeometry(2), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 1.8;

  const bubble = speechBubble();
  const root = new THREE.Group().add(board, label, marker, shadow, hit, bubble);

  let tagScale = 1;
  /** Size of the name tag and speech bubble, relative to their desktop size. */
  function tags(scale: number) {
    tagScale = scale;
    label.scale.set(2.6 * scale, 0.69 * scale, 1);
  }

  function update(rider: Rider, selected: boolean, time: number, posing: boolean) {
    place(root, rider.d, rider.lat);
    const height = rider.h;
    board.position.y = height;
    label.position.y = 3.65 + height;
    shadow.position.y = 0.06;
    marker.visible = selected;
    bubble.visible = !posing && cursing(rider);
    bubble.position.y = 4.1 + height;
    // Pops in with a little overshoot.
    const age = CRASH_TIME + 2.5 - rider.safe;
    const pop = tagScale * Math.min(1, age * 7) * (1 + 0.25 * Math.max(0, 1 - Math.abs(age - 0.16) * 8));
    bubble.scale.set(bubbleSize.width * pop, bubbleSize.height * pop, 1);
    circle.position.y = 0.12;
    gem.position.y = 4.65 + height + Math.sin(time * 4) * 0.18;
    gem.rotation.y = time * 2.5;

    const heading = Math.atan2(centerX(rider.d + 1) - centerX(rider.d - 1), 2) + Math.atan2(rider.vLat, Math.max(rider.speed, 6));
    board.rotation.set(PITCH, -heading, -rider.vLat * 0.035);

    // On the title and finish screens riders turn round to show their faces to the camera.
    body.rotation.set(0, posing ? Math.PI : 0, 0);
    body.position.set(0, 0, 0);
    if (rider.down > 0) {
      const t = 1 - rider.down / CRASH_TIME;
      if (t < 0.55) {
        body.rotation.x = -(t / 0.55) * Math.PI * 2;
        body.position.y = Math.sin((t / 0.55) * Math.PI) * 1.1;
      } else {
        const lying = 1 - (t - 0.55) / 0.45;
        body.rotation.z = lying * 1.35;
        body.position.y = lying * 0.15;
      }
    }
    body.visible = rider.down > 0 || rider.safe === 0 || Math.floor(time * 12) % 2 === 0;
  }

  return { root, hit, update, tags };
}

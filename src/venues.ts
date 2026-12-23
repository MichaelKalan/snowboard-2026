/** Après-ski beside the piste: chalet bars with terraces, umbrellas, string lights and dancers. */
import * as THREE from 'three';
import { HALF_WIDTH, centerX, groundY, seeded } from './course.ts';
import { inkMaterial, inked, textTexture, toonMaterial, type Part } from './toon.ts';

export type Venue = { d: number; side: -1 | 1 };

/** Distance from the piste edge to the middle of a venue. */
const OUT = 9.5;
/** Height of the levelled snow a venue stands on, above the piste at the same distance. */
export const PAD = 0.25;

export function venueSpots(length: number): Venue[] {
  const along: Venue[] = [];
  for (let d = 170, i = 0; d < length - 70; d += 115, i++) along.push({ d, side: i % 2 ? -1 : 1 });
  return [
    { d: 42, side: 1 },
    { d: 78, side: -1 },
    ...along,
    // A party either side of the finish.
    { d: length + 18, side: 1 },
    { d: length + 30, side: -1 },
  ];
}

export const nearVenue = (venues: Venue[], d: number, side: number, uphill: number, downhill: number) =>
  venues.some((v) => v.side === side && d > v.d - uphill && d < v.d + downhill);

const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const rod = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 6);
const prism = (r: number, length: number) =>
  new THREE.CylinderGeometry(r, r, length, 3, 1, false, Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 0.45, 1);

const WOOD = '#8a5a34';
const DARK = '#2a2d3d';
const SNOW = '#f7faff';

const THEMES = [
  { wall: '#a86b3c', trim: '#d6343c', umbrella: '#e63946' },
  { wall: '#7d5238', trim: '#1f9e8f', umbrella: '#ffb400' },
  { wall: '#b9824f', trim: '#3a5bd9', umbrella: '#8e44ec' },
];
const SIGNS = ['APRÈS SKI', 'LE CHALET BAR', 'VIN CHAUD', 'RACLETTE', 'LA TERRASSE', 'BAR 2 ALPES'];

function building({ wall, trim, umbrella }: (typeof THEMES)[number]): Part[] {
  const posts = [-5.5, -3.3, -1.1, 1.1, 3.3, 5.5];
  return [
    // Deck and its stone footing.
    { geometry: box(11.6, 1, 10.4), color: WOOD, at: [0, 0.5, 0] },
    { geometry: box(11.8, 1.6, 10.6), color: '#6f7690', at: [0, -0.8, 0] },
    // Chalet with a snowy gable roof.
    { geometry: box(8, 3.2, 4), color: wall, at: [0, 2.6, -3] },
    { geometry: box(9.4, 0.22, 5.2), color: trim, at: [0, 4.28, -3] },
    { geometry: prism(2.95, 9.6), color: SNOW, at: [0, 5.02, -3] },
    { geometry: box(0.7, 1.5, 0.7), color: '#6f7690', at: [2.6, 5.8, -3.4] },
    { geometry: box(1.3, 2, 0.12), color: DARK, at: [0, 2, -0.97] },
    ...[-2.6, 2.6].map((x): Part => ({ geometry: box(1.8, 1.5, 0.1), color: trim, at: [x, 2.35, -0.98] })),
    // Terrace railing.
    ...posts.map((x): Part => ({ geometry: box(0.16, 0.9, 0.16), color: DARK, at: [x, 1.45, 5.05] })),
    { geometry: box(11.2, 0.14, 0.14), color: trim, at: [0, 1.9, 5.05] },
    // Posts for the string lights.
    ...[-5.65, 5.65].map((x): Part => ({ geometry: rod(0.12, 3.8), color: DARK, at: [x, 2.9, 5.05] })),
    // Umbrella tables.
    ...[-3.9, 3.9].flatMap((x): Part[] => [
      { geometry: rod(0.07, 3), color: DARK, at: [x, 2.5, 2.4] },
      { geometry: new THREE.ConeGeometry(1.7, 0.85, 8), color: umbrella, at: [x, 4.15, 2.4] },
      { geometry: new THREE.ConeGeometry(0.55, 0.3, 8), color: SNOW, at: [x, 4.55, 2.4] },
      { geometry: new THREE.CylinderGeometry(0.7, 0.7, 0.1, 10), color: SNOW, at: [x, 1.95, 2.4] },
      { geometry: rod(0.09, 0.2), color: '#d6343c', at: [x + 0.25, 2.1, 2.5] },
    ]),
    // Speakers and DJ table.
    ...[-5, 5].map((x): Part => ({ geometry: box(0.85, 1.5, 0.75), color: DARK, at: [x, 1.75, -0.4] })),
    { geometry: box(1.8, 0.85, 0.5), color: DARK, at: [-2.4, 1.43, -0.15] },
    // Skis and boards parked in the snow.
    ...['#d6343c', '#1f9e8f', '#ffb400', '#8e44ec'].map(
      (color, i): Part => ({ geometry: box(0.2, 2.3, 0.07), color, at: [-6.4, 1.05, 1.2 + i * 0.5], turn: [0, 0, -0.18] }),
    ),
  ];
}

/** Warm windows and coloured bulbs, unlit so they glow. */
function glow(): Part[] {
  const colors = ['#ffd45c', '#ff5d8f', '#5ce1ff', '#9dff6a'];
  return [
    ...[-2.6, 2.6].map((x): Part => ({ geometry: box(1.45, 1.15, 0.12), color: '#ffd27a', at: [x, 2.35, -0.95] })),
    ...Array.from({ length: 15 }, (_, i): Part => {
      const x = -5.3 + (i * 10.6) / 14;
      return { geometry: new THREE.OctahedronGeometry(0.16), color: colors[i % 4], at: [x, 4.75 - 0.55 * (1 - (x / 5.6) ** 2), 5.05] };
    }),
    ...[-5, 5].map((x): Part => ({ geometry: new THREE.CylinderGeometry(0.26, 0.26, 0.05, 10), color: '#5ce1ff', at: [x, 1.8, 0], turn: [Math.PI / 2, 0, 0] })),
  ];
}

/** A dancer with both arms in the air, facing +z. */
function dancer(color: string, hat: string, pants: string): Part[] {
  const sides = [-1, 1];
  return [
    ...sides.flatMap((s): Part[] => [
      { geometry: new THREE.CapsuleGeometry(0.11, 0.55, 2, 6), color: pants, at: [s * 0.17, 0.42, 0], turn: [0, 0, s * 0.12] },
      { geometry: new THREE.CapsuleGeometry(0.085, 0.5, 2, 6), color, at: [s * 0.42, 1.5, 0], turn: [0, 0, -s * 0.6] },
      { geometry: new THREE.SphereGeometry(0.1, 6, 5), color: '#eebc93', at: [s * 0.62, 1.82, 0] },
    ]),
    { geometry: new THREE.CylinderGeometry(0.21, 0.3, 0.68, 8), color, at: [0, 1.08, 0] },
    { geometry: new THREE.SphereGeometry(0.25, 8, 6), color: '#eebc93', at: [0, 1.66, 0] },
    { geometry: new THREE.SphereGeometry(0.27, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), color: hat, at: [0, 1.73, 0] },
    { geometry: box(0.3, 0.08, 0.06), color: DARK, at: [0, 1.67, 0.23] },
  ];
}

const DANCERS = [
  ['#ff5d8f', '#ffd21f', '#2a2d3d'],
  ['#00b8d4', '#ffffff', '#3a4a6e'],
  ['#ffb400', '#d6343c', '#2a2d3d'],
  ['#8e44ec', '#5ce1ff', '#1c1d24'],
  ['#57c84d', '#ff5d8f', '#3a4a6e'],
  ['#e63946', '#f7faff', '#7a6242'],
];
const FLOOR: [number, number][] = [
  [-1.8, 1.4], [0.3, 2.4], [1.9, 0.9], [-0.7, 4], [2, 3.9], [-2.3, 3.4], [0.7, 0.3], [-2.4, -0.7],
];

export function createVenues(length: number) {
  const rand = seeded(5);
  const shine = new THREE.MeshBasicMaterial({ vertexColors: true });
  const themes = THEMES.map((theme) => inked(building(theme), 0.06));
  const lights = inked(glow()).fill;
  const people = DANCERS.map(([color, hat, pants]) => inked(dancer(color, hat, pants), 0.03));
  const signs = SIGNS.map(
    (text) => new THREE.MeshBasicMaterial({ map: textTexture(text, 512, 96, '#3a2416', '#ffd27a'), transparent: true }),
  );
  const signShape = new THREE.PlaneGeometry(5.2, 0.98);

  const venues = venueSpots(length).map((venue, index) => {
    const group = new THREE.Group();
    group.position.set(centerX(venue.d) + venue.side * (HALF_WIDTH + OUT), groundY(venue.d) + PAD, -venue.d);
    // Turned toward the piste and back up the hill, so riders see the front as they approach.
    group.rotation.y = -venue.side;
    const { fill, ink } = themes[index % themes.length];
    const sign = new THREE.Mesh(signShape, signs[index % signs.length]);
    sign.position.set(0, 3.7, -0.9);
    group.add(new THREE.Mesh(fill, toonMaterial), new THREE.Mesh(ink, inkMaterial), new THREE.Mesh(lights, shine), sign);

    const dancers = FLOOR.map(([x, z]) => {
      const look = people[Math.floor(rand() * people.length)];
      const person = new THREE.Group().add(new THREE.Mesh(look.fill, toonMaterial), new THREE.Mesh(look.ink, inkMaterial));
      person.position.set(x, 1, z);
      person.scale.setScalar(1.25);
      group.add(person);
      return { person, phase: rand() * Math.PI * 2 };
    });
    return { d: venue.d, group, dancers };
  });

  let time = 0;
  function update(cameraD: number, dt: number) {
    time += dt;
    for (const { d, group, dancers } of venues) {
      group.visible = d > cameraD - 10 && d < cameraD + 340;
      if (!group.visible) continue;
      for (const { person, phase } of dancers) {
        const beat = time * 6.5 + phase;
        person.position.y = 1 + Math.abs(Math.sin(beat)) * 0.35;
        person.rotation.set(0, Math.sin(time * 2.2 + phase) * 1.1, Math.sin(beat) * 0.12);
      }
    }
  }

  return { objects: venues.map((v) => v.group), update };
}

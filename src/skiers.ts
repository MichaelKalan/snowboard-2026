/** Other people on the piste: the things to steer around. */
import * as THREE from 'three';
import { SLOPE, centerX, skierAt, type Course } from './course.ts';
import { inkMaterial, inked, toonMaterial, type Part } from './toon.ts';
import { place } from './world.ts';

const PITCH = -Math.atan(SLOPE);
const DARK = '#1b1c24';

const LOOKS = [
  { jacket: '#57c84d', pants: '#2a2d3d', helmet: '#f7faff' },
  { jacket: '#8e44ec', pants: '#3a4a6e', helmet: '#ffd21f' },
  { jacket: '#00b8d4', pants: '#1c1d24', helmet: '#ff6a00' },
  { jacket: '#ffd21f', pants: '#3a4a6e', helmet: '#3a5bd9' },
];

const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);

/** A skier facing downhill (-z), with two skis and poles. */
function skier({ jacket, pants, helmet }: (typeof LOOKS)[number]): Part[] {
  return [
    ...[-1, 1].flatMap((s): Part[] => [
      { geometry: box(0.15, 0.06, 2), color: '#e63946', at: [s * 0.23, 0.05, 0] },
      { geometry: box(0.15, 0.06, 0.3), color: '#e63946', at: [s * 0.23, 0.12, -1.08], turn: [0.5, 0, 0] },
      { geometry: box(0.2, 0.22, 0.34), color: DARK, at: [s * 0.23, 0.19, 0] },
      { geometry: new THREE.CapsuleGeometry(0.12, 0.5, 2, 8), color: pants, at: [s * 0.21, 0.58, 0.02], turn: [0.15, 0, 0] },
      { geometry: new THREE.CapsuleGeometry(0.09, 0.42, 2, 8), color: jacket, at: [s * 0.38, 1.18, -0.1], turn: [0.55, 0, s * 0.35] },
      { geometry: new THREE.SphereGeometry(0.11, 8, 6), color: DARK, at: [s * 0.48, 0.95, -0.28] },
      { geometry: new THREE.CylinderGeometry(0.025, 0.025, 1.25, 5), color: '#c7cede', at: [s * 0.54, 0.55, 0.05], turn: [-0.55, 0, 0] },
    ]),
    { geometry: new THREE.CylinderGeometry(0.23, 0.34, 0.7, 10), color: jacket, at: [0, 1.1, 0], turn: [-0.12, 0, 0] },
    { geometry: new THREE.SphereGeometry(0.27, 10, 8), color: '#eebc93', at: [0, 1.66, -0.06] },
    { geometry: new THREE.SphereGeometry(0.31, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), color: helmet, at: [0, 1.71, -0.06] },
    { geometry: box(0.42, 0.13, 0.12), color: DARK, at: [0, 1.7, -0.3] },
  ];
}

export function createSkiers(course: Course) {
  const looks = LOOKS.map((look) => inked(skier(look)));
  const skiers = course.skiers.map((data, i) => {
    const { fill, ink } = looks[i % looks.length];
    const group = new THREE.Group().add(new THREE.Mesh(fill, toonMaterial), new THREE.Mesh(ink, inkMaterial));
    group.scale.setScalar(1.4);
    group.rotation.order = 'YXZ';
    return { data, group };
  });

  function update(clock: number, cameraD: number) {
    for (const { data, group } of skiers) {
      const { d, lat } = skierAt(data, clock);
      group.visible = d > cameraD - 5 && d < cameraD + 340;
      if (!group.visible) continue;
      place(group, d, lat);
      const sideways = data.sway * data.rate * Math.cos(data.phase + clock * data.rate);
      const heading = Math.atan2(centerX(d + 1) - centerX(d - 1), 2) + Math.atan2(sideways, data.speed);
      group.rotation.set(PITCH, -heading, -sideways * 0.06);
    }
  }

  return { objects: skiers.map((s) => s.group), update };
}

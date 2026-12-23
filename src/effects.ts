import * as THREE from 'three';
import { centerX, groundY } from './course.ts';
import type { Rider } from './sim.ts';

const TRAIL = 26;
const SPRAY = 500;
const GRAVITY = 9;

function trail() {
  const positions = new Float32Array(TRAIL * 2 * 3);
  const colors = new Float32Array(TRAIL * 2 * 4);
  const index: number[] = [];
  for (let i = 0; i < TRAIL; i++) {
    const alpha = 0.32 * (1 - i / (TRAIL - 1));
    colors.set([0.3, 0.45, 0.85, alpha, 0.3, 0.45, 0.85, alpha], i * 8);
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
  );
  mesh.frustumCulled = false;
  let points: { d: number; lat: number; width: number }[] = [];

  function update(rider: Rider) {
    const width = rider.h === 0 && rider.down === 0 ? 0.2 : 0;
    const head = { d: rider.d, lat: rider.lat, width };
    if (!points.length) points = Array.from({ length: TRAIL }, () => head);
    else if (rider.d - points[1].d > 0.6) points = [head, head, ...points.slice(1, TRAIL - 1)];
    else points[0] = head;
    points.forEach((p, i) => {
      const x = centerX(p.d) + p.lat;
      const y = groundY(p.d) + 0.05;
      positions.set([x - p.width, y, -p.d, x + p.width, y, -p.d], i * 6);
    });
    geometry.attributes.position.needsUpdate = true;
  }

  return { mesh, update, clear: () => (points = []) };
}

export function createEffects(count: number) {
  const trails = Array.from({ length: count }, trail);
  const last = Array.from({ length: count }, () => ({ h: 0, down: 0 }));

  const positions = new Float32Array(SPRAY * 3).fill(1e5);
  const velocity = new Float32Array(SPRAY * 3);
  const life = new Float32Array(SPRAY);
  let next = 0;
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const spray = new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#ffffff', size: 0.3 }));
  spray.frustumCulled = false;

  function burst(rider: Rider, amount: number, force: number) {
    for (let i = 0; i < amount; i++) {
      next = (next + 1) % SPRAY;
      positions.set([centerX(rider.d) + rider.lat, groundY(rider.d) + 0.2, -rider.d], next * 3);
      velocity.set(
        [(Math.random() - 0.5) * force - rider.vLat * 0.3, Math.random() * force * 0.6, -rider.speed * 0.5 + (Math.random() - 0.5) * force],
        next * 3,
      );
      life[next] = 0.35 + Math.random() * 0.35;
    }
  }

  function update(riders: Rider[], dt: number) {
    riders.forEach((rider, i) => {
      const before = last[i];
      trails[i].update(rider);
      if (rider.down > before.down) burst(rider, 45, 8);
      else if (before.h > 0 && rider.h === 0) burst(rider, 25, 5);
      else if (rider.h === 0 && rider.down === 0 && (Math.abs(rider.vLat) > 3.5 || rider.speed < 13) && rider.speed > 1)
        burst(rider, 2, 3);
      before.h = rider.h;
      before.down = rider.down;
    });
    for (let i = 0; i < SPRAY; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      velocity[i * 3 + 1] -= GRAVITY * dt;
      for (let axis = 0; axis < 3; axis++) positions[i * 3 + axis] += velocity[i * 3 + axis] * dt;
      if (life[i] <= 0) positions[i * 3 + 1] = 1e5;
    }
    geometry.attributes.position.needsUpdate = true;
  }

  function reset() {
    trails.forEach((t) => t.clear());
    last.forEach((l) => (l.h = l.down = 0));
    life.fill(0);
    positions.fill(1e5);
  }

  return { objects: [...trails.map((t) => t.mesh), spray], update, reset };
}

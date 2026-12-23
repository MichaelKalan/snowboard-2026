import * as THREE from 'three';
import { seeded } from './course.ts';

export const HORIZON = '#e4eef2';

const rand = seeded(11);
const SUN = new THREE.Vector3(-0.38, 0.1, -1).normalize();
const LIGHT = new THREE.Vector3(-1, 0.6, 0.5).normalize();

function dome() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      horizon: { value: new THREE.Color(HORIZON) },
      glow: { value: new THREE.Color('#ffe3b0') },
      mid: { value: new THREE.Color('#8fd0ee') },
      top: { value: new THREE.Color('#2f72c9') },
      sun: { value: SUN },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 horizon, glow, mid, top, sun;
      varying vec3 direction;
      void main() {
        vec3 ray = normalize(direction);
        vec3 color = mix(horizon, mid, smoothstep(0.0, 0.13, ray.y));
        color = mix(color, top, smoothstep(0.11, 0.42, ray.y));
        float facing = max(dot(ray, sun), 0.0);
        color = mix(color, glow, pow(facing, 18.0) * 0.8 * step(0.0, ray.y + 0.03));
        color = mix(color, vec3(1.0, 0.97, 0.85), smoothstep(0.99925, 0.9995, facing));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), material);
  mesh.renderOrder = -1;
  return mesh;
}

const basic = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });

function peak(radius: number, height: number, haze: number) {
  const seed = rand() * 100;
  const cone = new THREE.ConeGeometry(radius, height, 13, 8);
  const points = cone.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const [x, y, z] = [points.getX(i), points.getY(i), points.getZ(i)];
    const angle = Math.atan2(x, z);
    const up = y / height + 0.5;
    const bulge = 1 + 0.2 * Math.sin(angle * 3 + seed) + 0.14 * Math.sin(angle * 7 + up * 13 + seed * 2);
    points.setXYZ(i, x * bulge, y, z * bulge);
  }
  const geometry = cone.toNonIndexed();
  geometry.computeVertexNormals();
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const colors = new Float32Array(position.count * 3);
  const air = new THREE.Color(HORIZON);
  const color = new THREE.Color();
  const n = new THREE.Vector3();
  for (let face = 0; face < position.count; face += 3) {
    const middle = (position.getY(face) + position.getY(face + 1) + position.getY(face + 2)) / 3;
    const up = middle / height + 0.5;
    const angle = Math.atan2(position.getX(face), position.getZ(face));
    const snow = up > 0.6 + 0.09 * Math.sin(angle * 5 + seed);
    const lit = n.fromBufferAttribute(normal, face).dot(LIGHT) > 0.15;
    color.set(snow ? (lit ? '#fffaf0' : '#b7cbf0') : lit ? '#7b93c4' : '#56699f');
    color.lerp(air, Math.min(1, haze + (1 - up) * 0.45));
    for (let i = 0; i < 3; i++) color.toArray(colors, (face + i) * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return new THREE.Mesh(geometry, basic);
}

function ranges() {
  const group = new THREE.Group();
  const add = (x: number, z: number, radius: number, height: number, haze: number) => {
    const mesh = peak(radius, height, haze);
    mesh.position.set(x, height / 2 - 175, z);
    group.add(mesh);
  };
  for (let i = 0; i < 12; i++) add((i - 5.5) * 105 + rand() * 50, -780 - rand() * 40, 90 + rand() * 50, 170 + rand() * 70, 0.45);
  add(40, -720, 170, 305, 0.18);
  for (const x of [-430, -300, -190, 210, 320, 460]) add(x + rand() * 40, -610 - rand() * 50, 100 + rand() * 40, 140 + rand() * 100, 0.1);
  return group;
}

function clouds() {
  const group = new THREE.Group();
  const puff = new THREE.IcosahedronGeometry(1, 2);
  const position = puff.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    color.set(position.getY(i) > -0.1 ? '#fffaf0' : '#d8def8').toArray(colors, i * 3);
  }
  puff.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  for (let i = 0; i < 9; i++) {
    const cloud = new THREE.Group();
    const size = 9 + rand() * 10;
    for (let j = 0; j < 5; j++) {
      const ball = new THREE.Mesh(puff, basic);
      const s = size * (j === 2 ? 1.3 : 0.6 + rand() * 0.4);
      ball.position.set((j - 2) * size * 0.95, s * 0.2, rand() * 4);
      ball.scale.set(s * 1.25, s * 0.62, s);
      cloud.add(ball);
    }
    cloud.position.set((i - 4) * 135 + rand() * 60, 25 + rand() * 75, -840);
    group.add(cloud);
  }
  return group;
}

export function createSky() {
  const group = new THREE.Group();
  const backdrop = dome();
  const mountains = ranges();
  const drifting = clouds();

  const dot = document.createElement('canvas');
  dot.width = dot.height = 32;
  const ctx = dot.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.arc(16, 16, 15, 0, Math.PI * 2);
  ctx.fill();

  const flakes = new THREE.BufferGeometry();
  flakes.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      Array.from({ length: 450 }, () => [(rand() - 0.5) * 60, rand() * 25, -rand() * 60]).flat(),
      3,
    ),
  );
  const snowfall = new THREE.Points(
    flakes,
    new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: 0.16, transparent: true, depthWrite: false }),
  );
  snowfall.frustumCulled = false;

  group.add(backdrop, mountains, drifting, snowfall);

  function update(camera: THREE.Camera, dt: number) {
    const { x, y, z } = camera.position;
    backdrop.position.copy(camera.position);
    mountains.position.set(x * 0.85, y, z);
    drifting.position.set(x, y, z);
    for (const cloud of drifting.children) cloud.position.x = ((cloud.position.x + dt * 3 + 650) % 1300) - 650;
    snowfall.position.set(x, y - 14, z);
    const p = flakes.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) - dt * 2.2 + 25) % 25);
    p.needsUpdate = true;
  }

  return { group, update };
}

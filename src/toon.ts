import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const SERIF = "Cochin, 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif";

const bands = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
bands.needsUpdate = true;

export const toonMaterial = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: bands });
export const inkMaterial = new THREE.MeshBasicMaterial({ color: '#1d2745', side: THREE.BackSide });

export type Part = {
  geometry: THREE.BufferGeometry;
  color: string;
  at?: [number, number, number];
  turn?: [number, number, number];
};

export function painted(source: THREE.BufferGeometry, hex: string) {
  const geometry = source.index ? source.toNonIndexed() : source.clone();
  geometry.deleteAttribute('uv');
  const color = new THREE.Color(hex);
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
  return geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function swollen(source: THREE.BufferGeometry, line: number) {
  const geometry = painted(source, '#000');
  geometry.computeBoundingBox();
  const center = geometry.boundingBox!.getCenter(new THREE.Vector3());
  const size = geometry.boundingBox!.getSize(new THREE.Vector3());
  const grow = (s: number) => (s + line * 2) / Math.max(s, 0.001);
  return geometry
    .translate(-center.x, -center.y, -center.z)
    .scale(grow(size.x), grow(size.y), grow(size.z))
    .translate(center.x, center.y, center.z);
}

export function inked(parts: Part[], line = 0.035) {
  const object = new THREE.Object3D();
  const fill: THREE.BufferGeometry[] = [];
  const ink: THREE.BufferGeometry[] = [];
  for (const { geometry, color, at = [0, 0, 0], turn = [0, 0, 0] } of parts) {
    object.position.fromArray(at);
    object.rotation.set(turn[0], turn[1], turn[2]);
    object.updateMatrix();
    fill.push(painted(geometry, color).applyMatrix4(object.matrix));
    ink.push(swollen(geometry, line).applyMatrix4(object.matrix));
  }
  return { fill: mergeGeometries(fill), ink: mergeGeometries(ink) };
}

export function inkedMesh(parts: Part[], line?: number) {
  const { fill, ink } = inked(parts, line);
  return new THREE.Group().add(new THREE.Mesh(fill, toonMaterial), new THREE.Mesh(ink, inkMaterial));
}

export function textTexture(text: string, width: number, height: number, background: string, border: string) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const line = height * 0.08;
  ctx.fillStyle = background;
  ctx.strokeStyle = border;
  ctx.lineWidth = line;
  ctx.beginPath();
  ctx.roundRect(line / 2, line / 2, width - line, height - line, height * 0.28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff6dc';
  ctx.font = `700 ${height * 0.62}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height * 0.54, width * 0.86);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

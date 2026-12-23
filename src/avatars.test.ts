import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avatarSvg } from './avatars.ts';
import { RIDERS } from './config.ts';

test('every rider has their own face avatar', () => {
  const faces = RIDERS.map((rider) => avatarSvg(rider.name));
  for (const face of faces) assert.match(face, /^<svg[^>]*viewBox="0 0 64 64"[\s\S]*<\/svg>$/);
  assert.equal(new Set(faces).size, RIDERS.length);
});

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

test('each avatar sits on a background unlike the rider\'s own colors', () => {
  for (const rider of RIDERS) {
    for (const own of [rider.accent, rider.jacket]) {
      assert.ok(apart(rider.backdrop, own) > 120, `${rider.name}: ${rider.backdrop} is too close to ${own}`);
    }
  }
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HALF_WIDTH } from './course.ts';
import { createSwipeSteering } from './touch.ts';

const WIDTH = 800;

test('a tap means jump and does not steer', () => {
  const touch = createSwipeSteering();
  touch.down(1, 400, 200);
  assert.equal(touch.up(1, 404, 202, WIDTH, 0), true);
  assert.equal(touch.steer(0), 0);
});

test('a swipe steers that way until the rider has moved across, and does not jump', () => {
  for (const way of [1, -1]) {
    const touch = createSwipeSteering();
    touch.down(1, 400, 200);
    touch.move(1, 400 + way * 100, WIDTH, 0);
    assert.equal(touch.up(1, 400 + way * 100, 200, WIDTH, 0), false);
    assert.equal(touch.steer(0), way);
    assert.equal(touch.steer(way * 20), -way);
    assert.equal(touch.steer(way * 100 * (28 / (WIDTH * 0.45))), 0);
    assert.equal(touch.steer(0), 0, 'forgotten once reached');
  }
});

test('a flick too quick to report any movement still steers', () => {
  const touch = createSwipeSteering();
  touch.down(1, 400, 200);
  assert.equal(touch.up(1, 300, 205, WIDTH, 0), false);
  assert.equal(touch.steer(0), -1);
});

test('one thumb can swipe while the other taps', () => {
  const touch = createSwipeSteering();
  touch.down(1, 200, 200);
  touch.move(1, 300, WIDTH, 0);
  touch.down(2, 600, 200);
  assert.equal(touch.up(2, 600, 200, WIDTH, 0), true);
  assert.equal(touch.steer(0), 1);
});

test('a huge swipe asks for no more than the edge of the piste', () => {
  const touch = createSwipeSteering();
  touch.down(1, 0, 200);
  touch.up(1, 5000, 200, WIDTH, 0);
  assert.equal(touch.steer(HALF_WIDTH - 0.8), 0);
});

test('stopping forgets the swipe', () => {
  const touch = createSwipeSteering();
  touch.down(1, 400, 200);
  touch.move(1, 600, WIDTH, 0);
  touch.stop();
  assert.equal(touch.steer(0), 0);
  assert.equal(touch.up(1, 600, 200, WIDTH, 0), false, 'the finger that was swiping must not jump');
});

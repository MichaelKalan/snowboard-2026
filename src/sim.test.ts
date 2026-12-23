import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CRUISE, HALF_WIDTH, createCourse, skierAt, type Course, type Skier } from './course.ts';
import { countdownText } from './countdown.ts';
import { createSim, cursing, step, type Input, type Sim } from './sim.ts';

const IDLE: Input = { steer: 0, brake: false, jump: false };
const DT = 1 / 60;

const open = (skiers: Skier[] = []): Course => ({ length: 1500, skiers });
/** A skier who stands still at the given spot. */
const standing = (d: number, lat: number): Skier => ({ meet: d, lat, speed: 0, sway: 0, rate: 0, phase: 0 });
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function run(sim: Sim, seconds: number, input: Partial<Input> = {}, each?: () => void) {
  for (let t = 0; t < seconds; t += DT) {
    step(sim, { ...IDLE, ...input }, DT);
    each?.();
  }
}

test('course is the same every time, with skiers clear of start and finish and inside the piste', () => {
  const a = createCourse();
  assert.deepEqual(a, createCourse());
  assert.ok(a.skiers.length > 60);
  for (const s of a.skiers) {
    assert.ok(s.meet >= 60 && s.meet <= a.length - 60, `skier at ${s.meet}`);
    assert.ok(Math.abs(s.lat) + s.sway <= HALF_WIDTH - 1);
    assert.ok(s.speed > 0 && s.speed < CRUISE / 2);
  }
});

test('skiers glide downhill, weaving, and are where expected when the crew arrives', () => {
  const skier: Skier = { meet: 200, lat: 2, speed: 6, sway: 3, rate: 1.2, phase: 0 };
  const arrival = skier.meet / CRUISE;
  assert.ok(Math.abs(skierAt(skier, arrival).d - 200) < 1e-9);
  assert.ok(skierAt(skier, arrival).d > skierAt(skier, 0).d + 50);
  const lats = [0, 1, 2, 3].map((t) => skierAt(skier, t).lat);
  assert.ok(Math.max(...lats) - Math.min(...lats) > 3);
});

test('six riders travel downhill together', () => {
  const sim = createSim(open());
  run(sim, 10);
  assert.equal(sim.riders.length, 6);
  for (const r of sim.riders) assert.ok(r.d > 170 && r.d < 215, `d=${r.d}`);
});

test('steering moves only the selected rider', () => {
  const sim = createSim(open());
  const before = sim.riders.map((r) => r.lat);
  sim.active = 2;
  run(sim, 0.5, { steer: -1 });
  assert.ok(sim.riders[2].lat < before[2] - 2);
  assert.ok(Math.abs(sim.riders[1].lat - before[1]) < 0.5);
});

test('riders cannot leave the track', () => {
  const sim = createSim(open());
  run(sim, 6, { steer: 1 });
  assert.ok(sim.riders[0].lat <= HALF_WIDTH);
});

test('jump leaves the snow and lands again', () => {
  const sim = createSim(open());
  step(sim, { ...IDLE, jump: true }, DT);
  run(sim, 0.3);
  assert.ok(sim.riders[0].h > 0.8);
  run(sim, 1);
  assert.equal(sim.riders[0].h, 0);
});

test('braking slows the selected rider, who catches up after release', () => {
  const sim = createSim(open());
  run(sim, 4, { brake: true });
  const behind = sim.pace - sim.riders[0].d;
  assert.ok(behind > 6 && behind <= 12.01, `behind=${behind}`);
  run(sim, 6);
  assert.ok(sim.pace - sim.riders[0].d < 1);
});

test('hitting a skier knocks the rider down, then they get up and carry on', () => {
  const sim = createSim(open([standing(30, 0)]));
  run(sim, 2);
  assert.equal(sim.riders[0].crashes, 1);
  assert.ok(sim.riders[0].down > 0);
  run(sim, 8);
  assert.equal(sim.riders[0].down, 0);
  assert.equal(sim.riders[0].crashes, 1);
  assert.ok(sim.pace - sim.riders[0].d < 2);
});

test('a skier is too tall to jump over', () => {
  const sim = createSim(open([standing(36, 0)]));
  const rider = sim.riders[0];
  let jumped = false;
  for (let i = 0; i < 180; i++) {
    const jump: boolean = !jumped && rider.d >= 31;
    jumped ||= jump;
    step(sim, { ...IDLE, jump }, DT);
  }
  assert.equal(rider.crashes, 1);
});

test('autopilot dodges what it notices and hits what it misses', () => {
  for (const [roll, crashes] of [[0.99, 0], [0, 1]] as const) {
    const sim = createSim(open(), () => roll);
    const rider = sim.riders[1];
    sim.course.skiers.push(standing(60, rider.lat));
    run(sim, 5);
    assert.equal(rider.crashes, crashes, `roll ${roll}`);
  }
});

test('a full untouched run finishes in about two minutes with a few crashes, everyone home', () => {
  for (const seed of [1, 7, 42, 99, 1234]) {
    const sim = createSim(createCourse(), rng(seed));
    run(sim, 180, {}, () => {
      for (const r of sim.riders) assert.ok(sim.finished || sim.pace - r.d < 30, 'rider left behind');
    });
    assert.ok(sim.finished, `seed ${seed} not finished`);
    assert.ok(sim.time > 95 && sim.time < 130, `seed ${seed} time ${sim.time}`);
    const crashes = sim.riders.reduce((n, r) => n + r.crashes, 0);
    assert.ok(crashes >= 4 && crashes <= 30, `seed ${seed} crashes ${crashes}`);
    for (const r of sim.riders) assert.ok(r.d >= sim.course.length);
  }
});

test('countdown to the trip', () => {
  const text = (now: string) => countdownText(new Date(`${now}T12:00:00`), '2027-01-23', '2027-01-30');
  assert.equal(text('2026-12-23'), '31 days to go');
  assert.equal(text('2027-01-22'), '1 day to go');
  assert.equal(text('2027-01-23'), "We're there!");
  assert.equal(text('2027-01-30'), "We're there!");
  assert.equal(text('2027-01-31'), 'See you next season');
});

test('a crash knocks the rider around the skier, not through them', () => {
  const sim = createSim(open([standing(30, 0.2)]));
  const rider = sim.riders[0];
  run(sim, 4, {}, () => {
    if (Math.abs(rider.d - 30) < 0.3) assert.ok(rider.safe === 0 || Math.abs(rider.lat - 0.2) > 1.2, `lat=${rider.lat}`);
    if (rider.d > 31 && rider.d < 34) assert.ok(Math.abs(rider.lat - 0.2) > 1.2, `inside skier, lat=${rider.lat}`);
  });
  assert.equal(rider.crashes, 1);
});

test('after finishing, the crew coasts past the line far enough for the camera to clear it', () => {
  const sim = createSim({ length: 100, skiers: [] });
  run(sim, 20);
  assert.ok(sim.finished);
  assert.ok(sim.pace - 19 > 110, `camera at ${sim.pace - 19}`);
  for (const r of sim.riders) assert.ok(r.speed < 0.1 && r.d > 120, `d=${r.d} speed=${r.speed}`);
});

test('a rider knocked down by a skier curses for a moment, then gets over it', () => {
  const sim = createSim(open([standing(30, 0)]));
  const rider = sim.riders[0];
  assert.equal(cursing(rider), false);
  for (let t = 0; t < 4 && rider.crashes === 0; t += DT) step(sim, IDLE, DT);
  assert.equal(cursing(rider), true);
  run(sim, 2);
  assert.equal(cursing(rider), true);
  run(sim, 1);
  assert.equal(cursing(rider), false);
});

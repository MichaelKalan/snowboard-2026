import { CRUISE, HALF_WIDTH, skierAt, type Course } from './course.ts';

/** `steer` runs from -1 (hard left) to 1 (hard right). */
export type Input = { steer: number; brake: boolean; jump: boolean };

export type Rider = {
  slot: { d: number; lat: number };
  d: number;
  lat: number;
  vLat: number;
  h: number;
  vy: number;
  speed: number;
  down: number;
  safe: number;
  crashes: number;
  noticed: Map<number, boolean>;
};

export type Sim = {
  course: Course;
  rng: () => number;
  riders: Rider[];
  active: number;
  pace: number;
  time: number;
  /** Seconds since the drop-in; unlike `time` it keeps running after the finish, so skiers keep moving. */
  clock: number;
  finished: boolean;
};

export const CRASH_TIME = 1.8;
/** How long after a crash a rider cannot be knocked over again. */
const SAFE_TIME = CRASH_TIME + 2.5;
const CURSE_TIME = 2.6;
/** True for the first moments after a skier has knocked a rider down. */
export const cursing = (rider: Rider) => rider.safe > SAFE_TIME - CURSE_TIME;
const MAX_SPEED = 28;
const BRAKE_SPEED = 10;
const STEER_SPEED = 12;
const MAX_LAG = 12;
const GRAVITY = 16;
const JUMP = 6.5;
const MISS_CHANCE = 0.15;
const EDGE = HALF_WIDTH - 0.8;
/** How close, along and across the slope, counts as running into a skier. */
const REACH = 1.1;
const SIGHT = 26;
const SLOTS = [
  { d: 3, lat: 0 },
  { d: 0, lat: -4.5 },
  { d: 0, lat: 4.5 },
  { d: -3, lat: -8.5 },
  { d: -3, lat: 8.5 },
  { d: -5, lat: 1.6 },
];

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export const createSim = (course: Course, rng: () => number = Math.random): Sim => ({
  course,
  rng,
  riders: SLOTS.map((slot) => ({
    slot,
    d: slot.d,
    lat: slot.lat,
    vLat: 0,
    h: 0,
    vy: 0,
    speed: CRUISE,
    down: 0,
    safe: 0,
    crashes: 0,
    noticed: new Map(),
  })),
  active: 0,
  pace: 0,
  time: 0,
  clock: 0,
  finished: false,
});

type Spot = { d: number; lat: number };

function autopilot(sim: Sim, rider: Rider, skiers: Spot[]): number {
  let target = rider.slot.lat;
  let nearest = Infinity;
  const clearance = REACH + 1.4;
  skiers.forEach((now, i) => {
    const ahead = now.d - rider.d;
    if (ahead < 0 || ahead > SIGHT || ahead > nearest) return;
    const data = sim.course.skiers[i];
    const skier = skierAt(data, sim.clock + ahead / Math.max(rider.speed - data.speed, 4));
    if (Math.abs(skier.lat - rider.lat) > clearance && Math.abs(skier.lat - rider.slot.lat) > clearance) return;
    let seen = rider.noticed.get(i);
    if (seen === undefined) rider.noticed.set(i, (seen = sim.rng() >= MISS_CHANCE));
    if (!seen) return;
    nearest = ahead;
    const sides = [skier.lat - clearance - 0.6, skier.lat + clearance + 0.6].filter((lat) => Math.abs(lat) <= EDGE);
    target = sides.sort((a, b) => Math.abs(a - rider.lat) - Math.abs(b - rider.lat))[0];
  });
  return clamp((target - rider.lat) * 3, -STEER_SPEED, STEER_SPEED);
}

function move(sim: Sim, rider: Rider, input: Input | null, paceSpeed: number, skiers: Spot[], dt: number) {
  rider.safe = Math.max(0, rider.safe - dt);
  if (rider.down > 0) {
    rider.down = Math.max(0, rider.down - dt);
    rider.speed = Math.max(0, rider.speed - 5 * dt);
    rider.vLat *= 1 - Math.min(1, dt * 2.5);
  } else {
    const steer = input ? input.steer * STEER_SPEED : autopilot(sim, rider, skiers);
    rider.vLat += (steer - rider.vLat) * Math.min(1, dt * 7);
    const catchUp = paceSpeed + (sim.pace + rider.slot.d - rider.d) * 1.2;
    const wanted = input?.brake ? BRAKE_SPEED : clamp(catchUp, 0, MAX_SPEED);
    rider.speed += (wanted - rider.speed) * Math.min(1, dt * 4);
    if (input?.jump && rider.h === 0) rider.vy = JUMP;
  }

  rider.d += rider.speed * dt;
  if (!sim.finished) rider.d = Math.max(rider.d, sim.pace - MAX_LAG);
  rider.lat = clamp(rider.lat + rider.vLat * dt, -EDGE, EDGE);

  if (rider.h > 0 || rider.vy > 0) {
    rider.vy -= GRAVITY * dt;
    rider.h = Math.max(0, rider.h + rider.vy * dt);
    if (rider.h === 0) rider.vy = 0;
  }

  if (rider.down > 0 || rider.safe > 0) return;
  const hit = skiers.find((s) => Math.abs(s.d - rider.d) < REACH && Math.abs(s.lat - rider.lat) < REACH);
  if (hit) {
    rider.down = CRASH_TIME;
    rider.safe = SAFE_TIME;
    rider.crashes++;
    rider.h = rider.vy = 0;
    rider.speed *= 0.3;
    const side = rider.lat < hit.lat ? -1 : 1;
    rider.vLat = 10 * (Math.abs(hit.lat + side * 2) > EDGE ? -side : side);
  }
}

function separate(riders: Rider[], dt: number) {
  riders.forEach((a, i) => {
    for (const b of riders.slice(i + 1)) {
      const gap = b.lat - a.lat;
      if (Math.abs(a.d - b.d) > 2 || Math.abs(gap) > 1.6) continue;
      const push = (gap < 0 ? -1 : 1) * 3 * dt;
      if (a.down === 0) a.lat = clamp(a.lat - push, -EDGE, EDGE);
      if (b.down === 0) b.lat = clamp(b.lat + push, -EDGE, EDGE);
    }
  });
}

export function step(sim: Sim, input: Input, dt: number) {
  const stop = sim.course.length + 34;
  const someoneDown = sim.riders.some((r) => r.down > 0);
  const paceSpeed = sim.pace >= stop ? 0 : CRUISE * (someoneDown ? 0.65 : 1);
  sim.pace = Math.min(stop, sim.pace + paceSpeed * dt);
  sim.clock += dt;
  const skiers = sim.course.skiers.map((s) => skierAt(s, sim.clock));
  sim.riders.forEach((r, i) => move(sim, r, i === sim.active && !sim.finished ? input : null, paceSpeed, skiers, dt));
  separate(sim.riders, dt);
  if (!sim.finished) {
    sim.time += dt;
    sim.finished = sim.riders.every((r) => r.d >= sim.course.length);
  }
}

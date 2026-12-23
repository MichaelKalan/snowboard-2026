import * as THREE from 'three';
import { avatarSvg } from './avatars.ts';
import { RIDERS, TRIP } from './config.ts';
import { countdownText } from './countdown.ts';
import { centerX, createCourse, groundY } from './course.ts';
import { createEffects } from './effects.ts';
import { createRiderModel } from './riderModel.ts';
import { createSim, step } from './sim.ts';
import { createSkiers } from './skiers.ts';
import { createSwipeSteering } from './touch.ts';
import { createWorld } from './world.ts';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

const canvas = $<HTMLCanvasElement>('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const camera = new THREE.PerspectiveCamera(55, 1, 0.5, 1200);

const course = createCourse();
const world = createWorld(course);
const models = RIDERS.map(createRiderModel);
const effects = createEffects(RIDERS.length);
const skiers = createSkiers(course);
world.scene.add(...models.map((m) => m.root), ...skiers.objects, ...effects.objects);

let sim = createSim(course);
let state: 'title' | 'ride' | 'done' = 'title';
let finishedFor = 0;
let focus = 0;
let jump = false;
const held = new Set<string>();
const touch = createSwipeSteering();
/** A phone held upright: the game waits for it to be turned. Matches the #rotate rule in the stylesheet. */
const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');

for (const heading of document.querySelectorAll('h1')) heading.textContent = TRIP.title;
for (const card of document.querySelectorAll('.place')) {
  card.querySelector('strong')!.textContent = TRIP.place;
  card.querySelector('span')!.textContent = TRIP.dates;
}

const chips = RIDERS.map((rider, i) => {
  const chip = document.createElement('button');
  const face = document.createElement('i');
  const number = document.createElement('b');
  const name = document.createElement('span');
  face.innerHTML = avatarSvg(rider.name);
  number.textContent = String(i + 1);
  name.textContent = rider.name;
  chip.append(face, number, name);
  chip.style.setProperty('--color', rider.backdrop);
  chip.onclick = () => select(i);
  $('#crew').append(chip);
  return chip;
});

function select(index: number) {
  sim.active = (index + RIDERS.length) % RIDERS.length;
  touch.stop();
  chips.forEach((chip, i) => chip.setAttribute('aria-pressed', String(i === sim.active)));
}

function show(next: typeof state) {
  state = next;
  $('#title').hidden = next !== 'title';
  $('#done').hidden = next !== 'done';
  $('#crew').hidden = next !== 'ride';
  $('#place').hidden = next !== 'ride';
}

function start() {
  sim = createSim(course);
  effects.reset();
  finishedFor = 0;
  focus = 0;
  held.clear();
  jump = false;
  select(0);
  show('ride');
  (document.activeElement as HTMLElement | null)?.blur();
  if (matchMedia('(pointer: coarse)').matches) goFullscreen();
}

/** Hides the browser bars and holds landscape, where the phone allows it (iPhone Safari does not). */
async function goFullscreen() {
  try {
    await document.documentElement.requestFullscreen();
    await (screen.orientation as ScreenOrientation & { lock(to: string): Promise<void> }).lock('landscape');
  } catch {
    // Not available here; the page still works in the browser window.
  }
}

$('#title button').onclick = start;
$('#done button').onclick = start;

addEventListener('keydown', (event) => {
  if (state !== 'ride') {
    if (event.code === 'Enter' || (state === 'title' && event.code === 'Space')) {
      event.preventDefault();
      start();
    }
    return;
  }
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  held.add(event.code);
  if (event.repeat) return;
  if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') jump = true;
  if (event.code === 'Tab') select(sim.active + (event.shiftKey ? -1 : 1));
  const digit = Number(event.key);
  if (digit >= 1 && digit <= RIDERS.length) select(digit - 1);
});
addEventListener('keyup', (event) => held.delete(event.code));
addEventListener('blur', () => held.clear());

const raycaster = new THREE.Raycaster();
const activeLat = () => sim.riders[sim.active].lat;
canvas.addEventListener('pointerdown', (event) => {
  if (state !== 'ride') return;
  if (event.pointerType !== 'mouse') {
    touch.down(event.pointerId, event.clientX, event.clientY);
    return;
  }
  raycaster.setFromCamera(
    new THREE.Vector2((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2),
    camera,
  );
  const hit = raycaster.intersectObjects(models.map((m) => m.hit))[0];
  if (hit) select(models.findIndex((m) => m.hit === hit.object));
});
canvas.addEventListener('pointermove', (event) => touch.move(event.pointerId, event.clientX, innerWidth, activeLat()));
canvas.addEventListener('pointerup', (event) => {
  if (touch.up(event.pointerId, event.clientX, event.clientY, innerWidth, activeLat())) jump = true;
});
canvas.addEventListener('pointercancel', (event) => touch.cancel(event.pointerId));

let short = false;
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  // On a short screen, move in closer and enlarge the overhead tags so they stay readable.
  short = innerHeight < 500;
  camera.fov = short ? 47 : 55;
  for (const model of models) model.tags(short ? 1.35 : 1);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function aim(dt: number) {
  const average = sim.riders.reduce((sum, r) => sum + r.lat, 0) / sim.riders.length;
  const wanted = state === 'title' ? 0 : THREE.MathUtils.lerp(average, sim.riders[sim.active].lat, 0.45);
  focus += (wanted - focus) * Math.min(1, dt * 3);
  const from = sim.pace - 19;
  const to = sim.pace + 10;
  camera.position.set(centerX(from) + focus * 0.6, groundY(from) + 6.5, -from);
  camera.lookAt(centerX(to) + focus * 0.6, groundY(to) + (short ? 1.6 : 3), -to);
}

const timer = new THREE.Timer();
let time = 0;
renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 1 / 30);
  time += dt;
  if (state !== 'title' && !upright.matches) {
    const keys = (Number(held.has('ArrowRight') || held.has('KeyD')) -
      Number(held.has('ArrowLeft') || held.has('KeyA')));
    // Keys win over a swipe still in progress, and a fall cancels it.
    if (keys || sim.riders[sim.active].down > 0) touch.stop();
    const steer = keys || touch.steer(activeLat());
    step(sim, { steer, jump, brake: held.has('ArrowDown') || held.has('KeyS') }, dt);
    jump = false;
  }
  if (state === 'ride' && sim.finished && (finishedFor += dt) > 3) {
    $('#done .countdown').textContent = countdownText(new Date(), TRIP.start, TRIP.end);
    show('done');
  }
  aim(dt);
  models.forEach((model, i) => {
    const rider = sim.riders[i];
    model.update(rider, state === 'ride' && i === sim.active, time, state !== 'ride');
  });
  skiers.update(sim.clock, -camera.position.z);
  effects.update(sim.riders, dt);
  world.update(camera, dt);
  renderer.render(world.scene, camera);
});

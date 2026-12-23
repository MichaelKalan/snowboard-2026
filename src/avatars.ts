/** Hand-drawn cartoon heads for the rider cards, one per friend. */
import type { RiderName } from './config.ts';

const INK = '#101117';
const SKIN = '#eebc93';

const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const line = (d: string, color = INK, width = 2) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

const shoulders = (fill: string) => shape('M7 66C9 52 19 48 32 48S55 52 57 66Z', fill);
const head = `<ellipse cx="32" cy="32" rx="15" ry="18" fill="${SKIN}"/>`;
const ears = `<ellipse cx="16.5" cy="33" rx="3.2" ry="4.6" fill="${SKIN}"/><ellipse cx="47.500" cy="33" rx="3.2" ry="4.6" fill="${SKIN}"/>`;
const smile = line('M27 42q5 3.500 10 0');
const beard = (fill: string) =>
  shape('M17.500 33C18 46 24 52 32 52S46 46 46.500 33C44 40 40 39 32 39S20 40 17.500 33Z', fill);
/** Goggle strap, frame and mirrored lens. */
const goggles = (frame: string, lens: string) =>
  shape('M14 26h36v5H14z', frame) +
  `<rect x="17" y="23" width="30" height="14" rx="7" fill="${lens}" stroke="${frame}" stroke-width="3"/>` +
  line('M22 28q3-2 8-2', '#ffffff', 2);

const FACES: Record<RiderName, string> = {
  Michael:
    shoulders('#24252d') +
    head +
    shape('M17 35h30c0 11-6 18-15 18S17 46 17 35Z', '#232b45') +
    line('M22 44q10 4 20 0', '#e0475a', 3) +
    shape('M13 29C13 13 21 7 32 7s19 6 19 22Z', '#59614f') +
    goggles(INK, '#3f97ee'),
  Rimma:
    shoulders('#cf8b97') +
    dot(18, 56, 4, '#f4dcd8') +
    dot(44, 59, 5, '#8f3b55') +
    shape('M16 30c-3 10-2 17 1 21l7-8zM48 30c3 10 2 17-1 21l-7-8z', '#9a6a45') +
    head +
    line('M28 44q4 2 8 0', '#b4505f', 2.500) +
    shape('M13 27C13 12 21 9 32 9s19 3 19 18l-3 12-4-13H20l-4 13Z', '#9aa0ab') +
    shape('M17 14L15 1l11 8zM47 14l2-13-11 8z', '#6d7380') +
    shape('M23 20c0-9 4-12 9-12s9 3 9 12Z', '#f4f4f1') +
    dot(25, 13, 2, INK) +
    dot(39, 13, 2, INK) +
    dot(32, 18, 3.2, INK) +
    goggles('#f4f4f1', '#6b4be8'),
  Roman:
    shoulders('#d92b2f') +
    line('M17 54l3 10M47 54l-3 10', INK, 4) +
    head +
    shape('M17 36h30c0 8-3 13-4 18H21c-1-5-4-10-4-18Z', '#17181e') +
    shape('M13 29C13 13 21 8 32 8s19 5 19 21Z', '#a3a9b1') +
    line('M22 14l2 5M32 12v6M42 14l-2 5', '#4a4f57', 2.500) +
    `<rect x="27" y="2" width="10" height="7" rx="2" fill="${INK}"/>` +
    goggles('#f4f4f1', '#3a4458'),
  Danna:
    shape('M32 12C15 12 13 28 12 46l-3 18h46l-3-18C51 28 49 12 32 12Z', '#6d2c22') +
    shoulders('#8f939d') +
    line('M16 55q16 12 32 0', '#ded3bd', 6) +
    line('M23 53q9 7 18 0', '#7a3575', 6) +
    head +
    smile +
    shape('M13 29C13 13 21 7 32 7s19 6 19 22Z', '#1ea7b0') +
    dot(32, 6, 5.5, '#1b1a20') +
    goggles('#f4f4f1', '#8a4fd8'),
  Paul:
    shoulders('#4b4033') +
    shape('M20 50q12 14 24 0l-3-5H23Z', '#bdbab3') +
    ears +
    head +
    beard('#4a2c1c') +
    line('M26 42.500q6 4 12 0', '#f4d9c4', 2) +
    [[15, 30], [16, 37], [49, 30], [48, 37]].map(([x, y]) => dot(x, y, 5, '#3b2316')).join('') +
    shape('M13 29C13 13 21 7 32 7s19 6 19 22Z', '#e8792b') +
    goggles(INK, '#ffb400'),
  Dan:
    shoulders('#c6c8c6') +
    shape('M7 66C8 56 13 51 20 49L17 66ZM57 66C56 56 51 51 44 49L47 66Z', '#17181f') +
    head +
    shape('M16 33h32c0 9-3 15-5 21q-11 5-22 0c-2-6-5-12-5-21Z', '#2b2e37') +
    line('M24 46q8 3 16 0', '#454956', 2) +
    shape('M13 29C13 13 21 7 32 7s19 6 19 22Z', '#262830') +
    line('M20 17l4 4M24 17l-4 4', '#f4f4f1', 2) +
    goggles(INK, '#c3cedd'),
};

export function avatarSvg(name: RiderName) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">${FACES[name]}</svg>`;
}

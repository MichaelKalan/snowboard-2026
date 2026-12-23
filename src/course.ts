export const HALF_WIDTH = 14;
export const SLOPE = 0.22;
/** The crew's cruising speed, m/s. */
export const CRUISE = 19;

export type Skier = { meet: number; lat: number; speed: number; sway: number; rate: number; phase: number };
export type Course = { length: number; skiers: Skier[] };

export const centerX = (d: number) => 14 * Math.sin(d / 120) + 6 * Math.sin(d / 53);
export const groundY = (d: number) => -d * SLOPE;

export const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** `meet` is where the skier is when a crew cruising without trouble gets to them. */
export const skierAt = (skier: Skier, time: number) => ({
  d: skier.meet * (1 - skier.speed / CRUISE) + skier.speed * time,
  lat: skier.lat + skier.sway * Math.sin(skier.phase + time * skier.rate),
});

export function createCourse(): Course {
  const rand = seeded(2027);
  const length = 2100;
  const skiers: Skier[] = [];
  for (let meet = 80; meet < length - 80; meet += 19 + rand() * 14) {
    const sway = 1 + rand() * 2.5;
    skiers.push({
      meet,
      lat: (rand() - 0.5) * 2 * (HALF_WIDTH - 1.5 - sway),
      speed: 4 + rand() * 4,
      sway,
      rate: 0.7 + rand() * 0.9,
      phase: rand() * Math.PI * 2,
    });
  }
  return { length, skiers };
}

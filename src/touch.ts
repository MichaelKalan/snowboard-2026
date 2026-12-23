/** Phone controls: swipe sideways to move across the piste, touch anywhere and let go to jump. */
import { HALF_WIDTH } from './course.ts';

/** Finger travel, in pixels, before a touch counts as a swipe rather than a tap. */
const SLOP = 14;
/** A swipe across this share of the screen crosses the whole piste. */
const SPAN = 0.45;
const EDGE = HALF_WIDTH - 0.8;

type Finger = { startX: number; lastX: number; swiping: boolean };

export function createSwipeSteering() {
  const fingers = new Map<number, Finger>();
  /** Where across the piste the swipes have asked the rider to be. */
  let target: number | null = null;

  function drag(finger: Finger, x: number, width: number, lat: number) {
    if (!finger.swiping && Math.abs(x - finger.startX) < SLOP) return;
    finger.swiping = true;
    const moved = (x - finger.lastX) * ((HALF_WIDTH * 2) / (width * SPAN));
    target = Math.max(-EDGE, Math.min(EDGE, (target ?? lat) + moved));
    finger.lastX = x;
  }

  return {
    down(id: number, x: number, _y: number) {
      fingers.set(id, { startX: x, lastX: x, swiping: false });
    },
    move(id: number, x: number, width: number, lat: number) {
      const finger = fingers.get(id);
      if (finger) drag(finger, x, width, lat);
    },
    /** Returns true if this was a tap. */
    up(id: number, x: number, _y: number, width: number, lat: number) {
      const finger = fingers.get(id);
      if (!finger) return false;
      fingers.delete(id);
      drag(finger, x, width, lat);
      return !finger.swiping;
    },
    cancel(id: number) {
      fingers.delete(id);
    },
    stop() {
      target = null;
    },
    /** Steering, -1 to 1, for a rider now at `lat`. */
    steer(lat: number) {
      if (target === null) return 0;
      const gap = target - lat;
      const held = [...fingers.values()].some((f) => f.swiping);
      if (Math.abs(gap) < 0.25) {
        if (!held) target = null;
        return 0;
      }
      return Math.max(-1, Math.min(1, gap / 1.5));
    },
  };
}

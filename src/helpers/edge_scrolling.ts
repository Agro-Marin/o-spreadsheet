export const MAX_DELAY = 140;
export const MIN_DELAY = 20;
const ACCELERATION = 0.035;

export function scrollDelay(value: number): number {
  return MIN_DELAY + (MAX_DELAY - MIN_DELAY) * Math.exp(-ACCELERATION * (value - 1));
}

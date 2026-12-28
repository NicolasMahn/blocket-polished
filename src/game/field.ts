/** The field in the units of the original window. `y` counts from the bottom. */
export const FIELD = { width: 500, height: 1000 };

export const BLOCK_SIZE = 50;
export const PARTICLE_SIZE = 5;

export interface Falling {
  x: number;
  y: number;
  /** Units per step. */
  speed: number;
}

/** Lets everything fall by one step and returns what is still on its way. */
export function fall<T extends Falling>(things: T[], size: number): T[] {
  for (const thing of things) thing.y -= thing.speed;
  return things.filter(({ y }) => y - size / 2 >= -75);
}

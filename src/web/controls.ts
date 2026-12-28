import { FIELD } from '../game/field.ts';
import type { Direction } from '../game/game.ts';
import type { Button, Screen } from './screen.ts';

const DIRECTIONS: Partial<Record<string, Direction>> = {
  arrowleft: -1,
  a: -1,
  arrowright: 1,
  d: 1,
};

/** A finger is less precise than a mouse. */
const FINGER_MARGIN = 10;

/**
 * Keyboard and mouse work as in the original. On a touch screen, a finger on the left or right half
 * steers for as long as it stays there.
 */
export function listen(canvas: HTMLCanvasElement, currentScreen: () => Screen) {
  let pressed: { screen: Screen; buttons: Button[] } | undefined;
  const fingers = new Map<number, Direction>();
  const steer = (direction: Direction) => currentScreen().steer?.(direction);

  const position = ({ clientX, clientY }: PointerEvent) => {
    const { left, bottom, width } = canvas.getBoundingClientRect();
    const scale = FIELD.width / width;
    return { x: (clientX - left) * scale, y: (bottom - clientY) * scale };
  };

  const placeFinger = (event: PointerEvent) => {
    fingers.set(event.pointerId, position(event).x < FIELD.width / 2 ? -1 : 1);
    steerByFinger();
  };
  // With two fingers down, the one that came last decides.
  const steerByFinger = () => steer([...fingers.values()].at(-1) ?? 0);

  addEventListener('pointerdown', (event) => {
    const touch = event.pointerType === 'touch';
    const margin = touch ? FINGER_MARGIN : 0;
    const { x, y } = position(event);
    const screen = currentScreen();
    const buttons = screen.buttons.filter(
      (button) =>
        Math.abs(x - button.x) < button.width / 2 + margin &&
        Math.abs(y - button.y) < button.height / 2 + margin,
    );
    if (buttons.length > 0) pressed = { screen, buttons };
    else if (touch) placeFinger(event);
  });

  addEventListener('pointermove', (event) => {
    if (fingers.has(event.pointerId)) placeFinger(event);
  });

  const lift = (event: PointerEvent) => {
    if (fingers.delete(event.pointerId)) steerByFinger();
  };
  addEventListener('pointercancel', (event) => {
    pressed = undefined;
    lift(event);
  });
  addEventListener('pointerup', (event) => {
    if (fingers.has(event.pointerId)) {
      lift(event);
      return;
    }
    const released = pressed;
    pressed = undefined;
    // The round may have ended while the button was held.
    if (released?.screen !== currentScreen()) return;
    for (const button of released.buttons) button.onRelease();
  });

  addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const direction = DIRECTIONS[event.key.toLowerCase()];
    if (direction) steer(direction);
    if (event.key === 'Enter' || event.key === ' ') currentScreen().confirm?.();
  });
  addEventListener('keyup', (event) => {
    if (DIRECTIONS[event.key.toLowerCase()]) steer(0);
  });

  // A page in the background never hears that a key or button was let go.
  addEventListener('blur', () => {
    pressed = undefined;
    fingers.clear();
    steer(0);
  });
  addEventListener('contextmenu', (event) => event.preventDefault());
}

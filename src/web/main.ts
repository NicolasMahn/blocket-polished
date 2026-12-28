import '@fontsource/arimo/latin-400.css';
import '@fontsource/carlito/latin-400.css';
import './theme.css';
import './page.css';
import { STEP } from '../game/game.ts';
import { listen } from './controls.ts';
import { loadImages } from './images.ts';
import { Music } from './music.ts';
import { Painter } from './painter.ts';
import type { App, Screen } from './screen.ts';
import { Menu } from './screens.ts';

/** After a longer break, such as a visit to another tab, the game goes on where it was. */
const LONGEST_GAP = 0.1;

const canvas = document.querySelector('canvas');
if (!canvas) throw new Error('The page has no canvas.');

const [images] = await Promise.all([
  loadImages(),
  document.fonts.load('16px Carlito'),
  document.fonts.load('16px Arimo'),
]);
const painter = new Painter(canvas, images);

let screen: Screen;
const app: App = {
  music: new Music(),
  dice: (min, max) => min + Math.floor(Math.random() * (max - min + 1)),
  show: (next) => {
    screen = next;
  },
};
app.show(new Menu(app));
listen(canvas, () => screen);

let last = performance.now();
let waiting = 0;
requestAnimationFrame(function frame(now) {
  const passed = (now - last) / 1000;
  last = now;
  // Screens with 60 pictures a second are never exactly on time. One step for each looks smooth.
  if (Math.abs(passed - STEP) < STEP / 10) waiting = STEP;
  else waiting += Math.min(passed, LONGEST_GAP);

  while (waiting >= STEP) {
    screen.step?.();
    waiting -= STEP;
  }
  painter.clear();
  screen.draw(painter);
  requestAnimationFrame(frame);
});

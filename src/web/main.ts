import '@fontsource/arimo/latin-400.css';
import '@fontsource/carlito/latin-400.css';
import './theme.css';
import './page.css';
import { Clock } from './clock.ts';
import { listen } from './controls.ts';
import { loadImages } from './images.ts';
import { Music } from './music.ts';
import { Painter } from './painter.ts';
import type { App, Screen } from './screen.ts';
import { Menu } from './screens.ts';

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

const clock = new Clock(performance.now());
// After a visit to another tab, the game goes on where it was.
document.addEventListener('visibilitychange', () => clock.skipTo(performance.now()));
requestAnimationFrame(function frame(now) {
  for (let steps = clock.stepsUntil(now); steps > 0; steps--) screen.step?.();
  painter.clear();
  screen.draw(painter);
  requestAnimationFrame(frame);
});

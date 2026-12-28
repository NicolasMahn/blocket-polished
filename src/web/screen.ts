import type { Dice } from '../game/dice.ts';
import { FIELD, PARTICLE_SIZE } from '../game/field.ts';
import type { Direction } from '../game/game.ts';
import type { Particle } from '../game/particles.ts';
import type { Music } from './music.ts';
import type { Painter } from './painter.ts';

export interface App {
  readonly music: Music;
  readonly dice: Dice;
  show(screen: Screen): void;
}

export interface Button {
  x: number;
  y: number;
  width: number;
  height: number;
  draw(painter: Painter): void;
  onRelease(): void;
}

/** What fills the window: the menu, a round, or the highscores. */
export interface Screen {
  readonly buttons: Button[];
  step?(): void;
  draw(painter: Painter): void;
  steer?(direction: Direction): void;
  /** Enter or space. */
  confirm?(): void;
}

const BAR = { y: 980, height: 40 };

/** A button at the right end of the bar. */
export const barButton = (text: string, x: number, onRelease: () => void): Button => ({
  x,
  y: BAR.y,
  width: 100,
  height: BAR.height,
  draw: (painter) => painter.textAround(text, x, BAR.y, { size: 18 }),
  onRelease,
});

export const soundButton = (music: Music): Button => ({
  x: 240,
  y: BAR.y,
  width: 100,
  height: BAR.height,
  draw: (painter) => painter.image(music.muted ? 'soundOff' : 'soundOn', 240, BAR.y, 50, 40),
  onRelease: () => music.toggleMuted(),
});

export function drawBar(painter: Painter, buttons: Button[], score: number | undefined) {
  painter.rectangle(FIELD.width / 2, BAR.y, FIELD.width, BAR.height, 'gray');
  if (score !== undefined) {
    painter.textOn(`Score: ${score}`, 50, 969, 'center', { size: 17, font: 'Arimo' });
  }
  for (const button of buttons) button.draw(painter);
  painter.rectangle(FIELD.width / 2, 960, FIELD.width, 2, 'white');
  painter.rectangle(FIELD.width / 2, FIELD.height, FIELD.width, 2, 'white');
}

export function drawParticles(painter: Painter, particles: Particle[]) {
  for (const { kind, x, y } of particles) {
    const color = kind === 'star' ? 'white' : 'purple';
    painter.rectangle(x, y, PARTICLE_SIZE, PARTICLE_SIZE, color);
  }
}

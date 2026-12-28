import { BLOCK_SIZE } from '../game/field.ts';
import { Game, PLAYER_Y, type Direction } from '../game/game.ts';
import { Particles } from '../game/particles.ts';
import type { Painter } from './painter.ts';
import {
  barButton,
  drawBar,
  drawParticles,
  soundButton,
  type App,
  type Button,
  type Screen,
} from './screen.ts';
import { readHighscores, saveScore } from './storedHighscores.ts';

/** A page cannot close itself, so "Exit" leads to all the games. */
const EXIT = 'https://games.nicolas-mahn.de';

// The menu and the highscores show the score of the last round, if it was more than nothing.
const lastScore = (score: number) => (score === 0 ? undefined : score);

export class Menu implements Screen {
  readonly buttons: Button[];
  private readonly particles: Particles;
  private readonly app: App;
  private readonly score: number;

  constructor(app: App, score = 0) {
    this.app = app;
    this.score = score;
    this.particles = new Particles(app.dice);
    this.buttons = [
      barButton('Highscores', 440, () => app.show(new Highscores(app, score))),
      {
        x: 250,
        y: 400,
        width: 200,
        height: 80,
        draw: (painter) => {
          painter.rectangle(250, 400, 200, 80, 'black');
          painter.textAround('Play', 250, 400, { size: 72 });
        },
        onRelease: () => this.confirm(),
      },
      {
        x: 250,
        y: 300,
        width: 100,
        height: 80,
        draw: (painter) => {
          painter.rectangle(250, 300, 100, 80, 'black');
          painter.textAround('Exit', 250, 300, { size: 34, color: 'red' });
        },
        onRelease: () => location.assign(EXIT),
      },
      soundButton(app.music),
    ];
  }

  confirm() {
    this.app.show(new Round(this.app));
  }

  step() {
    this.particles.fall();
    this.particles.maybeAddStar();
    this.particles.changeStarSpeed(this.score);
  }

  draw(painter: Painter) {
    drawParticles(painter, this.particles.all);
    drawBar(painter, this.buttons, lastScore(this.score));
  }
}

class Round implements Screen {
  readonly buttons: Button[];
  private paused = false;
  private readonly game: Game;
  private readonly app: App;

  constructor(app: App) {
    this.app = app;
    this.game = new Game(app.dice);
    this.buttons = [barButton('Pause', 450, () => this.togglePause()), soundButton(app.music)];
    app.music.start();
  }

  step() {
    if (this.paused) return;
    this.game.step();
    if (!this.game.over) return;
    const score = Math.floor(this.game.score);
    saveScore(score);
    this.app.music.stop();
    this.app.show(new Menu(this.app, score));
  }

  steer(direction: Direction) {
    this.game.direction = direction;
  }

  draw(painter: Painter) {
    const { particles, blocks, playerX, score } = this.game;
    drawParticles(painter, particles.all);
    for (const { kind, x, y } of blocks) {
      painter.image(kind === 'quick' ? 'quickBlock' : 'block', x, y, BLOCK_SIZE, BLOCK_SIZE);
    }
    painter.image('blocket', playerX, PLAYER_Y, BLOCK_SIZE, BLOCK_SIZE);
    drawBar(painter, this.buttons, Math.floor(score));
  }

  private togglePause() {
    this.paused = !this.paused;
    if (this.paused) this.app.music.stop();
    else this.app.music.start();
  }
}

class Highscores implements Screen {
  readonly buttons: Button[];
  private readonly score: number;

  constructor(app: App, score: number) {
    this.score = score;
    this.buttons = [
      barButton('Back', 440, () => app.show(new Menu(app, score))),
      soundButton(app.music),
    ];
  }

  draw(painter: Painter) {
    painter.textOn('Highscores', 110, 800, 'left', { size: 54 });
    painter.textOn('Date', 100, 700, 'center', { size: 19, font: 'Arimo' });
    painter.textOn('Score', 400, 700, 'center', { size: 19, font: 'Arimo' });
    readHighscores().forEach(({ date, score }, row) => {
      const y = 650 - row * 50;
      painter.textOn(shown(date), 150, y, 'center', { size: 17, font: 'Arimo' });
      painter.textOn(String(score), 400, y, 'center', { size: 17, font: 'Arimo' });
    });
    drawBar(painter, this.buttons, lastScore(this.score));
  }
}

/** 2020-10-19T11:41:30 as 19/10/2020 11:41:30, the way the game has always written it. */
function shown(date: string): string {
  const [day = '', time = ''] = date.split('T');
  return `${day.split('-').reverse().join('/')} ${time}`;
}

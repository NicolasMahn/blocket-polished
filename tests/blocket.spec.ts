import { expect, type Page } from '@playwright/test';
import { test } from './test';

// The game is one canvas, so the tests look at its colours. Places are those of the field, 500 wide
// and 1000 high, with y counting from the bottom.

const RED = [255, 0, 0];

test.beforeEach(async ({ page }) => {
  // With these dice blocks only fall in the three lanes on the left. The player starts right of them.
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await expect.poll(() => shows(page, 250, 300, RED)).toBe(true);
});

/** Whether a colour appears within 20 units of a place. */
function shows(page: Page, x: number, y: number, color: number[]) {
  return page.evaluate(
    ([x, y, color]) => {
      const canvas = document.querySelector('canvas');
      const context = canvas?.getContext('2d');
      if (!canvas || !context) return false;
      const scale = canvas.width / 500;
      const { data } = context.getImageData(
        (x - 20) * scale,
        (980 - y) * scale,
        40 * scale,
        40 * scale,
      );
      for (let i = 0; i < data.length; i += 4) {
        if (color.every((value, channel) => Math.abs(value - (data[i + channel] ?? 0)) < 40)) {
          return true;
        }
      }
      return false;
    },
    [x, y, color] as const,
  );
}

async function place(page: Page, x: number, y: number) {
  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('The canvas is not visible.');
  const scale = box.width / 500;
  return { x: box.x + x * scale, y: box.y + (1000 - y) * scale };
}

async function tap(page: Page, x: number, y: number) {
  const point = await place(page, x, y);
  await page.touchscreen.tap(point.x, point.y);
}

async function finger(page: Page, type: 'pointerdown' | 'pointerup', x: number, y: number) {
  const point = await place(page, x, y);
  await page.locator('canvas').dispatchEvent(type, {
    pointerId: 7,
    pointerType: 'touch',
    clientX: point.x,
    clientY: point.y,
    bubbles: true,
  });
}

const PURPLE = [178, 0, 255];
const playerAt = (page: Page, x: number) => expect.poll(() => shows(page, x, 95, PURPLE));

const play = (page: Page) => tap(page, 250, 400);

test('a finger steers for as long as it is down', async ({ page }) => {
  await play(page);
  await playerAt(page, 245).toBe(true);
  // A short touch, timed inside the page because the test itself is slower than the player.
  await page.evaluate(async () => {
    const touch = { pointerId: 7, pointerType: 'touch', clientX: innerWidth - 50, clientY: 400 };
    dispatchEvent(new PointerEvent('pointerdown', touch));
    await new Promise(requestAnimationFrame);
    dispatchEvent(new PointerEvent('pointerup', touch));
  });
  // Long enough to reach the wall, had the finger stayed.
  await page.waitForTimeout(700);
  expect(await shows(page, 475, 95, PURPLE)).toBe(false);
  await finger(page, 'pointerdown', 400, 300);
  await playerAt(page, 475).toBe(true);
});

test('the keyboard starts a round and steers', async ({ page }) => {
  await page.keyboard.press('Space');
  await playerAt(page, 245).toBe(true);
  await page.keyboard.down('d');
  await playerAt(page, 475).toBe(true);
  await page.keyboard.up('d');
});

test('a hit ends the round, and the score is still there after a reload', async ({ page }) => {
  await page.evaluate(() => {
    const low = Array.from({ length: 10 }, () => ({ date: '2020-01-01T00:00:00', score: 0 }));
    localStorage.setItem('blocket.highscores', JSON.stringify(low));
  });
  await page.reload();
  await expect.poll(() => shows(page, 250, 300, RED)).toBe(true);

  await play(page);
  await playerAt(page, 245).toBe(true);
  // The blocks need three seconds down to the player, and a score needs one full second.
  await page.waitForTimeout(1500);
  await finger(page, 'pointerdown', 100, 300);
  await expect.poll(() => shows(page, 250, 300, RED), { timeout: 10_000 }).toBe(true);

  await page.reload();
  const best = await page.evaluate(
    () =>
      (JSON.parse(localStorage.getItem('blocket.highscores') ?? '[]') as { score: number }[])[0]
        ?.score,
  );
  expect(best).toBeGreaterThan(0);
});

test('pause stops everything until it is pressed again', async ({ page }) => {
  await play(page);
  await playerAt(page, 245).toBe(true);
  await tap(page, 450, 980);
  const picture = () => page.locator('canvas').screenshot();
  const paused = await picture();
  await page.waitForTimeout(300);
  expect(await picture()).toEqual(paused);
  await tap(page, 450, 980);
  await expect.poll(async () => (await picture()).equals(paused)).toBe(false);
});

test('exit leads to all the games', async ({ page }) => {
  const games = 'https://games.nicolas-mahn.de/';
  // An empty answer keeps the game open, because its coverage would be lost with it.
  await page.route(games, (route) => route.fulfill({ status: 204 }));
  const left = page.waitForRequest(
    (request) => request.isNavigationRequest() && request.url() === games,
  );
  await tap(page, 250, 300);
  await left;
});

test('the highscores show the saved rounds and lead back to the menu', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'blocket.highscores',
      JSON.stringify([{ date: '2020-10-19T11:41:30', score: 4321 }]),
    );
    // Text on a canvas cannot be read, only heard while it is drawn.
    const written = new Set<string>();
    // It is called with its context below.
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const { fillText } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...where) {
      written.add(text);
      document.documentElement.dataset.written = [...written].join('|');
      fillText.call(this, text, ...where);
    };
  });
  await page.reload();
  await expect.poll(() => shows(page, 250, 300, RED)).toBe(true);
  await tap(page, 440, 980);
  await expect(page.locator('html')).toHaveAttribute('data-written', /19\/10\/2020 11:41:30\|4321/);
  await expect.poll(() => shows(page, 250, 300, RED)).toBe(false);
  await tap(page, 440, 980);
  await expect.poll(() => shows(page, 250, 300, RED)).toBe(true);
});

test('the music stops when it is muted and comes back', async ({ page }) => {
  await page.evaluate(() => {
    for (const name of ['play', 'pause'] as const) {
      HTMLMediaElement.prototype[name] = () => {
        document.documentElement.dataset.music = name;
        return Promise.resolve();
      };
    }
  });
  const music = page.locator('html');
  await play(page);
  await expect(music).toHaveAttribute('data-music', 'play');
  await tap(page, 240, 980);
  await expect(music).toHaveAttribute('data-music', 'pause');
  await tap(page, 240, 980);
  await expect(music).toHaveAttribute('data-music', 'play');
});

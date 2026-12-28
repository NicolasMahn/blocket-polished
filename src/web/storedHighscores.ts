import { FIRST_HIGHSCORES, withScore, type Highscore } from '../game/highscores.ts';

const KEY = 'blocket.highscores';

/** The highscores of this browser. Without storage they last until the page is closed. */
let highscores: readonly Highscore[] = read() ?? FIRST_HIGHSCORES;

export const readHighscores = () => highscores;

export function saveScore(score: number) {
  // Another tab may have saved a score in the meantime.
  highscores = withScore(read() ?? highscores, { date: localTime(new Date()), score });
  try {
    localStorage.setItem(KEY, JSON.stringify(highscores));
  } catch {
    // Private windows may have no storage.
  }
}

function read(): Highscore[] | undefined {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(stored) && stored.length > 0 && stored.every(isHighscore)) return stored;
  } catch {
    // Unreadable is as good as empty.
  }
  return undefined;
}

function isHighscore(value: unknown): value is Highscore {
  return (
    typeof value === 'object' &&
    value !== null &&
    'date' in value &&
    typeof value.date === 'string' &&
    'score' in value &&
    typeof value.score === 'number'
  );
}

function localTime(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 19);
}

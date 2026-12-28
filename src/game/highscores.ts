export interface Highscore {
  /** Local time, like 2020-10-19T11:41:30. */
  date: string;
  score: number;
}

/** The list the game has always come with. */
export const FIRST_HIGHSCORES: readonly Highscore[] = [
  { date: '2020-10-19T11:41:30', score: 174 },
  { date: '2024-07-03T03:59:51', score: 170 },
  { date: '2020-10-08T10:17:22', score: 163 },
  { date: '2020-10-07T21:29:27', score: 161 },
  { date: '2020-10-08T10:26:00', score: 152 },
  { date: '2020-10-12T12:50:18', score: 136 },
  { date: '2020-10-12T16:05:28', score: 131 },
  { date: '2020-10-19T11:48:29', score: 127 },
  { date: '2020-10-07T23:16:56', score: 121 },
  { date: '2020-11-12T13:32:34', score: 120 },
];

/** Puts a score in its place. The list keeps its length, so the lowest score drops out. */
export function withScore(list: readonly Highscore[], entry: Highscore): Highscore[] {
  const place = list.findIndex(({ score }) => score < entry.score);
  return place === -1 ? [...list] : list.toSpliced(place, 0, entry).slice(0, list.length);
}

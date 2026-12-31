// Runs one kind of test and writes down which lines of src it reached:
//   node scripts/coverage.mjs unit       ->  coverage/unit/lcov.info
//   node scripts/coverage.mjs browsers   ->  coverage/browsers/lcov.info
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CoverageReport } from 'monocart-coverage-reports';

const kind = process.argv[2];
if (kind !== 'unit' && kind !== 'browsers') {
  throw new Error('Say which tests to measure: unit or browsers.');
}

const directory = resolve('coverage', kind);
const pages = join(directory, 'pages');
rmSync(directory, { recursive: true, force: true });

function run(command, ...args) {
  const { status } = spawnSync(command, args, {
    stdio: 'inherit',
    env: { ...process.env, COVERAGE: directory },
  });
  if (status !== 0) process.exit(status ?? 1);
}

if (kind === 'unit') {
  // Node runs the sources as they are, so it can write the report itself.
  mkdirSync(directory, { recursive: true });
  run(
    'node',
    '--test',
    '--experimental-test-coverage',
    '--test-coverage-include=src/**',
    '--test-coverage-exclude=src/**/tests/**',
    '--test-reporter=spec',
    '--test-reporter-destination=stdout',
    '--test-reporter=lcov',
    `--test-reporter-destination=${join(directory, 'lcov.info')}`,
    'src/**/*.test.ts',
  );
  process.exit();
}
run('npm', 'run', 'test:e2e', '--', '--project=chromium');

const report = new CoverageReport({
  outputDir: directory,
  clean: false,
  logging: 'error',
  reports: ['lcovonly', 'codecov'],
  entryFilter: ({ url }) => /\/assets\//.test(url),
  sourceFilter: (path) =>
    /(^|\/)src\/.*\.tsx?$/.test(path) && !/\/tests\/|node_modules\//.test(path),
});
const sourceMapOf = ({ url }) =>
  JSON.parse(readFileSync(join('dist', `${new URL(url).pathname}.map`), 'utf8'));
for (const file of readdirSync(pages)) {
  const scripts = JSON.parse(readFileSync(join(pages, file), 'utf8'));
  await report.add(scripts.map((script) => ({ ...script, sourceMap: sourceMapOf(script) })));
}
await report.generate();

// codecov.json has every line, but calls one reached when it shows a button that nobody pressed.
// lcov.info knows which functions never ran, so the line where one starts counts as missed.
// Branches are left out: they would mostly report fallbacks like `?? []`, which the compiler asks
// for and which never happen.
const lcov = join(directory, 'lcov.info');
const missed = new Set();
for (const record of readFileSync(lcov, 'utf8').split('end_of_record')) {
  const path = /^SF:(.*)$/m.exec(record)?.[1];
  const unused = new Set([...record.matchAll(/^FNDA:0,(.*)$/gm)].map(([, name]) => name));
  for (const [, number, name] of record.matchAll(/^FN:(\d+),(.*)$/gm)) {
    if (unused.has(name)) missed.add(`${path}:${number}`);
  }
}
const { coverage } = JSON.parse(readFileSync(join(directory, 'codecov.json'), 'utf8'));
const records = Object.entries(coverage).map(([path, lines]) => [
  `SF:${path}`,
  ...Object.entries(lines).map(
    ([number, hits]) => `DA:${number},${hits === 0 || missed.has(`${path}:${number}`) ? 0 : 1}`,
  ),
  'end_of_record\n',
]);
writeFileSync(lcov, records.map((record) => record.join('\n')).join(''));

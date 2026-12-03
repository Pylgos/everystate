// -coverage: the report on initial predicates and actions that TLC prints at the end of a run. The
// specifications are in test/coverage; expected.json has, for each configuration, the exit status of real
// TLC and the lines of its report with the codes 2773 and 2772 (`-tool -workers 1 -coverage 1`). They cover
// actions with parameters, parts of a definition, LET, instances, replaced operators, initial predicates in
// several shapes, and runs that end in a violation (also under SYMMETRY, VIEW and a CONSTRAINT), a deadlock,
// an evaluation error (in an action, an invariant, the initial states), a successor with an undefined
// variable and a temporal counterexample, where TLC also counts what it generates again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const bin = path.resolve(here, '../target/release/everystate');
const dir = path.join(here, 'coverage');
const expected: Record<string, { exit: number; lines: string[] }> = JSON.parse(fs.readFileSync(path.join(dir, 'expected.json'), 'utf8'));
const SETTINGS: [string, Record<string, string>, string[]][] = [
  ['default', {}, []],
  ['tree-walker', { EVERYSTATE_EVAL: 'tree' }, []],
  ['step cache forced', { EVERYSTATE_STEP_CACHE: 'always' }, []],
  ['4 workers on every level', { EVERYSTATE_PAR_MIN: '1' }, ['-workers', '4']],
  ['3 workers, a state at a time', { EVERYSTATE_PAR_MIN: '1', EVERYSTATE_PAR_CHUNK: '1' }, ['-workers', '3']],
];
const run = (name: string, args: string[], env: Record<string, string> = {}) =>
  spawnSync(bin, [...args, '-config', name + '.cfg', name.split('.')[0] + '.tla'], { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env }, timeout: 60_000 });
const START = /^The coverage statistics at \d{4}-\d\d-\d\d \d\d:\d\d:\d\d \(see https:\/\/explain\.tlapl\.us\/module-coverage-statistics for how to interpret the following statistics\)\.$/;

for (const [name, want] of Object.entries(expected)) {
  test(`coverage report: ${name}`, () => {
    for (const [label, env, args] of SETTINGS) {
      const r = run(name, [...args, '-coverage', '1'], env);
      const out = r.stdout.split('\n');
      const at = out.findIndex(l => START.test(l));
      assert.equal(r.status, want.exit, label);
      if (want.lines.length === 0) {
        // (TLC has no report when an initial state is where the run ends)
        assert.equal(at, -1, label);
        continue;
      }
      const end = out.indexOf('End of statistics.');
      assert.ok(at >= 0 && end > at, `${label}\n${r.stdout}`);
      assert.deepEqual(out.slice(at + 1, end), want.lines, label);
      // the report is printed once, in front of the final counts
      assert.match(out[end + 1], /^\d+ states generated, \d+ distinct states found, \d+ states left on queue\.$/, label);
      assert.equal(out.filter(l => START.test(l)).length, 1, label);
    }
  });
}

test('without -coverage there is no report', () => {
  const r = run('Cov', []);
  assert.equal(r.status, 0);
  assert.doesNotMatch(r.stdout, /coverage statistics|End of statistics/);
  assert.doesNotMatch(run('Cov', ['-json']).stdout, /"coverage"/);
});

test('-coverage prints nothing but the report', () => {
  // (the behaviour of a violation is generated again to be counted; a PrintT in an action is silent then)
  const printed = (args: string[]) => run('E.loud', args).stdout.split('\n').filter(l => l.startsWith('<<"at"'));
  assert.ok(printed([]).length > 0);
  assert.deepEqual(printed(['-coverage', '1']), printed([]));
});

test('-coverage with -tool: the messages of TLC', () => {
  for (const name of ['Cov', 'V.inv4', 'Lasso']) {
    const r = run(name, ['-tool', '-coverage', '1']);
    const want = expected[name].lines;
    const blocks = [...r.stdout.matchAll(/@!@!@STARTMSG (\d+):(\d) @!@!@\n([\s\S]*?)\n?@!@!@ENDMSG \1 @!@!@/g)].map(m => [m[1] + ':' + m[2], m[3]]);
    const at = blocks.findIndex(b => b[0] === '2201:0');
    assert.ok(at >= 0 && START.test(blocks[at][1]), r.stdout);
    assert.deepEqual(blocks.slice(at + 1, at + 1 + want.length), want.map(l => [l.startsWith('<Init ') ? '2773:0' : '2772:0', l]));
    assert.deepEqual(blocks[at + 1 + want.length], ['2202:0', 'End of statistics.']);
    // (the closing progress message and the final counts come next, as in TLC)
    assert.deepEqual(blocks.slice(at + 2 + want.length, at + 4 + want.length).map(b => b[0]), ['2200:0', '2199:0']);
  }
});

test('-coverage with -json: a coverage array', () => {
  for (const name of ['Cov', 'V.inv4']) {
    const r = run(name, ['-json', '-coverage', '1']);
    const lines = JSON.parse(r.stdout).coverage.map((l: { label: string; init?: boolean; distinct: number; generated: number }) => {
      assert.equal(l.init === true, l.label.startsWith('<Init '));
      return `${l.label}: ${l.distinct}:${l.generated}`;
    });
    assert.deepEqual(lines, expected[name].lines);
  }
  // (no report, no member)
  assert.equal(JSON.parse(run('V.inv0', ['-json', '-coverage', '1']).stdout).coverage, undefined);
});

test('-coverage wants the minutes between two reports, as in TLC', () => {
  for (const [args, message] of [
    [['-coverage'], 'Error: Error: coverage report interval required.\n'],
    [['-coverage', 'x'], 'Error: Error: An integer for coverage report interval required. But encountered x\n'],
    [['-coverage', '-1'], 'Error: Error: expect a nonnegative integer for -coverage option.\n'],
  ] as [string[], string][]) {
    const r = spawnSync(bin, ['-config', 'Cov.cfg', 'Cov.tla', ...args], { cwd: dir, encoding: 'utf8' });
    assert.deepEqual([r.status, r.stdout], [1, message]);
  }
  assert.equal(run('Cov', ['-coverage', '0']).status, 0);
});

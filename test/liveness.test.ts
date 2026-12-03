// Fairness written out by hand as []<>~G \/ []<><<A>>_v (issue 19). A conjunction of n such conditions must
// not be expanded into 2^n cases: like TLC, []<>p \/ []<>q is checked as []<>(p \/ q). The verdicts of
// HandFair.tla are the ones Java TLC gives.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = import.meta.dirname;
const bin = path.resolve(here, '../target/release/everystate');
function place(spec: string, cfg: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-liveness-'));
  fs.copyFileSync(path.join(here, 'liveness', spec + '.tla'), path.join(dir, spec + '.tla'));
  fs.writeFileSync(path.join(dir, spec + '.cfg'), cfg);
  return dir;
}
function check(spec: string, cfg: string, args: string[] = [], env: Record<string, string> = {}) {
  const dir = place(spec, cfg);
  const r = spawnSync(bin, [...args, spec + '.tla'], { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env }, maxBuffer: 1 << 28 });
  fs.rmSync(dir, { recursive: true, force: true });
  return r;
}
for (const k of [3, 17, 24, 40]) {
  test(`${k} hand-written fairness conditions`, () => {
    const r = check('ManyFair', `SPECIFICATION Spec\nCONSTANT K = ${k}\nPROPERTY Done\nCHECK_DEADLOCK FALSE\n`);
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, new RegExp(`${k + 1} states generated, 2 distinct states found`));
  });
}
const VERDICTS: [string, number, number][] = [['P1', 0, 0], ['P2', 0, 0], ['P3', 13, 3], ['P4', 13, 2], ['P5', 0, 0], ['P6', 13, 3], ['P7', 0, 0]];
for (const [prop, status, states] of VERDICTS) {
  test(`HandFair ${prop}`, () => {
    const r = check('HandFair', `SPECIFICATION Spec\nCONSTANT K = 2\nPROPERTY ${prop}\nCHECK_DEADLOCK FALSE\n`);
    assert.equal(r.status, status, r.stdout);
    assert.match(r.stdout, /15 states generated, 6 distinct states found/);
    // the counterexample has as many states as TLC's
    assert.equal((r.stdout.match(/^State \d+: </gm) ?? []).length, states);
  });
}

// What a check of temporal properties keeps in memory (issue 20): the states of the recorded graph as
// rows of value ids, its steps in flat arrays, and under a VIEW the state every step really leads to
// as a row too. The exit statuses and state counts are the ones Java TLC 2026.11.06 gives, and the
// output is the same with several workers from the first level on and with a check of the properties
// after every few states.
const scrub = (s: string) => s.replace(/^Parsing file .*$/gm, 'Parsing file F').replace(/\d{4}-\d\d-\d\d \d\d:\d\d:\d\d/g, 'T').replace(/Finished in [^\n]*/g, 'Finished in D').replace(/with \d+ workers? on \d+ cores/g, 'with N workers');
const PAR = { EVERYSTATE_PAR_MIN: '1', EVERYSTATE_PAR_CHUNK: '2' };
const OFTEN = { EVERYSTATE_LNCHECK_FIRST: '2' };
// TLC: with the view 4 states and Low violated (the state kept for x = 3 has h = 1; Back is a step only to
// the state it really leads to), without it 8 states and both properties hold
const HIDDEN: [string, string, number, RegExp][] = [
  ['Round', 'VIEW V\n', 0, /^5 states generated, 4 distinct states found, 0 states left on queue\.$/m],
  ['Low', 'VIEW V\n', 13, /^5 states generated, 4 distinct states found, 0 states left on queue\.$/m],
  ['Round', '', 0, /^9 states generated, 8 distinct states found, 0 states left on queue\.$/m],
  ['Low', '', 0, /^9 states generated, 8 distinct states found, 0 states left on queue\.$/m],
];
for (const [prop, view, status, counts] of HIDDEN) {
  test(`Hidden ${prop}${view ? ' under a VIEW' : ''}: the steps lead to states that are not the ones kept`, () => {
    const cfg = `SPECIFICATION Spec\n${view}PROPERTY ${prop}\n`;
    const one = check('Hidden', cfg);
    assert.equal(one.status, status, one.stdout);
    assert.match(one.stdout, counts);
    assert.equal(scrub(check('Hidden', cfg, ['-workers', '3'], PAR).stdout), scrub(one.stdout));
    const often = check('Hidden', cfg, [], OFTEN);
    assert.equal(often.status, status, often.stdout);
    assert.equal(scrub(check('Hidden', cfg, ['-workers', '3'], { ...PAR, ...OFTEN }).stdout), scrub(often.stdout));
  });
}

const gossip = (cap: number, spec: string, props: string) => `CONSTANTS N = 3\nK = 1\nCap = ${cap}\nSPECIFICATION ${spec}\nINVARIANT TypeOK\nPROPERTY ${props}\nCHECK_DEADLOCK FALSE\n`;
// TLC -lncheck final, Cap = 2: Spec exit 0, Lazy exit 13, both "123943 states generated, 55910 distinct states found"
for (const [spec, props, status] of [['Spec', 'Converge Spread', 0], ['Lazy', 'Converge', 13]] as [string, string, number][]) {
  test(`Gossip ${spec}: large states, the counts of TLC with one worker and with four`, () => {
    const one = check('Gossip', gossip(2, spec, props), ['-lncheck', 'final']);
    assert.equal(one.status, status, one.stdout.slice(-2000));
    assert.match(one.stdout, /^123943 states generated, 55910 distinct states found, 0 states left on queue\.$/m);
    // (the states the workers find reach the main thread as bytes and become rows there)
    const four = check('Gossip', gossip(2, spec, props), ['-lncheck', 'final', '-workers', '4'], PAR);
    assert.equal(scrub(four.stdout), scrub(one.stdout));
  });
}

// Peak resident memory, read from /proc while the check runs. Cap = 3: 204,041 states, each a function of
// functions, a set of records and a function of sequences of records. Kept as rows of ids, with each
// distinct value once, the run needs 120 MB with four workers; when every state was rebuilt as values
// of its own at the end of the parallel search (0.4.6) it needed 585 MB.
test('Gossip with four workers: the states are not kept as values (peak memory)', { skip: !fs.existsSync('/proc/self/status') }, async () => {
  const dir = place('Gossip', gossip(3, 'Spec', 'Converge'));
  const p = spawn(bin, ['-lncheck', 'final', '-workers', '4', 'Gossip.tla'], { cwd: dir, env: { ...process.env, EVERYSTATE_PAR_MIN: '1' } });
  let [out, peak] = ['', 0];
  p.stdout.on('data', d => (out += d));
  const poll = setInterval(() => {
    try {
      peak = Math.max(peak, Number(/^VmHWM:\s+(\d+) kB/m.exec(fs.readFileSync(`/proc/${p.pid}/status`, 'utf8'))?.[1] ?? 0) / 1024);
    } catch { /* the process has ended */ }
  }, 10);
  const status = await new Promise(res => p.on('close', res));
  clearInterval(poll);
  fs.rmSync(dir, { recursive: true, force: true });
  assert.equal(status, 0, out.slice(-2000));
  // TLC: "616414 states generated, 204041 distinct states found, 0 states left on queue."
  assert.match(out, /^616414 states generated, 204041 distinct states found, 0 states left on queue\.$/m);
  assert.ok(peak > 30, `no reading of the peak memory (${peak} MB)`);
  assert.ok(peak < 300, `peak resident memory ${peak.toFixed(0)} MB`);
});

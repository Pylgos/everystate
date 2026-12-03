// Command-line options: an option that is not one of TLC's is an error, as in TLC; a TLC option that would
// change the result and is not implemented is reported, not dropped silently.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const here = import.meta.dirname;
const bin = path.resolve(here, '../target/release/everystate');
const run = (...args: string[]) => spawnSync(bin, [...args, 'Counter.tla'], { cwd: path.resolve(here, '../examples'), encoding: 'utf8' });

test('an unknown option is an error', () => {
  const r = run('-bogus');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^Error: Error: unrecognized option: -bogus\n/);
});
test('-continue is reported as unsupported', () => {
  const r = run('-continue');
  assert.equal(r.status, 12);
  assert.match(r.stdout, /^Warning: the option -continue is not supported by everystate: the check stops at the first violation\.\n/);
});
test("TLC and Java options without an effect on the result are accepted silently", () => {
  const r = run('-cleanup', '-metadir', 'x', '-fp', '3', '-Dfoo=bar', '-XX:+UseParallelGC', '-terse', '-nowarning', '-noTE', '-note', '-noTEBin', '-noGenerateSpecTEBin');
  assert.equal(r.status, 12);
  assert.doesNotMatch(r.stdout, /Warning|unrecognized/);
});

// Issue 8: the error trace and the edges of `-dump dot,actionlabels` name a step the same way. The command
// follows current TLC (`Run(TRUE)`), the Java stand-in, which presents itself as TLC 2.19, that release (`Run`).
test('a step has the same name in the trace and in the dot graph', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-names-'));
  fs.writeFileSync(path.join(dir, 'ActionName.tla'), "---- MODULE ActionName ----\nEXTENDS Naturals\nVARIABLE n\nRun(update) == n < 2 /\\ n' = n + 1\nRunWithUpdate == Run(TRUE)\nNext == RunWithUpdate\nInit == n = 0\nSmall == n < 1\n====\n");
  fs.writeFileSync(path.join(dir, 'ActionName.cfg'), 'INIT Init\nNEXT Next\nINVARIANT Small\nCHECK_DEADLOCK FALSE\n');
  for (const [pre, name] of [[[], 'Run(TRUE)'], [['java', '-cp', 'tla2tools.jar', 'tlc2.TLC'], 'Run']] as [string[], string][]) {
    const r = spawnSync(bin, [...pre, '-dump', 'dot,actionlabels', 'g.dot', 'ActionName.tla'], { cwd: dir, encoding: 'utf8' });
    assert.ok(r.stdout.includes(`State 2: <${name} line 4, col 16 to line 4, col 34 of module ActionName>`), r.stdout);
    assert.ok(fs.readFileSync(path.join(dir, 'g.dot'), 'utf8').includes(`[label="${name}",`));
  }
  fs.rmSync(dir, { recursive: true, force: true });
});

// Issue 55: the stand-in for `java tla2sany.SANY` printed nothing when a module had an error, and looked
// only at the last file it was given.
test('the SANY stand-in reports the errors of the first module that has one', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-sany-'));
  fs.writeFileSync(path.join(dir, 'Good.tla'), '---- MODULE Good ----\nx == 1\n====\n');
  fs.writeFileSync(path.join(dir, 'Bad.tla'), '---- MODULE Bad ----\nx ==\n====\n');
  fs.writeFileSync(path.join(dir, 'Sem.tla'), '---- MODULE Sem ----\nx == y\n====\n');
  const sany = (...files: string[]) => spawnSync(bin, ['java', '-cp', 'tla2tools.jar', 'tla2sany.SANY', ...files], { cwd: dir, encoding: 'utf8' });
  assert.deepEqual([sany('Good.tla').status, sany('Good.tla').stdout], [0, '']);
  for (const [files, message] of [[['Bad.tla'], /line 3, col 1 of module Bad\n\*\*\* Errors: 1\n$/], [['Sem.tla'], /y.*\n\*\*\* Errors: 1\n$/], [['Bad.tla', 'Good.tla'], /module Bad/], [[], /^At least 1 filename is required\./]] as [string[], RegExp][]) {
    const r = sany(...files);
    assert.equal(r.status, 1, files.join(' '));
    assert.match(r.stdout, message);
  }
  fs.rmSync(dir, { recursive: true });
});

// Issue 63: TLC prints the variables of a state in the order SANY's symbol table (a java.util.Hashtable)
// enumerates them. Two variables in one bucket are ordered by when they entered it and by every time the
// table grew since, not by their declaration: here `kind` comes before `cmds`, as TLC prints it.
test('variables that share a hash bucket are printed in the order TLC prints them', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-varorder-'));
  const defs = Array.from({ length: 70 }, (_, i) => `D${i + 1} == ${i + 1}`).join('\n');
  fs.writeFileSync(path.join(dir, 'VarOrder.tla'), `---- MODULE VarOrder ----\nEXTENDS Naturals\nVARIABLES cmds, kind\n${defs}\nInit == cmds = 0 /\\ kind = 0\nNext == cmds' = (cmds + 1) % 3 /\\ kind' = cmds\nInv == cmds < 2\n====\n`);
  fs.writeFileSync(path.join(dir, 'VarOrder.cfg'), 'INIT Init\nNEXT Next\nINVARIANT Inv\n');
  const r = spawnSync(bin, ['VarOrder.tla'], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 12);
  assert.match(r.stdout, /State 1: <Initial predicate>\n\/\\ kind = 0\n\/\\ cmds = 0\n/);
  fs.rmSync(dir, { recursive: true });
});

// Issue 51: IOSerialize / IODeserialize with compression (what TLC's own trace files use). The file
// everystate writes is read by gzip, and files compressed by zlib at each level, in two members and with
// bytes after the last one are read as java.util.zip.GZIPInputStream reads them.
test('IOSerialize and IODeserialize write and read gzip', async () => {
  const fs = await import('node:fs'), os = await import('node:os'), zlib = await import('node:zlib');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-gzip-'));
  const spec = (name: string, assume: string) => {
    fs.writeFileSync(path.join(dir, name + '.tla'), `---- MODULE ${name} ----\nEXTENDS Naturals, Sequences, IOUtils\nV == [i \\in 1..3000 |-> [id |-> i, name |-> "abc", s |-> {i, i + 1, i % 7}, t |-> <<i % 5, "x">>]]\nASSUME ${assume}\nVARIABLE x\nInit == x = 0\nNext == x' = x\n====\n`);
    fs.writeFileSync(path.join(dir, name + '.cfg'), 'INIT Init\nNEXT Next\n');
    return spawnSync(bin, [name + '.tla'], { cwd: dir, encoding: 'utf8' });
  };
  assert.equal(spec('W', 'IOSerialize(V, "raw.bin", FALSE) /\\ IOSerialize(V, "own.bin", TRUE) /\\ IOSerialize(<<>>, "empty.bin", TRUE) /\\ IODeserialize("own.bin", TRUE) = V /\\ IODeserialize("empty.bin", TRUE) = <<>>').status, 0);
  const raw = fs.readFileSync(path.join(dir, 'raw.bin'));
  assert.deepEqual(zlib.gunzipSync(fs.readFileSync(path.join(dir, 'own.bin'))), raw);
  for (const level of [0, 1, 9]) fs.writeFileSync(path.join(dir, `l${level}.bin`), zlib.gzipSync(raw, { level }));
  fs.writeFileSync(path.join(dir, 'fixed.bin'), zlib.gzipSync(raw, { strategy: zlib.constants.Z_FIXED }));
  fs.writeFileSync(path.join(dir, 'two.bin'), Buffer.concat([zlib.gzipSync(raw.subarray(0, 1000)), zlib.gzipSync(raw.subarray(1000)), Buffer.from('\0\0junk')]));
  assert.equal(spec('R', '\\A f \\in {"l0.bin", "l1.bin", "l9.bin", "fixed.bin", "two.bin"} : IODeserialize(f, TRUE) = V').status, 0);
  fs.writeFileSync(path.join(dir, 'cut.bin'), zlib.gzipSync(raw).subarray(0, 5000));
  const cut = spec('Cut', 'IODeserialize("cut.bin", TRUE) = V');
  assert.equal(cut.status, 10);
  assert.match(cut.stdout, /IODeserialize: cut\.bin: Unexpected end of ZLIB input stream/);
  fs.rmSync(dir, { recursive: true });
});

// Issue 52: TLCGet("level") in an ALIAS is the position of the state in the trace (it was the depth of
// the search for every state, so an animation wrote all its frames to one file).
test('TLCGet("level") in an ALIAS is the position of the state in the trace', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-alias-'));
  fs.writeFileSync(path.join(dir, 'Lvl.tla'), '---- MODULE Lvl ----\nEXTENDS Naturals, TLC\nVARIABLE x\nInit == x = 0\nNext == x\' = x + 1\nInv == x < 3\nAl == [x |-> x, level |-> TLCGet("level")]\n====\n');
  fs.writeFileSync(path.join(dir, 'Lvl.cfg'), 'INIT Init\nNEXT Next\nINVARIANT Inv\nALIAS Al\n');
  const r = spawnSync(bin, ['Lvl.tla'], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 12);
  assert.deepEqual([...r.stdout.matchAll(/level = (\d+)/g)].map(m => +m[1]), [1, 2, 3, 4]);
  fs.rmSync(dir, { recursive: true });
});

// Issue 63: a tool that asks the stand-in for its version, as it would ask Java, gets an answer.
test('the java stand-in answers -version', () => {
  const [short, long] = ['-version', '--version'].map(v => spawnSync(bin, ['java', v], { encoding: 'utf8' }));
  assert.deepEqual([short.status, long.status], [0, 0]);
  assert.match(short.stderr, /^openjdk version "21" \(everystate \d+\.\d+\.\d+ standing in for java\)\n$/);
  assert.equal(long.stdout, short.stderr);
});

// SANY's precedence conflicts (found while looking at issue 74): two operators with nothing to say which
// binds tighter are a parse error. Each line is what TLC says for `S == <expression>`: the two operators
// its message names, or null when it parses. The parser agrees with TLC on 6,961 generated combinations;
// these are a sample.
test('operators without a preferred grouping are a precedence conflict, as in SANY', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-prec-'));
  const cases: [string, [string, string] | null][] = [
    ['a \\cup b \\cap c', ['\\union', '\\intersect']], ['a /\\ b \\/ c', ['\\land', '\\lor']], ['a = b = c', ['=', '=']], ['a \\leq b =< c', ['\\leq', '\\leq']],
    ['a => b => c', ['=>', '=>']], ['a \\ b \\ c', ['\\', '\\']], ['a * b / c', ['*', '/']], ['a \\o b \\X c', ['\\o', '\\times']], ['a .. b .. c', ['..', '..']],
    ['UNION a \\cup b', ['UNION', '\\union']], ['SUBSET a \\ b', ['SUBSET', '\\']], ['- a \\X b', ['-.', '\\times']], ["[] x'", ['[]', "'"]], ["UNCHANGED x'", ['UNCHANGED', "'"]],
    ['a + b + c', null], ['a - b + c', null], ['a /\\ b /\\ c', null], ['a \\cup b \\cup c', null], ['a \\X b \\X c', null], ['a + b * c - d', null], ['x \\in a \\cup b', null],
    ['(a \\cup b) \\cap c', null], ['(UNION a) \\cup b', null], ['SUBSET a \\X b', null], ['DOMAIN a \\cup b', null], ["[] (x')", null], ["~ x'", null], ["DOMAIN f'", null], ['a = b /\\ c = d', null],
  ];
  for (const [expr, ops] of cases) {
    fs.writeFileSync(path.join(dir, 'T.tla'), `---- MODULE T ----\nS == ${expr}\n====\n`);
    const out = spawnSync(bin, ['java', '-cp', 'x', 'tla2sany.SANY', 'T.tla'], { cwd: dir, encoding: 'utf8' }).stdout;
    const m = /Precedence conflict between ops (\S+) in block line 2, col \d+ to line 2, col \d+ of module T and (\S+)\.\n/.exec(out);
    assert.deepEqual(m ? [m[1], m[2]] : null, ops, expr);
  }
  fs.rmSync(dir, { recursive: true });
});

// A safety check does not keep a state it has expanded; the states of a counterexample are found again by
// taking its steps (checker.rs, `rebuild_trace`). The trace must be the one a search that keeps every state
// prints (`-dump` makes it keep them): the second initial state, and at each step the successor the search
// stored, which is not the first one generated (outside the CONSTRAINT) nor any other with the same VIEW.
test('a counterexample rebuilt from released states is the one the search stored', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-lean-'));
  const specs: Record<string, [string, string]> = {
    LeanView: ["EXTENDS Naturals\nVARIABLES x, h\nInit == x \\in {0, 10} /\\ h = 0\nNext == x % 10 < 6 /\\ x' = x + 1 /\\ h' \\in {7, 3, 5}\nC == h # 7\nV == x\nInv == x # 15", 'INIT Init\nNEXT Next\nVIEW V\nCONSTRAINT C\nINVARIANT Inv\n'],
    LeanSym: ["EXTENDS Naturals, FiniteSets, TLC\nCONSTANT P\nVARIABLES s, n\nInit == s = {} /\\ n = 0\nNext == \\E p \\in P \\ s : s' = s \\cup {p} /\\ n' = n + 1\nSym == Permutations(P)\nInv == n < 3", 'CONSTANT P = {a, b, c, d}\nINIT Init\nNEXT Next\nSYMMETRY Sym\nINVARIANT Inv\n'],
    LeanDeep: ["EXTENDS Naturals\nVARIABLES x, y\nInit == x = 0 /\\ y \\in 0..3\nNext == \\/ x < 300 /\\ x' = x + 1 /\\ y' = y\n        \\/ y < 3 /\\ y' = y + 1 /\\ x' = x\nInv == ~(x = 300 /\\ y = 3)", 'INIT Init\nNEXT Next\nINVARIANT Inv\n'],
  };
  const trace = (out: string) => out.slice(out.indexOf('Error:'), out.lastIndexOf(' states generated'));
  for (const [name, [body, cfg]] of Object.entries(specs)) {
    fs.writeFileSync(path.join(dir, name + '.tla'), `---- MODULE ${name} ----\n${body}\n====\n`);
    fs.writeFileSync(path.join(dir, name + '.cfg'), cfg);
    const run = (args: string[], env: Record<string, string> = {}) => spawnSync(bin, [...args, name + '.tla'], { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env } });
    const kept = run(['-dump', path.join(dir, name + '.dump')]);
    assert.equal(kept.status, 12, name);
    assert.match(trace(kept.stdout), /State 3: /);
    for (const [args, env] of [[[], {}], [[], { EVERYSTATE_EVAL: 'tree' }], [[], { EVERYSTATE_STEP_CACHE: 'off' }], [['-workers', '2'], { EVERYSTATE_PAR_MIN: '1' }]] as [string[], Record<string, string>][]) {
      const lean = run(args, env);
      assert.equal(trace(lean.stdout), trace(kept.stdout), `${name} ${args.join(' ')} ${JSON.stringify(env)}`);
    }
  }
  assert.match(trace(spawnSync(bin, ['LeanView.tla'], { cwd: dir, encoding: 'utf8' }).stdout), /State 1: <Initial predicate>\n\/\\ h = 0\n\/\\ x = 10\n\nState 2: [^\n]*\n\/\\ h = 3\n\/\\ x = 11\n/);
  fs.rmSync(dir, { recursive: true });
});

// An invariant is not evaluated on a new state when each of its conjuncts reads nothing the step
// changed, or was found to hold with the values it reads (`StepMemo`). What is reported is what
// evaluating every invariant on every state reports (`-dump` makes the search do that): a violation
// found late, by a conjunct behind a definition; an invariant that stops with an error; and one whose
// second conjunct is what fails, after the first was known for hundreds of states.
test('an invariant is reported the same when the states it holds in are remembered', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-inv-'));
  const next = "Init == x = 0 /\\ y = 0 /\\ z = 0\nNext == \\/ x < 40 /\\ x' = x + 1 /\\ UNCHANGED <<y, z>>\n        \\/ y' = (y + 1) % 5 /\\ UNCHANGED <<x, z>>\n        \\/ z' = 1 - z /\\ UNCHANGED <<x, y>>\n";
  const specs: Record<string, string> = {
    InvLate: `EXTENDS Naturals\nVARIABLES x, y, z\n${next}Small == x < 40 \\/ y < 4\nInv == /\\ y \\in 0..4\n       /\\ z \\in {0, 1}\n       /\\ Small`,
    InvError: `EXTENDS Naturals, TLC\nVARIABLES x, y, z\n${next}Inv == z \\in {0, 1} /\\ Assert(x < 30 \\/ y < 3, "too far")`,
    InvSecond: `EXTENDS Naturals\nVARIABLES x, y, z\n${next}Inv == x + y >= 0 /\\ (x = 37 => y + z < 5)`,
  };
  const report = (out: string) => out.slice(out.indexOf('Error:'), out.lastIndexOf('The depth of'));
  for (const [name, body] of Object.entries(specs)) {
    fs.writeFileSync(path.join(dir, name + '.tla'), `---- MODULE ${name} ----\n${body}\n====\n`);
    fs.writeFileSync(path.join(dir, name + '.cfg'), 'INIT Init\nNEXT Next\nINVARIANT Inv\n');
    const run = (args: string[], env: Record<string, string> = {}) => spawnSync(bin, [...args, name + '.tla'], { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env } });
    const every = run(['-dump', path.join(dir, name + '.dump')]);
    assert.notEqual(every.status, 0, name);
    assert.match(report(every.stdout), /State 30: /, name);
    for (const [args, env] of [[[], {}], [[], { EVERYSTATE_EVAL: 'tree' }], [[], { EVERYSTATE_STEP_CACHE: 'off' }], [['-workers', '2'], { EVERYSTATE_PAR_MIN: '1' }]] as [string[], Record<string, string>][]) {
      const r = run(args, env);
      assert.equal(r.status, every.status, `${name} ${args.join(' ')} ${JSON.stringify(env)}`);
      assert.equal(report(r.stdout), report(every.stdout), `${name} ${args.join(' ')} ${JSON.stringify(env)}`);
    }
    // (states were known, not evaluated: else this test compares the old path with itself)
    assert.match(run([], { EVERYSTATE_EVAL_STATS: '1' }).stderr, /invariant Inv, conjunct 1: reads [^\n]* [1-9]\d+ (states unchanged|known)/, name);
  }
  fs.rmSync(dir, { recursive: true });
});

// SANY prints a semantic error under a heading, after where it is. (TLC's output for the same text.)
test('a semantic error says where it is, as SANY does', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-sem-'));
  const head = (n: number) => `Semantic errors:\n\n*** Errors: ${n}\n\n`;
  const cases: [string, string, string][] = [
    // an operator that is not defined
    ['W', "EXTENDS Naturals\nVARIABLES x\nInit == x = 0\nNext == x' = x + 1\nSpec == Init /\\ [][Next]_x /\\ WF_vars(Next)", head(1) + "line 6, col 34 to line 6, col 37 of module W\n\nUnknown operator: `vars'.\n\n\n"],
    // a prefix minus without Integers
    ['M', "EXTENDS Naturals\nVARIABLES x\nNoneBase == -1\nInit == x = 0\nNext == x' = NoneBase", head(2) + "line 4, col 13 to line 4, col 13 of module M\n\nCould not find declaration or definition of symbol '-.'.\n\n\nline 4, col 13 to line 4, col 14 of module M\n\nCouldn't resolve prefix operator symbol `-.'.\n\n\n"],
    // too many arguments: the arguments are what is pointed at
    ['A', "EXTENDS Naturals\nVARIABLES x\nFoo(a) == a + 1\nInit == x = Foo(1, 2)\nNext == x' = x", head(1) + 'line 5, col 16 to line 5, col 21 of module A\n\nThe operator Foo requires 1 arguments.\n\n\n'],
    // none where one is needed: the name is
    ['B', "EXTENDS Naturals\nVARIABLES x\nFoo(a) == a + 1\nInit == x = Foo\nNext == x' = x", head(1) + 'line 5, col 13 to line 5, col 15 of module B\n\nThe operator Foo requires 1 arguments.\n\n\n'],
  ];
  for (const [name, body, said] of cases) {
    fs.writeFileSync(path.join(dir, name + '.tla'), `---- MODULE ${name} ----\n${body}\n====\n`);
    fs.writeFileSync(path.join(dir, name + '.cfg'), 'INIT Init\nNEXT Next\n');
    const r = spawnSync(bin, [name + '.tla'], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 150, name);
    assert.ok(r.stdout.includes(said + 'Error: Parsing or semantic analysis failed.\n'), `${name}: ${r.stdout}`);
  }
  fs.rmSync(dir, { recursive: true });
});

// Which PROPERTY a liveness counterexample is reported for: TLC evaluates every temporal property of the
// configuration on the behaviour it found and names those it violates, by their names in the
// configuration, also for a property that is a conjunction or quantified. -json gives the first.
// (TLC's "Temporal property X was violated." for the same files; for the last, "Both and ReachesAll".)
test('-json names the property a liveness counterexample violates', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-live-name-'));
  fs.writeFileSync(path.join(dir, 'TwoProps.tla'), [
    '---- MODULE TwoProps ----', 'EXTENDS Naturals', 'VARIABLE x', 'Init == x = 0', "Next == x' = (x + 1) % 3", 'Spec == Init /\\ [][Next]_x /\\ WF_x(Next)',
    'ReachesTwo == <>(x = 2)', 'ReachesFive == <>(x = 5)', 'Both == ReachesTwo /\\ ReachesFive', 'ReachesAll == \\A i \\in {1, 7} : <>(x = i)',
    "Mixed == x = 0 /\\ [][x' # x]_x /\\ <>(x = 5)", 'Inner == <>(x = 1) /\\ <>(x = 6)', 'Outer == ReachesTwo /\\ Inner', '====', ''].join('\n'));
  const named: [string, string][] = [['ReachesTwo ReachesFive', 'ReachesFive'], ['ReachesFive ReachesTwo', 'ReachesFive'], ['ReachesFive', 'ReachesFive'], ['Both', 'Both'],
    ['ReachesAll', 'ReachesAll'], ['Mixed', 'Mixed'], ['Outer', 'Outer'], ['ReachesTwo Both ReachesAll', 'Both']];
  for (const [props, name] of named) {
    fs.writeFileSync(path.join(dir, 'P.cfg'), `SPECIFICATION Spec\nPROPERTY ${props}\n`);
    for (const args of [[], ['-workers', '2']]) {
      const r = spawnSync(bin, [...args, '-json', '-config', 'P.cfg', 'TwoProps.tla'], { cwd: dir, encoding: 'utf8', env: { ...process.env, EVERYSTATE_PAR_MIN: '1' } });
      const out = JSON.parse(r.stdout);
      assert.deepEqual([r.status, out.status, out.name], [13, 'liveness', name], `${props} ${args.join(' ')}`);
    }
  }
  fs.rmSync(dir, { recursive: true });
});

// `everystate` from npm is a launcher that runs the native binary. A signal sent to the launcher (kill,
// timeout, a cancelled job) has to stop the check too, and the launcher ends as the checker did.
test('the npm launcher passes a signal on to the checker', { skip: process.platform === 'win32' }, async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const { spawn, execFileSync } = await import('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-launcher-'));
  fs.writeFileSync(path.join(dir, 'Big.tla'), "---- MODULE Big ----\nEXTENDS Naturals\nVARIABLE x\nInit == x = 0\nNext == x' = x + 1\n====\n");
  fs.writeFileSync(path.join(dir, 'Big.cfg'), 'INIT Init\nNEXT Next\n');
  const launcher = path.resolve(import.meta.dirname, '../bin/everystate.mjs');
  const env = { ...process.env, EVERYSTATE_BINARY: bin };
  const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
  const until = async (ok: () => boolean) => { for (let i = 0; i < 100 && !ok(); i++) await new Promise(r => setTimeout(r, 50)); return ok(); };
  for (const [signal, status] of [['SIGTERM', 143], ['SIGHUP', 129], ['SIGINT', 130]] as [NodeJS.Signals, number][]) {
    // (through a shell, to read the exit status a shell sees: 128 + the signal)
    const sh = spawn('sh', ['-c', `"${process.execPath}" "${launcher}" Big.tla > /dev/null & echo $!; wait $!; echo "status $?"`], { cwd: dir, env });
    let out = '';
    sh.stdout.on('data', d => (out += d));
    assert.ok(await until(() => /^\d+\n/.test(out)), 'the launcher started');
    const pid = Number(out.split('\n')[0]);
    let checker = 0;
    assert.ok(await until(() => { try { checker = Number(execFileSync('pgrep', ['-P', String(pid)], { encoding: 'utf8' }).trim().split('\n')[0]); } catch {} return checker > 0; }), 'the checker started');
    process.kill(pid, signal);
    assert.ok(await until(() => out.includes('status')), `${signal}: the launcher ended`);
    assert.match(out, new RegExp(`status ${status}\n`), signal);
    assert.ok(await until(() => !alive(checker)), `${signal}: the checker ended`);
  }
  // a check that ends by itself: its exit status is the launcher's
  fs.writeFileSync(path.join(dir, 'Bad.tla'), "---- MODULE Bad ----\nVARIABLE x\nInit == x = 0\nNext == x' = 1\nInv == x = 0\n====\n");
  fs.writeFileSync(path.join(dir, 'Bad.cfg'), 'INIT Init\nNEXT Next\nINVARIANT Inv\n');
  assert.equal(spawnSync(process.execPath, [launcher, 'Bad.tla'], { cwd: dir, env }).status, 12);
  assert.equal(spawnSync(process.execPath, [launcher, '-config', 'None.cfg', 'Bad.tla'], { cwd: dir, env }).status, 151);
  fs.rmSync(dir, { recursive: true });
});

// -DTLA-Library=DIR[:DIR...] is how TLC's java command line names more directories of modules. The
// checker's own command line takes it too (TLC's result for the same files: 4 generated, 4 distinct).
test('-DTLA-Library names more directories to look for modules in', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-lib-'));
  for (const d of ['lib', 'other', 'spec']) fs.mkdirSync(path.join(dir, d));
  fs.writeFileSync(path.join(dir, 'lib/Shared.tla'), '---- MODULE Shared ----\nEXTENDS Naturals\nLimit == 3\n====\n');
  fs.writeFileSync(path.join(dir, 'spec/Counter.tla'), "---- MODULE Counter ----\nEXTENDS Shared\nVARIABLE x\nInit == x = 0\nNext == x < Limit /\\ x' = x + 1\nBounded == x <= Limit\n====\n");
  fs.writeFileSync(path.join(dir, 'spec/Counter.cfg'), 'INIT Init\nNEXT Next\nINVARIANT Bounded\nCHECK_DEADLOCK FALSE\n');
  const run = (...args: string[]) => spawnSync(bin, [...args, 'Counter.tla'], { cwd: path.join(dir, 'spec'), encoding: 'utf8' });
  assert.match(run().stdout, /Cannot find source file for module Shared/);
  for (const lib of ['../lib', `../other:${path.join(dir, 'lib')}`, '../other;../lib']) {
    const r = run('-DTLA-Library=' + lib);
    assert.equal(r.status, 0, lib);
    assert.match(r.stdout, /4 states generated, 4 distinct states found/, lib);
  }
  // (a module beside the spec comes first)
  fs.writeFileSync(path.join(dir, 'spec/Shared.tla'), '---- MODULE Shared ----\nEXTENDS Naturals\nLimit == 1\n====\n');
  assert.match(run('-DTLA-Library=../lib').stdout, /2 states generated, 2 distinct states found/);
  fs.rmSync(dir, { recursive: true });
});

// TLC names a part of a PROPERTY that has no name of its own (a conjunct, the body of a quantifier) by
// where it is written, and a part that is the name of a definition by that name.
test('the parts of a property are named as TLC names them', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-parts-'));
  fs.writeFileSync(path.join(dir, 'Parts.tla'), [
    '---- MODULE Parts ----', 'EXTENDS Naturals', 'VARIABLE x', 'Init == x = 0', "Next == x' = (x + 1) % 3", 'Spec == Init /\\ [][Next]_x', 'Small == x < 2',
    "Mono == [][x' > x]_x", 'A == x = 0 /\\ [](x < 2)', 'B == x = 0 /\\ []Small', "C == /\\ x = 0", "     /\\ [][x' > x]_x", "D == x = 0 /\\ (x >= 0 /\\ [][x' > x]_x)",
    "Inner == x >= 0 /\\ [][x' > x]_x", 'E == x = 0 /\\ Inner', "F == \\A i \\in {1, 2} : [][x' > x + i - i]_x", 'G == [](x < 2)', 'Q == x = 0 /\\ Mono', "I == x = 1 /\\ [][x' >= 0]_x", '====', ''].join('\n'));
  const at = (l: number, a: number, b: number) => `line ${l}, col ${a} to line ${l}, col ${b} of module Parts`;
  const said: Record<string, string> = {
    A: `Invariant ${at(9, 15, 23)} is violated.`, B: 'Invariant Small is violated.', C: `Action property ${at(12, 9, 20)} is violated.`, D: `Action property ${at(13, 26, 37)} is violated.`,
    E: `Action property ${at(14, 20, 31)} is violated.`, F: `Action property ${at(16, 24, 43)} is violated.`, G: 'Invariant G is violated.', Q: 'Action property Mono is violated.',
    I: `Property ${at(19, 6, 10)} is violated by the initial state:`,
  };
  for (const [prop, line] of Object.entries(said)) {
    fs.writeFileSync(path.join(dir, prop + '.cfg'), `SPECIFICATION Spec\nPROPERTY ${prop}\n`);
    const r = spawnSync(bin, ['-config', prop + '.cfg', 'Parts.tla'], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.stdout.split('\n').find(l => l.startsWith('Error: ')), 'Error: ' + line, prop);
  }
  fs.rmSync(dir, { recursive: true });
});

// An action property is evaluated only on a step whose values it has not seen (`StepMemo`). What is
// reported is what evaluating it on every step reports (`-dump` makes the search do that): a violation on
// a step to a state seen before, after hundreds of steps that were known; an error in `A` on a step that
// leaves the subscript alone (TLC evaluates `A` first); a refinement through an instance, whose steps
// mostly leave the substituted variable alone; and a definition that primes its parameter.
test('an action property is reported the same when its steps are remembered', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-step-'));
  const next = "Init == x = 0 /\\ y = 0 /\\ z = 0\nNext == \\/ x < 40 /\\ x' = x + 1 /\\ UNCHANGED <<y, z>>\n        \\/ y' = (y + 1) % 5 /\\ UNCHANGED <<x, z>>\n        \\/ z' = 1 - z /\\ UNCHANGED <<x, y>>\n        \\/ x = 40 /\\ y = 4 /\\ x' = 39 /\\ UNCHANGED <<y, z>>\n";
  const specs: Record<string, string> = {
    StepSeen: `EXTENDS Naturals\nVARIABLES x, y, z\n${next}P == [][x' >= x]_<<x, y>>`,
    StepError: `EXTENDS Naturals, TLC\nVARIABLES x, y, z\n${next}P == [][Assert(y' = y \\/ x < 30, "y moved")]_x`,
    StepRefines: `EXTENDS Naturals\nVARIABLES x, y, z\n${next}A == INSTANCE StepAbs WITH c <- x\nP == A!Spec`,
    // (an operator that reads its parameter in the second state, used with two arguments)
    StepParam: `EXTENDS Naturals\nVARIABLES x, y, z\n${next}Mono(v) == v' >= v\nP == [][Mono(y) => Mono(x)]_<<x, y>>`,
  };
  fs.writeFileSync(path.join(dir, 'StepAbs.tla'), "---- MODULE StepAbs ----\nEXTENDS Naturals\nVARIABLE c\nInit == c = 0\nNext == c' = c + 1\nSpec == Init /\\ [][Next]_c\n====\n");
  const report = (out: string) => out.slice(out.indexOf('Error:'), out.lastIndexOf('The depth of'));
  for (const [name, body] of Object.entries(specs)) {
    fs.writeFileSync(path.join(dir, name + '.tla'), `---- MODULE ${name} ----\n${body}\n====\n`);
    fs.writeFileSync(path.join(dir, name + '.cfg'), 'INIT Init\nNEXT Next\nPROPERTY P\n');
    const run = (args: string[], env: Record<string, string> = {}) => spawnSync(bin, [...args, name + '.tla'], { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env } });
    const every = run(['-dump', path.join(dir, name + '.dump')]);
    assert.notEqual(every.status, 0, name);
    assert.match(report(every.stdout), /State 30: /, name);
    for (const [args, env] of [[[], {}], [[], { EVERYSTATE_EVAL: 'tree' }], [[], { EVERYSTATE_STEP_CACHE: 'off' }], [['-workers', '2'], { EVERYSTATE_PAR_MIN: '1' }]] as [string[], Record<string, string>][]) {
      const r = run(args, env);
      assert.equal(r.status, every.status, `${name} ${args.join(' ')} ${JSON.stringify(env)}`);
      assert.equal(report(r.stdout), report(every.stdout), `${name} ${args.join(' ')} ${JSON.stringify(env)}`);
    }
    // (the steps were known, not evaluated: else this test compares the old path with itself)
    assert.match(run([], { EVERYSTATE_EVAL_STATS: '1' }).stderr, /action property [^\n]*: reads [^\n]* [1-9]\d+ known/, name);
  }
  fs.rmSync(dir, { recursive: true });
});

// The XMLExporter stand-in lists the parameters of an operator as SANY does: an entry for each with its
// name and arity, and in the operator's entry a reference to each, marked Leibniz unless the parameter
// occurs under a prime, ENABLED, UNCHANGED or a temporal operator, also through another operator.
// (What SANY's exporter gives for the same module.)
test('the XMLExporter stand-in lists the parameters of an operator', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-xml-'));
  fs.writeFileSync(path.join(dir, 'Leib.tla'), [
    '---- MODULE Leib ----', 'EXTENDS Naturals', 'VARIABLE n', 'Plain(a) == a + 1', "Primed(v) == v' >= v", "En(v) == ENABLED (n' = v)", 'Via(w) == Primed(w)',
    'Box(p) == [](p > 0)', "Two(a, b) == a = b'", "Hi(F(_), x) == F(x)'", 'Apply(F(_), x) == F(x)', 'Init == n = 0', "Next == n' = n", '====', ''].join('\n'));
  const r = spawnSync(bin, ['java', '-cp', '_', 'tla2sany.xml.XMLExporter', '-o', '-I', '.', 'Leib.tla'], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 0);
  const formal = new Map([...r.stdout.matchAll(/<entry><UID>(\d+)<\/UID><FormalParamNode><level>0<\/level><uniquename>([^<]*)<\/uniquename><arity>(\d+)<\/arity><\/FormalParamNode><\/entry>/g)].map(m => [m[1], `${m[2]}/${m[3]}`]));
  const params = (op: string) => {
    const body = new RegExp(`<UserDefinedOpKind><level>\\d</level><uniquename>${op}</uniquename><arity>(\\d+)</arity>(.*?)</UserDefinedOpKind>`).exec(r.stdout)!;
    return [body[1], ...[...body[2].matchAll(/<leibnizparam><FormalParamNodeRef><UID>(\d+)<\/UID><\/FormalParamNodeRef>(<leibniz\/>)?<\/leibnizparam>/g)].map(m => formal.get(m[1]) + (m[2] ? ' leibniz' : ''))];
  };
  assert.deepEqual(params('Plain'), ['1', 'a/0 leibniz']);
  assert.deepEqual(params('Primed'), ['1', 'v/0']);
  assert.deepEqual(params('En'), ['1', 'v/0']);
  assert.deepEqual(params('Via'), ['1', 'w/0']);
  assert.deepEqual(params('Box'), ['1', 'p/0']);
  assert.deepEqual(params('Two'), ['2', 'a/0 leibniz', 'b/0']);
  assert.deepEqual(params('Hi'), ['2', 'F/1', 'x/0']);
  assert.deepEqual(params('Apply'), ['2', 'F/1 leibniz', 'x/0 leibniz']);
  assert.match(r.stdout, /<uniquename>Init<\/uniquename><arity>0<\/arity><params\/><\/UserDefinedOpKind>/);
  fs.rmSync(dir, { recursive: true });
});

// SANY reads a module from top to bottom: a name can be used only after its declaration or definition,
// or after a RECURSIVE declaration of it; the same within a LET. (TLC's verdict and position for each.)
test('a name used before the module has it is an unknown operator, as in SANY', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-order-'));
  const tail = "Init == x = 0\nNext == UNCHANGED x";
  const cases: [string, string, string | null][] = [
    ['Later', `VARIABLE x\nA == B + 1\nB == 1\n${tail}`, "line 4, col 6 to line 4, col 6 of module Later\n\nUnknown operator: `B'."],
    ['InLet', `VARIABLE x\nY == LET a == b + 1\n         b == 1 IN a\n${tail}`, "line 4, col 15 to line 4, col 15 of module InLet\n\nUnknown operator: `b'."],
    ['Self', `VARIABLE x\nF(n) == IF n = 0 THEN 0 ELSE F(n-1)\n${tail}`, "line 4, col 30 to line 4, col 30 of module Self\n\nUnknown operator: `F'."],
    ['BeforeRec', `VARIABLE x\nG(n) == F(n) + 1\nRECURSIVE F(_)\nF(n) == IF n = 0 THEN 0 ELSE F(n-1)\n${tail}`, "line 4, col 9 to line 4, col 9 of module BeforeRec\n\nUnknown operator: `F'."],
    ['Var', `A == x + 1\nVARIABLE x\n${tail}`, "line 3, col 6 to line 3, col 6 of module Var\n\nUnknown operator: `x'."],
    ['LetSelf', `VARIABLE x\nZ == LET h(n) == IF n = 0 THEN 0 ELSE h(n-1) IN h(2)\n${tail}`, "line 4, col 39 to line 4, col 39 of module LetSelf\n\nUnknown operator: `h'."],
    ['Assume', `VARIABLE x\nASSUME C > 0\nC == 1\n${tail}`, "line 4, col 8 to line 4, col 8 of module Assume\n\nUnknown operator: `C'."],
    // allowed: RECURSIVE before the use, recursive functions, an operator of an extended module used before an instance brings it again
    ['Rec', `VARIABLE x\nRECURSIVE F(_)\nG(n) == F(n) + 1\nF(n) == IF n = 0 THEN 0 ELSE G(n-1)\n${tail}`, null],
    ['Fn', `VARIABLE x\nf[n \\in 0..3] == IF n = 0 THEN 0 ELSE f[n-1]\nY == LET g[n \\in 0..3] == IF n = 0 THEN 0 ELSE g[n-1] IN g[2]\n${tail}`, null],
    ['LetRec', `VARIABLE x\nY == LET RECURSIVE h(_)\n         k(n) == h(n)\n         h(n) == IF n = 0 THEN 0 ELSE k(n-1) IN h(2)\n${tail}`, null],
    ['Again', `VARIABLE x\nS == 1 .. 2\nINSTANCE Sequences\n${tail}`, null],
  ];
  for (const [name, body, said] of cases) {
    fs.writeFileSync(path.join(dir, name + '.tla'), `---- MODULE ${name} ----\nEXTENDS Naturals\n${body}\n====\n`);
    fs.writeFileSync(path.join(dir, name + '.cfg'), 'INIT Init\nNEXT Next\n');
    const r = spawnSync(bin, [name + '.tla'], { cwd: dir, encoding: 'utf8' });
    if (said === null) assert.equal(r.status, 0, `${name}: ${r.stdout}`);
    else assert.ok(r.status === 150 && r.stdout.includes(said), `${name}: ${r.stdout}`);
  }
  fs.rmSync(dir, { recursive: true });
});

// Issue 43: the compiled form of an invariant does not evaluate again an invariant listed before it
// (`Inv == TypeOK /\ ...` after TypeOK), in a step or in an initial state. What is reported is what the
// tree-walker reports, which evaluates everything: the invariant TLC names, the same trace, and an error
// in the part that is evaluated.
test('an invariant that names an earlier one is reported as when both are evaluated', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'everystate-inv-'));
  fs.writeFileSync(path.join(dir, 'Shared.tla'), [
    '---- MODULE Shared ----', 'EXTENDS Naturals', 'VARIABLE f', 'TypeOK == f \\in [0..1 -> 0..2]', 'Inv == TypeOK /\\ f[0] + f[1] < 4', 'Wide == TypeOK /\\ f[0] + f[1] < 5',
    'Loose == f[0] + f[1] < 5', 'Bad == TypeOK /\\ f[f[0] + f[1]] >= 0', 'Init == f = [i \\in 0..1 |-> 0]', "Next == \\E i \\in 0..1 : f[i] < 2 /\\ f' = [f EXCEPT ![i] = @ + 1]",
    'Every == f \\in [0..1 -> 0..2]', 'Stay == UNCHANGED f', '====', ''].join('\n'));
  const run = (model: string, invs: string, env: Record<string, string> = {}, args: string[] = []) => {
    fs.writeFileSync(path.join(dir, 'Shared.cfg'), `${model}\nINVARIANTS ${invs}\nCHECK_DEADLOCK FALSE\n`);
    return spawnSync(bin, [...args, 'Shared.tla'], { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env } });
  };
  const report = (out: string) => out.slice(out.indexOf('Error:'), out.lastIndexOf('The depth of'));
  const [steps, inits] = ['INIT Init\nNEXT Next', 'INIT Every\nNEXT Stay'];
  // (the first line is TLC's; for an error in an initial state TLC's is the error itself, so none is given)
  const said: [string, string, string | null][] = [
    [steps, 'TypeOK Inv', 'Error: Invariant Inv is violated.'], [steps, 'Inv TypeOK', 'Error: Invariant Inv is violated.'], [inits, 'TypeOK Inv', 'Error: Invariant Inv is violated by the initial state:'],
    [steps, 'TypeOK Bad', 'Error: Evaluating invariant Bad failed.'], [inits, 'TypeOK Bad', null],
  ];
  for (const [model, invs, line] of said) {
    const tree = run(model, invs, { EVERYSTATE_EVAL: 'tree' });
    assert.notEqual(tree.status, 0, invs);
    if (line) assert.equal(tree.stdout.split('\n').find(l => l.startsWith('Error: ')), line, invs);
    for (const [args, env] of [[[], {}], [[], { EVERYSTATE_STEP_CACHE: 'off' }], [['-workers', '2'], { EVERYSTATE_PAR_MIN: '1' }]] as [string[], Record<string, string>][]) {
      const r = run(model, invs, env, args);
      assert.equal(r.status, tree.status, `${invs} ${args.join(' ')} ${JSON.stringify(env)}`);
      assert.equal(report(r.stdout), report(tree.stdout), `${invs} ${args.join(' ')} ${JSON.stringify(env)}`);
    }
  }
  // (TypeOK was not evaluated again: its membership test is handed to the tree-walker each time, and that
  // happens as often with Wide after it as with Loose, which is Wide without TypeOK; twice as often
  // with Wide before it. Else this test compares the old path with itself.)
  const handed = (model: string, invs: string) => Number(/(\d+) fallback expressions/.exec(run(model, invs, { EVERYSTATE_EVAL_STATS: '1' }).stderr)![1]);
  for (const model of [steps, inits]) {
    const once = handed(model, 'TypeOK Loose');
    assert.ok(once > 0, model);
    assert.equal(handed(model, 'TypeOK Wide'), once, model);
    assert.equal(handed(model, 'Wide TypeOK'), 2 * once, model);
  }
  fs.rmSync(dir, { recursive: true });
});

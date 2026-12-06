// The budget ladder for the two-phase search: first rung for every cube, one deep rung for a few.
//
// min2phase's probe budget is not monotone in what it finds: a bigger budget usually finds a
// shorter solution, but not always, and different budgets reach different corners of the search
// tree. The ladder runs the cheap rung everywhere, then spends a second, much larger rung on a
// fixed number of the cubes whose first answer came out long, keeping the shorter of the two.
// Everything is counted in probes, never the clock, so two executions write the same bytes.
//
// Why the second rung has only so many slots: the deep rung costs several times the wall of the
// cheap one, and the whole set must answer inside one 60-second wall. Two slots keep the worst
// realistic set comfortably inside it (measured about half of the wall on the practice set).

import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require_ = createRequire(import.meta.url);
const min2phase = require_('./vendor/min2phase.js') as {
  solve: (facelets: string, maxDepth?: number) => string;
  initFull: () => void;
  Search: new () => {
    solution: (facelets: string, maxDepth: number, probeMax: number, probeMin: number) => string;
  };
};

/** Probes for the first rung: every cube gets this. */
export const FIRST_RUNG = 40000;
/** Probes for the second rung: only cubes whose first answer is long are retried with this. */
export const SECOND_RUNG = 320000;
/** A first answer at least this many moves long makes a cube a candidate for the second rung. */
export const LONG_ANSWER = 19;
/** How many cubes, in input order, may spend the second rung. Bounds the wall of the whole set. */
export const SECOND_RUNG_SLOTS = 2;

/** One rung of the ladder: a fresh Search, the given probe budget, the answer or '' on error. */
export function runRung(facelets: string, probeBudget: number): string {
  const search = new min2phase.Search();
  const solution = search.solution(facelets, 21, probeBudget, Number.MAX_SAFE_INTEGER);
  if (typeof solution !== 'string' || solution.startsWith('Error') || solution.trim() === '') {
    return '';
  }
  return solution.trim();
}

/** The whole ladder for one cube: first rung, then the deep rung if a slot is spent on it. */
export function ladderAnswer(facelets: string, slots: { left: number }): string {
  let answer = runRung(facelets, FIRST_RUNG);
  if (answer === '') {
    const fallback = min2phase.solve(facelets, 21);
    answer = typeof fallback === 'string' && !fallback.startsWith('Error') && fallback.trim() !== ''
      ? fallback.trim()
      : '';
  }
  const firstLen = answer === '' ? 0 : answer.split(/\s+/).filter(Boolean).length;
  if (answer !== '' && firstLen >= LONG_ANSWER && slots.left > 0) {
    slots.left--;
    const deep = runRung(facelets, SECOND_RUNG);
    if (deep !== '' && deep.split(/\s+/).filter(Boolean).length < firstLen) {
      answer = deep;
    }
  }
  return answer;
}

/** Entry point: answer every instance of the input directory into the output directory. */
export function main(): void {
  // Build the full pruning tables before any search. The library's lazy init builds them only
  // partially (PARTIAL_INIT_LEVEL 2), and a search on partial tables probes far more nodes for
  // the same budget — more than twice the wall for the same answers. initFull takes ~0.4 s.
  min2phase.initFull();

  const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
  const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const ids = readdirSync(I).sort();
  const slots = { left: SECOND_RUNG_SLOTS };
  for (const id of ids) {
    const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
    const solution = ladderAnswer(facelets, slots);
    // An empty answer keeps the instance answered (0 points) rather than crashing the whole run.
    mkdirSync(join(O, id), { recursive: true });
    writeFileSync(join(O, id, 'solution.txt'), solution + '\n');
  }
}

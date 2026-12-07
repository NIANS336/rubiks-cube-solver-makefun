// The budget ladder for the two-phase search: first rung for every cube, deep rungs for a few.
//
// min2phase's probe budget is not monotone in what it finds: a bigger budget usually finds a
// shorter solution, but not always, and different budgets reach different corners of the search
// tree (measured: one cube answers 19 at 240k probes, 17 at 480k; its neighbours stay put).
// The ladder runs the cheap rung everywhere, then spends a second, much larger rung on a fixed
// number of the cubes whose first answer came out long, keeping the shorter of the two.
// Everything is counted in probes, never the clock, so two executions write the same bytes.
//
// Why three slots at 280k: the deep rung costs roughly seven times the wall of the cheap one,
// and the whole set must answer inside one 60-second grader wall. Three slots keep the worst
// realistic set (every cube answering 19+) at about 45 estimated grader seconds, and the
// measured practice-set wall at about a third of the limit.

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
/** Probes for the deep rung: cubes whose first answer is long are retried with this. */
export const DEEP_RUNG = 280000;
/** A first answer at least this many moves long makes a cube a candidate for the deep rung. */
export const LONG_ANSWER = 19;
/** How many cubes, in input order, may spend the deep rung. Bounds the wall of the whole set. */
export const DEEP_RUNG_SLOTS = 3;

/** One rung of the ladder: a fresh Search, the given probe budget, the answer or '' on error. */
export function runRung(facelets: string, probeBudget: number): string {
  const search = new min2phase.Search();
  const solution = search.solution(facelets, 21, probeBudget, Number.MAX_SAFE_INTEGER);
  if (typeof solution !== 'string' || solution.startsWith('Error') || solution.trim() === '') {
    return '';
  }
  return solution.trim();
}

/** Count the moves of a solution string ('' counts as 0). */
export function moveCount(answer: string): number {
  return answer === '' ? 0 : answer.split(/\s+/).filter(Boolean).length;
}

/** The whole ladder for one cube: first rung, then a deep rung if a slot is spent on it. */
export function ladderAnswer(facelets: string, slots: { left: number }): string {
  let answer = runRung(facelets, FIRST_RUNG);
  if (answer === '') {
    const fallback = min2phase.solve(facelets, 21);
    answer = typeof fallback === 'string' && !fallback.startsWith('Error') && fallback.trim() !== ''
      ? fallback.trim()
      : '';
  }
  const firstLen = moveCount(answer);
  if (answer !== '' && firstLen >= LONG_ANSWER && slots.left > 0) {
    slots.left--;
    const deep = runRung(facelets, DEEP_RUNG);
    if (deep !== '' && moveCount(deep) < firstLen) {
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
  const slots = { left: DEEP_RUNG_SLOTS };
  for (const id of ids) {
    const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
    const solution = ladderAnswer(facelets, slots);
    // An empty answer keeps the instance answered (0 points) rather than crashing the whole run.
    mkdirSync(join(O, id), { recursive: true });
    writeFileSync(join(O, id, 'solution.txt'), solution + '\n');
  }
}

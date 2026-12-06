// Entry for make.fun's "Build the best Rubik's Cube solver, 6 December 2026" bounty.
//
// Solves every cube instance (/input/<id>/cube.txt, Kociemba facelet order) by driving Chen
// Shuang's min2phase two-phase search (vendored, unmodified, at vendor/min2phase.js) with a
// deterministic per-cube probe budget, then writes each answer to /output/<id>/solution.txt.
//
// Determinism: the search budget counts probes (search nodes), never the wall clock, so two
// executions on the same set write the same bytes. The vendored solver's own search is
// deterministic; its Math.random use is confined to randomCube(), which this program never
// calls.
//
// The budget: each cube gets PROBE_BUDGET probes with maxDepth 21. min2phase's search() walks
// increasing phase-1 lengths and, for each, all six cube orientations (three axes, forward and
// inverse), keeping the shortest solution it has found; a probe is one phase-2 attempt. With
// probeMin effectively unlimited the search only stops when the probe budget is spent, so the
// budget alone bounds the work and the answer depends on nothing but the input bytes.

import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require_ = createRequire(import.meta.url);
const min2phase = require_('./vendor/min2phase.js') as {
  solve: (facelets: string, maxDepth?: number) => string;
  initFull: () => void;
  Search: new () => {
    solution: (
      facelets: string,
      maxDepth: number,
      probeMax: number,
      probeMin: number,
      verbose?: number,
    ) => string;
  };
};

// Build the full pruning tables before any search. The library's lazy init builds them only
// partially (PARTIAL_INIT_LEVEL 2), and a search on partial tables probes far more nodes for
// the same budget — more than twice the wall for the same answers. initFull takes ~0.4 s.
min2phase.initFull();

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Probes per cube: one run of ten cubes stays well inside the 60 s wall on a single CPU. */
const PROBE_BUDGET = 40000;
/** The longest solution this entry will hunt for; min2phase's default answers stay under 21. */
const MAX_DEPTH = 21;

function solveFacelets(facelets: string): string {
  const search = new min2phase.Search();
  let solution = search.solution(facelets, MAX_DEPTH, PROBE_BUDGET, Number.MAX_SAFE_INTEGER);
  if (typeof solution !== 'string' || solution.startsWith('Error') || solution.trim() === '') {
    // Fallback: the library's default driver, which returns its first solution quickly.
    solution = min2phase.solve(facelets, MAX_DEPTH);
  }
  if (typeof solution !== 'string' || solution.startsWith('Error') || solution.trim() === '') {
    // Last resort: an empty answer keeps the instance answered (0 points) rather than crashing
    // the whole run.
    return '';
  }
  return solution.trim();
}

function main(): void {
  const ids = readdirSync(I).sort();
  for (const id of ids) {
    const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
    const solution = solveFacelets(facelets);
    mkdirSync(join(O, id), { recursive: true });
    writeFileSync(join(O, id, 'solution.txt'), solution + '\n');
  }
}

main();

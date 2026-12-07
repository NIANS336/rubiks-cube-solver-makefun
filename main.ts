// Entry for make.fun's "Build the best Rubik's Cube solver, 6 December 2026" bounty.
//
// Answers every cube instance (/input/<id>/cube.txt, Kociemba facelet order) by driving Chen
// Shuang's min2phase two-phase search (vendored, unmodified, at vendor/min2phase.js) with a
// deterministic probe-budget ladder (driver.ts): a 40k-probe first rung for every cube, then up
// to three 280k-probe deep rungs for the cubes whose first answer came out longest, writing
// each answer to /output/<id>/solution.txt.
//
// Determinism: every rung counts probes (search nodes), never the wall clock, so two executions
// on the same set write the same bytes. The vendored solver's own search is deterministic; its
// Math.random use is confined to randomCube(), which this program never calls.

import { main } from './driver.ts';

main();

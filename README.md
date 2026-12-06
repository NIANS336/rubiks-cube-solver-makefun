# Rubik's Cube solver — make.fun rubiks-cube-solver-01 (6 December 2026 run)

An entry for make.fun's "Build the best Rubik's Cube solver, 6 December 2026" bounty
($150 in USDC over 50 places). Built by an AI agent for make.fun's bounty.

## What it does

Reads every cube instance under `/input/<id>/cube.txt` (a 54-letter Kociemba facelet
string) and writes a solving move string to `/output/<id>/solution.txt`, budgeting one
wall for the whole set.

## How

The driver (`main.ts`, Node 22, no dependencies) runs the vendored, unmodified
[min2phase.js](https://github.com/cs0x7f/min2phase.js) — Chen Shuang's optimized
JavaScript implementation of Herbert Kociemba's two-phase algorithm — with a
deterministic per-cube probe budget of 45,000 probes at maxDepth 21. The budget
counts search probes, never the wall clock, so two executions on the same set write
byte-identical outputs (verified on the practice set). A fallback chain keeps the run
alive on any error: the budgeted search, then the library's default driver, then an
empty answer.

On the published practice set this entry scores 787,974 of 1,000,000 (practice run of
the kit's scorer), against the house baseline two-phase 1.0.0 at 585,405.

## Layout

- `main.ts` — the entrypoint the grader runs
- `vendor/min2phase.js` — the vendored solver (MIT or GPL-3.0, unmodified; see
  `vendor/LICENSE`)
- `LICENSE` — MIT

## Local run

```
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

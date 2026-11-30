import { describe, expect, it } from 'vitest';
import { applyPour, Board, canPour, fromColors, isSolved, toColors } from '../src/core/board';
import { isPerfect, newGame, pour, restart } from '../src/core/game';
import { mulberry32, shuffle } from '../src/core/rng';
import { generateLevel } from '../src/gen/generator';
import { encode, solveOptimal } from '../src/gen/solver';

/** Plain breadth-first search over every legal pour: slow but obviously correct. */
function bfsMin(start: Board): number {
  const key = (b: Board) => toColors(b).map((x) => x.join(',')).sort().join('|');
  let frontier = [start];
  const seen = new Set([key(start)]);
  for (let depth = 0; frontier.length; depth++) {
    const next: Board[] = [];
    for (const b of frontier) {
      if (isSolved(b)) return depth;
      for (let s = 0; s < b.length; s++)
        for (let d = 0; d < b.length; d++) {
          if (!canPour(b, s, d)) continue;
          const nb = applyPour(b, s, d).board;
          const k = key(nb);
          if (!seen.has(k)) {
            seen.add(k);
            next.push(nb);
          }
        }
    }
    frontier = next;
  }
  return -1;
}

function randomBoard(colors: number, seed: number): Board {
  const rnd = mulberry32(seed);
  const pool: number[] = [];
  for (let c = 0; c < colors; c++) pool.push(c, c, c, c);
  shuffle(pool, rnd);
  const cols: number[][] = [];
  for (let i = 0; i < colors; i++) cols.push(pool.slice(i * 4, i * 4 + 4));
  cols.push([], []);
  return fromColors(cols);
}

describe('minimum moves', () => {
  it('matches brute-force BFS on small boards', () => {
    let checked = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const b = randomBoard(seed % 2 ? 3 : 4, seed);
      const expected = bfsMin(b);
      const r = solveOptimal(encode(toColors(b)));
      if (expected < 0) {
        expect(r.status).toBe('unsolvable');
        continue;
      }
      expect(r.status).toBe('optimal');
      expect(r.moves.length).toBe(expected);
      checked++;
    }
    expect(checked).toBeGreaterThan(30);
  });

  it('the returned shortest solution really solves the board', () => {
    const b = randomBoard(5, 99);
    let cur = b;
    for (const [s, d] of solveOptimal(encode(toColors(b))).moves) cur = applyPour(cur, s, d).board;
    expect(isSolved(cur)).toBe(true);
  });

  it('generated levels carry an exact minimum equal to their solution length', () => {
    for (const n of [1, 50, 140]) {
      const g = generateLevel(n);
      expect(g.minExact).toBe(true);
      expect(g.minMoves).toBe(g.solution.length);
    }
  });

  it('tracks perfect games and keeps the minimum on restart', () => {
    const g0 = newGame(1, fromColors([[0, 0, 0], [1, 1, 1, 1], [0]]), { moves: 1, exact: true });
    const won = pour(g0, 2, 0).game;
    expect(isPerfect(won)).toBe(true);
    expect(restart(won).minMoves).toBe(1);
    // pours after the win are ignored, so the count stays at the minimum
    const slow = pour(pour(pour(g0, 2, 0).game, 0, 2).game, 2, 0).game;
    expect(slow.moves).toBe(1);
  });
});

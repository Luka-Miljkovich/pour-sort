import type { Board } from '../core/board';
import type { GeneratedLevel } from './generator';

export type WorkerRequest =
  | { id: number; type: 'generate'; level: number }
  | { id: number; type: 'analyze'; board: Board }
  | { id: number; type: 'optimal'; board: Board };

/** fewest pours; exact=false means a best-known upper bound */
export interface MinMoves {
  moves: number;
  exact: boolean;
}

export type AnalyzeStatus = 'solvable' | 'dead' | 'unknown';

export type WorkerResponse =
  | { id: number; type: 'generate'; level: GeneratedLevel }
  | { id: number; type: 'analyze'; status: AnalyzeStatus }
  | { id: number; type: 'optimal'; min: MinMoves | null }
  | { id: number; type: 'error'; message: string };

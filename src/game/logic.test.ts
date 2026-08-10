import { describe, expect, it } from 'vitest';
import {
  applyMove,
  computeCaptures,
  createInitialBoard,
  legalMoves,
  pieceAt,
} from './logic';
import { PieceType, Side, type Board, type Pos } from './types';

const CHAR_TO_TYPE: Record<string, PieceType> = {
  F: PieceType.Frigate,
  K: PieceType.Kraken,
  T: PieceType.Treasure,
};

function at(x: number, y: number): Pos {
  return { x, y };
}

/** Build a board from 7 rows of 7 chars: K kraken, F frigate, T treasure, . empty. */
function boardFrom(rows: string[]): Board {
  if (rows.length !== 7 || rows.some(r => r.length !== 7)) {
    throw new Error('board needs 7x7 rows');
  }
  let id = 0;
  return Array.from({ length: 7 }, (_col, x) =>
    Array.from({ length: 7 }, (_row, y) => {
      const type = CHAR_TO_TYPE[rows[y]?.[x] ?? '.'];
      return type ? { id: id++, type } : null;
    }),
  );
}

function hasPos(list: Pos[], x: number, y: number): boolean {
  return list.some(p => p.x === x && p.y === y);
}

describe('initial board', () => {
  it('places 8 krakens, 4 frigates and the treasure ship', () => {
    const board = createInitialBoard();
    const pieces = board.flat().filter(p => p !== null);
    expect(pieces).toHaveLength(13);
    expect(pieces.filter(p => p.type === PieceType.Kraken)).toHaveLength(8);
    expect(pieces.filter(p => p.type === PieceType.Frigate)).toHaveLength(4);
    expect(pieceAt(board, at(3, 3))?.type).toBe(PieceType.Treasure);
  });
});

describe('legalMoves', () => {
  it('moves like a rook and cannot jump over pieces', () => {
    const board = createInitialBoard();
    const moves = legalMoves(board, at(0, 3));
    // Corners are exits: the kraken cannot land there.
    expect(hasPos(moves, 0, 0)).toBe(false);
    expect(hasPos(moves, 0, 6)).toBe(false);
    expect(hasPos(moves, 0, 1)).toBe(true);
    expect(hasPos(moves, 0, 5)).toBe(true);
    expect(hasPos(moves, 1, 3)).toBe(true);
    // Blocked by the frigate at (2,3).
    expect(hasPos(moves, 2, 3)).toBe(false);
    // Blocked by the treasure ship on the center.
    expect(hasPos(moves, 3, 3)).toBe(false);
  });

  it('only the treasure ship may land on exits', () => {
    const board = boardFrom([
      '.......',
      '.......',
      '.......',
      'K...T.F',
      '.......',
      '.......',
      '.......',
    ]);
    expect(hasPos(legalMoves(board, at(0, 3)), 0, 0)).toBe(false);
    expect(hasPos(legalMoves(board, at(6, 3)), 6, 0)).toBe(false);
    expect(hasPos(legalMoves(board, at(6, 3)), 6, 2)).toBe(true);
    const treasureMoves = legalMoves(board, at(4, 3));
    expect(hasPos(treasureMoves, 4, 0)).toBe(true);
    expect(hasPos(treasureMoves, 4, 6)).toBe(true);
  });

  it('others may cross the center but not stop on it', () => {
    const board = boardFrom([
      '.......',
      '.......',
      '.......',
      '..K....',
      '.......',
      '.......',
      '.......',
    ]);
    const moves = legalMoves(board, at(2, 3));
    expect(hasPos(moves, 3, 3)).toBe(false);
    expect(hasPos(moves, 6, 3)).toBe(true);
  });
});

describe('computeCaptures', () => {
  it('captures a sandwiched enemy', () => {
    const board = boardFrom([
      '.......',
      '.......',
      '.......',
      '..KFK..',
      '.......',
      '.......',
      '.......',
    ]);
    expect(computeCaptures(board, at(2, 3))).toEqual([{ x: 3, y: 3 }]);
  });

  it('does not capture a piece that moves into a gap itself', () => {
    const board = boardFrom([
      '.......',
      '.......',
      '.......',
      'K.F.K..',
      '.......',
      '.......',
      '.......',
    ]);
    expect(computeCaptures(board, at(2, 3))).toEqual([]);
    expect(pieceAt(board, at(2, 3))?.type).toBe(PieceType.Frigate);
  });

  it('exits and the empty center help both sides capture', () => {
    const nearExit = boardFrom([
      '.......',
      'F......',
      'K......',
      '.......',
      '.......',
      '.......',
      '.......',
    ]);
    expect(computeCaptures(nearExit, at(0, 2))).toEqual([{ x: 0, y: 1 }]);

    const nearCenter = boardFrom([
      '.......',
      '...K...',
      '...F...',
      '.......',
      '.......',
      '.......',
      '.......',
    ]);
    expect(computeCaptures(nearCenter, at(3, 1))).toEqual([{ x: 3, y: 2 }]);
  });

  it('captures the treasure ship only by full surrounding', () => {
    const surrounded = boardFrom([
      '.......',
      '...K...',
      '..KTK..',
      '...K...',
      '.......',
      '.......',
      '.......',
    ]);
    expect(computeCaptures(surrounded, at(2, 2))).toEqual([{ x: 3, y: 2 }]);

    // A frigate next to the treasure ship breaks the surrounding.
    const withFrigate = boardFrom([
      '.......',
      '...F...',
      '..KTK..',
      '...K...',
      '.......',
      '.......',
      '.......',
    ]);
    expect(computeCaptures(withFrigate, at(2, 2))).toEqual([]);

    // Sandwiching does not work on the treasure ship.
    const sandwiched = boardFrom([
      '.......',
      '.......',
      '.KTK...',
      '.......',
      '.......',
      '.......',
      '.......',
    ]);
    expect(computeCaptures(sandwiched, at(1, 2))).toEqual([]);
  });

  it('the empty center counts when surrounding the treasure ship', () => {
    const partial = boardFrom([
      '.......',
      '.......',
      '....K..',
      '....TK.',
      '.......',
      '.......',
      '.......',
    ]);
    expect(computeCaptures(partial, at(4, 2))).toEqual([]);

    const full = boardFrom([
      '.......',
      '.......',
      '....K..',
      '....TK.',
      '....K..',
      '.......',
      '.......',
    ]);
    expect(computeCaptures(full, at(4, 2))).toEqual([{ x: 4, y: 3 }]);
  });

  it('frigates cannot use the treasure ship as a capture ally', () => {
    const board = boardFrom([
      '.......',
      '.......',
      '..FKT..',
      '.......',
      '.......',
      '.......',
      '.......',
    ]);
    expect(computeCaptures(board, at(2, 2))).toEqual([]);
  });

  it('captures in multiple directions at once', () => {
    const board = boardFrom([
      '...K...',
      '...F...',
      '.KFKFK.',
      '.......',
      '.......',
      '.......',
      '.......',
    ]);
    const captured = computeCaptures(board, at(3, 2));
    expect(captured).toHaveLength(3);
    expect(hasPos(captured, 3, 1)).toBe(true);
    expect(hasPos(captured, 2, 2)).toBe(true);
    expect(hasPos(captured, 4, 2)).toBe(true);
  });
});

describe('applyMove / victory', () => {
  it('pirate wins when the treasure ship reaches an exit', () => {
    const board = boardFrom([
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      'T......',
    ]);
    const result = applyMove(board, at(0, 6), at(0, 0));
    expect(result.winner).toBe(Side.Pirate);
    expect(pieceAt(result.board, at(0, 0))?.type).toBe(PieceType.Treasure);
  });

  it('kraken wins by surrounding the treasure ship', () => {
    const board = boardFrom([
      '.......',
      '...K...',
      'K..TK..',
      '.......',
      '.......',
      '.......',
      '.......',
    ]);
    const result = applyMove(board, at(0, 2), at(2, 2));
    expect(result.winner).toBe(Side.Kraken);
    expect(result.captured.some(c => c.piece.type === PieceType.Treasure)).toBe(
      true,
    );
    expect(pieceAt(result.board, at(3, 2))).toBeNull();
  });

  it('a side with no pieces left loses', () => {
    const board = boardFrom([
      '.......',
      '.K.....',
      '.......',
      '..F....',
      '.......',
      '.......',
      '.......',
    ]);
    // Frigate sandwiched between the arriving kraken and the empty center.
    const result = applyMove(board, at(1, 1), at(1, 3));
    expect(result.captured).toHaveLength(1);
    expect(result.winner).toBe(Side.Kraken);
  });

  it('moves the piece and keeps others intact', () => {
    const board = createInitialBoard();
    const result = applyMove(board, at(0, 3), at(0, 0));
    expect(pieceAt(result.board, at(0, 3))).toBeNull();
    expect(pieceAt(result.board, at(0, 0))?.type).toBe(PieceType.Kraken);
    expect(result.winner).toBeNull();
    expect(result.captured).toEqual([]);
  });
});

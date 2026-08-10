import {
  BOARD_SIZE,
  opponent,
  PieceType,
  Side,
  sideOf,
  type Board,
  type Piece,
  type Pos,
} from './types';

const DIRS: readonly Pos[] = [
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
];

/** Escape zones: only the treasure ship may land on the four corners. */
export const EXITS: readonly Pos[] = [
  { x: 0, y: 0 },
  { x: BOARD_SIZE - 1, y: 0 },
  { x: 0, y: BOARD_SIZE - 1 },
  { x: BOARD_SIZE - 1, y: BOARD_SIZE - 1 },
];

/** The navel of the sea: only the treasure ship may stay here, others may cross. */
export const CENTER: Pos = { x: 3, y: 3 };

const KRAKEN_START: readonly Pos[] = [
  { x: 0, y: 3 },
  { x: 1, y: 1 },
  { x: 1, y: 5 },
  { x: 3, y: 0 },
  { x: 3, y: 6 },
  { x: 5, y: 1 },
  { x: 5, y: 5 },
  { x: 6, y: 3 },
];

const FRIGATE_START: readonly Pos[] = [
  { x: 3, y: 2 },
  { x: 2, y: 3 },
  { x: 4, y: 3 },
  { x: 3, y: 4 },
];

export interface CapturedPiece {
  piece: Piece;
  pos: Pos;
}

export interface MoveResult {
  board: Board;
  captured: CapturedPiece[];
  winner: null | Side;
}

type Relation = 'enemy' | 'friend' | 'none';

/** Assumes the move is legal; returns the next board, captures and the winner (if any). */
export function applyMove(board: Board, from: Pos, to: Pos): MoveResult {
  const piece = pieceAt(board, from);
  if (!piece) return { board, captured: [], winner: null };
  const next = cloneBoard(board);
  const fromCol = next[from.x];
  const toCol = next[to.x];
  if (fromCol) fromCol[from.y] = null;
  if (toCol) toCol[to.y] = piece;

  const captured: CapturedPiece[] = [];
  for (const pos of computeCaptures(next, to)) {
    const target = pieceAt(next, pos);
    if (!target) continue;
    captured.push({ piece: target, pos });
    const col = next[pos.x];
    if (col) col[pos.y] = null;
  }

  let winner: null | Side = null;
  if (captured.some(c => c.piece.type === PieceType.Treasure)) {
    winner = Side.Kraken;
  } else if (piece.type === PieceType.Treasure && isExit(to)) {
    winner = Side.Pirate;
  } else {
    const nextSide = opponent(sideOf(piece.type));
    if (!sideHasPieces(next, nextSide)) winner = opponent(nextSide);
  }
  return { board: next, captured, winner };
}

export function cloneBoard(board: Board): Board {
  return board.map(col => [...col]);
}

/**
 * Captures triggered by a piece arriving at `to`. Only the moved piece
 * captures, so entering a gap between two enemies is safe.
 */
export function computeCaptures(board: Board, to: Pos): Pos[] {
  const me = pieceAt(board, to);
  if (!me || me.type === PieceType.Treasure) return [];
  const captured: Pos[] = [];
  for (const dir of DIRS) {
    const adj = { x: to.x + dir.x, y: to.y + dir.y };
    if (!inBoard(adj)) continue;
    if (
      me.type === PieceType.Kraken &&
      pieceAt(board, adj)?.type === PieceType.Treasure
    ) {
      if (treasureSurrounded(board, adj)) captured.push(adj);
      continue;
    }
    const beyond = { x: to.x + dir.x * 2, y: to.y + dir.y * 2 };
    if (!inBoard(beyond)) continue;
    if (
      relation(board, me.type, adj) === 'enemy' &&
      relation(board, me.type, beyond) === 'friend'
    ) {
      captured.push(adj);
    }
  }
  return captured;
}

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null),
  );
  let id = 0;
  const put = (pos: Pos, type: PieceType) => {
    const col = board[pos.x];
    if (col) col[pos.y] = { id: id++, type };
  };
  for (const pos of KRAKEN_START) put(pos, PieceType.Kraken);
  for (const pos of FRIGATE_START) put(pos, PieceType.Frigate);
  put(CENTER, PieceType.Treasure);
  return board;
}

export function inBoard(p: Pos): boolean {
  return p.x >= 0 && p.x < BOARD_SIZE && p.y >= 0 && p.y < BOARD_SIZE;
}

export function isCenter(p: Pos): boolean {
  return p.x === CENTER.x && p.y === CENTER.y;
}

export function isExit(p: Pos): boolean {
  return EXITS.some(e => e.x === p.x && e.y === p.y);
}

/** Rook-like moves: any distance orthogonally, no jumping. */
export function legalMoves(board: Board, from: Pos): Pos[] {
  const piece = pieceAt(board, from);
  if (!piece) return [];
  const moves: Pos[] = [];
  for (const dir of DIRS) {
    const p: Pos = { x: from.x + dir.x, y: from.y + dir.y };
    while (inBoard(p) && pieceAt(board, p) === null) {
      // Only the treasure ship may land on exits or the center.
      const blocked =
        piece.type !== PieceType.Treasure && (isExit(p) || isCenter(p));
      if (!blocked) moves.push({ ...p });
      p.x += dir.x;
      p.y += dir.y;
    }
  }
  return moves;
}

export function pieceAt(board: Board, p: Pos): null | Piece {
  if (!inBoard(p)) return null;
  return board[p.x]?.[p.y] ?? null;
}

export function sideHasPieces(board: Board, side: Side): boolean {
  return board.some(col =>
    col.some(piece => piece !== null && sideOf(piece.type) === side),
  );
}

/**
 * Special zones (exits and the empty center) count as friends for both sides'
 * captures. The treasure ship is neither friend nor enemy to frigates.
 */
function relation(board: Board, me: PieceType, p: Pos): Relation {
  if (isExit(p) || (isCenter(p) && pieceAt(board, p) === null)) return 'friend';
  const target = pieceAt(board, p);
  if (!target) return 'none';
  if (me === PieceType.Kraken) {
    return target.type === PieceType.Kraken ? 'friend' : 'enemy';
  }
  if (target.type === PieceType.Treasure) return 'none';
  return target.type === PieceType.Frigate ? 'friend' : 'enemy';
}

/** The treasure ship is captured only when krakens (or special zones) hold every adjacent cell. */
function treasureSurrounded(board: Board, t: Pos): boolean {
  for (const dir of DIRS) {
    const p = { x: t.x + dir.x, y: t.y + dir.y };
    if (!inBoard(p)) continue;
    if (isExit(p) || isCenter(p)) continue;
    if (pieceAt(board, p)?.type === PieceType.Kraken) continue;
    return false;
  }
  return true;
}

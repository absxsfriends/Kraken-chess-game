export const BOARD_SIZE = 7;

export enum PieceType {
  Frigate = 'frigate',
  Kraken = 'kraken',
  Treasure = 'treasure',
}

export enum Side {
  Kraken = 'kraken',
  Pirate = 'pirate',
}

/** Indexed by board[x][y] (column first). */
export type Board = (null | Piece)[][];

export interface Piece {
  id: number;
  type: PieceType;
}

export interface Pos {
  x: number;
  y: number;
}

export function opponent(side: Side): Side {
  return side === Side.Kraken ? Side.Pirate : Side.Kraken;
}

export function posEquals(a: Pos, b: Pos): boolean {
  return a.x === b.x && a.y === b.y;
}

export function sideOf(type: PieceType): Side {
  return type === PieceType.Kraken ? Side.Kraken : Side.Pirate;
}

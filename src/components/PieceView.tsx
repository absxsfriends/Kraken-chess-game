import type { JSX } from 'solid-js';
import { BOARD_SIZE, type Piece, type Pos } from '../game/types';
import { PIECE_IMG } from './pieceAssets';

const CELL = 100 / BOARD_SIZE;

interface PieceViewProps {
  class?: string;
  piece: Piece;
  pos: Pos;
  style?: JSX.CSSProperties;
}

export function cellStyle(pos: Pos): JSX.CSSProperties {
  return {
    height: pct(CELL),
    left: pct(pos.x * CELL),
    top: pct(pos.y * CELL),
    width: pct(CELL),
  };
}

export function pct(n: number): string {
  return `${n.toFixed(5)}%`;
}

export default function PieceView(props: PieceViewProps): JSX.Element {
  return (
    <img
      alt=""
      class={`pointer-events-none absolute select-none ${props.class ?? ''}`}
      draggable={false}
      src={PIECE_IMG[props.piece.type]}
      style={{ ...cellStyle(props.pos), ...props.style }}
    />
  );
}

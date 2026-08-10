import { createMemo, createSignal } from 'solid-js';
import {
  applyMove,
  createInitialBoard,
  legalMoves,
  pieceAt,
  type CapturedPiece,
} from './logic';
import { posEquals, Side, sideOf, type Board, type Pos } from './types';

export type Game = ReturnType<typeof createGame>;

export function createGame() {
  const [board, setBoard] = createSignal<Board>(createInitialBoard());
  const [turn, setTurn] = createSignal<Side>(Side.Kraken);
  const [selected, setSelected] = createSignal<null | Pos>(null);
  const [winner, setWinner] = createSignal<null | Side>(null);
  const [round, setRound] = createSignal(1);
  // Recently captured pieces, rendered once as a fade-out ghost.
  const [ghosts, setGhosts] = createSignal<CapturedPiece[]>([]);

  const moves = createMemo<Pos[]>(() => {
    const sel = selected();
    return sel ? legalMoves(board(), sel) : [];
  });

  function clickCell(pos: Pos) {
    if (winner()) return;
    const sel = selected();
    if (sel && moves().some(m => posEquals(m, pos))) {
      const result = applyMove(board(), sel, pos);
      setBoard(result.board);
      setSelected(null);
      setRound(r => r + 1);
      if (result.captured.length > 0) {
        setGhosts(result.captured);
        setTimeout(() => setGhosts([]), 450);
      }
      if (result.winner) {
        setWinner(result.winner);
      } else {
        setTurn(t => (t === Side.Kraken ? Side.Pirate : Side.Kraken));
      }
      return;
    }
    const piece = pieceAt(board(), pos);
    if (piece && sideOf(piece.type) === turn()) {
      setSelected(sel && posEquals(sel, pos) ? null : pos);
    } else {
      setSelected(null);
    }
  }

  function restart() {
    setBoard(createInitialBoard());
    setTurn(Side.Kraken);
    setSelected(null);
    setWinner(null);
    setRound(1);
    setGhosts([]);
  }

  return {
    board,
    clickCell,
    ghosts,
    moves,
    restart,
    round,
    selected,
    turn,
    winner,
  };
}

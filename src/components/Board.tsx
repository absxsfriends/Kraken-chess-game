import { createMemo, For, Show, type JSX } from 'solid-js';
import boardImg from '../assets/game/board.png';
import { isCenter, isExit } from '../game/logic';
import type { Game } from '../game/store';
import {
  BOARD_SIZE,
  posEquals,
  Side,
  type Piece,
  type Pos,
} from '../game/types';
import PieceView, { cellStyle, pct } from './PieceView';

// Grid area inside board.png, matching the original layout (646x725, offset 56,117, cell 76).
const GRID_AREA = {
  height: pct(((BOARD_SIZE * 76) / 725) * 100),
  left: pct((56 / 646) * 100),
  top: pct((117 / 725) * 100),
  width: pct(((BOARD_SIZE * 76) / 646) * 100),
};

interface BoardProps {
  game: Game;
}

export default function Board(props: BoardProps): JSX.Element {
  const cells = createMemo<Pos[]>(() => {
    const list: Pos[] = [];
    for (let y = 0; y < BOARD_SIZE; y++) {
      for (let x = 0; x < BOARD_SIZE; x++) list.push({ x, y });
    }
    return list;
  });

  // Pieces keep stable identity across board clones, so <For> preserves their
  // DOM nodes and position changes animate via CSS transitions.
  const pieces = createMemo<Piece[]>(() => {
    const list: Piece[] = [];
    for (const col of props.game.board()) {
      for (const piece of col) if (piece) list.push(piece);
    }
    return list;
  });

  function posOf(id: number): Pos {
    const board = props.game.board();
    for (let x = 0; x < BOARD_SIZE; x++) {
      for (let y = 0; y < BOARD_SIZE; y++) {
        if (board[x]?.[y]?.id === id) return { x, y };
      }
    }
    return { x: 0, y: 0 };
  }

  const isMoveTarget = (pos: Pos) =>
    props.game.moves().some(m => posEquals(m, pos));
  const isSelected = (pos: Pos) => {
    const sel = props.game.selected();
    return sel !== null && posEquals(sel, pos);
  };

  return (
    <div
      class="relative w-full touch-manipulation"
      style={{ 'aspect-ratio': '646 / 725' }}
    >
      <img
        alt="棋盘"
        class="absolute inset-0 h-full w-full rounded-md shadow-2xl select-none"
        draggable={false}
        src={boardImg}
      />
      <div class="absolute" style={GRID_AREA}>
        <For each={cells()}>
          {pos => (
            <button
              aria-label={`cell ${String(pos.x)},${String(pos.y)}`}
              class="absolute cursor-pointer"
              onClick={() => {
                props.game.clickCell(pos);
              }}
              style={cellStyle(pos)}
              type="button"
            >
              <Show when={isSelected(pos)}>
                <span class="absolute inset-1 rounded-md border-3 border-sky-400/90 bg-sky-300/20" />
              </Show>
              <Show when={isMoveTarget(pos)}>
                <span
                  class={`absolute rounded-full ${
                    isExit(pos)
                      ? 'inset-2 border-3 border-amber-400/90 bg-amber-300/25'
                      : isCenter(pos)
                        ? 'inset-2 border-3 border-cyan-300/80 bg-cyan-200/20'
                        : 'inset-[38%] bg-emerald-400/80'
                  }`}
                />
              </Show>
            </button>
          )}
        </For>
        <For each={pieces()}>
          {piece => (
            <PieceView
              class="transition-[left,top] duration-300 ease-in-out"
              piece={piece}
              pos={posOf(piece.id)}
            />
          )}
        </For>
        <For each={props.game.ghosts()}>
          {ghost => (
            <PieceView
              class="capture-ghost"
              piece={ghost.piece}
              pos={ghost.pos}
            />
          )}
        </For>
      </div>
      <Show when={props.game.winner()}>
        {side => (
          <div class="absolute inset-0 z-10 flex items-center justify-center bg-black/45">
            <div class="flex flex-col items-center gap-4 rounded-xl border-4 border-amber-900/70 bg-amber-50 px-10 py-8 text-center shadow-2xl">
              <div class="font-serif text-3xl font-bold tracking-wide text-stone-900">
                {side() === Side.Kraken ? '海怪获胜' : '海盗获胜'}
              </div>
              <div class="text-sm text-stone-600">
                {side() === Side.Kraken
                  ? '宝船沉没，魔眼归于深渊'
                  : '宝船撤离，魔眼属于海盗'}
              </div>
              <button
                class="cursor-pointer rounded-lg bg-stone-800 px-6 py-2 font-bold text-amber-50 transition-colors hover:bg-stone-700"
                onClick={props.game.restart}
                type="button"
              >
                再来一局
              </button>
            </div>
          </div>
        )}
      </Show>
    </div>
  );
}

import { createSignal, lazy, Show, type JSX } from 'solid-js';
import Board from './components/Board';
import { PIECE_IMG } from './components/pieceAssets';
import { createGame } from './game/store';
import { PieceType, Side } from './game/types';

const RuleModal = lazy(() => import('./components/RuleModal'));

const SIDE_INFO: Record<Side, { img: string; label: string }> = {
  [Side.Kraken]: { img: PIECE_IMG[PieceType.Kraken], label: '海怪' },
  [Side.Pirate]: { img: PIECE_IMG[PieceType.Frigate], label: '海盗' },
};

function App(): JSX.Element {
  const game = createGame();
  const [showRules, setShowRules] = createSignal(false);
  const [confirmRestart, setConfirmRestart] = createSignal(false);
  let confirmTimer: ReturnType<typeof setTimeout> | undefined;

  // Two-step restart: first click arms the button, second click confirms.
  function handleRestart() {
    if (confirmRestart()) {
      clearTimeout(confirmTimer);
      setConfirmRestart(false);
      game.restart();
      return;
    }
    setConfirmRestart(true);
    confirmTimer = setTimeout(() => setConfirmRestart(false), 2500);
  }

  return (
    <div class="flex min-h-screen flex-col items-center bg-[#0d1b24] px-3 py-4 text-amber-50">
      <header class="mb-3 text-center">
        <h1 class="font-serif text-4xl font-bold tracking-[0.3em] text-amber-100">
          KRAKEN
        </h1>
        <p class="mt-1 text-xs tracking-widest text-amber-200/60">
          海怪棋 · KRAKEN TAFL
        </p>
      </header>

      <div class="mb-3 flex w-full max-w-[620px] items-center justify-between gap-2">
        <div class="flex items-center gap-2 rounded-lg bg-white/8 px-3 py-1.5">
          <Show
            fallback={
              <>
                <img alt="" class="h-8 w-8" src={SIDE_INFO[game.turn()].img} />
                <span class="text-sm">
                  第 {game.round()} 手 · <b>{SIDE_INFO[game.turn()].label}</b>
                  回合
                </span>
              </>
            }
            when={game.winner()}
          >
            {side => (
              <span class="text-sm font-bold text-amber-300">
                {SIDE_INFO[side()].label}获胜 · 共 {game.round() - 1} 手
              </span>
            )}
          </Show>
        </div>
        <div class="flex gap-2">
          <button
            class="cursor-pointer rounded-lg bg-white/8 px-3 py-1.5 text-sm transition-colors hover:bg-white/15"
            onClick={() => setShowRules(true)}
            type="button"
          >
            规则
          </button>
          <button
            class={`cursor-pointer rounded-lg px-3 py-1.5 text-sm transition-colors ${
              confirmRestart()
                ? 'bg-red-700/80 font-bold hover:bg-red-600'
                : 'bg-white/8 hover:bg-white/15'
            }`}
            onClick={handleRestart}
            type="button"
          >
            {confirmRestart() ? '确认重新开始？' : '重新开始'}
          </button>
        </div>
      </div>

      <main
        class="w-full"
        style={{
          'max-width': 'min(620px, calc((100dvh - 170px) * 646 / 725))',
        }}
      >
        <Board game={game} />
      </main>

      <Show when={showRules()}>
        <RuleModal onClose={() => setShowRules(false)} />
      </Show>
    </div>
  );
}

export default App;

import type { JSX } from 'solid-js';
import ruleImg from '../assets/game/rule.jpg';

interface RuleModalProps {
  onClose: () => void;
}

export default function RuleModal(props: RuleModalProps): JSX.Element {
  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={() => {
        props.onClose();
      }}
      role="presentation"
    >
      <div
        class="dark-scroll relative max-h-full overflow-auto rounded-lg bg-stone-900 shadow-2xl"
        onClick={e => {
          e.stopPropagation();
        }}
        role="dialog"
      >
        <button
          aria-label="关闭规则"
          class="absolute top-2 right-2 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-stone-800/85 text-lg text-amber-50 transition-colors hover:bg-stone-700"
          onClick={() => {
            props.onClose();
          }}
          type="button"
        >
          ×
        </button>
        <img
          alt="游戏规则"
          class="block h-auto w-[min(92vw,640px)] select-none"
          src={ruleImg}
        />
      </div>
    </div>
  );
}

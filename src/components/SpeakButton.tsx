import { useState } from 'react';
import { Volume2, Snail, Loader2, AlertCircle } from 'lucide-react';
import { speakChinese } from '../utils/speech';
import { useProgress } from '../context/ProgressContext';

interface SpeakButtonProps {
  text: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'soft' | 'solid' | 'ghost';
  showSlow?: boolean;
  label?: string;
}

export function SpeakButton({
  text,
  size = 'md',
  variant = 'soft',
  showSlow = false,
  label,
}: SpeakButtonProps) {
  const { state } = useProgress();
  const [speaking, setSpeaking] = useState(false);
  const [noVoice, setNoVoice] = useState(false);

  const play = (rate: number) => {
    setNoVoice(false);
    speakChinese(text, {
      rate,
      engine: state.settings.audioEngine ?? 'native',
      voiceURI: state.settings.preferredVoiceURI || undefined,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: (reason) => {
        setSpeaking(false);
        if (reason === 'no-zh-voice') setNoVoice(true);
      },
    });
  };

  const sizeCls =
    size === 'sm'
      ? 'h-8 px-2.5 text-xs gap-1'
      : size === 'lg'
        ? 'h-12 px-5 text-sm gap-2'
        : 'h-9 px-3 text-xs gap-1.5';

  const variantCls =
    variant === 'solid'
      ? 'bg-[#C83E37] text-white hover:bg-[#9F2E28] shadow-xs'
      : variant === 'ghost'
        ? 'bg-transparent text-[#5B6470] hover:bg-[#F3EEE5] hover:text-[#1E242B]'
        : 'border border-[#E8E1D5] bg-[#FAF8F4] text-[#1E242B] hover:border-[#C83E37] hover:bg-[#FCECE9] hover:text-[#9F2E28]';

  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          play(state.settings.speechRate);
        }}
        title="Escuchar pronunciación nativa (zh-CN)"
        className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold transition active:scale-95 cursor-pointer ${sizeCls} ${variantCls}`}
      >
        {speaking ? <Loader2 size={size === 'lg' ? 18 : 14} className="animate-spin" /> : <Volume2 size={size === 'lg' ? 18 : 14} />}
        {label && <span>{label}</span>}
      </button>

      {showSlow && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            play(0.7);
          }}
          title="Escuchar despacio (0.7x)"
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#E8E1D5] bg-white px-2 text-[11px] font-bold text-[#5B6470] hover:border-[#1F7A63] hover:text-[#1F7A63] cursor-pointer"
        >
          <Snail size={13} />
          <span>0.7x</span>
        </button>
      )}

      {noVoice && (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#C83E37]">
          <AlertCircle size={12} /> Sin voz china en el navegador
        </span>
      )}
    </span>
  );
}

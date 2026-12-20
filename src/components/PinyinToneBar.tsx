import { useState } from 'react';
import { ChevronDown, ChevronUp, Keyboard } from 'lucide-react';

const MAIN_TONE_GROUPS = [
  ['ā', 'á', 'ǎ', 'à'],
  ['ē', 'é', 'ě', 'è'],
  ['ī', 'í', 'ǐ', 'ì'],
  ['ō', 'ó', 'ǒ', 'ò'],
  ['ū', 'ú', 'ǔ', 'ù'],
];

const UMLAUT_TONES = ['ǖ', 'ǘ', 'ǚ', 'ǜ'];

interface PinyinToneBarProps {
  onInsert: (char: string) => void;
  className?: string;
}

export function PinyinToneBar({ onInsert, className = '' }: PinyinToneBarProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`space-y-2 ${className}`} aria-label="Tonos Pinyin opcionales">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8E1D5] bg-[#FAF8F4] px-3 py-2">
        <span className="text-[11px] font-medium text-[#5B6470]">
          Sin teclado chino ni tildes: puedes pulsar las fichas en Pinyin o escribir sin tildes (ej. <code>duibuqi</code>).
        </span>
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E8E1D5] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1E242B] hover:border-[#C83E37] hover:text-[#9F2E28] cursor-pointer"
        >
          <Keyboard size={12} />
          <span>{expanded ? 'Ocultar tonos' : 'Teclado de tonos (opcional)'}</span>
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>
      </div>

      {expanded && (
        <div className="space-y-2 rounded-xl border border-[#E8E1D5] bg-white p-3">
          <div className="flex flex-wrap items-center gap-1">
            {MAIN_TONE_GROUPS.flat().map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => onInsert(ch)}
                className="h-7 min-w-7 rounded-md border border-[#E8E1D5] bg-[#FAF8F4] px-1.5 text-xs font-bold text-[#1E242B] shadow-2xs transition hover:border-[#C83E37] hover:bg-[#FCECE9] hover:text-[#9F2E28] cursor-pointer"
              >
                {ch}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1 border-t border-[#F3EEE5] pt-2">
            <span className="mr-1 text-[11px] font-semibold text-[#5B6470]">
              ü (nǚ 女 / lǜ 绿 · o escribe <code>v</code>):
            </span>
            {UMLAUT_TONES.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => onInsert(ch)}
                className="h-7 min-w-7 rounded-md border border-[#E8E1D5] bg-[#FAF8F4] px-1.5 text-xs font-bold text-[#1E242B] shadow-2xs transition hover:border-[#C83E37] hover:bg-[#FCECE9] hover:text-[#9F2E28] cursor-pointer"
              >
                {ch}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

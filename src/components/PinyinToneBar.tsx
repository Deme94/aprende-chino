const TONE_GROUPS = [
  ['ā', 'á', 'ǎ', 'à'],
  ['ē', 'é', 'ě', 'è'],
  ['ī', 'í', 'ǐ', 'ì'],
  ['ō', 'ó', 'ǒ', 'ò'],
  ['ū', 'ú', 'ǔ', 'ù'],
  ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
];

interface PinyinToneBarProps {
  onInsert: (char: string) => void;
  className?: string;
}

export function PinyinToneBar({ onInsert, className = '' }: PinyinToneBarProps) {
  return (
    <div className={`flex flex-wrap items-center gap-1 ${className}`} aria-label="Tonos Pinyin">
      <span className="mr-1 text-[11px] font-bold text-[#5B6470]">Tonos:</span>
      {TONE_GROUPS.flat().map((ch) => (
        <button
          key={ch}
          type="button"
          onClick={() => onInsert(ch)}
          className="h-7 min-w-7 rounded-md border border-[#E8E1D5] bg-white px-1.5 text-xs font-bold text-[#1E242B] shadow-2xs transition hover:border-[#C83E37] hover:bg-[#FCECE9] hover:text-[#9F2E28] cursor-pointer"
        >
          {ch}
        </button>
      ))}
    </div>
  );
}

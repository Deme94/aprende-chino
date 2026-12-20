import { useMemo, useState } from 'react';
import { BookMarked, Search } from 'lucide-react';
import { ALL_VOCAB_BANK_ITEMS, VOCAB_CATEGORIES } from '../data/vocabBank';
import type { HskLevel } from '../types/curriculum';
import { SpeakButton } from '../components/SpeakButton';

export function VocabBankPage() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string>('ALL');
  const [level, setLevel] = useState<HskLevel | 'ALL'>('ALL');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_VOCAB_BANK_ITEMS.filter((it) => {
      if (cat !== 'ALL' && it.category !== cat) return false;
      if (level !== 'ALL' && it.level !== level) return false;
      if (!q) return true;
      return (
        it.hanzi.includes(q) ||
        it.pinyin.toLowerCase().includes(q) ||
        it.es.toLowerCase().includes(q)
      );
    });
  }, [query, cat, level]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4F0] px-3 py-1 text-xs font-bold text-[#1F7A63]">
          <BookMarked size={14} /> Banco temático · {ALL_VOCAB_BANK_ITEMS.length} palabras HSK0–HSK3
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B]">Vocabulario esencial por temas</h1>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A929E]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar en español, pinyin o hanzi…"
            className="w-full h-10 rounded-full border border-[#E8E1D5] bg-white pl-10 pr-4 text-xs sm:text-sm outline-none focus:border-[#C83E37]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'HSK0', 'HSK1', 'HSK2', 'HSK3'] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevel(lv)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer ${
                level === lv ? 'bg-[#1E242B] text-white' : 'border border-[#E8E1D5] bg-white text-[#5B6470]'
              }`}
            >
              {lv === 'ALL' ? 'Todos' : lv}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setCat('ALL')}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
            cat === 'ALL' ? 'border-[#C83E37] bg-[#C83E37] text-white' : 'border-[#E8E1D5] bg-white text-[#5B6470]'
          }`}
        >
          Todos ({ALL_VOCAB_BANK_ITEMS.length})
        </button>
        {VOCAB_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
              cat === c.id ? 'border-[#C83E37] bg-[#C83E37] text-white' : 'border-[#E8E1D5] bg-white text-[#5B6470]'
            }`}
          >
            {c.emoji} {c.nameEs}
          </button>
        ))}
      </div>

      <p className="text-xs font-semibold text-[#737C88]">Mostrando {items.length} palabras</p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((w) => (
          <div key={w.id} className="rounded-2xl border border-[#E8E1D5] bg-white p-4 space-y-2 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="hanzi-font text-2xl font-extrabold text-[#1E242B]">{w.hanzi}</span>
                  <p className="text-xs font-bold text-[#C83E37]">{w.pinyin}</p>
                  <p className="text-sm font-bold text-[#1F7A63]">{w.es}</p>
                </div>
                <span className="rounded-full bg-[#FAF8F4] border border-[#E8E1D5] px-2 py-0.5 text-[10px] font-bold text-[#5B6470]">
                  {w.level}
                </span>
              </div>
              {w.classifier && <p className="text-[11px] text-[#737C88]">Clasificador: <strong className="hanzi-font">{w.classifier}</strong></p>}
              <p className="hanzi-font mt-1 text-xs text-[#3D4652]">{w.exampleHanzi} <span className="font-sans text-[#737C88]">({w.exampleEs})</span></p>
            </div>
            <div className="flex justify-end">
              <SpeakButton text={w.hanzi} showSlow size="sm" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

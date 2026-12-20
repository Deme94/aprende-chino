import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, RotateCcw, Headphones, Sparkles, CheckCircle2, BookMarked } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { isCardDue, previewIntervalLabel, type SrsQuality } from '../utils/srs';
import type { HskLevel } from '../types/curriculum';
import { ALL_LESSONS } from '../data/curriculum';
import { SpeakButton } from '../components/SpeakButton';

type StudyMode = 'zh-es' | 'es-zh' | 'listening';

export function ReviewPage() {
  const { state, reviewCard, seedLessonVocab } = useProgress();
  const [levelFilter, setLevelFilter] = useState<HskLevel | 'ALL'>('ALL');
  const [studyMode, setStudyMode] = useState<StudyMode>('zh-es');
  const [flipped, setFlipped] = useState(false);

  const allCards = Object.values(state.srsCards);
  const dueCards = useMemo(() => {
    return allCards
      .filter((c) => isCardDue(c) && (levelFilter === 'ALL' || c.level === levelFilter))
      .sort((a, b) => (a.starred && !b.starred ? -1 : !a.starred && b.starred ? 1 : a.dueAt - b.dueAt));
  }, [allCards, levelFilter]);

  const currentCard = dueCards[0];

  const handleRate = (q: SrsQuality) => {
    if (!currentCard) return;
    setFlipped(false);
    setTimeout(() => reviewCard(currentCard.id, q), 120);
  };

  const seedStarter = () => {
    for (const l of ALL_LESSONS.slice(0, 4)) seedLessonVocab(l.vocab, l.id, l.level);
  };

  const ratings: { q: SrsQuality; label: string; cls: string }[] = [
    { q: 0, label: 'Otra vez', cls: 'border-[#F2C6BF] bg-[#FCECE9] text-[#9F2E28]' },
    { q: 3, label: 'Difícil', cls: 'border-[#F2E0BC] bg-[#FDF5E6] text-[#9C6615]' },
    { q: 4, label: 'Bien', cls: 'border-[#C6E4D4] bg-[#E6F4F0] text-[#1F7A63]' },
    { q: 5, label: 'Fácil', cls: 'border-[#C5D4EC] bg-[#EBF0F7] text-[#3B527B]' },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in">
      <div className="space-y-2 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCECE9] px-3 py-1 text-xs font-bold text-[#9F2E28]">
          <Layers size={13} /> Repaso SRS inteligente (SM-2)
        </span>
        <h1 className="text-2xl font-extrabold text-[#1E242B]">Tarjetas de memoria china</h1>
        <p className="text-xs text-[#5B6470]">
          Total {allCards.length} tarjetas · Pendientes hoy: <strong className="text-[#C83E37]">{dueCards.length}</strong>
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {(['ALL', 'HSK0', 'HSK1', 'HSK2', 'HSK3'] as const).map((lv) => (
          <button
            key={lv}
            type="button"
            onClick={() => {
              setLevelFilter(lv);
              setFlipped(false);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
              levelFilter === lv ? 'bg-[#1E242B] text-white' : 'border border-[#E8E1D5] bg-white text-[#5B6470]'
            }`}
          >
            {lv === 'ALL' ? 'Todos' : lv}
          </button>
        ))}
      </div>

      <div className="flex justify-center">
        <div className="inline-flex rounded-full border border-[#E8E1D5] bg-white p-1">
          {[
            { id: 'zh-es' as const, label: '汉 → ES' },
            { id: 'es-zh' as const, label: 'ES → 汉' },
            { id: 'listening' as const, label: 'Solo Audio' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setStudyMode(m.id);
                setFlipped(false);
              }}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                studyMode === m.id ? 'bg-[#C83E37] text-white' : 'text-[#5B6470]'
              }`}
            >
              {m.id === 'listening' && <Headphones size={12} />}
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {allCards.length === 0 ? (
        <div className="rounded-3xl border border-[#E8E1D5] bg-white p-10 text-center space-y-4">
          <Sparkles size={32} className="mx-auto text-[#D4942A]" />
          <h2 className="text-lg font-extrabold">Aún no tienes tarjetas</h2>
          <p className="text-sm text-[#5B6470]">Abre cualquier lección o importa el pack inicial HSK0 ahora mismo.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={seedStarter} className="h-11 rounded-full bg-[#C83E37] px-6 text-sm font-bold text-white cursor-pointer">
              Importar pack HSK0
            </button>
            <Link to="/vocab" className="inline-flex h-11 items-center gap-2 rounded-full border border-[#C6E4D4] bg-[#E6F4F0] px-6 text-sm font-bold text-[#1F7A63]">
              <BookMarked size={16} /> Ver 480 palabras
            </Link>
          </div>
        </div>
      ) : !currentCard ? (
        <div className="rounded-3xl border border-[#C6E4D4] bg-[#F5FBF8] p-10 text-center space-y-3">
          <CheckCircle2 size={42} className="mx-auto text-[#1F7A63]" />
          <h2 className="text-xl font-extrabold text-[#1F7A63]">¡Al día! 全部复习完啦</h2>
          <p className="text-sm text-[#175B4A]">El algoritmo SRS te avisará en el momento óptimo para no olvidar nada.</p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flashcard-perspective cursor-pointer" onClick={() => setFlipped((f) => !f)}>
            <div className={`flashcard-inner relative min-h-[290px] w-full ${flipped ? 'is-flipped' : ''}`}>
              <div className="flashcard-face absolute inset-0 flex flex-col items-center justify-between rounded-3xl border border-[#E8E1D5] bg-white p-7 text-center shadow-sm">
                <div className="flex w-full justify-between text-xs font-bold text-[#737C88]">
                  <span className="rounded-full bg-[#FAF8F4] px-2.5 py-0.5 border border-[#E8E1D5]">{currentCard.level}</span>
                  <span>Pulsa para girar</span>
                </div>
                <div className="space-y-3 my-auto">
                  {studyMode === 'zh-es' && (
                    <>
                      <p className="hanzi-font text-5xl font-extrabold text-[#1E242B]">{currentCard.hanzi}</p>
                      {state.settings.showPinyin && <p className="text-base font-bold text-[#C83E37]">{currentCard.pinyin}</p>}
                      <SpeakButton text={currentCard.hanzi} showSlow label="Audio" />
                    </>
                  )}
                  {studyMode === 'es-zh' && (
                    <>
                      <p className="text-xs font-bold text-[#8A929E]">¿Cómo se dice en chino?</p>
                      <p className="text-3xl font-extrabold text-[#1E242B]">{currentCard.es}</p>
                    </>
                  )}
                  {studyMode === 'listening' && (
                    <>
                      <p className="text-xs font-bold text-[#8A929E]">Escucha y recuerda hanzi y significado:</p>
                      <SpeakButton text={currentCard.hanzi} size="lg" variant="solid" showSlow label="Reproducir" />
                    </>
                  )}
                </div>
                <div className="text-xs text-[#8A929E]">
                  <RotateCcw size={12} className="inline mr-1" /> Intenta recordar los tonos antes de girar
                </div>
              </div>

              <div className="flashcard-face flashcard-back absolute inset-0 flex flex-col items-center justify-between rounded-3xl border border-[#C83E37]/30 bg-[#FFFBF6] p-7 text-center shadow-sm">
                <div className="flex w-full justify-between text-xs font-bold text-[#C83E37]">
                  <span>{currentCard.level}</span>
                  <span>Evalúate con sinceridad</span>
                </div>
                <div className="space-y-2 my-auto">
                  <p className="hanzi-font text-4xl font-extrabold text-[#1E242B]">{currentCard.hanzi}</p>
                  <p className="text-base font-bold text-[#C83E37]">{currentCard.pinyin}</p>
                  <p className="text-xl font-extrabold text-[#1F7A63]">{currentCard.es}</p>
                  <SpeakButton text={currentCard.hanzi} showSlow size="sm" label="Escuchar" />
                  <div className="mt-2 rounded-2xl border border-[#E8E1D5] bg-white px-4 py-2.5 text-left">
                    <p className="hanzi-font text-sm font-bold">{currentCard.exampleHanzi}</p>
                    <p className="text-[11px] text-[#C83E37]">{currentCard.examplePinyin}</p>
                    <p className="text-xs text-[#5B6470]">{currentCard.exampleEs}</p>
                  </div>
                </div>
                <div className="h-1" />
              </div>
            </div>
          </div>

          {!flipped ? (
            <button type="button" onClick={() => setFlipped(true)} className="w-full h-12 rounded-full bg-[#1E242B] text-sm font-bold text-white cursor-pointer">
              Ver respuesta
            </button>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {ratings.map((r) => (
                <button
                  key={r.q}
                  type="button"
                  onClick={() => handleRate(r.q)}
                  className={`flex flex-col items-center rounded-2xl border px-2 py-3 cursor-pointer ${r.cls}`}
                >
                  <span className="text-sm font-extrabold">{r.label}</span>
                  <span className="mt-1 text-[11px] font-bold">{previewIntervalLabel(currentCard, r.q)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

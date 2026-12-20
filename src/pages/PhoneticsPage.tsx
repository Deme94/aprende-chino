import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, AudioWaveform, CheckCircle2, Headphones, Sparkles } from 'lucide-react';
import { MINIMAL_PAIR_SETS, TONE_GUIDE, TRICKY_SOUNDS_ES } from '../data/phonetics';
import { SpeakButton } from '../components/SpeakButton';
import { speakChinese } from '../utils/speech';
import { useProgress } from '../context/ProgressContext';
import { buildDailyPlan } from '../utils/dailyPlan';

export function PhoneticsPage() {
  const { state, logSkillActivity } = useProgress();
  const [searchParams] = useSearchParams();
  const isDailyMode = searchParams.get('daily') === '1';
  const dailyPlan = useMemo(() => (isDailyMode ? buildDailyPlan(state) : null), [isDailyMode, state]);

  const [quizTarget, setQuizTarget] = useState<{ setId: string; choice: 'a' | 'b'; prompt: string; a: string; b: string } | null>(null);
  const [quizResult, setQuizResult] = useState<string | null>(null);
  const [markedToday, setMarkedToday] = useState(false);

  const startQuiz = (setId: string) => {
    const set = MINIMAL_PAIR_SETS.find((s) => s.id === setId);
    if (!set || !set.pairs[0]) return;
    const p = set.pairs[0];
    const choice: 'a' | 'b' = Math.random() < 0.5 ? 'a' : 'b';
    const target = choice === 'a' ? p.aHanzi : p.bHanzi;
    setQuizTarget({ setId, choice, prompt: target, a: `${p.aHanzi} (${p.aPinyin}) · ${p.aEs}`, b: `${p.bHanzi} (${p.bPinyin}) · ${p.bEs}` });
    setQuizResult(null);
    speakChinese(target);
  };

  const answerQuiz = (picked: 'a' | 'b') => {
    if (!quizTarget) return;
    setQuizResult(
      quizTarget.choice === picked
        ? '✅ ¡Oído afinado! Registrado en tu Plan de Hoy.'
        : '❌ Era la otra opción — escucha de nuevo. ¡Sigue así!'
    );
    logSkillActivity('listening', 1);
    setMarkedToday(true);
  };

  const listeningDoneToday = markedToday || Boolean(dailyPlan?.tasks.find((t) => t.id === 'listening')?.completed);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCECE9] px-3 py-1 text-xs font-bold text-[#9F2E28]">
          <AudioWaveform size={14} /> Laboratorio de Pinyin y 4 Tonos
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B]">
          Entrena tu oído para dominar el chino desde el día 1
        </h1>
        <p className="text-sm text-[#5B6470]">
          Pulsa cada ejemplo para oír la grabación nativa `zh-CN` y haz el reto de pares mínimos para diferenciar aire y tonos.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              logSkillActivity('listening', 1);
              setMarkedToday(true);
            }}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-extrabold transition cursor-pointer ${
              listeningDoneToday
                ? 'border border-[#C6E4D4] bg-[#E6F4F0] text-[#1F7A63]'
                : 'bg-[#3B527B] text-white hover:bg-[#2A3F63]'
            }`}
          >
            <CheckCircle2 size={15} />
            <span>
              {listeningDoneToday ? 'Oído y tonos practicados hoy ✓' : 'Marcar oído y tonos practicados hoy'}
            </span>
          </button>

          {isDailyMode && listeningDoneToday && dailyPlan?.nextTask && (
            <Link
              to={dailyPlan.nextTask.to}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1F7A63] px-5 text-xs font-extrabold text-white"
            >
              <span>Siguiente reto: {dailyPlan.nextTask.shortLabelEs}</span>
              <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>

      {/* 4 Tones + Neutral */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {TONE_GUIDE.map((t) => (
          <div key={t.tone} className="rounded-2xl border border-[#E8E1D5] bg-white p-4 space-y-2 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#FCECE9] px-2.5 py-0.5 text-[11px] font-extrabold text-[#9F2E28]">
                  Tono {t.tone === 5 ? 'neutro' : t.tone}
                </span>
                <span className="text-[11px] font-mono text-[#737C88]">{t.contour}</span>
              </div>
              <p className="hanzi-font text-4xl font-extrabold text-[#1E242B] pt-1">{t.exampleHanzi}</p>
              <p className="text-sm font-bold text-[#C83E37]">{t.examplePinyin} · {t.meaningEs}</p>
              <p className="text-xs font-bold text-[#1E242B]">{t.nameEs}</p>
              <p className="text-[11px] text-[#5B6470] leading-relaxed">{t.tipForSpanishEs}</p>
            </div>
            <SpeakButton text={t.exampleHanzi} showSlow size="sm" label="Oír" />
          </div>
        ))}
      </section>

      {/* Tricky Sounds for Spanish Speakers */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <Sparkles size={18} className="text-[#D4942A]" /> Sonidos clave para hispanohablantes
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {TRICKY_SOUNDS_ES.map((s) => (
            <div key={s.group} className="rounded-2xl border border-[#E8E1D5] bg-white p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-[#1E242B] px-2.5 py-1 text-xs font-extrabold text-white">{s.group}</span>
                <span className="text-xs font-bold text-[#C83E37]">{s.titleEs}</span>
              </div>
              <p className="text-xs sm:text-sm text-[#5B6470] leading-relaxed">{s.explanationEs}</p>
              <p className="hanzi-font text-sm font-bold text-[#1F7A63]">{s.examples}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Minimal Pairs */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <Headphones size={18} className="text-[#1F7A63]" /> Pares mínimos interactivos (Tonos y Aspiración)
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {MINIMAL_PAIR_SETS.map((set) => (
            <div key={set.id} className="rounded-2xl border border-[#E8E1D5] bg-white p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-[#E6F4F0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1F7A63]">{set.focusEs}</span>
                  <h3 className="mt-1 text-base font-extrabold">{set.titleEs}</h3>
                  <p className="text-xs text-[#5B6470]">{set.tipEs}</p>
                </div>
                <button
                  type="button"
                  onClick={() => startQuiz(set.id)}
                  className="rounded-full bg-[#1E242B] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer shrink-0"
                >
                  Test oído
                </button>
              </div>
              <div className="space-y-2">
                {set.pairs.map((p, i) => (
                  <div key={i} className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-[#FAF8F4] border border-[#E8E1D5] p-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="hanzi-font text-xl font-extrabold">{p.aHanzi}</p>
                        <p className="text-[11px] font-bold text-[#C83E37]">{p.aPinyin}</p>
                        <p className="text-[11px] text-[#5B6470]">{p.aEs}</p>
                      </div>
                      <SpeakButton text={p.aHanzi} size="sm" />
                    </div>
                    <div className="rounded-xl bg-[#FAF8F4] border border-[#E8E1D5] p-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="hanzi-font text-xl font-extrabold">{p.bHanzi}</p>
                        <p className="text-[11px] font-bold text-[#1F7A63]">{p.bPinyin}</p>
                        <p className="text-[11px] text-[#5B6470]">{p.bEs}</p>
                      </div>
                      <SpeakButton text={p.bHanzi} size="sm" />
                    </div>
                  </div>
                ))}
              </div>
              {quizTarget?.setId === set.id && (
                <div className="rounded-xl border border-[#C9D7EB] bg-[#F4F7FC] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#2A3F63]">¿Cuál acabas de escuchar?</span>
                    <SpeakButton text={quizTarget.prompt} size="sm" label="Repetir" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => answerQuiz('a')}
                      className="rounded-lg border border-[#E8E1D5] bg-white px-3 py-2 text-xs font-bold cursor-pointer hover:border-[#3B527B]"
                    >
                      {quizTarget.a}
                    </button>
                    <button
                      type="button"
                      onClick={() => answerQuiz('b')}
                      className="rounded-lg border border-[#E8E1D5] bg-white px-3 py-2 text-xs font-bold cursor-pointer hover:border-[#3B527B]"
                    >
                      {quizTarget.b}
                    </button>
                  </div>
                  {quizResult && (
                    <p className="text-xs font-bold text-[#1E242B] flex items-center gap-1">
                      <CheckCircle2 size={13} className="text-[#1F7A63]" /> {quizResult}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

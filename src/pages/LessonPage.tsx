import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Globe2,
  GraduationCap,
  MessageSquare,
  Mic,
  Play,
  Sparkles,
  Square,
  Star,
  Users,
  Zap,
} from 'lucide-react';
import { getCourseForLesson, getLessonById, getNextLesson } from '../data/curriculum';
import { useProgress } from '../context/ProgressContext';
import { SpeakButton } from '../components/SpeakButton';
import { ExerciseRunner } from '../components/ExerciseRunner';
import { SpeakingWidget } from '../components/SpeakingWidget';
import { speakChinese, stopSpeaking } from '../utils/speech';
import { buildLessonRound } from '../utils/exerciseGenerator';
import { buildDailyPlan } from '../utils/dailyPlan';
import { isLessonMastered } from '../store/progressStore';
import { loadDraftStore } from '../utils/sessionDraft';

type LessonTab = 'vocab' | 'grammar' | 'dialogue' | 'exercises' | 'speaking';

function parseLessonTab(value: string | null): LessonTab | null {
  if (
    value === 'vocab' ||
    value === 'grammar' ||
    value === 'dialogue' ||
    value === 'exercises' ||
    value === 'speaking'
  ) {
    return value;
  }
  return null;
}

export function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { state, completeLessonRound, toggleStar, seedLessonVocab, logSkillActivity } = useProgress();

  const roundParam = Number(searchParams.get('round'));
  const initialRound: 1 | 2 | 3 = roundParam === 2 ? 2 : roundParam === 3 ? 3 : 1;
  const tabParam = parseLessonTab(searchParams.get('tab'));
  const isDailyMode = searchParams.get('daily') === '1';

  const [tab, setTab] = useState<LessonTab>(() => tabParam ?? 'vocab');
  const [activeRound, setActiveRound] = useState<1 | 2 | 3>(initialRound);
  const [roundSeed, setRoundSeed] = useState(0);
  const [showEsSub, setShowEsSub] = useState(true);
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [dialogueMarked, setDialogueMarked] = useState(false);
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);

  const lesson = lessonId ? getLessonById(lessonId) : undefined;
  const course = lessonId ? getCourseForLesson(lessonId) : undefined;
  const nextLesson = lessonId ? getNextLesson(lessonId) : undefined;
  const dailyPlan = useMemo(() => (isDailyMode ? buildDailyPlan(state) : null), [isDailyMode, state]);

  useEffect(() => {
    const hasDraft = lesson
      ? Object.values(loadDraftStore().exercises).some((d) =>
          d.key.startsWith(`${lesson.id}-r${initialRound}::`)
        )
      : false;
    const isCompleted = lesson ? isLessonMastered(state.completedLessons[lesson.id]) : false;

    if (tabParam) {
      setTab(tabParam);
    } else if (initialRound > 1 || hasDraft || isCompleted) {
      setTab('exercises');
    } else {
      setTab('vocab');
    }
    setActiveRound(initialRound);
    setRoundSeed(0);
    setShowCheatSheet(false);
    setDialogueMarked(false);
    setPlayingIdx(null);
    stopSpeaking();
    if (lesson) seedLessonVocab(lesson.vocab, lesson.id, lesson.level);
    return () => stopSpeaking();
  }, [lessonId, initialRound, tabParam]); // eslint-disable-line react-hooks/exhaustive-deps

  const roundExercises = useMemo(() => {
    if (!lesson) return [];
    return buildLessonRound(lesson, activeRound, String(roundSeed));
  }, [lesson, activeRound, roundSeed]);

  if (!lesson || !course) {
    return (
      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-10 text-center space-y-4">
        <p className="text-lg font-bold">Lección no encontrada</p>
        <Link to="/" className="inline-flex items-center gap-2 rounded-full bg-[#C83E37] px-5 py-2 text-sm font-bold text-white">
          <ArrowLeft size={16} /> Volver al inicio
        </Link>
      </div>
    );
  }

  const prog = state.completedLessons[lesson.id];
  const roundsCompleted = prog?.roundsCompleted ?? [];
  const masteryLevel = prog?.masteryLevel ?? (prog && prog.bestScore >= 80 ? 1 : 0);

  const playFullDialogue = () => {
    if (playingIdx !== null) {
      stopSpeaking();
      setPlayingIdx(null);
      return;
    }
    logSkillActivity('reading', 1);
    let idx = 0;
    const playNext = () => {
      if (idx >= lesson.dialogue.lines.length) {
        setPlayingIdx(null);
        return;
      }
      setPlayingIdx(idx);
      const line = lesson.dialogue.lines[idx];
      idx += 1;
      speakChinese(line.hanzi, {
        rate: state.settings.speechRate,
        engine: state.settings.audioEngine ?? 'native',
        onEnd: () => setTimeout(playNext, 350),
        onError: () => setPlayingIdx(null),
      });
    };
    playNext();
  };

  const tabs: { id: LessonTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'vocab', label: '1. Vocabulario', icon: BookOpen },
    { id: 'grammar', label: '2. Gramática', icon: GraduationCap },
    { id: 'dialogue', label: '3. Diálogo', icon: MessageSquare },
    { id: 'exercises', label: '4. Entrenar', icon: Zap },
    { id: 'speaking', label: '5. Hablar', icon: Mic },
  ];

  const roundMeta: { id: 1 | 2 | 3; title: string; sub: string }[] = [
    { id: 1, title: 'Ronda 1 · Vocabulario y oído', sub: '6 opciones / audio / emparejar' },
    { id: 2, title: 'Ronda 2 · Gramática y orden', sub: 'Construcción / diálogo / huecos' },
    { id: 3, title: 'Ronda 3 · Reto + repaso espiral', sub: 'Dictado / speaking / lecciones previas' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#5B6470] hover:border-[#C83E37]">
          <ArrowLeft size={14} /> Cursos
        </Link>
        <div className="flex items-center gap-2">
          <span className="rounded-full px-3 py-1 text-xs font-extrabold" style={{ backgroundColor: course.badgeBg, color: course.accentColor }}>
            {course.level} · {course.titleZh}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF5E6] px-3 py-1 text-xs font-bold text-[#9C6615] border border-[#F2E0BC]">
            {[1, 2, 3].map((n) => (
              <Star key={n} size={13} className={n <= masteryLevel ? 'fill-[#D4942A] text-[#D4942A]' : 'text-[#D6CCBA]'} />
            ))}
            <span className="ml-1">{masteryLevel}/3</span>
          </span>
        </div>
      </div>

      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-6 shadow-xs space-y-3">
        <h1 className="text-2xl font-extrabold text-[#1E242B] sm:text-3xl">{lesson.titleEs}</h1>
        <p className="hanzi-font text-base font-bold text-[#C83E37]">
          {lesson.titleZh} {state.settings.showPinyin && <span className="font-sans text-sm text-[#5B6470]">· {lesson.titlePinyin}</span>}
        </p>
        <p className="text-sm text-[#5B6470]">{lesson.summaryEs}</p>
        <div className="grid gap-2 sm:grid-cols-3 pt-1">
          {lesson.objectivesEs.map((obj, idx) => (
            <div key={idx} className="flex items-start gap-2 rounded-xl bg-[#FAF8F4] px-3 py-2 text-xs text-[#1E242B]">
              <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#1F7A63]" />
              <span>{obj}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              stopSpeaking();
              setPlayingIdx(null);
              setTab(id);
            }}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
              tab === id ? 'border-[#1E242B] bg-[#1E242B] text-white' : 'border-[#E8E1D5] bg-white text-[#5B6470] hover:border-[#C83E37]/40'
            }`}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tab === 'exercises' && (
        <div className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-3">
            {roundMeta.map((rm) => {
              const selected = activeRound === rm.id;
              const done = roundsCompleted.includes(rm.id);
              return (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => {
                    setActiveRound(rm.id);
                    setRoundSeed((s) => s + 1);
                  }}
                  className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    selected ? 'border-[#C83E37] bg-[#FFF8F6] ring-1 ring-[#C83E37]' : done ? 'border-[#C6E4D4] bg-[#F5FBF8]' : 'border-[#E8E1D5] bg-white'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#1E242B]">{rm.title}</span>
                    <Star size={14} className={done ? 'fill-[#D4942A] text-[#D4942A]' : 'text-[#D6CCBA]'} />
                  </div>
                  <p className="mt-1 text-[11px] text-[#5B6470]">{rm.sub}</p>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#E8E1D5] bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setShowCheatSheet((s) => !s)}
              className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs sm:text-sm font-extrabold text-[#1E242B] hover:bg-[#FAF8F4] cursor-pointer"
            >
              <span>📖 Ver chuleta de esta lección ({lesson.vocab.length} palabras)</span>
              {showCheatSheet ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {showCheatSheet && (
              <div className="grid gap-2 border-t border-[#F3EEE5] bg-[#FAF8F4] p-3 sm:grid-cols-2">
                {lesson.vocab.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E8E1D5] bg-white px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#C83E37]">
                        {v.pinyin}{' '}
                        <span className="hanzi-font text-[#1E242B] font-bold">{v.hanzi}</span>
                      </p>
                      <p className="text-xs font-semibold text-[#1F7A63] truncate">{v.es}</p>
                    </div>
                    <SpeakButton text={v.hanzi} size="sm" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <ExerciseRunner
            lessonId={`${lesson.id}-r${activeRound}`}
            level={lesson.level}
            exercises={roundExercises}
            lessonVocab={lesson.vocab}
            roundLabel={`Ronda ${activeRound}/3`}
            requireMasteryScore={80}
            draftRoute={`/lesson/${lesson.id}?round=${activeRound}${isDailyMode ? '&daily=1' : ''}`}
            draftLabelEs={`${lesson.titleEs} · Ronda ${activeRound}`}
            dailyNextAction={
              isDailyMode && dailyPlan
                ? dailyPlan.nextTask && dailyPlan.nextTask.id !== 'lesson'
                  ? { label: `Siguiente reto: ${dailyPlan.nextTask.shortLabelEs}`, onClick: () => navigate(dailyPlan.nextTask!.to) }
                  : { label: dailyPlan.allDone ? '🎉 Ir a reclamar +60 XP' : 'Volver al plan', onClick: () => navigate('/') }
                : undefined
            }
            onComplete={(score) => completeLessonRound(lesson.id, activeRound, score, lesson.vocab, lesson.level)}
            onNextRound={
              activeRound < 3
                ? () => {
                    setActiveRound((activeRound + 1) as 1 | 2 | 3);
                    setRoundSeed((s) => s + 1);
                  }
                : undefined
            }
            nextRoundLabel={activeRound < 3 ? `Pasar a Ronda ${activeRound + 1}` : undefined}
            onNextLesson={nextLesson ? () => navigate(`/lesson/${nextLesson.id}`) : undefined}
          />
        </div>
      )}

      {tab === 'vocab' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C6E4D4] bg-[#E6F4F0] p-4">
            <div className="space-y-1 max-w-2xl">
              <p className="text-sm font-extrabold text-[#175B4A]">
                Paso 1 · Mira y escucha estas {lesson.vocab.length} palabras antes de entrenar
              </p>
              <p className="text-xs text-[#1F7A63]">
                No hace falta memorizar caracteres: en los ejercicios podrás elegir en Pinyin y abrir la chuleta cuando quieras.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setTab('grammar');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex h-10 items-center rounded-full border border-[#1F7A63]/30 bg-white px-4 text-xs font-bold text-[#1F7A63] hover:bg-[#F5FBF8] cursor-pointer"
              >
                Ver gramática
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('exercises');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#C83E37] px-5 text-xs font-extrabold text-white shadow-xs hover:bg-[#9F2E28] cursor-pointer"
              >
                <span>Empezar Ronda {activeRound}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
          {lesson.vocab.map((v) => {
            const starred = state.starredVocabIds.includes(v.id);
            return (
              <div key={v.id} className="rounded-2xl border border-[#E8E1D5] bg-white p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="hanzi-font text-2xl font-extrabold text-[#1E242B]">{v.hanzi}</span>
                      {state.settings.showPinyin && <span className="text-sm font-bold text-[#C83E37]">{v.pinyin}</span>}
                      <span className="text-[11px] font-semibold text-[#8A929E]">{v.pos}</span>
                    </div>
                    <p className="mt-1 text-base font-bold text-[#1F7A63]">{v.es}</p>
                    <p className="text-[11px] text-[#737C88]">Tonos: {v.toneNumbers} · Suena aprox: {v.spanishPhoneticHint}</p>
                  </div>
                  <button type="button" onClick={() => toggleStar(v, lesson.id, lesson.level)} className="rounded-full p-2 hover:bg-[#FDF5E6] cursor-pointer">
                    <Star size={18} className={starred ? 'fill-[#D4942A] text-[#D4942A]' : 'text-[#C5BEB2]'} />
                  </button>
                </div>
                <div className="rounded-xl bg-[#FAF8F4] p-3 flex items-start justify-between gap-2">
                  <div>
                    <p className="hanzi-font text-sm font-bold text-[#1E242B]">{v.exampleHanzi}</p>
                    {state.settings.showPinyin && <p className="text-[11px] text-[#C83E37]">{v.examplePinyin}</p>}
                    <p className="text-xs text-[#5B6470]">{v.exampleEs}</p>
                  </div>
                  <SpeakButton text={v.exampleHanzi} size="sm" />
                </div>
                <div className="flex justify-end">
                  <SpeakButton text={v.hanzi} showSlow size="sm" label="Escuchar" />
                </div>
              </div>
            );
          })}
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => {
                setTab('exercises');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#C83E37] px-8 text-sm font-extrabold text-white shadow-sm hover:bg-[#9F2E28] cursor-pointer"
            >
              <span>¡Ya las vi! Empezar Ronda {activeRound}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {tab === 'grammar' && (
        <div className="space-y-4">
          {lesson.grammar.map((gp) => (
            <div key={gp.id} className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-xl font-extrabold text-[#1E242B]">{gp.titleEs}</h2>
                <p className="hanzi-font text-sm font-bold text-[#C83E37]">{gp.titleZh}</p>
              </div>
              <p className="text-sm leading-relaxed text-[#1E242B]">{gp.explanationEs}</p>
              <div className="rounded-2xl border border-[#F2E0BC] bg-[#FDF5E6] p-4 text-xs sm:text-sm text-[#5C3D0C]">
                <div className="mb-1 flex items-center gap-1.5 font-extrabold text-[#7D5310]">
                  <Sparkles size={14} /> Error típico de hispanohablantes
                </div>
                {gp.contrastiveNoteEs}
              </div>
              <div className="space-y-2">
                {gp.examples.map((ex, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF8F4] px-4 py-3 border border-[#E8E1D5]">
                    <div>
                      <p className="hanzi-font text-base font-extrabold text-[#1E242B]">{ex.hanzi}</p>
                      {state.settings.showPinyin && <p className="text-xs font-semibold text-[#C83E37]">{ex.pinyin}</p>}
                      <p className="text-xs text-[#5B6470]">{ex.es}</p>
                    </div>
                    <SpeakButton text={ex.hanzi} showSlow size="sm" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'dialogue' && (
        <div className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F3EEE5] pb-4">
            <div>
              <h2 className="text-xl font-extrabold">{lesson.dialogue.titleEs}</h2>
              <p className="hanzi-font text-sm font-bold text-[#C83E37]">{lesson.dialogue.titleZh}</p>
              <p className="text-xs text-[#5B6470]">{lesson.dialogue.settingEs}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowEsSub((s) => !s)} className="inline-flex h-9 items-center gap-1 rounded-full border border-[#E8E1D5] bg-[#FAF8F4] px-3 text-xs font-semibold cursor-pointer">
                {showEsSub ? <EyeOff size={14} /> : <Eye size={14} />}
                {showEsSub ? 'Ocultar español' : 'Ver español'}
              </button>
              <button type="button" onClick={playFullDialogue} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#C83E37] px-4 text-xs font-bold text-white cursor-pointer">
                {playingIdx !== null ? <Square size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
                {playingIdx !== null ? 'Detener' : 'Reproducir todo'}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {lesson.dialogue.lines.map((line, i) => (
              <div key={i} className={`flex items-start gap-3 rounded-2xl border p-4 ${playingIdx === i ? 'border-[#C83E37] bg-[#FCECE9]/60' : i % 2 === 0 ? 'border-[#E8E1D5] bg-[#FAF8F4]' : 'border-[#E8E1D5] bg-white'}`}>
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white ${i % 2 === 0 ? 'bg-[#C83E37]' : 'bg-[#1F7A63]'}`}>
                  {line.speaker.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-bold uppercase text-[#737C88]">{line.speaker}</span>
                  <p className="hanzi-font text-lg font-extrabold text-[#1E242B]">{line.hanzi}</p>
                  {state.settings.showPinyin && <p className="text-xs font-semibold text-[#C83E37]">{line.pinyin}</p>}
                  {showEsSub && <p className="mt-1 text-xs text-[#5B6470]">{line.es}</p>}
                </div>
                <SpeakButton text={line.hanzi} showSlow size="sm" />
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#C6E4D4] bg-[#E6F4F0] p-4">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1F7A63]">
              <Globe2 size={14} /> Nota cultural china
            </div>
            <p className="mt-1 text-sm text-[#175B4A]">{lesson.dialogue.culturalNoteEs}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F3EEE5] pt-3">
            <button
              type="button"
              onClick={() => {
                logSkillActivity('reading', 1);
                setDialogueMarked(true);
              }}
              className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-extrabold transition cursor-pointer ${
                dialogueMarked
                  ? 'bg-[#E6F4F0] text-[#1F7A63] border border-[#C6E4D4]'
                  : 'bg-[#1F7A63] text-white hover:bg-[#175B4A]'
              }`}
            >
              <CheckCircle2 size={14} />
              <span>{dialogueMarked ? 'Diálogo leído hoy ✓' : 'Marcar diálogo leído'}</span>
            </button>
            {isDailyMode && dailyPlan?.nextTask && dialogueMarked && (
              <Link
                to={dailyPlan.nextTask.to}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#C83E37] px-5 text-xs font-extrabold text-white"
              >
                <span>Siguiente reto: {dailyPlan.nextTask.shortLabelEs}</span>
                <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </div>
      )}

      {tab === 'speaking' && (
        <div className="space-y-4">
          {lesson.dialogue.lines.slice(0, 4).map((l, i) => (
            <SpeakingWidget
              key={i}
              targetHanzi={l.hanzi}
              targetPinyin={l.pinyin}
              targetEs={l.es}
              phoneticTipEs="Escucha primero a 0.7x e imita el contorno exacto de cada tono."
              onResult={() => logSkillActivity('speaking', 1)}
            />
          ))}
          <Link to={`/tutor/${lesson.unitId}`} className="flex items-center justify-between gap-3 rounded-2xl border border-[#C6E4D4] bg-[#E6F4F0] px-5 py-4 text-sm font-bold text-[#1F7A63]">
            <span className="inline-flex items-center gap-2">
              <Users size={18} /> Opcional: practica esta unidad 10 min con tu pareja/profesora china
            </span>
            <ArrowRight size={17} />
          </Link>
        </div>
      )}
    </div>
  );
}

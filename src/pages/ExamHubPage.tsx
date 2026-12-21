import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Gift,
  Headphones,
  Mic,
  PenTool,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { HskLevel, SkillExamSkill } from '../types/curriculum';
import { LEVEL_EXAMS } from '../data/exams';
import {
  LISTENING_EXAMS,
  READING_EXAMS,
  SPEAKING_EXAMS,
  WRITING_EXAMS,
  type ListeningSkillExam,
  type ReadingSkillExam,
  type SpeakingSkillExam,
  type WritingSkillExam,
} from '../data/skillExams';
import { useProgress } from '../context/ProgressContext';
import { SpeakButton } from '../components/SpeakButton';
import { SpeakingWidget } from '../components/SpeakingWidget';
import { PinyinToneBar } from '../components/PinyinToneBar';
import { playFanfare } from '../utils/sfx';
import { buildDailyPlan } from '../utils/dailyPlan';
import { evaluateChineseWriting } from '../utils/textMatch';
import { clearDailyResume, clearExamDraft, getExamDraft, saveExamDraft } from '../utils/sessionDraft';

type HubTab = 'full' | SkillExamSkill;
type LevelFilter = 'ALL' | HskLevel;

const TABS: { id: HubTab; label: string; count: number; icon: typeof Award }[] = [
  { id: 'full', label: 'HSK Completos', count: LEVEL_EXAMS.length, icon: Award },
  { id: 'listening', label: 'Listening', count: LISTENING_EXAMS.length, icon: Headphones },
  { id: 'speaking', label: 'Speaking', count: SPEAKING_EXAMS.length, icon: Mic },
  { id: 'writing', label: 'Writing', count: WRITING_EXAMS.length, icon: PenTool },
  { id: 'reading', label: 'Reading', count: READING_EXAMS.length, icon: BookOpen },
];

const LEVELS: LevelFilter[] = ['ALL', 'HSK0', 'HSK1', 'HSK2', 'HSK3'];

function DailyAfterSubmitAction({ isDailyMode }: { isDailyMode: boolean }) {
  const { state, claimDailyBonus } = useProgress();
  if (!isDailyMode) {
    return (
      <Link to="/" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1E242B] px-4 text-xs font-bold text-white">
        ← Volver al plan
      </Link>
    );
  }
  const plan = buildDailyPlan(state);
  if (plan.allDone && !plan.bonusClaimed) {
    return (
      <button
        type="button"
        onClick={() => {
          claimDailyBonus();
          clearDailyResume();
          playFanfare(state.settings.soundEffects !== false);
        }}
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#D4942A] px-5 text-xs font-extrabold text-white cursor-pointer"
      >
        <Gift size={14} /> Reclamar +{plan.sessionBonusXp} XP
      </button>
    );
  }
  if (plan.nextTask) {
    return (
      <Link to={plan.nextTask.to} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1F7A63] px-5 text-xs font-extrabold text-white">
        Siguiente: {plan.nextTask.titleEs} <ArrowRight size={14} />
      </Link>
    );
  }
  return (
    <Link to="/" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1E242B] px-4 text-xs font-bold text-white">
      ✓ ¡Día completo! Volver
    </Link>
  );
}

function ListeningRunner({ exam, route, isDailyMode, onBack, onSubmitScore }: {
  exam: ListeningSkillExam;
  route: string;
  isDailyMode: boolean;
  onBack: () => void;
  onSubmitScore: (score: number, passed: boolean) => void;
}) {
  const { state } = useProgress();
  const initialDraft = useMemo(() => getExamDraft(exam.id), [exam.id]);
  const [answers, setAnswers] = useState<Record<string, number>>(() => initialDraft?.answers ?? {});
  const [restored, setRestored] = useState(() => Boolean(initialDraft?.answers && Object.keys(initialDraft.answers).length > 0));
  const [submitted, setSubmitted] = useState(false);
  const [showScript, setShowScript] = useState(false);

  useEffect(() => {
    if (submitted || Object.keys(answers).length === 0) return;
    saveExamDraft({ examId: exam.id, skill: 'listening', route, labelEs: `Listening: ${exam.titleEs}`, answers, updatedAt: Date.now() });
  }, [answers, submitted, exam.id, exam.titleEs, route]);

  const allAnswered = exam.questions.every((q) => typeof answers[q.id] === 'number');
  const correctCount = exam.questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const score = Math.round((correctCount / exam.questions.length) * 100);
  const passed = score >= 67;

  const submit = () => {
    clearExamDraft(exam.id);
    setRestored(false);
    setSubmitted(true);
    setShowScript(true);
    onSubmitScore(score, passed);
    if (passed) playFanfare(state.settings.soundEffects !== false);
  };

  const reset = () => {
    clearExamDraft(exam.id);
    setRestored(false);
    setAnswers({});
    setSubmitted(false);
    setShowScript(false);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-4 py-1.5 text-xs font-semibold text-[#5B6470] cursor-pointer">
        <ArrowLeft size={14} /> Lista Listening
      </button>
      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-6 space-y-4">
        {restored && !submitted && (
          <div className="flex items-center justify-between rounded-2xl border border-[#F2E0BC] bg-[#FDF5E6] px-4 py-2 text-xs font-bold text-[#7D5310]">
            <span>💾 Borrador de respuestas restaurado</span>
            <button type="button" onClick={reset} className="underline cursor-pointer">Limpiar</button>
          </div>
        )}
        <div>
          <span className="rounded-full bg-[#EBF0F7] px-2.5 py-0.5 text-xs font-extrabold text-[#3B527B]">{exam.level} · Listening</span>
          <h2 className="mt-2 text-xl font-extrabold">{exam.titleEs} <span className="hanzi-font text-[#5B6470] text-base">· {exam.titleZh}</span></h2>
          <p className="text-xs text-[#5B6470]">{exam.scenarioEs}</p>
        </div>

        <div className="rounded-2xl border border-[#C9D7EB] bg-[#F4F7FC] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold text-[#2A3F63]">Audio nativo zh-CN (normal o 0.7x)</p>
            <p className="text-[11px] text-[#5B6470]">Transcripción oculta hasta entregar para simular examen real.</p>
          </div>
          <SpeakButton text={exam.audioScriptHanzi} showSlow label="Reproducir audio" />
        </div>

        {(submitted || showScript) ? (
          <div className="rounded-2xl border border-[#E8E1D5] bg-[#FAF8F4] p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold">Transcripción</span>
              {!submitted && (
                <button type="button" onClick={() => setShowScript(false)} className="inline-flex items-center gap-1 text-[11px] text-[#5B6470] cursor-pointer">
                  <EyeOff size={12} /> Ocultar
                </button>
              )}
            </div>
            <p className="hanzi-font text-base font-bold">{exam.audioScriptHanzi}</p>
            <p className="text-xs text-[#C83E37]">{exam.audioScriptPinyin}</p>
          </div>
        ) : (
          <button type="button" onClick={() => setShowScript(true)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B6470] cursor-pointer">
            <Eye size={13} /> Mostrar transcripción si te atascas
          </button>
        )}

        <div className="space-y-4">
          {exam.questions.map((q, qi) => {
            const picked = answers[q.id];
            return (
              <div key={q.id} className="rounded-2xl border border-[#E8E1D5] bg-[#FAF8F4] p-4 space-y-2.5">
                <p className="text-sm font-extrabold">{qi + 1}. {q.promptEs}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const sel = picked === oi;
                    let cls = 'border-[#E8E1D5] bg-white hover:border-[#3B527B]';
                    if (submitted) {
                      if (oi === q.correctIndex) cls = 'border-[#1F7A63] bg-[#E6F4F0] text-[#1F7A63]';
                      else if (sel) cls = 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28]';
                      else cls = 'border-[#E8E1D5] bg-white/60 text-[#8A929E]';
                    } else if (sel) cls = 'border-[#3B527B] bg-[#EBF0F7] text-[#2A3F63] ring-1 ring-[#3B527B]';
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: oi }))}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm font-semibold cursor-pointer ${cls}`}
                      >
                        <span>{opt}</span>
                        {submitted && oi === q.correctIndex && <CheckCircle2 size={14} className="text-[#1F7A63]" />}
                        {submitted && sel && oi !== q.correctIndex && <XCircle size={14} className="text-[#C83E37]" />}
                      </button>
                    );
                  })}
                </div>
                {submitted && <p className="text-xs text-[#5B6470]">{q.explanationEs}</p>}
              </div>
            );
          })}
        </div>

        {!submitted ? (
          <div className="flex justify-end">
            <button type="button" disabled={!allAnswered} onClick={submit} className="h-11 rounded-full bg-[#3B527B] px-6 text-sm font-bold text-white disabled:opacity-40 cursor-pointer">
              Entregar y corregir
            </button>
          </div>
        ) : (
          <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${passed ? 'border-[#C6E4D4] bg-[#E6F4F0] text-[#1F7A63]' : 'border-[#F2C6BF] bg-[#FCECE9] text-[#9F2E28]'}`}>
            <div>
              <p className="text-base font-extrabold">{passed ? '¡Listening aprobado!' : 'Escucha otra vez'} · {score}% ({correctCount}/3)</p>
              <p className="text-xs">{passed ? '+40 XP' : '+15 XP'} · Registrado en tu Plan de Hoy</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={reset} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-current/25 bg-white px-4 text-xs font-bold cursor-pointer">
                <RotateCcw size={13} /> Repetir
              </button>
              <DailyAfterSubmitAction isDailyMode={isDailyMode} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ReadingRunner({ exam, route, isDailyMode, onBack, onSubmitScore }: {
  exam: ReadingSkillExam;
  route: string;
  isDailyMode: boolean;
  onBack: () => void;
  onSubmitScore: (score: number, passed: boolean) => void;
}) {
  const { state } = useProgress();
  const initialDraft = useMemo(() => getExamDraft(exam.id), [exam.id]);
  const [answers, setAnswers] = useState<Record<string, number>>(() => initialDraft?.answers ?? {});
  const [restored, setRestored] = useState(() => Boolean(initialDraft?.answers && Object.keys(initialDraft.answers).length > 0));
  const [showPinyin, setShowPinyin] = useState(state.settings.showPinyin);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (submitted || Object.keys(answers).length === 0) return;
    saveExamDraft({ examId: exam.id, skill: 'reading', route, labelEs: `Reading: ${exam.titleEs}`, answers, updatedAt: Date.now() });
  }, [answers, submitted, exam.id, exam.titleEs, route]);

  const allAnswered = exam.questions.every((q) => typeof answers[q.id] === 'number');
  const correctCount = exam.questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const score = Math.round((correctCount / exam.questions.length) * 100);
  const passed = score >= 67;

  const submit = () => {
    clearExamDraft(exam.id);
    setRestored(false);
    setSubmitted(true);
    onSubmitScore(score, passed);
    if (passed) playFanfare(state.settings.soundEffects !== false);
  };

  const reset = () => {
    clearExamDraft(exam.id);
    setRestored(false);
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-4 py-1.5 text-xs font-semibold text-[#5B6470] cursor-pointer">
        <ArrowLeft size={14} /> Lista Reading
      </button>
      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-6 space-y-4">
        {restored && !submitted && (
          <div className="flex items-center justify-between rounded-2xl border border-[#F2E0BC] bg-[#FDF5E6] px-4 py-2 text-xs font-bold text-[#7D5310]">
            <span>💾 Borrador de lectura restaurado</span>
            <button type="button" onClick={reset} className="underline cursor-pointer">Limpiar</button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="rounded-full bg-[#E8F3F7] px-2.5 py-0.5 text-xs font-extrabold text-[#1E607A]">{exam.level} · {exam.genreEs}</span>
            <h2 className="mt-1 text-xl font-extrabold">{exam.titleEs}</h2>
          </div>
          <button type="button" onClick={() => setShowPinyin((p) => !p)} className="rounded-full border border-[#E8E1D5] bg-[#FAF8F4] px-3 py-1.5 text-xs font-bold cursor-pointer">
            {showPinyin ? 'Ocultar Pinyin' : 'Mostrar Pinyin'}
          </button>
        </div>

        <div className="rounded-2xl border border-[#C9E0E8] bg-[#F4FAFC] p-5 space-y-2">
          <p className="hanzi-font text-lg sm:text-xl leading-relaxed font-bold text-[#1E242B]">{exam.passageHanzi}</p>
          {showPinyin && <p className="text-xs sm:text-sm text-[#1E607A]">{exam.passagePinyin}</p>}
        </div>

        <div className="space-y-4">
          {exam.questions.map((q, qi) => {
            const picked = answers[q.id];
            return (
              <div key={q.id} className="rounded-2xl border border-[#E8E1D5] bg-[#FAF8F4] p-4 space-y-2.5">
                <p className="text-sm font-extrabold">{qi + 1}. {q.promptEs}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const sel = picked === oi;
                    let cls = 'border-[#E8E1D5] bg-white hover:border-[#1E607A]';
                    if (submitted) {
                      if (oi === q.correctIndex) cls = 'border-[#1F7A63] bg-[#E6F4F0] text-[#1F7A63]';
                      else if (sel) cls = 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28]';
                      else cls = 'border-[#E8E1D5] bg-white/60 text-[#8A929E]';
                    } else if (sel) cls = 'border-[#1E607A] bg-[#E8F3F7] text-[#1E607A] ring-1 ring-[#1E607A]';
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: oi }))}
                        className={`rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm font-semibold cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {submitted && <p className="text-xs text-[#5B6470]">{q.explanationEs}</p>}
              </div>
            );
          })}
        </div>

        {!submitted ? (
          <div className="flex justify-end">
            <button type="button" disabled={!allAnswered} onClick={submit} className="h-11 rounded-full bg-[#1E607A] px-6 text-sm font-bold text-white disabled:opacity-40 cursor-pointer">
              Entregar lectura
            </button>
          </div>
        ) : (
          <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${passed ? 'border-[#C6E4D4] bg-[#E6F4F0] text-[#1F7A63]' : 'border-[#F2C6BF] bg-[#FCECE9] text-[#9F2E28]'}`}>
            <div>
              <p className="text-base font-extrabold">{passed ? '¡Reading aprobado!' : 'Repasa las palabras clave'} · {score}%</p>
              <p className="text-xs">{passed ? '+40 XP' : '+15 XP'} · Registrado en tu Plan de Hoy</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={reset} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-current/25 bg-white px-4 text-xs font-bold cursor-pointer">
                <RotateCcw size={13} /> Repetir
              </button>
              <DailyAfterSubmitAction isDailyMode={isDailyMode} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SpeakingRunner({ exam, route, isDailyMode, onBack, onSubmitScore }: {
  exam: SpeakingSkillExam;
  route: string;
  isDailyMode: boolean;
  onBack: () => void;
  onSubmitScore: (score: number, passed: boolean) => void;
}) {
  const { state } = useProgress();
  const initialDraft = useMemo(() => getExamDraft(exam.id), [exam.id]);
  const [results, setResults] = useState<Record<string, boolean>>(() => initialDraft?.speakingResults ?? {});
  const [restored, setRestored] = useState(() => Boolean(initialDraft?.speakingResults && Object.keys(initialDraft.speakingResults).length > 0));
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (submitted || Object.keys(results).length === 0) return;
    saveExamDraft({ examId: exam.id, skill: 'speaking', route, labelEs: `Speaking: ${exam.titleEs}`, speakingResults: results, updatedAt: Date.now() });
  }, [results, submitted, exam.id, exam.titleEs, route]);

  const doneCount = exam.tasks.filter((t) => t.id in results).length;
  const passCount = exam.tasks.filter((t) => results[t.id]).length;
  const score = Math.round((passCount / exam.tasks.length) * 100);
  const passed = passCount >= 2;

  const submit = () => {
    clearExamDraft(exam.id);
    setRestored(false);
    setSubmitted(true);
    onSubmitScore(score, passed);
    if (passed) playFanfare(state.settings.soundEffects !== false);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-4 py-1.5 text-xs font-semibold text-[#5B6470] cursor-pointer">
        <ArrowLeft size={14} /> Lista Speaking
      </button>
      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-6 space-y-4">
        {restored && !submitted && (
          <div className="rounded-2xl border border-[#F2E0BC] bg-[#FDF5E6] px-4 py-2 text-xs font-bold text-[#7D5310]">
            💾 Progreso de speaking restaurado ({doneCount}/3)
          </div>
        )}
        <div>
          <span className="rounded-full bg-[#E6F4F0] px-2.5 py-0.5 text-xs font-extrabold text-[#1F7A63]">{exam.level} · Speaking</span>
          <h2 className="mt-1 text-xl font-extrabold">{exam.titleEs}</h2>
          <p className="text-xs text-[#5B6470]">{exam.scenarioEs} (aprueba ≥ 2/3)</p>
        </div>

        <div className="space-y-4">
          {exam.tasks.map((task, idx) => (
            <div key={task.id} className="space-y-1.5">
              <p className="text-xs font-bold text-[#1E242B]">Tarea {idx + 1}: {task.promptEs}</p>
              <SpeakingWidget
                targetHanzi={task.targetHanzi}
                targetPinyin={task.targetPinyin}
                phoneticTipEs={task.phoneticTipEs}
                onResult={(ok) => setResults((p) => ({ ...p, [task.id]: Boolean(p[task.id] || ok) }))}
              />
            </div>
          ))}
        </div>

        {!submitted ? (
          <div className="flex justify-end">
            <button type="button" disabled={doneCount === 0} onClick={submit} className="h-11 rounded-full bg-[#1F7A63] px-6 text-sm font-bold text-white disabled:opacity-40 cursor-pointer">
              Guardar puntuación oral
            </button>
          </div>
        ) : (
          <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${passed ? 'border-[#C6E4D4] bg-[#E6F4F0] text-[#1F7A63]' : 'border-[#F2C6BF] bg-[#FCECE9] text-[#9F2E28]'}`}>
            <div>
              <p className="text-base font-extrabold">{passed ? '¡Speaking aprobado!' : 'Sigue practicando los tonos'} · {passCount}/3 ({score}%)</p>
              <p className="text-xs">{passed ? '+40 XP' : '+15 XP'} · Registrado en tu Plan de Hoy</p>
            </div>
            <DailyAfterSubmitAction isDailyMode={isDailyMode} />
          </div>
        )}
      </div>
    </div>
  );
}

function WritingRunner({ exam, route, isDailyMode, onBack, onSubmitScore }: {
  exam: WritingSkillExam;
  route: string;
  isDailyMode: boolean;
  onBack: () => void;
  onSubmitScore: (score: number, passed: boolean) => void;
}) {
  const { state } = useProgress();
  const initialDraft = useMemo(() => getExamDraft(exam.id), [exam.id]);
  const [text, setText] = useState(() => initialDraft?.writingText ?? '');
  const [checked, setChecked] = useState<Record<number, boolean>>(() => initialDraft?.writingChecked ?? {});
  const [restored, setRestored] = useState(() => Boolean(initialDraft?.writingText?.trim()));
  const [submitted, setSubmitted] = useState(false);
  const [insertMode, setInsertMode] = useState<'pinyin' | 'hanzi'>(() =>
    state.settings.scriptMode === 'hanzi' ? 'hanzi' : 'pinyin'
  );
  const [showTemplate, setShowTemplate] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (submitted) return;
    if (!text.trim() && !Object.values(checked).some(Boolean)) return;
    saveExamDraft({ examId: exam.id, skill: 'writing', route, labelEs: `Writing: ${exam.titleEs}`, writingText: text, writingChecked: checked, updatedAt: Date.now() });
  }, [text, checked, submitted, exam.id, exam.titleEs, route]);

  const { effectiveUnits, matchedHints } = useMemo(
    () => evaluateChineseWriting(text, exam.targetHints, exam.targetHintsPinyin),
    [text, exam.targetHints, exam.targetHintsPinyin]
  );
  const checkCount = Object.values(checked).filter(Boolean).length;
  const score = Math.min(
    100,
    Math.min(50, Math.round((effectiveUnits / exam.minChars) * 50)) +
      Math.round((matchedHints.length / exam.targetHints.length) * 30) +
      Math.round((checkCount / exam.checklistEs.length) * 20)
  );
  const passed = effectiveUnits >= exam.minChars && score >= 65;

  const appendBlock = (block: { hanzi: string; pinyin: string }) => {
    const token = insertMode === 'pinyin' ? block.pinyin : block.hanzi;
    setText((prev) => {
      if (!prev) return token;
      const needsSpace = insertMode === 'pinyin' && !prev.endsWith(' ');
      return needsSpace ? `${prev} ${token}` : `${prev}${token}`;
    });
  };

  const undoLastChunk = () => {
    setText((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed) return '';
      const lastSpace = trimmed.lastIndexOf(' ');
      if (lastSpace > 0) return trimmed.slice(0, lastSpace);
      const chars = Array.from(trimmed);
      return chars.slice(0, Math.max(0, chars.length - 2)).join('');
    });
  };

  const insertTone = (ch: string) => {
    const el = textareaRef.current;
    if (!el) return setText((p) => p + ch);
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    setText(text.slice(0, start) + ch + text.slice(end));
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    }, 0);
  };

  const submit = () => {
    clearExamDraft(exam.id);
    setRestored(false);
    setSubmitted(true);
    onSubmitScore(score, passed);
    if (passed) playFanfare(state.settings.soundEffects !== false);
  };

  const reset = () => {
    clearExamDraft(exam.id);
    setRestored(false);
    setText('');
    setChecked({});
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-4 py-1.5 text-xs font-semibold text-[#5B6470] cursor-pointer">
        <ArrowLeft size={14} /> Lista Writing
      </button>
      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-6 space-y-4">
        {restored && !submitted && (
          <div className="flex items-center justify-between rounded-2xl border border-[#F2E0BC] bg-[#FDF5E6] px-4 py-2 text-xs font-bold text-[#7D5310]">
            <span>💾 Borrador restaurado ({effectiveUnits} unidades)</span>
            <button type="button" onClick={reset} className="underline cursor-pointer">Limpiar</button>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#FDF5E6] px-2.5 py-0.5 text-xs font-extrabold text-[#9C6615]">{exam.level} · Writing opcional</span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${effectiveUnits >= exam.minChars ? 'bg-[#E6F4F0] text-[#1F7A63]' : 'bg-[#F3EEE5] text-[#5B6470]'}`}>
            {effectiveUnits} / {exam.minChars}+ palabras/car.
          </span>
        </div>
        <h2 className="text-xl font-extrabold">{exam.titleEs}</h2>
        <div className="rounded-2xl border border-[#F2E0BC] bg-[#FFFBF2] p-4 space-y-2">
          <p className="text-xs font-bold text-[#7D5310]">{exam.scenarioEs}</p>
          <p className="text-sm font-bold text-[#1E242B]">{exam.promptEs}</p>
          <button
            type="button"
            onClick={() => setShowTemplate((s) => !s)}
            className="text-xs font-bold text-[#9C6615] underline cursor-pointer"
          >
            {showTemplate ? 'Ocultar plantilla guiada' : 'Ver plantilla guiada'}
          </button>
          {showTemplate && (
            <p className="rounded-xl bg-white border border-[#F2E0BC] px-3 py-2 text-xs text-[#5C3D0C]">
              {exam.starterTemplateEs}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {exam.targetHints.map((h, i) => {
            const hit = matchedHints.includes(h);
            const py = exam.targetHintsPinyin[i];
            return (
              <span key={h} className={`rounded-full border px-2.5 py-1 text-xs font-bold ${hit ? 'border-[#1F7A63] bg-[#E6F4F0] text-[#1F7A63]' : 'border-[#E8E1D5] bg-[#FAF8F4] text-[#737C88]'}`}>
                {hit ? '✓ ' : ''}{py ? `${py} · ` : ''}<span className="hanzi-font">{h}</span>
              </span>
            );
          })}
        </div>

        {/* Clickable phrase builder (no Chinese keyboard needed) */}
        <div className="rounded-2xl border border-[#E8E1D5] bg-[#FAF8F4] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[#1E242B]">
              Constructor con fichas (sin teclado chino — pulsa para añadir)
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-[#E8E1D5] bg-white p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setInsertMode('pinyin')}
                  className={`rounded-full px-2.5 py-0.5 cursor-pointer ${insertMode === 'pinyin' ? 'bg-[#C83E37] text-white' : 'text-[#5B6470]'}`}
                >
                  Insertar Pinyin
                </button>
                <button
                  type="button"
                  onClick={() => setInsertMode('hanzi')}
                  className={`rounded-full px-2.5 py-0.5 cursor-pointer ${insertMode === 'hanzi' ? 'bg-[#1E242B] text-white' : 'text-[#5B6470]'}`}
                >
                  Insertar Hanzi
                </button>
              </div>
              <button
                type="button"
                disabled={!text}
                onClick={undoLastChunk}
                className="rounded-full border border-[#E8E1D5] bg-white px-2.5 py-1 text-[11px] font-bold text-[#5B6470] disabled:opacity-40 cursor-pointer"
              >
                Borrar último
              </button>
              <button
                type="button"
                disabled={!text}
                onClick={() => setText('')}
                className="rounded-full border border-[#E8E1D5] bg-white px-2.5 py-1 text-[11px] font-bold text-[#9F2E28] disabled:opacity-40 cursor-pointer"
              >
                Limpiar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {exam.wordBlocks.map((b, idx) => (
              <button
                key={`${b.hanzi}-${idx}`}
                type="button"
                disabled={submitted}
                onClick={() => appendBlock(b)}
                className="rounded-xl border border-[#E8E1D5] bg-white px-3 py-2 text-left transition hover:border-[#C83E37] hover:bg-[#FFF8F6] cursor-pointer disabled:opacity-50"
              >
                <span className="block text-xs font-extrabold text-[#C83E37]">{b.pinyin}</span>
                {insertMode === 'hanzi' && (
                  <span className="hanzi-font block text-sm font-bold text-[#1E242B]">{b.hanzi}</span>
                )}
                <span className="block text-[10px] text-[#737C88]">{b.es}</span>
              </button>
            ))}
          </div>
        </div>

        <PinyinToneBar onInsert={insertTone} />
        <textarea
          ref={textareaRef}
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Pulsa las fichas de arriba o escribe en pinyin simple sin tildes (ej. ni hao, wo jiao David)…"
          className="w-full rounded-2xl border border-[#E8E1D5] bg-[#FAF8F4] p-4 text-base outline-none focus:border-[#C83E37] focus:bg-white"
        />

        <div className="rounded-2xl border border-[#E8E1D5] bg-[#FAF8F4] p-4 space-y-2">
          <p className="text-xs font-extrabold">Checklist de autoevaluación</p>
          {exam.checklistEs.map((c, idx) => (
            <label key={idx} className="flex items-start gap-2 text-xs text-[#3D4652] cursor-pointer">
              <input type="checkbox" checked={Boolean(checked[idx])} onChange={() => setChecked((p) => ({ ...p, [idx]: !p[idx] }))} className="mt-0.5 accent-[#1F7A63]" />
              <span>{c}</span>
            </label>
          ))}
        </div>

        {!submitted ? (
          <div className="flex justify-end">
            <button type="button" disabled={effectiveUnits < 3} onClick={submit} className="h-11 rounded-full bg-[#D4942A] px-6 text-sm font-bold text-white disabled:opacity-40 cursor-pointer">
              Entregar y ver modelo
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${passed ? 'border-[#C6E4D4] bg-[#E6F4F0] text-[#1F7A63]' : 'border-[#F2E0BC] bg-[#FDF5E6] text-[#7D5310]'}`}>
              <div>
                <p className="text-base font-extrabold">{passed ? '¡Writing aprobado!' : 'Amplía un poco tu texto'} · {score}%</p>
                <p className="text-xs">{passed ? '+40 XP' : '+15 XP'} · Registrado en tu Plan de Hoy</p>
              </div>
              <DailyAfterSubmitAction isDailyMode={isDailyMode} />
            </div>
            <div className="rounded-2xl border border-[#C6E4D4] bg-[#F5FBF8] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#1F7A63]">Respuesta modelo</span>
                <SpeakButton text={exam.sampleAnswerHanzi} showSlow size="sm" label="Escuchar" />
              </div>
              <p className="hanzi-font text-base font-bold text-[#1E242B]">{exam.sampleAnswerHanzi}</p>
              <p className="text-xs text-[#C83E37]">{exam.sampleAnswerPinyin}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ExamHubPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { state, submitSkillExam } = useProgress();

  const parseTab = (s: string | null): HubTab =>
    s === 'full' || s === 'listening' || s === 'speaking' || s === 'writing' || s === 'reading' ? s : 'full';
  const parseLevel = (lv: string | null): LevelFilter =>
    lv === 'HSK0' || lv === 'HSK1' || lv === 'HSK2' || lv === 'HSK3' ? lv : 'ALL';

  const [tab, setTab] = useState<HubTab>(() => parseTab(searchParams.get('skill')));
  const [levelFilter, setLevelFilter] = useState<LevelFilter>(() => parseLevel(searchParams.get('level')));
  const [activeExamId, setActiveExamId] = useState<string | null>(() => searchParams.get('exam'));
  const isDailyMode = searchParams.get('daily') === '1';

  useEffect(() => {
    setTab(parseTab(searchParams.get('skill')));
    const lv = searchParams.get('level');
    if (lv === 'HSK0' || lv === 'HSK1' || lv === 'HSK2' || lv === 'HSK3') setLevelFilter(lv);
    setActiveExamId(searchParams.get('exam'));
  }, [searchParams]);

  const openExam = (id: string) => {
    setActiveExamId(id);
    const params = new URLSearchParams(searchParams);
    params.set('exam', id);
    setSearchParams(params, { replace: true });
  };
  const closeExam = () => {
    setActiveExamId(null);
    const params = new URLSearchParams(searchParams);
    params.delete('exam');
    setSearchParams(params, { replace: true });
  };
  const changeTab = (next: HubTab) => {
    setTab(next);
    setActiveExamId(null);
    const params = new URLSearchParams(searchParams);
    params.set('skill', next);
    params.delete('exam');
    setSearchParams(params, { replace: true });
  };
  const changeLevel = (next: LevelFilter) => {
    setLevelFilter(next);
    setActiveExamId(null);
    const params = new URLSearchParams(searchParams);
    if (next === 'ALL') params.delete('level');
    else params.set('level', next);
    params.delete('exam');
    setSearchParams(params, { replace: true });
  };

  const skillResults = state.skillExamResults ?? {};
  const passedCount = Object.values(skillResults).filter((r) => r.passed).length;

  if (activeExamId) {
    const route = `/exams?skill=${tab}${levelFilter === 'ALL' ? '' : `&level=${levelFilter}`}&exam=${activeExamId}${isDailyMode ? '&daily=1' : ''}`;
    if (tab === 'listening') {
      const ex = LISTENING_EXAMS.find((e) => e.id === activeExamId);
      if (ex) return <ListeningRunner key={ex.id} exam={ex} route={route} isDailyMode={isDailyMode} onBack={closeExam} onSubmitScore={(score, passed) => submitSkillExam({ examId: ex.id, skill: 'listening', level: ex.level, score, passed })} />;
    }
    if (tab === 'reading') {
      const ex = READING_EXAMS.find((e) => e.id === activeExamId);
      if (ex) return <ReadingRunner key={ex.id} exam={ex} route={route} isDailyMode={isDailyMode} onBack={closeExam} onSubmitScore={(score, passed) => submitSkillExam({ examId: ex.id, skill: 'reading', level: ex.level, score, passed })} />;
    }
    if (tab === 'speaking') {
      const ex = SPEAKING_EXAMS.find((e) => e.id === activeExamId);
      if (ex) return <SpeakingRunner key={ex.id} exam={ex} route={route} isDailyMode={isDailyMode} onBack={closeExam} onSubmitScore={(score, passed) => submitSkillExam({ examId: ex.id, skill: 'speaking', level: ex.level, score, passed })} />;
    }
    if (tab === 'writing') {
      const ex = WRITING_EXAMS.find((e) => e.id === activeExamId);
      if (ex) return <WritingRunner key={ex.id} exam={ex} route={route} isDailyMode={isDailyMode} onBack={closeExam} onSubmitScore={(score, passed) => submitSkillExam({ examId: ex.id, skill: 'writing', level: ex.level, score, passed })} />;
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-3xl border border-[#E8E1D5] bg-gradient-to-br from-white via-[#FFF9F2] to-[#EBF0F7]/70 p-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCECE9] px-3 py-1 text-xs font-bold text-[#9F2E28]">
            <Sparkles size={13} /> Centro de Exámenes · 36 pruebas HSK
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Exámenes por habilidad y simulacros HSK</h1>
          <p className="text-sm text-[#5B6470]">4 simulacros HSK completos + 32 pruebas de Listening, Speaking, Writing y Reading (autoguardado incluido).</p>
        </div>
        <div className="rounded-2xl border border-[#E8E1D5] bg-white px-4 py-3 text-center">
          <div className="text-2xl font-extrabold text-[#1F7A63]">{passedCount}/32</div>
          <div className="text-[11px] font-semibold text-[#5B6470]">Aprobados</div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {TABS.map(({ id, label, count, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => changeTab(id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer ${
              tab === id ? 'border-[#1E242B] bg-[#1E242B] text-white' : 'border-[#E8E1D5] bg-white text-[#5B6470]'
            }`}
          >
            <Icon size={14} /> {label}
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === id ? 'bg-white/20' : 'bg-[#F3EEE5]'}`}>{count}</span>
          </button>
        ))}
      </div>

      {tab !== 'full' && (
        <div className="flex flex-wrap gap-2">
          {LEVELS.map((lv) => (
            <button key={lv} type="button" onClick={() => changeLevel(lv)} className={`rounded-full border px-3.5 py-1 text-xs font-bold cursor-pointer ${levelFilter === lv ? 'border-[#C83E37] bg-[#C83E37] text-white' : 'border-[#E8E1D5] bg-white text-[#5B6470]'}`}>
              {lv === 'ALL' ? 'Todos' : lv}
            </button>
          ))}
        </div>
      )}

      {tab === 'full' && (
        <div className="grid gap-4 md:grid-cols-2">
          {LEVEL_EXAMS.map((exam) => {
            const rec = state.examResults[exam.level];
            return (
              <Link key={exam.level} to={`/exam/${exam.level}`} className="rounded-3xl border border-[#E8E1D5] bg-white p-5 flex flex-col justify-between gap-4 hover:border-[#C83E37]">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#FCECE9] px-3 py-0.5 text-xs font-extrabold text-[#9F2E28]">{exam.level}</span>
                    {rec && <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${rec.passed ? 'bg-[#E6F4F0] text-[#1F7A63]' : 'bg-[#FDF5E6] text-[#9C6615]'}`}>{rec.passed ? `✓ ${rec.bestScore}%` : `Mejor ${rec.bestScore}%`}</span>}
                  </div>
                  <h2 className="text-lg font-extrabold">{exam.titleEs}</h2>
                  <p className="hanzi-font text-xs font-semibold text-[#5B6470]">{exam.titleZh}</p>
                  <p className="text-xs text-[#6E7782]">{exam.descriptionEs}</p>
                </div>
                <span className="text-xs font-bold text-[#C83E37] inline-flex items-center gap-1">Abrir examen <ArrowRight size={14} /></span>
              </Link>
            );
          })}
        </div>
      )}

      {tab === 'listening' && (
        <div className="grid gap-3 md:grid-cols-2">
          {LISTENING_EXAMS.filter((e) => levelFilter === 'ALL' || e.level === levelFilter).map((ex) => {
            const rec = skillResults[ex.id];
            return (
              <button key={ex.id} type="button" onClick={() => openExam(ex.id)} className="rounded-2xl border border-[#E8E1D5] bg-white p-4 text-left hover:border-[#3B527B] cursor-pointer space-y-1.5">
                <div className="flex justify-between">
                  <span className="rounded-full bg-[#EBF0F7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#3B527B]">{ex.level} · Listening</span>
                  {rec && <span className="text-[11px] font-bold text-[#1F7A63]">{rec.passed ? `✓ ${rec.bestScore}%` : `${rec.bestScore}%`}</span>}
                </div>
                <h3 className="text-base font-extrabold">{ex.titleEs}</h3>
                <p className="text-xs text-[#5B6470]">{ex.scenarioEs}</p>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'speaking' && (
        <div className="grid gap-3 md:grid-cols-2">
          {SPEAKING_EXAMS.filter((e) => levelFilter === 'ALL' || e.level === levelFilter).map((ex) => {
            const rec = skillResults[ex.id];
            return (
              <button key={ex.id} type="button" onClick={() => openExam(ex.id)} className="rounded-2xl border border-[#E8E1D5] bg-white p-4 text-left hover:border-[#1F7A63] cursor-pointer space-y-1.5">
                <div className="flex justify-between">
                  <span className="rounded-full bg-[#E6F4F0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1F7A63]">{ex.level} · Speaking</span>
                  {rec && <span className="text-[11px] font-bold text-[#1F7A63]">{rec.passed ? `✓ ${rec.bestScore}%` : `${rec.bestScore}%`}</span>}
                </div>
                <h3 className="text-base font-extrabold">{ex.titleEs}</h3>
                <p className="text-xs text-[#5B6470]">{ex.scenarioEs}</p>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'writing' && (
        <div className="grid gap-3 md:grid-cols-2">
          {WRITING_EXAMS.filter((e) => levelFilter === 'ALL' || e.level === levelFilter).map((ex) => {
            const rec = skillResults[ex.id];
            return (
              <button key={ex.id} type="button" onClick={() => openExam(ex.id)} className="rounded-2xl border border-[#E8E1D5] bg-white p-4 text-left hover:border-[#D4942A] cursor-pointer space-y-1.5">
                <div className="flex justify-between">
                  <span className="rounded-full bg-[#FDF5E6] px-2.5 py-0.5 text-[11px] font-extrabold text-[#9C6615]">{ex.level} · Writing</span>
                  {rec && <span className="text-[11px] font-bold text-[#1F7A63]">{rec.passed ? `✓ ${rec.bestScore}%` : `${rec.bestScore}%`}</span>}
                </div>
                <h3 className="text-base font-extrabold">{ex.titleEs}</h3>
                <p className="text-xs text-[#5B6470]">{ex.scenarioEs}</p>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'reading' && (
        <div className="grid gap-3 md:grid-cols-2">
          {READING_EXAMS.filter((e) => levelFilter === 'ALL' || e.level === levelFilter).map((ex) => {
            const rec = skillResults[ex.id];
            return (
              <button key={ex.id} type="button" onClick={() => openExam(ex.id)} className="rounded-2xl border border-[#E8E1D5] bg-white p-4 text-left hover:border-[#1E607A] cursor-pointer space-y-1.5">
                <div className="flex justify-between">
                  <span className="rounded-full bg-[#E8F3F7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1E607A]">{ex.level} · Reading</span>
                  {rec && <span className="text-[11px] font-bold text-[#1F7A63]">{rec.passed ? `✓ ${rec.bestScore}%` : `${rec.bestScore}%`}</span>}
                </div>
                <h3 className="text-base font-extrabold">{ex.titleEs}</h3>
                <p className="text-xs text-[#5B6470]">{ex.genreEs}</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

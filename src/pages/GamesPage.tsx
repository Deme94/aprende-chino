import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Gamepad2,
  Headphones,
  Heart,
  RotateCcw,
  SearchCheck,
  Target,
  Trophy,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { ALL_LESSONS } from '../data/curriculum';
import { ALL_VOCAB_BANK_ITEMS } from '../data/vocabBank';
import { ERROR_DETECTIVE_ITEMS } from '../data/errorDetective';
import type { HskLevel, ProgressState, ScriptDisplayMode } from '../types/curriculum';
import { SpeakButton } from '../components/SpeakButton';
import { speakChinese } from '../utils/speech';
import { resolveHanziPinyin } from '../utils/pinyinLookup';
import { deterministicShuffle } from '../utils/textMatch';
import { playComboChime, playCorrectChime, playFanfare, playWrongThud } from '../utils/sfx';
import { useProgress } from '../context/ProgressContext';
import { buildDailyPlan } from '../utils/dailyPlan';

type GameId = 'match' | 'ear' | 'cloze' | 'detective';

interface SimpleWord {
  id: string;
  hanzi: string;
  pinyin: string;
  es: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleEs: string;
  level: HskLevel;
}

function getAllWords(level: HskLevel | 'ALL'): SimpleWord[] {
  const fromLessons = ALL_LESSONS.flatMap((l) =>
    l.vocab.map((v) => ({
      id: v.id,
      hanzi: v.hanzi,
      pinyin: v.pinyin,
      es: v.es,
      exampleHanzi: v.exampleHanzi,
      examplePinyin: v.examplePinyin,
      exampleEs: v.exampleEs,
      level: l.level,
    }))
  );
  const fromBank = ALL_VOCAB_BANK_ITEMS.map((b) => ({
    id: b.id,
    hanzi: b.hanzi,
    pinyin: b.pinyin,
    es: b.es,
    exampleHanzi: b.exampleHanzi,
    examplePinyin: b.examplePinyin,
    exampleEs: b.exampleEs,
    level: b.level,
  }));
  const seen = new Set<string>();
  const out: SimpleWord[] = [];
  for (const w of [...fromLessons, ...fromBank]) {
    if (level !== 'ALL' && w.level !== level) continue;
    if (!w.hanzi || seen.has(w.hanzi)) continue;
    seen.add(w.hanzi);
    out.push(w);
  }
  return out;
}

function getStudiedWords(level: HskLevel | 'ALL', state: ProgressState): SimpleWord[] {
  const srsLessonIds = new Set(Object.values(state.srsCards).map((c) => c.lessonId));
  const candidateLessons = ALL_LESSONS.filter((l) => level === 'ALL' || l.level === level);
  const studiedLessons = candidateLessons.filter(
    (l) => Boolean(state.completedLessons[l.id]) || srsLessonIds.has(l.id)
  );
  const source = studiedLessons.length > 0 ? studiedLessons : candidateLessons.slice(0, 1);

  const seen = new Set<string>();
  const out: SimpleWord[] = [];
  const pushFromLesson = (lessonList: typeof ALL_LESSONS) => {
    for (const l of lessonList) {
      for (const v of l.vocab) {
        if (!v.hanzi || seen.has(v.hanzi)) continue;
        seen.add(v.hanzi);
        out.push({
          id: v.id,
          hanzi: v.hanzi,
          pinyin: v.pinyin,
          es: v.es,
          exampleHanzi: v.exampleHanzi,
          examplePinyin: v.examplePinyin,
          exampleEs: v.exampleEs,
          level: l.level,
        });
      }
    }
  };

  pushFromLesson(source);
  if (out.length < 6) {
    pushFromLesson(candidateLessons.slice(0, 2));
  }
  return out;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function GamesPage() {
  const { state, submitGameScore } = useProgress();
  const [searchParams] = useSearchParams();
  const sfx = state.settings.soundEffects !== false;
  const isDailyMode = searchParams.get('daily') === '1';
  const dailyPlan = useMemo(() => (isDailyMode ? buildDailyPlan(state) : null), [isDailyMode, state]);

  const parseLv = (v: string | null): HskLevel | 'ALL' =>
    v === 'HSK0' || v === 'HSK1' || v === 'HSK2' || v === 'HSK3' || v === 'ALL' ? v : 'ALL';
  const parseGame = (v: string | null): GameId =>
    v === 'match' || v === 'ear' || v === 'cloze' || v === 'detective' ? v : 'match';

  const [level, setLevel] = useState<HskLevel | 'ALL'>(() => parseLv(searchParams.get('level')));
  const [game, setGame] = useState<GameId>(() => parseGame(searchParams.get('game')));
  const [onlyStudied, setOnlyStudied] = useState(true);
  const scriptMode: ScriptDisplayMode =
    state.settings.scriptMode ?? (state.settings.showPinyin ? 'both' : 'hanzi');

  useEffect(() => {
    const lv = searchParams.get('level');
    if (lv) setLevel(parseLv(lv));
    const g = searchParams.get('game');
    if (g) setGame(parseGame(g));
  }, [searchParams]);

  const pool = useMemo(
    () => (onlyStudied ? getStudiedWords(level, state) : getAllWords(level)),
    [level, onlyStudied, state.completedLessons, state.srsCards]
  );
  const wordByHanzi = useMemo(() => {
    const m = new Map<string, SimpleWord>();
    for (const w of getAllWords('ALL')) m.set(w.hanzi, w);
    return m;
  }, []);
  const getBest = (id: GameId) => state.gameHighScores?.[`${id}-${level}`] ?? 0;

  // Match Madness
  const [mRun, setMRun] = useState(false);
  const [mOver, setMOver] = useState(false);
  const [mTime, setMTime] = useState(60);
  const [mScore, setMScore] = useState(0);
  const [mCombo, setMCombo] = useState(0);
  const [leftSlots, setLeftSlots] = useState<SimpleWord[]>([]);
  const [rightSlots, setRightSlots] = useState<SimpleWord[]>([]);
  const [selLeft, setSelLeft] = useState<string | null>(null);
  const mIdx = useRef(0);
  const mPool = useRef<SimpleWord[]>([]);

  useEffect(() => {
    if (!mRun) return;
    const t = window.setInterval(() => {
      setMTime((p) => {
        if (p <= 1) {
          setMRun(false);
          setMOver(true);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [mRun]);

  useEffect(() => {
    if (mOver && mScore > 0) {
      playFanfare(sfx);
      submitGameScore(`match-${level}`, mScore, Math.min(50, Math.max(10, Math.round(mScore / 8))));
    }
  }, [mOver]); // eslint-disable-line react-hooks/exhaustive-deps

  const startMatch = () => {
    const sh = shuffle(pool);
    mPool.current = sh;
    const first = sh.slice(0, 5);
    mIdx.current = 5;
    setLeftSlots(first);
    setRightSlots(shuffle(first));
    setMScore(0);
    setMCombo(0);
    setMTime(60);
    setSelLeft(null);
    setMOver(false);
    setMRun(true);
  };

  const clickRight = (w: SimpleWord) => {
    if (!selLeft || !mRun) return;
    if (selLeft === w.id) {
      const nc = mCombo + 1;
      setMCombo(nc);
      setMScore((s) => s + 10 * Math.min(4, 1 + Math.floor(nc / 4)));
      if (nc >= 3) playComboChime(nc, sfx);
      else playCorrectChime(sfx);
      const rep = mPool.current[mIdx.current % mPool.current.length];
      mIdx.current += 1;
      setLeftSlots((p) => p.map((x) => (x.id === w.id ? rep : x)));
      setRightSlots((p) => shuffle(p.map((x) => (x.id === w.id ? rep : x))));
      setSelLeft(null);
    } else {
      setMCombo(0);
      playWrongThud(sfx);
      setSelLeft(null);
    }
  };

  // Ear Rush
  const [eRun, setERun] = useState(false);
  const [eOver, setEOver] = useState(false);
  const [eLives, setELives] = useState(3);
  const [eScore, setEScore] = useState(0);
  const [eCur, setECur] = useState<{ target: SimpleWord; options: SimpleWord[] } | null>(null);
  const [ePick, setEPick] = useState<string | null>(null);

  const nextEar = () => {
    const sh = shuffle(pool);
    const target = sh[0];
    const dist = sh.slice(1).filter((w) => w.es !== target.es).slice(0, 5);
    setECur({ target, options: shuffle([target, ...dist]) });
    setEPick(null);
    speakChinese(target.hanzi);
  };

  const startEar = () => {
    setELives(3);
    setEScore(0);
    setEOver(false);
    setERun(true);
    nextEar();
  };

  const pickEar = (opt: SimpleWord) => {
    if (!eCur || ePick) return;
    setEPick(opt.id);
    if (opt.id === eCur.target.id) {
      playCorrectChime(sfx);
      setEScore((s) => s + 15);
      setTimeout(nextEar, 650);
    } else {
      playWrongThud(sfx);
      const nl = eLives - 1;
      setELives(nl);
      if (nl <= 0) {
        setTimeout(() => {
          setERun(false);
          setEOver(true);
          playFanfare(sfx);
          submitGameScore(`ear-${level}`, eScore, Math.max(10, Math.round(eScore / 5)));
        }, 800);
      } else setTimeout(nextEar, 950);
    }
  };

  // Cloze 6-choice
  const clozePool = useMemo(() => pool.filter((w) => w.exampleHanzi.includes(w.hanzi)), [pool]);
  const [cRun, setCRun] = useState(false);
  const [cOver, setCOver] = useState(false);
  const [cScore, setCScore] = useState(0);
  const [cCount, setCCount] = useState(0);
  const [cItem, setCItem] = useState<{ word: SimpleWord; blanked: string; options: string[] } | null>(null);
  const [cPick, setCPick] = useState<string | null>(null);

  const loadCloze = () => {
    const src = clozePool.length >= 6 ? clozePool : pool;
    const sh = shuffle(src);
    const word = sh[0];
    const dist = pool.filter((w) => w.hanzi !== word.hanzi).slice(0, 5).map((w) => w.hanzi);
    setCItem({
      word,
      blanked: word.exampleHanzi.includes(word.hanzi) ? word.exampleHanzi.replace(word.hanzi, '___') : `___（${word.es}）`,
      options: deterministicShuffle([word.hanzi, ...dist], `${word.id}-${Date.now()}`),
    });
    setCPick(null);
  };

  const startCloze = () => {
    setCScore(0);
    setCCount(0);
    setCOver(false);
    setCRun(true);
    loadCloze();
  };

  // Error Detective
  const detPool = useMemo(() => {
    const base = level === 'ALL' ? ERROR_DETECTIVE_ITEMS : ERROR_DETECTIVE_ITEMS.filter((i) => i.level === level);
    return base.length > 0 ? base : ERROR_DETECTIVE_ITEMS;
  }, [level]);
  const [dOrder, setDOrder] = useState(() => shuffle(detPool));
  const [dIdx, setDIdx] = useState(0);
  const [dStep, setDStep] = useState<'find' | 'fix' | 'done'>('find');
  const [dScore, setDScore] = useState(0);
  const [dDone, setDDone] = useState(false);
  const [dPick, setDPick] = useState<number | null>(null);

  useEffect(() => {
    setDOrder(shuffle(detPool));
    setDIdx(0);
    setDStep('find');
    setDScore(0);
    setDDone(false);
    setDPick(null);
  }, [detPool]);

  const curDet = dOrder[dIdx % dOrder.length];
  const detOpts = useMemo(
    () => (curDet ? deterministicShuffle(curDet.options.map((text, origIdx) => ({ text, origIdx })), curDet.id) : []),
    [curDet]
  );

  const meta: { id: GameId; title: string; sub: string; icon: typeof Zap; color: string; bg: string }[] = [
    { id: 'match', title: 'Match Madness (60s)', sub: 'Empareja rápido', icon: Zap, color: '#C83E37', bg: '#FCECE9' },
    { id: 'ear', title: 'Oído Rápido', sub: '6 opciones · 3 vidas', icon: Headphones, color: '#1F7A63', bg: '#E6F4F0' },
    { id: 'cloze', title: 'Cloze 6 opciones', sub: 'Contexto real', icon: Target, color: '#3B527B', bg: '#EBF0F7' },
    { id: 'detective', title: 'Caza-Errores', sub: 'Fallos de españoles', icon: SearchCheck, color: '#D4942A', bg: '#FDF5E6' },
  ];

  const nextDailyBtn = isDailyMode && dailyPlan?.nextTask ? (
    <Link to={dailyPlan.nextTask.to} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1F7A63] px-6 text-sm font-extrabold text-white">
      Siguiente reto: {dailyPlan.nextTask.shortLabelEs} <ArrowRight size={15} />
    </Link>
  ) : null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCECE9] px-3 py-1 text-xs font-bold text-[#9F2E28]">
          <Gamepad2 size={14} /> Arcade Chino · Práctica activa
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Juega para fijar tonos, caracteres y gramática</h1>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'HSK0', 'HSK1', 'HSK2', 'HSK3'] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => {
                setLevel(lv);
                setMRun(false); setMOver(false); setERun(false); setEOver(false); setCRun(false); setCOver(false);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-extrabold cursor-pointer ${level === lv ? 'bg-[#1E242B] text-white' : 'border border-[#E8E1D5] bg-white text-[#5B6470]'}`}
            >
              {lv === 'ALL' ? 'Todos' : lv}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[#E8E1D5] bg-white p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => {
                setOnlyStudied(true);
                setMRun(false); setMOver(false); setERun(false); setEOver(false); setCRun(false); setCOver(false);
              }}
              className={`rounded-full px-3 py-1 cursor-pointer ${onlyStudied ? 'bg-[#1F7A63] text-white' : 'text-[#5B6470]'}`}
            >
              Solo lo estudiado (recomendado)
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlyStudied(false);
                setMRun(false); setMOver(false); setERun(false); setEOver(false); setCRun(false); setCOver(false);
              }}
              className={`rounded-full px-3 py-1 cursor-pointer ${!onlyStudied ? 'bg-[#1E242B] text-white' : 'text-[#5B6470]'}`}
            >
              Todo el nivel
            </button>
          </div>
          <span className="text-[11px] font-semibold text-[#737C88]">{pool.length} palabras activas</span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {meta.map((g) => {
          const Icon = g.icon;
          const best = getBest(g.id);
          return (
            <button key={g.id} type="button" onClick={() => setGame(g.id)} className={`rounded-2xl border p-4 text-left cursor-pointer ${game === g.id ? 'border-[#1E242B] bg-white shadow-md' : 'border-[#E8E1D5] bg-white/80'}`}>
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: g.bg, color: g.color }}>
                  <Icon size={18} />
                </span>
                {best > 0 && <span className="rounded-full bg-[#FDF5E6] px-2 py-0.5 text-[10px] font-bold text-[#9C6615]">🏆 {best}</span>}
              </div>
              <p className="mt-3 text-sm font-extrabold">{g.title}</p>
              <p className="text-[11px] text-[#737C88]">{g.sub}</p>
            </button>
          );
        })}
      </div>

      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-5 sm:p-7">
        {game === 'match' && (
          !mRun && !mOver ? (
            <div className="text-center py-8 space-y-4">
              <Zap size={40} className="mx-auto text-[#C83E37]" />
              <h2 className="text-xl font-extrabold">60 segundos de emparejamiento</h2>
              <p className="text-sm text-[#5B6470]">Pulsa el carácter chino (reproduce audio nativo) y luego su traducción española.</p>
              <button type="button" onClick={startMatch} className="h-12 rounded-full bg-[#C83E37] px-8 text-sm font-bold text-white cursor-pointer">Empezar 60s</button>
            </div>
          ) : mRun ? (
            <div className="space-y-4">
              <div className="flex justify-between text-sm font-extrabold">
                <span className="rounded-full bg-[#FCECE9] px-3 py-1 text-[#9F2E28]">⏱ {mTime}s</span>
                <span>Puntos: {mScore}</span>
                <span className="rounded-full bg-[#FDF5E6] px-3 py-1 text-[#9C6615]">🔥 ×{Math.min(4, 1 + Math.floor(mCombo / 4))}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2.5">
                  {leftSlots.map((w) => (
                    <button key={`ml-${w.id}`} type="button" onClick={() => { setSelLeft(w.id); speakChinese(w.hanzi); }} className={`w-full flex items-center justify-between rounded-2xl border px-4 py-2.5 text-left cursor-pointer ${selLeft === w.id ? 'border-[#C83E37] bg-[#FCECE9]' : 'border-[#E8E1D5] bg-[#FAF8F4]'}`}>
                      {scriptMode === 'pinyin' ? (
                        <span className="text-base font-extrabold text-[#1E242B]">{w.pinyin}</span>
                      ) : scriptMode === 'both' ? (
                        <span className="flex flex-col leading-tight">
                          <span className="hanzi-font text-lg font-extrabold">{w.hanzi}</span>
                          <span className="text-[11px] font-bold text-[#C83E37]">{w.pinyin}</span>
                        </span>
                      ) : (
                        <span className="hanzi-font text-lg font-extrabold">{w.hanzi}</span>
                      )}
                      <Volume2 size={14} className="opacity-50 shrink-0" />
                    </button>
                  ))}
                </div>
                <div className="space-y-2.5">
                  {rightSlots.map((w) => (
                    <button key={`mr-${w.id}`} type="button" onClick={() => clickRight(w)} className="w-full h-[54px] rounded-2xl border border-[#E8E1D5] bg-white px-4 text-left text-xs sm:text-sm font-bold hover:border-[#1F7A63] cursor-pointer truncate">
                      {w.es}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 space-y-4">
              <Trophy size={40} className="mx-auto text-[#D4942A]" />
              <h2 className="text-2xl font-extrabold">¡Tiempo! {mScore} pts</h2>
              <div className="flex flex-wrap justify-center gap-3">
                <button type="button" onClick={startMatch} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#C83E37] px-7 text-sm font-bold text-white cursor-pointer"><RotateCcw size={14} /> Otra vez</button>
                {nextDailyBtn}
              </div>
            </div>
          )
        )}

        {game === 'ear' && (
          !eRun && !eOver ? (
            <div className="text-center py-8 space-y-4">
              <Headphones size={40} className="mx-auto text-[#1F7A63]" />
              <h2 className="text-xl font-extrabold">Oído Rápido (6 opciones)</h2>
              <button type="button" onClick={startEar} className="h-12 rounded-full bg-[#1F7A63] px-8 text-sm font-bold text-white cursor-pointer">Empezar</button>
            </div>
          ) : eRun && eCur ? (
            <div className="space-y-5">
              <div className="flex justify-between text-sm font-extrabold">
                <div className="flex gap-1">{[0, 1, 2].map((i) => <Heart key={i} size={18} className={i < eLives ? 'fill-[#C83E37] text-[#C83E37]' : 'text-[#E8E1D5]'} />)}</div>
                <span>Puntos: {eScore}</span>
              </div>
              <div className="rounded-2xl bg-[#FAF8F4] border border-[#E8E1D5] p-6 flex flex-col items-center gap-2">
                <SpeakButton text={eCur.target.hanzi} variant="solid" size="lg" showSlow label="Reproducir" />
                {ePick && <p className="hanzi-font text-lg font-extrabold">{eCur.target.hanzi} ({eCur.target.pinyin})</p>}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {eCur.options.map((opt) => (
                  <button key={opt.id} type="button" disabled={Boolean(ePick)} onClick={() => pickEar(opt)} className={`rounded-2xl border px-3 py-3.5 text-sm font-bold cursor-pointer ${ePick && opt.id === eCur.target.id ? 'border-[#1F7A63] bg-[#E6F4F0]' : ePick === opt.id ? 'border-[#C83E37] bg-[#FCECE9]' : 'border-[#E8E1D5] bg-white'}`}>
                    {opt.es}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 space-y-4">
              <Trophy size={40} className="mx-auto text-[#D4942A]" />
              <h2 className="text-2xl font-extrabold">Fin: {eScore} pts</h2>
              <div className="flex flex-wrap justify-center gap-3">
                <button type="button" onClick={startEar} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1F7A63] px-7 text-sm font-bold text-white cursor-pointer"><RotateCcw size={14} /> Otra ronda</button>
                {nextDailyBtn}
              </div>
            </div>
          )
        )}

        {game === 'cloze' && (
          !cRun && !cOver ? (
            <div className="text-center py-8 space-y-4">
              <Target size={40} className="mx-auto text-[#3B527B]" />
              <h2 className="text-xl font-extrabold">6 opciones en contexto (10 preguntas)</h2>
              <button type="button" onClick={startCloze} className="h-12 rounded-full bg-[#3B527B] px-8 text-sm font-bold text-white cursor-pointer">Empezar 10 preguntas</button>
            </div>
          ) : cRun && cItem ? (
            <div className="space-y-4">
              <div className="flex justify-between text-xs font-extrabold text-[#5B6470]">
                <span>Pregunta {cCount + 1}/10</span>
                <span>Puntos: {cScore}</span>
              </div>
              <div className="rounded-2xl bg-[#FAF8F4] border border-[#E8E1D5] p-5">
                {scriptMode === 'pinyin' ? (
                  <p className="text-xl font-extrabold text-[#1E242B]">
                    {cItem.word.examplePinyin || resolveHanziPinyin(cItem.word.exampleHanzi) || cItem.blanked}
                  </p>
                ) : (
                  <>
                    <p className="hanzi-font text-2xl font-extrabold">{cItem.blanked.replace('___', cPick ? cItem.word.hanzi : '____')}</p>
                    {scriptMode === 'both' && (
                      <p className="text-xs font-semibold text-[#C83E37] mt-1">
                        {cPick ? cItem.word.examplePinyin : cItem.word.examplePinyin.replace(cItem.word.pinyin, '____')}
                      </p>
                    )}
                  </>
                )}
                <p className="text-sm text-[#5B6470] mt-1">{cItem.word.exampleEs}</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {cItem.options.map((opt) => {
                  const py = wordByHanzi.get(opt)?.pinyin ?? resolveHanziPinyin(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(cPick)}
                      onClick={() => {
                        setCPick(opt);
                        if (opt === cItem.word.hanzi) { playCorrectChime(sfx); setCScore((s) => s + 10); }
                        else playWrongThud(sfx);
                        speakChinese(cItem.word.exampleHanzi);
                      }}
                      className={`rounded-2xl border px-3 py-3 text-left cursor-pointer ${cPick && opt === cItem.word.hanzi ? 'border-[#1F7A63] bg-[#E6F4F0]' : cPick === opt ? 'border-[#C83E37] bg-[#FCECE9]' : 'border-[#E8E1D5] bg-white'}`}
                    >
                      {scriptMode === 'pinyin' && py ? (
                        <span className="font-sans text-base font-extrabold">{py}</span>
                      ) : scriptMode === 'both' && py ? (
                        <span className="flex flex-col leading-tight">
                          <span className="hanzi-font text-lg font-extrabold">{opt}</span>
                          <span className="font-sans text-[11px] font-bold text-[#C83E37]">{py}</span>
                        </span>
                      ) : (
                        <span className="hanzi-font text-lg font-extrabold">{opt}</span>
                      )}
                    </button>
                  );
                })}
              </div>
              {cPick && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (cCount + 1 >= 10) {
                        setCRun(false); setCOver(true); playFanfare(sfx);
                        submitGameScore(`cloze-${level}`, cScore, Math.max(15, Math.round(cScore / 3)));
                      } else { setCCount((n) => n + 1); loadCloze(); }
                    }}
                    className="h-9 rounded-full bg-[#1E242B] px-5 text-xs font-bold text-white cursor-pointer"
                  >
                    {cCount + 1 >= 10 ? 'Ver puntos' : 'Siguiente'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 space-y-4">
              <Trophy size={40} className="mx-auto text-[#D4942A]" />
              <h2 className="text-2xl font-extrabold">{cScore} / 100 pts</h2>
              <div className="flex flex-wrap justify-center gap-3">
                <button type="button" onClick={startCloze} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#3B527B] px-7 text-sm font-bold text-white cursor-pointer"><RotateCcw size={14} /> Repetir</button>
                {nextDailyBtn}
              </div>
            </div>
          )
        )}

        {game === 'detective' && curDet && (
          dDone ? (
            <div className="text-center py-8 space-y-4">
              <Trophy size={40} className="mx-auto text-[#D4942A]" />
              <h2 className="text-2xl font-extrabold">{dScore} / {Math.min(8, dOrder.length) * 10} pts</h2>
              <div className="flex flex-wrap justify-center gap-3">
                <button type="button" onClick={() => { setDOrder(shuffle(detPool)); setDIdx(0); setDStep('find'); setDScore(0); setDDone(false); setDPick(null); }} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#D4942A] px-7 text-sm font-bold text-white cursor-pointer"><RotateCcw size={14} /> Otra ronda</button>
                {nextDailyBtn}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between text-xs font-extrabold text-[#5B6470]">
                <span>{curDet.level} · {dIdx + 1}/{Math.min(8, dOrder.length)}</span>
                <span>{dStep === 'find' ? '1) Toca la palabra errónea' : dStep === 'fix' ? '2) Elige la corrección' : 'Explicación'}</span>
                <span className="inline-flex items-center gap-1"><Flame size={13} className="text-[#D4942A]" /> {dScore}</span>
              </div>
              <p className="text-sm text-[#5B6470]">Intención en español: <strong className="text-[#1E242B]">{curDet.translationEs}</strong></p>
              <div className="flex flex-wrap gap-2 rounded-2xl border-2 border-dashed border-[#E8E1D5] bg-[#FAF8F4] p-5">
                {curDet.wrongTokens.map((tok, i) => {
                  const tokPy = resolveHanziPinyin(tok);
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={dStep !== 'find'}
                      onClick={() => {
                        if (i === curDet.errorIndex) { playCorrectChime(sfx); setDStep('fix'); }
                        else playWrongThud(sfx);
                      }}
                      className={`rounded-xl border px-4 py-2 text-left cursor-pointer ${dStep !== 'find' && i === curDet.errorIndex ? 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28] line-through' : 'border-[#E8E1D5] bg-white'}`}
                    >
                      {scriptMode === 'pinyin' && tokPy ? (
                        <span className="font-sans text-lg font-extrabold">{tokPy}</span>
                      ) : scriptMode === 'both' && tokPy ? (
                        <span className="flex flex-col leading-tight">
                          <span className="hanzi-font text-xl font-extrabold">{tok}</span>
                          <span className="font-sans text-[10px] font-bold text-[#C83E37]">{tokPy}</span>
                        </span>
                      ) : (
                        <span className="hanzi-font text-xl font-extrabold">{tok}</span>
                      )}
                    </button>
                  );
                })}
              </div>
              {dStep === 'fix' && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {detOpts.map((opt) => {
                    const optPy = resolveHanziPinyin(opt.text);
                    return (
                      <button
                        key={opt.text}
                        type="button"
                        onClick={() => {
                          setDPick(opt.origIdx);
                          if (opt.origIdx === curDet.correctOptionIndex) { playCorrectChime(sfx); setDScore((s) => s + 10); }
                          else playWrongThud(sfx);
                          setDStep('done');
                          speakChinese(curDet.correctedSentenceHanzi);
                        }}
                        className="rounded-xl border border-[#E8E1D5] bg-white px-4 py-3 text-left text-sm font-bold hover:border-[#1F7A63] cursor-pointer"
                      >
                        {scriptMode === 'pinyin' && optPy ? (
                          <span className="font-sans">{optPy}</span>
                        ) : scriptMode === 'both' && optPy ? (
                          <span className="flex flex-col leading-tight">
                            <span className="hanzi-font">{opt.text}</span>
                            <span className="font-sans text-[11px] font-semibold text-[#C83E37]">{optPy}</span>
                          </span>
                        ) : (
                          <span className="hanzi-font">{opt.text}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              {dStep === 'done' && (
                <div className={`rounded-2xl border p-4 space-y-2 ${dPick === curDet.correctOptionIndex ? 'border-[#B8DCCB] bg-[#E6F4F0]' : 'border-[#F2C6BF] bg-[#FCECE9]'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="hanzi-font text-sm font-extrabold inline-flex items-center gap-1.5">
                      {dPick === curDet.correctOptionIndex ? <CheckCircle2 size={16} className="text-[#1F7A63]" /> : <XCircle size={16} className="text-[#C83E37]" />}
                      {curDet.correctedSentenceHanzi} ({curDet.correctedSentencePinyin})
                    </span>
                    <SpeakButton text={curDet.correctedSentenceHanzi} size="sm" />
                  </div>
                  <p className="text-xs text-[#1E242B]">{curDet.explanationEs}</p>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (dIdx + 1 >= Math.min(8, dOrder.length)) {
                          setDDone(true); playFanfare(sfx);
                          submitGameScore(`detective-${level}`, dScore, Math.max(15, Math.round(dScore / 2)));
                        } else { setDIdx((i) => i + 1); setDStep('find'); setDPick(null); }
                      }}
                      className="h-9 rounded-full bg-[#1E242B] px-5 text-xs font-bold text-white cursor-pointer"
                    >
                      {dIdx + 1 >= Math.min(8, dOrder.length) ? 'Terminar' : 'Siguiente'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}

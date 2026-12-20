import { useRef, useState } from 'react';
import { Eraser, PenTool, Layers, BookOpen } from 'lucide-react';
import { CLASSIFIER_BANK, CORE_STRUCTURES, RADICAL_BANK } from '../data/hanziLab';
import { SpeakButton } from '../components/SpeakButton';

const PRACTICE_CHARS = [
  { char: '你', pinyin: 'nǐ', es: 'Tú' },
  { char: '好', pinyin: 'hǎo', es: 'Bien' },
  { char: '中', pinyin: 'zhōng', es: 'Centro' },
  { char: '国', pinyin: 'guó', es: 'País' },
  { char: '人', pinyin: 'rén', es: 'Persona' },
  { char: '水', pinyin: 'shuǐ', es: 'Agua' },
  { char: '火', pinyin: 'huǒ', es: 'Fuego' },
  { char: '爱', pinyin: 'ài', es: 'Amar' },
  { char: '家', pinyin: 'jiā', es: 'Casa' },
  { char: '茶', pinyin: 'chá', es: 'Té' },
];

type HanziTab = 'canvas' | 'radicals' | 'classifiers' | 'structures';

export function HanziPage() {
  const [tab, setTab] = useState<HanziTab>('canvas');
  const [charIdx, setCharIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const selected = PRACTICE_CHARS[charIdx];

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const pos = getPos(e);
    ctx.strokeStyle = '#1E242B';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const handleUp = () => {
    drawingRef.current = false;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF5E6] px-3 py-1 text-xs font-bold text-[#9C6615]">
          <PenTool size={14} /> Laboratorio de Hanzi y Estructuras
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E242B]">
          Entiende los caracteres, radicales y clasificadores
        </h1>
        <p className="text-sm text-[#5B6470]">
          Practica trazos en cuadrícula tradicional <strong>米字格</strong>, aprende los 24 radicales más frecuentes y consulta los 16 clasificadores y 8 estructuras clave.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'canvas' as const, label: 'Caligrafía 米字格', icon: PenTool },
          { id: 'radicals' as const, label: '24 Radicales', icon: Layers },
          { id: 'classifiers' as const, label: '16 Clasificadores', icon: BookOpen },
          { id: 'structures' as const, label: '8 Estructuras', icon: BookOpen },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer ${
              tab === id ? 'border-[#1E242B] bg-[#1E242B] text-white' : 'border-[#E8E1D5] bg-white text-[#5B6470]'
            }`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'canvas' && (
        <div className="rounded-3xl border border-[#E8E1D5] bg-white p-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            {PRACTICE_CHARS.map((c, idx) => (
              <button
                key={c.char}
                type="button"
                onClick={() => {
                  setCharIdx(idx);
                  clearCanvas();
                }}
                className={`hanzi-font h-11 w-11 rounded-xl border text-xl font-extrabold cursor-pointer ${
                  idx === charIdx ? 'border-[#C83E37] bg-[#FCECE9] text-[#C83E37]' : 'border-[#E8E1D5] bg-[#FAF8F4]'
                }`}
              >
                {c.char}
              </button>
            ))}
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="text-center">
                <p className="text-lg font-extrabold text-[#C83E37]">{selected.pinyin}</p>
                <p className="text-xs text-[#5B6470]">{selected.es}</p>
              </div>
              <SpeakButton text={selected.char} showSlow label="Escuchar" />
            </div>

            <div className="relative h-64 w-64 rounded-2xl border-2 border-[#C83E37]/40 hanzi-grid overflow-hidden touch-none select-none shadow-inner">
              <div className="hanzi-font pointer-events-none absolute inset-0 flex items-center justify-center text-[150px] font-bold text-[#1E242B]/12">
                {selected.char}
              </div>
              <canvas
                ref={canvasRef}
                width={320}
                height={320}
                onPointerDown={handleDown}
                onPointerMove={handleMove}
                onPointerUp={handleUp}
                onPointerLeave={handleUp}
                className="relative z-10 h-full w-full cursor-crosshair"
              />
            </div>

            <button
              type="button"
              onClick={clearCanvas}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-[#FAF8F4] px-5 text-xs font-bold text-[#5B6470] hover:border-[#C83E37] cursor-pointer"
            >
              <Eraser size={14} /> Borrar lienzo
            </button>
          </div>
        </div>
      )}

      {tab === 'radicals' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {RADICAL_BANK.map((r) => (
            <div key={r.radical} className="rounded-2xl border border-[#E8E1D5] bg-white p-4 space-y-2.5">
              <div className="flex items-start gap-3">
                <div className="hanzi-font flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FCECE9] text-2xl font-extrabold text-[#C83E37]">
                  {r.radical}
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#1E242B]">{r.nameEs}</p>
                  <p className="hanzi-font text-[11px] font-bold text-[#737C88]">{r.nameZh} · {r.meaningEs}</p>
                </div>
              </div>
              <p className="text-xs text-[#5B6470]">{r.mnemonicEs}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {r.examples.map((ex) => (
                  <div key={ex.hanzi} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E1D5] bg-[#FAF8F4] px-2.5 py-1 text-xs">
                    <span className="hanzi-font font-extrabold">{ex.hanzi}</span>
                    <span className="text-[#C83E37] font-semibold">{ex.pinyin}</span>
                    <span className="text-[#737C88]">{ex.es}</span>
                    <SpeakButton text={ex.hanzi} size="sm" variant="ghost" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'classifiers' && (
        <div className="grid gap-3 md:grid-cols-2">
          {CLASSIFIER_BANK.map((c) => (
            <div key={c.classifier} className="rounded-2xl border border-[#E8E1D5] bg-white p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="hanzi-font flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F0] text-2xl font-extrabold text-[#1F7A63]">
                  {c.classifier}
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#1E242B]">{c.pinyin} — <span className="font-medium text-[#5B6470]">{c.useEs}</span></p>
                  <p className="hanzi-font text-sm font-bold text-[#C83E37]">{c.exampleHanzi} <span className="font-sans text-xs text-[#737C88]">({c.exampleEs})</span></p>
                </div>
              </div>
              <SpeakButton text={c.exampleHanzi.split(' / ')[0]} size="sm" />
            </div>
          ))}
        </div>
      )}

      {tab === 'structures' && (
        <div className="grid gap-3 md:grid-cols-2">
          {CORE_STRUCTURES.map((s) => (
            <div key={s.id} className="rounded-2xl border border-[#E8E1D5] bg-white p-5 space-y-2">
              <h3 className="text-base font-extrabold text-[#1E242B]">{s.titleEs}</h3>
              <p className="inline-block rounded-lg bg-[#FAF8F4] border border-[#E8E1D5] px-2.5 py-1 text-xs font-mono font-bold text-[#9F2E28]">
                {s.formulaEs}
              </p>
              <p className="text-xs text-[#5B6470]">{s.explanationEs}</p>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F5FBF8] border border-[#C6E4D4] px-3 py-2">
                <div>
                  <p className="hanzi-font text-sm font-extrabold">{s.exampleHanzi}</p>
                  <p className="text-[11px] text-[#1F7A63]">{s.examplePinyin} · {s.exampleEs}</p>
                </div>
                <SpeakButton text={s.exampleHanzi} size="sm" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

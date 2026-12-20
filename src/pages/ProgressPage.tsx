import { useRef, useState } from 'react';
import { Award, CheckCircle2, Download, Trash2, Upload, Volume2 } from 'lucide-react';
import { COURSES } from '../data/curriculum';
import { AUDIO_CLIP_COUNT } from '../data/audioManifest';
import { useProgress } from '../context/ProgressContext';

export function ProgressPage() {
  const { state, clearMistake, patchSettings, getExportJson, importJson, resetAll } = useProgress();
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const mistakes = Object.values(state.mistakes);

  const handleExport = () => {
    const blob = new Blob([getExportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nihaoes-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Backup exportado correctamente.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importJson(text);
    setMsg(res.ok ? '¡Progreso restaurado!' : res.error ?? 'Error al importar.');
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl sm:text-3xl font-extrabold">Tu progreso y copia de seguridad</h1>

      <div className="grid gap-4 md:grid-cols-2">
        {COURSES.map((c) => {
          const lessons = c.units.flatMap((u) => u.lessons);
          const done = lessons.filter((l) => Boolean(state.completedLessons[l.id])).length;
          const tutors = c.units.filter((u) => state.tutorSessions[u.id]?.validated).length;
          const exam = state.examResults[c.level];
          return (
            <div key={c.id} className="rounded-2xl border border-[#E8E1D5] bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="rounded-full px-2.5 py-0.5 text-xs font-extrabold" style={{ backgroundColor: c.badgeBg, color: c.accentColor }}>{c.level}</span>
                {exam?.passed && <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1F7A63]"><Award size={14} /> Certificado</span>}
              </div>
              <p className="text-sm font-extrabold">{c.titleEs}</p>
              <p className="text-xs text-[#5B6470]">
                Lecciones: <strong>{done}/{lessons.length}</strong> · Práctica opcional con profe: <strong>{tutors}/{c.units.length}</strong> · Examen: <strong>{exam ? `${exam.bestScore}%` : 'pendiente'}</strong>
              </p>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl border border-[#E8E1D5] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <Volume2 size={17} className="text-[#1F7A63]" />
            <span>Audio neuronal nativo zh-CN: {AUDIO_CLIP_COUNT} clips MP3 locales</span>
          </div>
          <button
            type="button"
            onClick={() => patchSettings({ audioEngine: state.settings.audioEngine === 'browser' ? 'native' : 'browser' })}
            className="rounded-full border border-[#E8E1D5] bg-[#FAF8F4] px-3 py-1 text-xs font-bold cursor-pointer"
          >
            Motor: {state.settings.audioEngine === 'browser' ? 'Navegador' : 'Nativo MP3'}
          </button>
        </div>
        <p className="text-xs text-[#5B6470]">La voz nunca cae en español/inglés si no existe una voz china instalada.</p>
      </section>

      <section className="rounded-2xl border border-[#E8E1D5] bg-white p-5 space-y-3">
        <h2 className="text-base font-extrabold">Cuaderno de errores ({mistakes.length})</h2>
        {mistakes.length === 0 ? (
          <p className="text-xs text-[#1F7A63] flex items-center gap-1.5"><CheckCircle2 size={14} /> ¡Sin errores pendientes!</p>
        ) : (
          <div className="space-y-2">
            {mistakes.slice(0, 15).map((m) => (
              <div key={m.id} className="rounded-xl border border-[#E8E1D5] bg-[#FAF8F4] p-3 flex items-start justify-between gap-3">
                <div className="text-xs space-y-0.5">
                  <p className="font-bold text-[#1E242B]">{m.prompt}</p>
                  <p className="text-[#9F2E28]">Tu respuesta: {m.userAnswer} → <strong className="text-[#1F7A63]">{m.expectedAnswer}</strong></p>
                  <p className="text-[#5B6470]">{m.explanationEs}</p>
                </div>
                <button type="button" onClick={() => clearMistake(m.id)} className="text-[11px] font-bold text-[#1F7A63] cursor-pointer shrink-0">Entendido</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#E8E1D5] bg-white p-5 space-y-3">
        <h2 className="text-base font-extrabold">Copia de seguridad local (JSON)</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExport} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1E242B] px-5 text-xs font-bold text-white cursor-pointer">
            <Download size={14} /> Exportar backup
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-5 text-xs font-bold cursor-pointer">
            <Upload size={14} /> Importar backup
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('¿Seguro que quieres borrar todo tu progreso local de NihaoES?')) resetAll();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#F2C6BF] bg-[#FCECE9] px-5 text-xs font-bold text-[#9F2E28] cursor-pointer"
          >
            <Trash2 size={14} /> Reiniciar progreso
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
        </div>
        {msg && <p className="text-xs font-bold text-[#1F7A63]">{msg}</p>}
      </section>
    </div>
  );
}

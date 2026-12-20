import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Users } from 'lucide-react';
import { TUTOR_SESSIONS } from '../data/tutorSessions';
import { useProgress } from '../context/ProgressContext';
import { SpeakButton } from '../components/SpeakButton';

export function TutorPage() {
  const { unitId } = useParams<{ unitId?: string }>();
  const { state, saveTutorValidation } = useProgress();
  const [roleView, setRoleView] = useState<'student' | 'teacher'>('student');

  const session = TUTOR_SESSIONS.find((s) => s.unitId === unitId) ?? TUTOR_SESSIONS[0];
  const saved = state.tutorSessions[session.unitId];
  const [checked, setChecked] = useState<Record<string, boolean>>(saved?.checkedCriteria ?? {});
  const [note, setNote] = useState(saved?.teacherNote ?? '');

  const allChecked = session.rubricCriteria.every((c) => checked[c.id]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF5E6] px-3 py-1 text-xs font-bold text-[#9C6615]">
          <Users size={14} /> 100% Opcional · Práctica guiada con tu pareja/profesora china
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Sesiones de conversación real (10–15 min)</h1>
        <p className="text-sm text-[#5B6470]">
          Cambia a <strong>Vista Profesora (中文)</strong> para darle a tu mujer el guión listo en chino simplificado con errores que debe vigilar.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {TUTOR_SESSIONS.map((s) => {
          const active = s.unitId === session.unitId;
          const ok = state.tutorSessions[s.unitId]?.validated;
          return (
            <Link
              key={s.unitId}
              to={`/tutor/${s.unitId}`}
              onClick={() => {
                const prev = state.tutorSessions[s.unitId];
                setChecked(prev?.checkedCriteria ?? {});
                setNote(prev?.teacherNote ?? '');
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                active ? 'border-[#1E242B] bg-[#1E242B] text-white' : ok ? 'border-[#C6E4D4] bg-[#E6F4F0] text-[#1F7A63]' : 'border-[#E8E1D5] bg-white text-[#5B6470]'
              }`}
            >
              {ok && <CheckCircle2 size={12} />}
              <span>{s.level} · {s.titleEs}</span>
            </Link>
          );
        })}
      </div>

      <div className="flex justify-center">
        <div className="inline-flex rounded-full border border-[#E8E1D5] bg-white p-1">
          <button type="button" onClick={() => setRoleView('student')} className={`rounded-full px-5 py-2 text-xs font-bold cursor-pointer ${roleView === 'student' ? 'bg-[#C83E37] text-white' : 'text-[#5B6470]'}`}>
            Vista Alumno (ES)
          </button>
          <button type="button" onClick={() => setRoleView('teacher')} className={`hanzi-font rounded-full px-5 py-2 text-xs font-bold cursor-pointer ${roleView === 'teacher' ? 'bg-[#1F7A63] text-white' : 'text-[#5B6470]'}`}>
            伴侣/老师脚本 (中文)
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-6 space-y-5">
        <div>
          <span className="rounded-full bg-[#FCECE9] px-2.5 py-0.5 text-xs font-extrabold text-[#9F2E28]">{session.level} · {session.estimatedMinutes} min</span>
          <h2 className="mt-2 text-2xl font-extrabold">{session.titleEs} <span className="hanzi-font text-[#5B6470] text-lg">· {session.titleZh}</span></h2>
        </div>

        {roleView === 'student' ? (
          <div className="space-y-4">
            <p className="text-sm text-[#5B6470]">{session.studentBriefEs}</p>
            <div className="rounded-2xl bg-[#FAF8F4] border border-[#E8E1D5] p-4 space-y-2">
              <p className="text-xs font-extrabold">Frases útiles para tener a mano</p>
              {session.usefulPhrases.map((p, i) => (
                <div key={i} className="flex items-center justify-between gap-2 border-b last:border-b-0 border-[#E8E1D5] pb-2 last:pb-0">
                  <div>
                    <p className="hanzi-font text-base font-extrabold">{p.hanzi}</p>
                    <p className="text-xs text-[#C83E37]">{p.pinyin} · <span className="text-[#5B6470]">{p.es}</span></p>
                  </div>
                  <SpeakButton text={p.hanzi} showSlow size="sm" />
                </div>
              ))}
            </div>
            <div className="rounded-2xl bg-[#E6F4F0] border border-[#C6E4D4] p-4">
              <p className="text-xs font-extrabold text-[#1F7A63]">Tu papel en el roleplay</p>
              <p className="mt-1 text-sm text-[#175B4A]">{session.roleplay.scenarioEs} — {session.roleplay.studentRoleEs}</p>
            </div>
            <div className="rounded-2xl bg-[#FDF5E6] border border-[#F2E0BC] p-4">
              <p className="text-xs font-extrabold text-[#7D5310]">Reto en la vida real</p>
              <p className="mt-1 text-sm text-[#5C3D0C]">{session.realLifeChallengeEs}</p>
            </div>
          </div>
        ) : (
          <div className="hanzi-font space-y-4">
            <div className="rounded-2xl bg-[#E6F4F0] border border-[#C6E4D4] p-4">
              <p className="text-xs font-extrabold text-[#1F7A63]">给中国伴侣/老师的说明</p>
              <p className="mt-1 text-sm text-[#175B4A]">{session.teacherBriefZh}</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-extrabold">热身提问：</p>
              {session.warmUpQuestions.map((q, i) => (
                <div key={i} className="rounded-xl bg-[#FAF8F4] border border-[#E8E1D5] p-3">
                  <p className="text-base font-extrabold">{q.qHanzi} <span className="font-sans text-xs text-[#C83E37]">{q.qPinyin}</span></p>
                  <p className="text-xs text-[#5B6470]">考察点：{q.focusZh} · 参考：{q.expectedHintEs}</p>
                </div>
              ))}
            </div>
            <div className="rounded-2xl bg-[#FAF8F4] border border-[#E8E1D5] p-4 space-y-1.5">
              <p className="text-xs font-extrabold">情景扮演：{session.roleplay.scenarioZh}</p>
              <p className="text-xs text-[#5B6470]">你的角色：{session.roleplay.teacherRoleZh}</p>
              <ul className="list-disc pl-5 text-sm space-y-1 pt-1">
                {session.roleplay.teacherPromptsZh.map((pr, i) => <li key={i}>{pr}</li>)}
              </ul>
            </div>
            <div className="rounded-2xl bg-[#FCECE9] border border-[#F2C6BF] p-4 space-y-1">
              <p className="text-xs font-extrabold text-[#9F2E28]">重点提醒（西班牙语母语者常见错误）：</p>
              <ul className="list-disc pl-5 text-xs text-[#5C1F1B] space-y-1">
                {session.watchOutForSpanishLearnersZh.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </div>
            <div className="space-y-2 rounded-2xl border border-[#E8E1D5] p-4">
              <p className="text-xs font-extrabold">验收打勾清单：</p>
              {session.rubricCriteria.map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={Boolean(checked[c.id])} onChange={() => setChecked((p) => ({ ...p, [c.id]: !p[c.id] }))} className="accent-[#1F7A63]" />
                  <span>{c.labelZh} <span className="font-sans text-xs text-[#737C88]">({c.labelEs})</span></span>
                </label>
              ))}
              <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="备注 / Notas de la práctica…" rows={2} className="w-full rounded-xl border border-[#E8E1D5] p-2.5 text-xs font-sans" />
              <button
                type="button"
                onClick={() => saveTutorValidation({ unitId: session.unitId, checkedCriteria: checked, teacherNote: note, validated: allChecked || Object.values(checked).some(Boolean) })}
                className="h-10 rounded-full bg-[#1F7A63] px-5 text-xs font-bold text-white cursor-pointer"
              >
                保存验收记录 (+XP)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

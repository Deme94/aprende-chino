import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, CheckCircle2 } from 'lucide-react';
import { LEVEL_EXAMS } from '../data/exams';
import { useProgress } from '../context/ProgressContext';
import { SpeakButton } from '../components/SpeakButton';
import { PinyinToneBar } from '../components/PinyinToneBar';
import { checkChineseAnswer, evaluateChineseWriting } from '../utils/textMatch';
import { playFanfare } from '../utils/sfx';

export function ExamPage() {
  const { level } = useParams<{ level: string }>();
  const exam = LEVEL_EXAMS.find((e) => e.level === level) ?? LEVEL_EXAMS[0];
  const { state, submitExamResult } = useProgress();

  const [readAns, setReadAns] = useState<Record<string, number>>({});
  const [lstAns, setLstAns] = useState<Record<string, number>>({});
  const [useAns, setUseAns] = useState<Record<string, string | number>>({});
  const [writingText, setWritingText] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const readCorrect = exam.reading.filter((q) => readAns[q.id] === q.correctIndex).length;
  const lstCorrect = exam.listening.filter((q) => lstAns[q.id] === q.correctIndex).length;
  const useCorrect = exam.useOfLanguage.filter((q) => {
    const val = useAns[q.id];
    if (q.type === 'multiple-choice') return val === q.correctIndex;
    return typeof val === 'string' && checkChineseAnswer(val, q.acceptedHanzi, q.acceptedPinyin).isCorrect;
  }).length;
  const writingUnits = evaluateChineseWriting(writingText, [], []).effectiveUnits;

  const objectiveTotal = exam.reading.length + exam.listening.length + exam.useOfLanguage.length;
  const objectiveScore = Math.round(((readCorrect + lstCorrect + useCorrect) / objectiveTotal) * 80);
  const writingScore = Math.min(20, Math.round((writingUnits / exam.writing.minChars) * 20));
  const totalScore = Math.min(100, objectiveScore + writingScore);
  const passed = totalScore >= exam.passScore;

  const handleSubmit = () => {
    setSubmitted(true);
    submitExamResult(exam.level, {
      score: totalScore,
      passed,
      sectionScores: {
        reading: Math.round((readCorrect / exam.reading.length) * 100),
        listening: Math.round((lstCorrect / exam.listening.length) * 100),
        useOfLanguage: Math.round((useCorrect / exam.useOfLanguage.length) * 100),
        writingUnits,
      },
    });
    if (passed) playFanfare(state.settings.soundEffects !== false);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in">
      <Link to="/exams" className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-4 py-1.5 text-xs font-semibold text-[#5B6470]">
        <ArrowLeft size={14} /> Centro de exámenes
      </Link>

      <div className="rounded-3xl border border-[#E8E1D5] bg-white p-6 space-y-2">
        <span className="rounded-full bg-[#FCECE9] px-3 py-0.5 text-xs font-extrabold text-[#9F2E28]">{exam.level} · {exam.durationMinutes} min</span>
        <h1 className="text-2xl font-extrabold">{exam.titleEs}</h1>
        <p className="hanzi-font text-sm text-[#5B6470]">{exam.titleZh} · Nota mínima: {exam.passScore}%</p>
      </div>

      {/* Reading */}
      <section className="rounded-3xl border border-[#E8E1D5] bg-white p-5 space-y-4">
        <h2 className="text-lg font-extrabold">1. Comprensión lectora</h2>
        {exam.reading.map((q) => (
          <div key={q.id} className="rounded-2xl bg-[#FAF8F4] border border-[#E8E1D5] p-4 space-y-2">
            <p className="hanzi-font text-base font-bold">{q.passageHanzi}</p>
            {state.settings.showPinyin && <p className="text-xs text-[#C83E37]">{q.passagePinyin}</p>}
            <p className="text-sm font-bold pt-1">{q.questionEs}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={submitted}
                  onClick={() => setReadAns((p) => ({ ...p, [q.id]: idx }))}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-bold cursor-pointer ${
                    submitted && idx === q.correctIndex
                      ? 'border-[#1F7A63] bg-[#E6F4F0] text-[#1F7A63]'
                      : readAns[q.id] === idx
                        ? 'border-[#C83E37] bg-[#FCECE9]'
                        : 'border-[#E8E1D5] bg-white'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Listening */}
      <section className="rounded-3xl border border-[#E8E1D5] bg-white p-5 space-y-4">
        <h2 className="text-lg font-extrabold">2. Comprensión auditiva</h2>
        {exam.listening.map((q) => (
          <div key={q.id} className="rounded-2xl bg-[#F4F7FC] border border-[#C9D7EB] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold">{q.promptEs}</p>
              <SpeakButton text={q.audioText} showSlow size="sm" label="Audio" />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={submitted}
                  onClick={() => setLstAns((p) => ({ ...p, [q.id]: idx }))}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-bold cursor-pointer ${
                    submitted && idx === q.correctIndex
                      ? 'border-[#1F7A63] bg-[#E6F4F0] text-[#1F7A63]'
                      : lstAns[q.id] === idx
                        ? 'border-[#3B527B] bg-[#EBF0F7]'
                        : 'border-[#E8E1D5] bg-white'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Use of language */}
      <section className="rounded-3xl border border-[#E8E1D5] bg-white p-5 space-y-4">
        <h2 className="text-lg font-extrabold">3. Gramática y uso de la lengua</h2>
        {exam.useOfLanguage.map((q) => (
          <div key={q.id} className="rounded-2xl bg-[#FAF8F4] border border-[#E8E1D5] p-4 space-y-2">
            {q.type === 'multiple-choice' ? (
              <>
                <p className="text-sm font-bold">{q.promptEs}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={submitted}
                      onClick={() => setUseAns((p) => ({ ...p, [q.id]: idx }))}
                      className={`hanzi-font rounded-xl border px-3 py-2 text-left text-sm font-bold cursor-pointer ${
                        submitted && idx === q.correctIndex
                          ? 'border-[#1F7A63] bg-[#E6F4F0] text-[#1F7A63]'
                          : useAns[q.id] === idx
                            ? 'border-[#C83E37] bg-[#FCECE9]'
                            : 'border-[#E8E1D5] bg-white'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="hanzi-font text-lg font-bold">{q.sentenceWithBlank}</p>
                <p className="text-xs text-[#5B6470]">{q.translationEs}</p>
                <input
                  type="text"
                  disabled={submitted}
                  value={typeof useAns[q.id] === 'string' ? String(useAns[q.id]) : ''}
                  onChange={(e) => setUseAns((p) => ({ ...p, [q.id]: e.target.value }))}
                  placeholder="Hanzi o pinyin…"
                  className="w-full rounded-xl border border-[#E8E1D5] bg-white px-3 py-2 text-sm font-bold"
                />
              </>
            )}
          </div>
        ))}
      </section>

      {/* Writing */}
      <section className="rounded-3xl border border-[#E8E1D5] bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">4. Expresión escrita</h2>
          <span className="text-xs font-bold text-[#5B6470]">{writingUnits}/{exam.writing.minChars}+ car.</span>
        </div>
        <p className="text-xs text-[#5B6470]">
          {exam.writing.promptEs} <strong>Puedes escribir en Pinyin simple sin tildes o en caracteres chinos.</strong>
        </p>
        <PinyinToneBar onInsert={(ch) => setWritingText((t) => t + ch)} />
        <textarea
          rows={4}
          disabled={submitted}
          value={writingText}
          onChange={(e) => setWritingText(e.target.value)}
          className="hanzi-font w-full rounded-2xl border border-[#E8E1D5] bg-[#FAF8F4] p-3 text-base"
        />
        {submitted && (
          <div className="rounded-xl border border-[#C6E4D4] bg-[#E6F4F0] p-3 space-y-1">
            <p className="text-xs font-extrabold text-[#1F7A63]">Respuesta modelo</p>
            <p className="hanzi-font text-sm font-bold">{exam.writing.sampleAnswerHanzi}</p>
            <p className="text-xs text-[#C83E37]">{exam.writing.sampleAnswerPinyin}</p>
            <SpeakButton text={exam.writing.sampleAnswerHanzi} size="sm" label="Escuchar modelo" />
          </div>
        )}
      </section>

      {/* Oral prompts for partner */}
      <section className="rounded-3xl border border-[#F2E0BC] bg-[#FDF5E6] p-5 space-y-2">
        <h3 className="text-sm font-extrabold text-[#7D5310]">Guión oral opcional para tu pareja/profesora china</h3>
        <ul className="hanzi-font list-disc pl-5 space-y-1 text-xs text-[#5C3D0C]">
          {exam.oralPromptsForTeacherZh.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </section>

      {!submitted ? (
        <button type="button" onClick={handleSubmit} className="w-full h-12 rounded-full bg-[#C83E37] text-sm font-extrabold text-white cursor-pointer">
          Entregar examen {exam.level}
        </button>
      ) : (
        <div className={`rounded-3xl border p-6 text-center space-y-2 ${passed ? 'border-[#C6E4D4] bg-[#E6F4F0] text-[#1F7A63]' : 'border-[#F2C6BF] bg-[#FCECE9] text-[#9F2E28]'}`}>
          <Award size={36} className="mx-auto" />
          <h2 className="text-2xl font-extrabold">{passed ? `¡${exam.level} Aprobado!` : 'Sigue repasando y reintenta'} · {totalScore}%</h2>
          <p className="text-xs flex items-center justify-center gap-1">
            <CheckCircle2 size={14} /> Lectura {readCorrect}/{exam.reading.length} · Oído {lstCorrect}/{exam.listening.length} · Gramática {useCorrect}/{exam.useOfLanguage.length} · Escritura {writingUnits} car.
          </p>
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Mic, Square, RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  createChineseRecognizer,
  isSpeechRecognitionSupported,
  type RecognizerController,
} from '../utils/speech';
import { evaluateSpokenChinese, type SpokenEvaluationResult } from '../utils/textMatch';
import { SpeakButton } from './SpeakButton';
import { useProgress } from '../context/ProgressContext';

interface SpeakingWidgetProps {
  targetHanzi: string;
  targetPinyin?: string;
  targetEs?: string;
  phoneticTipEs?: string;
  onResult?: (passed: boolean, score: number) => void;
}

export function SpeakingWidget({
  targetHanzi,
  targetPinyin,
  targetEs,
  phoneticTipEs,
  onResult,
}: SpeakingWidgetProps) {
  const { state } = useProgress();
  const supported = isSpeechRecognitionSupported();
  const [recording, setRecording] = useState(false);
  const [interim, setInterim] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<SpokenEvaluationResult | null>(null);
  const [selfChecked, setSelfChecked] = useState(false);
  const controllerRef = useRef<RecognizerController | null>(null);

  useEffect(() => {
    setRecording(false);
    setInterim('');
    setErrorMsg(null);
    setEvaluation(null);
    setSelfChecked(false);
    return () => {
      controllerRef.current?.abort();
    };
  }, [targetHanzi]);

  const startRecording = () => {
    setErrorMsg(null);
    setInterim('');
    setEvaluation(null);

    const rec = createChineseRecognizer({
      onStart: () => setRecording(true),
      onInterim: (text) => setInterim(text),
      onResult: (alts) => {
        const res = evaluateSpokenChinese(targetHanzi, alts);
        setEvaluation(res);
        setRecording(false);
        onResult?.(res.passed, res.score);
      },
      onError: (code) => {
        setRecording(false);
        if (code === 'not-allowed') {
          setErrorMsg('Permiso de micrófono denegado. Actívalo en el navegador o usa "Ya lo repetí en voz alta".');
        } else if (code === 'no-speech') {
          setErrorMsg('No se detectó voz. Acércate al micrófono y prueba otra vez.');
        } else if (code === 'network') {
          setErrorMsg('Reconocimiento de voz no disponible ahora mismo. Escucha el audio nativo y autoevalúate.');
        } else if (code === 'unsupported') {
          setErrorMsg('Tu navegador no soporta reconocimiento zh-CN (recomendado Chrome/Edge).');
        } else if (code !== 'aborted') {
          setErrorMsg('Ocurrió un problema con el reconocimiento. Inténtalo de nuevo o autoevalúate.');
        }
      },
      onEnd: () => setRecording(false),
    });

    controllerRef.current = rec;
    rec.start();
  };

  const stopRecording = () => {
    controllerRef.current?.stop();
    setRecording(false);
  };

  const handleSelfCheck = () => {
    setSelfChecked(true);
    onResult?.(true, 100);
  };

  return (
    <div className="rounded-2xl border border-[#E8E1D5] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="hanzi-font text-2xl font-extrabold text-[#1E242B] leading-snug">
            {targetHanzi}
          </p>
          {targetPinyin && state.settings.showPinyin && (
            <p className="text-sm font-semibold text-[#C83E37]">{targetPinyin}</p>
          )}
          {targetEs && <p className="text-xs text-[#5B6470]">{targetEs}</p>}
        </div>
        <SpeakButton text={targetHanzi} showSlow label="Escuchar" />
      </div>

      {phoneticTipEs && (
        <div className="mt-3 rounded-xl bg-[#FDF5E6] px-3.5 py-2.5 text-xs text-[#7D5310] border border-[#F2E0BC]">
          <span className="font-bold">Consejo de tonos: </span>
          {phoneticTipEs}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {supported ? (
          <button
            type="button"
            onClick={recording ? stopRecording : startRecording}
            className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-bold text-white transition cursor-pointer ${
              recording
                ? 'bg-[#9F2E28] animate-pulse-ring'
                : 'bg-[#C83E37] hover:bg-[#9F2E28] shadow-sm active:scale-95'
            }`}
          >
            {recording ? (
              <>
                <Square size={15} fill="currentColor" />
                <span>Detener / Escuchando…</span>
              </>
            ) : (
              <>
                <Mic size={16} />
                <span>{evaluation ? 'Repetir frase' : 'Hablar en chino'}</span>
              </>
            )}
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-xl bg-[#F3EEE5] px-4 py-2 text-xs text-[#5B6470]">
            <AlertCircle size={14} className="shrink-0 text-[#D4942A]" />
            <span>Usa Chrome/Edge para evaluación automática con micrófono.</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleSelfCheck}
          className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition cursor-pointer ${
            selfChecked
              ? 'border-[#1F7A63] bg-[#E6F4F0] text-[#1F7A63]'
              : 'border-[#E8E1D5] bg-[#FAF8F4] text-[#5B6470] hover:border-[#1F7A63] hover:text-[#1F7A63]'
          }`}
        >
          <CheckCircle2 size={14} />
          <span>{selfChecked ? 'Practicado' : 'Ya lo repetí en voz alta'}</span>
        </button>

        {evaluation && (
          <button
            type="button"
            onClick={() => {
              setEvaluation(null);
              setInterim('');
              setErrorMsg(null);
            }}
            className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs text-[#5B6470] hover:bg-[#F3EEE5] cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>Reiniciar</span>
          </button>
        )}
      </div>

      {recording && interim && (
        <p className="mt-3 text-sm italic text-[#5B6470] hanzi-font">Escuchando: {interim}…</p>
      )}

      {errorMsg && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#FCECE9] px-3.5 py-2.5 text-xs text-[#9F2E28]">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {evaluation && (
        <div
          className={`mt-4 rounded-xl border p-4 animate-fade-in ${
            evaluation.passed ? 'border-[#B8DCCB] bg-[#E6F4F0]' : 'border-[#F2C6BF] bg-[#FCECE9]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-sm font-bold ${evaluation.passed ? 'text-[#1F7A63]' : 'text-[#9F2E28]'}`}>
              {evaluation.passed ? '¡太棒了! Muy buena pronunciación' : 'Casi — repite cuidando los tonos'}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold text-white ${
                evaluation.passed ? 'bg-[#1F7A63]' : 'bg-[#C83E37]'
              }`}
            >
              {evaluation.score}%
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {evaluation.charDiff.map((item, idx) => (
              <span
                key={`${item.char}-${idx}`}
                className={`hanzi-font rounded-lg px-2.5 py-1 text-base font-bold ${
                  item.matched
                    ? 'bg-white text-[#1F7A63] border border-[#B8DCCB]'
                    : 'bg-white text-[#9F2E28] border border-[#F2C6BF] line-through'
                }`}
              >
                {item.char}
              </span>
            ))}
          </div>

          <p className="mt-2 text-xs text-[#5B6470]">
            Escuchado: <span className="hanzi-font font-bold text-[#1E242B]">“{evaluation.bestTranscript}”</span>
          </p>
        </div>
      )}
    </div>
  );
}

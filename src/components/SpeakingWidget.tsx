import { useEffect, useRef, useState } from 'react';
import { Mic, Square, RotateCcw, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import {
  createChineseRecognizer,
  isCloudSttFallbackError,
  isCloudSttMarkedUnavailable,
  isSpeechRecognitionSupported,
  markCloudSttUnavailable,
  stopSpeaking,
  type RecognizerController,
} from '../utils/speech';
import {
  createMicRecorder,
  isMicRecordingSupported,
  type MicRecorderController,
} from '../utils/micRecorder';
import { evaluateSpokenChinese, type SpokenEvaluationResult } from '../utils/textMatch';
import { SpeakButton } from './SpeakButton';
import { useProgress } from '../context/ProgressContext';
import type { ScriptDisplayMode } from '../types/curriculum';

type MicPhase = 'idle' | 'starting' | 'listening' | 'recording-local';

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
  const scriptMode: ScriptDisplayMode =
    state.settings.scriptMode ?? (state.settings.showPinyin ? 'both' : 'hanzi');

  const sttSupported = isSpeechRecognitionSupported();
  const localSupported = isMicRecordingSupported();
  const anyMicSupported = sttSupported || localSupported;

  const [phase, setPhase] = useState<MicPhase>('idle');
  const [micMode, setMicMode] = useState<'stt' | 'local'>(() =>
    sttSupported && !isCloudSttMarkedUnavailable() ? 'stt' : 'local'
  );
  const [interim, setInterim] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<SpokenEvaluationResult | null>(null);
  const [selfChecked, setSelfChecked] = useState(false);

  const controllerRef = useRef<RecognizerController | null>(null);
  const recorderRef = useRef<MicRecorderController | null>(null);
  const recordedUrlRef = useRef<string | null>(null);

  const replaceRecordedUrl = (nextUrl: string | null) => {
    if (recordedUrlRef.current && recordedUrlRef.current !== nextUrl) {
      try {
        URL.revokeObjectURL(recordedUrlRef.current);
      } catch {
        // ignore
      }
    }
    recordedUrlRef.current = nextUrl;
    setRecordedUrl(nextUrl);
  };

  useEffect(() => {
    setPhase('idle');
    setInterim('');
    setAudioLevel(0);
    setFallbackNotice(null);
    setErrorMsg(null);
    setEvaluation(null);
    setSelfChecked(false);
    replaceRecordedUrl(null);
    return () => {
      controllerRef.current?.abort();
      recorderRef.current?.abort();
      if (recordedUrlRef.current) {
        try {
          URL.revokeObjectURL(recordedUrlRef.current);
        } catch {
          // ignore
        }
        recordedUrlRef.current = null;
      }
    };
  }, [targetHanzi]);

  const startLocalRecording = (notice?: string) => {
    stopSpeaking();
    setErrorMsg(null);
    setEvaluation(null);
    setInterim('');
    setAudioLevel(0);
    replaceRecordedUrl(null);
    if (notice) setFallbackNotice(notice);
    setPhase('starting');

    const recorder = createMicRecorder({
      onStart: () => setPhase('recording-local'),
      onLevel: (lvl) => setAudioLevel(lvl),
      onComplete: (url) => {
        replaceRecordedUrl(url);
        setAudioLevel(0);
        setPhase('idle');
      },
      onError: (code) => {
        setAudioLevel(0);
        setPhase('idle');
        if (code === 'not-allowed') {
          setErrorMsg('Permiso de micrófono denegado. Actívalo en el icono del candado de tu navegador.');
        } else if (code === 'no-mic') {
          setErrorMsg('No se encontró un micrófono conectado o está ocupado por otra app.');
        } else if (code === 'unsupported') {
          setErrorMsg('Tu navegador no permite grabar audio desde el micrófono.');
        } else {
          setErrorMsg('No se pudo iniciar la grabación. Comprueba tu micrófono e inténtalo de nuevo.');
        }
      },
      onEnd: () => {
        setAudioLevel(0);
        setPhase((prev) => (prev === 'recording-local' || prev === 'starting' ? 'idle' : prev));
      },
    });

    recorderRef.current = recorder;
    void recorder.start();
  };

  const startRecording = () => {
    if (phase !== 'idle') return;
    setErrorMsg(null);
    setInterim('');
    setEvaluation(null);
    setFallbackNotice(null);
    replaceRecordedUrl(null);

    if (micMode === 'local' || !sttSupported || isCloudSttMarkedUnavailable()) {
      startLocalRecording();
      return;
    }

    setPhase('starting');
    const rec = createChineseRecognizer({
      onStart: () => setPhase('listening'),
      onInterim: (text) => setInterim(text),
      onResult: (alts) => {
        const res = evaluateSpokenChinese(targetHanzi, alts);
        setEvaluation(res);
        setPhase('idle');
        onResult?.(res.passed, res.score);
      },
      onError: (code) => {
        if (isCloudSttFallbackError(code)) {
          markCloudSttUnavailable();
          setMicMode('local');
          if (localSupported) {
            startLocalRecording(
              'Tu navegador bloqueó la evaluación automática en la nube. Cambiamos a grabadora local: graba y escucha tu propia voz.'
            );
            return;
          }
          setPhase('idle');
          setErrorMsg('El reconocimiento zh-CN no está disponible en este navegador. Escucha el modelo y autoevalúate.');
          return;
        }

        setPhase('idle');
        if (code === 'not-allowed') {
          setErrorMsg('Permiso de micrófono denegado. Actívalo en el navegador o usa "Ya lo repetí en voz alta".');
        } else if (code === 'audio-capture') {
          setErrorMsg('No se detectó ningún micrófono disponible. Comprueba tu dispositivo de audio.');
        } else if (code === 'no-speech') {
          setErrorMsg('No se detectó voz. Acércate al micrófono y prueba otra vez.');
        } else if (code !== 'aborted') {
          setErrorMsg('Ocurrió un problema con el reconocimiento. Inténtalo de nuevo o usa la grabadora.');
        }
      },
      onEnd: () => {
        setPhase((prev) => (prev === 'listening' || prev === 'starting' ? 'idle' : prev));
      },
    });

    controllerRef.current = rec;
    rec.start();
  };

  const stopRecording = () => {
    if (phase === 'recording-local') {
      recorderRef.current?.stop();
      return;
    }
    controllerRef.current?.stop();
    setPhase('idle');
  };

  const handleSelfCheck = () => {
    setSelfChecked(true);
    onResult?.(true, 100);
  };

  const isActive = phase !== 'idle';
  const mainLabel =
    phase === 'starting'
      ? 'Activando micrófono…'
      : phase === 'listening'
        ? 'Detener / Escuchando…'
        : phase === 'recording-local'
          ? 'Detener grabación'
          : micMode === 'local'
            ? recordedUrl
              ? 'Grabar otra vez'
              : 'Grabar mi voz'
            : evaluation
              ? 'Repetir frase'
              : 'Hablar en chino';

  const barMultipliers = [0.45, 0.85, 1.0, 0.7, 0.5];

  return (
    <div className="rounded-2xl border border-[#E8E1D5] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          {scriptMode === 'pinyin' && targetPinyin ? (
            <p className="text-2xl font-extrabold text-[#1E242B] leading-snug">
              {targetPinyin}
            </p>
          ) : (
            <>
              <p className="hanzi-font text-2xl font-extrabold text-[#1E242B] leading-snug">
                {targetHanzi}
              </p>
              {targetPinyin && scriptMode === 'both' && (
                <p className="text-sm font-semibold text-[#C83E37]">{targetPinyin}</p>
              )}
            </>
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

      {sttSupported && localSupported && (
        <div className="mt-3 inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF8F4] p-0.5 text-[11px] font-bold">
          <button
            type="button"
            disabled={isActive}
            onClick={() => setMicMode('stt')}
            className={`rounded-full px-3 py-1 transition cursor-pointer disabled:opacity-50 ${
              micMode === 'stt' ? 'bg-[#1E242B] text-white' : 'text-[#5B6470]'
            }`}
          >
            Evaluación voz
          </button>
          <button
            type="button"
            disabled={isActive}
            onClick={() => setMicMode('local')}
            className={`rounded-full px-3 py-1 transition cursor-pointer disabled:opacity-50 ${
              micMode === 'local' ? 'bg-[#C83E37] text-white' : 'text-[#5B6470]'
            }`}
          >
            Grabadora
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {anyMicSupported ? (
          <button
            type="button"
            onClick={isActive ? stopRecording : startRecording}
            className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-bold text-white transition cursor-pointer ${
              isActive
                ? 'bg-[#9F2E28] animate-pulse-ring'
                : 'bg-[#C83E37] hover:bg-[#9F2E28] shadow-sm active:scale-95'
            }`}
          >
            {phase === 'starting' ? (
              <Loader2 size={16} className="animate-spin" />
            ) : isActive ? (
              <Square size={15} fill="currentColor" />
            ) : (
              <Mic size={16} />
            )}
            <span>{mainLabel}</span>
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-xl bg-[#F3EEE5] px-4 py-2 text-xs text-[#5B6470]">
            <AlertCircle size={14} className="shrink-0 text-[#D4942A]" />
            <span>Este navegador no permite acceso al micrófono.</span>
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

        {(evaluation || recordedUrl) && (
          <button
            type="button"
            onClick={() => {
              setEvaluation(null);
              setInterim('');
              setErrorMsg(null);
              setFallbackNotice(null);
              replaceRecordedUrl(null);
            }}
            className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs text-[#5B6470] hover:bg-[#F3EEE5] cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>Reiniciar</span>
          </button>
        )}
      </div>

      {(phase === 'starting' || phase === 'listening') && (
        <div className="mt-3 rounded-xl border border-[#C9D7EB] bg-[#F4F7FC] px-3.5 py-2.5 text-xs font-bold text-[#2A3F63]">
          <p>
            {phase === 'starting'
              ? '🎙️ Activando micrófono… acepta el permiso si tu navegador lo pide.'
              : '🎙️ Escuchando… habla claro cerca del micrófono'}
          </p>
          {interim && (
            <p className="mt-1 text-sm italic text-[#1E242B] hanzi-font">“{interim}…”</p>
          )}
        </div>
      )}

      {phase === 'recording-local' && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#F2C6BF] bg-[#FCECE9] px-4 py-2.5">
          <span className="text-xs font-bold text-[#9F2E28]">
            🎙️ Grabando tu voz… pulsa “Detener grabación” al terminar.
          </span>
          <div className="flex h-6 items-end gap-1" aria-label="Nivel de micrófono">
            {barMultipliers.map((mult, idx) => {
              const heightPct = Math.max(18, Math.min(100, Math.round(audioLevel * mult)));
              return (
                <span
                  key={idx}
                  className="w-1.5 rounded-full bg-[#C83E37] transition-all duration-75"
                  style={{ height: `${heightPct}%` }}
                />
              );
            })}
          </div>
        </div>
      )}

      {fallbackNotice && (
        <div className="mt-3 rounded-xl border border-[#F2E0BC] bg-[#FDF5E6] px-3.5 py-2 text-xs font-medium text-[#7D5310]">
          {fallbackNotice}
        </div>
      )}

      {errorMsg && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#FCECE9] px-3.5 py-2.5 text-xs text-[#9F2E28]">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {recordedUrl && (
        <div className="mt-4 rounded-xl border border-[#C6E4D4] bg-[#F5FBF8] p-4 space-y-3 animate-fade-in">
          <p className="text-xs font-extrabold text-[#1F7A63]">
            Tu grabación lista — escúchala y compárala con el audio nativo:
          </p>
          <audio controls src={recordedUrl} className="h-9 w-full max-w-xs" />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSelfCheck}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1F7A63] px-4 text-xs font-bold text-white hover:bg-[#175B4A] cursor-pointer"
            >
              <CheckCircle2 size={14} />
              <span>Me suena bien (completar)</span>
            </button>
            <button
              type="button"
              onClick={() => startLocalRecording()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-4 text-xs font-bold text-[#1E242B] cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Grabar otra vez</span>
            </button>
          </div>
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

import { useEffect, useRef, useState } from 'react';
import { Mic, Square, RotateCcw, CheckCircle2, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import {
  createChineseRecognizer,
  isIosNonSafariBrowser,
  isSpeechRecognitionSupported,
  requestMicrophonePermission,
  type RecognitionErrorCode,
  type RecognizerController,
} from '../utils/speech';
import {
  evaluateSpokenChineseDetailed,
  type DetailedSpokenChineseResult,
} from '../utils/spokenEval';
import { SpeakButton } from './SpeakButton';
import { useProgress } from '../context/ProgressContext';
import type { ScriptDisplayMode } from '../types/curriculum';

type MicPhase = 'idle' | 'starting' | 'listening' | 'processing';

const PERM_RETRY_CODES = new Set<RecognitionErrorCode>([
  'not-allowed',
  'service-not-allowed',
  'audio-capture',
  'start-failed',
]);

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

  const iosNonSafari = isIosNonSafariBrowser();
  const supported = !iosNonSafari && isSpeechRecognitionSupported();
  const [phase, setPhase] = useState<MicPhase>('idle');
  const [interim, setInterim] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<RecognitionErrorCode | null>(null);
  const [permCheckStatus, setPermCheckStatus] = useState<string | null>(null);
  const [checkingPerm, setCheckingPerm] = useState(false);
  const [evaluation, setEvaluation] = useState<DetailedSpokenChineseResult | null>(null);
  const [selfChecked, setSelfChecked] = useState(false);
  const controllerRef = useRef<RecognizerController | null>(null);

  useEffect(() => {
    setPhase('idle');
    setInterim('');
    setErrorMsg(null);
    setErrorCode(null);
    setPermCheckStatus(null);
    setEvaluation(null);
    setSelfChecked(false);
    return () => {
      controllerRef.current?.abort();
    };
  }, [targetHanzi]);

  const formatErrorMessage = (code: RecognitionErrorCode, raw?: string): string => {
    if (code === 'not-allowed') {
      return 'Permiso de micrófono denegado. En el móvil: toca el candado junto a deme94.github.io y activa Micrófono, y comprueba también Ajustes del móvil → Apps → Chrome/Safari → Permisos → Micrófono. Evita abrir el enlace dentro de WhatsApp o Telegram.';
    }
    if (code === 'service-not-allowed') {
      return 'El servicio de voz está bloqueado. En iPhone (Safari): activa Ajustes → General → Teclado → Activar dictado. En Android: ábrelo directamente en Chrome (no dentro de WhatsApp/Telegram).';
    }
    if (code === 'audio-capture') {
      return 'No se detectó micrófono disponible o está siendo usado por otra app.';
    }
    if (code === 'no-speech' || code === 'no-match') {
      return 'No se reconoció ninguna palabra en chino (zh-CN). Habla claro cerca del micro y espera 1 s; en GrapheneOS sin permiso de Red, verifica que tienes descargado el paquete offline de Chino (mandarín) en Entrada de voz.';
    }
    if (code === 'network') {
      return 'No se pudo conectar con el servicio de voz (hace falta internet y Chrome/Safari).';
    }
    if (code === 'language-not-supported') {
      return 'Tu navegador no tiene habilitado el reconocimiento de chino (zh-CN).';
    }
    if (code === 'insecure-context') {
      return 'El micrófono requiere abrir la web con HTTPS (https://deme94.github.io/aprende-chino/).';
    }
    if (code === 'unsupported') {
      return 'Tu navegador no soporta reconocimiento zh-CN (usa Chrome o Safari).';
    }
    return `No se pudo activar el micrófono${raw ? ` (${raw})` : ''}. Comprueba el permiso y ábrelo directamente en Chrome o Safari.`;
  };

  const startRecording = () => {
    if (phase !== 'idle') return;
    setErrorMsg(null);
    setErrorCode(null);
    setPermCheckStatus(null);
    setInterim('');
    setEvaluation(null);
    setPhase('starting');

    const rec = createChineseRecognizer({
      onStart: () => setPhase('listening'),
      onInterim: (text) => setInterim(text),
      onResult: (alts) => {
        const res = evaluateSpokenChineseDetailed(targetHanzi, alts, targetPinyin);
        setEvaluation(res);
        setPhase('idle');
        onResult?.(res.passed, res.score);
      },
      onError: (code, raw) => {
        setPhase('idle');
        if (code === 'aborted') return;
        setErrorCode(code);
        setErrorMsg(formatErrorMessage(code, raw));
      },
      onEnd: () => {
        setPhase((prev) =>
          prev === 'listening' || prev === 'starting' || prev === 'processing' ? 'idle' : prev
        );
      },
    });

    controllerRef.current = rec;
    rec.start();
  };

  const stopRecording = () => {
    if (phase === 'listening') {
      setPhase('processing');
      controllerRef.current?.stop();
      return;
    }
    if (phase === 'starting') {
      controllerRef.current?.abort();
      setPhase('idle');
    }
  };

  const handleCheckPermission = async () => {
    setCheckingPerm(true);
    setPermCheckStatus(null);
    const status = await requestMicrophonePermission();
    setCheckingPerm(false);
    if (status === 'granted') {
      setPermCheckStatus('Permiso de micrófono concedido ✓ — pulsa "Hablar en chino" de nuevo.');
    } else if (status === 'no-mic') {
      setPermCheckStatus('No se detectó ningún micrófono conectado o está ocupado.');
    } else if (status === 'unsupported') {
      setPermCheckStatus('Este navegador no permite comprobar el permiso de micrófono.');
    } else {
      setPermCheckStatus(
        'El navegador sigue bloqueando el micrófono. Cámbialo en el candado de la URL y en Ajustes del móvil → Permisos → Micrófono.'
      );
    }
  };

  const handleSelfCheck = () => {
    setSelfChecked(true);
    onResult?.(true, 100);
  };

  const isActive = phase !== 'idle';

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

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {supported ? (
          <button
            type="button"
            disabled={phase === 'processing'}
            onClick={isActive ? stopRecording : startRecording}
            className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-xs sm:text-sm font-bold text-white transition cursor-pointer disabled:cursor-wait disabled:opacity-80 ${
              phase === 'listening'
                ? 'bg-[#9F2E28] animate-pulse-ring'
                : phase === 'starting' || phase === 'processing'
                  ? 'bg-[#9F2E28]'
                  : 'bg-[#C83E37] hover:bg-[#9F2E28] shadow-sm active:scale-95'
            }`}
          >
            {phase === 'starting' ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Activando micrófono…</span>
              </>
            ) : phase === 'processing' ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Evaluando…</span>
              </>
            ) : phase === 'listening' ? (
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
          <div className="inline-flex items-center gap-2 rounded-xl bg-[#FDF5E6] border border-[#F2E0BC] px-4 py-2 text-xs text-[#7D5310]">
            <AlertCircle size={14} className="shrink-0 text-[#D4942A]" />
            <span>
              {iosNonSafari
                ? 'En iPhone, Apple bloquea el reconocimiento de voz dentro de Chrome aunque des permiso al micrófono. Abre esta web en Safari.'
                : 'Usa Chrome o Safari para evaluación automática con micrófono.'}
            </span>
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
              setErrorCode(null);
              setPermCheckStatus(null);
            }}
            className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs text-[#5B6470] hover:bg-[#F3EEE5] cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>Reiniciar</span>
          </button>
        )}
      </div>

      {(phase === 'starting' || phase === 'listening' || phase === 'processing') && (
        <div className="mt-3 rounded-xl border border-[#C9D7EB] bg-[#F4F7FC] px-3.5 py-2.5 text-xs font-bold text-[#2A3F63]">
          <p>
            {phase === 'starting'
              ? '🎙️ Activando micrófono… acepta el permiso si tu navegador lo pide.'
              : phase === 'processing'
                ? '⏳ Evaluando lo que has dicho…'
                : '🎙️ Escuchando… habla claro cerca del micrófono'}
          </p>
          {interim && (
            <p className="mt-1 text-sm italic text-[#1E242B] hanzi-font">“{interim}…”</p>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="mt-3 space-y-2 rounded-xl bg-[#FCECE9] px-3.5 py-3 text-xs text-[#9F2E28]">
          <div className="flex items-start gap-2">
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            <span>
              {errorMsg}
              {errorCode ? (
                <code className="ml-1.5 rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-bold">
                  [{errorCode}]
                </code>
              ) : null}
            </span>
          </div>
          {errorCode && PERM_RETRY_CODES.has(errorCode) && (
            <div className="space-y-1.5 pl-5">
              <button
                type="button"
                disabled={checkingPerm}
                onClick={() => void handleCheckPermission()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#9F2E28]/30 bg-white px-3 py-1 text-[11px] font-bold text-[#9F2E28] hover:bg-[#FFF5F3] cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck size={13} />
                <span>
                  {checkingPerm ? 'Comprobando…' : 'Comprobar permiso de micrófono'}
                </span>
              </button>
              {permCheckStatus && (
                <p className="text-[11px] font-semibold text-[#1E242B]">{permCheckStatus}</p>
              )}
            </div>
          )}
        </div>
      )}

      {evaluation && (
        <div
          className={`mt-4 rounded-xl border p-4 animate-fade-in space-y-3 ${
            evaluation.passed ? 'border-[#B8DCCB] bg-[#E6F4F0]' : 'border-[#F2C6BF] bg-[#FCECE9]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-sm font-bold ${evaluation.passed ? 'text-[#1F7A63]' : 'text-[#9F2E28]'}`}>
              {evaluation.passed ? '¡太棒了! Muy buena pronunciación' : 'Casi — revisa las sílabas marcadas'}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold text-white ${
                evaluation.passed ? 'bg-[#1F7A63]' : 'bg-[#C83E37]'
              }`}
            >
              {evaluation.score}%
            </span>
          </div>

          <p className="text-[11px] font-semibold text-[#5B6470]">
            🟢 Bien · 🟡 Tono / casi · 🔴 Repetir
          </p>

          <div className="flex flex-wrap gap-2">
            {evaluation.syllables.map((item, idx) => {
              const cardCls =
                item.status === 'exact'
                  ? 'bg-white text-[#1F7A63] border-[#B8DCCB]'
                  : item.status === 'tone' || item.status === 'near'
                    ? 'bg-[#FFF8EB] text-[#9C6615] border-[#F2D28B]'
                    : 'bg-white text-[#9F2E28] border-[#F2C6BF]';
              const badgeCls =
                item.status === 'exact'
                  ? 'bg-[#E6F4F0] text-[#1F7A63]'
                  : item.status === 'tone' || item.status === 'near'
                    ? 'bg-[#FDF0CC] text-[#7D5310]'
                    : 'bg-[#FCECE9] text-[#9F2E28]';
              const toneTag = item.expectedTone === 5 ? 'T0' : `T${item.expectedTone}`;
              const heardToneTag = item.heardTone ? (item.heardTone === 5 ? 'T0' : `T${item.heardTone}`) : '';

              return (
                <div
                  key={`${item.char}-${idx}`}
                  className={`rounded-xl border px-3 py-2 text-center min-w-[60px] ${cardCls}`}
                >
                  <div className="flex items-center justify-center gap-1">
                    {scriptMode === 'pinyin' ? (
                      <span className="text-sm font-extrabold">{item.expectedPinyin}</span>
                    ) : scriptMode === 'both' ? (
                      <span className="text-xs font-extrabold">{item.expectedPinyin}</span>
                    ) : (
                      <span className="hanzi-font text-lg font-extrabold">{item.char}</span>
                    )}
                    <span className={`rounded px-1 py-0.5 text-[9px] font-extrabold ${badgeCls}`}>
                      {toneTag}
                    </span>
                  </div>
                  {scriptMode === 'both' && (
                    <span className="hanzi-font block text-base font-bold leading-tight">{item.char}</span>
                  )}
                  {scriptMode === 'hanzi' && item.status !== 'exact' && (
                    <span className="block text-[10px] font-bold">{item.expectedPinyin}</span>
                  )}
                  {(item.status === 'tone' || item.status === 'near') && item.heardPinyin && (
                    <span className="mt-0.5 block text-[9px] font-semibold opacity-90">
                      oído: {item.heardPinyin} ({heardToneTag})
                    </span>
                  )}
                  {item.status === 'miss' && (
                    <span className="mt-0.5 block text-[9px] font-semibold opacity-90">
                      {item.heardPinyin ? `oído: ${item.heardPinyin}` : 'faltó'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-xs font-bold text-[#1E242B]">{evaluation.summaryEs}</p>

          <p className="text-xs text-[#5B6470]">
            Escuchado:{' '}
            {evaluation.bestTranscriptPinyin && (
              <span className="font-bold text-[#1E242B]">“{evaluation.bestTranscriptPinyin}”</span>
            )}
            {scriptMode !== 'pinyin' && (
              <span className="hanzi-font font-bold text-[#5B6470] ml-1.5">
                ({evaluation.bestTranscript})
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}

import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  BookOpen,
  Layers,
  Award,
  Gamepad2,
  Users,
  PenTool,
  BarChart3,
  Flame,
  Sparkles,
  Snail,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import type { ScriptDisplayMode } from '../types/curriculum';
import { DailySessionBar } from './DailySessionBar';

const SCRIPT_MODE_ORDER: ScriptDisplayMode[] = ['both', 'pinyin', 'hanzi'];
const SCRIPT_MODE_LABEL: Record<ScriptDisplayMode, string> = {
  both: 'Pinyin + 汉字',
  pinyin: 'Solo Pinyin',
  hanzi: 'Solo 汉字',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const { state, displayStreak, dueCardsCount, patchSettings } = useProgress();
  const scriptMode: ScriptDisplayMode =
    state.settings.scriptMode ?? (state.settings.showPinyin ? 'both' : 'hanzi');

  const cycleScriptMode = () => {
    const idx = SCRIPT_MODE_ORDER.indexOf(scriptMode);
    const next = SCRIPT_MODE_ORDER[(idx + 1) % SCRIPT_MODE_ORDER.length];
    patchSettings({ scriptMode: next, showPinyin: next !== 'hanzi' });
  };

  const navItems = [
    { to: '/', label: 'Cursos', mobileLabel: 'Cursos', icon: BookOpen, badge: 0, showMobile: true },
    { to: '/exams', label: 'Exámenes', mobileLabel: 'Exámenes', icon: Award, badge: 0, showMobile: true },
    { to: '/games', label: 'Juegos', mobileLabel: 'Juegos', icon: Gamepad2, badge: 0, showMobile: true },
    { to: '/tutor', label: 'Con Profe', mobileLabel: 'Profe', icon: Users, badge: 0, showMobile: true },
    { to: '/review', label: 'Repaso', mobileLabel: 'Repaso', icon: Layers, badge: dueCardsCount, showMobile: true },
    { to: '/hanzi', label: 'Hanzi', mobileLabel: 'Hanzi', icon: PenTool, badge: 0, showMobile: false },
    { to: '/progress', label: 'Progreso', mobileLabel: 'Progreso', icon: BarChart3, badge: 0, showMobile: true },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1E242B] pb-20 md:pb-10">
      <header className="sticky top-0 z-40 border-b border-[#E8E1D5] bg-[#FAF8F4]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="hanzi-font flex h-9 w-9 items-center justify-center rounded-xl bg-[#C83E37] text-lg font-extrabold text-white shadow-sm">
              汉
            </div>
            <div className="leading-tight">
              <div className="text-sm font-extrabold tracking-tight text-[#1E242B] sm:text-base">
                NihaoES <span className="hanzi-font text-[#C83E37]">· 汉语通</span>
              </div>
              <div className="hidden text-[11px] font-medium text-[#5B6470] sm:block">
                Chino Mandarín · HSK0 → HSK3
              </div>
            </div>
          </NavLink>

          <nav className="hidden md:flex items-center gap-1 rounded-full border border-[#E8E1D5] bg-white p-1 shadow-2xs">
            {navItems.map(({ to, label, icon: Icon, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                    isActive
                      ? 'bg-[#C83E37] text-white shadow-xs'
                      : 'text-[#5B6470] hover:bg-[#F3EEE5] hover:text-[#1E242B]'
                  }`
                }
              >
                <Icon size={14} />
                <span>{label}</span>
                {badge > 0 && (
                  <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D4942A] px-1 text-[10px] font-bold text-white">
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={cycleScriptMode}
              title="Cambiar modo de escritura: Pinyin + Hanzi, Solo Pinyin o Solo Hanzi"
              className={`inline-flex h-8 items-center rounded-full border px-2.5 text-[11px] font-extrabold transition cursor-pointer whitespace-nowrap ${
                scriptMode === 'pinyin'
                  ? 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28]'
                  : scriptMode === 'both'
                    ? 'border-[#1F7A63] bg-[#E6F4F0] text-[#1F7A63]'
                    : 'border-[#E8E1D5] bg-white text-[#5B6470]'
              }`}
            >
              {SCRIPT_MODE_LABEL[scriptMode]}
            </button>

            <button
              type="button"
              onClick={() => patchSettings({ soundEffects: state.settings.soundEffects === false })}
              title="Sonidos de respuesta"
              className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E1D5] bg-white text-[#5B6470] hover:text-[#1E242B] cursor-pointer"
            >
              {state.settings.soundEffects === false ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>

            <button
              type="button"
              onClick={() =>
                patchSettings({ speechRate: state.settings.speechRate === 1.0 ? 0.7 : 1.0 })
              }
              title="Velocidad de voz"
              className={`hidden sm:inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold transition cursor-pointer ${
                state.settings.speechRate === 0.7
                  ? 'border-[#C83E37] bg-[#FCECE9] text-[#9F2E28]'
                  : 'border-[#E8E1D5] bg-white text-[#5B6470] hover:text-[#1E242B]'
              }`}
            >
              <Snail size={13} />
              <span>{state.settings.speechRate === 0.7 ? '0.7x' : '1.0x'}</span>
            </button>

            <div className="inline-flex items-center gap-1 rounded-full bg-[#FDF5E6] px-2.5 py-1 text-xs font-bold text-[#9C6615] border border-[#F2E0BC]">
              <Flame size={14} className="text-[#D4942A]" />
              <span>{displayStreak}</span>
            </div>

            <div className="inline-flex items-center gap-1 rounded-full bg-[#E6F4F0] px-2.5 py-1 text-xs font-bold text-[#1F7A63] border border-[#C6E4D4]">
              <Sparkles size={13} />
              <span>{state.xp}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <DailySessionBar />
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E8E1D5] bg-white/95 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-6 px-1 py-1.5">
          {navItems
            .filter((n) => n.showMobile)
            .map(({ to, mobileLabel, icon: Icon, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                    isActive ? 'text-[#C83E37]' : 'text-[#5B6470]'
                  }`
                }
              >
                <span className="relative">
                  <Icon size={20} />
                  {badge > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C83E37] px-1 text-[9px] font-bold text-white">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </span>
                <span>{mobileLabel}</span>
              </NavLink>
            ))}
        </div>
      </nav>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Settings, Volume2, VolumeX, Smartphone, Eye, Globe, BookOpen, Trash2, X, Check, Sparkles, Music, Timer, ZapOff, FileText, Disc3, Play } from 'lucide-react';
import { sound, SOUND_PACK_PRESETS } from '../utils/audio';
import { useLanguage } from '../utils/i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenRules: () => void;
  onOpenPrivacy?: () => void;
  isSoundMuted: boolean;
  onToggleSound: () => void;
  timerDuration: number;
  onTimerDurationChange: (duration: number) => void;
  activeSoundPack?: string;
  onSoundPackChange?: (packId: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onOpenRules,
  onOpenPrivacy,
  isSoundMuted,
  onToggleSound,
  timerDuration,
  onTimerDurationChange,
  activeSoundPack,
  onSoundPackChange,
}) => {
  const [hapticEnabled, setHapticEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('bb_settings_haptic');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });
  const [showMoveHints, setShowMoveHints] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('bb_settings_hints');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('bb_settings_reduced_motion');
      if (saved !== null) return JSON.parse(saved);
      return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  const [sfxVolume, setSfxVolume] = useState<number>(() => sound.sfxVolume);
  const [bgmVolume, setBgmVolume] = useState<number>(() => sound.bgmVolume);
  const [bgmMuted, setBgmMuted] = useState<boolean>(() => sound.isBgmMuted);
  const [selectedSoundPack, setSelectedSoundPack] = useState<string>(
    () => activeSoundPack || sound.activeSoundPack || 'sound_wooden_traditional'
  );
  const { language, setLanguage, t } = useLanguage();
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedSoundPack(activeSoundPack || sound.activeSoundPack || 'sound_wooden_traditional');
    }
  }, [isOpen, activeSoundPack]);

  if (!isOpen) return null;

  const handleToggleHaptic = () => {
    sound.play('click');
    const next = !hapticEnabled;
    setHapticEnabled(next);
    try {
      localStorage.setItem('bb_settings_haptic', JSON.stringify(next));
    } catch { /* ignore */ }
    if (next && typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(50);
    }
  };

  const handleToggleHints = () => {
    sound.play('click');
    const next = !showMoveHints;
    setShowMoveHints(next);
    try {
      localStorage.setItem('bb_settings_hints', JSON.stringify(next));
    } catch { /* ignore */ }
  };

  const handleToggleReducedMotion = () => {
    sound.play('click');
    const next = !reducedMotion;
    setReducedMotion(next);
    try {
      localStorage.setItem('bb_settings_reduced_motion', JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('bb_settings_changed', { detail: { reducedMotion: next } }));
    } catch { /* ignore */ }
  };

  const handleSfxVolumeChange = (newVol: number) => {
    setSfxVolume(newVol);
    sound.setVolumes(newVol, bgmVolume);
    sound.play('click');
  };

  const handleBgmVolumeChange = (newVol: number) => {
    setBgmVolume(newVol);
    sound.setVolumes(sfxVolume, newVol);
  };

  const handleToggleBgm = () => {
    sound.play('click');
    const next = !bgmMuted;
    setBgmMuted(next);
    sound.setBgmMuted(next);
  };

  const handleSelectSoundPack = (packId: string) => {
    setSelectedSoundPack(packId);
    sound.setSoundPack(packId);
    onSoundPackChange?.(packId);
    sound.previewSoundPack(packId);
  };

  const handleResetData = () => {
    sound.play('click');
    localStorage.removeItem('bb_user_profile');
    localStorage.removeItem('bb_saved_accounts');
    localStorage.removeItem('bb_daily_missions');
    localStorage.removeItem('bb_local_friends');
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 dark:bg-black/85 backdrop-blur-md p-4 select-none overflow-y-auto">
      <div className="w-full max-w-md bg-[#fbf7ef] dark:bg-neutral-900 border-2 border-[#d6c4a8] dark:border-amber-500/60 rounded-[32px] p-5 text-[#1c1712] dark:text-neutral-100 shadow-[0_24px_60px_rgba(0,0,0,0.35)] dark:shadow-[0_0_50px_rgba(245,158,11,0.25)] relative my-auto animate-in zoom-in-95 duration-150 transition-colors">
        
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-[#e5d8c3] dark:border-neutral-800 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/15 dark:bg-amber-500/20 border border-amber-600/30 dark:border-amber-400/50 flex items-center justify-center text-amber-700 dark:text-amber-400">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-amber-800 dark:text-amber-300 uppercase tracking-wide flex items-center gap-1.5">
                <span>GAME SETTINGS</span>
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </h2>
              <p className="text-[10px] text-[#6d5d4b] dark:text-neutral-400 font-medium">
                Audio, Haptics &amp; Preferences
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              sound.play('click');
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-[#efe6d6] hover:bg-[#e5d8c3] dark:bg-neutral-800 dark:hover:bg-neutral-700 text-[#5c4f41] dark:text-neutral-400 hover:text-[#1c1712] dark:hover:text-white flex items-center justify-center transition border border-[#dfd2bc] dark:border-neutral-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Options Stack */}
        <div className="space-y-3 mb-5">
          {/* Sound FX Toggle & Volume Slider */}
          <div className="p-3 bg-[#f2eadb] dark:bg-neutral-950 rounded-2xl border border-[#e0d3be] dark:border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                  {isSoundMuted ? <VolumeX className="w-4 h-4 text-rose-500 dark:text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                </div>
                <div>
                  <span className="text-xs font-bold text-[#1c1712] dark:text-neutral-100 block">
                    Sound Effects (SFX)
                  </span>
                  <span className="text-[10px] text-[#6d5d4b] dark:text-neutral-400">
                    Game moves &amp; captures audio
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  onToggleSound();
                  sound.play('click');
                }}
                className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-200 ease-in-out cursor-pointer ${
                  !isSoundMuted ? 'bg-amber-500 dark:bg-amber-400' : 'bg-[#cbbba3] dark:bg-neutral-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white dark:bg-neutral-950 shadow-md transform transition-transform duration-200 ease-in-out ${
                    !isSoundMuted ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {!isSoundMuted && (
              <div className="flex items-center gap-2 pt-1 px-1">
                <span className="text-[9px] font-mono text-[#6d5d4b] dark:text-neutral-400 w-12 shrink-0">Vol: {Math.round(sfxVolume * 100)}%</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={sfxVolume}
                  onChange={(e) => handleSfxVolumeChange(parseFloat(e.target.value))}
                  className="w-full accent-amber-500 dark:accent-amber-400 h-1.5 bg-[#dfd2bc] dark:bg-neutral-800 rounded-lg cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Custom Sound Pack Switcher (Traditional Wooden Board vs Modern Arcade & More) */}
          <div className="p-3 bg-[#f2eadb] dark:bg-neutral-950 rounded-2xl border border-[#e0d3be] dark:border-neutral-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Disc3 className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#1c1712] dark:text-neutral-100 block">
                    Board Sound Pack
                  </span>
                  <span className="text-[10px] text-[#6d5d4b] dark:text-neutral-400">
                    Switch between traditional wood taps &amp; modern arcade audio
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => sound.previewSoundPack(selectedSoundPack)}
                disabled={isSoundMuted}
                className="px-2.5 py-1.5 rounded-lg bg-[#fbf7ef] hover:bg-[#e8dcc7] dark:bg-neutral-900 dark:hover:bg-neutral-800 border border-[#d6c4a8] dark:border-neutral-700 text-[11px] font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1 transition cursor-pointer disabled:opacity-40 shrink-0"
                title="Preview active sound pack"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Test</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {SOUND_PACK_PRESETS.map((pack) => {
                const isActive =
                  selectedSoundPack === pack.id ||
                  (pack.id === 'sound_wooden_traditional' && selectedSoundPack === 'sound_classic_royale');
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => handleSelectSoundPack(pack.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between gap-1 ${
                      isActive
                        ? 'bg-amber-500/15 border-amber-600 dark:border-amber-400 text-[#1c1712] dark:text-neutral-100 shadow-sm'
                        : 'bg-[#fbf7ef] dark:bg-neutral-900/70 border-[#e0d3be] dark:border-neutral-800 hover:border-amber-500/50 dark:hover:border-neutral-600 text-[#4a3e31] dark:text-neutral-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-xs font-bold truncate ${isActive ? 'text-amber-800 dark:text-amber-300' : 'text-[#1c1712] dark:text-neutral-200'}`}>
                        {pack.name}
                      </span>
                      {isActive && <Check className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />}
                    </div>
                    <span className="text-[10px] text-[#6d5d4b] dark:text-neutral-400 leading-snug line-clamp-2">
                      {pack.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Royal Darbar Ambient Music (BGM) Toggle & Volume Slider */}
          <div className="p-3 bg-[#f2eadb] dark:bg-neutral-950 rounded-2xl border border-[#e0d3be] dark:border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-purple-500/15 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 flex items-center justify-center">
                  <Music className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#1c1712] dark:text-neutral-100 flex items-center gap-1.5">
                    <span>Royal Darbar Music 🪕</span>
                  </span>
                  <span className="text-[10px] text-[#6d5d4b] dark:text-neutral-400">
                    Acoustic Tanpura drone, Sitar melody &amp; Tabla beats
                  </span>
                </div>
              </div>

              <button
                onClick={handleToggleBgm}
                className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-200 ease-in-out cursor-pointer ${
                  !bgmMuted ? 'bg-purple-500 dark:bg-purple-400' : 'bg-[#cbbba3] dark:bg-neutral-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white dark:bg-neutral-950 shadow-md transform transition-transform duration-200 ease-in-out ${
                    !bgmMuted ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {!bgmMuted && (
              <div className="flex items-center gap-2 pt-1 px-1">
                <span className="text-[9px] font-mono text-purple-700 dark:text-purple-300 w-12 shrink-0">Vol: {Math.round(bgmVolume * 100)}%</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={bgmVolume}
                  onChange={(e) => handleBgmVolumeChange(parseFloat(e.target.value))}
                  className="w-full accent-purple-500 dark:accent-purple-400 h-1.5 bg-[#dfd2bc] dark:bg-neutral-800 rounded-lg cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Haptic Vibration Toggle */}
          <div className="p-3 bg-[#f2eadb] dark:bg-neutral-950 rounded-2xl border border-[#e0d3be] dark:border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/15 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 flex items-center justify-center">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#1c1712] dark:text-neutral-100 block">
                  Haptic Vibration
                </span>
                <span className="text-[10px] text-[#6d5d4b] dark:text-neutral-400">
                  Touch vibration on piece moves
                </span>
              </div>
            </div>

            <button
              onClick={handleToggleHaptic}
              className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-200 ease-in-out cursor-pointer ${
                hapticEnabled ? 'bg-cyan-500 dark:bg-cyan-400' : 'bg-[#cbbba3] dark:bg-neutral-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white dark:bg-neutral-950 shadow-md transform transition-transform duration-200 ease-in-out ${
                  hapticEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Show Move Highlights Toggle */}
          <div className="p-3 bg-[#f2eadb] dark:bg-neutral-950 rounded-2xl border border-[#e0d3be] dark:border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                <Eye className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#1c1712] dark:text-neutral-100 block">
                  Move Highlights
                </span>
                <span className="text-[10px] text-[#6d5d4b] dark:text-neutral-400">
                  Highlight legal board steps
                </span>
              </div>
            </div>

            <button
              onClick={handleToggleHints}
              className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-200 ease-in-out cursor-pointer ${
                showMoveHints ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-[#cbbba3] dark:bg-neutral-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white dark:bg-neutral-950 shadow-md transform transition-transform duration-200 ease-in-out ${
                  showMoveHints ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Reduced Motion Toggle */}
          <div className="p-3 bg-[#f2eadb] dark:bg-neutral-950 rounded-2xl border border-[#e0d3be] dark:border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-500/15 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 flex items-center justify-center">
                <ZapOff className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#1c1712] dark:text-neutral-100 block">
                  Reduced Motion
                </span>
                <span className="text-[10px] text-[#6d5d4b] dark:text-neutral-400">
                  Minimize board &amp; effects animations
                </span>
              </div>
            </div>

            <button
              onClick={handleToggleReducedMotion}
              className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-200 ease-in-out cursor-pointer ${
                reducedMotion ? 'bg-indigo-500 dark:bg-indigo-400' : 'bg-[#cbbba3] dark:bg-neutral-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white dark:bg-neutral-950 shadow-md transform transition-transform duration-200 ease-in-out ${
                  reducedMotion ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Turn Timer Selector */}
          <div className="p-3 bg-[#f2eadb] dark:bg-neutral-950 rounded-2xl border border-[#e0d3be] dark:border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                <Timer className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#1c1712] dark:text-neutral-100 block">
                  Turn Timer
                </span>
                <span className="text-[10px] text-[#6d5d4b] dark:text-neutral-400">
                  Time per move limit
                </span>
              </div>
            </div>

            <div className="flex gap-1 bg-[#e6dac5] dark:bg-neutral-900 p-1 rounded-xl border border-[#d6c4a8] dark:border-neutral-800">
              <button
                onClick={() => {
                  sound.play('click');
                  onTimerDurationChange(30);
                }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition cursor-pointer ${
                  timerDuration === 30
                    ? 'bg-amber-500 dark:bg-amber-400 text-[#120e09] shadow-sm'
                    : 'text-[#6d5d4b] dark:text-neutral-400 hover:text-[#1c1712] dark:hover:text-white'
                }`}
              >
                30s
              </button>
              <button
                onClick={() => {
                  sound.play('click');
                  onTimerDurationChange(60);
                }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition cursor-pointer ${
                  timerDuration === 60
                    ? 'bg-amber-500 dark:bg-amber-400 text-[#120e09] shadow-sm'
                    : 'text-[#6d5d4b] dark:text-neutral-400 hover:text-[#1c1712] dark:hover:text-white'
                }`}
              >
                60s
              </button>
              <button
                onClick={() => {
                  sound.play('click');
                  onTimerDurationChange(0);
                }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition cursor-pointer ${
                  timerDuration === 0
                    ? 'bg-rose-500 text-white font-black shadow-sm'
                    : 'text-[#6d5d4b] dark:text-neutral-400 hover:text-[#1c1712] dark:hover:text-white'
                }`}
              >
                OFF ♾️
              </button>
            </div>
          </div>

          {/* Language Selection */}
          <div className="p-3 bg-[#f2eadb] dark:bg-neutral-950 rounded-2xl border border-[#e0d3be] dark:border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-purple-500/15 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 flex items-center justify-center">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#1c1712] dark:text-neutral-100 block">
                  Language
                </span>
                <span className="text-[10px] text-[#6d5d4b] dark:text-neutral-400">
                  UI Display Language
                </span>
              </div>
            </div>

            <div className="flex gap-1 bg-[#e6dac5] dark:bg-neutral-900 p-1 rounded-xl border border-[#d6c4a8] dark:border-neutral-800">
              {([
                { id: 'EN', label: 'EN' },
                { id: 'HINGLISH', label: 'Hinglish' },
                { id: 'HI', label: 'हिंदी' },
                { id: 'NE', label: 'नेपाली' },
              ] as const).map((langOpt) => (
                <button
                  key={langOpt.id}
                  type="button"
                  onClick={() => {
                    sound.play('click');
                    setLanguage(langOpt.id);
                  }}
                  className={`px-2 py-0.5 rounded-lg text-[9px] font-bold cursor-pointer transition ${
                    language === langOpt.id
                      ? 'bg-amber-500 dark:bg-amber-400 text-[#120e09]'
                      : 'text-[#6d5d4b] dark:text-neutral-400 hover:text-[#1c1712] dark:hover:text-white'
                  }`}
                >
                  {langOpt.label}
                </button>
              ))}
            </div>
          </div>

          {/* PWA Install App Button */}
          <PWAInstallButton />

          {/* Game Rules Button */}
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onClose();
              onOpenRules();
            }}
            className="w-full p-3 bg-[#f2eadb] hover:bg-[#e8dcc7] dark:bg-neutral-950 dark:hover:bg-neutral-850 rounded-2xl border border-[#e0d3be] dark:border-neutral-800 flex items-center justify-between text-left transition cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-500/15 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#1c1712] dark:text-neutral-100 block">
                  {t('howToPlay')}
                </span>
                <span className="text-[10px] text-[#6d5d4b] dark:text-neutral-400">
                  Master Tiger &amp; Goat strategies
                </span>
              </div>
            </div>
            <span className="text-xs text-[#6d5d4b] dark:text-neutral-400 font-mono">→</span>
          </button>

          {/* Privacy Policy & Terms */}
          {onOpenPrivacy && (
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                onOpenPrivacy();
              }}
              className="w-full p-3 bg-[#f2eadb] hover:bg-[#e8dcc7] dark:bg-neutral-950 dark:hover:bg-neutral-850 rounded-2xl border border-[#e0d3be] dark:border-neutral-800 flex items-center justify-between text-left transition cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#1c1712] dark:text-neutral-100 block">
                    {t('privacyPolicy')}
                  </span>
                  <span className="text-[10px] text-[#6d5d4b] dark:text-neutral-400">
                    Data Safety · Fair Play · Cloud Storage
                  </span>
                </div>
              </div>
              <span className="text-xs text-[#6d5d4b] dark:text-neutral-400 font-mono">→</span>
            </button>
          )}

          {/* Reset Saved Game Data */}
          {!showResetConfirm ? (
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                setShowResetConfirm(true);
              }}
              className="w-full p-2.5 bg-red-100/80 hover:bg-red-200/80 dark:bg-red-950/40 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 rounded-2xl border border-red-300 dark:border-red-500/30 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Saved Progress
            </button>
          ) : (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/80 border border-rose-400 dark:border-rose-500/60 rounded-2xl text-center space-y-2">
              <span className="text-xs font-black text-rose-800 dark:text-rose-200 block">
                Reset all saved coins, skins and local progress?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleResetData}
                  className="flex-1 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-black rounded-xl cursor-pointer"
                >
                  YES, RESET
                </button>
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="flex-1 py-1.5 bg-[#e6dac5] dark:bg-neutral-800 text-[#4a3e31] dark:text-neutral-300 text-xs font-bold rounded-xl cursor-pointer"
                >
                  CANCEL
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Footer Version Info */}
        <div className="pt-3 border-t border-[#e5d8c3] dark:border-neutral-800 text-center flex flex-col items-center">
          <span className="text-xs font-black text-amber-800 dark:text-amber-300 tracking-widest font-mono">
            BAGH BAKRI ARENA
          </span>
          <span className="text-[9px] font-mono text-[#7b6b57] dark:text-neutral-500 mt-0.5">
            v3.1.0 · Royal Kinetic Edition
          </span>
        </div>

      </div>
    </div>
  );
};

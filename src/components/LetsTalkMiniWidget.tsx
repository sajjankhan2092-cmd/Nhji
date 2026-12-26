import React from 'react';
import { Mic, MicOff, Volume2, VolumeX, Radio } from 'lucide-react';
import { sound } from '../utils/audio';

interface LetsTalkMiniWidgetProps {
  isVoiceActive: boolean;
  isMicOn: boolean;
  isSpeakerOn: boolean;
  isLocalSpeaking: boolean;
  isRemoteSpeaking: boolean;
  onOpenModal: () => void;
  onToggleMic: () => void;
  onToggleSpeaker: () => void;
}

export const LetsTalkMiniWidget: React.FC<LetsTalkMiniWidgetProps> = ({
  isVoiceActive,
  isMicOn,
  isSpeakerOn,
  isLocalSpeaking,
  isRemoteSpeaking,
  onOpenModal,
  onToggleMic,
  onToggleSpeaker,
}) => {
  return (
    <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#fbf7ef]/95 border border-[#d6c4a8] shadow-md backdrop-blur-sm">
      {/* Main Let's Talk Button */}
      <button
        type="button"
        onClick={() => {
          sound.play('click');
          onOpenModal();
        }}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#f3ead9] hover:bg-[#ebdec6] text-[#1c1712] border border-[#d6c4a8] text-xs font-bold transition active:scale-95 cursor-pointer"
        title="Open Live Voice Settings"
      >
        <Radio
          className={`w-3.5 h-3.5 ${
            isVoiceActive
              ? isLocalSpeaking || isRemoteSpeaking
                ? 'text-emerald-700 animate-pulse'
                : 'text-amber-700'
              : 'text-[#7b6b57]'
          }`}
        />
        <span className="tracking-tight font-black text-[11px]">
          {isVoiceActive ? (isLocalSpeaking ? 'Speaking' : 'Voice On') : "Let's Talk"}
        </span>
        {isVoiceActive && (
          <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
        )}
      </button>

      {/* Direct 1-Tap Mic & Speaker Controls */}
      {isVoiceActive && (
        <>
          <button
            type="button"
            onClick={onToggleMic}
            className={`p-1.5 rounded-xl border transition active:scale-95 cursor-pointer ${
              isMicOn
                ? isLocalSpeaking
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-emerald-100 text-emerald-800 border-emerald-500/50'
                : 'bg-rose-100 text-rose-700 border-rose-400/60'
            }`}
            title={isMicOn ? 'Mute Mic' : 'Unmute Mic'}
            aria-label={isMicOn ? 'Mute Mic' : 'Unmute Mic'}
          >
            {isMicOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onToggleSpeaker}
            className={`p-1.5 rounded-xl border transition active:scale-95 cursor-pointer ${
              isSpeakerOn
                ? isRemoteSpeaking
                  ? 'bg-amber-500 text-[#1c1712] border-amber-700'
                  : 'bg-amber-100 text-amber-900 border-amber-500/50'
                : 'bg-[#efe5d4] text-[#7b6b57] border-[#d6c4a8]'
            }`}
            title={isSpeakerOn ? 'Mute Speaker' : 'Unmute Speaker'}
            aria-label={isSpeakerOn ? 'Mute Speaker' : 'Unmute Speaker'}
          >
            {isSpeakerOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </>
      )}
    </div>
  );
};

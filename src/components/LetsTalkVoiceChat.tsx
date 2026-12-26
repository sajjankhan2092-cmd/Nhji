import React, { useState, useEffect, useRef, useCallback, forwardRef, useImperativeHandle } from 'react';
import Peer from 'peerjs';
import { Mic, MicOff, Volume2, VolumeX, Radio, PhoneCall, PhoneOff, ShieldCheck, X } from 'lucide-react';
import { sound } from '../utils/audio';

export interface LetsTalkVoiceState {
  isMicOn: boolean;
  isSpeakerOn: boolean;
  isSpeaking: boolean;
  isRemoteSpeaking: boolean;
  isConnected: boolean;
}

export interface LetsTalkVoiceHandle {
  toggleMic: () => void;
  toggleSpeaker: () => void;
  startVoice: () => Promise<void>;
}

interface LetsTalkVoiceChatProps {
  peer: Peer | null;
  remotePeerId: string | null;
  sendNetworkData: (payload: any) => void;
  isOnlineOrPrivate: boolean;
  opponentName: string;
  isOpen: boolean;
  onClose: () => void;
  onVoiceStateChange?: (state: LetsTalkVoiceState) => void;
}

export const LetsTalkVoiceChat = forwardRef<LetsTalkVoiceHandle, LetsTalkVoiceChatProps>(({
  peer,
  remotePeerId,
  sendNetworkData,
  opponentName,
  isOpen,
  onClose,
  onVoiceStateChange,
}, ref) => {
  const [isVoiceActive, setIsVoiceActive] = useState<boolean>(false);
  const [isMicOn, setIsMicOn] = useState<boolean>(true);
  const [isSpeakerOn, setIsSpeakerOn] = useState<boolean>(true);
  const [volume, setVolume] = useState<number>(100);
  const [voiceStatus, setVoiceStatus] = useState<'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'ERROR'>('DISCONNECTED');
  const [statusMessage, setStatusMessage] = useState<string>('Voice talk ready for online & friend matches');

  const [isLocalSpeaking, setIsLocalSpeaking] = useState<boolean>(false);
  const [isRemoteSpeaking, setIsRemoteSpeaking] = useState<boolean>(false);

  const isVoiceActiveRef = useRef<boolean>(false);
  const isMicOnRef = useRef<boolean>(true);
  const isSpeakerOnRef = useRef<boolean>(true);
  const volumeRef = useRef<number>(100);

  useEffect(() => {
    isVoiceActiveRef.current = isVoiceActive;
  }, [isVoiceActive]);

  useEffect(() => {
    isMicOnRef.current = isMicOn;
  }, [isMicOn]);

  useEffect(() => {
    isSpeakerOnRef.current = isSpeakerOn;
  }, [isSpeakerOn]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  const localStreamRef = useRef<MediaStream | null>(null);
  const mediaCallRef = useRef<any>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const remoteSpeakingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioPlaybackCtxRef = useRef<AudioContext | null>(null);

  // Escape key closes modal cleanly
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Notify parent of voice status for in-game badges & mini widget
  useEffect(() => {
    onVoiceStateChange?.({
      isMicOn: isVoiceActive && isMicOn,
      isSpeakerOn,
      isSpeaking: isLocalSpeaking,
      isRemoteSpeaking,
      isConnected: voiceStatus === 'CONNECTED',
    });
  }, [isVoiceActive, isMicOn, isSpeakerOn, isLocalSpeaking, isRemoteSpeaking, voiceStatus, onVoiceStateChange]);

  const stopAudioChunkRelay = () => {
    if (mediaRecorderRef.current) {
      try {
        if (mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        /* ignore */
      }
      mediaRecorderRef.current = null;
    }
  };

  const stopVoice = useCallback(() => {
    stopAudioChunkRelay();

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (remoteSpeakingTimerRef.current) {
      clearTimeout(remoteSpeakingTimerRef.current);
      remoteSpeakingTimerRef.current = null;
    }

    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch {
        /* ignore */
      }
      audioContextRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (mediaCallRef.current) {
      try {
        mediaCallRef.current.close();
      } catch {
        /* ignore */
      }
      mediaCallRef.current = null;
    }

    isVoiceActiveRef.current = false;
    setIsVoiceActive(false);
    setVoiceStatus('DISCONNECTED');
    setIsLocalSpeaking(false);
    setIsRemoteSpeaking(false);
    setStatusMessage('Voice channel disconnected');
  }, []);

  // Voice activity (speech level) detector using live refs so mute state is always fresh
  const setupAudioAnalyzer = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      audioContextRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const checkVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        const speakingNow = avg > 16 && isMicOnRef.current && isVoiceActiveRef.current;

        setIsLocalSpeaking((prev) => {
          if (prev !== speakingNow) {
            sendNetworkData({ type: 'VOICE_TALKING', isSpeaking: speakingNow });
          }
          return speakingNow;
        });

        animFrameRef.current = requestAnimationFrame(checkVolume);
      };

      checkVolume();
    } catch (err) {
      console.warn('Audio analyzer setup error:', err);
    }
  };

  const callRemotePeer = useCallback(
    (targetPeerId: string, stream: MediaStream) => {
      if (!peer || !targetPeerId) return;
      try {
        if (mediaCallRef.current) {
          try {
            mediaCallRef.current.close();
          } catch {
            /* ignore */
          }
        }
        const call = peer.call(targetPeerId, stream);
        mediaCallRef.current = call;

        call.on('stream', (remoteStream: MediaStream) => {
          if (remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = remoteStream;
            remoteAudioRef.current.muted = !isSpeakerOnRef.current;
            remoteAudioRef.current.volume = volumeRef.current / 100;
            remoteAudioRef.current.play().catch((err) => console.warn('Audio play warning:', err));
          }
        });
      } catch (err) {
        console.warn('PeerJS call error:', err);
      }
    },
    [peer]
  );

  useEffect(() => {
    if (isVoiceActive && localStreamRef.current && peer && remotePeerId) {
      callRemotePeer(remotePeerId, localStreamRef.current);
    }
  }, [isVoiceActive, peer, remotePeerId, callRemotePeer]);

  // Network Audio Relay Fallback using live refs (prevents stale closures)
  const startAudioChunkRelay = (stream: MediaStream) => {
    try {
      if (!window.MediaRecorder) return;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')
        ? 'audio/ogg;codecs=opus'
        : 'audio/webm';

      const mediaRecorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 16000 });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0 && isVoiceActiveRef.current && isMicOnRef.current) {
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64data = reader.result as string;
            sendNetworkData({ type: 'VOICE_AUDIO_CHUNK', chunk: base64data });
          };
          reader.readAsDataURL(e.data);
        }
      };

      mediaRecorder.start(250);
    } catch (err) {
      console.warn('MediaRecorder relay setup failed:', err);
    }
  };

  const playIncomingAudioChunk = useCallback(async (base64Chunk: string) => {
    if (!isSpeakerOnRef.current) return;
    try {
      if (!audioPlaybackCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioPlaybackCtxRef.current = new AudioCtx();
      }
      const ctx = audioPlaybackCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const res = await fetch(base64Chunk);
      const arrayBuffer = await res.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;

      const gainNode = ctx.createGain();
      gainNode.gain.value = volumeRef.current / 100;

      source.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start(0);

      setIsRemoteSpeaking(true);
      if (remoteSpeakingTimerRef.current) {
        clearTimeout(remoteSpeakingTimerRef.current);
      }
      remoteSpeakingTimerRef.current = setTimeout(() => {
        setIsRemoteSpeaking(false);
      }, 400);
    } catch {
      /* ignore audio decode error if partial chunk */
    }
  }, []);

  const startVoice = useCallback(async () => {
    try {
      sound.play('click');
      setVoiceStatus('CONNECTING');
      setStatusMessage('Requesting microphone access...');

      if (remoteAudioRef.current) {
        remoteAudioRef.current.muted = false;
        remoteAudioRef.current.play().catch(() => {});
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      localStreamRef.current = stream;
      isVoiceActiveRef.current = true;
      isMicOnRef.current = true;
      setIsVoiceActive(true);
      setIsMicOn(true);
      setVoiceStatus('CONNECTED');
      setStatusMessage('Mic active — talking with ' + (opponentName || 'Opponent'));

      setupAudioAnalyzer(stream);
      startAudioChunkRelay(stream);

      if (remotePeerId) {
        callRemotePeer(remotePeerId, stream);
      }

      sendNetworkData({ type: 'VOICE_JOINED', peerId: peer?.id || 'voice_peer' });
    } catch (err: unknown) {
      const error = err as { name?: string };
      console.error('Mic access error:', err);
      setVoiceStatus('ERROR');
      setStatusMessage(
        error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError'
          ? 'Mic permission denied. Site settings me microphone allow karein.'
          : 'Microphone access nahi ho paya. Device check karein.'
      );
    }
  }, [opponentName, remotePeerId, callRemotePeer, peer, sendNetworkData]);

  const toggleMic = useCallback(() => {
    sound.play('click');
    if (!localStreamRef.current) {
      startVoice();
      return;
    }
    const newMicState = !isMicOnRef.current;
    localStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = newMicState;
    });
    isMicOnRef.current = newMicState;
    setIsMicOn(newMicState);
    if (!newMicState) setIsLocalSpeaking(false);
    sendNetworkData({ type: 'VOICE_TALKING', isSpeaking: false });
  }, [sendNetworkData, startVoice]);

  const toggleSpeaker = useCallback(() => {
    sound.play('click');
    const newSpeakerState = !isSpeakerOnRef.current;
    isSpeakerOnRef.current = newSpeakerState;
    setIsSpeakerOn(newSpeakerState);
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = !newSpeakerState;
    }
  }, []);

  useImperativeHandle(ref, () => ({
    toggleMic,
    toggleSpeaker,
    startVoice,
  }), [toggleMic, toggleSpeaker, startVoice]);

  // Incoming PeerJS call
  useEffect(() => {
    if (!peer) return;

    const handleIncomingCall = (call: any) => {
      if (localStreamRef.current) {
        call.answer(localStreamRef.current);
      } else {
        call.answer();
      }

      mediaCallRef.current = call;
      call.on('stream', (remoteStream: MediaStream) => {
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
          remoteAudioRef.current.muted = !isSpeakerOnRef.current;
          remoteAudioRef.current.volume = volumeRef.current / 100;
          remoteAudioRef.current.play().catch((err) => console.warn('Incoming stream audio warning:', err));
        }
      });
    };

    peer.on('call', handleIncomingCall);
    return () => {
      peer.off('call', handleIncomingCall);
    };
  }, [peer]);

  // Incoming voice relay signals
  useEffect(() => {
    const handleNetworkVoiceSignal = (data: any) => {
      if (data?.type === 'VOICE_TALKING') {
        setIsRemoteSpeaking(Boolean(data.isSpeaking));
      } else if (data?.type === 'VOICE_AUDIO_CHUNK' && data.chunk) {
        playIncomingAudioChunk(data.chunk);
      } else if (data?.type === 'VOICE_JOINED' && isVoiceActiveRef.current && localStreamRef.current && peer && data.peerId) {
        callRemotePeer(data.peerId, localStreamRef.current);
      }
    };

    const onVoiceMsg = (e: CustomEvent) => handleNetworkVoiceSignal(e.detail);
    window.addEventListener('lets_talk_network', onVoiceMsg as EventListener);
    return () => {
      window.removeEventListener('lets_talk_network', onVoiceMsg as EventListener);
    };
  }, [peer, callRemotePeer, playIncomingAudioChunk]);

  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.volume = volume / 100;
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      stopVoice();
    };
  }, [stopVoice]);

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay playsInline controls={false} className="hidden" />

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1c1712]/55 backdrop-blur-sm"
          onClick={onClose}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-3xl bg-[#fbf7ef] border border-[#d6c4a8] p-5 shadow-2xl overflow-hidden flex flex-col gap-4 text-[#1c1712]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#e5d8c3] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-amber-100 border border-amber-500/40 flex items-center justify-center">
                  <Radio className={`w-5 h-5 text-amber-700 ${voiceStatus === 'CONNECTED' ? 'animate-pulse' : ''}`} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-base font-black text-[#1c1712] tracking-tight font-royal">Let's Talk</h3>
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/40">
                      LIVE VOICE
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6d5d4b] font-medium">Match ke dauran sidhe baat karein</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  onClose();
                }}
                aria-label="Close voice panel"
                className="w-8 h-8 rounded-full bg-[#efe5d4] hover:bg-[#e5d7bf] text-[#5c4f41] hover:text-[#1c1712] flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Connection Status Box */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#f3ead9] border border-[#dfd2bc]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-3 h-3 rounded-full shrink-0 ${
                    voiceStatus === 'CONNECTED'
                      ? 'bg-emerald-600'
                      : voiceStatus === 'CONNECTING'
                      ? 'bg-amber-500 animate-pulse'
                      : voiceStatus === 'ERROR'
                      ? 'bg-rose-600'
                      : 'bg-[#a89882]'
                  }`}
                />
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-[#1c1712] truncate">
                    {voiceStatus === 'CONNECTED'
                      ? `Connected with ${opponentName || 'Opponent'}`
                      : voiceStatus === 'CONNECTING'
                      ? 'Connecting voice...'
                      : voiceStatus === 'ERROR'
                      ? 'Microphone Permission Needed'
                      : 'Voice Chat Ready'}
                  </span>
                  <span className="text-[11px] text-[#6d5d4b] truncate">{statusMessage}</span>
                </div>
              </div>
            </div>

            {/* Speaking Status Cards */}
            <div className="grid grid-cols-2 gap-3">
              {/* You */}
              <div className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-[#f5efe3] border border-[#dfd2bc]">
                <div
                  className={`w-12 h-12 rounded-full bg-[#fbf7ef] flex items-center justify-center border-2 transition ${
                    isLocalSpeaking
                      ? 'border-emerald-600 shadow-sm scale-105'
                      : 'border-[#d6c4a8]'
                  }`}
                >
                  {isMicOn ? (
                    <Mic className={`w-5 h-5 ${isVoiceActive ? 'text-emerald-700' : 'text-[#6d5d4b]'}`} />
                  ) : (
                    <MicOff className="w-5 h-5 text-rose-600" />
                  )}
                </div>
                <span className="text-xs font-bold text-[#1c1712]">You</span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#efe5d4] text-[#5c4f41] border border-[#d6c4a8]">
                  {!isVoiceActive ? 'Offline' : !isMicOn ? 'Muted' : isLocalSpeaking ? 'Speaking' : 'Listening'}
                </span>
              </div>

              {/* Opponent */}
              <div className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-[#f5efe3] border border-[#dfd2bc]">
                <div
                  className={`w-12 h-12 rounded-full bg-[#fbf7ef] flex items-center justify-center border-2 transition ${
                    isRemoteSpeaking
                      ? 'border-amber-600 shadow-sm scale-105'
                      : 'border-[#d6c4a8]'
                  }`}
                >
                  {isSpeakerOn ? (
                    <Volume2 className={`w-5 h-5 ${isRemoteSpeaking ? 'text-amber-700' : 'text-[#6d5d4b]'}`} />
                  ) : (
                    <VolumeX className="w-5 h-5 text-rose-600" />
                  )}
                </div>
                <span className="text-xs font-bold text-[#1c1712] truncate max-w-[100px]">
                  {opponentName || 'Opponent'}
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#efe5d4] text-[#5c4f41] border border-[#d6c4a8]">
                  {isRemoteSpeaking ? 'Speaking' : isSpeakerOn ? 'Ready' : 'Muted'}
                </span>
              </div>
            </div>

            {/* Controls */}
            {isVoiceActive ? (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={toggleMic}
                    className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-bold text-xs transition active:scale-95 cursor-pointer border ${
                      isMicOn
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-sm'
                        : 'bg-rose-100 hover:bg-rose-200 text-rose-700 border-rose-400/60'
                    }`}
                  >
                    {isMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                    <span>{isMicOn ? 'Mic: ON' : 'Mic: MUTED'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleSpeaker}
                    className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-bold text-xs transition active:scale-95 cursor-pointer border ${
                      isSpeakerOn
                        ? 'bg-amber-600 hover:bg-amber-700 text-white border-amber-700 shadow-sm'
                        : 'bg-[#efe5d4] text-[#6d5d4b] border-[#d6c4a8]'
                    }`}
                  >
                    {isSpeakerOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    <span>{isSpeakerOn ? 'Speaker: ON' : 'Speaker: OFF'}</span>
                  </button>
                </div>

                {/* Volume Slider */}
                <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[#f3ead9] border border-[#dfd2bc]">
                  <Volume2 className="w-4 h-4 text-[#6d5d4b] shrink-0" />
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="w-full accent-amber-600 cursor-pointer h-1.5 bg-[#d6c4a8] rounded-lg"
                  />
                  <span className="text-xs font-mono tabular-nums font-bold text-amber-800 w-9 text-right">
                    {volume}%
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    sound.play('click');
                    stopVoice();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-bold border border-rose-400/60 transition active:scale-95 cursor-pointer"
                >
                  <PhoneOff className="w-4 h-4" />
                  <span>Leave Voice Channel</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startVoice}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-black tracking-wide shadow-md transition active:scale-95 cursor-pointer"
              >
                <PhoneCall className="w-5 h-5" />
                <span>START LIVE VOICE</span>
              </button>
            )}

            <div className="flex items-center justify-center gap-1.5 pt-0.5 text-[10px] text-[#7b6b57]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>Direct Peer Audio + Relay Backup</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
});
LetsTalkVoiceChat.displayName = 'LetsTalkVoiceChat';

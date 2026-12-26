import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { sound } from '../utils/audio';

interface EmojiReactionsProps {
  onSendEmoji: (emoji: string) => void;
  floatingEmoji: string | null;
  onSendQuickChat?: (text: string) => void;
}

const EMOJIS = ['🔥', '😂', '👍', '👏', '🎯'];

const QUICK_PHRASES = [
  { id: 'qp1', label: 'Badiya Chaal!', message: '🎯 Badiya chaal!' },
  { id: 'qp2', label: 'Bachke! 🐯', message: '🐯 Bachke rehna!' },
  { id: 'qp3', label: 'Jaldi Chalo', message: '⏰ Jaldi chalo!' },
  { id: 'qp4', label: 'GG 🤝', message: '🤝 Good Game!' },
];

export const EmojiReactions: React.FC<EmojiReactionsProps> = ({
  onSendEmoji,
  floatingEmoji,
  onSendQuickChat,
}) => {
  const lastQuickChatAtRef = useRef<number>(0);

  const handleQuickPhrase = (message: string) => {
    const now = Date.now();
    if (now - lastQuickChatAtRef.current < 800) return;
    lastQuickChatAtRef.current = now;
    sound.play('click');
    onSendQuickChat?.(message);
  };

  return (
    <div className="relative w-full max-w-md mx-auto my-1 flex flex-col gap-1.5">
      {/* Floating Animated Reaction */}
      <AnimatePresence>
        {floatingEmoji && (
          <motion.div
            key={floatingEmoji + Date.now()}
            initial={{ opacity: 0, y: 0, scale: 0.6 }}
            animate={{ opacity: 1, y: -90, scale: 1.4 }}
            exit={{ opacity: 0, y: -145, scale: 1 }}
            transition={{ duration: 1.0, ease: 'easeOut' }}
            className="absolute left-1/2 -top-10 -translate-x-1/2 text-5xl pointer-events-none z-50"
          >
            {floatingEmoji}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1-Tap Quick Chat Phrases + Instant Reactions */}
      <div className="flex flex-col gap-1.5 p-2 bg-[#fbf7ef]/95 border border-[#dfd2bc] rounded-2xl shadow-sm">
        {onSendQuickChat && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            {QUICK_PHRASES.map((phrase) => (
              <button
                type="button"
                key={phrase.id}
                onClick={() => handleQuickPhrase(phrase.message)}
                className="px-2.5 py-1 rounded-xl bg-[#f3ead9] hover:bg-amber-100 border border-[#d6c4a8] hover:border-amber-500/60 text-[#1c1712] text-[11px] font-bold whitespace-nowrap shrink-0 transition active:scale-95 cursor-pointer"
              >
                {phrase.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-around border-t border-[#ece0cc] pt-1">
          {EMOJIS.map((emoji) => (
            <button
              type="button"
              key={emoji}
              onClick={() => {
                sound.play('click');
                onSendEmoji(emoji);
              }}
              aria-label={`Send ${emoji} reaction`}
              className="px-2.5 py-0.5 text-lg hover:scale-125 transition-transform active:scale-90 cursor-pointer"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Send, X, Smile, Zap } from 'lucide-react';
import { sound } from '../utils/audio';
import { UserProfile, OpponentProfile } from '../types';
import { getSkinById } from '../data/cosmeticsData';

export interface ChatMessage {
  id: string;
  sender: 'ME' | 'OPPONENT';
  senderName: string;
  text: string;
  timestamp: number;
}

interface InGameChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  user: UserProfile;
  opponent: OpponentProfile;
  equippedChatTheme?: string;
}

const PRESET_TAUNTS = [
  { id: '1', emoji: '🧠', text: 'Soch samajhkar chaal chalo!' },
  { id: '2', emoji: '🐯', text: 'Tiger ready hai shikar ke liye!' },
  { id: '3', emoji: '🐑', text: 'Bakri power! Jaal me phans gaye!' },
  { id: '4', emoji: '🎯', text: 'Badiya chaal!' },
  { id: '5', emoji: '⏰', text: 'Jaldi chalo, time chal raha hai!' },
  { id: '6', emoji: '😂', text: 'Phans gaye tiger babu!' },
  { id: '7', emoji: '🤝', text: 'Good Game, well played!' },
  { id: '8', emoji: '👑', text: 'Jeet humari hi hogi!' },
];

export const InGameChatModal: React.FC<InGameChatModalProps> = ({
  isOpen,
  onClose,
  messages,
  onSendMessage,
  user,
  opponent,
  equippedChatTheme,
}) => {
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const activeThemeId = equippedChatTheme || user.equipped?.chat_theme;
  const themeItem = activeThemeId ? getSkinById(activeThemeId) : null;
  const useCustomTheme = Boolean(themeItem && !themeItem.isDefault && themeItem.bgGradient);
  const myBubbleClass = useCustomTheme
    ? `${themeItem?.bgGradient} font-semibold`
    : 'bg-amber-600 text-white font-semibold';

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSend = (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;
    sound.play('click');
    onSendMessage(text.trim());
    if (!textToSend) setInputText('');
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#1c1712]/55 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md h-[540px] max-h-[88vh] bg-[#fbf7ef] border border-[#d6c4a8] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-[#1c1712]"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 bg-[#f3ead9] border-b border-[#dfd2bc]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-amber-100 border border-amber-500/40 flex items-center justify-center text-amber-800">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#1c1712] font-royal flex items-center gap-1.5">
                  Match Chat
                </h3>
                <p className="text-[11px] text-[#6d5d4b]">
                  Talking with <span className="text-[#1c1712] font-semibold">{opponent.name}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.play('click');
                onClose();
              }}
              aria-label="Close chat"
              className="p-2 text-[#6d5d4b] hover:text-[#1c1712] bg-[#e9dcc6] hover:bg-[#dfd0b6] rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Taunts Bar */}
          <div className="px-3 py-2.5 bg-[#f7f1e5] border-b border-[#e5d8c3] overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-1.5 w-max">
              <div className="flex items-center gap-1 text-[10px] font-bold text-amber-800 uppercase tracking-wider pr-2 border-r border-[#d6c4a8] shrink-0">
                <Zap className="w-3 h-3" /> Quick:
              </div>
              {PRESET_TAUNTS.map((taunt) => (
                <button
                  type="button"
                  key={taunt.id}
                  onClick={() => handleSend(`${taunt.emoji} ${taunt.text}`)}
                  className="px-2.5 py-1 bg-[#fbf7ef] hover:bg-amber-100 hover:border-amber-500/60 text-[#1c1712] text-xs font-medium rounded-xl border border-[#d6c4a8] shrink-0 flex items-center gap-1 transition active:scale-95 cursor-pointer"
                >
                  <span>{taunt.emoji}</span>
                  <span>{taunt.text}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#f5f0e6]">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#7b6b57]">
                <Smile className="w-10 h-10 mb-2 opacity-60 text-amber-600" />
                <p className="text-xs font-bold text-[#4a3e31]">Abhi koi message nahi hai</p>
                <p className="text-[11px] text-[#7b6b57] mt-1">
                  Upar quick message dabakar ya neeche likhkar baat shuru karein!
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.sender === 'ME';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} space-y-1`}
                  >
                    <span className="text-[10px] text-[#7b6b57] font-mono px-1">
                      {msg.senderName} •{' '}
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <div
                      className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed shadow-sm ${
                        isMe
                          ? `${myBubbleClass} rounded-tr-xs`
                          : 'bg-[#fbf7ef] text-[#1c1712] border border-[#d6c4a8] rounded-tl-xs font-medium'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Footer */}
          <div className="p-3 bg-[#f3ead9] border-t border-[#dfd2bc] flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSend();
              }}
              placeholder="Message likhein..."
              className="flex-1 bg-[#fbf7ef] border border-[#d6c4a8] text-[#1c1712] placeholder-[#8c7b67] text-xs rounded-2xl px-3.5 py-3 focus:outline-none focus:border-amber-600 transition"
            />
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={!inputText.trim()}
              aria-label="Send message"
              className="p-3 bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white font-bold rounded-2xl transition active:scale-95 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

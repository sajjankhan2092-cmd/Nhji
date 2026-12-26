import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, AlertTriangle, X, Play } from 'lucide-react';
import { sound } from '../utils/audio';

interface ExitConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isVsComputer: boolean;
  isPassAndPlay: boolean;
  bet?: number;
}

export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isVsComputer,
  isPassAndPlay,
  bet = 0,
}) => {
  if (!isOpen) return null;

  const isLiveOnline = !isVsComputer && !isPassAndPlay;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-sm bg-[#fbf7ef] border-2 border-[#d6c4a8] rounded-3xl p-6 shadow-2xl overflow-hidden text-center"
        >
          {/* Close button */}
          <button
            type="button"
            id="exit-modal-close-btn"
            onClick={() => {
              sound.play('click');
              onClose();
            }}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-[#efe6d6] hover:bg-[#e5d8c1] text-[#5c4f41] transition border border-[#d6c7ae] cursor-pointer"
            title="Cancel"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Icon Badge */}
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-rose-100 border border-rose-300 flex items-center justify-center text-rose-600 shadow-inner">
            <AlertTriangle className="w-7 h-7" />
          </div>

          {/* Title */}
          <h3 className="text-lg font-black text-[#1c1712] mb-2 tracking-wide">
            {isLiveOnline ? 'मैच छोड़ना चाहते हैं? (Resign Match?)' : 'खेल से बाहर निकलें? (Exit Game?)'}
          </h3>

          {/* Description */}
          <p className="text-xs text-[#6d5d4b] leading-relaxed mb-6">
            {isLiveOnline ? (
              <>
                क्या आप सच में मैच छोड़ना (Forfeit) चाहते हैं? बीच में मैच छोड़ने पर प्रतिद्वंद्वी जीत जाएगा
                {bet > 0 ? (
                  <span className="text-[#92540d] font-bold block mt-1">
                    और आपके 🪙 {bet} कॉइन्स कट जाएंगे।
                  </span>
                ) : (
                  '।'
                )}
              </>
            ) : isVsComputer ? (
              'क्या आप चालू मैच समाप्त करके मुख्य मेन्यू (लॉबी) में वापस जाना चाहते हैं?'
            ) : (
              'क्या आप यह मैच समाप्त करके मुख्य मेन्यू (लॉबी) में वापस जाना चाहते हैं?'
            )}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2.5">
            {/* Resume Button */}
            <button
              type="button"
              id="exit-modal-resume-btn"
              onClick={() => {
                sound.play('click');
                onClose();
              }}
              className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#120e09] font-black text-xs rounded-2xl shadow-md flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>खेल जारी रखें (Keep Playing)</span>
            </button>

            {/* Exit/Forfeit Button */}
            <button
              type="button"
              id="exit-modal-confirm-btn"
              onClick={() => {
                sound.play('click');
                onConfirm();
              }}
              className="w-full py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-2xl border border-rose-300 transition active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{isLiveOnline ? 'हाँ, मैच छोड़ें (Resign & Exit)' : 'हाँ, बाहर निकलें (Exit to Lobby)'}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

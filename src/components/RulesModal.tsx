import React from 'react';
import { X, BookOpen, ShieldCheck, Zap, Swords, Trophy } from 'lucide-react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4 select-none">
      <div className="w-full max-w-lg bg-[#fbf7ef] border-2 border-[#d6c4a8] rounded-3xl p-6 text-[#1c1712] shadow-2xl relative max-h-[88vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-[#efe6d6] hover:bg-[#e5d8c1] text-[#4c3f31] transition border border-[#d6c7ae] cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-4 text-amber-700">
          <BookOpen className="w-5 h-5" />
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#1c1712]">
              📜 बाघ-बकरी (Bagh-Bakri) असली नियम
            </h2>
            <p className="text-[11px] text-[#8a5512] font-medium">
              पारंपरिक भारतीय और नेपाली बोर्ड गेम नियम (Traditional Rules)
            </p>
          </div>
        </div>

        <div className="space-y-3 text-xs text-[#4a3e31] leading-relaxed">
          {/* Setup */}
          <div className="p-3.5 bg-[#f3eadb] rounded-2xl border border-[#dfd1ba]">
            <h3 className="font-bold text-[#92540d] mb-1 flex items-center gap-1.5 text-xs">
              <Swords className="w-4 h-4 text-amber-600" />
              1. खेल की शुरुआत (Board Setup)
            </h3>
            <p className="text-[#5c4f41] text-[11px] leading-relaxed">
              • बोर्ड पर कुल <strong>25 बिंदु (Nodes)</strong> होते हैं।<br />
              • <strong className="text-[#92540d]">4 बाघ (Sher / Tigers)</strong> बोर्ड के चारों कोनों में शुरू होते हैं।<br />
              • <strong className="text-emerald-700">20 बकरियाँ (Sheep)</strong> बोर्ड के अंदर <strong>4 फूलों (Flower Nodes: 6, 8, 16, 18)</strong> पर <strong>5-5 की गड्डी (Stacks of 5)</strong> में सजी होती हैं।
            </p>
          </div>

          {/* Phase 1: Movement & Unstacking */}
          <div className="p-3.5 bg-[#f3eadb] rounded-2xl border border-[#dfd1ba]">
            <h3 className="font-bold text-emerald-700 mb-1 flex items-center gap-1.5 text-xs">
              <span>🐑</span> 2. चाल चलना व गड्डी खोलना (Movement &amp; Stacks)
            </h3>
            <p className="text-[#5c4f41] text-[11px] leading-relaxed">
              • बकरी खिलाड़ी अपनी बारी में फूल वाली गड्डी में से या बोर्ड पर मौजूद किसी भी बकरी को जुड़ी हुई लाइन के रास्ते <strong>1 खाली कदम</strong> चलाता है।<br />
              • धीरे-धीरे 5-5 की गड्डी से बकरियाँ निकलकर बोर्ड पर फैलती हैं और बाघों की घेराबंदी करती हैं।
            </p>
          </div>

          {/* Full Stack Protection Rule */}
          <div className="p-3.5 bg-[#f3eadb] rounded-2xl border border-amber-500/40">
            <h3 className="font-bold text-[#8a5512] mb-1 flex items-center gap-1.5 text-xs">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              3. फूल की 5-बकरी सुरक्षा नियम (5-Stack Safe Rule)
            </h3>
            <p className="text-[#5c4f41] text-[11px] leading-relaxed">
              • जब तक फूल पर <strong>पूरी 5 बकरियों की गड्डी</strong> सुरक्षित है, बाघ उस पर छलांग नहीं लगा सकता (फूल सुरक्षित रहता है)।<br />
              • जैसे ही उसमें से बकरी बाहर निकलती है (4 या उससे कम बचती हैं), बाघ उसके ऊपर से कूदकर शिकार कर सकता है।
            </p>
          </div>

          {/* Tiger Capture Rule */}
          <div className="p-3.5 bg-[#f3eadb] rounded-2xl border border-[#dfd1ba]">
            <h3 className="font-bold text-[#92540d] mb-1 flex items-center gap-1.5 text-xs">
              <span>🐯</span> 4. बाघ की छलांग व शिकार (Tiger Jump &amp; Capture)
            </h3>
            <p className="text-[#5c4f41] text-[11px] leading-relaxed">
              • यदि बाघ के सामने बकरी/गड्डी (1-4 बकरी) है और उसके पीछे का बिंदु <strong>खाली</strong> है, तो बाघ सीधी रेखा में कूदकर <strong>1 बकरी का शिकार</strong> कर लेता है।<br />
              • शिकार हुई बकरी बोर्ड से हट जाती है।
            </p>
          </div>

          {/* Winning Conditions */}
          <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-500/45 text-[#3c3024]">
            <h3 className="font-black text-[#8a5512] mb-1.5 flex items-center gap-1.5 text-xs">
              <Trophy className="w-4 h-4 text-amber-600" /> 5. जीत के नियम (Winning Conditions)
            </h3>
            <ul className="space-y-1.5 text-[11px] text-[#4a3e31]">
              <li className="flex items-start gap-2">
                <span className="text-[#92540d] font-bold">🐯 बाघ की जीत:</span>
                <span>बाघ कुल <strong>6 बकरियों</strong> का शिकार कर ले (Tigers capture 6 Goats).</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-700 font-bold">🐑 बकरियों की जीत:</span>
                <span>बकरियाँ मिलकर सभी <strong>4 बाघों को चारों तरफ से घेरकर बंद (Trap)</strong> कर दें ताकि बाघों के पास कोई चाल न बचे।</span>
              </li>
            </ul>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full mt-5 py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 text-[#120e09] font-black text-xs rounded-2xl transition shadow-md active:scale-98 cursor-pointer"
        >
          समझ गया, खेल शुरू करें! (Got It!) 👍
        </button>
      </div>
    </div>
  );
};


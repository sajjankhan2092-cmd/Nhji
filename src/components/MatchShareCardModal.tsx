import React, { useRef, useState } from 'react';
import { MatchShareCardData } from '../types';
import { X, Share2, Copy, Check, Download, Crown } from 'lucide-react';
import { sound } from '../utils/audio';

interface MatchShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: MatchShareCardData;
}

export const MatchShareCardModal: React.FC<MatchShareCardModalProps> = ({
  isOpen,
  onClose,
  data,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);

  if (!isOpen) return null;

  const isWinner = data.winnerRole === data.myRole;
  const winnerTitle = data.winnerRole === 'TIGER' ? '🐯 TIGER VICTORY' : '🐑 SHEEP VICTORY';
  const roleEmoji = data.winnerRole === 'TIGER' ? data.equippedTigerEmoji : data.equippedSheepEmoji;

  const shareText = `👑 *Bagh Bakri Match Recap* 🐅⚔️🐐\n` +
    `🏆 Winner: ${winnerTitle}\n` +
    `👤 Player: ${data.playerName} (${data.myRole === 'TIGER' ? 'Tiger' : 'Goat'})\n` +
    `⚔️ Opponent: ${data.opponentName}\n` +
    `🎯 Move Accuracy: ${data.accuracy}% (Grade ${data.grade})\n` +
    `🩸 Captured Goats: ${data.goatsCaptured}/6\n` +
    `⏱️ Total Moves: ${data.totalMoves}\n` +
    `${data.bet > 0 ? `🪙 Stake: ${data.bet} Coins\n` : ''}` +
    `\nKhel kar dikhao: https://baghbakri.game 🎮`;

  const handleShareWhatsApp = async () => {
    sound.play('click');
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Bagh Bakri Match Recap',
          text: shareText,
        });
        return;
      } catch {
        /* fallback to whatsapp link */
      }
    }
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank');
  };

  const handleCopyScorecard = () => {
    sound.play('click');
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadCard = () => {
    sound.play('click');
    setDownloading(true);

    try {
      // Draw poster on HTML5 Canvas
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 760;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Dark Royal Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, 760);
      bgGrad.addColorStop(0, '#1c140e');
      bgGrad.addColorStop(0.5, '#120d09');
      bgGrad.addColorStop(1, '#080503');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 600, 760);

      // Gold Filigree Border
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 6;
      ctx.strokeRect(20, 20, 560, 720);

      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.strokeRect(28, 28, 544, 704);

      // Header Crown & Title
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 24px serif';
      ctx.textAlign = 'center';
      ctx.fillText('👑 BAGH BAKRI CHAMPIONSHIP', 300, 75);

      ctx.fillStyle = '#a8a29e';
      ctx.font = '14px monospace';
      ctx.fillText(`OFFICIAL MATCH CERTIFICATE • ${data.date}`, 300, 105);

      // Trophy / Winner Banner
      ctx.fillStyle = '#261608';
      ctx.fillRect(50, 130, 500, 100);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(50, 130, 500, 100);

      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText(`${roleEmoji} ${winnerTitle}`, 300, 180);

      ctx.fillStyle = '#fcd34d';
      ctx.font = '16px sans-serif';
      ctx.fillText(isWinner ? '✨ GLORIOUS VICTORY ✨' : '⚔️ VALIANT BATTLE ⚔️', 300, 212);

      // Stats Box
      ctx.fillStyle = '#17110c';
      ctx.fillRect(50, 250, 500, 360);
      ctx.strokeStyle = '#442a15';
      ctx.strokeRect(50, 250, 500, 360);

      // Player vs Opponent
      ctx.fillStyle = '#e5e5e5';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`👤 ${data.playerName}`, 80, 295);
      ctx.textAlign = 'right';
      ctx.fillText(`vs ${data.opponentName} 🤖`, 520, 295);

      // Divider Line
      ctx.strokeStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(80, 320);
      ctx.lineTo(520, 320);
      ctx.stroke();

      // Stat Rows
      const stats = [
        { label: 'Accuracy Rating', val: `${data.accuracy}% (Grade ${data.grade})` },
        { label: 'Goats Captured', val: `${data.goatsCaptured} / 6` },
        { label: 'Total Match Moves', val: `${data.totalMoves} Moves` },
        { label: 'Match Stake', val: data.bet > 0 ? `🪙 ${data.bet} Coins` : 'Casual (No Stake)' },
      ];

      stats.forEach((st, idx) => {
        const y = 370 + idx * 55;
        ctx.fillStyle = '#a8a29e';
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(st.label, 80, y);

        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(st.val, 520, y);
      });

      // Footer
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Play Royal Bagh Bakri 🐯⚔️🐑', 300, 660);

      const link = document.createElement('a');
      link.download = `BaghBakri-Scorecard-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      /* ignore */
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 select-none animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-gradient-to-b from-neutral-900 via-neutral-900 to-neutral-950 border-2 border-amber-500/60 rounded-[32px] p-5 text-neutral-100 shadow-[0_25px_60px_-15px_rgba(245,158,11,0.3)] relative overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 pb-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Crown className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider">Royal Match Card</h3>
          </div>
          <button
            onClick={() => {
              sound.play('click');
              onClose();
            }}
            className="p-1.5 text-neutral-400 hover:text-white bg-neutral-800 rounded-full transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sharable Visual Card Poster Preview */}
        <div
          ref={cardRef}
          className="relative p-5 rounded-2xl bg-gradient-to-b from-[#24170e] via-[#170e08] to-[#0d0704] border-2 border-amber-500/50 shadow-2xl text-center space-y-3.5 mb-4 overflow-hidden"
        >
          {/* Ornate Gold Border Line */}
          <div className="absolute inset-1.5 border border-amber-500/20 rounded-xl pointer-events-none" />

          {/* Crown & Match Title */}
          <div>
            <span className="text-[10px] font-mono text-amber-400/80 font-bold uppercase tracking-widest block">
              ROYAL MATCH CERTIFICATE
            </span>
            <div className="text-4xl my-1.5">{roleEmoji}</div>
            <h2 className={`text-base font-black uppercase tracking-wide ${
              data.winnerRole === 'TIGER' ? 'text-amber-400' : 'text-emerald-400'
            }`}>
              {winnerTitle}
            </h2>
            <p className="text-[10px] text-neutral-400 font-mono">
              {isWinner ? '✨ GLORIOUS VICTORY' : '⚔️ MATCH COMPLETE'} • {data.date}
            </p>
          </div>

          {/* Versus Header */}
          <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-neutral-950/70 border border-neutral-800 text-xs">
            <span className="font-bold text-neutral-200 truncate max-w-[100px]">{data.playerName}</span>
            <span className="text-[10px] font-black text-amber-500">VS</span>
            <span className="font-bold text-neutral-200 truncate max-w-[100px]">{data.opponentName}</span>
          </div>

          {/* Key Match Statistics Grid */}
          <div className="grid grid-cols-2 gap-2 text-left">
            <div className="p-2 rounded-xl bg-neutral-950/60 border border-neutral-800/80">
              <span className="text-[9px] text-neutral-400 block">Accuracy</span>
              <span className="text-xs font-mono font-bold text-emerald-400">{data.accuracy}% ({data.grade})</span>
            </div>
            <div className="p-2 rounded-xl bg-neutral-950/60 border border-neutral-800/80">
              <span className="text-[9px] text-neutral-400 block">Goats Captured</span>
              <span className="text-xs font-mono font-bold text-amber-400">{data.goatsCaptured} / 6</span>
            </div>
            <div className="p-2 rounded-xl bg-neutral-950/60 border border-neutral-800/80">
              <span className="text-[9px] text-neutral-400 block">Total Moves</span>
              <span className="text-xs font-mono font-bold text-neutral-200">{data.totalMoves}</span>
            </div>
            <div className="p-2 rounded-xl bg-neutral-950/60 border border-neutral-800/80">
              <span className="text-[9px] text-neutral-400 block">Stake</span>
              <span className="text-xs font-mono font-bold text-amber-400">
                {data.bet > 0 ? `🪙 ${data.bet}` : 'Casual'}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons: WhatsApp, Copy, Download */}
        <div className="space-y-2 shrink-0">
          <button
            onClick={handleShareWhatsApp}
            className="w-full py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs rounded-2xl shadow-lg flex items-center justify-center gap-2 transition active:scale-95 border-b-2 border-emerald-800"
          >
            <Share2 className="w-4 h-4" />
            <span>Share to WhatsApp Status 📲</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleCopyScorecard}
              className="py-2.5 px-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs rounded-2xl border border-neutral-700/80 flex items-center justify-center gap-1.5 transition active:scale-95"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Text'}</span>
            </button>

            <button
              onClick={handleDownloadCard}
              disabled={downloading}
              className="py-2.5 px-3 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs rounded-2xl shadow flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloading ? 'Saving...' : 'Save Poster'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, OpponentProfile, Role } from '../types';
import { UserProfileAvatar } from './UserProfileAvatar';

interface HeaderPlayerBarProps {
  user: UserProfile;
  opponent: OpponentProfile;
  myRole: Role;
  turn: Role;
  latestChatBubble?: { sender: 'ME' | 'OPPONENT'; text: string; id?: number | string } | null;
  isLocalSpeaking?: boolean;
  isRemoteSpeaking?: boolean;
}

export const HeaderPlayerBar: React.FC<HeaderPlayerBarProps> = ({
  user,
  opponent,
  myRole,
  turn,
  latestChatBubble,
  isLocalSpeaking = false,
  isRemoteSpeaking = false,
}) => {
  const isMyTurn = turn === myRole;
  const oppRole: Role = myRole === 'TIGER' ? 'GOAT' : 'TIGER';

  const opponentAsProfile: UserProfile = {
    name: opponent.name || 'Opponent',
    avatarData: opponent.avatarData || null,
    coins: typeof opponent.coins === 'number' ? opponent.coins : 0,
    inventory: [],
    equipped: { board: 'board_default', tiger: 'tiger_default', sheep: 'sheep_default' },
  };

  return (
    <div className="relative w-full max-w-md mx-auto">
      {/* Floating Quick-Chat Bubble Over Player 1 (Royal Sandstone Light) */}
      <AnimatePresence>
        {latestChatBubble?.sender === 'ME' && (
          <motion.div
            key={`me-bubble-${latestChatBubble.id ?? latestChatBubble.text}`}
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: -42, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.92 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-2 -top-1 z-40 bg-amber-600 text-white px-3 py-1.5 rounded-2xl text-xs font-bold shadow-lg border border-amber-700 max-w-[215px] truncate"
          >
            💬 {latestChatBubble.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Quick-Chat Bubble Over Opponent (Royal Sandstone Light) */}
      <AnimatePresence>
        {latestChatBubble?.sender === 'OPPONENT' && (
          <motion.div
            key={`opp-bubble-${latestChatBubble.id ?? latestChatBubble.text}`}
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: -42, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.92 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-2 -top-1 z-40 bg-[#fbf7ef] text-[#1c1712] px-3 py-1.5 rounded-2xl text-xs font-bold shadow-lg border border-[#c8b28e] max-w-[215px] truncate"
          >
            💬 {latestChatBubble.text}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#fbf7ef]/95 border border-[#dfd2bc] rounded-3xl shadow-md backdrop-blur-sm transition-colors">
        {/* Player 1 (You) */}
        <div
          className={`flex items-center gap-2.5 px-2.5 py-2 rounded-2xl transition-all duration-200 border flex-1 min-w-0 ${
            isMyTurn
              ? 'bg-[#f4e8d1] border-amber-600/60 shadow-sm'
              : 'bg-[#f5efe3]/70 border-[#e4d7c1] opacity-85'
          } ${isLocalSpeaking ? 'ring-2 ring-emerald-500' : ''}`}
        >
          <UserProfileAvatar user={user} sizeClassName="w-9 h-9" isActiveTurn={isMyTurn} />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-xs font-black text-[#1c1712] truncate max-w-[95px]">
                {user.name || 'You'}
              </span>
              {isMyTurn && (
                <span className="text-[8px] font-black bg-amber-500 text-[#120e09] px-1.5 py-0.5 rounded-full tracking-wider uppercase shrink-0">
                  TURN
                </span>
              )}
            </div>
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider truncate">
              {isLocalSpeaking ? '🎙️ Speaking' : myRole === 'TIGER' ? '🐯 Tiger' : '🐑 Goat'}
            </span>
          </div>
        </div>

        {/* Center VS Indicator */}
        <div className="flex flex-col items-center justify-center shrink-0 px-2.5 py-1 rounded-2xl bg-[#efe5d4] border border-[#dfd2bc]">
          <span className="text-[10px] font-black text-amber-800 tracking-wider">VS</span>
        </div>

        {/* Player 2 (Opponent / Bot) */}
        <div
          className={`flex items-center justify-end gap-2.5 px-2.5 py-2 rounded-2xl transition-all duration-200 border flex-1 min-w-0 ${
            !isMyTurn
              ? 'bg-[#f4e8d1] border-amber-600/60 shadow-sm'
              : 'bg-[#f5efe3]/70 border-[#e4d7c1] opacity-85'
          } ${isRemoteSpeaking ? 'ring-2 ring-emerald-500' : ''}`}
        >
          <div className="flex flex-col text-right min-w-0">
            <div className="flex items-center justify-end gap-1">
              {!isMyTurn && (
                <span className="text-[8px] font-black bg-amber-500 text-[#120e09] px-1.5 py-0.5 rounded-full tracking-wider uppercase shrink-0">
                  TURN
                </span>
              )}
              <span className="text-xs font-black text-[#1c1712] truncate max-w-[95px]">
                {opponent.name}
              </span>
            </div>
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider truncate">
              {isRemoteSpeaking ? '🎙️ Speaking' : oppRole === 'TIGER' ? '🐯 Tiger' : '🐑 Goat'}
            </span>
          </div>

          {opponent.isBot ? (
            <div className="w-9 h-9 rounded-2xl bg-[#efe5d4] border border-[#d6c4a8] flex items-center justify-center text-lg shrink-0">
              🤖
            </div>
          ) : (
            <UserProfileAvatar
              user={opponentAsProfile}
              sizeClassName="w-9 h-9"
              isActiveTurn={!isMyTurn}
              showFrame={false}
            />
          )}
        </div>
      </div>
    </div>
  );
};

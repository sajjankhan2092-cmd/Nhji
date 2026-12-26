import React, { useEffect, useState } from 'react';
import { UserProfile } from '../types';
import { PROFILE_AVATARS, PROFILE_FRAMES } from '../utils/royalPassData';
import { PROFILE_FRAMES_LIST } from '../data/profileCosmeticsData';

interface UserProfileAvatarProps {
  user: UserProfile;
  sizeClassName?: string;
  showFrame?: boolean;
  isActiveTurn?: boolean;
  className?: string;
}

export const UserProfileAvatar: React.FC<UserProfileAvatarProps> = ({
  user,
  sizeClassName = 'w-10 h-10',
  showFrame = true,
  isActiveTurn = false,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [user.avatarData]);

  const frameId = user.equippedFrame || user.equipped?.profile_frame;
  const royalPassFrame = frameId && PROFILE_FRAMES[frameId] ? PROFILE_FRAMES[frameId] : null;
  const storeFrame = frameId ? PROFILE_FRAMES_LIST.find((f) => f.id === frameId) : null;
  const frameStyle = royalPassFrame?.styleClass || storeFrame?.frameStyleClass;
  const frameEmoji =
    storeFrame?.emoji ||
    (royalPassFrame?.id === 'frame_diamond'
      ? '💎'
      : royalPassFrame?.id === 'frame_inferno'
      ? '🔥'
      : '👑');

  const isPhotoUrl =
    !imgError &&
    typeof user.avatarData === 'string' &&
    (user.avatarData.startsWith('data:image') ||
      user.avatarData.startsWith('http://') ||
      user.avatarData.startsWith('https://'));

  const selectedAvatarKey =
    user.avatarData && PROFILE_AVATARS[user.avatarData] ? PROFILE_AVATARS[user.avatarData] : null;

  return (
    <div className={`relative shrink-0 flex items-center justify-center ${sizeClassName} ${className}`}>
      {isActiveTurn && (
        <div className="absolute -inset-1.5 rounded-2xl bg-amber-400/35 blur-sm animate-pulse pointer-events-none" />
      )}

      {/* Outer Profile Frame Ring */}
      <div
        className={`w-full h-full rounded-2xl flex items-center justify-center overflow-hidden transition-all relative z-10 ${
          isActiveTurn
            ? 'border-2 border-amber-400 ring-2 ring-amber-400/75 shadow-[0_0_12px_rgba(245,158,11,0.5)] scale-105'
            : showFrame && frameStyle
            ? frameStyle
            : 'bg-gradient-to-b from-[#f3eadb] to-[#e5d6be] border border-[#c9b799] shadow-sm'
        }`}
      >
        {isPhotoUrl && user.avatarData ? (
          <img
            src={user.avatarData}
            alt={user.name || 'Player'}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : selectedAvatarKey ? (
          <div
            className={`w-full h-full bg-gradient-to-br ${selectedAvatarKey.bgGradient} flex items-center justify-center text-xl`}
          >
            <span>{selectedAvatarKey.emoji}</span>
          </div>
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-amber-100 to-[#e8dcc6] flex items-center justify-center text-[#8a5512] font-black text-sm">
            {user.name ? user.name.trim().charAt(0).toUpperCase() : '👤'}
          </div>
        )}
      </div>

      {/* Frame Badge Icon */}
      {showFrame && (royalPassFrame || storeFrame) && (
        <span className="absolute -bottom-1 -right-1 text-[10px] leading-none drop-shadow-md z-20">
          {frameEmoji}
        </span>
      )}
    </div>
  );
};

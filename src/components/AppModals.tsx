import React from 'react';
import type Peer from 'peerjs';
import { type User as FirebaseUser } from 'firebase/auth';
import {
  AIDifficulty,
  BoardState,
  BoardVariant,
  FriendEntry,
  MoveHistory,
  OpponentProfile,
  Role,
  UserProfile,
} from '../types';
import { CloudSyncStatus } from '../firebase/firebaseService';
import { CampaignBoss } from '../utils/eloAndProgression';
import { sound } from '../utils/audio';
import { InGameChatModal, ChatMessage } from './InGameChatModal';
import { MatchmakingModal } from './MatchmakingModal';
import { RulesModal } from './RulesModal';
import { SettingsModal } from './SettingsModal';
import { WinnerModal } from './WinnerModal';
import { FriendsModal } from './FriendsModal';
import { IncomingInviteBanner } from './IncomingInviteBanner';
import { MatchShareCardModal } from './MatchShareCardModal';
import { GameAnalysisModal, GameAnalysisData } from './GameAnalysisModal';
import { LetsTalkVoiceChat, LetsTalkVoiceHandle, LetsTalkVoiceState } from './LetsTalkVoiceChat';
import { ExitConfirmModal } from './ExitConfirmModal';
import { PrivacyTermsModal } from './PrivacyTermsModal';
import { GuidedTutorialModal } from './GuidedTutorialModal';
import { DailyPuzzlesModal } from './DailyPuzzlesModal';
import { CampaignModal } from './CampaignModal';
import { TournamentModal, TournamentState } from './TournamentModal';
import { DailyStreakRivalsModal } from './DailyStreakRivalsModal';
import { StoreModal } from './StoreModal';
import { LeaderboardModal } from './LeaderboardModal';
import { EditProfileModal } from './EditProfileModal';
import { GoogleSignInModal } from './GoogleSignInModal';
import { OfflineIndicator } from './PWAInstallButton';

interface AppModalsProps {
  user: UserProfile;
  setUser: React.Dispatch<React.SetStateAction<UserProfile>>;
  opponent: OpponentProfile;
  peerId: string | null;
  peer: Peer | null;
  remotePeerId: string | null;
  myRole: Role;
  bet: number;
  isVsComputer: boolean;
  isPassAndPlay: boolean;
  gameOver: boolean;
  winnerRole: Role | null;
  capturedGoats: number;
  historyStack: MoveHistory[];
  boardState: BoardState;
  customWinReason?: string;
  rematchState: 'IDLE' | 'REQUESTED_BY_ME' | 'REQUESTED_BY_OPPONENT' | 'DECLINED';
  isCurrentOpponentFriend: boolean;
  lastMatchEloDelta: number;
  lastMatchXpGain: number;
  statusToast: string | null;
  getEquippedEmoji: (type: 'tiger' | 'sheep') => string;
  sendNetworkData: (payload: any) => void;

  // Chat
  isChatOpen: boolean;
  setIsChatOpen: (open: boolean) => void;
  chatMessages: ChatMessage[];
  onSendChatMessage: (text: string) => void;

  // Matchmaking & Friends
  isMatchmakingOpen: boolean;
  setIsMatchmakingOpen: (open: boolean) => void;
  onlinePlayers: any[];
  incomingChallenges: any[];
  outgoingChallenges: any[];
  pendingLobbyInvite: any | null;
  onSendChallenge: (targetPeerId: string, betAmount: number, roleChoice: any) => void;
  onRespondChallenge: (challengeId: string, action: 'ACCEPT' | 'DECLINE') => void;
  onStartComputer: (side: Role, difficulty: AIDifficulty, variant?: BoardVariant) => void;
  isFriendsOpen: boolean;
  setIsFriendsOpen: (open: boolean) => void;
  myFriendCode: string;
  friends: FriendEntry[];
  onAddFriend: (entry: FriendEntry) => Promise<void>;
  onRemoveFriend: (friendUid: string) => Promise<void>;
  onAddCurrentOpponentAsFriend: () => void;

  // Rules, Settings, Privacy, Tutorial
  isRulesOpen: boolean;
  setIsRulesOpen: (open: boolean) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  isPrivacyOpen: boolean;
  setIsPrivacyOpen: (open: boolean) => void;
  isTutorialOpen: boolean;
  setIsTutorialOpen: (open: boolean) => void;
  isSoundMuted: boolean;
  onToggleSound: () => void;
  timerDuration: number;
  onTimerDurationChange: (val: number) => void;
  onCompleteTutorial: (rewardCoins: number) => void;

  // Endgame, Share, Analysis, Voice, Exit
  isAnalysisOpen: boolean;
  setIsAnalysisOpen: (open: boolean) => void;
  gameAnalysisData: GameAnalysisData | null;
  isShareCardOpen: boolean;
  setIsShareCardOpen: (open: boolean) => void;
  isLetsTalkOpen: boolean;
  setIsLetsTalkOpen: (open: boolean) => void;
  voiceControlRef: React.RefObject<LetsTalkVoiceHandle | null>;
  onVoiceStateChange: (state: LetsTalkVoiceState) => void;
  isExitConfirmOpen: boolean;
  setIsExitConfirmOpen: (open: boolean) => void;
  onConfirmExit: () => void;
  onRestart: () => void;
  onExitMatch: () => void;
  onRequestRematch: () => void;
  onAcceptRematch: () => void;
  onDeclineRematch: () => void;

  // Progression & Modes
  isPuzzlesOpen: boolean;
  setIsPuzzlesOpen: (open: boolean) => void;
  onSolvePuzzle: (puzzleId: string, rewardCoins: number) => void;
  isCampaignOpen: boolean;
  setIsCampaignOpen: (open: boolean) => void;
  onChallengeCampaignBoss: (boss: CampaignBoss) => void;
  isTournamentOpen: boolean;
  setIsTournamentOpen: (open: boolean) => void;
  tournamentState: TournamentState;
  setTournamentState: React.Dispatch<React.SetStateAction<TournamentState>>;
  onStartTournament: () => void;
  onPlayTournamentRound: () => void;
  isStreakModalOpen: boolean;
  setIsStreakModalOpen: (open: boolean) => void;
  streakModalTab: 'STREAK' | 'LEAGUE' | 'RIVALS';
  onClaimDailyStreak: (coins: number, xp: number, nextStreak: number) => void;

  // Store & Leaderboard
  isStoreOpen: boolean;
  setIsStoreOpen: (open: boolean) => void;
  onBuyStoreItem: (item: any) => void;
  onEquipStoreItem: (item: any) => void;
  isLeaderboardOpen: boolean;
  setIsLeaderboardOpen: (open: boolean) => void;

  // Profile & Google Auth
  isEditProfileOpen: boolean;
  setIsEditProfileOpen: (open: boolean) => void;
  firebaseUser: FirebaseUser | null;
  cloudSyncStatus: CloudSyncStatus;
  onRetryCloudSync: () => void;
  isLoginModalOpen: boolean;
  setIsLoginModalOpen: (open: boolean) => void;
  authBusy: boolean;
  authError: string | null;
  setAuthError: (err: string | null) => void;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
}

export const AppModals: React.FC<AppModalsProps> = ({
  user,
  setUser,
  opponent,
  peerId,
  peer,
  remotePeerId,
  myRole,
  bet,
  isVsComputer,
  isPassAndPlay,
  gameOver,
  winnerRole,
  capturedGoats,
  historyStack,
  boardState,
  customWinReason,
  rematchState,
  isCurrentOpponentFriend,
  lastMatchEloDelta,
  lastMatchXpGain,
  statusToast,
  getEquippedEmoji,
  sendNetworkData,
  isChatOpen,
  setIsChatOpen,
  chatMessages,
  onSendChatMessage,
  isMatchmakingOpen,
  setIsMatchmakingOpen,
  onlinePlayers,
  incomingChallenges,
  outgoingChallenges,
  pendingLobbyInvite,
  onSendChallenge,
  onRespondChallenge,
  onStartComputer,
  isFriendsOpen,
  setIsFriendsOpen,
  myFriendCode,
  friends,
  onAddFriend,
  onRemoveFriend,
  onAddCurrentOpponentAsFriend,
  isRulesOpen,
  setIsRulesOpen,
  isSettingsOpen,
  setIsSettingsOpen,
  isPrivacyOpen,
  setIsPrivacyOpen,
  isTutorialOpen,
  setIsTutorialOpen,
  isSoundMuted,
  onToggleSound,
  timerDuration,
  onTimerDurationChange,
  onCompleteTutorial,
  isAnalysisOpen,
  setIsAnalysisOpen,
  gameAnalysisData,
  isShareCardOpen,
  setIsShareCardOpen,
  isLetsTalkOpen,
  setIsLetsTalkOpen,
  voiceControlRef,
  onVoiceStateChange,
  isExitConfirmOpen,
  setIsExitConfirmOpen,
  onConfirmExit,
  onRestart,
  onExitMatch,
  onRequestRematch,
  onAcceptRematch,
  onDeclineRematch,
  isPuzzlesOpen,
  setIsPuzzlesOpen,
  onSolvePuzzle,
  isCampaignOpen,
  setIsCampaignOpen,
  onChallengeCampaignBoss,
  isTournamentOpen,
  setIsTournamentOpen,
  tournamentState,
  setTournamentState,
  onStartTournament,
  onPlayTournamentRound,
  isStreakModalOpen,
  setIsStreakModalOpen,
  streakModalTab,
  onClaimDailyStreak,
  isStoreOpen,
  setIsStoreOpen,
  onBuyStoreItem,
  onEquipStoreItem,
  isLeaderboardOpen,
  setIsLeaderboardOpen,
  isEditProfileOpen,
  setIsEditProfileOpen,
  firebaseUser,
  cloudSyncStatus,
  onRetryCloudSync,
  isLoginModalOpen,
  setIsLoginModalOpen,
  authBusy,
  authError,
  setAuthError,
  onGoogleSignIn,
  onSignOut,
}) => {
  return (
    <>
      {/* In-Game Live Chat & Quick Taunts Drawer */}
      <InGameChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        messages={chatMessages}
        onSendMessage={onSendChatMessage}
        user={user}
        opponent={opponent}
        equippedChatTheme={user.equipped?.chat_theme}
      />

      {/* Auto Matchmaking Modal */}
      <MatchmakingModal
        isOpen={isMatchmakingOpen}
        onClose={() => setIsMatchmakingOpen(false)}
        user={user}
        peerId={peerId}
        onlinePlayers={onlinePlayers}
        incomingChallenges={incomingChallenges}
        outgoingChallenges={outgoingChallenges}
        onSendChallenge={onSendChallenge}
        onRespondChallenge={onRespondChallenge}
        onPlayVsAi={onStartComputer}
      />

      {/* Rules Modal */}
      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onOpenRules={() => setIsRulesOpen(true)}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        isSoundMuted={isSoundMuted}
        onToggleSound={onToggleSound}
        timerDuration={timerDuration}
        onTimerDurationChange={onTimerDurationChange}
        activeSoundPack={user.equipped?.sound_pack || sound.activeSoundPack}
        onSoundPackChange={(packId) => {
          sound.setSoundPack(packId);
          setUser((prev) => ({
            ...prev,
            equipped: {
              ...prev.equipped,
              sound_pack: packId,
            },
          }));
        }}
      />

      {/* Winner Modal */}
      <WinnerModal
        isOpen={gameOver}
        winnerRole={winnerRole}
        myRole={myRole}
        bet={bet}
        isVsComputer={isVsComputer}
        equippedTigerEmoji={getEquippedEmoji('tiger')}
        equippedSheepEmoji={getEquippedEmoji('sheep')}
        equippedVictoryEffect={user.equipped?.victory_effect}
        onPlayAgain={onRestart}
        onExitToLobby={onExitMatch}
        onOpenAnalysis={() => setIsAnalysisOpen(true)}
        onShareCard={() => setIsShareCardOpen(true)}
        customReason={customWinReason}
        isOnline={!isVsComputer && !isPassAndPlay}
        rematchState={rematchState}
        onRequestRematch={onRequestRematch}
        onAcceptRematch={onAcceptRematch}
        onDeclineRematch={onDeclineRematch}
        opponentName={opponent.name}
        isAlreadyFriend={isCurrentOpponentFriend}
        onAddFriend={onAddCurrentOpponentAsFriend}
        eloDelta={lastMatchEloDelta}
        xpGained={lastMatchXpGain}
      />

      {statusToast && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[150] px-4 py-2 rounded-xl bg-[#1a1426]/95 border border-[#f5a123]/45 text-amber-100 text-xs font-semibold shadow-2xl backdrop-blur-md"
        >
          {statusToast}
        </div>
      )}

      {/* Social Friends Hub Modal */}
      <FriendsModal
        isOpen={isFriendsOpen}
        onClose={() => setIsFriendsOpen(false)}
        myFriendCode={myFriendCode}
        myAccountUid={user.accountId || peerId || undefined}
        friends={friends}
        onlinePlayers={onlinePlayers}
        outgoingChallenges={outgoingChallenges}
        onAddFriend={onAddFriend}
        onRemoveFriend={onRemoveFriend}
        onChallengePlayer={(targetPeerId) => onSendChallenge(targetPeerId, 0, 'RANDOM')}
      />

      {/* Non-Blocking Live Incoming Invite Toast */}
      <IncomingInviteBanner
        challenge={pendingLobbyInvite}
        onAccept={(challenge) => onRespondChallenge(challenge.challengeId, 'ACCEPT')}
        onDecline={(challenge) => onRespondChallenge(challenge.challengeId, 'DECLINE')}
      />

      {/* Match Certificate / WhatsApp Status Share Card Modal */}
      {winnerRole && (
        <MatchShareCardModal
          isOpen={isShareCardOpen}
          onClose={() => setIsShareCardOpen(false)}
          data={{
            winnerRole,
            myRole,
            playerName: user.name,
            opponentName: opponent.name,
            accuracy: gameAnalysisData?.accuracyPercent || 88,
            grade: gameAnalysisData?.grade || 'A',
            goatsCaptured: capturedGoats,
            totalMoves: historyStack.length,
            bet,
            isVsComputer,
            date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            equippedTigerEmoji: getEquippedEmoji('tiger'),
            equippedSheepEmoji: getEquippedEmoji('sheep'),
          }}
        />
      )}

      {/* Grandmaster Match Analysis & Move Replay Modal */}
      <GameAnalysisModal
        isOpen={isAnalysisOpen}
        onClose={() => setIsAnalysisOpen(false)}
        analysis={gameAnalysisData}
        replayHistory={historyStack}
        finalBoard={boardState}
        onPlayAgain={onRestart}
      />

      {/* Live Voice Chat System */}
      <LetsTalkVoiceChat
        ref={voiceControlRef}
        isOpen={isLetsTalkOpen}
        onClose={() => setIsLetsTalkOpen(false)}
        peer={peer}
        remotePeerId={remotePeerId}
        sendNetworkData={sendNetworkData}
        isOnlineOrPrivate={!isVsComputer && !isPassAndPlay}
        opponentName={opponent.name}
        onVoiceStateChange={onVoiceStateChange}
      />

      {/* In-Game Exit Confirmation Dialog */}
      <ExitConfirmModal
        isOpen={isExitConfirmOpen}
        onClose={() => setIsExitConfirmOpen(false)}
        onConfirm={onConfirmExit}
        isVsComputer={isVsComputer}
        isPassAndPlay={isPassAndPlay}
        bet={bet}
      />

      {/* Play Store Compliance Privacy Policy & Terms Modal */}
      <PrivacyTermsModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />

      {/* Interactive Guided Tutorial Modal */}
      <GuidedTutorialModal
        isOpen={isTutorialOpen}
        onClose={() => setIsTutorialOpen(false)}
        tutorialCompleted={user.tutorialCompleted}
        onCompleteTutorial={onCompleteTutorial}
      />

      {/* Daily Tactical Puzzles Modal */}
      <DailyPuzzlesModal
        isOpen={isPuzzlesOpen}
        onClose={() => setIsPuzzlesOpen(false)}
        solvedPuzzleIds={user.solvedPuzzles || []}
        onSolvePuzzle={onSolvePuzzle}
      />

      {/* Campaign Journey (Gaon se Rajmahal) Modal */}
      <CampaignModal
        isOpen={isCampaignOpen}
        onClose={() => setIsCampaignOpen(false)}
        completedStage={user.campaignLevel || 0}
        onChallengeBoss={onChallengeCampaignBoss}
      />

      {/* 4-Player Swarna Knockout Cup Modal */}
      <TournamentModal
        isOpen={isTournamentOpen}
        onClose={() => setIsTournamentOpen(false)}
        playerName={user.name}
        playerCoins={user.coins}
        tournamentsWon={user.tournamentsWon || 0}
        state={tournamentState}
        onStartTournament={onStartTournament}
        onPlayCurrentRound={onPlayTournamentRound}
        onResetTournament={() =>
          setTournamentState({
            active: false,
            round: 'IDLE',
            semiOpponent: 'Vikram Singh',
            finalOpponent: 'Rani Kavita',
            entryFee: 200,
            prizePool: 1000,
          })
        }
      />

      {/* 7-Day Streak, Seasonal ELO Leagues & Rivals Modal */}
      <DailyStreakRivalsModal
        isOpen={isStreakModalOpen}
        initialTab={streakModalTab}
        onClose={() => setIsStreakModalOpen(false)}
        user={user}
        onClaimStreak={onClaimDailyStreak}
      />

      {/* Skins & Cosmetics Store Modal */}
      <StoreModal
        isOpen={isStoreOpen}
        user={user}
        onClose={() => setIsStoreOpen(false)}
        onBuy={onBuyStoreItem}
        onEquip={onEquipStoreItem}
        onUpdateProfile={(updater) => setUser((prev) => updater(prev))}
      />

      {/* Global Leaderboard & Ranks Modal */}
      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        currentUser={user}
        onClose={() => setIsLeaderboardOpen(false)}
      />

      {/* Player Profile Customization Modal */}
      <EditProfileModal
        isOpen={isEditProfileOpen}
        user={user}
        isGoogleSignedIn={Boolean(firebaseUser)}
        cloudSyncStatus={cloudSyncStatus}
        onRetryCloudSync={onRetryCloudSync}
        onOpenGoogleSignIn={() => {
          setAuthError(null);
          setIsLoginModalOpen(true);
        }}
        onSignOut={onSignOut}
        onClose={() => setIsEditProfileOpen(false)}
        onSaveProfile={(updates) => {
          setUser((prev) => ({
            ...prev,
            ...updates,
            name: prev.nameLocked ? prev.name : (updates.name ?? prev.name),
          }));
        }}
      />

      {/* Google-Only Sign-In Modal */}
      <GoogleSignInModal
        isOpen={isLoginModalOpen}
        isLoading={authBusy}
        errorMessage={authError}
        onClose={() => {
          if (!authBusy) {
            setIsLoginModalOpen(false);
            setAuthError(null);
          }
        }}
        onSignIn={onGoogleSignIn}
      />

      {/* Global PWA Offline Connectivity Banner */}
      <OfflineIndicator />
    </>
  );
};

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { loadGlobalAIBrain, ingestGameLearning } from './src/utils/aiBrainStore';
import {
  getRealLeaderboardPlayers,
  upsertRealLeaderboardPlayer,
} from './src/utils/leaderboardStore';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  const PORT = 3000;

  interface WaitingPlayer {
    peerId: string;
    name: string;
    avatarData?: string | null;
    level: number;
    coins: number;
    sidePreference: string;
    bet: number;
    joinedAt: number;
  }

  const waitingQueue: WaitingPlayer[] = [];
  const matchesMap = new Map<string, any>();

  // Lobby and Challenge System Interfaces & States
  interface OnlinePlayer {
    peerId: string;
    name: string;
    avatarData?: string | null;
    level: number;
    coins: number;
    accountUid?: string;
    friendCode?: string;
    eloRating?: number;
    lastActive: number;
  }

  interface Challenge {
    challengeId: string;
    fromPeerId: string;
    fromName: string;
    toPeerId: string;
    bet: number;
    sidePreference: 'RANDOM' | 'GOAT' | 'TIGER';
    status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED';
    matchId?: string;
    assignedRole?: string;
    hostPeerId?: string;
    opponentProfile?: any;
    timestamp: number;
  }

  const onlinePlayers = new Map<string, OnlinePlayer>();
  const challenges = new Map<string, Challenge>();

  // Cleanup stale waiting entries, expired online players, and old challenges periodically
  setInterval(() => {
    const now = Date.now();
    for (let i = waitingQueue.length - 1; i >= 0; i--) {
      if (now - waitingQueue[i].joinedAt > 25000) {
        waitingQueue.splice(i, 1);
      }
    }

    // Clean up players inactive for more than 10 seconds
    for (const [peerId, player] of onlinePlayers.entries()) {
      if (now - player.lastActive > 10000) {
        onlinePlayers.delete(peerId);
      }
    }

    // Clean up challenges older than 60 seconds
    for (const [id, challenge] of challenges.entries()) {
      if (now - challenge.timestamp > 60000) {
        challenges.delete(id);
      }
    }
  }, 4000);

  // Matchmaking API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', onlineInQueue: waitingQueue.length });
  });

  app.get('/api/matchmaking/stats', (req, res) => {
    res.json({
      waitingCount: waitingQueue.length,
      activeMatchesCount: Math.floor(matchesMap.size / 2),
    });
  });

  // Global Collective AI Brain Endpoints
  app.get('/api/ai/brain', (req, res) => {
    try {
      const brain = loadGlobalAIBrain();
      res.json({ success: true, brain });
    } catch (err: any) {
      console.error('Error fetching global AI brain:', err);
      res.status(500).json({ error: 'Failed to fetch AI brain', details: err?.message || err });
    }
  });

  app.post('/api/ai/learn', (req, res) => {
    try {
      const payload = req.body;
      if (!payload || !payload.winner || !payload.moves) {
        return res.status(400).json({ error: 'Invalid learning payload' });
      }
      const updatedBrain = ingestGameLearning(payload);
      res.json({ success: true, totalMatches: updatedBrain.totalGlobalMatches, movesLearned: updatedBrain.totalMovesLearned });
    } catch (err: any) {
      console.error('Error ingesting game learning:', err);
      res.status(500).json({ error: 'Failed to ingest game learning', details: err?.message || err });
    }
  });

  // Real-Player Global Rankings Endpoints (Zero Fake/Bot Players)
  app.get('/api/leaderboard', (req, res) => {
    try {
      const players = getRealLeaderboardPlayers();
      res.json({ success: true, players });
    } catch (err: any) {
      console.error('Error fetching real leaderboard:', err);
      res.status(500).json({ error: 'Failed to fetch leaderboard', details: err?.message || err });
    }
  });

  app.post('/api/leaderboard/sync', (req, res) => {
    try {
      const body = req.body || {};
      const playerId = typeof body.playerId === 'string' ? body.playerId : '';
      const displayName = typeof body.displayName === 'string' ? body.displayName : '';
      if (!playerId || !displayName) {
        return res.status(400).json({ error: 'playerId and displayName are required' });
      }
      const saved = upsertRealLeaderboardPlayer(body);
      res.json({ success: true, player: saved });
    } catch (err: any) {
      console.error('Error syncing leaderboard player:', err);
      res.status(500).json({ error: 'Failed to sync player rank', details: err?.message || err });
    }
  });

  // Facebook OAuth URL Endpoint
  app.get('/api/auth/facebook/url', (req, res) => {
    const redirectUri = req.query.redirect_uri as string;
    if (!redirectUri) {
      return res.status(400).json({ error: 'redirect_uri query parameter is required' });
    }

    const clientId = process.env.FACEBOOK_CLIENT_ID || '';
    
    if (!clientId) {
      // If client ID is missing, route them directly to our Sandbox simulator
      const sandboxUrl = `/auth/facebook/sandbox?redirect_uri=${encodeURIComponent(redirectUri)}`;
      return res.json({ url: sandboxUrl, isSandbox: true });
    }

    // Build standard Facebook OAuth dialog URL
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: 'public_profile,email',
      response_type: 'code',
      state: 'facebook_state',
    });

    res.json({
      url: `https://www.facebook.com/v18.0/dialog/oauth?${params.toString()}`,
      isSandbox: false,
    });
  });

  // Facebook Sandbox Simulator Endpoint
  app.get('/auth/facebook/sandbox', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Facebook Login - Sandbox Mode</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-[#0b0c10] text-[#c5c6c7] flex items-center justify-center min-h-screen p-4 font-sans select-none">
  <!-- Glowing neon background dots -->
  <div class="absolute -top-12 -left-12 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
  <div class="absolute -bottom-12 -right-12 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

  <div class="w-full max-w-md bg-[#1f2833]/90 border-2 border-blue-500/30 rounded-3xl p-6 shadow-[0_10px_30px_rgba(59,130,246,0.15)] relative overflow-hidden backdrop-blur-md">
    <!-- FB Header Line -->
    <div class="absolute top-0 left-0 right-0 h-1.5 bg-[#1877f2]"></div>
    
    <div class="flex items-center gap-3 mb-5 border-b border-neutral-700/50 pb-4">
      <div class="w-10 h-10 rounded-full bg-[#1877f2] flex items-center justify-center font-black text-white text-xl shadow-lg">f</div>
      <div>
        <h2 class="text-base font-black text-white tracking-wide">Facebook OAuth Sandbox</h2>
        <p class="text-[10px] text-blue-400 font-bold uppercase tracking-widest">Local Simulation Engine</p>
      </div>
    </div>

    <!-- Alert Box -->
    <div class="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 mb-5 text-xs text-amber-300 space-y-2 leading-relaxed">
      <p class="font-bold flex items-center gap-1">⚠️ DEV API KEYS NOT DETECTED</p>
      <p>The server did not find <code>FACEBOOK_CLIENT_ID</code> in your <code>.env</code> settings. We have safely routed you to this local <strong>Sandbox Simulator</strong> so you can test real multiple Facebook profiles instantly with custom names and avatars!</p>
      <p class="text-neutral-400">To integrate production accounts, create a Facebook developer app and set your client ID and secret in your <code>.env</code> file.</p>
    </div>

    <form id="sandboxForm" class="space-y-4">
      <div>
        <label class="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">Enter Player Name</label>
        <input type="text" id="playerName" value="Bagh Bakri King 👑" required class="w-full px-4 py-2.5 rounded-xl bg-neutral-950/80 border border-neutral-700/50 text-white font-bold text-sm focus:outline-none focus:border-blue-500 transition shadow-inner" />
      </div>

      <div>
        <label class="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">Facebook ID / Email</label>
        <input type="text" id="playerId" value="fb_arish_999" required class="w-full px-4 py-2.5 rounded-xl bg-neutral-950/80 border border-neutral-700/50 text-white font-mono text-xs focus:outline-none focus:border-blue-500 transition shadow-inner" />
      </div>

      <div>
        <label class="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">Pick Real Avatar Preset</label>
        <div class="grid grid-cols-3 gap-2 mt-1 mb-2">
          <button type="button" id="btn_boy" onclick="setPhoto('avatar_boy', this)" class="p-2 rounded-xl bg-neutral-950 border border-neutral-800 hover:border-blue-500/60 flex flex-col items-center gap-1 transition">
            <span class="text-2xl">👦</span>
            <span class="text-[9px] text-neutral-400 font-semibold">Boy Pro</span>
          </button>
          <button type="button" id="btn_girl" onclick="setPhoto('avatar_girl', this)" class="p-2 rounded-xl bg-neutral-950 border border-neutral-800 hover:border-blue-500/60 flex flex-col items-center gap-1 transition">
            <span class="text-2xl">👧</span>
            <span class="text-[9px] text-neutral-400 font-semibold">Girl Gamer</span>
          </button>
          <button type="button" id="btn_tiger" onclick="setPhoto('avatar_tiger', this)" class="p-2 rounded-xl bg-neutral-950 border border-neutral-800 hover:border-blue-500/60 flex flex-col items-center gap-1 transition">
            <span class="text-2xl">🐯</span>
            <span class="text-[9px] text-neutral-400 font-semibold">Tiger Clan</span>
          </button>
        </div>
        <input type="url" id="pictureUrl" value="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80" required class="w-full px-4 py-2 rounded-xl bg-neutral-950/80 border border-neutral-700/50 text-neutral-300 focus:outline-none focus:border-blue-500 transition text-xs font-mono" placeholder="Custom Photo URL..." />
      </div>

      <button type="submit" class="w-full py-3.5 rounded-2xl bg-[#1877f2] hover:bg-blue-600 text-white font-black text-sm shadow-md transition active:scale-98 mt-3 flex items-center justify-center gap-2">
        <span>Authorize & Redirect</span>
      </button>
    </form>
  </div>

  <script>
    const avatars = {
      avatar_boy: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
      avatar_girl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80',
      avatar_tiger: 'https://images.unsplash.com/photo-1615678815958-5910c6811c25?auto=format&fit=crop&w=150&h=150&q=80'
    };

    function setPhoto(key, el) {
      document.getElementById('pictureUrl').value = avatars[key];
      document.querySelectorAll('button').forEach(btn => btn.classList.remove('border-blue-500', 'bg-blue-500/10'));
      el.classList.add('border-blue-500', 'bg-blue-500/10');
    }

    // Initialize with first preset selected
    window.onload = () => {
      const boyBtn = document.getElementById('btn_boy');
      if (boyBtn) {
        setPhoto('avatar_boy', boyBtn);
      }
    };

    document.getElementById('sandboxForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('playerName').value;
      const id = document.getElementById('playerId').value;
      const pictureUrl = document.getElementById('pictureUrl').value;
      const email = id + '@fb-sandbox.com';

      if (window.opener) {
        window.opener.postMessage({
          type: 'FACEBOOK_AUTH_SUCCESS',
          profile: { id, name, email, pictureUrl }
        }, '*');
        window.close();
      } else {
        alert('Parent game window not detected! Open sandbox from inside the app.');
      }
    });
  </script>
</body>
</html>
    `);
  });

  // Facebook OAuth Callback Handler
  app.get(['/auth/facebook/callback', '/auth/facebook/callback/'], async (req, res) => {
    const { code } = req.query;
    const redirectUri = `${req.protocol}://${req.get('host')}/auth/facebook/callback`;

    if (!code) {
      return res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'FACEBOOK_AUTH_FAILURE', error: 'User cancelled or no authorization code returned' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Authentication failed: No code returned. This window will close.</p>
          </body>
        </html>
      `);
    }

    try {
      const clientId = process.env.FACEBOOK_CLIENT_ID;
      const clientSecret = process.env.FACEBOOK_CLIENT_SECRET;

      if (!clientId || !clientSecret) {
        throw new Error('Facebook client credentials are not configured on the server.');
      }

      // Exchange Auth Code for Facebook User Access Token
      const tokenUrl = 'https://graph.facebook.com/v18.0/oauth/access_token';
      const tokenParams = new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        code: code as string,
      });

      const tokenResponse = await fetch(`${tokenUrl}?${tokenParams.toString()}`);
      if (!tokenResponse.ok) {
        const errorText = await tokenResponse.text();
        throw new Error(`Token exchange failed: ${errorText}`);
      }

      const tokenData = await tokenResponse.json() as any;
      const accessToken = tokenData.access_token;

      if (!accessToken) {
        throw new Error('Access token not found in Facebook response.');
      }

      // Fetch Profile Details (id, name, email, picture) using Access Token
      const meUrl = `https://graph.facebook.com/v18.0/me?fields=id,name,email,picture.type(large)&access_token=${accessToken}`;
      const profileResponse = await fetch(meUrl);
      if (!profileResponse.ok) {
        const errorText = await profileResponse.text();
        throw new Error(`Failed to load profile from Facebook: ${errorText}`);
      }

      const profileData = await profileResponse.json() as any;
      const id = profileData.id;
      const name = profileData.name || 'Facebook Gamer';
      const email = profileData.email || `${id}@facebook.com`;
      const pictureUrl = profileData.picture?.data?.url || '';

      // Send the genuine profile details back to the main game window and close the popup
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({
                  type: 'FACEBOOK_AUTH_SUCCESS',
                  profile: {
                    id: ${JSON.stringify(id)},
                    name: ${JSON.stringify(name)},
                    email: ${JSON.stringify(email)},
                    pictureUrl: ${JSON.stringify(pictureUrl)}
                  }
                }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Authentication complete! Returning to Bagh Bakri Arena...</p>
          </body>
        </html>
      `);
    } catch (err: any) {
      console.error('Facebook OAuth Callback Error:', err);
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'FACEBOOK_AUTH_FAILURE', error: ${JSON.stringify(err.message || 'OAuth execution error')} }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Authentication error: ${err.message || err}</p>
          </body>
        </html>
      `);
    }
  });

  app.post('/api/matchmaking/join', (req, res) => {
    try {
      const { peerId, name, avatarData, level, coins, sidePreference, bet } = req.body;

      if (!peerId) {
        return res.status(400).json({ error: 'peerId is required' });
      }

      // If already matched
      if (matchesMap.has(peerId)) {
        return res.json({ matched: true, match: matchesMap.get(peerId) });
      }

      const now = Date.now();
      // Look for an available opponent in queue
      const availableIdx = waitingQueue.findIndex(
        (p) => p.peerId !== peerId && now - p.joinedAt < 20000
      );

      if (availableIdx !== -1) {
        const opponent = waitingQueue.splice(availableIdx, 1)[0];

        let hostRole = 'TIGER';
        if (opponent.sidePreference === 'GOAT') {
          hostRole = 'GOAT';
        } else if (opponent.sidePreference === 'TIGER') {
          hostRole = 'TIGER';
        } else {
          hostRole = Math.random() < 0.5 ? 'TIGER' : 'GOAT';
        }
        const joinerRole = hostRole === 'TIGER' ? 'GOAT' : 'TIGER';

        const matchData = {
          matchId: 'match_' + Date.now(),
          hostPeerId: opponent.peerId,
          joinerPeerId: peerId,
          hostProfile: {
            name: opponent.name,
            avatarData: opponent.avatarData,
            level: opponent.level,
            coins: opponent.coins,
          },
          joinerProfile: {
            name,
            avatarData,
            level,
            coins,
          },
          hostRole,
          joinerRole,
          bet: Math.min(opponent.bet || 100, bet || 100),
        };

        matchesMap.set(opponent.peerId, matchData);
        matchesMap.set(peerId, matchData);

        return res.json({ matched: true, match: matchData });
      } else {
        // Add or refresh player in queue
        const existingIdx = waitingQueue.findIndex((p) => p.peerId === peerId);
        if (existingIdx !== -1) {
          waitingQueue[existingIdx].joinedAt = Date.now();
          waitingQueue[existingIdx].bet = bet || 100;
          waitingQueue[existingIdx].sidePreference = sidePreference || 'RANDOM';
        } else {
          waitingQueue.push({
            peerId,
            name: name || 'Player',
            avatarData,
            level: level || 1,
            coins: coins || 0,
            sidePreference: sidePreference || 'RANDOM',
            bet: bet || 100,
            joinedAt: Date.now(),
          });
        }

        return res.json({ matched: false, status: 'WAITING' });
      }
    } catch (err: any) {
      console.error('Error in matchmaking join route:', err);
      res.status(500).json({ error: 'Internal server error in matchmaking join', details: err?.message || err });
    }
  });

  app.get('/api/matchmaking/status', (req, res) => {
    try {
      const peerId = req.query.peerId as string;
      if (!peerId) return res.status(400).json({ error: 'peerId parameter required' });

      if (matchesMap.has(peerId)) {
        return res.json({ matched: true, match: matchesMap.get(peerId) });
      }

      const waiting = waitingQueue.find((p) => p.peerId === peerId);
      if (waiting) {
        const waitingTime = Math.floor((Date.now() - waiting.joinedAt) / 1000);
        return res.json({ matched: false, status: 'WAITING', waitingTime });
      }

      res.json({ matched: false, status: 'NOT_IN_QUEUE' });
    } catch (err: any) {
      console.error('Error in matchmaking status route:', err);
      res.status(500).json({ error: 'Internal server error in matchmaking status', details: err?.message || err });
    }
  });

  app.post('/api/matchmaking/cancel', (req, res) => {
    try {
      const { peerId } = req.body;
      if (peerId) {
        const idx = waitingQueue.findIndex((p) => p.peerId === peerId);
        if (idx !== -1) waitingQueue.splice(idx, 1);
        matchesMap.delete(peerId);
      }
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error in matchmaking cancel route:', err);
      res.status(500).json({ error: 'Internal server error in matchmaking cancel', details: err?.message || err });
    }
  });

  // 1. Lobby Heartbeat & Player Registry
  app.post('/api/lobby/heartbeat', (req, res) => {
    try {
      const { peerId, name, avatarData, level, coins, accountUid, friendCode, eloRating } = req.body;
      if (!peerId) {
        return res.status(400).json({ error: 'peerId is required' });
      }

      // Register or update player activity with optional social identity tags
      onlinePlayers.set(peerId, {
        peerId,
        name: name || 'Player',
        avatarData,
        level: level || 1,
        coins: coins || 0,
        accountUid: typeof accountUid === 'string' ? accountUid.slice(0, 128) : undefined,
        friendCode: typeof friendCode === 'string' ? friendCode.slice(0, 20) : undefined,
        eloRating: typeof eloRating === 'number' ? eloRating : 1000,
        lastActive: Date.now(),
      });

      // Get all other online players
      const otherPlayers = Array.from(onlinePlayers.values())
        .filter((p) => p.peerId !== peerId);

      // Find challenges involving this player
      const incoming: Challenge[] = [];
      const outgoing: Challenge[] = [];

      for (const challenge of challenges.values()) {
        if (challenge.toPeerId === peerId) {
          incoming.push(challenge);
        } else if (challenge.fromPeerId === peerId) {
          outgoing.push(challenge);
        }
      }

      res.json({
        success: true,
        onlinePlayers: otherPlayers,
        incomingChallenges: incoming,
        outgoingChallenges: outgoing,
      });
    } catch (err: any) {
      console.error('Error in lobby heartbeat:', err);
      res.status(500).json({ error: 'Lobby heartbeat error', details: err?.message || err });
    }
  });

  // 2. Send Challenge
  app.post('/api/lobby/challenge/send', (req, res) => {
    try {
      const { fromPeerId, fromName, toPeerId, bet, sidePreference } = req.body;
      if (!fromPeerId || !toPeerId) {
        return res.status(400).json({ error: 'fromPeerId and toPeerId are required' });
      }

      // Check if there is already a pending challenge between these two
      for (const chall of challenges.values()) {
        if (
          chall.fromPeerId === fromPeerId &&
          chall.toPeerId === toPeerId &&
          chall.status === 'PENDING'
        ) {
          return res.json({ success: true, challengeId: chall.challengeId });
        }
      }

      const challengeId = 'chall_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      const newChallenge: Challenge = {
        challengeId,
        fromPeerId,
        fromName: fromName || 'Player',
        toPeerId,
        bet: bet || 100,
        sidePreference: sidePreference || 'RANDOM',
        status: 'PENDING',
        timestamp: Date.now(),
      };

      challenges.set(challengeId, newChallenge);
      res.json({ success: true, challengeId });
    } catch (err: any) {
      console.error('Error sending challenge:', err);
      res.status(500).json({ error: 'Send challenge error', details: err?.message || err });
    }
  });

  // 3. Respond to Challenge (ACCEPT, DECLINE, CANCEL)
  app.post('/api/lobby/challenge/respond', (req, res) => {
    try {
      const { challengeId, response, peerId } = req.body;
      if (!challengeId || !response) {
        return res.status(400).json({ error: 'challengeId and response are required' });
      }

      const challenge = challenges.get(challengeId);
      if (!challenge) {
        return res.status(404).json({ error: 'Challenge not found or expired' });
      }

      if (response === 'ACCEPT') {
        if (challenge.status === 'ACCEPTED' && challenge.matchId) {
          return res.json({ success: true, challenge });
        }
        challenge.status = 'ACCEPTED';
        challenge.matchId = 'match_' + challengeId;

        // Determine host role and joiner role
        let hostRole = 'TIGER';
        if (challenge.sidePreference === 'GOAT') {
          hostRole = 'GOAT';
        } else if (challenge.sidePreference === 'TIGER') {
          hostRole = 'TIGER';
        } else {
          hostRole = Math.random() < 0.5 ? 'TIGER' : 'GOAT';
        }
        const joinerRole = hostRole === 'TIGER' ? 'GOAT' : 'TIGER';

        challenge.assignedRole = hostRole; // Role for host (challenger)
        challenge.hostPeerId = challenge.fromPeerId;

        // Also fetch profiles of opponent
        const hostProfile = onlinePlayers.get(challenge.fromPeerId);
        const joinerProfile = onlinePlayers.get(challenge.toPeerId);

        const matchData = {
          matchId: challenge.matchId,
          hostPeerId: challenge.fromPeerId,
          joinerPeerId: challenge.toPeerId,
          hostProfile: hostProfile ? {
            name: hostProfile.name,
            avatarData: hostProfile.avatarData,
            level: hostProfile.level,
            coins: hostProfile.coins,
            accountUid: hostProfile.accountUid,
            friendCode: hostProfile.friendCode,
            eloRating: hostProfile.eloRating,
          } : { name: challenge.fromName, level: 1, coins: 100 },
          joinerProfile: joinerProfile ? {
            name: joinerProfile.name,
            avatarData: joinerProfile.avatarData,
            level: joinerProfile.level,
            coins: joinerProfile.coins,
            accountUid: joinerProfile.accountUid,
            friendCode: joinerProfile.friendCode,
            eloRating: joinerProfile.eloRating,
          } : { name: 'Player', level: 1, coins: 100 },
          hostRole,
          joinerRole,
          bet: challenge.bet,
        };

        matchesMap.set(challenge.fromPeerId, matchData);
        matchesMap.set(challenge.toPeerId, matchData);

        challenge.opponentProfile = challenge.fromPeerId === peerId ? matchData.joinerProfile : matchData.hostProfile;
      } else if (response === 'DECLINE') {
        challenge.status = 'DECLINED';
      } else if (response === 'CANCEL') {
        challenge.status = 'CANCELLED';
      }

      res.json({ success: true, challenge });
    } catch (err: any) {
      console.error('Error responding to challenge:', err);
      res.status(500).json({ error: 'Respond to challenge error', details: err?.message || err });
    }
  });

  // Hybrid Server Relay message buffer
  const relayBuffer = new Map<string, any[]>();

  app.post('/api/relay/send', (req, res) => {
    try {
      const { channelId, senderPeerId, payload } = req.body;
      if (!channelId || !senderPeerId) {
        return res.status(400).json({ error: 'channelId and senderPeerId are required' });
      }

      if (!relayBuffer.has(channelId)) {
        relayBuffer.set(channelId, []);
      }

      const messages = relayBuffer.get(channelId)!;
      const msgId = 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);

      messages.push({
        id: msgId,
        senderPeerId,
        payload,
        timestamp: Date.now(),
      });

      // Keep buffer size limited to last 100 messages to prevent memory leak
      if (messages.length > 100) {
        messages.shift();
      }

      res.json({ success: true, id: msgId });
    } catch (err: any) {
      console.error('Error in relay send endpoint:', err);
      res.status(500).json({ error: 'Internal relay send error', details: err?.message || err });
    }
  });

  app.get('/api/relay/messages', (req, res) => {
    try {
      const { channelId, sinceId, peerId } = req.query;
      if (!channelId) {
        return res.status(400).json({ error: 'channelId query parameter required' });
      }

      const messages = relayBuffer.get(channelId as string) || [];

      let filtered = messages;
      if (sinceId) {
        const idx = messages.findIndex((m) => m.id === sinceId);
        if (idx !== -1) {
          filtered = messages.slice(idx + 1);
        }
      }

      // Filter out messages sent by the requester themselves
      if (peerId) {
        filtered = filtered.filter((m) => m.senderPeerId !== peerId);
      }

      res.json({ messages: filtered });
    } catch (err: any) {
      console.error('Error in relay messages endpoint:', err);
      res.status(500).json({ error: 'Internal relay messages error', details: err?.message || err });
    }
  });

  // Simple periodic cleanup for relay buffer
  setInterval(() => {
    const now = Date.now();
    for (const [key, msgs] of relayBuffer.entries()) {
      if (msgs.length === 0 || now - msgs[msgs.length - 1].timestamp > 7200000) {
        relayBuffer.delete(key);
      }
    }
  }, 300000); // Clean up every 5 minutes

  // Serve with Vite middleware or static files
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-hmr-client-ws',
          enforce: 'post',
          transform(code, id) {
            if (!id.endsWith('/vite/dist/client/client.mjs')) return;
            const target = 'const transport = normalizeModuleRunnerTransport(';
            const start = code.indexOf(target);
            if (start === -1) return;
            const endMarker = 'let willUnload = false;';
            const end = code.indexOf(endMarker, start);
            if (end === -1) return;
            return (
              code.slice(0, start) +
              'const transport = normalizeModuleRunnerTransport({ async connect() {}, async disconnect() {}, send() {} });\n' +
              code.slice(end)
            );
          },
        },
      ],
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

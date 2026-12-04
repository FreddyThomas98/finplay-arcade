'use strict';

// Fast in-memory ephemeral live state for single-instance classroom sessions:
// 1. Live Lobby Presence (zero Postgres writes per 2.5s student heartbeat!)
// 2. Live Leaderboard Version Stamp (zero DB queries per 3s scorecard version check!)
// 3. Per-game Live Start timestamps (for synchronized 3-2-1-GO transitions)

const LOBBY_TTL_MS = 18000;

// Map<gameSlug, Map<userId, { userId, fullName, avatar, email, lastSeen }>>
const lobbyByGame = new Map();
const gameStartedAt = new Map();

const leaderboardState = {
  version: 1,
  lastFinisher: null
};

function pruneGameLobby(slug) {
  const map = lobbyByGame.get(slug);
  if (!map) return;
  const cutoff = Date.now() - LOBBY_TTL_MS;
  for (const [uid, entry] of map.entries()) {
    if (entry.lastSeen < cutoff) map.delete(uid);
  }
}

function pingLobby(slug, user) {
  if (!slug || !user || user.role === 'admin') return getLobbyCount(slug);
  let map = lobbyByGame.get(slug);
  if (!map) {
    map = new Map();
    lobbyByGame.set(slug, map);
  }
  map.set(Number(user.id), {
    userId: Number(user.id),
    fullName: user.full_name || user.fullName || 'Student',
    avatar: user.avatar || '🦊',
    email: user.email || '',
    lastSeen: Date.now()
  });
  pruneGameLobby(slug);
  return map.size;
}

function leaveLobby(slug, userId) {
  if (!slug) return;
  const map = lobbyByGame.get(slug);
  if (map) map.delete(Number(userId));
}

function clearLobby(slug) {
  if (slug === 'all') {
    lobbyByGame.clear();
  } else {
    lobbyByGame.delete(slug);
  }
}

function getLobbyRoster(slug) {
  pruneGameLobby(slug);
  const map = lobbyByGame.get(slug);
  if (!map) return [];
  return Array.from(map.values())
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
    .map(({ userId, fullName, avatar }) => ({ userId, fullName, avatar }));
}

function getLobbyCount(slug) {
  pruneGameLobby(slug);
  const map = lobbyByGame.get(slug);
  return map ? map.size : 0;
}

function markGameLive(slug) {
  gameStartedAt.set(slug, Date.now());
}

function getGameStartedAt(slug) {
  return gameStartedAt.get(slug) || 0;
}

function bumpLeaderboardVersion(finisher = null) {
  leaderboardState.version += 1;
  if (finisher) {
    leaderboardState.lastFinisher = {
      userId: Number(finisher.userId || 0),
      fullName: String(finisher.fullName || 'Student'),
      avatar: String(finisher.avatar || '🦊'),
      gameSlug: String(finisher.gameSlug || ''),
      gameTitle: String(finisher.gameTitle || ''),
      score: Number(finisher.score || 0),
      at: Date.now()
    };
  }
  return leaderboardState.version;
}

function getLeaderboardVersion() {
  return {
    version: leaderboardState.version,
    lastFinisher: leaderboardState.lastFinisher
  };
}

module.exports = {
  pingLobby,
  leaveLobby,
  clearLobby,
  getLobbyRoster,
  getLobbyCount,
  markGameLive,
  getGameStartedAt,
  bumpLeaderboardVersion,
  getLeaderboardVersion
};

'use strict';

const crypto = require('crypto');
const express = require('express');
const { query, withTransaction, getDefaultMaxAttempts, getGameStates } = require('../db');
const { requireAuth, publicUser } = require('../auth');
const { GAMES, GAME_MAP, GAME_SLUGS } = require('../games-config');
const {
  pingLobby,
  leaveLobby,
  getLobbyCount,
  getLobbyRoster,
  getGameStartedAt,
  bumpLeaderboardVersion
} = require('../live-state');

const router = express.Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const [defaultMax, states, progRes] = await Promise.all([
      getDefaultMaxAttempts(),
      getGameStates(GAME_SLUGS),
      query(
        `SELECT game_slug, attempts_used, max_attempts, best_score, last_score, updated_at
         FROM game_progress
         WHERE user_id = $1`,
        [req.user.id]
      )
    ]);
    const progMap = Object.fromEntries(progRes.rows.map(r => [r.game_slug, r]));

    const isAdmin = req.user.role === 'admin';
    let totalScore = 0;
    let totalAttemptsUsed = 0;
    let totalAttemptsMax = 0;
    let gamesCompleted = 0;

    const allGames = GAMES.map(g => {
      const p = progMap[g.slug];
      const attemptsUsed = p ? Number(p.attempts_used) : 0;
      const maxAttempts = p ? Number(p.max_attempts) : defaultMax;
      const bestScore = p ? Number(p.best_score) : 0;
      const lastScore = p ? Number(p.last_score) : 0;
      const attemptsLeft = isAdmin ? 99 : Math.max(0, maxAttempts - attemptsUsed);
      const mode = states[g.slug] || 'live';
      const isLocked = mode === 'hidden';
      const inLobby = mode === 'lobby';

      totalScore += bestScore;

      return {
        ...g,
        mode,
        isLocked,
        inLobby,
        lobbyCount: getLobbyCount(g.slug),
        lobbyStudents: inLobby ? getLobbyRoster(g.slug) : [],
        attemptsUsed,
        maxAttempts,
        attemptsLeft,
        bestScore,
        lastScore,
        isAdminPreview: isAdmin
      };
    });

    // Hidden games are completely invisible to students; Admin sees all 11
    const games = isAdmin ? allGames : allGames.filter(g => g.mode !== 'hidden');
    for (const g of games) {
      totalAttemptsUsed += g.attemptsUsed;
      totalAttemptsMax += g.maxAttempts;
      if (g.attemptsUsed > 0) gamesCompleted++;
    }

    let rank = null;
    let totalStudents = 0;
    if (!isAdmin) {
      const rankRes = await query(
        `SELECT u.id, COALESCE(SUM(gp.best_score), 0)::INT AS total_score,
                COUNT(CASE WHEN gp.attempts_used > 0 THEN 1 END)::INT AS games_played
         FROM users u
         LEFT JOIN game_progress gp ON gp.user_id = u.id
         WHERE u.role = 'student'
         GROUP BY u.id
         ORDER BY total_score DESC, games_played DESC, u.id ASC`
      );
      totalStudents = rankRes.rows.length;
      const idx = rankRes.rows.findIndex(r => Number(r.id) === Number(req.user.id));
      rank = idx >= 0 ? idx + 1 : null;
    }

    res.json({
      games,
      defaultMaxAttempts: defaultMax,
      summary: {
        totalScore,
        rank,
        totalStudents,
        gamesCompleted,
        totalAttemptsUsed,
        totalAttemptsMax
      }
    });
  } catch (err) {
    next(err);
  }
});

// Zero-DB-query live lobby roster & mode snapshot for the Student Hub (safe for 60+ concurrent students)
router.get('/lobbies', requireAuth, async (req, res, next) => {
  try {
    const states = await getGameStates(GAME_SLUGS);
    const isAdmin = req.user.role === 'admin';
    const lobbies = {};
    for (const slug of GAME_SLUGS) {
      const mode = states[slug] || 'live';
      if (!isAdmin && mode === 'hidden') continue;
      lobbies[slug] = {
        mode,
        count: mode === 'lobby' ? getLobbyCount(slug) : 0,
        students: mode === 'lobby' ? getLobbyRoster(slug) : []
      };
    }
    res.json({ lobbies, ts: Date.now() });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug/status', requireAuth, async (req, res, next) => {
  try {
    const game = GAME_MAP[req.params.slug];
    if (!game) {
      return res.status(404).json({ error: 'Game not found.' });
    }
    const [defaultMax, states, progRes] = await Promise.all([
      getDefaultMaxAttempts(),
      getGameStates(GAME_SLUGS),
      query(
        `SELECT attempts_used, max_attempts, best_score, last_score
         FROM game_progress
         WHERE user_id = $1 AND game_slug = $2`,
        [req.user.id, game.slug]
      )
    ]);
    const p = progRes.rows[0];
    const isAdmin = req.user.role === 'admin';
    const mode = states[game.slug] || 'live';
    const isLocked = mode === 'hidden';
    const inLobby = mode === 'lobby';
    const attemptsUsed = p ? Number(p.attempts_used) : 0;
    const maxAttempts = p ? Number(p.max_attempts) : defaultMax;
    const bestScore = p ? Number(p.best_score) : 0;
    const lastScore = p ? Number(p.last_score) : 0;

    if (!isAdmin && inLobby) {
      pingLobby(game.slug, req.user);
    }

    res.json({
      user: publicUser(req.user),
      game,
      isAdmin,
      mode,
      isLocked,
      inLobby,
      lobbyCount: getLobbyCount(game.slug),
      lobbyStudents: inLobby ? getLobbyRoster(game.slug) : [],
      startedAt: getGameStartedAt(game.slug),
      attemptsUsed,
      maxAttempts,
      attemptsLeft: isAdmin ? 99 : Math.max(0, maxAttempts - attemptsUsed),
      bestScore,
      lastScore
    });
  } catch (err) {
    next(err);
  }
});

// Ultra-lightweight in-memory classroom lobby heartbeat (0 DB queries when cached!)
router.post('/:slug/lobby-ping', requireAuth, async (req, res, next) => {
  try {
    const game = GAME_MAP[req.params.slug];
    if (!game) return res.status(404).json({ error: 'Game not found.' });
    const states = await getGameStates(GAME_SLUGS);
    const mode = states[game.slug] || 'live';
    if (req.user.role !== 'admin' && mode === 'lobby') {
      pingLobby(game.slug, req.user);
    } else if (req.user.role !== 'admin' && mode !== 'lobby') {
      leaveLobby(game.slug, req.user.id);
    }
    res.json({
      mode,
      isLocked: mode === 'hidden',
      inLobby: mode === 'lobby',
      lobbyCount: getLobbyCount(game.slug),
      lobbyStudents: mode === 'lobby' ? getLobbyRoster(game.slug) : [],
      startedAt: getGameStartedAt(game.slug)
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:slug/lobby-leave', requireAuth, (req, res) => {
  leaveLobby(req.params.slug, req.user.id);
  res.json({ ok: true });
});

router.post('/:slug/start', requireAuth, async (req, res, next) => {
  try {
    const game = GAME_MAP[req.params.slug];
    if (!game) {
      return res.status(404).json({ error: 'Game not found.' });
    }

    if (req.user.role !== 'admin') {
      const states = await getGameStates(GAME_SLUGS);
      const mode = states[game.slug] || 'live';
      if (mode === 'hidden') {
        return res.status(403).json({
          error: `${game.title} is currently hidden by your instructor.`,
          isLocked: true,
          mode: 'hidden'
        });
      }
      if (mode === 'lobby') {
        pingLobby(game.slug, req.user);
        return res.status(403).json({
          error: `${game.title} is in Classroom Lobby — practice the demo while your instructor starts everyone together!`,
          inLobby: true,
          mode: 'lobby',
          lobbyCount: getLobbyCount(game.slug),
          lobbyStudents: getLobbyRoster(game.slug)
        });
      }
    }

    const sessionId = crypto.randomUUID();

    if (req.user.role === 'admin') {
      await query(
        `INSERT INTO game_sessions (id, user_id, game_slug, status)
         VALUES ($1, $2, $3, 'preview')`,
        [sessionId, req.user.id, game.slug]
      );
      return res.json({
        sessionId,
        isAdmin: true,
        attemptsUsed: 0,
        maxAttempts: 99,
        attemptsLeft: 99,
        bestScore: 0
      });
    }

    leaveLobby(game.slug, req.user.id);

    const result = await withTransaction(async db => {
      const defaultMax = await getDefaultMaxAttempts(db);

      await db.query(
        `INSERT INTO game_progress (user_id, game_slug, attempts_used, max_attempts)
         VALUES ($1, $2, 0, $3)
         ON CONFLICT (user_id, game_slug) DO NOTHING`,
        [req.user.id, game.slug, defaultMax]
      );

      const updated = await db.query(
        `UPDATE game_progress
         SET attempts_used = attempts_used + 1, updated_at = NOW()
         WHERE user_id = $1 AND game_slug = $2 AND attempts_used < max_attempts
         RETURNING attempts_used, max_attempts, best_score, last_score`,
        [req.user.id, game.slug]
      );

      if (updated.rows.length === 0) {
        const current = await db.query(
          `SELECT attempts_used, max_attempts, best_score
           FROM game_progress WHERE user_id = $1 AND game_slug = $2`,
          [req.user.id, game.slug]
        );
        return {
          allowed: false,
          row: current.rows[0]
        };
      }

      await db.query(
        `INSERT INTO game_sessions (id, user_id, game_slug, status)
         VALUES ($1, $2, $3, 'started')`,
        [sessionId, req.user.id, game.slug]
      );

      return {
        allowed: true,
        row: updated.rows[0]
      };
    });

    if (!result.allowed) {
      const maxAttempts = Number(result.row?.max_attempts ?? 1);
      return res.status(403).json({
        error: `You have used all ${maxAttempts} ${maxAttempts === 1 ? 'attempt' : 'attempts'} for ${game.title}. Ask your instructor if you need a reset.`,
        attemptsUsed: Number(result.row?.attempts_used ?? maxAttempts),
        maxAttempts,
        attemptsLeft: 0,
        bestScore: Number(result.row?.best_score ?? 0)
      });
    }

    const row = result.row;
    const attemptsUsed = Number(row.attempts_used);
    const maxAttempts = Number(row.max_attempts);
    res.json({
      sessionId,
      isAdmin: false,
      attemptsUsed,
      maxAttempts,
      attemptsLeft: Math.max(0, maxAttempts - attemptsUsed),
      bestScore: Number(row.best_score)
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:slug/submit', requireAuth, async (req, res, next) => {
  try {
    const game = GAME_MAP[req.params.slug];
    if (!game) {
      return res.status(404).json({ error: 'Game not found.' });
    }

    const sessionId = String(req.body?.sessionId || '').trim();
    const rawScore = Number(req.body?.score);
    const score = Number.isFinite(rawScore)
      ? Math.max(0, Math.min(100000, Math.round(rawScore)))
      : 0;

    if (!sessionId) {
      return res.status(400).json({ error: 'Missing game session token.' });
    }

    if (req.user.role === 'admin') {
      await query(
        `UPDATE game_sessions
         SET score = $1, status = 'preview_completed', completed_at = NOW()
         WHERE id = $2 AND user_id = $3`,
        [score, sessionId, req.user.id]
      );
      return res.json({
        isAdmin: true,
        score,
        bestScore: score,
        isNewBest: false,
        attemptsUsed: 0,
        maxAttempts: 99,
        attemptsLeft: 99
      });
    }

    const result = await withTransaction(async db => {
      const sess = await db.query(
        `UPDATE game_sessions
         SET score = $1, status = 'completed', completed_at = NOW()
         WHERE id = $2 AND user_id = $3 AND game_slug = $4 AND status = 'started'
         RETURNING id`,
        [score, sessionId, req.user.id, game.slug]
      );

      if (sess.rows.length === 0) {
        const current = await db.query(
          `SELECT attempts_used, max_attempts, best_score, last_score
           FROM game_progress WHERE user_id = $1 AND game_slug = $2`,
          [req.user.id, game.slug]
        );
        return { duplicate: true, row: current.rows[0] };
      }

      const prevRes = await db.query(
        `SELECT best_score FROM game_progress WHERE user_id = $1 AND game_slug = $2`,
        [req.user.id, game.slug]
      );
      const prevBest = Number(prevRes.rows[0]?.best_score ?? 0);
      const defaultMax = await getDefaultMaxAttempts(db);

      const updated = await db.query(
        `INSERT INTO game_progress (user_id, game_slug, attempts_used, max_attempts, best_score, last_score, updated_at)
         VALUES ($1, $2, 1, $3, $4, $4, NOW())
         ON CONFLICT (user_id, game_slug)
         DO UPDATE SET last_score = $4,
                       best_score = GREATEST(game_progress.best_score, $4),
                       updated_at = NOW()
         RETURNING attempts_used, max_attempts, best_score, last_score`,
        [req.user.id, game.slug, defaultMax, score]
      );

      return {
        duplicate: false,
        isNewBest: score > prevBest,
        row: updated.rows[0]
      };
    });

    if (result.duplicate) {
      const r = result.row;
      const attemptsUsed = Number(r?.attempts_used ?? 0);
      const maxAttempts = Number(r?.max_attempts ?? 1);
      return res.json({
        alreadySubmitted: true,
        score,
        bestScore: Number(r?.best_score ?? 0),
        lastScore: Number(r?.last_score ?? 0),
        isNewBest: false,
        attemptsUsed,
        maxAttempts,
        attemptsLeft: Math.max(0, maxAttempts - attemptsUsed)
      });
    }

    // Trigger instant post-game live sync for all open Scorecards!
    bumpLeaderboardVersion({
      userId: req.user.id,
      fullName: req.user.full_name,
      avatar: req.user.avatar,
      gameSlug: game.slug,
      gameTitle: game.title,
      score
    });

    const row = result.row;
    const attemptsUsed = Number(row.attempts_used);
    const maxAttempts = Number(row.max_attempts);
    res.json({
      score,
      bestScore: Number(row.best_score),
      lastScore: Number(row.last_score),
      isNewBest: result.isNewBest,
      attemptsUsed,
      maxAttempts,
      attemptsLeft: Math.max(0, maxAttempts - attemptsUsed)
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

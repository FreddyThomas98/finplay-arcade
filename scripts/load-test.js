'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

// Use an isolated temporary database directory for testing
const tmpDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'finplay-test-'));
process.env.LOCAL_DB_DIR = tmpDbDir;
process.env.DATABASE_URL = '';
process.env.ADMIN_EMAIL = 'admin@gmail.com';
process.env.ADMIN_PASSWORD = 'Admin@123';
process.env.DEFAULT_MAX_ATTEMPTS = '1';
process.env.PORT = '0';

const { initDb, closeDb } = require('../server/db');
const { app } = require('../server/index');

const EXPECTED_ORDER = [
  'finance-scramble',
  'quadrant-archery',
  'finance-wordsearch',
  'accounting-crossword',
  'flappy-finance',
  'finance-hangman',
  'finance-blaster',
  'cash-collector',
  'debit-drift',
  'ledger-factory',
  'boardroom-blitz'
];

async function req(baseUrl, pathname, { method = 'GET', body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const setCookie = res.headers.get('set-cookie');
  const nextCookie = setCookie ? setCookie.split(';')[0] : cookie;
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json')
    ? await res.json()
    : await res.text();
  return { status: res.status, data, cookie: nextCookie };
}

async function run() {
  await initDb();
  const server = await new Promise(resolve => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`🧪 Running FinPlay Arcade 11-game verification suite against ${baseUrl}...`);

  try {
    // 1. Health check
    const health = await req(baseUrl, '/api/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.ok, true);
    console.log('  ✅ 1. Health check passed');

    // 2. 35 concurrent student signups
    const N = 35;
    const t0 = Date.now();
    const signups = await Promise.all(
      Array.from({ length: N }, (_, i) =>
        req(baseUrl, '/api/auth/signup', {
          method: 'POST',
          body: {
            fullName: `Student ${i + 1}`,
            email: `student${i + 1}@gmail.com`,
            password: `pass${i + 1}`,
            avatar: '🦊'
          }
        })
      )
    );
    signups.forEach((r, i) => {
      assert.strictEqual(r.status, 201, `Signup failed for student ${i + 1}: ${JSON.stringify(r.data)}`);
      assert.ok(r.cookie, `Missing auth cookie for student ${i + 1}`);
    });
    console.log(`  ✅ 2. ${N} concurrent student signups passed (${Date.now() - t0}ms)`);

    // 3. Duplicate email rejection
    const dup = await req(baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { fullName: 'Dup', email: 'student1@gmail.com', password: 'password1' }
    });
    assert.strictEqual(dup.status, 409);
    console.log('  ✅ 3. Duplicate Gmail rejection passed');

    // 4. All 35 students simultaneously play & submit the SAME game across 3 different games (Scramble, Archery, Ledger Factory)
    const t1 = Date.now();
    const stressGames = ['finance-scramble', 'quadrant-archery', 'ledger-factory'];
    for (const slug of stressGames) {
      await Promise.all(
        signups.map(async (s, idx) => {
          const start = await req(baseUrl, `/api/games/${slug}/start`, {
            method: 'POST',
            body: {},
            cookie: s.cookie
          });
          assert.strictEqual(start.status, 200, `Start failed on ${slug} for student ${idx + 1}`);
          assert.strictEqual(start.data.maxAttempts, 1, 'Expected 1 max attempt');
          assert.strictEqual(start.data.attemptsLeft, 0, 'Expected 0 attempts left after 1st start');

          const score = (idx + 1) * 100;
          const submit = await req(baseUrl, `/api/games/${slug}/submit`, {
            method: 'POST',
            body: { sessionId: start.data.sessionId, score },
            cookie: s.cookie
          });
          assert.strictEqual(submit.status, 200, `Submit failed on ${slug} for student ${idx + 1}`);
          assert.strictEqual(submit.data.bestScore, score);
          assert.strictEqual(submit.data.attemptsLeft, 0);
        })
      );
    }
    console.log(`  ✅ 4. ${N} concurrent students playing SAME game simultaneously passed across ${stressGames.length} games (${Date.now() - t1}ms)`);

    // 5. Race-condition test: 5 simultaneous starts for Student 1 on Word Search -> ONLY 1 allowed (1-attempt cap)!
    const s1 = signups[0];
    const burst = await Promise.all(
      Array.from({ length: 5 }, () =>
        req(baseUrl, '/api/games/finance-wordsearch/start', {
          method: 'POST',
          body: {},
          cookie: s1.cookie
        })
      )
    );
    const allowed = burst.filter(r => r.status === 200);
    const blocked = burst.filter(r => r.status === 403);
    assert.strictEqual(allowed.length, 1, `Expected exactly 1 allowed start, got ${allowed.length}`);
    assert.strictEqual(blocked.length, 4, `Expected 4 blocked starts, got ${blocked.length}`);

    const wsSub = await req(baseUrl, '/api/games/finance-wordsearch/submit', {
      method: 'POST',
      body: { sessionId: allowed[0].data.sessionId, score: 850 },
      cookie: s1.cookie
    });
    assert.strictEqual(wsSub.status, 200);
    assert.strictEqual(wsSub.data.bestScore, 850);
    assert.strictEqual(wsSub.data.attemptsLeft, 0);
    console.log('  ✅ 5. Atomic 1-attempt cap passed under 5-request parallel burst');

    // 6. Exact 11-game order, leaderboard accuracy (all 35 saved scores), student blocked from admin & answer-key
    const board = await req(baseUrl, '/api/leaderboard', { cookie: s1.cookie });
    assert.strictEqual(board.status, 200);
    assert.deepStrictEqual(board.data.games.map(g => g.slug), EXPECTED_ORDER);
    assert.strictEqual(board.data.overall.length, N);
    // Verify all 35 students saved exact scores on all 3 stress games
    for (const slug of stressGames) {
      assert.strictEqual(board.data.byGame[slug].length, N, `Expected all ${N} scores on ${slug}`);
    }
    assert.strictEqual(board.data.overall[0].fullName, 'Student 35'); // 3500 * 3 = 10500 pts
    assert.strictEqual(board.data.overall[0].totalScore, 10500);

    const forbiddenAdmin = await req(baseUrl, '/api/admin/overview', { cookie: s1.cookie });
    assert.strictEqual(forbiddenAdmin.status, 403);
    const forbiddenAk = await req(baseUrl, '/api/admin/answer-key', { cookie: s1.cookie });
    assert.strictEqual(forbiddenAk.status, 403);
    console.log('  ✅ 6. Exact 11-game ordering, 35/35 score persistence & student admin/answer-key blocks passed');

    // 7. Admin login, concepts & answer-key verification, single-student & all-student reset, CSV export
    const adminLogin = await req(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@gmail.com', password: 'Admin@123' }
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminCookie = adminLogin.cookie;

    const overview = await req(baseUrl, '/api/admin/overview', { cookie: adminCookie });
    assert.strictEqual(overview.status, 200);
    assert.strictEqual(overview.data.games.length, 11);
    assert.strictEqual(overview.data.defaultMaxAttempts, 1);
    overview.data.games.forEach(g => assert.ok(g.concept && g.concept.length > 20, `Missing concept for ${g.slug}`));

    const akRes = await req(baseUrl, '/api/admin/answer-key', { cookie: adminCookie });
    assert.strictEqual(akRes.status, 200);
    assert.strictEqual(akRes.data.games.length, 11);
    assert.deepStrictEqual(akRes.data.games.map(g => g.slug), EXPECTED_ORDER);

    const s1Id = overview.data.students.find(st => st.email === 'student1@gmail.com').id;
    const resetOne = await req(baseUrl, '/api/admin/reset-student', {
      method: 'POST',
      body: { userId: s1Id, gameSlug: 'finance-wordsearch', clearScores: false },
      cookie: adminCookie
    });
    assert.strictEqual(resetOne.status, 200);

    const statusAfterReset = await req(baseUrl, '/api/games/finance-wordsearch/status', { cookie: s1.cookie });
    assert.strictEqual(statusAfterReset.data.attemptsLeft, 1);
    assert.strictEqual(statusAfterReset.data.bestScore, 850);

    const resetAll = await req(baseUrl, '/api/admin/reset-all', {
      method: 'POST',
      body: { gameSlug: 'all', clearScores: true },
      cookie: adminCookie
    });
    assert.strictEqual(resetAll.status, 200);

    const csv = await req(baseUrl, '/api/admin/export-csv', { cookie: adminCookie });
    assert.strictEqual(csv.status, 200);
    assert.ok(csv.data.includes('Student 35'));
    console.log('  ✅ 7. Admin concepts, 11-game Answer Key, resets & CSV export passed');

    // 8. Admin Lock HIDES game from students on Hub & Scorecard AND blocks start (Admin still sees all 11!)
    const lockRes = await req(baseUrl, '/api/admin/toggle-lock', {
      method: 'POST',
      body: { gameSlug: 'boardroom-blitz', locked: true },
      cookie: adminCookie
    });
    assert.strictEqual(lockRes.status, 200);

    const studentHub = await req(baseUrl, '/api/games', { cookie: s1.cookie });
    assert.strictEqual(studentHub.data.games.length, 10, 'Locked game must be hidden from student hub');
    assert.ok(!studentHub.data.games.some(g => g.slug === 'boardroom-blitz'));

    const studentBoard = await req(baseUrl, '/api/leaderboard', { cookie: s1.cookie });
    assert.strictEqual(studentBoard.data.games.length, 10, 'Locked game must be hidden from student scorecard');

    const adminHub = await req(baseUrl, '/api/games', { cookie: adminCookie });
    assert.strictEqual(adminHub.data.games.length, 11, 'Admin must still see all 11 games');
    assert.strictEqual(adminHub.data.games.find(g => g.slug === 'boardroom-blitz').isLocked, true);

    const blockedStart = await req(baseUrl, '/api/games/boardroom-blitz/start', {
      method: 'POST',
      body: {},
      cookie: s1.cookie
    });
    assert.strictEqual(blockedStart.status, 403);
    assert.strictEqual(blockedStart.data.isLocked, true);

    const adminStartLocked = await req(baseUrl, '/api/games/boardroom-blitz/start', {
      method: 'POST',
      body: {},
      cookie: adminCookie
    });
    assert.strictEqual(adminStartLocked.status, 200);

    const unlockRes = await req(baseUrl, '/api/admin/toggle-lock', {
      method: 'POST',
      body: { gameSlug: 'boardroom-blitz', locked: false },
      cookie: adminCookie
    });
    assert.strictEqual(unlockRes.status, 200);
    const studentHubAfterUnlock = await req(baseUrl, '/api/games', { cookie: s1.cookie });
    assert.strictEqual(studentHubAfterUnlock.data.games.length, 11);
    console.log('  ✅ 8. Admin lock hides games from students (hub + scorecard + start) while keeping Admin preview');

    console.log('\n🎉 ALL 8 VERIFICATION TESTS PASSED (11 games, 35 concurrent users, 0 failures)!');
  } finally {
    await new Promise(resolve => server.close(resolve));
    await closeDb();
    fs.rmSync(tmpDbDir, { recursive: true, force: true });
  }
}

run().catch(err => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

const tmpDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'finplay-stress-'));
process.env.LOCAL_DB_DIR = tmpDbDir;
process.env.DATABASE_URL = '';
process.env.ADMIN_EMAIL = 'admin@gmail.com';
process.env.ADMIN_PASSWORD = 'Admin@123';
process.env.DEFAULT_MAX_ATTEMPTS = '1';
process.env.PORT = '0';

const { initDb, closeDb } = require('../server/db');
const { app } = require('../server/index');

async function req(baseUrl, pathname, { method = 'GET', body, cookie, ip } = {}) {
  const t0 = performance.now();
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  if (ip) headers['X-Forwarded-For'] = ip;
  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const setCookie = res.headers.get('set-cookie');
  const nextCookie = setCookie ? setCookie.split(';')[0] : cookie;
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, data, cookie: nextCookie, ms: performance.now() - t0 };
}

function statsOf(latencies) {
  const s = latencies.slice().sort((a, b) => a - b);
  const p = q => s[Math.min(s.length - 1, Math.floor(s.length * q))] || 0;
  const avg = s.reduce((a, b) => a + b, 0) / (s.length || 1);
  return {
    avg: Math.round(avg),
    p50: Math.round(p(0.5)),
    p95: Math.round(p(0.95)),
    max: Math.round(s[s.length - 1] || 0)
  };
}

async function run() {
  await initDb();
  const server = await new Promise(resolve => {
    const s = app.listen(0, () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  console.log(`\n🚀 FINPLAY ARCADE REAL-TIME SIMULATION & STRESS TEST (${baseUrl})\n`);

  try {
    // Admin login
    const adm = await req(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@gmail.com', password: 'Admin@123' },
      ip: '10.0.0.1'
    });
    assert.strictEqual(adm.status, 200);
    const adminCookie = adm.cookie;

    // =========================================================================
    // PHASE 1: FULL 30-USER REAL-TIME CLASSROOM SIMULATION (SHARED SCHOOL WI-FI)
    // =========================================================================
    console.log('=== PHASE 1: 30-USER REAL-TIME CLASSROOM SIMULATION (1 Shared Wi-Fi IP) ===');
    const N = 30;
    const sharedWifiIp = '203.0.113.50';

    // 1a. Admin opens Business Archery in Lobby mode
    const openLobby = await req(baseUrl, '/api/admin/set-game-mode', {
      method: 'POST',
      body: { gameSlug: 'quadrant-archery', mode: 'lobby' },
      cookie: adminCookie,
      ip: '10.0.0.1'
    });
    assert.strictEqual(openLobby.status, 200);

    // 1b. 30 students sign up at the same time from the SAME classroom Wi-Fi IP
    const tSign = performance.now();
    const students = await Promise.all(
      Array.from({ length: N }, (_, i) =>
        req(baseUrl, '/api/auth/signup', {
          method: 'POST',
          body: {
            fullName: `Classmate ${i + 1}`,
            email: `classmate${i + 1}@gmail.com`,
            password: `pass${i + 1}`,
            avatar: ['🦊', '🚀', '🦁', '🐼', '⚡'][i % 5]
          },
          ip: sharedWifiIp
        })
      )
    );
    const signOk = students.filter(r => r.status === 201).length;
    assert.strictEqual(signOk, N, `Expected ${N} signups, got ${signOk}`);
    console.log(`  ✅ 30 simultaneous signups (same Wi-Fi IP): ${Math.round(performance.now() - tSign)}ms | lat=${JSON.stringify(statsOf(students.map(s => s.ms)))}`);

    // 1c. All 30 students join the Lobby & heartbeat while practicing demo
    const pings = await Promise.all(
      students.map(s =>
        req(baseUrl, '/api/games/quadrant-archery/lobby-ping', {
          method: 'POST',
          body: {},
          cookie: s.cookie,
          ip: sharedWifiIp
        })
      )
    );
    pings.forEach(p => {
      assert.strictEqual(p.status, 200);
      assert.strictEqual(p.data.mode, 'lobby');
    });
    const lobbyCheck = await req(baseUrl, '/api/admin/lobby-status', { cookie: adminCookie, ip: '10.0.0.1' });
    assert.strictEqual(lobbyCheck.data.lobbies['quadrant-archery'].count, N);
    console.log(`  ✅ 30 students joined Lobby simultaneously: count=${lobbyCheck.data.lobbies['quadrant-archery'].count}/30 | lat=${JSON.stringify(statsOf(pings.map(p => p.ms)))}`);

    // 1d. All 30 try clicking Start early -> MUST all be blocked cleanly (403 inLobby)
    const earlyStarts = await Promise.all(
      students.map(s =>
        req(baseUrl, '/api/games/quadrant-archery/start', {
          method: 'POST',
          body: {},
          cookie: s.cookie,
          ip: sharedWifiIp
        })
      )
    );
    const blockedCount = earlyStarts.filter(r => r.status === 403 && r.data.inLobby === true).length;
    assert.strictEqual(blockedCount, N, `Expected all ${N} early starts blocked, got ${blockedCount}`);
    console.log(`  ✅ Early-start protection: ${blockedCount}/30 held in Lobby (0 bypasses)`);

    // 1e. Projector opens Scorecard & starts polling /api/leaderboard/version
    const vBefore = (await req(baseUrl, '/api/leaderboard/version', { cookie: adminCookie, ip: '10.0.0.1' })).data.version;
    let projectorUpdatesSeen = 0;
    let lastSeenV = vBefore;
    const projectorPoll = setInterval(async () => {
      const r = await req(baseUrl, '/api/leaderboard/version', { cookie: adminCookie, ip: '10.0.0.1' }).catch(() => null);
      if (r && r.status === 200 && r.data.version !== lastSeenV) {
        lastSeenV = r.data.version;
        projectorUpdatesSeen++;
      }
    }, 150);

    // 1f. Admin clicks "Start Live" -> All 30 students detect 'live' & hit /start TOGETHER!
    await req(baseUrl, '/api/admin/set-game-mode', {
      method: 'POST',
      body: { gameSlug: 'quadrant-archery', mode: 'live' },
      cookie: adminCookie,
      ip: '10.0.0.1'
    });

    const tStart = performance.now();
    const realStarts = await Promise.all(
      students.map(s =>
        req(baseUrl, '/api/games/quadrant-archery/start', {
          method: 'POST',
          body: {},
          cookie: s.cookie,
          ip: sharedWifiIp
        })
      )
    );
    const startsOk = realStarts.filter(r => r.status === 200).length;
    assert.strictEqual(startsOk, N, `Expected ${N} live starts, got ${startsOk}`);
    console.log(`  ✅ Synchronized 30-student thundering-herd /start: ${Math.round(performance.now() - tStart)}ms | lat=${JSON.stringify(statsOf(realStarts.map(r => r.ms)))}`);

    // 1g. Students play staggered real-time durations (100ms - 1100ms) and submit scores!
    const submitResults = await Promise.all(
      students.map(async (s, i) => {
        await new Promise(r => setTimeout(r, 100 + Math.floor(Math.random() * 900)));
        const score = 500 + (i + 1) * 40;
        return req(baseUrl, '/api/games/quadrant-archery/submit', {
          method: 'POST',
          body: { sessionId: realStarts[i].data.sessionId, score },
          cookie: s.cookie,
          ip: sharedWifiIp
        });
      })
    );
    clearInterval(projectorPoll);
    const submitsOk = submitResults.filter(r => r.status === 200).length;
    assert.strictEqual(submitsOk, N, `Expected ${N} score saves, got ${submitsOk}`);

    const finalBoard = await req(baseUrl, '/api/leaderboard', { cookie: adminCookie, ip: '10.0.0.1' });
    assert.strictEqual(finalBoard.data.byGame['quadrant-archery'].length, N);
    assert.strictEqual(finalBoard.data.byGame['quadrant-archery'][0].bestScore, 500 + N * 40);
    assert.ok(finalBoard.data.version >= vBefore + N, 'Expected leaderboard version to increment per finisher');
    console.log(`  ✅ All 30 real-time scores saved & verified on Leaderboard! Projector live sync updates caught: ${projectorUpdatesSeen} | final version=${finalBoard.data.version} | submit lat=${JSON.stringify(statsOf(submitResults.map(r => r.ms)))}`);

    // 1h. Admin Bulk Select & Reset 10 students + Bulk Delete 5 students
    const overview = await req(baseUrl, '/api/admin/overview', { cookie: adminCookie, ip: '10.0.0.1' });
    const first10Ids = overview.data.students.slice(0, 10).map(s => s.id);
    const bulkReset = await req(baseUrl, '/api/admin/bulk-reset-students', {
      method: 'POST',
      body: { userIds: first10Ids, gameSlug: 'quadrant-archery', clearScores: false },
      cookie: adminCookie,
      ip: '10.0.0.1'
    });
    assert.strictEqual(bulkReset.status, 200);
    assert.strictEqual(bulkReset.data.affectedCount, 10);

    const last5Ids = overview.data.students.slice(-5).map(s => s.id);
    const bulkDel = await req(baseUrl, '/api/admin/bulk-delete-students', {
      method: 'POST',
      body: { userIds: last5Ids },
      cookie: adminCookie,
      ip: '10.0.0.1'
    });
    assert.strictEqual(bulkDel.status, 200);
    assert.strictEqual(bulkDel.data.deletedCount, 5);
    console.log('  ✅ Admin Bulk Reset (10 selected) & Bulk Delete (5 selected) verified!');

    // =========================================================================
    // PHASE 2: ESCALATING STRESS TEST — FINDING EXACT BREAKING POINTS & LIMITS
    // =========================================================================
    console.log('\n=== PHASE 2: ESCALATING STRESS TEST & BREAKING-POINT ANALYSIS ===');

    // 2A. Test Auth Rate Limiter limit on 1 shared school Wi-Fi IP (max 200 / 10min)
    let authSuccess = 0, auth429 = 0;
    const burstIp = '198.51.100.77';
    const authBatch = await Promise.all(
      Array.from({ length: 215 }, (_, i) =>
        req(baseUrl, '/api/auth/login', {
          method: 'POST',
          body: { email: 'nonexistent@gmail.com', password: 'wrong' },
          ip: burstIp
        })
      )
    );
    authBatch.forEach(r => { if (r.status === 429) auth429++; else authSuccess++; });
    console.log(`  🔎 [Limit 1 — Auth Rate Limit / Shared IP]: 215 rapid logins -> ${authSuccess} handled, ${auth429} blocked (429) (Limit = 200 auth requests / 10 min per IP)`);

    // 2B. Create 150 active student tokens across unique IPs to stress concurrency itself!
    const tCreate150 = performance.now();
    const stressUsers = [];
    for (let batch = 0; batch < 5; batch++) {
      const part = await Promise.all(
        Array.from({ length: 30 }, (_, j) => {
          const id = batch * 30 + j + 1;
          return req(baseUrl, '/api/auth/signup', {
            method: 'POST',
            body: { fullName: `Stress ${id}`, email: `stress${id}@gmail.com`, password: `pass${id}`, avatar: '⚡' },
            ip: `10.1.${batch}.${j + 1}`
          });
        })
      );
      stressUsers.push(...part);
    }
    console.log(`  📊 Created 150 stress accounts (bcrypt cost 10): ${Math.round(performance.now() - tCreate150)}ms total (~${Math.round((performance.now() - tCreate150) / 150)}ms/signup CPU cost)`);

    // 2C. Lobby Heartbeat Storm: 30 -> 60 -> 120 -> 150 simultaneous lobby-pings (0 DB queries!)
    await req(baseUrl, '/api/admin/set-game-mode', {
      method: 'POST',
      body: { gameSlug: 'finance-scramble', mode: 'lobby' },
      cookie: adminCookie,
      ip: '10.0.0.1'
    });
    for (const c of [30, 60, 120, 150]) {
      const res = await Promise.all(
        stressUsers.slice(0, c).map((u, i) =>
          req(baseUrl, '/api/games/finance-scramble/lobby-ping', {
            method: 'POST',
            body: {},
            cookie: u.cookie,
            ip: sharedWifiIp
          })
        )
      );
      const ok = res.filter(r => r.status === 200).length;
      const err429 = res.filter(r => r.status === 429).length;
      console.log(`  📊 [Lobby Heartbeat Storm @ ${c} concurrent]: ${ok}/${c} OK, 429=${err429} | lat=${JSON.stringify(statsOf(res.map(r => r.ms)))}`);
    }

    // 2D. Simultaneous /start + /submit Thundering Herd: 30 -> 60 -> 100 -> 150 concurrent DB transactions!
    await req(baseUrl, '/api/admin/set-game-mode', {
      method: 'POST',
      body: { gameSlug: 'finance-scramble', mode: 'live' },
      cookie: adminCookie,
      ip: '10.0.0.1'
    });
    await req(baseUrl, '/api/admin/set-game-mode', {
      method: 'POST',
      body: { gameSlug: 'ledger-factory', mode: 'live' },
      cookie: adminCookie,
      ip: '10.0.0.1'
    });
    await req(baseUrl, '/api/admin/set-game-mode', {
      method: 'POST',
      body: { gameSlug: 'debit-drift', mode: 'live' },
      cookie: adminCookie,
      ip: '10.0.0.1'
    });
    await req(baseUrl, '/api/admin/set-game-mode', {
      method: 'POST',
      body: { gameSlug: 'flappy-finance', mode: 'live' },
      cookie: adminCookie,
      ip: '10.0.0.1'
    });

    const herdPlan = [
      { c: 30, slug: 'finance-scramble' },
      { c: 60, slug: 'ledger-factory' },
      { c: 100, slug: 'debit-drift' },
      { c: 150, slug: 'flappy-finance' }
    ];
    for (const { c, slug } of herdPlan) {
      const tHerd = performance.now();
      const sRes = await Promise.all(
        stressUsers.slice(0, c).map((u, i) =>
          req(baseUrl, `/api/games/${slug}/start`, {
            method: 'POST',
            body: {},
            cookie: u.cookie,
            ip: `10.2.0.${i + 1}`
          })
        )
      );
      const subRes = await Promise.all(
        stressUsers.slice(0, c).map((u, i) =>
          sRes[i].status === 200
            ? req(baseUrl, `/api/games/${slug}/submit`, {
                method: 'POST',
                body: { sessionId: sRes[i].data.sessionId, score: 1000 + i },
                cookie: u.cookie,
                ip: `10.2.0.${i + 1}`
              })
            : { status: 0, ms: 0 }
        )
      );
      const okStart = sRes.filter(r => r.status === 200).length;
      const okSub = subRes.filter(r => r.status === 200).length;
      const totalMs = Math.round(performance.now() - tHerd);
      console.log(`  📊 [DB Start+Submit Herd @ ${c} concurrent on ${slug}]: start=${okStart}/${c}, submit=${okSub}/${c}, total=${totalMs}ms | submitLat=${JSON.stringify(statsOf(subRes.map(r => r.ms)))}`);
    }

    // 2E. Scorecard Full Read Storm: 100 concurrent clients opening Scorecard at exact same instant
    const readStorm = await Promise.all(
      stressUsers.slice(0, 100).map((u, i) =>
        req(baseUrl, '/api/leaderboard', { cookie: u.cookie, ip: `10.3.0.${i + 1}` })
      )
    );
    const readOk = readStorm.filter(r => r.status === 200).length;
    const memMb = Math.round(process.memoryUsage().rss / 1024 / 1024);
    console.log(`  📊 [Full Leaderboard Read Storm @ 100 concurrent]: ${readOk}/100 OK | lat=${JSON.stringify(statsOf(readStorm.map(r => r.ms)))} | Node RSS=${memMb} MB`);

    console.log('\n✅ STRESS TEST COMPLETE!\n');
  } finally {
    await new Promise(resolve => server.close(resolve));
    await closeDb();
    fs.rmSync(tmpDbDir, { recursive: true, force: true });
  }
}

run().catch(err => {
  console.error('❌ Stress test failed:', err);
  process.exit(1);
});

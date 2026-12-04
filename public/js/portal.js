(() => {
  'use strict';

  const API = window.FinPlayAPI;
  const $ = id => document.getElementById(id);

  let currentUser = null;
  let avatars = ['🦊', '🚀', '🦁', '🐼', '⚡', '👾', '🦄', '🐯', '🐙', '🦅', '🐸', '🤖'];
  let selectedAvatar = avatars[0];
  let activeView = 'hub';
  let activeAdminTab = 'games';
  let leaderboardData = null;
  let activeBoardFilter = 'overall';
  let lastBoardVersion = 0;
  let prevRankMap = new Map();
  let prevScoreMap = new Map();
  let prevLeaderId = null;
  let justUpdatedUserIds = new Set();
  let scoreGainMap = new Map();
  let rankDeltaMap = new Map();

  let adminData = null;
  let selectedStudentIds = new Set();
  let answerKeyData = null;
  let activeAkFilter = 'all';

  let boardPollTimer = null;
  let adminLobbyTimer = null;
  let hubLobbyTimer = null;
  let hubGamesMeta = new Map();
  let openLobbyModalSlug = null;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, type = 'ok') {
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' error' : '');
    el.textContent = msg;
    $('toastContainer').appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  function launchConfetti() {
    const canvas = $('confettiCanvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#f59e0b', '#14b8a6', '#6366f1', '#10b981', '#f43f5e'];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      w: 7 + Math.random() * 6,
      h: 5 + Math.random() * 4,
      vx: (Math.random() - 0.5) * 4.8,
      vy: 3 + Math.random() * 4.8,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.22,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    let frames = 0;
    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (++frames < 110) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(step);
  }

  function animateCount(el, fromVal, toVal, duration = 650) {
    if (!el) return;
    if (fromVal === toVal) {
      el.textContent = toVal.toLocaleString();
      return;
    }
    const start = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const ease = 1 - Math.pow(1 - p, 3);
      const val = Math.round(fromVal + (toVal - fromVal) * ease);
      el.textContent = val.toLocaleString();
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function getTitleBadge(score, isAdmin) {
    if (isAdmin) return 'Instructor & Admin';
    if (score >= 8000) return 'Finance Legend';
    if (score >= 5000) return 'Balance Boss';
    if (score >= 2500) return 'Cash Captain';
    if (score >= 800) return 'Ledger Explorer';
    return 'Coin Rookie';
  }

  // Modal Helper
  function openModal({ title, message, extraHtml = '', actions = [] }) {
    $('modalTitle').textContent = title;
    $('modalMessage').textContent = message;
    $('modalBodyExtra').innerHTML = extraHtml;
    const act = $('modalActions');
    act.innerHTML = '';
    actions.forEach(a => {
      const btn = document.createElement('button');
      btn.className = a.className || 'btn btn-ghost';
      btn.textContent = a.label;
      btn.onclick = () => {
        closeModal();
        if (a.onClick) a.onClick();
      };
      act.appendChild(btn);
    });
    $('modalBackdrop').classList.remove('hidden');
  }

  function closeModal() {
    openLobbyModalSlug = null;
    $('modalBackdrop').classList.add('hidden');
  }

  $('modalBackdrop').addEventListener('click', e => {
    if (e.target === $('modalBackdrop')) closeModal();
  });

  // Avatar Picker (Signup)
  function renderSignupAvatars() {
    const container = $('avatarPicker');
    container.innerHTML = '';
    avatars.forEach(av => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'avatar-opt' + (av === selectedAvatar ? ' selected' : '');
      btn.textContent = av;
      btn.onclick = () => {
        selectedAvatar = av;
        renderSignupAvatars();
      };
      container.appendChild(btn);
    });
  }

  function setAuthMode(mode) {
    $('authError').classList.add('hidden');
    if (mode === 'login') {
      $('tabLogin').classList.add('active');
      $('tabSignup').classList.remove('active');
      $('loginForm').classList.remove('hidden');
      $('signupForm').classList.add('hidden');
    } else {
      $('tabSignup').classList.add('active');
      $('tabLogin').classList.remove('active');
      $('signupForm').classList.remove('hidden');
      $('loginForm').classList.add('hidden');
    }
  }

  $('tabLogin').onclick = () => setAuthMode('login');
  $('tabSignup').onclick = () => setAuthMode('signup');

  function showAuthError(msg) {
    const el = $('authError');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    $('authError').classList.add('hidden');
    const btn = $('loginSubmit');
    btn.disabled = true;
    btn.textContent = 'Signing in...';
    try {
      const res = await API.post('/api/auth/login', {
        email: $('loginEmail').value.trim(),
        password: $('loginPassword').value
      });
      currentUser = res.user;
      enterPortal();
      showToast(`Welcome back, ${currentUser.fullName}!`);
    } catch (err) {
      showAuthError(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = '🚀 Play Now';
    }
  });

  $('signupForm').addEventListener('submit', async e => {
    e.preventDefault();
    $('authError').classList.add('hidden');
    const btn = $('signupSubmit');
    btn.disabled = true;
    btn.textContent = 'Creating account...';
    try {
      const res = await API.post('/api/auth/signup', {
        fullName: $('signupName').value.trim(),
        email: $('signupEmail').value.trim(),
        password: $('signupPassword').value,
        avatar: selectedAvatar
      });
      currentUser = res.user;
      enterPortal();
      launchConfetti();
      showToast(`Welcome to FinPlay Arcade, ${currentUser.fullName}!`);
    } catch (err) {
      showAuthError(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = '✨ Join FinPlay';
    }
  });

  $('logoutBtn').onclick = async () => {
    await API.post('/api/auth/logout', {}).catch(() => {});
    currentUser = null;
    answerKeyData = null;
    selectedStudentIds.clear();
    clearInterval(boardPollTimer);
    clearInterval(adminLobbyTimer);
    clearInterval(hubLobbyTimer);
    hubGamesMeta.clear();
    openLobbyModalSlug = null;
    $('appShell').classList.add('hidden');
    $('authView').classList.remove('hidden');
    $('loginPassword').value = '';
    setAuthMode('login');
    showToast('Logged out.');
  };

  $('userPill').onclick = () => {
    if (!currentUser || currentUser.role === 'admin') return;
    const grid = `<div class="avatar-picker" id="modalAvatarPicker" style="margin:12px 0 18px;">${avatars
      .map(
        av =>
          `<button type="button" class="avatar-opt ${av === currentUser.avatar ? 'selected' : ''}" data-av="${av}">${av}</button>`
      )
      .join('')}</div>`;
    openModal({
      title: 'Choose Your Avatar',
      message: 'Pick your avatar for the class scorecard.',
      extraHtml: grid,
      actions: [{ label: 'Close', className: 'btn btn-ghost' }]
    });
    document.querySelectorAll('#modalAvatarPicker .avatar-opt').forEach(btn => {
      btn.onclick = async () => {
        try {
          const res = await API.patch('/api/auth/avatar', { avatar: btn.dataset.av });
          currentUser = res.user;
          updateNavUser();
          closeModal();
          showToast('Avatar updated.');
          if (activeView === 'hub') loadHub();
          if (activeView === 'scorecard') loadLeaderboard();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    });
  };

  function updateNavUser() {
    $('navAvatar').textContent = currentUser.avatar;
    $('navName').textContent = currentUser.fullName;
    $('navRole').textContent = currentUser.role === 'admin' ? 'Admin' : currentUser.email;
    $('bannerAvatar').textContent = currentUser.avatar;
    $('bannerGreeting').textContent = `Welcome, ${currentUser.fullName.split(' ')[0]}`;
    if (currentUser.role === 'admin') {
      $('navAdminTab').classList.remove('hidden');
    } else {
      $('navAdminTab').classList.add('hidden');
    }
  }

  function switchView(view) {
    if (view === 'admin' && currentUser?.role !== 'admin') view = 'hub';
    activeView = view;

    document.querySelectorAll('.nav-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.view === view);
    });

    $('viewHub').classList.toggle('hidden', view !== 'hub');
    $('viewScorecard').classList.toggle('hidden', view !== 'scorecard');
    $('viewAdmin').classList.toggle('hidden', view !== 'admin');

    clearInterval(boardPollTimer);
    clearInterval(adminLobbyTimer);
    clearInterval(hubLobbyTimer);

    if (view === 'hub') {
      loadHub();
      hubLobbyTimer = setInterval(pollHubLobbies, 3000);
    } else if (view === 'scorecard') {
      loadLeaderboard(false);
      // Ultra-lightweight version poll every 3s: ONLY fetches full leaderboard when a student finishes a game!
      boardPollTimer = setInterval(checkLeaderboardVersion, 3000);
    } else if (view === 'admin') {
      loadAdmin();
      if (activeAdminTab === 'answerkey') loadAnswerKey();
      adminLobbyTimer = setInterval(pollAdminLobbies, 2500);
    }
  }

  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.onclick = () => switchView(tab.dataset.view);
  });
  $('brandHome').onclick = () => switchView('hub');

  // === LIVE LOBBY CHIPS HELPER (Shared by Student Hub & Admin Cards) ===
  function lobbySig(students) {
    return (students || []).map(s => `${s.userId}:${s.avatar}`).join(',');
  }

  function renderLobbyChipsInner(students, maxShown = 10) {
    const list = Array.isArray(students) ? students : [];
    if (!list.length) {
      return `<span style="font-size:11.5px;color:var(--muted);">Waiting for players to join…</span>`;
    }
    const meId = currentUser ? Number(currentUser.id) : null;
    const shown = list.slice(0, maxShown);
    const extra = list.length - shown.length;
    return (
      shown
        .map(s => {
          const isMe = meId !== null && Number(s.userId) === meId;
          const style = isMe
            ? 'background:rgba(34,211,238,0.22);border-color:rgba(34,211,238,0.62);color:#e0f2fe;'
            : '';
          return `<span class="lobby-person-chip" style="${style}">${esc(s.avatar)} ${esc(s.fullName)}${isMe ? ' (You)' : ''}</span>`;
        })
        .join('') +
      (extra > 0
        ? `<span class="lobby-person-chip" style="background:rgba(250,204,21,0.18);border-color:rgba(250,204,21,0.45);color:#fde047;">+${extra} more</span>`
        : '')
    );
  }

  function renderLobbyStripHtml(slug, students, attrName = 'data-hub-lobby') {
    const list = Array.isArray(students) ? students : [];
    return `
      <div class="live-lobby-strip" ${attrName}="${slug}">
        <div class="live-lobby-strip-head">
          <span>🟢 Live in Lobby</span>
          <span class="lobby-strip-count">${list.length} ${list.length === 1 ? 'player' : 'players'}</span>
        </div>
        <div class="lobby-chips-wrap">${renderLobbyChipsInner(list, 10)}</div>
      </div>
    `;
  }

  // Zero-DB-query live lobby sync for Student Hub (updates participant chips & detects Hidden/Lobby/Live flips!)
  async function pollHubLobbies() {
    if (activeView !== 'hub' || document.hidden || !currentUser) return;
    try {
      const res = await API.get('/api/games/lobbies');
      if (!res || !res.lobbies) return;
      const incomingSlugs = Object.keys(res.lobbies);
      if (incomingSlugs.length !== hubGamesMeta.size) {
        return loadHub();
      }
      for (const slug of incomingSlugs) {
        const info = res.lobbies[slug];
        const prev = hubGamesMeta.get(slug);
        if (!prev || prev.mode !== info.mode) {
          return loadHub();
        }
        if (info.mode === 'lobby') {
          const sig = lobbySig(info.students);
          if (sig !== prev.sig) {
            prev.sig = sig;
            const strip = document.querySelector(`.live-lobby-strip[data-hub-lobby="${slug}"]`);
            if (strip) {
              const cnt = strip.querySelector('.lobby-strip-count');
              const wrap = strip.querySelector('.lobby-chips-wrap');
              if (cnt) cnt.textContent = `${info.count} ${info.count === 1 ? 'player' : 'players'}`;
              if (wrap) wrap.innerHTML = renderLobbyChipsInner(info.students, 10);
            }
            const pill = document.querySelector(`.status-pill[data-hub-pill="${slug}"]`);
            if (pill) {
              pill.textContent = currentUser.role === 'admin'
                ? `⏳ Lobby (${info.count})`
                : `⏳ Lobby Open (${info.count})`;
            }
          }
        }
      }
    } catch (_) {}
  }

  // === HUB VIEW ===
  async function loadHub() {
    try {
      const data = await API.get('/api/games');
      const isAdmin = currentUser.role === 'admin';
      const s = data.summary;

      hubGamesMeta.clear();
      for (const g of data.games) {
        const m = g.mode || (g.isLocked ? 'hidden' : 'live');
        hubGamesMeta.set(g.slug, { mode: m, sig: lobbySig(g.lobbyStudents) });
      }

      $('kpiTotalScore').textContent = s.totalScore.toLocaleString();
      $('kpiRank').textContent = isAdmin
        ? 'ADMIN'
        : s.rank
        ? `#${s.rank} / ${s.totalStudents}`
        : '—';
      $('kpiGames').textContent = `${s.gamesCompleted} / ${data.games.length}`;
      $('bannerBadge').textContent = getTitleBadge(s.totalScore, isAdmin);
      $('hubSubtitle').textContent = isAdmin
        ? `Admin preview mode — test all ${data.games.length} games freely (Hidden and Lobby games are labeled below).`
        : data.defaultMaxAttempts === 1
        ? 'You have 1 scored attempt per game. When a game is in Lobby, join early to try the interactive demo!'
        : `Each game gives you ${data.defaultMaxAttempts} attempts. Your best score counts toward the class Scorecard.`;

      const grid = $('gamesGrid');
      grid.innerHTML = '';

      if (!data.games.length) {
        grid.innerHTML = `
          <div class="card-panel empty-state" style="grid-column:1/-1;margin:0;">
            <div style="font-size:34px;margin-bottom:8px;">⏳</div>
            <strong>No games are currently open.</strong><br>
            Your instructor will open the next game lobby shortly — this page updates automatically!
          </div>`;
        return;
      }

      data.games.forEach((g, idx) => {
        const mode = g.mode || (g.isLocked ? 'hidden' : 'live');
        const adminHidden = isAdmin && mode === 'hidden';
        const isLobby = mode === 'lobby';
        const outOfTries = !isAdmin && g.attemptsLeft <= 0;
        const numLabel = String(idx + 1).padStart(2, '0');

        const statusPill = isAdmin
          ? mode === 'hidden'
            ? '<span class="status-pill locked">Hidden</span>'
            : mode === 'lobby'
            ? `<span class="status-pill lobby" data-hub-pill="${g.slug}">⏳ Lobby (${g.lobbyCount || 0})</span>`
            : '<span class="status-pill ready">Live · Preview</span>'
          : outOfTries
          ? '<span class="status-pill done">Completed ✓</span>'
          : isLobby
          ? `<span class="status-pill lobby" data-hub-pill="${g.slug}">⏳ Lobby Open (${g.lobbyCount || 0})</span>`
          : `<span class="status-pill ready">🟢 Live · ${g.attemptsLeft} ${g.attemptsLeft === 1 ? 'try' : 'tries'}</span>`;

        const actionBtn = outOfTries
          ? `<button class="btn btn-ghost play-btn" disabled>Attempt Completed</button>`
          : isLobby && !isAdmin
          ? `<a class="btn btn-gold play-btn" href="${g.url}">🚪 Join Lobby &amp; Try Demo</a>`
          : `<a class="btn btn-primary play-btn" href="${g.url}">▶ Play ${esc(g.title)}${adminHidden ? ' (Preview)' : ''}</a>`;

        const lobbyStrip = isLobby ? renderLobbyStripHtml(g.slug, g.lobbyStudents, 'data-hub-lobby') : '';

        const card = document.createElement('article');
        card.className = 'game-card';
        card.style.setProperty('--card-accent', g.accent || '#22d3ee');
        card.style.setProperty('--card-accent2', g.accent2 || '#a855f7');
        card.style.animationDelay = `${Math.min(idx * 45, 400)}ms`;
        card.innerHTML = `
          <div>
            <div class="game-card-top">
              <div class="game-icon">${g.icon}</div>
              <span class="game-cat ${adminHidden ? 'is-hidden' : ''}">${numLabel} · ${adminHidden ? 'Hidden' : isLobby ? 'Lobby' : esc(g.category)}</span>
            </div>
            <h3 class="game-title">${esc(g.title)}</h3>
            <p class="game-desc">${esc(g.description)}</p>
            ${lobbyStrip}
          </div>
          <div class="game-footer">
            <div class="game-meta-row">
              <span class="meta-score">Best: <b>${g.bestScore.toLocaleString()}</b></span>
              ${statusPill}
            </div>
            ${actionBtn}
          </div>
        `;
        grid.appendChild(card);
      });
    } catch (err) {
      if (err.status === 401) return location.reload();
      showToast(err.message, 'error');
    }
  }

  $('refreshHubBtn').onclick = () => {
    loadHub();
    showToast('Games refreshed.');
  };

  // === LIVE-SYNC CHAMPIONSHIP SCORECARD ===
  async function checkLeaderboardVersion() {
    if (activeView !== 'scorecard' || document.hidden) return;
    try {
      const meta = await API.get('/api/leaderboard/version');
      if (meta.version && meta.version !== lastBoardVersion) {
        await loadLeaderboard(true, true);
      }
    } catch (_) {}
  }

  function snapshotPreviousStandings() {
    if (!leaderboardData) return;
    const isOverall = activeBoardFilter === 'overall';
    const list = isOverall ? leaderboardData.overall : (leaderboardData.byGame[activeBoardFilter] || []);
    prevRankMap = new Map(list.map(e => [e.userId, e.rank]));
    prevScoreMap = new Map(list.map(e => [e.userId, isOverall ? e.totalScore : e.bestScore]));
    const played = list.filter(e => (isOverall ? (e.totalScore > 0 || e.gamesPlayed > 0) : e.bestScore > 0));
    prevLeaderId = played[0]?.userId ?? null;
  }

  async function loadLeaderboard(silent = false, isLiveSync = false) {
    try {
      if (isLiveSync) snapshotPreviousStandings();
      const fresh = await API.get('/api/leaderboard');
      leaderboardData = fresh;
      lastBoardVersion = fresh.version || lastBoardVersion;

      if (
        activeBoardFilter !== 'overall' &&
        !leaderboardData.games.some(g => g.slug === activeBoardFilter)
      ) {
        activeBoardFilter = 'overall';
      }

      justUpdatedUserIds.clear();
      scoreGainMap.clear();
      rankDeltaMap.clear();

      if (isLiveSync && prevRankMap.size > 0) {
        const isOverall = activeBoardFilter === 'overall';
        const list = isOverall ? leaderboardData.overall : (leaderboardData.byGame[activeBoardFilter] || []);
        for (const e of list) {
          const curScore = isOverall ? e.totalScore : e.bestScore;
          const oldScore = prevScoreMap.get(e.userId) ?? 0;
          const oldRank = prevRankMap.get(e.userId);
          if (curScore > oldScore) {
            justUpdatedUserIds.add(e.userId);
            scoreGainMap.set(e.userId, curScore - oldScore);
          }
          if (oldRank !== undefined && oldRank !== e.rank) {
            rankDeltaMap.set(e.userId, oldRank - e.rank); // positive = climbed up!
          } else if (oldRank === undefined && curScore > 0) {
            rankDeltaMap.set(e.userId, 'NEW');
          }
        }
        const played = list.filter(e => (isOverall ? (e.totalScore > 0 || e.gamesPlayed > 0) : e.bestScore > 0));
        const newLeader = played[0];
        if (newLeader && prevLeaderId !== null && newLeader.userId !== prevLeaderId) {
          launchConfetti();
          showToast(`👑 NEW #1 LEADER: ${newLeader.fullName}!`);
        }
      }

      updateTicker(isLiveSync);
      renderBoardFilters();
      renderScorecard(isLiveSync);
    } catch (err) {
      if (!silent) showToast(err.message, 'error');
    }
  }

  function updateTicker(flash = false) {
    const fin = leaderboardData?.lastFinisher;
    const el = $('tickerMsg');
    if (fin && fin.fullName) {
      el.className = 'ticker-msg' + (flash ? ' flash' : '');
      el.innerHTML = `${esc(fin.avatar)} <strong>${esc(fin.fullName)}</strong> finished <strong>${esc(fin.gameTitle || 'a game')}</strong> with <strong style="color:var(--gold);">${Number(fin.score).toLocaleString()} pts</strong>!`;
      const secs = Math.max(0, Math.round((Date.now() - fin.at) / 1000));
      $('tickerMeta').textContent = secs < 15 ? 'Just now' : secs < 60 ? `${secs}s ago` : 'Live synced';
    } else {
      el.className = 'ticker-msg';
      el.textContent = 'Scorecard updates automatically the moment any student finishes a game.';
      $('tickerMeta').textContent = 'Ready';
    }

    const isOverall = activeBoardFilter === 'overall';
    const totalStudents = leaderboardData.stats.totalStudents || 0;
    let finishedCount = leaderboardData.stats.activeStudentsCount || 0;
    let topScore = leaderboardData.stats.highestTotalScore || 0;
    let avgScore = leaderboardData.stats.averageScore || 0;

    if (!isOverall) {
      const list = leaderboardData.byGame[activeBoardFilter] || [];
      finishedCount = list.length;
      topScore = list[0]?.bestScore || 0;
      avgScore = list.length ? Math.round(list.reduce((a, b) => a + b.bestScore, 0) / list.length) : 0;
    }

    const pct = totalStudents > 0 ? Math.min(100, Math.round((finishedCount / totalStudents) * 100)) : 0;
    $('classProgressText').innerHTML = `<strong>${finishedCount} / ${totalStudents}</strong> students finished (${pct}%)`;
    $('classProgressStats').innerHTML = `Top: <strong>${topScore.toLocaleString()}</strong> · Class Avg: <strong>${avgScore.toLocaleString()}</strong>`;
    $('classProgressFill').style.width = pct + '%';
  }

  function renderBoardFilters() {
    const wrap = $('boardFilters');
    wrap.innerHTML = '';
    const items = [
      { key: 'overall', label: '🏆 Overall' },
      ...leaderboardData.games.map(g => ({ key: g.slug, label: `${g.icon} ${g.title}` }))
    ];
    items.forEach(item => {
      const btn = document.createElement('button');
      btn.className = 'pill' + (activeBoardFilter === item.key ? ' active' : '');
      btn.textContent = item.label;
      btn.onclick = () => {
        activeBoardFilter = item.key;
        justUpdatedUserIds.clear();
        scoreGainMap.clear();
        rankDeltaMap.clear();
        renderBoardFilters();
        updateTicker(false);
        renderScorecard(false);
      };
      wrap.appendChild(btn);
    });
  }

  function renderPodium(topThree, isOverall, animateRoll = false) {
    const wrap = $('podiumWrap');
    if (!topThree.length) {
      wrap.innerHTML = `<div class="card-panel empty-state" style="grid-column:1/-1;margin:0;">
        <strong>No scores recorded yet.</strong><br>The podium lights up as soon as the first student finishes!
      </div>`;
      return;
    }

    const order = [topThree[1], topThree[0], topThree[2]].filter(Boolean);
    const medals = { 1: '👑', 2: '🥈', 3: '🥉' };

    wrap.innerHTML = order
      .map(entry => {
        const scoreVal = isOverall ? entry.totalScore : entry.bestScore;
        const subText = isOverall
          ? `${entry.gamesPlayed} game${entry.gamesPlayed === 1 ? '' : 's'} completed`
          : `${entry.attemptsUsed} / ${entry.maxAttempts} attempt${entry.maxAttempts === 1 ? '' : 's'}`;
        return `
          <div class="podium-card rank-${entry.rank}" data-rank="${entry.rank}">
            <div class="podium-medal">${medals[entry.rank] || '#' + entry.rank}</div>
            <div class="podium-avatar">${esc(entry.avatar)}</div>
            <h3 class="podium-name">${esc(entry.fullName)}</h3>
            <div class="podium-score" data-target="${scoreVal}" data-uid="${entry.userId}">${scoreVal.toLocaleString()}</div>
            <div class="podium-sub">#${entry.rank} · ${subText}</div>
          </div>
        `;
      })
      .join('');

    if (animateRoll) {
      wrap.querySelectorAll('.podium-score').forEach(el => {
        const target = Number(el.dataset.target || 0);
        const uid = Number(el.dataset.uid || 0);
        const from = prevScoreMap.get(uid) ?? 0;
        animateCount(el, from, target, 750);
      });
    }
  }

  function renderRankDelta(uid) {
    const d = rankDeltaMap.get(uid);
    if (!d) return '';
    if (d === 'NEW') return '<span class="rank-delta new">NEW</span>';
    if (d > 0) return `<span class="rank-delta up">▲ +${d}</span>`;
    if (d < 0) return `<span class="rank-delta down">▼ ${Math.abs(d)}</span>`;
    return '';
  }

  function renderScorecard(animateRoll = false) {
    if (!leaderboardData) return;
    const q = $('boardSearch').value.trim().toLowerCase();
    const isOverall = activeBoardFilter === 'overall';
    const meId = leaderboardData.currentUserId;

    if (isOverall) {
      const list = leaderboardData.overall;
      const topPlayed = list.filter(s => s.totalScore > 0 || s.gamesPlayed > 0).slice(0, 3);
      renderPodium(topPlayed, true, animateRoll);

      $('boardTableTitle').textContent = `Overall Standings (${list.length} students · ${leaderboardData.stats.totalPlays} plays)`;
      $('boardHead').innerHTML = `
        <tr>
          <th>Rank</th>
          <th>Student</th>
          <th>Total</th>
          ${leaderboardData.games.map(g => `<th>${g.icon} ${esc(g.shortTitle)}</th>`).join('')}
        </tr>
      `;

      const filtered = list.filter(s => !q || s.fullName.toLowerCase().includes(q));
      if (!filtered.length) {
        $('boardBody').innerHTML = `<tr><td colspan="${leaderboardData.games.length + 3}" class="empty-state">No matching students found.</td></tr>`;
        return;
      }

      $('boardBody').innerHTML = filtered
        .map(s => {
          const gain = scoreGainMap.get(s.userId);
          const cls = [
            s.userId === meId ? 'me-row' : '',
            justUpdatedUserIds.has(s.userId) ? 'just-finished' : ''
          ].filter(Boolean).join(' ');
          return `
            <tr class="${cls}">
              <td><span class="rank-num ${s.rank <= 3 ? 'r' + s.rank : ''}">${s.rank}</span>${renderRankDelta(s.userId)}</td>
              <td>
                <div class="player-cell">
                  <span class="av">${esc(s.avatar)}</span>
                  <b>${esc(s.fullName)}</b>
                  ${s.userId === meId ? '<span class="you-tag">YOU</span>' : ''}
                </div>
              </td>
              <td>
                <span class="score-strong">${s.totalScore.toLocaleString()}</span>
                ${gain ? `<span class="score-gain-tag">+${gain.toLocaleString()}</span>` : ''}
              </td>
              ${leaderboardData.games.map(g => `<td>${(s.scores[g.slug] || 0).toLocaleString()}</td>`).join('')}
            </tr>
          `;
        })
        .join('');
    } else {
      const gameInfo = leaderboardData.games.find(g => g.slug === activeBoardFilter);
      const list = leaderboardData.byGame[activeBoardFilter] || [];
      renderPodium(list.slice(0, 3), false, animateRoll);

      $('boardTableTitle').textContent = `${gameInfo.icon} ${gameInfo.title} — Toppers`;
      $('boardHead').innerHTML = `
        <tr>
          <th>Rank</th>
          <th>Student</th>
          <th>Score</th>
          <th>Attempts</th>
        </tr>
      `;

      const filtered = list.filter(s => !q || s.fullName.toLowerCase().includes(q));
      if (!filtered.length) {
        $('boardBody').innerHTML = `<tr><td colspan="4" class="empty-state">No scores recorded for ${esc(gameInfo.title)} yet.</td></tr>`;
        return;
      }

      $('boardBody').innerHTML = filtered
        .map(s => {
          const gain = scoreGainMap.get(s.userId);
          const cls = [
            s.userId === meId ? 'me-row' : '',
            justUpdatedUserIds.has(s.userId) ? 'just-finished' : ''
          ].filter(Boolean).join(' ');
          return `
            <tr class="${cls}">
              <td><span class="rank-num ${s.rank <= 3 ? 'r' + s.rank : ''}">${s.rank}</span>${renderRankDelta(s.userId)}</td>
              <td>
                <div class="player-cell">
                  <span class="av">${esc(s.avatar)}</span>
                  <b>${esc(s.fullName)}</b>
                  ${s.userId === meId ? '<span class="you-tag">YOU</span>' : ''}
                </div>
              </td>
              <td>
                <span class="score-strong">${s.bestScore.toLocaleString()}</span>
                ${gain ? `<span class="score-gain-tag">+${gain.toLocaleString()}</span>` : ''}
              </td>
              <td>${s.attemptsUsed} / ${s.maxAttempts}</td>
            </tr>
          `;
        })
        .join('');
    }
  }

  // Dramatic Projector Reveal Mode: 🥉 #3 -> 🥈 #2 -> 👑 #1 + Confetti!
  $('revealTop3Btn').onclick = () => {
    const cards = [
      document.querySelector('#podiumWrap .podium-card.rank-3'),
      document.querySelector('#podiumWrap .podium-card.rank-2'),
      document.querySelector('#podiumWrap .podium-card.rank-1')
    ].filter(Boolean);
    if (!cards.length) return showToast('No scores on the podium yet!');

    cards.forEach(c => {
      c.classList.remove('reveal-pop');
      c.classList.add('mystery-hidden');
    });

    cards.forEach((c, idx) => {
      setTimeout(() => {
        c.classList.remove('mystery-hidden');
        c.classList.add('reveal-pop');
        const scoreEl = c.querySelector('.podium-score');
        if (scoreEl) animateCount(scoreEl, 0, Number(scoreEl.dataset.target || 0), 700);
        if (idx === cards.length - 1) launchConfetti();
      }, 450 + idx * 850);
    });
  };

  $('boardSearch').addEventListener('input', () => renderScorecard(false));
  $('refreshBoardBtn').onclick = () => {
    loadLeaderboard(false, true);
    showToast('Scorecard refreshed.');
  };

  // === ADMIN SUB-TABS ===
  function switchAdminTab(tab) {
    activeAdminTab = tab;
    document.querySelectorAll('.admin-subtab').forEach(b => {
      b.classList.toggle('active', b.dataset.admintab === tab);
    });
    $('adminPanelGames').classList.toggle('hidden', tab !== 'games');
    $('adminPanelStudents').classList.toggle('hidden', tab !== 'students');
    $('adminPanelAnswerKey').classList.toggle('hidden', tab !== 'answerkey');
    if (tab === 'answerkey') loadAnswerKey();
  }

  document.querySelectorAll('.admin-subtab').forEach(btn => {
    btn.onclick = () => switchAdminTab(btn.dataset.admintab);
  });

  // === ADMIN PANEL ===
  async function loadAdmin() {
    try {
      adminData = await API.get('/api/admin/overview');
      $('admStudents').textContent = adminData.stats.totalStudents;
      $('admPlays').textContent = adminData.stats.totalPlays;
      $('admActive').textContent = adminData.stats.activeNow;
      $('admAvg').textContent = adminData.stats.averageScore.toLocaleString();
      $('maxAttemptsInput').value = adminData.defaultMaxAttempts;

      const optionsHtml =
        `<option value="all">All ${adminData.games.length} Games</option>` +
        adminData.games
          .map(g => `<option value="${g.slug}">${g.order}. ${g.icon} ${esc(g.title)}</option>`)
          .join('');

      for (const selId of ['resetAllGameSelect', 'bulkGameSelect']) {
        const sel = $(selId);
        const cur = sel.value || 'all';
        sel.innerHTML = optionsHtml;
        sel.value = cur;
      }

      // Drop any selected IDs that no longer exist
      const existingIds = new Set(adminData.students.map(s => s.id));
      for (const id of [...selectedStudentIds]) {
        if (!existingIds.has(id)) selectedStudentIds.delete(id);
      }

      renderAdminGamesList();
      renderAdminStudents();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Zero-DB-query live lobby counter & participant roster sync for Admin Tab 1
  async function pollAdminLobbies() {
    if (activeView !== 'admin' || activeAdminTab !== 'games' || document.hidden || !adminData) return;
    try {
      const res = await API.get('/api/admin/lobby-status');
      if (!res.lobbies) return;
      for (const g of adminData.games) {
        const info = res.lobbies[g.slug];
        if (!info) continue;
        const prevSig = lobbySig(g.lobbyStudents);
        const nextSig = lobbySig(info.students);
        g.lobbyCount = info.count;
        g.lobbyStudents = info.students;
        const badge = document.querySelector(`.lobby-count-btn[data-slug="${g.slug}"]`);
        if (badge) {
          badge.textContent = `👥 ${info.count} in Lobby`;
          badge.classList.toggle('hidden', g.mode !== 'lobby' && info.count === 0);
        }
        const strip = document.querySelector(`.live-lobby-strip[data-admin-lobby="${g.slug}"]`);
        if (strip && (prevSig !== nextSig || strip.dataset.count !== String(info.count))) {
          strip.dataset.count = String(info.count);
          const cnt = strip.querySelector('.lobby-strip-count');
          const wrap = strip.querySelector('.lobby-chips-wrap');
          if (cnt) cnt.textContent = `${info.count} ${info.count === 1 ? 'player' : 'players'}`;
          if (wrap) wrap.innerHTML = renderLobbyChipsInner(info.students, 12);
        }
        // Live-update open Lobby Roster Modal if Admin is inspecting this game
        if (openLobbyModalSlug === g.slug && !$('modalBackdrop').classList.contains('hidden')) {
          $('modalTitle').textContent = `${g.icon} ${g.title} — Live Lobby (${info.count})`;
          const mList = $('modalLobbyRosterList');
          if (mList && prevSig !== nextSig) {
            mList.innerHTML = renderLobbyChipsInner(info.students, 100);
          }
        }
      }
    } catch (_) {}
  }

  function showLobbyRosterModal(game) {
    openLobbyModalSlug = game.slug;
    const list = game.lobbyStudents || [];
    const html = `<div id="modalLobbyRosterList" class="lobby-chips-wrap" style="margin:12px 0 18px;max-height:260px;overflow-y:auto;">${renderLobbyChipsInner(list, 100)}</div>`;
    openModal({
      title: `${game.icon} ${game.title} — Live Lobby (${list.length})`,
      message: list.length
        ? 'These students are live in the lobby right now (updates automatically). Click Start Live when everyone is in!'
        : 'Open the Lobby and have students click this game on their portal — names will appear here live.',
      extraHtml: html,
      actions: [
        { label: 'Close', className: 'btn btn-ghost' },
        {
          label: '🚀 Start Live for Everyone',
          className: 'btn btn-primary',
          onClick: () => setGameMode(game.slug, 'live')
        }
      ]
    });
  }

  async function setGameMode(gameSlug, mode) {
    try {
      const res = await API.post('/api/admin/set-game-mode', { gameSlug, mode });
      showToast(res.message);
      loadAdmin();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderAdminGamesList() {
    if (!adminData) return;
    const wrap = $('adminGamesList');
    wrap.innerHTML = '';

    adminData.games.forEach(g => {
      const mode = g.mode || (g.isLocked ? 'hidden' : 'live');
      const card = document.createElement('div');
      card.className = 'admin-game-card' + (mode === 'hidden' ? ' locked' : mode === 'lobby' ? ' in-lobby' : '');
      const adminLobbyStrip =
        mode === 'lobby' || (g.lobbyCount || 0) > 0
          ? renderLobbyStripHtml(g.slug, g.lobbyStudents, 'data-admin-lobby')
          : '';
      card.innerHTML = `
        <div>
          <div class="admin-game-head">
            <div class="admin-game-title">
              <span class="order-num">${g.order}</span>
              <span>${g.icon} ${esc(g.title)}</span>
            </div>
            <button type="button" class="lobby-count-btn ${mode !== 'lobby' && !g.lobbyCount ? 'hidden' : ''}" data-slug="${g.slug}" title="Click to view full live lobby roster">
              👥 ${g.lobbyCount || 0} in Lobby
            </button>
          </div>
          <p class="admin-concept" style="margin-top:10px;">
            <strong style="color:var(--text);">Concept:</strong> ${esc(g.concept || g.description)}
          </p>
          ${adminLobbyStrip}
        </div>
        <div class="admin-game-actions">
          <div class="inline-form" style="gap:6px;">
            <a class="btn btn-ghost btn-sm" href="${g.url}">▶ Preview</a>
            <button type="button" class="btn btn-ghost btn-sm view-ak-btn" data-slug="${g.slug}">📚 Key</button>
          </div>
          <div class="mode-segment" role="group" aria-label="Game visibility mode">
            <button type="button" class="mode-btn ${mode === 'hidden' ? 'active-hidden' : ''}" data-slug="${g.slug}" data-mode="hidden">🔒 Hidden</button>
            <button type="button" class="mode-btn ${mode === 'lobby' ? 'active-lobby' : ''}" data-slug="${g.slug}" data-mode="lobby">⏳ Lobby</button>
            <button type="button" class="mode-btn ${mode === 'live' ? 'active-live' : ''}" data-slug="${g.slug}" data-mode="live">🚀 Live</button>
          </div>
        </div>
      `;
      wrap.appendChild(card);
    });

    wrap.querySelectorAll('.mode-btn').forEach(btn => {
      btn.onclick = () => setGameMode(btn.dataset.slug, btn.dataset.mode);
    });

    wrap.querySelectorAll('.lobby-count-btn').forEach(btn => {
      btn.onclick = () => {
        const g = adminData.games.find(x => x.slug === btn.dataset.slug);
        if (g) showLobbyRosterModal(g);
      };
    });

    wrap.querySelectorAll('.view-ak-btn').forEach(btn => {
      btn.onclick = () => {
        activeAkFilter = btn.dataset.slug;
        switchAdminTab('answerkey');
        if (answerKeyData) {
          renderAkFilters();
          renderAnswerKey();
        }
      };
    });
  }

  $('lockAllGamesBtn').onclick = () => setGameMode('all', 'hidden');
  $('lobbyAllGamesBtn').onclick = () => setGameMode('all', 'lobby');
  $('unlockAllGamesBtn').onclick = () => setGameMode('all', 'live');

  // === ADMIN STUDENTS & BULK SELECTION ===
  function getFilteredAdminStudents() {
    if (!adminData) return [];
    const q = $('adminSearch').value.trim().toLowerCase();
    return adminData.students.filter(
      s => !q || s.fullName.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
    );
  }

  function syncBulkUi() {
    const visible = getFilteredAdminStudents();
    const selCount = selectedStudentIds.size;
    const bar = $('bulkActionBar');
    bar.classList.toggle('hidden', selCount === 0);
    $('bulkCountLabel').textContent = `${selCount} student${selCount === 1 ? '' : 's'} selected`;

    const master = $('selectAllStudents');
    if (!visible.length) {
      master.checked = false;
      master.indeterminate = false;
    } else {
      const visibleSelected = visible.filter(s => selectedStudentIds.has(s.id)).length;
      master.checked = visibleSelected === visible.length;
      master.indeterminate = visibleSelected > 0 && visibleSelected < visible.length;
    }
  }

  $('selectAllStudents').addEventListener('change', e => {
    const visible = getFilteredAdminStudents();
    if (e.target.checked) {
      visible.forEach(s => selectedStudentIds.add(s.id));
    } else {
      visible.forEach(s => selectedStudentIds.delete(s.id));
    }
    renderAdminStudents();
  });

  $('bulkClearSelBtn').onclick = () => {
    selectedStudentIds.clear();
    renderAdminStudents();
  };

  $('bulkResetBtn').onclick = () => {
    const userIds = [...selectedStudentIds];
    if (!userIds.length) return;
    const gameSlug = $('bulkGameSelect').value;
    const clearScores = $('bulkClearScores').checked;
    const gameLabel =
      gameSlug === 'all'
        ? `all ${adminData.games.length} games`
        : $('bulkGameSelect').selectedOptions[0].textContent;

    openModal({
      title: `Reset ${userIds.length} Selected Student${userIds.length === 1 ? '' : 's'}?`,
      message: `Reset attempts to 0 on ${gameLabel}${clearScores ? ' AND clear saved scores' : ' (keeping existing best scores)'} for ${userIds.length} selected student${userIds.length === 1 ? '' : 's'}.`,
      actions: [
        { label: 'Cancel', className: 'btn btn-ghost' },
        {
          label: 'Confirm Bulk Reset',
          className: 'btn btn-primary',
          onClick: async () => {
            try {
              const res = await API.post('/api/admin/bulk-reset-students', {
                userIds,
                gameSlug,
                clearScores
              });
              showToast(res.message);
              selectedStudentIds.clear();
              loadAdmin();
            } catch (err) {
              showToast(err.message, 'error');
            }
          }
        }
      ]
    });
  };

  $('bulkDeleteBtn').onclick = () => {
    const userIds = [...selectedStudentIds];
    if (!userIds.length) return;
    openModal({
      title: `Remove ${userIds.length} Selected Student${userIds.length === 1 ? '' : 's'}?`,
      message: `This will permanently delete ${userIds.length} selected student account${userIds.length === 1 ? '' : 's'} and all their saved scores.`,
      actions: [
        { label: 'Cancel', className: 'btn btn-ghost' },
        {
          label: 'Yes, Remove Selected',
          className: 'btn btn-coral',
          onClick: async () => {
            try {
              const res = await API.post('/api/admin/bulk-delete-students', { userIds });
              showToast(res.message);
              selectedStudentIds.clear();
              loadAdmin();
            } catch (err) {
              showToast(err.message, 'error');
            }
          }
        }
      ]
    });
  };

  function renderAdminStudents() {
    if (!adminData) return;
    const list = getFilteredAdminStudents();
    const tbody = $('adminStudentsBody');

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No students registered yet.</td></tr>`;
      syncBulkUi();
      return;
    }

    tbody.innerHTML = '';
    list.forEach(st => {
      const isChecked = selectedStudentIds.has(st.id);
      const tr = document.createElement('tr');
      if (isChecked) tr.className = 'row-selected';

      const chipsHtml = adminData.games
        .map(g => {
          const gp = st.games[g.slug];
          const exhausted = gp.attemptsLeft <= 0;
          return `<button type="button" class="admin-game-chip ${exhausted ? 'exhausted' : ''}"
            data-uid="${st.id}" data-uname="${esc(st.fullName)}" data-slug="${g.slug}"
            title="Click to reset ${esc(g.title)} for ${esc(st.fullName)}">
            ${g.icon} ${esc(g.shortTitle)}: <b>${gp.bestScore}</b> (${gp.attemptsUsed}/${gp.maxAttempts})
          </button>`;
        })
        .join('');

      tr.innerHTML = `
        <td><input type="checkbox" class="row-check student-row-check" data-uid="${st.id}" ${isChecked ? 'checked' : ''}></td>
        <td>
          <div class="player-cell">
            <span class="av">${esc(st.avatar)}</span>
            <div>
              <b>${esc(st.fullName)}</b>
              <div style="font-size:12px;color:var(--muted);">${esc(st.email)}</div>
            </div>
          </div>
        </td>
        <td><span class="score-strong">${st.totalScore.toLocaleString()}</span></td>
        <td><div class="game-chips-cell">${chipsHtml}</div></td>
        <td>
          <div class="inline-form" style="gap:6px;">
            <button type="button" class="btn btn-primary btn-sm reset-student-all" data-uid="${st.id}">Reset All</button>
            <button type="button" class="btn btn-ghost btn-sm delete-student" data-uid="${st.id}" data-uname="${esc(st.fullName)}" title="Remove student">✕</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.student-row-check').forEach(cb => {
      cb.onchange = () => {
        const uid = Number(cb.dataset.uid);
        if (cb.checked) selectedStudentIds.add(uid);
        else selectedStudentIds.delete(uid);
        cb.closest('tr').classList.toggle('row-selected', cb.checked);
        syncBulkUi();
      };
    });

    tbody.querySelectorAll('.admin-game-chip').forEach(btn => {
      btn.onclick = async () => {
        const clearScores = $('singleClearScores').checked;
        try {
          const res = await API.post('/api/admin/reset-student', {
            userId: Number(btn.dataset.uid),
            gameSlug: btn.dataset.slug,
            clearScores
          });
          showToast(res.message);
          loadAdmin();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    });

    tbody.querySelectorAll('.reset-student-all').forEach(btn => {
      btn.onclick = async () => {
        const clearScores = $('singleClearScores').checked;
        try {
          const res = await API.post('/api/admin/reset-student', {
            userId: Number(btn.dataset.uid),
            gameSlug: 'all',
            clearScores
          });
          showToast(res.message);
          loadAdmin();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    });

    tbody.querySelectorAll('.delete-student').forEach(btn => {
      btn.onclick = () => {
        openModal({
          title: `Remove ${btn.dataset.uname}?`,
          message: 'This will permanently delete this student account and all saved scores.',
          actions: [
            { label: 'Cancel', className: 'btn btn-ghost' },
            {
              label: 'Remove',
              className: 'btn btn-coral',
              onClick: async () => {
                try {
                  const res = await API.del(`/api/admin/students/${btn.dataset.uid}`);
                  selectedStudentIds.delete(Number(btn.dataset.uid));
                  showToast(res.message);
                  loadAdmin();
                } catch (err) {
                  showToast(err.message, 'error');
                }
              }
            }
          ]
        });
      };
    });

    syncBulkUi();
  }

  $('adminSearch').addEventListener('input', renderAdminStudents);
  $('refreshAdminBtn').onclick = () => {
    loadAdmin();
    showToast('Admin dashboard refreshed.');
  };

  $('resetAllBtn').onclick = () => {
    const gameSlug = $('resetAllGameSelect').value;
    const clearScores = $('resetAllClearScores').checked;
    const label =
      gameSlug === 'all'
        ? `ALL ${adminData ? adminData.games.length : 11} games`
        : $('resetAllGameSelect').selectedOptions[0].textContent;

    openModal({
      title: 'Reset Attempts for ALL Students?',
      message: `This resets attempts to 0 for every student on ${label}${
        clearScores ? ' and wipes their saved scores' : ' (keeping their best scores)'
      }.`,
      actions: [
        { label: 'Cancel', className: 'btn btn-ghost' },
        {
          label: 'Confirm Reset',
          className: 'btn btn-coral',
          onClick: async () => {
            try {
              const res = await API.post('/api/admin/reset-all', { gameSlug, clearScores });
              showToast(res.message);
              loadAdmin();
            } catch (err) {
              showToast(err.message, 'error');
            }
          }
        }
      ]
    });
  };

  $('saveLimitBtn').onclick = async () => {
    const val = Number($('maxAttemptsInput').value);
    try {
      const res = await API.post('/api/admin/settings', {
        defaultMaxAttempts: val,
        applyToExisting: true
      });
      showToast(res.message);
      loadAdmin();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // === ADMIN ANSWER KEY ===
  async function loadAnswerKey() {
    if (answerKeyData) {
      renderAkFilters();
      renderAnswerKey();
      return;
    }
    try {
      const res = await API.get('/api/admin/answer-key');
      answerKeyData = res.games || [];
      renderAkFilters();
      renderAnswerKey();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderAkFilters() {
    if (!answerKeyData) return;
    const wrap = $('akFilters');
    wrap.innerHTML = '';
    const items = [
      { key: 'all', label: `All ${answerKeyData.length} Games` },
      ...answerKeyData.map(g => ({ key: g.slug, label: `${g.order}. ${g.icon} ${g.title}` }))
    ];
    items.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill' + (activeAkFilter === item.key ? ' active' : '');
      btn.textContent = item.label;
      btn.onclick = () => {
        activeAkFilter = item.key;
        renderAkFilters();
        renderAnswerKey();
      };
      wrap.appendChild(btn);
    });
  }

  function renderAnswerKey() {
    if (!answerKeyData) return;
    const q = $('akSearch').value.trim().toLowerCase();
    const wrap = $('akContent');

    const games =
      activeAkFilter === 'all'
        ? answerKeyData
        : answerKeyData.filter(g => g.slug === activeAkFilter);

    const blocks = [];
    for (const g of games) {
      const matchedSections = [];
      for (const sec of g.sections) {
        const rows = sec.rows.filter(r => !q || r.some(cell => String(cell).toLowerCase().includes(q)));
        if (rows.length) matchedSections.push({ ...sec, rows });
      }
      if (!matchedSections.length) continue;

      const sectionsHtml = matchedSections
        .map(sec => {
          const ansColIdx = sec.columns.findIndex(c =>
            /answer|correct|word|collect|chute|lane|target|quadrant|hoop|impact|category/i.test(c)
          );
          return `
            <div class="ak-section-title">${esc(sec.heading)}</div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style="width:42px;">#</th>
                    ${sec.columns.map(c => `<th>${esc(c)}</th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${sec.rows
                    .map(
                      (row, i) => `
                    <tr>
                      <td style="color:var(--muted);">${i + 1}</td>
                      ${row
                        .map((cell, ci) =>
                          ci === ansColIdx
                            ? `<td><span class="ak-answer-pill">${esc(cell)}</span></td>`
                            : `<td>${esc(cell)}</td>`
                        )
                        .join('')}
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `;
        })
        .join('');

      blocks.push(`
        <div class="ak-game-block">
          <div class="ak-game-head">
            <h3>${g.order}. ${g.icon} ${esc(g.title)}</h3>
          </div>
          <p class="ak-summary">${esc(g.summary)}</p>
          ${sectionsHtml}
        </div>
      `);
    }

    wrap.innerHTML = blocks.length
      ? blocks.join('')
      : `<div class="empty-state">No answer key items match "${esc(q)}".</div>`;
  }

  $('akSearch').addEventListener('input', renderAnswerKey);
  $('printAkBtn').onclick = () => window.print();

  function enterPortal() {
    $('authView').classList.add('hidden');
    $('appShell').classList.remove('hidden');
    updateNavUser();
    const hash = location.hash.replace('#', '');
    if (hash === 'scorecard') switchView('scorecard');
    else if (hash === 'admin' && currentUser.role === 'admin') switchView('admin');
    else switchView('hub');
  }

  async function boot() {
    renderSignupAvatars();
    try {
      const data = await API.get('/api/auth/me');
      if (data.avatars) {
        avatars = data.avatars;
        selectedAvatar = avatars[0];
        renderSignupAvatars();
      }
      if (data.user) {
        currentUser = data.user;
        enterPortal();
      } else {
        $('authView').classList.remove('hidden');
      }
    } catch (_) {
      $('authView').classList.remove('hidden');
    }
  }

  boot();
})();

(() => {
  'use strict';

  const state = {
    slug: null,
    user: null,
    game: null,
    isAdmin: false,
    mode: 'live', // 'hidden' | 'lobby' | 'live'
    isLocked: false,
    inLobby: false,
    lobbyCount: 0,
    lobbyStudents: [],
    attemptsUsed: 0,
    maxAttempts: 1,
    attemptsLeft: 1,
    bestScore: 0,
    sessionId: null,
    ready: false
  };

  let lobbyPollTimer = null;
  let waitingOpen = false;
  let countdownRunning = false;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (document.getElementById('finplay-bridge-style')) return;
    const style = document.createElement('style');
    style.id = 'finplay-bridge-style';
    style.textContent = `
      .fp-topbar {
        position: sticky;
        top: 0;
        z-index: 900;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        padding: 7px 14px;
        background: linear-gradient(90deg, rgba(13, 18, 43, 0.96), rgba(20, 25, 58, 0.96));
        backdrop-filter: blur(12px);
        border-bottom: 1px solid rgba(56, 189, 248, 0.28);
        font-family: 'Plus Jakarta Sans', 'Outfit', system-ui, -apple-system, sans-serif;
        color: #f8fafc;
      }
      .fp-left, .fp-center, .fp-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .fp-link {
        text-decoration: none;
        color: #f1f5f9;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(148, 163, 184, 0.28);
        padding: 6px 12px;
        border-radius: 10px;
        font-weight: 700;
        font-size: 12.5px;
        transition: all 0.15s;
      }
      .fp-link:hover {
        background: rgba(34, 211, 238, 0.2);
        border-color: #22d3ee;
        color: #fff;
      }
      .fp-pill {
        padding: 5px 11px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 800;
        border: 1px solid rgba(148, 163, 184, 0.28);
        background: rgba(15, 23, 42, 0.9);
      }
      .fp-pill.gold { color: #fde047; border-color: rgba(250, 204, 21, 0.45); }
      .fp-pill.ok { color: #34d399; border-color: rgba(52, 211, 153, 0.45); }
      .fp-pill.low { color: #fbbf24; border-color: rgba(251, 191, 36, 0.52); }
      .fp-pill.out { color: #fb7185; border-color: rgba(251, 113, 133, 0.52); }
      .fp-pill.lobby { color: #fef08a; border-color: rgba(250, 204, 21, 0.55); background: rgba(250, 204, 21, 0.14); }
      .fp-player { font-size: 12.5px; font-weight: 700; color: #e2e8f0; }

      .fp-lobby-banner {
        flex-shrink: 0;
        z-index: 890;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        flex-wrap: wrap;
        padding: 7px 14px;
        font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        font-size: 13px;
        font-weight: 600;
        background: linear-gradient(90deg, rgba(245, 158, 11, 0.22), rgba(168, 85, 247, 0.22), rgba(20, 184, 166, 0.22));
        border-bottom: 1px solid rgba(250, 204, 21, 0.45);
        color: #fef9c3;
        text-align: center;
      }
      .fp-lobby-banner.is-live {
        background: linear-gradient(90deg, rgba(16, 185, 129, 0.32), rgba(6, 182, 212, 0.32));
        border-bottom-color: #34d399;
        color: #ecfdf5;
      }
      .fp-banner-btn {
        border: 1px solid rgba(250, 204, 21, 0.55);
        background: rgba(15, 23, 42, 0.65);
        color: #fef08a;
        padding: 4px 11px;
        border-radius: 999px;
        font: inherit;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        transition: all 0.15s;
      }
      .fp-banner-btn:hover {
        background: #f59e0b;
        color: #1c1003;
      }
      .fp-pulse-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #facc15;
        box-shadow: 0 0 0 0 rgba(250, 204, 21, 0.75);
        animation: fpPulse 1.5s infinite;
      }
      .fp-lobby-banner.is-live .fp-pulse-dot {
        background: #34d399;
        box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.75);
      }
      @keyframes fpPulse {
        0% { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0.75); }
        70% { box-shadow: 0 0 0 9px rgba(250, 204, 21, 0); }
        100% { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0); }
      }

      .fp-lock-overlay {
        position: fixed;
        inset: 0;
        z-index: 950;
        background: rgba(7, 10, 26, 0.9);
        backdrop-filter: blur(10px);
        display: grid;
        place-items: center;
        padding: 18px;
        font-family: 'Plus Jakarta Sans', 'Outfit', system-ui, sans-serif;
        color: #f8fafc;
      }
      .fp-lock-card {
        max-width: 520px;
        width: 100%;
        background: linear-gradient(155deg, #1a244d, #0f172e);
        border: 1.5px solid rgba(56, 189, 248, 0.35);
        border-radius: 22px;
        padding: 26px 24px;
        text-align: center;
        box-shadow: 0 24px 70px rgba(0, 0, 0, 0.65);
      }
      .fp-lock-card.lobby-card {
        border-color: rgba(250, 204, 21, 0.55);
      }
      .fp-lock-card h2 {
        margin: 6px 0;
        font-size: 24px;
        color: #fde047;
      }
      .fp-lock-card p {
        color: #cbd5e1;
        font-size: 13.5px;
        line-height: 1.5;
        margin: 6px 0;
      }
      .fp-lobby-count-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin: 10px 0 8px;
        padding: 6px 15px;
        border-radius: 999px;
        background: rgba(34, 211, 238, 0.14);
        border: 1px solid rgba(34, 211, 238, 0.45);
        color: #67e8f9;
        font-weight: 800;
        font-size: 13px;
      }
      .fp-roster-box {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 7px;
        margin: 10px 0 12px;
        padding: 12px;
        max-height: 170px;
        overflow-y: auto;
        border-radius: 14px;
        background: rgba(7, 11, 28, 0.65);
        border: 1px solid rgba(148, 163, 184, 0.2);
      }
      .fp-roster-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 11px;
        border-radius: 999px;
        font-size: 12.5px;
        font-weight: 700;
        background: rgba(30, 41, 82, 0.9);
        border: 1px solid rgba(129, 140, 248, 0.35);
        color: #f1f5f9;
        animation: fpChipPop 0.28s ease-out;
      }
      .fp-roster-chip.is-me {
        background: linear-gradient(135deg, rgba(20, 184, 166, 0.28), rgba(56, 189, 248, 0.28));
        border-color: #22d3ee;
        color: #ecfeff;
      }
      @keyframes fpChipPop {
        from { transform: scale(0.8); opacity: 0; }
        to { transform: scale(1); opacity: 1; }
      }
      .fp-lock-actions {
        display: flex;
        justify-content: center;
        gap: 10px;
        flex-wrap: wrap;
        margin-top: 16px;
      }
      .fp-btn {
        border: 0;
        border-radius: 12px;
        padding: 10px 18px;
        font-weight: 800;
        font-size: 13.5px;
        cursor: pointer;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-family: inherit;
        transition: transform 0.12s, filter 0.15s;
      }
      .fp-btn:hover { filter: brightness(1.08); transform: translateY(-1px); }
      .fp-btn.cyan { background: linear-gradient(135deg, #22d3ee, #10b981); color: #042f2e; }
      .fp-btn.gold { background: linear-gradient(135deg, #facc15, #f97316); color: #1c1003; }
      .fp-btn.ghost { background: rgba(255,255,255,0.08); color: #e2e8f0; border: 1px solid rgba(148,163,184,0.3); }

      .fp-countdown-num {
        font-size: 98px;
        font-weight: 900;
        background: linear-gradient(135deg, #fde047, #fb7185, #22d3ee);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        animation: fpPop 0.65s ease-out;
      }
      @keyframes fpPop {
        0% { transform: scale(0.45); opacity: 0; }
        55% { transform: scale(1.14); opacity: 1; }
        100% { transform: scale(1); opacity: 1; }
      }

      .fp-confetti {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 999;
      }
      .fp-toast {
        position: fixed;
        bottom: 18px;
        right: 18px;
        z-index: 980;
        background: #17214a;
        border: 1.5px solid #22d3ee;
        color: #fff;
        padding: 11px 16px;
        border-radius: 13px;
        font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        font-weight: 700;
        font-size: 13px;
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
      }
    `;
    document.head.appendChild(style);
  }

  function chime(freq = 660, dur = 0.14) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
    } catch (_) {}
  }

  function renderBar() {
    let bar = document.getElementById('finplay-topbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'finplay-topbar';
      bar.className = 'fp-topbar';
      document.body.prepend(bar);
    }

    const triesCls = state.isAdmin
      ? 'ok'
      : state.mode === 'lobby'
      ? 'lobby'
      : state.attemptsLeft <= 0
      ? 'out'
      : state.attemptsLeft === 1
      ? 'low'
      : 'ok';

    const triesLabel = state.isAdmin
      ? '👑 Admin Preview'
      : state.mode === 'lobby'
      ? `⏳ Lobby (${state.lobbyCount} waiting)`
      : `🎮 ${state.attemptsLeft} / ${state.maxAttempts} ${state.maxAttempts === 1 ? 'try' : 'tries'} left`;

    bar.innerHTML = `
      <div class="fp-left">
        <a class="fp-link" href="/">← Games</a>
        <a class="fp-link" href="/#scorecard">🏆 Scorecard</a>
      </div>
      <div class="fp-center">
        <span class="fp-pill ${triesCls}" id="fpTriesPill">${triesLabel}</span>
        <span class="fp-pill gold" id="fpBestPill">⭐ Best: ${state.bestScore.toLocaleString()}</span>
      </div>
      <div class="fp-right">
        <span class="fp-player">${state.user ? esc(state.user.avatar) + ' ' + esc(state.user.fullName) : ''}</span>
      </div>
    `;
  }

  function buildRosterHtml() {
    const list = Array.isArray(state.lobbyStudents) ? state.lobbyStudents : [];
    const myId = Number(state.user?.id || 0);
    if (!list.length) {
      return '<span style="font-size:12.5px;color:#94a3b8;">Checking in classmates...</span>';
    }
    return list
      .map(s => {
        const isMe = Number(s.userId) === myId;
        return `<span class="fp-roster-chip ${isMe ? 'is-me' : ''}">${esc(s.avatar)} ${esc(s.fullName)}${isMe ? ' (You)' : ''}</span>`;
      })
      .join('');
  }

  function renderLobbyBanner(liveJustStarted = false) {
    let banner = document.getElementById('finplay-lobby-banner');
    if (state.isAdmin || (state.mode !== 'lobby' && !liveJustStarted)) {
      if (banner) banner.remove();
      return;
    }
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'finplay-lobby-banner';
      banner.className = 'fp-lobby-banner';
      const topbar = document.getElementById('finplay-topbar');
      if (topbar && topbar.nextSibling) {
        topbar.parentNode.insertBefore(banner, topbar.nextSibling);
      } else {
        document.body.prepend(banner);
      }
    }
    if (liveJustStarted) {
      banner.className = 'fp-lobby-banner is-live';
      banner.innerHTML = `
        <span class="fp-pulse-dot"></span>
        <span><strong>GAME IS LIVE!</strong> Your instructor started ${esc(state.game?.title || 'the game')} — click Start now!</span>
      `;
    } else {
      const previewAvatars = (state.lobbyStudents || []).slice(0, 6).map(s => esc(s.avatar)).join(' ');
      banner.className = 'fp-lobby-banner';
      banner.innerHTML = `
        <span class="fp-pulse-dot"></span>
        <span><strong>LOBBY LIVE</strong> · ${previewAvatars ? previewAvatars + ' · ' : ''}<strong>${state.lobbyCount}</strong> ${state.lobbyCount === 1 ? 'player' : 'players'} in lobby</span>
        <button type="button" class="fp-banner-btn" id="fpOpenLobbyRosterBtn">👥 See Who's Here</button>
      `;
      const rosterBtn = document.getElementById('fpOpenLobbyRosterBtn');
      if (rosterBtn) rosterBtn.onclick = () => showLobbyWaitingOverlay();
    }
  }

  function showLockOverlay(customMsg, title = 'Attempt Completed') {
    let ov = document.getElementById('finplay-lock-overlay');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'finplay-lock-overlay';
    ov.className = 'fp-lock-overlay';
    ov.innerHTML = `
      <div class="fp-lock-card">
        <div style="font-size:44px;">🔒</div>
        <h2>${esc(title)}</h2>
        <p>${esc(customMsg || `You have completed your ${state.maxAttempts === 1 ? 'attempt' : state.maxAttempts + ' attempts'} for ${state.game?.title || 'this game'}.`)}</p>
        <p style="color:#fde047;font-weight:800;font-size:17px;">Your Best Score: ${state.bestScore.toLocaleString()}</p>
        <div class="fp-lock-actions">
          <a class="fp-btn cyan" href="/">← Back to Games</a>
          <a class="fp-btn gold" href="/#scorecard">🏆 Live Scorecard</a>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
  }

  function showLobbyWaitingOverlay() {
    waitingOpen = true;
    let ov = document.getElementById('finplay-lobby-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'finplay-lobby-overlay';
      ov.className = 'fp-lock-overlay';
      document.body.appendChild(ov);
    }
    ov.innerHTML = `
      <div class="fp-lock-card lobby-card">
        <div style="font-size:44px;">⏳</div>
        <h2>${esc(state.game?.title || 'Game')} Lobby</h2>
        <p>Waiting for your instructor to click <strong>Start Live</strong> — everyone starts together!</p>
        <div class="fp-lobby-count-badge" id="fpLobbyWaitCount">
          <span class="fp-pulse-dot"></span>
          <span>${state.lobbyCount} ${state.lobbyCount === 1 ? 'player' : 'players'} ready in lobby</span>
        </div>
        <div class="fp-roster-box" id="fpLobbyRosterBox">${buildRosterHtml()}</div>
        <div class="fp-lock-actions">
          <button type="button" class="fp-btn gold" id="fpLobbyDemoBtn">🎮 Try Demo While Waiting</button>
          <a class="fp-btn ghost" href="/">← Back to Games</a>
        </div>
      </div>
    `;
    const demoBtn = document.getElementById('fpLobbyDemoBtn');
    if (demoBtn) {
      demoBtn.onclick = () => {
        waitingOpen = false;
        ov.remove();
        const gameDemo = document.getElementById('demoBtn') || document.getElementById('demoHudBtn');
        if (gameDemo) gameDemo.click();
      };
    }
  }

  function runCountdownAndStart() {
    if (countdownRunning) return;
    countdownRunning = true;
    const prevWait = document.getElementById('finplay-lobby-overlay');
    if (prevWait) prevWait.remove();

    const ov = document.createElement('div');
    ov.id = 'finplay-countdown-overlay';
    ov.className = 'fp-lock-overlay';
    document.body.appendChild(ov);

    const steps = [
      { label: '3', freq: 523 },
      { label: '2', freq: 659 },
      { label: '1', freq: 784 },
      { label: 'GO!', freq: 1046 }
    ];
    let i = 0;

    function nextStep() {
      if (i >= steps.length) {
        ov.remove();
        countdownRunning = false;
        waitingOpen = false;
        const candidates = ['startBtn', 'start', 'demoStartRealBtn', 'skipDemoBtn'];
        const startEl =
          candidates.map(id => document.getElementById(id)).find(el => el && el.offsetParent !== null) ||
          document.getElementById('startBtn') ||
          document.getElementById('start');
        if (startEl) startEl.click();
        return;
      }
      const s = steps[i++];
      chime(s.freq, 0.16);
      ov.innerHTML = `
        <div style="text-align:center;">
          <div style="font-size:15px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#67e8f9;margin-bottom:8px;">
            ${esc(state.game?.title || 'Game')} Starting Now
          </div>
          <div class="fp-countdown-num">${s.label}</div>
        </div>
      `;
      setTimeout(nextStep, s.label === 'GO!' ? 520 : 720);
    }
    nextStep();
  }

  function startLobbyPolling() {
    stopLobbyPolling();
    if (state.isAdmin || !state.slug) return;
    lobbyPollTimer = setInterval(async () => {
      if (document.hidden || state.mode !== 'lobby') return;
      try {
        const res = await fetch(`/api/games/${encodeURIComponent(state.slug)}/lobby-ping`, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: '{}'
        });
        if (!res.ok) return;
        const data = await res.json();
        state.lobbyCount = data.lobbyCount ?? state.lobbyCount;
        state.lobbyStudents = Array.isArray(data.lobbyStudents) ? data.lobbyStudents : state.lobbyStudents;
        state.mode = data.mode || state.mode;
        state.isLocked = state.mode === 'hidden';
        state.inLobby = state.mode === 'lobby';
        renderBar();

        if (state.mode === 'hidden') {
          stopLobbyPolling();
          const waitOv = document.getElementById('finplay-lobby-overlay');
          if (waitOv) waitOv.remove();
          renderLobbyBanner(false);
          showLockOverlay(
            `${state.game?.title || 'This game'} was hidden by your instructor.`,
            'Game Hidden'
          );
          return;
        }

        if (state.mode === 'live') {
          stopLobbyPolling();
          renderBar();
          if (waitingOpen) {
            renderLobbyBanner(false);
            runCountdownAndStart();
          } else {
            chime(880, 0.18);
            renderLobbyBanner(true);
            toast(`🚀 ${state.game?.title || 'Game'} is LIVE! Click Start now!`);
          }
          return;
        }

        // Still in lobby — sync banner & live classmate roster!
        renderLobbyBanner(false);
        const countEl = document.getElementById('fpLobbyWaitCount');
        if (countEl) {
          countEl.innerHTML = `<span class="fp-pulse-dot"></span><span>${state.lobbyCount} ${state.lobbyCount === 1 ? 'player' : 'players'} ready in lobby</span>`;
        }
        const rosterEl = document.getElementById('fpLobbyRosterBox');
        if (rosterEl) {
          rosterEl.innerHTML = buildRosterHtml();
        }
      } catch (_) {}
    }, 2500);
  }

  function stopLobbyPolling() {
    if (lobbyPollTimer) {
      clearInterval(lobbyPollTimer);
      lobbyPollTimer = null;
    }
  }

  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'fp-toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  function celebrate() {
    const canvas = document.createElement('canvas');
    canvas.className = 'fp-confetti';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const colors = ['#facc15', '#22d3ee', '#fb7185', '#a78bfa', '#34d399', '#fb923c'];
    const parts = Array.from({ length: 75 }, () => ({
      x: Math.random() * canvas.width,
      y: -15 - Math.random() * 100,
      w: 8,
      h: 5,
      vx: (Math.random() - 0.5) * 5,
      vy: 3 + Math.random() * 5,
      r: Math.random() * 6,
      vr: (Math.random() - 0.5) * 0.25,
      c: colors[Math.floor(Math.random() * colors.length)]
    }));
    let f = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.r += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-4, -2.5, p.w, p.h);
        ctx.restore();
      });
      if (++f < 95) requestAnimationFrame(tick);
      else canvas.remove();
    }
    requestAnimationFrame(tick);
  }

  async function init(slug) {
    state.slug = slug;
    injectStyles();
    try {
      const res = await fetch(`/api/games/${encodeURIComponent(slug)}/status`, {
        credentials: 'same-origin'
      });
      if (res.status === 401) {
        location.href = '/';
        return false;
      }
      const data = await res.json();
      state.user = data.user;
      state.game = data.game;
      state.isAdmin = Boolean(data.isAdmin);
      state.mode = data.mode || (data.isLocked ? 'hidden' : 'live');
      state.isLocked = state.mode === 'hidden';
      state.inLobby = state.mode === 'lobby';
      state.lobbyCount = Number(data.lobbyCount || 0);
      state.lobbyStudents = Array.isArray(data.lobbyStudents) ? data.lobbyStudents : [];
      state.attemptsUsed = data.attemptsUsed;
      state.maxAttempts = data.maxAttempts;
      state.attemptsLeft = data.attemptsLeft;
      state.bestScore = data.bestScore;
      state.ready = true;
      renderBar();

      if (!state.isAdmin && state.mode === 'hidden') {
        showLockOverlay(
          `${state.game?.title || 'This game'} is currently hidden by your instructor.`,
          'Game Hidden'
        );
      } else if (!state.isAdmin && state.attemptsLeft <= 0) {
        showLockOverlay();
      } else if (!state.isAdmin && state.mode === 'lobby') {
        renderLobbyBanner(false);
        startLobbyPolling();
        window.addEventListener('pagehide', () => {
          if (state.slug && navigator.sendBeacon) {
            navigator.sendBeacon(`/api/games/${encodeURIComponent(state.slug)}/lobby-leave`, '{}');
          }
        });
      }
      return true;
    } catch (_) {
      toast('Connection hiccup — please refresh if score sync fails.');
      return false;
    }
  }

  async function beginAttempt() {
    if (!state.slug) return { ok: true };
    if (!state.isAdmin && state.mode === 'lobby') {
      showLobbyWaitingOverlay();
      return { ok: false, inLobby: true };
    }
    try {
      const res = await fetch(`/api/games/${encodeURIComponent(state.slug)}/start`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: '{}'
      });
      if (res.status === 401) {
        location.href = '/';
        return { ok: false };
      }
      const data = await res.json();
      if (!res.ok) {
        if (data.inLobby) {
          state.mode = 'lobby';
          state.inLobby = true;
          state.lobbyCount = data.lobbyCount ?? state.lobbyCount;
          state.lobbyStudents = Array.isArray(data.lobbyStudents) ? data.lobbyStudents : state.lobbyStudents;
          renderBar();
          renderLobbyBanner(false);
          startLobbyPolling();
          showLobbyWaitingOverlay();
        } else if (data.isLocked) {
          state.mode = 'hidden';
          state.isLocked = true;
          showLockOverlay(data.error, 'Game Hidden');
        } else {
          state.attemptsLeft = 0;
          renderBar();
          showLockOverlay(data.error);
        }
        return { ok: false, error: data.error };
      }
      stopLobbyPolling();
      renderLobbyBanner(false);
      state.sessionId = data.sessionId;
      state.attemptsUsed = data.attemptsUsed;
      state.maxAttempts = data.maxAttempts;
      state.attemptsLeft = data.attemptsLeft;
      renderBar();
      return { ok: true, ...data };
    } catch (_) {
      toast('Network error starting game. Please try again!');
      return { ok: false };
    }
  }

  async function finishAttempt(score) {
    if (!state.slug || !state.sessionId) {
      return { ok: false, attemptsLeft: state.attemptsLeft, bestScore: state.bestScore };
    }
    const sid = state.sessionId;
    const cleanScore = Math.max(0, Math.round(Number(score) || 0));
    const delays = [0, 450, 1200];

    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt] > 0) {
        await new Promise(r => setTimeout(r, delays[attempt]));
      }
      try {
        const res = await fetch(`/api/games/${encodeURIComponent(state.slug)}/submit`, {
          method: 'POST',
          credentials: 'same-origin',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: sid, score: cleanScore })
        });
        const data = await res.json();
        if (res.ok) {
          state.sessionId = null;
          state.bestScore = data.bestScore ?? state.bestScore;
          state.attemptsUsed = data.attemptsUsed ?? state.attemptsUsed;
          state.maxAttempts = data.maxAttempts ?? state.maxAttempts;
          state.attemptsLeft = data.attemptsLeft ?? state.attemptsLeft;
          renderBar();
          if (data.isNewBest && cleanScore > 0) {
            celebrate();
            toast(`🎉 Score Saved & New Best: ${data.bestScore.toLocaleString()}!`);
          } else if (!data.isAdmin) {
            toast(`✅ Score saved: ${cleanScore.toLocaleString()}`);
          }
          return { ok: true, ...data };
        }
        if (res.status >= 400 && res.status < 500) {
          state.sessionId = null;
          break;
        }
      } catch (_) {}
    }
    toast('Could not save score due to network issue. Please check your connection.');
    return { ok: false, attemptsLeft: state.attemptsLeft, bestScore: state.bestScore };
  }

  window.FinPlayBridge = {
    init,
    beginAttempt,
    finishAttempt,
    showLockOverlay,
    celebrate,
    getState: () => ({ ...state })
  };
})();

/* ============================================================
   NEON ORB — 네온 오브 머지 (game.js)
   - Canvas 2D + 내장 원형 물리 엔진 (외부 라이브러리 0)
   - Web Audio API 합성 효과음 (음소거 토글 · localStorage)
   - localStorage 최고점수 저장
   - 광고 훅: window.OrbAds.showRewarded(...) (ads.js)
   ============================================================ */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var FONT_STACK = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, -apple-system, "Segoe UI", sans-serif';

  // ---------------- World & rules ----------------
  var WORLD = { W: 400, H: 720 };
  var JAR = { left: 14, right: 386, bottom: 708, rimY: 84, dangerY: 112, radius: 22 };
  var SPAWN_Y = 58;
  var GRAVITY = 1750;
  var FIXED_DT = 1 / 120;
  var MAX_STEPS = 5;
  var DROP_COOLDOWN = 0.4;
  var DANGER_LIMIT = 2.2;
  var COMBO_WINDOW = 1.15;

  var TIER_R = [13, 16, 20, 25, 31, 38, 46, 55, 65, 76, 88];
  var TIER_COLORS = ['#22d3ee', '#34d399', '#a3e635', '#facc15', '#fb923c', '#f87171', '#f472b6', '#a78bfa', '#60a5fa', '#e879f9', '#ffffff'];
  var MAX_TIER = TIER_R.length - 1;
  var MERGE_SCORE = [2, 6, 12, 20, 30, 42, 56, 72, 90, 110];
  var MAX_TIER_SCORE = 777;
  var DROP_WEIGHTS = [28, 26, 20, 15, 11];
  var LS_BEST = 'neon-orb.best.v1';
  var LS_MUTED = 'neon-orb.muted.v1';
  var SHARE_URL = 'https://sens2076-coder.github.io/apptech/orb-merge/';

  // ---------------- Small helpers ----------------
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function formatNum(n) { return Math.round(n).toLocaleString('ko-KR'); }

  var _rgbCache = {};
  function hexRgb(hex) {
    if (_rgbCache[hex]) return _rgbCache[hex];
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var v = { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
    _rgbCache[hex] = v;
    return v;
  }
  function rgba(hex, a) {
    var c = hexRgb(hex);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')';
  }
  function mixHex(hexA, hexB, t) {
    var a = hexRgb(hexA), b = hexRgb(hexB);
    var r = Math.round(a.r + (b.r - a.r) * t);
    var g = Math.round(a.g + (b.g - a.g) * t);
    var bl = Math.round(a.b + (b.b - a.b) * t);
    function h2(n) { var s = n.toString(16); return s.length < 2 ? '0' + s : s; }
    return '#' + h2(r) + h2(g) + h2(bl);
  }
  function lighten(hex, t) { return mixHex(hex, '#ffffff', t); }
  function darken(hex, t) { return mixHex(hex, '#05051a', t); }

  // ---------------- Storage ----------------
  function loadBest() {
    try {
      var v = parseInt(window.localStorage.getItem(LS_BEST), 10);
      return isFinite(v) && v > 0 ? v : 0;
    } catch (e) { return 0; }
  }
  function saveBest(v) {
    try { window.localStorage.setItem(LS_BEST, String(v)); } catch (e) { /* private mode */ }
  }
  function loadMuted() {
    try { return window.localStorage.getItem(LS_MUTED) === '1'; } catch (e) { return false; }
  }
  function saveMuted(v) {
    try { window.localStorage.setItem(LS_MUTED, v ? '1' : '0'); } catch (e) { /* ignore */ }
  }

  // ---------------- Sound (Web Audio synth) ----------------
  var sfx = (function () {
    var actx = null;
    var master = null;
    var muted = loadMuted();

    function ensure() {
      if (actx) return true;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        actx = new AC();
        master = actx.createGain();
        master.gain.value = 0.22;
        master.connect(actx.destination);
      } catch (e) { actx = null; return false; }
      return true;
    }
    function resume() {
      if (actx && actx.state === 'suspended') {
        try { actx.resume(); } catch (e) { /* ignore */ }
      }
    }
    function tone(freq, dur, opts) {
      if (muted || !ensure()) return;
      resume();
      var o = opts || {};
      var t0 = actx.currentTime + (o.delay || 0);
      var osc = actx.createOscillator();
      var g = actx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
      var vol = o.vol == null ? 0.5 : o.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }

    var PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 27];

    return {
      isMuted: function () { return muted; },
      setMuted: function (v) { muted = !!v; saveMuted(muted); },
      unlock: function () { if (!muted) { ensure(); resume(); } },
      click: function () { tone(740, 0.06, { type: 'triangle', vol: 0.35, to: 920 }); },
      drop: function (tier) {
        tone(430 - tier * 28, 0.08, { type: 'triangle', vol: 0.42, to: 250 - tier * 14 });
      },
      merge: function (tier, combo) {
        var k = Math.min(tier, PENT.length - 1);
        var base = 261.63 * Math.pow(2, PENT[k] / 12);
        var cb = 1 + Math.min(Math.max(0, combo - 1), 6) * 0.035;
        tone(base * cb, 0.26, { type: 'sine', vol: 0.62 });
        tone(base * 2 * cb, 0.2, { type: 'triangle', vol: 0.22, delay: 0.012 });
        tone(base * 1.5 * cb, 0.22, { type: 'sine', vol: 0.16, delay: 0.03 });
      },
      maxBurst: function () {
        var steps = [0, 4, 7, 12, 16, 19];
        for (var i = 0; i < steps.length; i++) {
          tone(261.63 * Math.pow(2, steps[i] / 12), 0.36, { type: 'triangle', vol: 0.5, delay: i * 0.055 });
        }
      },
      start: function () {
        tone(392, 0.12, { type: 'triangle', vol: 0.4 });
        tone(523.25, 0.16, { type: 'triangle', vol: 0.44, delay: 0.09 });
        tone(659.25, 0.24, { type: 'sine', vol: 0.5, delay: 0.18 });
      },
      revive: function () {
        var steps = [0, 7, 12];
        for (var i = 0; i < steps.length; i++) {
          tone(330 * Math.pow(2, steps[i] / 12), 0.22, { type: 'sine', vol: 0.5, delay: i * 0.07 });
        }
      },
      gameOver: function () {
        tone(330, 0.3, { type: 'sawtooth', vol: 0.26, to: 220 });
        tone(196, 0.55, { type: 'sawtooth', vol: 0.32, to: 82, delay: 0.22 });
      }
    };
  })();

  // ---------------- Game state ----------------
  var game = {
    state: 'ready', // ready | playing | over | paused
    score: 0,
    scoreShown: 0,
    best: loadBest(),
    bestAtStart: 0,
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    lastMergeAt: -99,
    merges: 0,
    maxTier: 0,
    reviveUsed: false,
    queue: [],
    dropCooldown: 0,
    aimX: WORLD.W / 2,
    orbs: [],
    particles: [],
    rings: [],
    texts: [],
    shake: 0,
    flash: 0,
    dangerMax: 0,
    time: 0
  };

  var orbSeq = 0;

  function makeOrb(tier, x, y, vx, vy) {
    var r = TIER_R[tier];
    return {
      id: ++orbSeq,
      tier: tier,
      r: r,
      x: x,
      y: y,
      vx: vx || 0,
      vy: vy || 0,
      mass: r * r,
      alive: true,
      spawnAnim: 1,
      aboveTime: 0
    };
  }

  function randomDropTier() {
    var total = 0;
    var i;
    for (i = 0; i < DROP_WEIGHTS.length; i++) total += DROP_WEIGHTS[i];
    var roll = Math.random() * total;
    for (i = 0; i < DROP_WEIGHTS.length; i++) {
      roll -= DROP_WEIGHTS[i];
      if (roll <= 0) return i;
    }
    return 0;
  }

  // ---------------- Effects ----------------
  function burstParticles(x, y, n, colors, speed, size) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU;
      var s = speed * (0.35 + Math.random() * 0.75);
      game.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - speed * 0.15,
        g: 320,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.5,
        size: size * (0.5 + Math.random() * 0.8),
        color: colors[(Math.random() * colors.length) | 0]
      });
    }
    if (game.particles.length > 420) {
      game.particles.splice(0, game.particles.length - 420);
    }
  }

  function addFloatText(x, y, text, color, size) {
    game.texts.push({ x: x, y: y, text: text, color: color, size: size, life: 0, maxLife: 0.95 });
    if (game.texts.length > 24) game.texts.shift();
  }

  function addRing(x, y, r0, r1, color, width, maxLife) {
    game.rings.push({ x: x, y: y, r: r0, maxR: r1, color: color, width: width, life: 0, maxLife: maxLife });
    if (game.rings.length > 20) game.rings.shift();
  }

  // ---------------- Orb sprites (pre-rendered) ----------------
  var SPRITE_PAD = 22;
  var sprites = [];
  var spriteScale = 0;

  // 현재 화면 배율(device px per logical px)에 맞춰 스프라이트를 미리 렌더링 → drawImage 1:1 블릿으로 빠름
  function buildSprites(pxScale) {
    var ss = Math.max(0.5, pxScale || 1);
    if (sprites.length && Math.abs(ss - spriteScale) < 0.02) return;
    spriteScale = ss;
    sprites = [];
    for (var t = 0; t <= MAX_TIER; t++) {
      var r = TIER_R[t];
      var sizeL = (r + SPRITE_PAD) * 2;
      var px = Math.max(16, Math.ceil(sizeL * ss));
      var c = document.createElement('canvas');
      c.width = px;
      c.height = px;
      var g = c.getContext('2d');
      g.scale(px / sizeL, px / sizeL);
      g.translate(sizeL / 2, sizeL / 2);
      drawOrbSprite(g, t, r);
      sprites.push({ canvas: c, sizeL: sizeL });
    }
  }

  function drawOrbSprite(g, t, r) {
    var col = TIER_COLORS[t];
    var isMax = t === MAX_TIER;

    // outer glow halo
    var glow = g.createRadialGradient(0, 0, r * 0.8, 0, 0, r + SPRITE_PAD);
    glow.addColorStop(0, rgba(col, isMax ? 0.55 : 0.45));
    glow.addColorStop(0.45, rgba(col, 0.16));
    glow.addColorStop(1, rgba(col, 0));
    g.fillStyle = glow;
    g.beginPath();
    g.arc(0, 0, r + SPRITE_PAD, 0, TAU);
    g.fill();

    // prism rainbow ring for max tier
    if (isMax) {
      g.save();
      if (typeof g.createConicGradient === 'function') {
        var cg = g.createConicGradient(0, 0, 0);
        var stops = ['#ff5f6d', '#ffc371', '#a3e635', '#22d3ee', '#818cf8', '#f472b6', '#ff5f6d'];
        for (var i = 0; i < stops.length; i++) cg.addColorStop(i / (stops.length - 1), stops[i]);
        g.strokeStyle = cg;
      } else {
        g.strokeStyle = '#a5b4fc';
      }
      g.lineWidth = r * 0.14;
      g.beginPath();
      g.arc(0, 0, r * 0.94, 0, TAU);
      g.stroke();
      g.restore();
    }

    // sphere body
    var body = g.createRadialGradient(-r * 0.34, -r * 0.4, r * 0.06, 0, 0, r * 1.05);
    if (isMax) {
      body.addColorStop(0, '#ffffff');
      body.addColorStop(0.36, '#dbeafe');
      body.addColorStop(0.74, '#818cf8');
      body.addColorStop(1, '#312e81');
    } else {
      body.addColorStop(0, lighten(col, 0.68));
      body.addColorStop(0.36, lighten(col, 0.22));
      body.addColorStop(0.78, col);
      body.addColorStop(1, darken(col, 0.42));
    }
    g.fillStyle = body;
    g.beginPath();
    g.arc(0, 0, isMax ? r * 0.86 : r, 0, TAU);
    g.fill();

    // rim light + inner shading + gloss
    g.save();
    g.beginPath();
    g.arc(0, 0, isMax ? r * 0.86 : r, 0, TAU);
    g.clip();

    var sh = g.createLinearGradient(0, r * 0.05, 0, r);
    sh.addColorStop(0, 'rgba(4,4,24,0)');
    sh.addColorStop(1, 'rgba(4,4,24,0.4)');
    g.fillStyle = sh;
    g.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2);

    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.beginPath();
    g.ellipse(-r * 0.34, -r * 0.47, r * 0.36, r * 0.18, -0.6, 0, TAU);
    g.fill();

    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath();
    g.arc(-r * 0.46, -r * 0.52, r * 0.07, 0, TAU);
    g.fill();
    g.restore();

    g.lineWidth = Math.max(1.4, r * 0.055);
    g.strokeStyle = rgba(isMax ? '#ffffff' : lighten(col, 0.72), 0.82);
    g.beginPath();
    g.arc(0, 0, (isMax ? r * 0.86 : r) - g.lineWidth * 0.5, 0, TAU);
    g.stroke();

    // numeral
    var label = String(t + 1);
    var fs = label.length > 1 ? r * (isMax ? 0.68 : 0.72) : r * 1.0;
    g.font = '900 ' + fs + 'px ' + FONT_STACK;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = Math.max(1.5, r * 0.09);
    g.strokeStyle = 'rgba(8,10,36,0.55)';
    g.strokeText(label, 0, r * 0.05);
    g.fillStyle = isMax ? '#1e1b4b' : '#ffffff';
    g.fillText(label, 0, r * 0.05);
  }

  // ---------------- Physics ----------------
  function colliderWall(o) {
    var rest = 0.1;
    if (o.x - o.r < JAR.left) {
      o.x = JAR.left + o.r;
      if (o.vx < 0) { o.vx = -o.vx * rest; o.vy *= 0.985; }
    } else if (o.x + o.r > JAR.right) {
      o.x = JAR.right - o.r;
      if (o.vx > 0) { o.vx = -o.vx * rest; o.vy *= 0.985; }
    }
    if (o.y + o.r > JAR.bottom) {
      o.y = JAR.bottom - o.r;
      if (o.vy > 0) { o.vy = -o.vy * rest; o.vx *= 0.94; }
    }
    if (o.y < -400) { o.y = -400; o.vy = 0; }
  }

  function resolvePair(a, b, nx, ny, overlap) {
    var mA = a.mass, mB = b.mass, sum = mA + mB;
    var corr = overlap / sum;
    a.x -= nx * corr * mB;
    a.y -= ny * corr * mB;
    b.x += nx * corr * mA;
    b.y += ny * corr * mA;

    var rvx = b.vx - a.vx;
    var rvy = b.vy - a.vy;
    var vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      var e = 0.04;
      var invSum = 1 / mA + 1 / mB;
      var j = -(1 + e) * vn / invSum;
      a.vx -= j * nx / mA;
      a.vy -= j * ny / mA;
      b.vx += j * nx / mB;
      b.vy += j * ny / mB;
      // tangential friction
      var tx = -ny, ty = nx;
      var vt = rvx * tx + rvy * ty;
      var jt = clamp(-vt / invSum, -j * 0.3, j * 0.3);
      a.vx -= jt * tx / mA;
      a.vy -= jt * ty / mA;
      b.vx += jt * tx / mB;
      b.vy += jt * ty / mB;
    }
  }

  function stepPhysics(dt, attract) {
    var orbs = game.orbs;
    var i, j, o;

    for (i = 0; i < orbs.length; i++) {
      o = orbs[i];
      if (!o.alive) continue;
      o.vy += GRAVITY * dt;
      o.vx *= 0.9992;
      o.vy *= 0.9992;
      var sp2 = o.vx * o.vx + o.vy * o.vy;
      if (sp2 > 2400 * 2400) {
        var sp = 2400 / Math.sqrt(sp2);
        o.vx *= sp;
        o.vy *= sp;
      }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (o.spawnAnim < 1) o.spawnAnim = Math.min(1, o.spawnAnim + dt / 0.2);
    }

    for (var iter = 0; iter < 4; iter++) {
      for (i = 0; i < orbs.length; i++) {
        o = orbs[i];
        if (o.alive) colliderWall(o);
      }
      for (i = 0; i < orbs.length; i++) {
        var a = orbs[i];
        if (!a.alive) continue;
        for (j = i + 1; j < orbs.length; j++) {
          var b = orbs[j];
          if (!b.alive) continue;
          var dx = b.x - a.x;
          var dy = b.y - a.y;
          var rr = a.r + b.r;
          var d2 = dx * dx + dy * dy;
          var slop = rr + 1.4;
          if (d2 > slop * slop) continue;
          var d = Math.sqrt(d2);

          if (!attract && iter === 0 && a.tier === b.tier && a.tier <= MAX_TIER) {
            mergeOrbs(a, b);
            if (!a.alive) break;
            continue;
          }
          if (d2 < rr * rr && d > 0.0001) {
            resolvePair(a, b, dx / d, dy / d, rr - d);
          }
        }
      }
    }
  }

  function cleanupOrbs() {
    for (var i = game.orbs.length - 1; i >= 0; i--) {
      if (!game.orbs[i].alive) game.orbs.splice(i, 1);
    }
  }

  function mergeOrbs(a, b) {
    a.alive = false;
    b.alive = false;
    var tier = a.tier;
    var mx = (a.x + b.x) / 2;
    var my = (a.y + b.y) / 2;
    var mvx = (a.vx + b.vx) * 0.5;
    var mvy = (a.vy + b.vy) * 0.5;
    game.merges++;

    if (game.time - game.lastMergeAt <= COMBO_WINDOW) {
      game.combo = Math.min(game.combo + 1, 15);
    } else {
      game.combo = 1;
    }
    game.lastMergeAt = game.time;
    game.comboTimer = COMBO_WINDOW;
    if (game.combo > game.maxCombo) game.maxCombo = game.combo;
    var mult = 1 + (game.combo - 1) * 0.5;

    if (tier === MAX_TIER) {
      // 프리즘 + 프리즘 = 대폭발 보너스
      var bonus = Math.round(MAX_TIER_SCORE * mult);
      game.score += bonus;
      addFloatText(mx, my, '+' + formatNum(bonus), '#ffffff', 32);
      if (game.combo >= 2) addFloatText(mx, my - 34, 'COMBO x' + game.combo, '#fde047', 17);
      burstParticles(mx, my, 80, ['#ff5f6d', '#ffc371', '#a3e635', '#22d3ee', '#818cf8', '#f472b6', '#ffffff'], 560, 5);
      addRing(mx, my, TIER_R[tier] * 0.5, TIER_R[tier] * 4.4, '#ffffff', 6, 0.6);
      addRing(mx, my, TIER_R[tier] * 0.3, TIER_R[tier] * 3.2, '#fde047', 4, 0.45);
      game.shake = Math.max(game.shake, 14);
      game.flash = Math.max(game.flash, 0.7);
      sfx.maxBurst();
    } else {
      var nt = tier + 1;
      var nr = TIER_R[nt];
      var gained = Math.round(MERGE_SCORE[tier] * mult);
      game.score += gained;
      if (nt > game.maxTier) game.maxTier = nt;

      var nb = makeOrb(nt, mx, my, mvx * 0.35, mvy * 0.35 - 40);
      nb.spawnAnim = 0;
      game.orbs.push(nb);

      var ncol = TIER_COLORS[nt];
      addFloatText(mx, my - a.r * 0.35, '+' + formatNum(gained), '#ffffff', 15 + Math.min(14, nt * 1.6));
      if (game.combo >= 2) addFloatText(mx, my - a.r * 0.35 - 24, 'COMBO x' + game.combo, '#fde047', 13 + Math.min(8, game.combo));
      burstParticles(mx, my, 14 + nt * 3, [ncol, lighten(ncol, 0.55), '#ffffff'], 130 + nt * 30, 2 + nt * 0.25);
      addRing(mx, my, nr * 0.6, nr * 2.3 + 20, ncol, 3 + Math.min(4, nt * 0.35), 0.38);
      game.shake = Math.max(game.shake, Math.min(12, 1.5 + nt * 1.0));
      sfx.merge(nt, game.combo);
    }

    if (game.score > game.best) {
      // 라이브 최고점 갱신은 게임오버 때 저장하되 HUD BEST 는 즉시 반영
      game.best = game.score;
      var sideBest = document.getElementById('side-best');
      if (sideBest) sideBest.textContent = formatNum(game.best);
    }
  }

  function updateDanger(dt) {
    var maxAbove = 0;
    for (var i = 0; i < game.orbs.length; i++) {
      var o = game.orbs[i];
      if (!o.alive) continue;
      if (o.y - o.r < JAR.dangerY) {
        o.aboveTime += dt;
        if (o.aboveTime > maxAbove) maxAbove = o.aboveTime;
      } else if (o.aboveTime > 0) {
        o.aboveTime = Math.max(0, o.aboveTime - dt * 3);
      }
    }
    game.dangerMax = maxAbove;
    if (game.state === 'playing' && maxAbove >= DANGER_LIMIT) {
      triggerGameOver();
    }
  }

  function updateEffects(dt) {
    game.shake *= Math.exp(-9 * dt);
    if (game.shake < 0.05) game.shake = 0;
    if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 2.6);

    var target = game.score;
    if (game.scoreShown < target) {
      game.scoreShown += (target - game.scoreShown) * Math.min(1, dt * 12) + dt * 30;
      if (game.scoreShown > target) game.scoreShown = target;
    } else if (game.scoreShown > target) {
      game.scoreShown = target;
    }

    var i, p;
    var drag = Math.pow(0.985, dt * 60);
    for (i = game.particles.length - 1; i >= 0; i--) {
      p = game.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        game.particles.splice(i, 1);
        continue;
      }
      p.vy += p.g * dt;
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (i = game.rings.length - 1; i >= 0; i--) {
      game.rings[i].life += dt;
      if (game.rings[i].life >= game.rings[i].maxLife) game.rings.splice(i, 1);
    }
    for (i = game.texts.length - 1; i >= 0; i--) {
      var ft = game.texts[i];
      ft.life += dt;
      ft.y -= 34 * dt;
      if (ft.life >= ft.maxLife) game.texts.splice(i, 1);
    }
  }

  // ---------------- Drop / start / over / revive ----------------
  function tryDrop() {
    if (game.state !== 'playing' || game.dropCooldown > 0) return false;
    var tier = game.queue[0];
    var r = TIER_R[tier];
    var x = clamp(game.aimX, JAR.left + r + 1, JAR.right - r - 1);
    var orb = makeOrb(tier, x, SPAWN_Y, 0, 80);
    orb.spawnAnim = 1;
    game.orbs.push(orb);
    game.queue.shift();
    game.queue.push(randomDropTier());
    game.dropCooldown = DROP_COOLDOWN;
    sfx.drop(tier);
    burstParticles(x, SPAWN_Y + r * 0.4, 4, [TIER_COLORS[tier], '#ffffff'], 70, 1.6);
    return true;
  }

  function startGame() {
    sfx.unlock();
    game.state = 'playing';
    game.score = 0;
    game.scoreShown = 0;
    game.bestAtStart = game.best;
    game.combo = 0;
    game.maxCombo = 0;
    game.comboTimer = 0;
    game.lastMergeAt = -99;
    game.merges = 0;
    game.maxTier = 0;
    game.reviveUsed = false;
    game.orbs = [];
    game.particles = [];
    game.rings = [];
    game.texts = [];
    game.shake = 0;
    game.flash = 0;
    game.dangerMax = 0;
    game.queue = [randomDropTier(), randomDropTier()];
    game.dropCooldown = 0.15;
    game.aimX = WORLD.W / 2;
    hideAllOverlays();
    sfx.start();
  }

  function enterReady() {
    game.state = 'ready';
    game.score = 0;
    game.scoreShown = 0;
    game.combo = 0;
    game.comboTimer = 0;
    game.maxCombo = 0;
    game.dangerMax = 0;
    game.shake = 0;
    game.flash = 0;
    game.particles = [];
    game.rings = [];
    game.texts = [];
    game.orbs = [];
    game.queue = [randomDropTier(), randomDropTier()];
    // 어트랙트용 오브 더미
    var tiers = [0, 2, 1, 3, 0, 1];
    for (var i = 0; i < tiers.length; i++) {
      var t = tiers[i];
      var r = TIER_R[t];
      var span = JAR.right - JAR.left - 2 * r - 24;
      var x = JAR.left + r + 12 + ((i * 67) % Math.max(1, span));
      var orb = makeOrb(t, x, 130 + i * 46, rand(-26, 26), 0);
      orb.spawnAnim = 1;
      game.orbs.push(orb);
    }
    document.getElementById('start-best').textContent = formatNum(game.best);
    document.getElementById('side-best').textContent = formatNum(game.best);
    showOverlay('start');
  }

  function triggerGameOver() {
    if (game.state !== 'playing') return;
    game.state = 'over';
    var isNewBest = game.score > game.bestAtStart && game.score > 0;
    if (game.score > game.best) game.best = game.score;
    if (isNewBest) saveBest(game.best);

    sfx.gameOver();
    game.shake = Math.max(game.shake, 16);
    game.flash = Math.max(game.flash, 0.5);
    // 위쪽 오브들 폭발 연출
    for (var i = 0; i < game.orbs.length; i++) {
      var o = game.orbs[i];
      if (o.alive && o.y - o.r < JAR.dangerY + 20) {
        burstParticles(o.x, o.y, 10, [TIER_COLORS[o.tier], '#f87171'], 200, 2.4);
      }
    }

    document.getElementById('over-score').textContent = formatNum(game.score);
    var nb = document.getElementById('new-best');
    if (isNewBest) nb.classList.add('show'); else nb.classList.remove('show');
    document.getElementById('over-stats').textContent =
      '최고 오브 ' + (game.maxTier + 1) + '단계 · 합체 ' + game.merges + '회 · 최대 콤보 x' + Math.max(1, game.maxCombo);

    var reviveBtn = document.getElementById('btn-revive');
    var reviveNote = document.getElementById('revive-note');
    var reviveHint = document.getElementById('revive-hint');
    reviveBtn.disabled = game.reviveUsed;
    reviveNote.textContent = game.reviveUsed ? '(이번 판 사용 완료)' : '(1회 무료)';
    reviveHint.textContent = game.reviveUsed
      ? '이어하기는 한 판에 1회만 사용할 수 있어요.'
      : '리워드 광고 연동 준비 중 — 지금은 1회 무료로 이어할 수 있어요.';
    document.getElementById('btn-share').textContent = '📋 결과 공유하기';

    document.getElementById('start-best').textContent = formatNum(game.best);
    document.getElementById('side-best').textContent = formatNum(game.best);

    showOverlay('over');
  }

  function revive(info) {
    if (game.state !== 'over' || game.reviveUsed) return;
    game.reviveUsed = true;

    var alive = game.orbs.filter(function (o) { return o.alive; });
    alive.sort(function (a, b) { return (a.y - a.r) - (b.y - b.r); });
    var removeIds = {};
    var i;
    for (i = 0; i < alive.length; i++) {
      if (alive[i].y - alive[i].r < JAR.dangerY + 70) removeIds[alive[i].id] = true;
    }
    if (Object.keys(removeIds).length === 0) {
      for (i = 0; i < Math.min(2, alive.length); i++) removeIds[alive[i].id] = true;
    }

    var removed = 0;
    for (i = 0; i < game.orbs.length; i++) {
      var o = game.orbs[i];
      if (o.alive && removeIds[o.id]) {
        o.alive = false;
        removed++;
        burstParticles(o.x, o.y, 16, [TIER_COLORS[o.tier], '#ffffff'], 230, 2.4);
        addRing(o.x, o.y, o.r * 0.4, o.r * 2.2, TIER_COLORS[o.tier], 3, 0.35);
      }
    }
    cleanupOrbs();

    game.state = 'playing';
    game.combo = 0;
    game.comboTimer = 0;
    game.lastMergeAt = -99;
    game.dangerMax = 0;
    for (i = 0; i < game.orbs.length; i++) game.orbs[i].aboveTime = 0;
    game.dropCooldown = 0.35;

    hideAllOverlays();
    var demo = !info || info.demo !== false;
    showToast('🎁 이어하기! 오브 ' + removed + '개를 정리했어요' + (demo ? ' · 리워드 광고 연동 준비 중(무료)' : ''));
    sfx.revive();
  }

  function onReviveClick() {
    if (game.state !== 'over' || game.reviveUsed) return;
    sfx.click();
    var btn = document.getElementById('btn-revive');
    var ads = window.OrbAds;
    if (ads && typeof ads.showRewarded === 'function') {
      btn.disabled = true;
      ads.showRewarded({
        placement: 'revive',
        onReward: function (info) {
          btn.disabled = false;
          revive(info);
        },
        onUnavailable: function () {
          btn.disabled = false;
          showToast('지금은 이어하기를 사용할 수 없어요. 잠시 후 다시 시도해 주세요.');
        }
      });
    } else {
      revive({ demo: true });
    }
  }

  function pauseGame() {
    if (game.state !== 'playing') return;
    game.state = 'paused';
    showOverlay('pause');
  }

  function resumeGame() {
    if (game.state !== 'paused') return;
    game.state = 'playing';
    acc = 0;
    hideAllOverlays();
  }

  // ---------------- Share ----------------
  function copyText(text) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.left = '0';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, text.length);
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (e) { return false; }
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(fallback);
    }
    return Promise.resolve(fallback());
  }

  function shareResult() {
    if (game.state !== 'over') return;
    var text = '🔮 NEON ORB 기록 도전!\n' +
      '점수 ' + formatNum(game.score) + '점 · 최고 오브 ' + (game.maxTier + 1) + '단계 · 최대 콤보 x' + Math.max(1, game.maxCombo) + '\n' +
      '한 판 1분, 너도 도전해봐 👉 ' + SHARE_URL;
    var btn = document.getElementById('btn-share');
    copyText(text).then(function (ok) {
      if (ok) {
        showToast('📋 결과가 복사됐어요! 스레드·카톡에 붙여넣어 공유하세요');
        btn.textContent = '✅ 복사 완료!';
        window.setTimeout(function () {
          if (game.state === 'over') btn.textContent = '📋 결과 공유하기';
        }, 2200);
      } else {
        showToast('복사에 실패했어요. 아래 문구를 직접 복사해 주세요: ' + text);
      }
      sfx.click();
    });
  }

  // ---------------- Toast / overlays / modal ----------------
  var toastTimer = 0;
  function showToast(msg, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.remove('show'); }, ms || 2600);
  }

  var OVERLAY_IDS = ['overlay-start', 'overlay-over', 'overlay-pause'];
  function hideAllOverlays() {
    for (var i = 0; i < OVERLAY_IDS.length; i++) {
      var el = document.getElementById(OVERLAY_IDS[i]);
      if (el) el.classList.remove('show');
    }
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      try { document.activeElement.blur(); } catch (e) { /* ignore */ }
    }
  }
  function showOverlay(name) {
    hideAllOverlays();
    var el = document.getElementById('overlay-' + name);
    if (el) el.classList.add('show');
  }

  var helpOpen = false;
  function openHelp() {
    if (game.state === 'playing') pauseGame();
    var m = document.getElementById('help-modal');
    if (m) m.classList.add('show');
    helpOpen = true;
  }
  function closeHelp() {
    var m = document.getElementById('help-modal');
    if (m) m.classList.remove('show');
    helpOpen = false;
  }

  function updateSoundBtn() {
    var b = document.getElementById('btn-sound');
    if (!b) return;
    b.textContent = sfx.isMuted() ? '🔇' : '🔊';
    b.setAttribute('aria-label', sfx.isMuted() ? '효과음 켜기' : '효과음 끄기');
    b.classList.toggle('muted', sfx.isMuted());
  }
  function toggleSound() {
    sfx.setMuted(!sfx.isMuted());
    updateSoundBtn();
    if (!sfx.isMuted()) { sfx.unlock(); sfx.click(); }
  }

  // ---------------- Canvas / rendering ----------------
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var bgCanvas = null;
  var scale = 1;

  function jarOpenPath(g) {
    var rad = JAR.radius;
    g.beginPath();
    g.moveTo(JAR.left, 0);
    g.lineTo(JAR.left, JAR.bottom - rad);
    g.quadraticCurveTo(JAR.left, JAR.bottom, JAR.left + rad, JAR.bottom);
    g.lineTo(JAR.right - rad, JAR.bottom);
    g.quadraticCurveTo(JAR.right, JAR.bottom, JAR.right, JAR.bottom - rad);
    g.lineTo(JAR.right, 0);
    g.closePath();
  }

  function jarStrokePath(g) {
    var rad = JAR.radius;
    g.beginPath();
    g.moveTo(JAR.left, JAR.rimY);
    g.lineTo(JAR.left, JAR.bottom - rad);
    g.quadraticCurveTo(JAR.left, JAR.bottom, JAR.left + rad, JAR.bottom);
    g.lineTo(JAR.right - rad, JAR.bottom);
    g.quadraticCurveTo(JAR.right, JAR.bottom, JAR.right, JAR.bottom - rad);
    g.lineTo(JAR.right, JAR.rimY);
  }

  function resizeCanvas() {
    var wrap = document.getElementById('stage-wrap');
    if (!wrap) return;
    var rect = wrap.getBoundingClientRect();
    var availW = Math.max(160, rect.width);
    var availH = Math.max(240, rect.height);
    var s = Math.min(availW / WORLD.W, availH / WORLD.H);
    var cw = Math.max(160, Math.floor(WORLD.W * s));
    var ch = Math.max(288, Math.floor(WORLD.H * s));
    var stage = document.getElementById('stage');
    stage.style.width = cw + 'px';
    stage.style.height = ch + 'px';
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var pw = Math.max(1, Math.round(cw * dpr));
    var ph = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    scale = canvas.width / WORLD.W;
    buildSprites(scale);
    buildBackground();
  }

  function buildBackground() {
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = canvas.width;
    bgCanvas.height = canvas.height;
    var g = bgCanvas.getContext('2d');
    var W = bgCanvas.width;
    var H = bgCanvas.height;
    var lg = g.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, '#0a0a24');
    lg.addColorStop(0.45, '#07071a');
    lg.addColorStop(1, '#05050f');
    g.fillStyle = lg;
    g.fillRect(0, 0, W, H);

    var rg = g.createRadialGradient(W * 0.5, H * 0.02, 0, W * 0.5, H * 0.02, H * 0.55);
    rg.addColorStop(0, 'rgba(99, 102, 241, 0.22)');
    rg.addColorStop(0.5, 'rgba(99, 102, 241, 0.06)');
    rg.addColorStop(1, 'rgba(99, 102, 241, 0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, W, H);

    rg = g.createRadialGradient(W * 0.85, H * 0.95, 0, W * 0.85, H * 0.95, H * 0.45);
    rg.addColorStop(0, 'rgba(236, 72, 153, 0.12)');
    rg.addColorStop(1, 'rgba(236, 72, 153, 0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, W, H);

    var count = Math.round((W * H) / 9000);
    for (var i = 0; i < count; i++) {
      var x = Math.random() * W;
      var y = Math.random() * H;
      var r = Math.random() * 1.5 + 0.4;
      var a = Math.random() * 0.45 + 0.1;
      g.fillStyle = 'rgba(200, 220, 255, ' + a.toFixed(3) + ')';
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    }
  }

  function drawJarInterior(g) {
    g.save();
    jarOpenPath(g);
    var ig = g.createLinearGradient(0, JAR.rimY, 0, JAR.bottom);
    ig.addColorStop(0, 'rgba(129, 140, 248, 0.05)');
    ig.addColorStop(1, 'rgba(34, 211, 238, 0.07)');
    g.fillStyle = ig;
    g.fill();
    g.restore();
  }

  function drawDangerLine(g) {
    var ratio = clamp(game.dangerMax / DANGER_LIMIT, 0, 1);
    var active = game.state === 'playing' && game.dangerMax > 0.05;
    var pulse = 0.5 + 0.5 * Math.sin(game.time * (6 + ratio * 10));
    var r = Math.round(148 + (248 - 148) * ratio);
    var gc = Math.round(163 + (113 - 163) * ratio);
    var b = Math.round(184 + (113 - 184) * ratio);

    g.save();
    g.setLineDash([9, 9]);
    g.lineDashOffset = -game.time * 12;
    g.strokeStyle = 'rgba(' + r + ',' + gc + ',' + b + ',' + (active ? (0.5 + 0.45 * pulse) : 0.35) + ')';
    g.lineWidth = active ? 2.4 + ratio * 1.8 : 2;
    g.beginPath();
    g.moveTo(JAR.left + 4, JAR.dangerY);
    g.lineTo(JAR.right - 4, JAR.dangerY);
    g.stroke();
    g.restore();

    if (active) {
      var zg = g.createLinearGradient(0, JAR.rimY, 0, JAR.dangerY + 44);
      zg.addColorStop(0, 'rgba(248, 113, 113, ' + (0.05 + 0.2 * ratio).toFixed(3) + ')');
      zg.addColorStop(1, 'rgba(248, 113, 113, 0)');
      g.fillStyle = zg;
      g.fillRect(JAR.left, JAR.rimY, JAR.right - JAR.left, JAR.dangerY + 44 - JAR.rimY);
    }
  }

  function drawGuide(g) {
    var tier = game.queue[0];
    var r = TIER_R[tier];
    var ax = clamp(game.aimX, JAR.left + r + 1, JAR.right - r - 1);
    var col = TIER_COLORS[tier];
    g.save();
    g.setLineDash([5, 9]);
    g.lineDashOffset = -game.time * 46;
    var lg = g.createLinearGradient(0, SPAWN_Y + r, 0, JAR.bottom);
    lg.addColorStop(0, rgba(col, 0.55));
    lg.addColorStop(1, rgba(col, 0.05));
    g.strokeStyle = lg;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(ax, SPAWN_Y + r + 6);
    g.lineTo(ax, JAR.bottom - 3);
    g.stroke();
    g.restore();
  }

  function drawOrb(g, o) {
    var sp = sprites[o.tier];
    var sc = 1;
    if (o.spawnAnim < 1) {
      var t = o.spawnAnim;
      var c1 = 1.70158;
      var c3 = c1 + 1;
      var e = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      sc = 0.5 + 0.5 * e;
    }
    if (o.tier === MAX_TIER) sc *= 1 + 0.025 * Math.sin(game.time * 4);
    var size = sp.sizeL * sc;
    g.drawImage(sp.canvas, o.x - size / 2, o.y - size / 2, size, size);
  }

  function drawPreviewOrb(g) {
    var tier = game.queue[0];
    var r = TIER_R[tier];
    var ax = clamp(game.aimX, JAR.left + r + 1, JAR.right - r - 1);
    var bob = Math.sin(game.time * 5) * 2.2;
    var sp = sprites[tier];
    g.save();
    g.globalAlpha = 0.97;
    g.drawImage(sp.canvas, ax - sp.sizeL / 2, SPAWN_Y + bob - sp.sizeL / 2, sp.sizeL, sp.sizeL);
    g.globalAlpha = 1;
    var ay = SPAWN_Y + r + 11 + Math.abs(Math.sin(game.time * 5)) * 4;
    g.fillStyle = rgba(TIER_COLORS[tier], 0.9);
    g.beginPath();
    g.moveTo(ax - 5, ay);
    g.lineTo(ax + 5, ay);
    g.lineTo(ax, ay + 6);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawEffects(g) {
    var i;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (i = 0; i < game.rings.length; i++) {
      var rg = game.rings[i];
      var t = rg.life / rg.maxLife;
      var e = 1 - Math.pow(1 - t, 3);
      var rr = rg.r + (rg.maxR - rg.r) * e;
      g.globalAlpha = Math.max(0, 1 - t) * 0.9;
      g.strokeStyle = rg.color;
      g.lineWidth = rg.width * (1 - t * 0.7);
      g.beginPath();
      g.arc(rg.x, rg.y, rr, 0, TAU);
      g.stroke();
    }
    for (i = 0; i < game.particles.length; i++) {
      var p = game.particles[i];
      var a = 1 - p.life / p.maxLife;
      g.globalAlpha = Math.max(0, a);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, Math.max(0.4, p.size * (0.4 + 0.6 * a)), 0, TAU);
      g.fill();
    }
    g.restore();

    for (i = 0; i < game.texts.length; i++) {
      var ft = game.texts[i];
      var tt = ft.life / ft.maxLife;
      var ta = tt < 0.15 ? tt / 0.15 : 1 - Math.pow((tt - 0.15) / 0.85, 2);
      g.save();
      g.globalAlpha = clamp(ta, 0, 1);
      var sz = ft.size * (1 + 0.25 * Math.min(1, tt * 3));
      g.font = '900 ' + sz + 'px ' + FONT_STACK;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(5,5,20,0.72)';
      g.strokeText(ft.text, ft.x, ft.y);
      g.fillStyle = ft.color;
      g.fillText(ft.text, ft.x, ft.y);
      g.restore();
    }
  }

  function drawJarFrame(g) {
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    jarStrokePath(g);
    g.strokeStyle = 'rgba(99, 102, 241, 0.2)';
    g.lineWidth = 16;
    g.stroke();
    g.strokeStyle = 'rgba(129, 140, 248, 0.5)';
    g.lineWidth = 7;
    g.stroke();
    var lg = g.createLinearGradient(0, JAR.rimY, 0, JAR.bottom);
    lg.addColorStop(0, '#7dd3fc');
    lg.addColorStop(0.45, '#a78bfa');
    lg.addColorStop(1, '#f472b6');
    g.strokeStyle = lg;
    g.lineWidth = 3;
    g.stroke();

    g.fillStyle = 'rgba(125, 211, 252, 0.35)';
    g.beginPath(); g.arc(JAR.left, JAR.rimY, 10, 0, TAU); g.fill();
    g.beginPath(); g.arc(JAR.right, JAR.rimY, 10, 0, TAU); g.fill();
    g.fillStyle = '#e0f2fe';
    g.beginPath(); g.arc(JAR.left, JAR.rimY, 4.5, 0, TAU); g.fill();
    g.beginPath(); g.arc(JAR.right, JAR.rimY, 4.5, 0, TAU); g.fill();
    g.restore();
  }

  function drawHUD(g) {
    g.save();
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';

    g.font = '800 11px ' + FONT_STACK;
    g.fillStyle = 'rgba(148, 163, 184, 0.9)';
    g.fillText('SCORE', 26, 24);

    g.font = '900 31px ' + FONT_STACK;
    var scoreTxt = formatNum(Math.round(game.scoreShown));
    g.fillStyle = 'rgba(99, 102, 241, 0.55)';
    g.fillText(scoreTxt, 26.5, 56.5);
    g.fillText(scoreTxt, 23.5, 53.5);
    g.fillStyle = '#ffffff';
    g.fillText(scoreTxt, 25, 55);

    g.font = '700 11px ' + FONT_STACK;
    g.fillStyle = 'rgba(148, 163, 184, 0.85)';
    g.fillText('BEST ' + formatNum(game.best), 26, 73);

    // NEXT preview
    g.textAlign = 'center';
    g.font = '800 10px ' + FONT_STACK;
    g.fillStyle = 'rgba(148, 163, 184, 0.9)';
    g.fillText('NEXT', 348, 20);
    if (game.queue.length > 1) {
      var nt = game.queue[1];
      var sp = sprites[nt];
      var factor = Math.min(0.9, 21 / TIER_R[nt]);
      var sz = sp.sizeL * factor;
      g.save();
      g.globalAlpha = 0.96;
      g.drawImage(sp.canvas, 348 - sz / 2, 48 - sz / 2, sz, sz);
      g.restore();
    }

    // COMBO badge
    if (game.state === 'playing' && game.combo >= 2 && game.comboTimer > 0) {
      var cs = 1 + 0.06 * Math.sin(game.time * 18);
      g.save();
      g.translate(200, 34);
      g.scale(cs, cs);
      g.textAlign = 'center';
      g.font = '900 19px ' + FONT_STACK;
      g.fillStyle = 'rgba(251, 191, 36, 0.55)';
      g.fillText('COMBO x' + game.combo, 1.5, 1.5);
      g.fillText('COMBO x' + game.combo, -1.5, -1.5);
      g.fillStyle = '#fde047';
      g.fillText('COMBO x' + game.combo, 0, 0);
      var w = 64;
      var p = clamp(game.comboTimer / COMBO_WINDOW, 0, 1);
      g.fillStyle = 'rgba(255,255,255,0.14)';
      g.fillRect(-w / 2, 8, w, 3);
      g.fillStyle = '#fde047';
      g.fillRect(-w / 2, 8, w * p, 3);
      g.restore();
    }

    // DANGER warning
    if (game.state === 'playing' && game.dangerMax > 0.12) {
      var blink = 0.55 + 0.45 * Math.sin(game.time * 16);
      g.save();
      g.textAlign = 'center';
      g.font = '900 15px ' + FONT_STACK;
      g.fillStyle = 'rgba(239, 68, 68, ' + (blink * 0.6).toFixed(3) + ')';
      g.fillText('⚠ DANGER', 201.5, 73.5);
      g.fillText('⚠ DANGER', 198.5, 70.5);
      g.fillStyle = 'rgba(248, 113, 113, ' + blink.toFixed(3) + ')';
      g.fillText('⚠ DANGER', 200, 72);
      g.restore();
    }

    g.restore();
  }

  function render() {
    if (!canvas.width || !canvas.height) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0);
    else {
      ctx.fillStyle = '#070718';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    var shx = 0, shy = 0;
    if (game.shake > 0.05) {
      shx = (Math.random() * 2 - 1) * game.shake;
      shy = (Math.random() * 2 - 1) * game.shake;
    }
    ctx.setTransform(scale, 0, 0, scale, shx * scale, shy * scale);

    drawJarInterior(ctx);
    drawDangerLine(ctx);

    ctx.save();
    jarOpenPath(ctx);
    ctx.clip();
    if (game.state === 'playing' && game.dropCooldown <= 0) drawGuide(ctx);
    for (var i = 0; i < game.orbs.length; i++) {
      if (game.orbs[i].alive) drawOrb(ctx, game.orbs[i]);
    }
    ctx.restore();

    drawEffects(ctx);

    if (game.state === 'playing') {
      ctx.save();
      jarOpenPath(ctx);
      ctx.clip();
      if (game.dropCooldown <= 0) drawPreviewOrb(ctx);
      ctx.restore();
    }

    drawJarFrame(ctx);

    if (game.flash > 0.01) {
      ctx.fillStyle = 'rgba(255,255,255,' + (game.flash * 0.5).toFixed(3) + ')';
      ctx.fillRect(-40, -40, WORLD.W + 80, WORLD.H + 80);
    }

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (game.state === 'playing' || game.state === 'paused' || game.state === 'over') {
      drawHUD(ctx);
    }
  }

  // ---------------- Main loop ----------------
  var lastTs = 0;
  var acc = 0;
  var rafId = 0;

  function frame(ts) {
    rafId = window.requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (dt < 0) dt = 0;
    if (dt > 0.05) dt = 0.05;

    if (game.state === 'playing') {
      acc += dt;
      var steps = 0;
      while (acc >= FIXED_DT && steps < MAX_STEPS) {
        game.time += FIXED_DT;
        if (game.dropCooldown > 0) game.dropCooldown = Math.max(0, game.dropCooldown - FIXED_DT);
        stepPhysics(FIXED_DT, false);
        updateDanger(FIXED_DT);
        acc -= FIXED_DT;
        steps++;
        if (game.state !== 'playing') break;
      }
      if (steps >= MAX_STEPS) acc = 0;
      if (game.comboTimer > 0) {
        game.comboTimer -= dt;
        if (game.comboTimer <= 0) {
          game.comboTimer = 0;
          game.combo = 0;
        }
      }
      updateEffects(dt);
    } else if (game.state === 'ready') {
      acc += dt;
      var rsteps = 0;
      while (acc >= FIXED_DT && rsteps < MAX_STEPS) {
        game.time += FIXED_DT;
        stepPhysics(FIXED_DT, true);
        acc -= FIXED_DT;
        rsteps++;
      }
      if (rsteps >= MAX_STEPS) acc = 0;
      updateEffects(dt);
    } else if (game.state === 'over') {
      updateEffects(dt);
    }
    // paused: 모든 시뮬레이션 정지 (정적 렌더 유지)

    render();
  }

  // ---------------- Input ----------------
  var activePointer = null;

  function setAimFromClientX(clientX) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    var wx = (clientX - rect.left) / rect.width * WORLD.W;
    game.aimX = clamp(wx, JAR.left, JAR.right);
  }

  canvas.addEventListener('pointerdown', function (ev) {
    if (game.state !== 'playing') return;
    ev.preventDefault();
    sfx.unlock();
    if (activePointer !== null) return;
    activePointer = ev.pointerId;
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    setAimFromClientX(ev.clientX);
  }, { passive: false });

  canvas.addEventListener('pointermove', function (ev) {
    if (game.state !== 'playing') return;
    if (ev.pointerType === 'mouse') {
      setAimFromClientX(ev.clientX);
      return;
    }
    if (ev.pointerId !== activePointer) return;
    setAimFromClientX(ev.clientX);
  }, { passive: true });

  canvas.addEventListener('pointerup', function (ev) {
    if (ev.pointerId !== activePointer) return;
    activePointer = null;
    if (game.state !== 'playing') return;
    ev.preventDefault();
    setAimFromClientX(ev.clientX);
    tryDrop();
  }, { passive: false });

  canvas.addEventListener('pointercancel', function (ev) {
    if (ev.pointerId === activePointer) activePointer = null;
  });

  canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

  window.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return; // 브라우저 단축키(Ctrl+M 등)는 건드리지 않음
    if (helpOpen) {
      if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        closeHelp();
      }
      return;
    }
    var k = ev.key;
    if (game.state === 'playing') {
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
        game.aimX = clamp(game.aimX - 22, JAR.left, JAR.right);
        ev.preventDefault();
      } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
        game.aimX = clamp(game.aimX + 22, JAR.left, JAR.right);
        ev.preventDefault();
      } else if (k === 'ArrowDown' || k === ' ' || k === 's' || k === 'S') {
        ev.preventDefault();
        tryDrop();
      } else if (k === 'p' || k === 'P' || k === 'Escape') {
        ev.preventDefault();
        pauseGame();
      } else if (k === 'm' || k === 'M') {
        toggleSound();
      }
    } else if (game.state === 'ready') {
      if (k === ' ' || k === 'Enter') {
        ev.preventDefault();
        sfx.unlock();
        startGame();
      }
    } else if (game.state === 'paused') {
      if (k === ' ' || k === 'Enter' || k === 'p' || k === 'P' || k === 'Escape') {
        ev.preventDefault();
        resumeGame();
      }
    } else if (game.state === 'over') {
      if (k === ' ' || k === 'Enter') {
        ev.preventDefault();
        startGame();
      }
    }
  });

  document.addEventListener('visibilitychange', function () {
    lastTs = 0;
    if (document.hidden && game.state === 'playing') {
      pauseGame();
    }
  });

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', function () {
    window.setTimeout(resizeCanvas, 180);
  });

  // ---------------- UI bindings ----------------
  function bindUI() {
    var btnStart = document.getElementById('btn-start');
    var btnRetry = document.getElementById('btn-retry');
    var btnResume = document.getElementById('btn-resume');
    var btnPauseRestart = document.getElementById('btn-pause-restart');
    var btnShare = document.getElementById('btn-share');
    var btnRevive = document.getElementById('btn-revive');
    var btnSound = document.getElementById('btn-sound');
    var btnHelp = document.getElementById('btn-help');
    var btnHelpClose = document.getElementById('btn-help-close');
    var modal = document.getElementById('help-modal');

    if (btnStart) btnStart.addEventListener('click', function () { sfx.unlock(); sfx.click(); startGame(); });
    if (btnRetry) btnRetry.addEventListener('click', function () { sfx.unlock(); sfx.click(); startGame(); });
    if (btnResume) btnResume.addEventListener('click', function () { sfx.click(); resumeGame(); });
    if (btnPauseRestart) btnPauseRestart.addEventListener('click', function () { sfx.unlock(); sfx.click(); startGame(); });
    if (btnShare) btnShare.addEventListener('click', shareResult);
    if (btnRevive) btnRevive.addEventListener('click', onReviveClick);
    if (btnSound) btnSound.addEventListener('click', function (e) { toggleSound(); if (e.currentTarget && e.currentTarget.blur) e.currentTarget.blur(); });
    if (btnHelp) btnHelp.addEventListener('click', function (e) { sfx.click(); openHelp(); if (e.currentTarget && e.currentTarget.blur) e.currentTarget.blur(); });
    if (btnHelpClose) btnHelpClose.addEventListener('click', function () { sfx.click(); closeHelp(); });
    if (modal) {
      modal.addEventListener('click', function (ev) {
        if (ev.target === modal) closeHelp();
      });
    }
  }

  // ---------------- Init ----------------
  function init() {
    updateSoundBtn();
    bindUI();
    enterReady();
    resizeCanvas();
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { resizeCanvas(); });
      ro.observe(document.getElementById('stage-wrap'));
    }
    window.requestAnimationFrame(frame);
  }

  // QA/디버그용 읽기 전용 상태 (게임 조작에는 관여하지 않음)
  window.NeonOrb = {
    getState: function () {
      var alive = 0;
      var topY = Infinity;
      for (var i = 0; i < game.orbs.length; i++) {
        if (game.orbs[i].alive) {
          alive++;
          var top = game.orbs[i].y - game.orbs[i].r;
          if (top < topY) topY = top;
        }
      }
      return {
        state: game.state,
        score: game.score,
        best: game.best,
        combo: game.combo,
        maxCombo: game.maxCombo,
        merges: game.merges,
        maxTier: game.maxTier,
        orbCount: alive,
        highestTop: alive ? Math.round(topY) : null,
        reviveUsed: game.reviveUsed,
        muted: sfx.isMuted(),
        aimX: Math.round(game.aimX),
        dangerMax: Math.round(game.dangerMax * 100) / 100,
        dropCooldown: Math.round(game.dropCooldown * 100) / 100,
        queue: game.queue.slice()
      };
    },
    // QA/검증용: 지정 위치에 오브를 배치합니다. (UI에 노출되지 않으며 점수에 관여하지 않음)
    qaPlaceOrb: function (tier, x, y) {
      if (game.state !== 'playing') return false;
      var t = clamp(tier | 0, 0, MAX_TIER);
      var ox = clamp(Number(x) || WORLD.W / 2, JAR.left + TIER_R[t], JAR.right - TIER_R[t]);
      var oy = clamp(Number(y) || SPAWN_Y, -200, JAR.bottom - TIER_R[t]);
      var orb = makeOrb(t, ox, oy, 0, 0);
      orb.spawnAnim = 1;
      game.orbs.push(orb);
      return true;
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

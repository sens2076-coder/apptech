// 경성 독립투사 3D — 절차적 PBR CanvasTextures
// (albedo + bump + roughness + emissive + VFX 스프라이트 + 환경맵). 외부 이미지 파일 없음.

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function rr(g, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.lineTo(x + w - rad, y); g.arcTo(x + w, y, x + w, y + rad, rad);
  g.lineTo(x + w, y + h - rad); g.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  g.lineTo(x + rad, y + h); g.arcTo(x, y + h, x, y + h - rad, rad);
  g.lineTo(x, y + rad); g.arcTo(x, y, x + rad, y, rad);
  g.closePath();
}

export function createTextures(THREE) {
  const rnd = mulberry32(1928);
  const T = {};
  const mk = function (w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h || w;
    return c;
  };
  const finish = function (c, opts) {
    opts = opts || {};
    const t = new THREE.CanvasTexture(c);
    if (opts.srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (opts.repeat !== false) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };

  // ───────────── 1. 젖은 조약돌 (종로·거리) ─────────────
  {
    const c = mk(512), g = c.getContext('2d');
    const bc = mk(512), bg = bc.getContext('2d');
    const rc = mk(512), rg = rc.getContext('2d');
    g.fillStyle = '#0d1119'; g.fillRect(0, 0, 512, 512);
    bg.fillStyle = '#000'; bg.fillRect(0, 0, 512, 512);
    rg.fillStyle = '#c8c8c8'; rg.fillRect(0, 0, 512, 512);
    const cols = 7, rows = 7, cw = 512 / cols, ch = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        for (let wy = -1; wy <= 1; wy++) {
          for (let wx = -1; wx <= 1; wx++) {
            const ox = (r % 2) * cw * 0.5 + (rnd() - 0.5) * 8;
            const x = col * cw + ox + (rnd() - 0.5) * 6 + wx * 512;
            const y = r * ch + (rnd() - 0.5) * 6 + wy * 512;
            if (x < -cw || x > 512 + cw || y < -ch || y > 512 + ch) continue;
            const w = cw - 9 - rnd() * 5, h = ch - 9 - rnd() * 5;
            const lum = 22 + rnd() * 15;
            const hue = 208 + rnd() * 18;
            rr(g, x + 4, y + 4, w, h, 15);
            g.fillStyle = 'hsl(' + hue + ',13%,' + lum + '%)'; g.fill();
            rr(g, x + 9, y + 7, w - 12, 7, 4);
            g.fillStyle = 'hsla(210,32%,' + Math.round(lum + 24) + '%,0.34)'; g.fill();
            g.strokeStyle = 'rgba(3,5,9,0.9)'; g.lineWidth = 3;
            rr(g, x + 4, y + 4, w, h, 15); g.stroke();
            rr(bg, x + 5, y + 5, w - 2, h - 2, 15);
            const bv = 150 + Math.floor(rnd() * 80);
            bg.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')'; bg.fill();
          }
        }
      }
    }
    // 젖은 웅덩이 (어둡고 매끈)
    for (let i = 0; i < 16; i++) {
      const px = rnd() * 512, py = rnd() * 512, pr = 34 + rnd() * 80;
      const grd = g.createRadialGradient(px, py, 0, px, py, pr);
      grd.addColorStop(0, 'rgba(5,9,16,0.62)'); grd.addColorStop(0.65, 'rgba(8,12,20,0.34)'); grd.addColorStop(1, 'rgba(8,12,20,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill();
      const rg2 = rg.createRadialGradient(px, py, 0, px, py, pr);
      rg2.addColorStop(0, 'rgba(14,14,14,0.96)'); rg2.addColorStop(0.7, 'rgba(24,24,24,0.82)'); rg2.addColorStop(1, 'rgba(30,30,30,0)');
      rg.fillStyle = rg2; rg.beginPath(); rg.arc(px, py, pr, 0, 7); rg.fill();
    }
    T.cobble = finish(c, { srgb: true });
    T.cobbleBump = finish(bc);
    T.cobbleRough = finish(rc);
  }

  // ───────────── 2. 젖은 아스팔트 ─────────────
  {
    const c = mk(256), g = c.getContext('2d');
    const bc = mk(256), bg = bc.getContext('2d');
    const rc = mk(256), rg = rc.getContext('2d');
    g.fillStyle = '#11151d'; g.fillRect(0, 0, 256, 256);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, 256, 256);
    rg.fillStyle = '#b4b4b4'; rg.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
      const x = rnd() * 256, y = rnd() * 256, v = rnd();
      g.fillStyle = v > 0.5 ? 'rgba(120,135,160,0.10)' : 'rgba(0,0,0,0.30)';
      g.fillRect(x, y, 1.6, 1.6);
      bg.fillStyle = v > 0.5 ? 'rgba(210,210,210,0.16)' : 'rgba(20,20,20,0.24)';
      bg.fillRect(x, y, 2, 2);
    }
    for (let i = 0; i < 8; i++) {
      const px = rnd() * 256, py = rnd() * 256, pr = 24 + rnd() * 46;
      const grd = g.createRadialGradient(px, py, 0, px, py, pr);
      grd.addColorStop(0, 'rgba(6,9,14,0.5)'); grd.addColorStop(1, 'rgba(6,9,14,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill();
      const rg2 = rg.createRadialGradient(px, py, 0, px, py, pr);
      rg2.addColorStop(0, 'rgba(16,16,16,0.95)'); rg2.addColorStop(1, 'rgba(24,24,24,0)');
      rg.fillStyle = rg2; rg.beginPath(); rg.arc(px, py, pr, 0, 7); rg.fill();
    }
    T.asphalt = finish(c, { srgb: true });
    T.asphaltBump = finish(bc);
    T.asphaltRough = finish(rc);
  }

  // ───────────── 3. 광장·마당 석재 타일 ─────────────
  {
    const c = mk(512), g = c.getContext('2d');
    const bc = mk(512), bg = bc.getContext('2d');
    const rc = mk(512), rg = rc.getContext('2d');
    g.fillStyle = '#0c0f16'; g.fillRect(0, 0, 512, 512);
    bg.fillStyle = '#000'; bg.fillRect(0, 0, 512, 512);
    rg.fillStyle = '#c2c2c2'; rg.fillRect(0, 0, 512, 512);
    const n = 4, s = 512 / n;
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) {
      const x = col * s, y = r * s;
      const lum = 25 + rnd() * 10;
      g.fillStyle = 'hsl(' + (212 + rnd() * 14) + ',10%,' + lum + '%)';
      g.fillRect(x + 4, y + 4, s - 8, s - 8);
      g.fillStyle = 'hsla(210,26%,' + Math.round(lum + 18) + '%,0.28)';
      g.fillRect(x + 8, y + 6, s - 16, 5);
      g.fillStyle = 'rgba(2,4,8,0.5)';
      g.fillRect(x + 8, y + s - 15, s - 16, 6);
      // 미세 균열
      if (rnd() > 0.55) {
        g.strokeStyle = 'rgba(6,8,12,0.55)'; g.lineWidth = 1.4;
        g.beginPath();
        let cx = x + 20 + rnd() * 60, cy = y + 20 + rnd() * 40;
        g.moveTo(cx, cy);
        for (let k = 0; k < 4; k++) { cx += (rnd() - 0.5) * 50; cy += 12 + rnd() * 18; g.lineTo(cx, cy); }
        g.stroke();
      }
      bg.fillStyle = 'rgb(190,190,190)'; bg.fillRect(x + 8, y + 8, s - 16, s - 16);
      bg.strokeStyle = '#000'; bg.lineWidth = 6; bg.strokeRect(x + 4, y + 4, s - 8, s - 8);
    }
    for (let i = 0; i < 9; i++) {
      const px = rnd() * 512, py = rnd() * 512, pr = 46 + rnd() * 80;
      const grd = g.createRadialGradient(px, py, 0, px, py, pr);
      grd.addColorStop(0, 'rgba(5,8,14,0.42)'); grd.addColorStop(1, 'rgba(5,8,14,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill();
      const rg2 = rg.createRadialGradient(px, py, 0, px, py, pr);
      rg2.addColorStop(0, 'rgba(30,30,30,0.9)'); rg2.addColorStop(1, 'rgba(30,30,30,0)');
      rg.fillStyle = rg2; rg.beginPath(); rg.arc(px, py, pr, 0, 7); rg.fill();
    }
    T.plaza = finish(c, { srgb: true });
    T.plazaBump = finish(bc);
    T.plazaRough = finish(rc);
  }

  // ───────────── 4. 공원 흙·이끼 ─────────────
  {
    const c = mk(256), g = c.getContext('2d');
    g.fillStyle = '#101a16'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const x = rnd() * 256, y = rnd() * 256, r = 2 + rnd() * 9;
      g.fillStyle = rnd() > 0.5 ? 'rgba(24,48,34,0.5)' : 'rgba(20,16,12,0.5)';
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    T.grass = finish(c, { srgb: true });
  }

  // ───────────── 5. 기와지붕 (giwa) ─────────────
  {
    const c = mk(256), g = c.getContext('2d');
    const bc = mk(256), bg = bc.getContext('2d');
    g.fillStyle = '#0d1118'; g.fillRect(0, 0, 256, 256);
    bg.fillStyle = '#000'; bg.fillRect(0, 0, 256, 256);
    const cols = 8, cw = 256 / cols, rows = 4, rh = 256 / rows;
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        const grd = g.createLinearGradient(x, 0, x + cw, 0);
        const l = 20 + rnd() * 8;
        grd.addColorStop(0, 'hsl(215,16%,' + Math.round(l - 6) + '%)');
        grd.addColorStop(0.42, 'hsl(212,18%,' + Math.round(l + 16) + '%)');
        grd.addColorStop(0.72, 'hsl(214,16%,' + Math.round(l + 2) + '%)');
        grd.addColorStop(1, 'hsl(218,18%,' + Math.round(l - 8) + '%)');
        g.fillStyle = grd; g.fillRect(x, y, cw, rh);
        // 이음매
        g.fillStyle = 'rgba(320,350,380,0.35)';
        g.fillStyle = 'rgba(3,5,8,0.75)';
        g.fillRect(x, y, 2.5, rh);
        g.fillStyle = 'rgba(3,5,8,0.6)';
        g.fillRect(x, y + rh - 3, cw, 3);
        g.fillStyle = 'rgba(160,180,210,0.14)';
        g.fillRect(x + 3, y + 2, cw - 6, 3);
        // 수막새 (둥근 기와 끝)
        const cy = y + rh - 12;
        g.beginPath(); g.arc(x + cw / 2, cy, cw * 0.34, 0, 7);
        g.fillStyle = 'hsl(214,18%,' + Math.round(l + 12) + '%)'; g.fill();
        g.strokeStyle = 'rgba(3,5,8,0.8)'; g.lineWidth = 2; g.stroke();
        g.beginPath(); g.arc(x + cw / 2, cy, cw * 0.14, 0, 7);
        g.fillStyle = 'rgba(3,5,8,0.55)'; g.fill();
        // bump
        const bgd = bg.createLinearGradient(x, 0, x + cw, 0);
        bgd.addColorStop(0, 'rgb(20,20,20)'); bgd.addColorStop(0.42, 'rgb(235,235,235)'); bgd.addColorStop(0.72, 'rgb(150,150,150)'); bgd.addColorStop(1, 'rgb(20,20,20)');
        bg.fillStyle = bgd; bg.fillRect(x, y, cw, rh);
        bg.fillStyle = 'rgb(0,0,0)'; bg.fillRect(x, y + rh - 4, cw, 4);
      }
    }
    T.giwa = finish(c, { srgb: true });
    T.giwaBump = finish(bc);
  }

  // ───────────── 6. 목재 (담장·상자·기둥) ─────────────
  {
    const c = mk(256), g = c.getContext('2d');
    const bc = mk(256), bg = bc.getContext('2d');
    g.fillStyle = '#2b1d12'; g.fillRect(0, 0, 256, 256);
    bg.fillStyle = '#222'; bg.fillRect(0, 0, 256, 256);
    const ph = 42;
    for (let r = 0; r < 7; r++) {
      const y = r * ph;
      const l = 20 + rnd() * 9;
      g.fillStyle = 'hsl(' + (26 + rnd() * 8) + ',36%,' + l + '%)';
      g.fillRect(0, y + 2, 256, ph - 4);
      for (let k = 0; k < 12; k++) {
        g.strokeStyle = rnd() > 0.5 ? 'rgba(16,10,5,0.4)' : 'rgba(110,80,50,0.18)';
        g.lineWidth = 1 + rnd();
        g.beginPath();
        const gy = y + 6 + rnd() * (ph - 12);
        g.moveTo(0, gy);
        for (let x = 0; x <= 256; x += 32) g.lineTo(x, gy + Math.sin(x * 0.05 + k) * 2.2);
        g.stroke();
      }
      g.fillStyle = 'rgba(4,3,2,0.85)'; g.fillRect(0, y, 256, 3);
      bg.fillStyle = 'rgb(' + (150 + Math.floor(rnd() * 80)) + ',150,150)'; bg.fillRect(0, y + 3, 256, ph - 6);
      bg.fillStyle = '#000'; bg.fillRect(0, y, 256, 3);
      // 못
      g.fillStyle = 'rgba(20,18,16,0.9)';
      g.beginPath(); g.arc(14, y + ph / 2, 2.4, 0, 7); g.fill();
      g.beginPath(); g.arc(242, y + ph / 2, 2.4, 0, 7); g.fill();
    }
    T.wood = finish(c, { srgb: true });
    T.woodBump = finish(bc);
  }

  // ───────────── 7. 한옥 벽 (회벽 + 목재 창살) ─────────────
  {
    const c = mk(256), g = c.getContext('2d');
    const ec = mk(256), eg = ec.getContext('2d');
    g.fillStyle = '#6f6a5c'; g.fillRect(0, 0, 256, 256);
    eg.fillStyle = '#000'; eg.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(40,36,30,0.14)' : 'rgba(150,140,120,0.10)';
      g.fillRect(rnd() * 256, rnd() * 256, 3 + rnd() * 14, 2 + rnd() * 8);
    }
    // 창살 종이문
    g.fillStyle = '#b59d6e'; g.fillRect(58, 62, 140, 132);
    eg.fillStyle = '#7a5226'; eg.fillRect(58, 62, 140, 132);
    g.fillStyle = '#241a11'; eg.fillStyle = '#000';
    for (let x = 58; x <= 198; x += 20) { g.fillRect(x - 2, 62, 4, 132); eg.fillRect(x - 2, 62, 4, 132); }
    for (let y = 62; y <= 194; y += 22) { g.fillRect(58, y - 2, 140, 4); eg.fillRect(58, y - 2, 140, 4); }
    // 목골조
    g.fillStyle = '#2a1d12'; eg.fillStyle = '#000';
    g.fillRect(0, 0, 256, 22); g.fillRect(0, 232, 256, 24); g.fillRect(0, 0, 22, 256); g.fillRect(234, 0, 22, 256);
    g.fillRect(40, 22, 10, 210); g.fillRect(206, 22, 10, 210);
    // 창문 주위 테두리
    g.strokeStyle = '#2a1d12'; g.lineWidth = 8; g.strokeRect(58, 62, 140, 132);
    T.hanokWall = finish(c, { srgb: true });
    T.hanokWallEmi = finish(ec, { srgb: true });
  }

  // ───────────── 8. 식민지풍 벽돌 파사드 (+ 불 켜진 창 변형) ─────────────
  {
    const drawBrick = function (litSecond) {
      const c = mk(512), g = c.getContext('2d');
      const ec = mk(512), eg = ec.getContext('2d');
      g.fillStyle = '#1a110d'; g.fillRect(0, 0, 512, 512);
      eg.fillStyle = '#000'; eg.fillRect(0, 0, 512, 512);
      const bh = 16, bw = 44;
      for (let r = 0; r < 30; r++) {
        for (let x = (r % 2 ? -bw / 2 : 0); x < 512; x += bw) {
          const l = 17 + rnd() * 12;
          g.fillStyle = 'hsl(' + (9 + rnd() * 10) + ',' + (26 + rnd() * 16) + '%,' + l + '%)';
          g.fillRect(x + 1, r * bh + 1, bw - 2, bh - 2);
        }
      }
      // 하부 석재 기단
      g.fillStyle = '#30333b'; g.fillRect(0, 440, 512, 72);
      g.fillStyle = 'rgba(0,0,0,0.55)';
      for (let x = 0; x < 512; x += 86) g.fillRect(x, 440, 3, 72);
      g.fillStyle = 'rgba(140,150,170,0.16)'; g.fillRect(0, 440, 512, 4);
      // 창문 2개
      const wins = [[74, 108, 100, 168], [338, 108, 100, 168]];
      wins.forEach(function (w, idx) {
        const x = w[0], y = w[1], ww = w[2], wh = w[3];
        // 창틀 (석재)
        g.fillStyle = '#3a3c44'; g.fillRect(x - 12, y - 14, ww + 24, wh + 30);
        g.fillStyle = '#25262b'; g.fillRect(x - 6, y - 8, ww + 12, wh + 18);
        const lit = litSecond && idx === 1;
        if (lit) {
          const lg = g.createLinearGradient(0, y, 0, y + wh);
          lg.addColorStop(0, '#d9a558'); lg.addColorStop(1, '#8a5a24');
          g.fillStyle = lg; g.fillRect(x, y, ww, wh);
          const eg2 = eg.createLinearGradient(0, y, 0, y + wh);
          eg2.addColorStop(0, '#ffcf86'); eg2.addColorStop(1, '#b06a28');
          eg.fillStyle = eg2; eg.fillRect(x, y, ww, wh);
        } else {
          const dg = g.createLinearGradient(x, y, x + ww, y + wh);
          dg.addColorStop(0, '#16202f'); dg.addColorStop(0.5, '#0a111c'); dg.addColorStop(1, '#1a2638');
          g.fillStyle = dg; g.fillRect(x, y, ww, wh);
          g.fillStyle = 'rgba(150,180,220,0.10)';
          g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 36, y); g.lineTo(x + 12, y + wh); g.lineTo(x, y + wh); g.closePath(); g.fill();
        }
        // 창살
        g.fillStyle = lit ? '#3a2210' : '#0c0f16'; eg.fillStyle = '#000';
        g.fillRect(x + ww / 2 - 3, y, 6, wh);
        g.fillRect(x, y + Math.floor(wh / 3) - 3, ww, 6);
        g.fillRect(x, y + Math.floor(wh * 2 / 3) - 3, ww, 6);
        // 처마 돌출
        g.fillStyle = '#4a4d57'; g.fillRect(x - 16, y - 20, ww + 32, 8);
      });
      // 상단 코니스
      g.fillStyle = '#3d3f48'; g.fillRect(0, 0, 512, 20);
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 20, 512, 6);
      return { c: c, ec: ec };
    };
    const A = drawBrick(false);
    T.brickA = finish(A.c, { srgb: true }); T.brickAEmi = finish(A.ec, { srgb: true });
    const B = drawBrick(true);
    T.brickB = finish(B.c, { srgb: true }); T.brickBEmi = finish(B.ec, { srgb: true });
  }

  // ───────────── 9. 석조 파사드 (관청·은행·역) ─────────────
  {
    const drawStone = function (litSecond) {
      const c = mk(512), g = c.getContext('2d');
      const ec = mk(512), eg = ec.getContext('2d');
      g.fillStyle = '#191b21'; g.fillRect(0, 0, 512, 512);
      eg.fillStyle = '#000'; eg.fillRect(0, 0, 512, 512);
      const bh = 64, bw = 128;
      for (let r = 0; r < 8; r++) {
        for (let x = (r % 2 ? -bw / 2 : 0); x < 512; x += bw) {
          const l = 24 + rnd() * 9;
          g.fillStyle = 'hsl(' + (214 + rnd() * 14) + ',8%,' + l + '%)';
          g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
          g.fillStyle = 'rgba(160,175,200,0.10)'; g.fillRect(x + 5, r * bh + 4, bw - 10, 5);
          g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x + 5, r * bh + bh - 9, bw - 10, 5);
        }
      }
      const wins = [[62, 92, 112, 196], [338, 92, 112, 196]];
      wins.forEach(function (w, idx) {
        const x = w[0], y = w[1], ww = w[2], wh = w[3];
        g.fillStyle = '#454852'; g.fillRect(x - 16, y - 26, ww + 32, wh + 44);
        // 아치 상단
        g.beginPath(); g.arc(x + ww / 2, y - 8, ww / 2 + 16, Math.PI, 0); g.fill();
        g.fillStyle = '#2b2d34'; g.fillRect(x - 8, y - 10, ww + 16, wh + 22);
        const lit = litSecond && idx === 1;
        if (lit) {
          const lg = g.createLinearGradient(0, y, 0, y + wh);
          lg.addColorStop(0, '#e0ad62'); lg.addColorStop(1, '#8f5f28');
          g.fillStyle = lg; g.fillRect(x, y, ww, wh);
          const eg2 = eg.createLinearGradient(0, y, 0, y + wh);
          eg2.addColorStop(0, '#ffd38c'); eg2.addColorStop(1, '#b5702c');
          eg.fillStyle = eg2; eg.fillRect(x, y, ww, wh);
        } else {
          const dg = g.createLinearGradient(x, y, x + ww, y + wh);
          dg.addColorStop(0, '#141e2e'); dg.addColorStop(0.5, '#0a101a'); dg.addColorStop(1, '#182436');
          g.fillStyle = dg; g.fillRect(x, y, ww, wh);
        }
        g.fillStyle = lit ? '#3a2210' : '#0b0e15'; eg.fillStyle = '#000';
        g.fillRect(x + ww / 2 - 3, y, 6, wh);
        for (let k = 1; k < 4; k++) g.fillRect(x, y + Math.floor(wh * k / 4) - 3, ww, 6), eg.fillRect(x, y + Math.floor(wh * k / 4) - 3, ww, 6);
        g.fillStyle = '#4c4f5a'; g.fillRect(x - 20, y + wh + 22, ww + 40, 10);
      });
      g.fillStyle = '#484b55'; g.fillRect(0, 0, 512, 22);
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 22, 512, 7);
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, 490, 512, 22);
      return { c: c, ec: ec };
    };
    const A = drawStone(false);
    T.stoneA = finish(A.c, { srgb: true });
    T.stoneB = finish(drawStone(true).c, { srgb: true });
    T.stoneBEmi = finish(drawStone(true).ec, { srgb: true });
  }

  // ───────────── 10. VFX · 스프라이트 ─────────────
  {
    // halo (가로등 후광)
    const h = mk(128), hg = h.getContext('2d');
    const gr = hg.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,225,170,0.95)'); gr.addColorStop(0.25, 'rgba(255,190,110,0.5)');
    gr.addColorStop(0.6, 'rgba(255,160,80,0.16)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
    hg.fillStyle = gr; hg.fillRect(0, 0, 128, 128);
    T.halo = finish(h, { repeat: false, srgb: true });

    // 연막 퍼프
    const p = mk(128), pg = p.getContext('2d');
    for (let i = 0; i < 9; i++) {
      const px = 34 + rnd() * 60, py = 34 + rnd() * 60, pr = 22 + rnd() * 26;
      const g2 = pg.createRadialGradient(px, py, 0, px, py, pr);
      g2.addColorStop(0, 'rgba(226,232,244,0.5)'); g2.addColorStop(0.6, 'rgba(190,200,220,0.24)'); g2.addColorStop(1, 'rgba(170,180,200,0)');
      pg.fillStyle = g2; pg.beginPath(); pg.arc(px, py, pr, 0, 7); pg.fill();
    }
    T.puff = finish(p, { repeat: false, srgb: true });

    // 불꽃
    const f = mk(64), fg = f.getContext('2d');
    const fgr = fg.createRadialGradient(32, 36, 0, 32, 32, 32);
    fgr.addColorStop(0, 'rgba(255,250,220,1)'); fgr.addColorStop(0.3, 'rgba(255,196,96,0.95)');
    fgr.addColorStop(0.65, 'rgba(255,120,40,0.5)'); fgr.addColorStop(1, 'rgba(255,90,20,0)');
    fg.fillStyle = fgr; fg.fillRect(0, 0, 64, 64);
    T.flame = finish(f, { repeat: false, srgb: true });

    // 머즐 플래시
    const m = mk(64), mg = m.getContext('2d');
    const mgr = mg.createRadialGradient(32, 32, 0, 32, 32, 32);
    mgr.addColorStop(0, 'rgba(255,255,240,1)'); mgr.addColorStop(0.3, 'rgba(255,220,150,0.9)');
    mgr.addColorStop(0.7, 'rgba(255,160,70,0.35)'); mgr.addColorStop(1, 'rgba(255,120,40,0)');
    mg.fillStyle = mgr; mg.fillRect(0, 0, 64, 64);
    mg.fillStyle = 'rgba(255,240,200,0.95)';
    mg.beginPath(); mg.moveTo(32, 24); mg.lineTo(64, 32); mg.lineTo(32, 40); mg.lineTo(0, 32); mg.closePath(); mg.fill();
    T.muzzle = finish(m, { repeat: false, srgb: true });

    // 금빛 베기 크레센트 (부채꼴 초승달 + 잔광)
    {
      const sc = mk(256), sg = sc.getContext('2d');
      sg.clearRect(0, 0, 256, 256);
      // 바깥 잔광
      const cx = 128, cy = 128;
      sg.save();
      sg.translate(cx, cy);
      // 부채꼴 초승달: 중심에서 위쪽(-Y) 방향으로 열린 호
      const drawArc = function (rOut, rIn, a0, a1, alpha, col) {
        sg.beginPath();
        sg.arc(0, 0, rOut, a0, a1, false);
        sg.arc(0, 0, rIn, a1, a0, true);
        sg.closePath();
        sg.fillStyle = col;
        sg.globalAlpha = alpha;
        sg.shadowColor = 'rgba(255,190,90,0.9)';
        sg.shadowBlur = 22;
        sg.fill();
        sg.shadowBlur = 0;
        sg.globalAlpha = 1;
      };
      const a0 = Math.PI * 0.62, a1 = Math.PI * 0.38 + Math.PI;   // 위쪽 120° 호
      drawArc(108, 60, a0, a1, 0.55, 'rgba(255,150,40,0.9)');
      drawArc(104, 66, a0, a1, 0.9, 'rgba(255,196,90,1)');
      drawArc(100, 82, a0, a1, 1.0, 'rgba(255,244,210,1)');
      // 호 끝의 잔불
      for (let k = 0; k < 16; k++) {
        const a = a0 + (a1 - a0) * (k / 15);
        const rr2 = 78 + (k % 3) * 9;
        const g2 = sg.createRadialGradient(Math.cos(a) * rr2, Math.sin(a) * rr2, 0, Math.cos(a) * rr2, Math.sin(a) * rr2, 16);
        g2.addColorStop(0, 'rgba(255,236,180,0.85)'); g2.addColorStop(1, 'rgba(255,180,70,0)');
        sg.fillStyle = g2; sg.beginPath(); sg.arc(Math.cos(a) * rr2, Math.sin(a) * rr2, 16, 0, 7); sg.fill();
      }
      sg.restore();
      T.slash = finish(sc, { repeat: false, srgb: true });
    }

    // 자동차 헤드라이트 지면 빛줄기 (아래쪽이 밝음)
    const bm = mk(128, 256), bmg = bm.getContext('2d');
    const bg2 = bmg.createLinearGradient(0, 256, 0, 0);
    bg2.addColorStop(0, 'rgba(255,230,180,0.85)'); bg2.addColorStop(0.35, 'rgba(255,214,150,0.42)');
    bg2.addColorStop(0.8, 'rgba(255,200,130,0.08)'); bg2.addColorStop(1, 'rgba(255,200,130,0)');
    bmg.fillStyle = bg2;
    bmg.beginPath(); bmg.moveTo(44, 256); bmg.lineTo(84, 256); bmg.lineTo(128, 0); bmg.lineTo(0, 0); bmg.closePath(); bmg.fill();
    T.beam = finish(bm, { repeat: false, srgb: true });
  }

  // ───────────── 11. 환경맵 (달빛 하늘 + 지평선 불빛) ─────────────
  {
    const c = mk(256, 128), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#0d1830'); gr.addColorStop(0.42, '#15233f'); gr.addColorStop(0.52, '#3a3340');
    gr.addColorStop(0.6, '#151a24'); gr.addColorStop(1, '#07090f');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 256, y = 58 + rnd() * 10, r = 3 + rnd() * 7;
      const g2 = g.createRadialGradient(x, y, 0, x, y, r);
      g2.addColorStop(0, 'rgba(255,190,110,0.75)'); g2.addColorStop(1, 'rgba(255,170,90,0)');
      g.fillStyle = g2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    // 달
    const md = g.createRadialGradient(190, 22, 0, 190, 22, 20);
    md.addColorStop(0, 'rgba(220,232,255,1)'); md.addColorStop(0.3, 'rgba(170,195,240,0.5)'); md.addColorStop(1, 'rgba(150,180,230,0)');
    g.fillStyle = md; g.beginPath(); g.arc(190, 22, 20, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    T.env = t;
  }

  return T;
}

export { mulberry32, rr };

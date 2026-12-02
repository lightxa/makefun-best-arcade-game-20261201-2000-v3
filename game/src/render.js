// Everything the eye sees: the festival sky, the scrolling rooftops, the
// lantern spirit and its sparks, the hazards, and the HUD — score at the top,
// lantern lives in a corner, the rooftop number and its progress, banners and
// the title, pause, game over and victory screens. One canvas, no images.
import {
  CEIL_Y, CHARMS, DISTRICTS, DISTRICT_LENGTH, FONT, GROUND_Y, HAZARDS,
  PALETTE, PLAYER_R, PLAYER_X, VIEW_H, VIEW_W,
} from './config.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY } from './game.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.scale(dpr, dpr);

  // Fixed stars, seeded once so the sky never flickers between frames.
  const stars = [];
  let starSeed = 1234567;
  for (let i = 0; i < 90; i++) {
    starSeed = (starSeed * 1103515245 + 12345) % 2147483648;
    stars.push({
      x: (starSeed % 9600) / 10,
      y: (starSeed % 3400) / 10,
      r: 0.6 + ((starSeed >> 8) % 10) / 12,
      tw: ((starSeed >> 16) % 100) / 100,
    });
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(state, district) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, district.sky);
    g.addColorStop(0.62, district.skyline);
    g.addColorStop(1, district.roof);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const t = state.time;
    for (const s of stars) {
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + s.tw * 6));
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The moon, high over the festival.
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(830, 72, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = district.sky;
    ctx.beginPath();
    ctx.arc(842, 62, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSkyline(state, district) {
    // Two parallax layers of far rooftops, drawn from the distance scrolled.
    const layers = [
      { y: 300, h: 120, color: district.skyline, speed: 0.25, step: 130 },
      { y: 380, h: 150, color: district.roof, speed: 0.5, step: 170 },
    ];
    for (const layer of layers) {
      ctx.fillStyle = layer.color;
      const off = (state.distance * layer.speed) % layer.step;
      for (let x = -layer.step; x < VIEW_W + layer.step; x += layer.step) {
        const bx = x - off;
        const bw = layer.step * 0.72;
        const bh = layer.h * (0.7 + ((Math.abs(Math.floor((x + off) / layer.step)) % 5) / 5) * 0.5);
        ctx.fillRect(bx, layer.y + (layer.h - bh), bw, bh);
        // Curved tile roof cap.
        ctx.beginPath();
        ctx.moveTo(bx - 8, layer.y + (layer.h - bh));
        ctx.quadraticCurveTo(bx + bw / 2, layer.y + (layer.h - bh) - 26, bx + bw + 8, layer.y + (layer.h - bh));
        ctx.lineTo(bx + bw, layer.y + (layer.h - bh) + 10);
        ctx.lineTo(bx, layer.y + (layer.h - bh) + 10);
        ctx.closePath();
        ctx.fill();
        // One lit window.
        ctx.fillStyle = district.accent;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(bx + bw / 2 - 6, layer.y + (layer.h - bh) + 34, 12, 16);
        ctx.globalAlpha = 1;
        ctx.fillStyle = layer.color;
      }
    }
  }

  function drawRoofs(state, district) {
    // The near rooftops the spirit runs on, and the sky-bridge above.
    ctx.fillStyle = district.roof;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillRect(0, 0, VIEW_W, CEIL_Y - 26);
    // Tile rows on the rooftop edge and the bridge edge.
    ctx.fillStyle = district.accent;
    ctx.globalAlpha = 0.9;
    const off = state.distance % 48;
    for (let x = -48; x < VIEW_W + 48; x += 48) {
      ctx.beginPath();
      ctx.arc(x - off + 24, GROUND_Y + 2, 10, 0, Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - off + 24, CEIL_Y - 26, 10, Math.PI, 0);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Windows glowing along the rooftop face.
    ctx.fillStyle = district.accent;
    ctx.globalAlpha = 0.5;
    for (let x = 20; x < VIEW_W; x += 96) {
      const wx = x - (state.distance % 96);
      ctx.fillRect(wx, GROUND_Y + 34, 14, 18);
    }
    ctx.globalAlpha = 1;
    // String lights sagging between the bridge and the roofs.
    ctx.strokeStyle = '#3a2a55';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 8) {
      const y = 96 + Math.sin((x + state.distance * 0.4) / 90) * 10 + Math.sin(x / 40) * 4;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let x = 30; x < VIEW_W; x += 60) {
      const y = 96 + Math.sin((x + state.distance * 0.4) / 90) * 10 + Math.sin(x / 40) * 4;
      ctx.fillStyle = x % 120 === 30 ? '#ff5d8f' : district.accent;
      ctx.beginPath();
      ctx.arc(x, y + 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSpirit(state) {
    const px = PLAYER_X;
    const py = state.y;
    const blink = state.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (blink) return;
    // Warm glow.
    const glow = ctx.createRadialGradient(px, py, 4, px, py, 64);
    glow.addColorStop(0, 'rgba(255, 209, 102, 0.5)');
    glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, 64, 0, Math.PI * 2);
    ctx.fill();
    // Sparks trail.
    for (const s of state.sparks) {
      ctx.globalAlpha = Math.max(0, s.life * 1.6);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The paper lantern body, ribs and tassel.
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = '#ff5d5d';
    ctx.beginPath();
    ctx.ellipse(0, 0, PLAYER_R, PLAYER_R * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c92a3d';
    ctx.lineWidth = 2;
    for (const dx of [-12, -4, 4, 12]) {
      ctx.beginPath();
      ctx.ellipse(dx, 0, 3.5, PLAYER_R * 1.05, 0, -Math.PI / 2.4, Math.PI / 2.4);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-14, -PLAYER_R - 4, 28, 7);
    ctx.fillRect(-14, PLAYER_R - 3, 28, 7);
    // Tassel hangs toward the running line.
    const down = state.side === 'floor' ? 1 : -1;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, down * (PLAYER_R + 3));
    ctx.lineTo(0, down * (PLAYER_R + 16));
    ctx.stroke();
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath();
    ctx.arc(0, down * (PLAYER_R + 20), 4, 0, Math.PI * 2);
    ctx.fill();
    // The face: two eyes and a smile, turned toward the run.
    ctx.fillStyle = '#2a0e1e';
    ctx.beginPath();
    ctx.arc(-7, -4, 2.6, 0, Math.PI * 2);
    ctx.arc(7, -4, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a0e1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 2, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
    // Umbrella shield ring.
    if (state.shield) {
      ctx.strokeStyle = '#7ee0c3';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(px, py, PLAYER_R + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawEntities(state, district) {
    for (const e of state.entities) {
      if (e.kind === 'coin') {
        const squish = Math.abs(Math.cos(e.spin));
        ctx.fillStyle = '#b8860b';
        ctx.beginPath();
        ctx.ellipse(e.x, e.y, 11 * squish + 2, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.ellipse(e.x, e.y, 9 * squish + 1.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3c4';
        ctx.font = 'bold 11px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('¥', e.x, e.y + 0.5);
      } else if (e.kind === 'charm') {
        const bobY = e.y + Math.sin(e.bob) * 6;
        ctx.fillStyle = 'rgba(126, 224, 195, 0.35)';
        ctx.beginPath();
        ctx.arc(e.x, bobY, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7ee0c3';
        ctx.beginPath();
        ctx.arc(e.x, bobY, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f2a2e';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const glyph = e.charmId === 'umbrella' ? '☂' : e.charmId === 'calm' ? '≋' : '◎';
        ctx.fillText(glyph, e.x, bobY + 0.5);
        ctx.fillStyle = PALETTE.text;
        ctx.font = 'bold 10px ' + FONT;
        ctx.fillText(CHARMS[e.charmId].label, e.x, bobY + 30);
      } else if (e.kind === 'chimney') {
        const w = e.width;
        const x = e.x - w / 2;
        ctx.fillStyle = HAZARDS.chimney.color;
        ctx.fillRect(x, e.y, w, e.height);
        ctx.fillStyle = HAZARDS.chimney.trim;
        ctx.fillRect(x - 4, e.y, w + 8, 10);
        ctx.fillRect(x - 4, e.y + e.height - 12, w + 8, 12);
        // Brick lines.
        ctx.strokeStyle = 'rgba(255, 93, 143, 0.35)';
        ctx.lineWidth = 1.5;
        for (let by = e.y + 30; by < e.y + e.height - 16; by += 26) {
          ctx.beginPath();
          ctx.moveTo(x, by);
          ctx.lineTo(x + w, by);
          ctx.stroke();
        }
        // Smoke puffs from the top.
        const topY = e.side === 'floor' ? e.y : e.y + e.height;
        ctx.fillStyle = 'rgba(185, 168, 216, 0.5)';
        for (let i = 0; i < 3; i++) {
          const s = 6 + i * 3;
          ctx.beginPath();
          ctx.arc(e.x + (i - 1) * 10, topY + (e.side === 'floor' ? -14 - i * 12 : 14 + i * 12), s, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (e.kind === 'lantern') {
        const lx = e.x + Math.sin(e.sway) * e.swayAmp;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(e.x, CEIL_Y - 26);
        ctx.lineTo(lx, e.y - e.radius);
        ctx.stroke();
        ctx.fillStyle = HAZARDS.lantern.color;
        ctx.beginPath();
        ctx.ellipse(lx, e.y, e.radius, e.radius * 1.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c92a3d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(lx, e.y, e.radius * 0.55, e.radius, 0, -Math.PI / 2.4, Math.PI / 2.4);
        ctx.stroke();
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(lx - 10, e.y - e.radius - 4, 20, 5);
      } else if (e.kind === 'kite') {
        const ky = e.y + Math.sin(e.bob) * e.bobAmp;
        ctx.fillStyle = HAZARDS.kite.color;
        ctx.beginPath();
        ctx.moveTo(e.x, ky - 24);
        ctx.lineTo(e.x + 18, ky);
        ctx.lineTo(e.x, ky + 24);
        ctx.lineTo(e.x - 18, ky);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#eef1f5';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(e.x - 18, ky);
        ctx.lineTo(e.x + 18, ky);
        ctx.stroke();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(e.x, ky + 24);
        ctx.quadraticCurveTo(e.x - 20, ky + 44, e.x - 6, ky + 58);
        ctx.stroke();
        ctx.fillStyle = '#ff5d8f';
        ctx.beginPath();
        ctx.arc(e.x - 6, ky + 60, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'firework') {
        if (e.fuse > 0) {
          // Telegraph: a sparking fuse star where the burst will land.
          ctx.fillStyle = '#ffe066';
          ctx.beginPath();
          ctx.arc(e.x, e.y, 6 + Math.sin(state.time * 20) * 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 224, 102, 0.7)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(e.x, e.y, 14 + (0.75 - e.fuse) * 30, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = PALETTE.text;
          ctx.font = 'bold 11px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('!', e.x, e.y - 24);
        } else {
          const r = e.radius * Math.min(1, e.burst / 0.18);
          const alpha = Math.max(0, 1 - e.burst / 0.55);
          const g = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, r);
          g.addColorStop(0, `rgba(255, 224, 102, ${0.85 * alpha})`);
          g.addColorStop(0.6, `rgba(255, 93, 143, ${0.5 * alpha})`);
          g.addColorStop(1, 'rgba(255, 93, 143, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255, 246, 216, ${alpha})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, r * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawHud(state, district) {
    // Top bar: score centre, lives left, rooftop right.
    ctx.fillStyle = 'rgba(10, 6, 24, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, 52);
    ctx.textBaseline = 'middle';
    // Lives as little lanterns.
    for (let i = 0; i < state.lives; i++) {
      const lx = 30 + i * 34;
      ctx.fillStyle = '#ff5d5d';
      ctx.beginPath();
      ctx.ellipse(lx, 26, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(lx - 8, 12, 16, 4);
    }
    if (state.shield) {
      ctx.fillStyle = '#7ee0c3';
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText('UMBRELLA', 30 + state.lives * 34 + 8, 26);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = '26px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(String(state.score).padStart(6, '0'), VIEW_W / 2, 30);
    ctx.font = '10px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('SCORE', VIEW_W / 2, 10);
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`ROOFTOP ${state.districtIndex + 1} / 9`, VIEW_W - 24, 20);
    ctx.font = '11px ' + FONT;
    ctx.fillStyle = district.accent;
    ctx.fillText(district.name, VIEW_W - 24, 38);
    // Rooftop progress bar under the top bar.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(24, 58, VIEW_W - 48, 5);
    ctx.fillStyle = district.accent;
    ctx.fillRect(24, 58, (VIEW_W - 48) * Math.min(1, state.districtDistance / DISTRICT_LENGTH), 5);
    // Combo meter, bottom left.
    if (state.combo > 1) {
      ctx.textAlign = 'left';
      ctx.fillStyle = district.accent;
      ctx.font = 'bold 18px ' + FONT;
      ctx.fillText(`COMBO x${state.combo}`, 24, VIEW_H - 24);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '11px ' + FONT;
      ctx.fillText(`BEST x${state.bestCombo}  •  COINS ${state.coins}`, 24, VIEW_H - 42);
    }
    // Charm timers, bottom right.
    ctx.textAlign = 'right';
    ctx.font = 'bold 12px ' + FONT;
    let ty = VIEW_H - 24;
    if (state.calmLeft > 0) {
      ctx.fillStyle = '#8ecae6';
      ctx.fillText(`CALM WIND ${state.calmLeft.toFixed(1)}s`, VIEW_W - 24, ty);
      ty -= 18;
    }
    if (state.magnetLeft > 0) {
      ctx.fillStyle = '#7ee0c3';
      ctx.fillText(`WISH MAGNET ${state.magnetLeft.toFixed(1)}s`, VIEW_W - 24, ty);
    }
    // Banner and floating message.
    if (state.bannerTimer > 0 && state.screen === SCREEN_PLAY) {
      ctx.globalAlpha = Math.min(1, state.bannerTimer);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 30px ' + FONT;
      ctx.fillText(district.name, VIEW_W / 2, 150);
      ctx.font = '15px ' + FONT;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(district.place, VIEW_W / 2, 178);
      ctx.globalAlpha = 1;
    }
    if (state.messageTimer > 0) {
      ctx.globalAlpha = Math.min(1, state.messageTimer * 1.5);
      ctx.textAlign = 'center';
      ctx.fillStyle = state.message.includes('DARING') || state.message.includes('NEAR') ? district.accent : PALETTE.text;
      ctx.font = 'bold 17px ' + FONT;
      ctx.fillText(state.message, VIEW_W / 2, 216);
      ctx.globalAlpha = 1;
    }
    // Best score, small, under the top bar.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px ' + FONT;
    ctx.fillText(`BEST ${Math.max(state.best, state.score)}`, 24, 72);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(10, 6, 24, 0.82)';
    roundRect(x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawTitle(state) {
    drawSky(state, DISTRICTS[0]);
    drawSkyline(state, DISTRICTS[0]);
    drawRoofs(state, DISTRICTS[0]);
    const bob = Math.sin(state.titleBob * 1.6) * 8;
    // The spirit floats above the title.
    const ghost = { ...state, y: 300 + bob };
    drawSpirit(ghost);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText('LANTERNFLIP', VIEW_W / 2, 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 21px ' + FONT;
    ctx.fillText('Nine Rooftops of the Paper Lantern Festival', VIEW_W / 2, 186);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px ' + FONT;
    ctx.fillText('One button. One spirit. Nine rooftops. Flip gravity, catch the wishes,', VIEW_W / 2, 380);
    ctx.fillText('dodge chimneys, kites and fireworks — and never let your flame go out.', VIEW_W / 2, 402);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 17px ' + FONT;
    ctx.fillText('SPACE or CLICK to flip gravity  •  P pause  •  M sound', VIEW_W / 2, 448);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 19px ' + FONT;
    ctx.fillText(Math.floor(state.time * 1.4) % 2 === 0 ? 'PRESS SPACE TO LIGHT THE FESTIVAL' : '', VIEW_W / 2, 500);
    if (state.best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '14px ' + FONT;
      ctx.fillText(`BEST SCORE ${state.best}`, VIEW_W / 2, 536);
    }
  }

  function drawPaused(state) {
    panel(VIEW_W / 2 - 220, VIEW_H / 2 - 90, 440, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 34px ' + FONT;
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 34);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px ' + FONT;
    ctx.fillText('P or SPACE to keep running', VIEW_W / 2, VIEW_H / 2 + 6);
    ctx.fillText(`Score ${state.score}  •  Rooftop ${state.districtIndex + 1} of 9`, VIEW_W / 2, VIEW_H / 2 + 34);
  }

  function drawOver(state) {
    panel(VIEW_W / 2 - 260, 120, 520, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5d8f';
    ctx.font = 'bold 40px ' + FONT;
    ctx.fillText('THE FLAME WENT OUT', VIEW_W / 2, 178);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 52px ' + FONT;
    ctx.fillText(String(state.finalScore), VIEW_W / 2, 246);
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('FINAL SCORE', VIEW_W / 2, 216);
    const isBest = state.finalScore >= state.best && state.finalScore > 0;
    if (isBest) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 16px ' + FONT;
      ctx.fillText('★ NEW BEST ★', VIEW_W / 2, 282);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = '15px ' + FONT;
    const rows = [
      `Rooftop reached: ${Math.min(state.districtIndex + 1, 9)} of 9 — ${DISTRICTS[Math.min(state.districtIndex, 8)].name}`,
      `Wish coins: ${state.coins}  •  Daring grabs: ${state.daring}  •  Near misses: ${state.nearMisses}`,
      `Best combo: x${state.bestCombo}  •  Charms used: ${state.charmsUsed}`,
    ];
    rows.forEach((row, i) => ctx.fillText(row, VIEW_W / 2, 316 + i * 24));
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '14px ' + FONT;
    const last = state.deaths[state.deaths.length - 1] || 'the night caught you';
    ctx.fillText(`Last flame lost: ${last}.`, VIEW_W / 2, 412);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillText('PRESS R TO RUN AGAIN', VIEW_W / 2, 470);
  }

  function drawVictory(state) {
    panel(VIEW_W / 2 - 280, 120, 560, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 40px ' + FONT;
    ctx.fillText('THE FESTIVAL IS YOURS', VIEW_W / 2, 178);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 52px ' + FONT;
    ctx.fillText(String(state.finalScore), VIEW_W / 2, 246);
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('FINAL SCORE — ALL NINE ROOFTOPS', VIEW_W / 2, 216);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '15px ' + FONT;
    ctx.fillText(`Wish coins: ${state.coins}  •  Daring grabs: ${state.daring}  •  Near misses: ${state.nearMisses}`, VIEW_W / 2, 316);
    ctx.fillText(`Best combo: x${state.bestCombo}  •  Charms used: ${state.charmsUsed}`, VIEW_W / 2, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '14px ' + FONT;
    ctx.fillText('The Moon Palace lights every rooftop for you tonight.', VIEW_W / 2, 384);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillText('PRESS R FOR AN ENCORE RUN', VIEW_W / 2, 470);
  }

  function draw(state) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    const district = DISTRICTS[state.districtIndex];
    if (state.screen === SCREEN_TITLE) {
      drawTitle(state);
      return;
    }
    drawSky(state, district);
    drawSkyline(state, district);
    drawRoofs(state, district);
    drawEntities(state, district);
    if (state.screen !== SCREEN_OVER && state.screen !== SCREEN_VICTORY) drawSpirit(state);
    drawHud(state, district);
    if (state.screen === SCREEN_PAUSED) drawPaused(state);
    if (state.screen === SCREEN_OVER) drawOver(state);
    if (state.screen === SCREEN_VICTORY) drawVictory(state);
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 93, 143, ${state.flash * 0.9})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  return { draw };
}

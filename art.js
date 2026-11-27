// 由 index.html 抽出來的像素畫（店面、角色），給 3D 版共用
'use strict';
const BASE = 150, PX = 6; let INSIDE = false; let G = null;
function rng(seed) {
  let s = Math.abs(Math.floor(seed * 2654435761)) % 2147483647 || 1;
  return () => (s = s * 16807 % 2147483647) / 2147483647;
}
const STYLES = [
  { wall: '#9c4a3a', trim: '#e8dcc8', cor: '#5b2e24', tex: 'brick' },
  { wall: '#7a5444', trim: '#d9c7a8', cor: '#4a3128', tex: 'brick' },
  { wall: '#c9b48e', trim: '#f2ead8', cor: '#8a7454', tex: 'stone' },
  { wall: '#b8c2c8', trim: '#ffffff', cor: '#8a959b', tex: 'siding' },
  { wall: '#d9cdb0', trim: '#ffffff', cor: '#a89a7a', tex: 'siding' },
  { wall: '#a9b9a0', trim: '#ffffff', cor: '#7f8f78', tex: 'siding' },
  { wall: '#b0703e', trim: '#efe0c0', cor: '#6e4224', tex: 'brick' },
  { wall: '#d6b464', trim: '#f5ecd0', cor: '#8e7234', tex: 'brick' },
  { wall: '#c7a0a0', trim: '#ffffff', cor: '#8f6a6a', tex: 'siding' },
];
const AWNING = ['#c0392b', '#1f6f50', '#2c5f9e', '#d68910', '#6c3483', '#222'];

function fitText(c, text, maxW) {
  if (c.measureText(text).width <= maxW) return text;
  while (text.length > 1 && c.measureText(text + '…').width > maxW) text = text.slice(0, -1);
  return text + '…';
}
function drawWindow(c, x, y, w, h, trim, lit) {
  c.fillStyle = trim; c.fillRect(x - 1, y - 1, w + 2, h + 2);
  c.fillStyle = lit ? '#f7d58c' : '#55708a'; c.fillRect(x, y, w, h);
  if (!lit) { c.fillStyle = '#7f9bb2'; c.fillRect(x, y, w, 2); }   // 映著天空的反光
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, 1, h); c.fillRect(x, y + h / 2, w, 1);
}
const CURTAIN = ['#e8a0a0', '#f2e3b3', '#a8c8e0', '#c8e0a8', '#e0b0d8', '#f4c48a'];
const FLOWER = ['#e8505b', '#f49ac1', '#ffd166', '#ffffff', '#c77dff'];
// 有生活感的窗戶：窗簾、百葉窗、盆栽、窗台上的貓、花箱、冷氣機
function lifeWindow(c, x, y, trim, r, low) {
  const lit = r() < .22;
  drawWindow(c, x, y, 6, 10, trim, lit);
  const roll = r();
  if (roll < .28) {
    c.fillStyle = CURTAIN[Math.floor(r() * CURTAIN.length)];
    c.fillRect(x, y, 2, 10); c.fillRect(x + 4, y, 2, 10); c.fillRect(x, y, 6, 1);
  } else if (roll < .42) {
    c.fillStyle = '#efe6d0'; const d = 3 + Math.floor(r() * 4); c.fillRect(x, y, 6, d);
    c.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 1; i < d; i += 2) c.fillRect(x, y + i, 6, 1);
  } else if (roll < .52) {
    c.fillStyle = '#4f8a3c'; c.fillRect(x + 1, y + 6, 4, 3); c.fillRect(x + 2, y + 4, 2, 2);
    c.fillStyle = '#b5653a'; c.fillRect(x + 1, y + 9, 4, 1);
  } else if (roll < .56 && low) {     // 窗台上的貓
    c.fillStyle = r() < .5 ? '#2a2a2a' : '#e0923a';
    c.fillRect(x + 1, y + 6, 4, 4); c.fillRect(x + 1, y + 4, 3, 2); c.fillRect(x + 1, y + 3, 1, 1); c.fillRect(x + 3, y + 3, 1, 1);
  }
  if (r() < .2) {                     // 花箱
    c.fillStyle = '#7a4a2a'; c.fillRect(x - 1, y + 11, 8, 2);
    c.fillStyle = '#4f8a3c'; c.fillRect(x - 1, y + 10, 8, 1);
    for (let i = 0; i < 4; i++) { c.fillStyle = FLOWER[Math.floor(r() * FLOWER.length)]; c.fillRect(x - 1 + i * 2 + Math.floor(r() * 2), y + 9, 1, 1); }
  } else if (r() < .12) {             // 冷氣機（紐約特色）
    c.fillStyle = '#c9c6bd'; c.fillRect(x, y + 10, 6, 4);
    c.fillStyle = '#8f8c84'; c.fillRect(x + 1, y + 11, 4, 1); c.fillRect(x + 1, y + 13, 4, 1);
  }
}
// 店門口的生活小物
function shopProps(c, x0, x1, kind, r) {
  const y = BASE + 1;
  const food = /restaurant|cafe|bar|pub|bakery|fast_food|ice_cream/.test(kind);
  const grocery = /convenience|deli|supermarket|greengrocer|seafood|butcher|alcohol/.test(kind);
  if (food && x1 - x0 > 26) {         // 小圓桌和椅子
    const tx = x0 + 6 + Math.floor(r() * 4);
    c.fillStyle = '#3a2a20'; c.fillRect(tx, y + 2, 1, 6); c.fillRect(tx - 3, y + 1, 7, 1);
    c.fillStyle = '#5a3a28'; c.fillRect(tx - 6, y + 3, 1, 5); c.fillRect(tx - 6, y + 5, 3, 1); c.fillRect(tx + 6, y + 3, 1, 5); c.fillRect(tx + 4, y + 5, 3, 1);
    c.fillStyle = '#fff'; c.fillRect(tx - 1, y, 2, 1);
  }
  if (grocery && x1 - x0 > 20) {      // 水果攤和花桶
    const gx = x0 + 3;
    c.fillStyle = '#8a5a32'; c.fillRect(gx, y + 3, 14, 5);
    c.fillStyle = '#6b4424'; c.fillRect(gx, y + 5, 14, 1);
    const fruit = ['#e8402e', '#f2a541', '#f4d03f', '#7bb63a', '#9b3b6a'];
    for (let i = 0; i < 7; i++) { c.fillStyle = fruit[Math.floor(r() * fruit.length)]; c.fillRect(gx + i * 2, y + 2, 2, 2); }
    c.fillStyle = '#3d6b8f'; c.fillRect(gx + 16, y + 4, 4, 4);
    for (let i = 0; i < 4; i++) { c.fillStyle = FLOWER[Math.floor(r() * FLOWER.length)]; c.fillRect(gx + 16 + (i % 2) * 2, y + 1 + (i >> 1), 2, 2); }
  }
  if (r() < .6) {                     // 黑板立牌
    const ax = x1 - 14;
    c.fillStyle = '#6b4a2e'; c.fillRect(ax, y, 6, 8);
    c.fillStyle = '#2b3a2f'; c.fillRect(ax + 1, y + 1, 4, 5);
    c.fillStyle = '#f2efe6'; c.fillRect(ax + 2, y + 2, 2, 1); c.fillRect(ax + 2, y + 4, 1, 1);
  } else {                            // 盆栽
    const px = x1 - 10;
    c.fillStyle = '#b5653a'; c.fillRect(px, y + 4, 5, 4);
    c.fillStyle = '#4f8a3c'; c.fillRect(px - 1, y, 7, 4); c.fillStyle = '#6fae4f'; c.fillRect(px + 1, y - 1, 3, 2);
  }
}
function drawFacade(c, f, seed) {
  const x0 = Math.round(f.x0 * PX), x1 = Math.round(f.x1 * PX), w = x1 - x0;
  if (w < 2) return;
  const r = rng(seed);
  const st = f.style === 'ruin' ? { wall: '#7d7a72', trim: '#9a968c', cor: '#55524c', tex: 'brick' } : STYLES[Math.floor(r() * STYLES.length)];
  const church = /church|place_of_worship|cathedral|chapel/.test(f.k || '');
  const indus = /industrial|warehouse|garage/.test(f.k || '') && !f.p;
  let floors = f.h ? Math.round(f.h / 3.2) : 2 + Math.floor(r() * 3);
  floors = Math.max(1, Math.min(floors, 9));
  const GROUND = 24, FL = 18;

  if (f.style === 'loft') return drawLoft(c, f, x0, x1, w);
  if (church) {
    const top = BASE - 110;
    c.fillStyle = '#b9a98c'; c.fillRect(x0, top + 30, w, BASE - top - 30);
    c.beginPath(); c.moveTo(x0, top + 30); c.lineTo(x0 + w / 2, top); c.lineTo(x1, top + 30); c.fill();
    c.fillStyle = '#8f8068'; c.fillRect(x0 + w / 2 - 1, top - 14, 2, 14); c.fillRect(x0 + w / 2 - 5, top - 10, 10, 2);
    c.fillStyle = '#3d5a73'; c.beginPath(); c.arc(x0 + w / 2, top + 40, Math.min(10, w / 5), 0, 7); c.fill();
    c.strokeStyle = '#e8dcc8'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#5a3a28'; c.beginPath(); c.moveTo(x0 + w / 2 - 7, BASE); c.lineTo(x0 + w / 2 - 7, BASE - 18); c.arc(x0 + w / 2, BASE - 18, 7, Math.PI, 0); c.lineTo(x0 + w / 2 + 7, BASE); c.fill();
    for (let i = 0; i < 2; i++) drawWindow(c, x0 + 6 + i * (w - 18), top + 60, 6, 16, '#e8dcc8', false);
  } else {
    const top = BASE - GROUND - (floors - 1) * FL;
    c.fillStyle = st.wall; c.fillRect(x0, top, w, BASE - top);
    // 牆面紋理
    c.fillStyle = st.tex === 'siding' ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.09)';
    for (let y = top + 2; y < BASE; y += st.tex === 'siding' ? 2 : 3) c.fillRect(x0, y, w, 1);
    // 屋簷
    if (st.tex !== 'siding') {
      c.fillStyle = st.cor; c.fillRect(x0 - 1, top - 5, w + 2, 5);
      c.fillStyle = st.trim; for (let x = x0; x < x1; x += 3) c.fillRect(x, top - 1, 1, 1);
    } else { c.fillStyle = st.cor; c.fillRect(x0, top - 2, w, 2); }
    // 樓上窗戶
    const n = Math.max(1, Math.floor((w - 4) / 11)), sp = w / n;
    for (let fl = 0; fl < floors - 1; fl++) for (let i = 0; i < n; i++) {
      const wx = Math.round(x0 + sp * (i + .5) - 3), wy = top + fl * FL + 4;
      if (f.style === 'ruin') { c.fillStyle = '#2a2a28'; c.fillRect(wx, wy, 6, 10); if (r() < .5) { c.fillStyle = '#4f8a3c'; c.fillRect(wx, wy + 6, 6, 4); } }
      else lifeWindow(c, wx, wy, st.trim, r, fl === floors - 2);
    }
    // 曬衣繩
    if (floors >= 3 && w >= 30 && f.style !== 'ruin' && r() < .18) {
      const ly = top + Math.floor(r() * (floors - 2)) * FL + 16;
      c.fillStyle = 'rgba(60,50,40,.7)'; c.fillRect(x0 + 4, ly, w - 8, 1);
      for (let x = x0 + 7; x < x1 - 8; x += 5 + Math.floor(r() * 4)) {
        c.fillStyle = CURTAIN[Math.floor(r() * CURTAIN.length)]; c.fillRect(x, ly + 1, 3, 3 + Math.floor(r() * 3));
      }
    }
    // 防火梯（紐約特色）
    if (floors >= 3 && w >= 24 && f.style !== 'ruin' && r() < .4) {
      c.fillStyle = '#1e1e1e';
      for (let fl = 0; fl < floors - 1; fl++) {
        const py = top + fl * FL + 14;
        c.fillRect(x0 + 3, py, Math.min(w - 6, 26), 1);
        for (let x = x0 + 3; x < x0 + 3 + Math.min(w - 6, 26); x += 3) c.fillRect(x, py - 4, 1, 4);
        c.fillRect(x0 + 3, py - 4, Math.min(w - 6, 26), 1);
        if (fl < floors - 2) { c.save(); c.translate(x0 + 6, py); c.rotate(.6); c.fillRect(0, 0, 1, 20); c.restore(); }
      }
    }
    // 一樓
    const gy = BASE - GROUND;
    const shop = (f.p || f.n) && !f.home;
    if (f.style === 'ruin') {
      c.fillStyle = '#3a3835'; c.fillRect(x0 + w / 2 - 8, gy + 4, 16, GROUND - 4);
      c.fillStyle = '#5a4a3a'; c.fillRect(x0 + w / 2 - 8, gy + 4, 7, GROUND - 4);
      // 屋頂長出的大樹
      c.fillStyle = '#3f7d36'; c.beginPath(); c.arc(x0 + w * .35, top - 10, 14, 0, 7); c.arc(x0 + w * .65, top - 14, 18, 0, 7); c.fill();
      c.fillStyle = '#56a046'; c.beginPath(); c.arc(x0 + w * .6, top - 20, 9, 0, 7); c.fill();
    } else if (shop) {
      // 暖色燈光的店內
      c.fillStyle = '#e9b86a'; c.fillRect(x0 + 2, gy + 6, w - 4, GROUND - 6);
      c.fillStyle = '#f7d896'; c.fillRect(x0 + 2, gy + 6, w - 4, 4);
      c.fillStyle = '#8a5a32'; c.fillRect(x0 + 2, gy + 14, w - 14, 1); c.fillRect(x0 + 2, gy + 19, w - 14, 1);
      const goods = ['#c0392b', '#2e6da4', '#e8b04a', '#1e8449', '#f2efe6', '#8e5aa8'];
      for (let x = x0 + 3; x < x1 - 13; x += 2) if (r() < .7) { c.fillStyle = goods[Math.floor(r() * goods.length)]; c.fillRect(x, gy + 12, 1, 2); if (r() < .6) c.fillRect(x, gy + 17, 1, 2); }
      c.fillStyle = 'rgba(255,255,255,.3)'; for (let x = x0 + 4; x < x1 - 4; x += 9) c.fillRect(x, gy + 7, 1, GROUND - 8);
      c.fillStyle = '#6b4a2e'; c.fillRect(x0 + w - 10, gy + 8, 6, GROUND - 8);
      c.fillStyle = '#f7d896'; c.fillRect(x0 + w - 9, gy + 10, 4, 5);
      const aw = AWNING[Math.floor(r() * AWNING.length)];
      for (let x = x0 + 1; x < x1 - 1; x += 4) { c.fillStyle = (x - x0) % 8 < 4 ? aw : '#f2efe6'; c.fillRect(x, gy, 4, 5); }
      c.fillStyle = '#1b1b1b'; c.fillRect(x0 + 2, gy - 10, w - 4, 9);
      c.font = 'bold 7px Arial, "Microsoft JhengHei", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#ffe9a8'; c.fillText(fitText(c, f.n || '', w - 6), x0 + w / 2, gy - 5);
      if (/restaurant|cafe|bar|pub|bakery/.test(f.p || '') && w > 20) {   // 串燈
        for (let x = x0 + 2; x < x1 - 2; x += 3) { const sag = Math.sin((x - x0) / (w - 4) * Math.PI) * 3; c.fillStyle = 'rgba(40,30,20,.6)'; c.fillRect(x, gy - 12 + sag, 3, 1); c.fillStyle = (x / 3) % 2 ? '#ffe28a' : '#ffb35c'; c.fillRect(x + 1, gy - 11 + sag, 1, 1); }
      }
      shopProps(c, x0, x1, f.p || '', r);
    } else if (indus) {
      c.fillStyle = '#8a8d90'; c.fillRect(x0 + 3, gy + 4, Math.min(w - 6, 30), GROUND - 4);
      c.fillStyle = 'rgba(0,0,0,.2)'; for (let y = gy + 6; y < BASE; y += 3) c.fillRect(x0 + 3, y, Math.min(w - 6, 30), 1);
    } else {
      const dx = r() < .5 ? x0 + 3 : x1 - 9;
      c.fillStyle = '#9a9a96'; c.fillRect(dx - 2, BASE - 3, 10, 3); c.fillRect(dx - 1, BASE - 5, 8, 2);
      c.fillStyle = '#4a2e1e'; c.fillRect(dx, gy + 4, 6, GROUND - 9);
      c.fillStyle = '#d4af37'; c.fillRect(dx + 4, gy + 12, 1, 1);
      const wn = Math.max(0, Math.floor((w - 12) / 11));
      for (let i = 0; i < wn; i++) lifeWindow(c, (dx === x0 + 3 ? x0 + 14 : x0 + 4) + i * 11, gy + 6, st.trim, r, true);
      // 門口的盆栽、垃圾桶
      if (r() < .55) { const px = dx + 9; c.fillStyle = '#b5653a'; c.fillRect(px, BASE - 4, 4, 4); c.fillStyle = '#4f8a3c'; c.fillRect(px - 1, BASE - 8, 6, 4); c.fillStyle = FLOWER[Math.floor(r() * FLOWER.length)]; c.fillRect(px + 1, BASE - 9, 2, 2); }
      if (r() < .35) { const tx = dx === x0 + 3 ? x1 - 7 : x0 + 2; c.fillStyle = '#4a5a4a'; c.fillRect(tx, BASE - 7, 5, 7); c.fillStyle = '#3a483a'; c.fillRect(tx - 1, BASE - 8, 7, 2); }
    }
    if (f.label) {   // 故事地點的門牌
      c.font = 'bold 8px "Microsoft JhengHei", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const tw = c.measureText(f.label).width + 6;
      c.fillStyle = '#fff6e0'; c.fillRect(x0 + w / 2 - tw / 2, gy - 12, tw, 10);
      c.strokeStyle = '#5a3a28'; c.lineWidth = 1; c.strokeRect(x0 + w / 2 - tw / 2 + .5, gy - 11.5, tw - 1, 9);
      c.fillStyle = '#5a3a28'; c.fillText(f.label, x0 + w / 2, gy - 7);
    }
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x0, top - 5, 1, BASE - top + 5);   // 與隔壁的分界
  }
}
// 小姆家的外觀：三層樓紅磚 loft，黑框大格子窗、黑色玻璃大門、雨遮、壁燈、黑色花箱
function drawLoft(c, f, x0, x1, w) {
  const R = (x, y, ww, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(h)); };
  const top = BASE - 24 - 2 * 20, cx = x0 + w / 2;
  R(x0, top, w, BASE - top, '#a4473a');
  for (let y = top + 2, row = 0; y < BASE; y += 3, row++) {             // 磚塊
    R(x0, y, w, 1, 'rgba(70,25,15,.28)');
    for (let x = x0 + (row % 2) * 3; x < x1; x += 6) R(x, y - 2, 1, 2, 'rgba(70,25,15,.18)');
  }
  R(x0 - 1, top - 3, w + 2, 3, '#7a3428'); R(x0, top - 4, w, 1, '#5a2418');   // 女兒牆
  R(cx + w * .22, top - 9, 1, 6, '#2b2b2b');                                     // 屋頂上的小天線
  const grid = (gx, gy, gw, gh) => {                                            // 黑框格子窗
    R(gx - 1, gy - 1, gw + 2, gh + 2, '#151515');
    R(gx, gy, gw, gh, '#3e5466'); R(gx, gy, gw, Math.max(2, gh * .3), '#6f8ea6');
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(gx + gw * .2, gy); c.lineTo(gx + gw * .35, gy); c.lineTo(gx + gw * .15, gy + gh); c.lineTo(gx, gy + gh); c.fill();
    for (let x = gx + 3; x < gx + gw - 1; x += 3) R(x, gy, 1, gh, '#151515');
    for (let y = gy + 3; y < gy + gh - 1; y += 4) R(gx, y, gw, 1, '#151515');
    for (let x = gx + Math.round(gw / 3); x < gx + gw - 2; x += Math.round(gw / 3)) R(x, gy, 1, gh, '#0a0a0a');
  };
  const gw = Math.max(10, Math.floor(w * .36)), gl = x0 + w * .08, gr = x1 - w * .08 - gw;
  for (let fl = 0; fl < 2; fl++) { const gy = top + 5 + fl * 20; grid(gl, gy, gw, 13); grid(gr, gy, gw, 13); }
  R(gl - 1, top + 19, gw + 2, 1, '#8a3a2e'); R(gr - 1, top + 19, gw + 2, 1, '#8a3a2e');
  // 一樓：中間的大門、兩邊的窗
  const gy = BASE - 24;
  grid(gl + gw * .25, gy + 4, gw * .7, 11); grid(gr, gy + 4, gw * .9, 11);
  R(cx - 5, gy - 1, 10, 25, '#141414'); R(cx - 3, gy + 1, 6, 21, '#2e3a44');    // 黑色玻璃大門
  for (let y = gy + 4; y < BASE - 2; y += 4) R(cx - 3, y, 6, 1, '#141414');
  R(cx, gy + 1, 1, 21, '#141414'); R(cx + 2, gy + 12, 1, 2, '#c9c9c9');
  R(cx - 9, gy - 4, 18, 2, '#1b1b1b'); R(cx - 9, gy - 2, 18, 1, '#3a3a3a');     // 黑色雨遮
  for (const lx of [cx - 9, cx + 7]) { R(lx, gy + 5, 3, 5, '#1b1b1b'); R(lx + 1, gy + 6, 1, 3, '#ffd98a'); }   // 壁燈
  R(cx - 12, gy - 1, 2, 2, '#d63a2a');                                           // 紅色警鈴
  // 黑色花箱和灌木
  for (let x = x0 + 2; x < x1 - 6; x += 9) {
    if (Math.abs(x + 4 - cx) < 9) continue;
    R(x, BASE - 6, 8, 6, '#1d1d1d'); R(x, BASE - 6, 8, 1, '#3a3a3a');
    c.fillStyle = '#3f6a32'; c.beginPath(); c.ellipse(x + 4, BASE - 9, 4.5, 5, 0, 0, 7); c.fill();
    c.fillStyle = '#5a8a44'; c.beginPath(); c.ellipse(x + 3, BASE - 11, 2.5, 2.5, 0, 0, 7); c.fill();
  }
  if (f.label) {   // 門牌
    c.font = 'bold 7px "Microsoft JhengHei", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText(f.label).width + 6;
    R(cx - tw / 2, gy - 13, tw, 8, '#fff6e0'); c.fillStyle = '#5a3a28'; c.fillText(f.label, cx, gy - 9);
  }
  R(x0, top - 4, 1, BASE - top + 4, 'rgba(0,0,0,.35)');
}
function drawGap(c, f, seed) {
  const x0 = Math.round(f.x0 * PX), x1 = Math.round(f.x1 * PX), r = rng(seed);
  if (f.gap === 'park') {
    c.fillStyle = '#6fa04f'; c.fillRect(x0, BASE - 30, x1 - x0, 30);
    for (let x = x0 + 8; x < x1 - 4; x += 22 + r() * 18) {
      c.fillStyle = '#5a3a24'; c.fillRect(x - 2, BASE - 40, 4, 36);
      const pal = FOLIAGE[Math.floor(r() * FOLIAGE.length)];
      c.fillStyle = pal[0]; c.beginPath(); c.arc(x, BASE - 52, 18 + r() * 6, 0, 7); c.fill();
      c.fillStyle = pal[1]; c.beginPath(); c.arc(x - 5, BASE - 58, 9, 0, 7); c.arc(x + 7, BASE - 50, 7, 0, 7); c.fill();
      c.fillStyle = pal[2]; for (let i = 0; i < 6; i++) c.fillRect(x - 14 + r() * 28, BASE - 4 + r() * 3, 2, 1);
    }
    c.fillStyle = '#1e1e1e'; c.fillRect(x0, BASE - 12, x1 - x0, 1);
    for (let x = x0; x < x1; x += 3) c.fillRect(x, BASE - 13, 1, 13);
  } else {
    c.fillStyle = '#a89f8c'; c.fillRect(x0, BASE - 20, x1 - x0, 20);
    if (x1 - x0 > 20 && r() < .6) {
      const x = x0 + (x1 - x0) / 2;
      c.fillStyle = '#5a3a24'; c.fillRect(x - 1, BASE - 30, 3, 26);
      c.fillStyle = FOLIAGE[Math.floor(r() * FOLIAGE.length)][0]; c.beginPath(); c.arc(x, BASE - 36, 11, 0, 7); c.fill();
    }
    c.strokeStyle = 'rgba(90,90,90,.8)'; c.lineWidth = 1;
    for (let x = x0; x < x1; x += 4) { c.beginPath(); c.moveTo(x, BASE - 16); c.lineTo(x + 4, BASE); c.moveTo(x + 4, BASE - 16); c.lineTo(x, BASE); c.stroke(); }
    c.fillStyle = '#777'; c.fillRect(x0, BASE - 17, x1 - x0, 1);
  }
}
const FOLIAGE = [   // 秋天的威廉斯堡（十一月）
  ['#d9822b', '#f0a948', '#b8452a'], ['#e8b04a', '#f6d06a', '#c9822b'], ['#b8452a', '#d9622f', '#e8b04a'],
  ['#7a9a3a', '#a8b84a', '#d9a33a'], ['#c96a2b', '#e89a3a', '#8a3a24'],
];
const CAT = {
  mu:   { body: '#fbf9f4', saddle: '#4a342a', mask: '#4a342a', blaze: true, ear: '#3e2a20', tail: '#3e2c24', eye: '#5b9fd6', almond: true, fluffy: true, scale: 1.08 },   // 海豹色雙色布偶貓
  fu:   { body: '#fbfbfb', spots: [[-3, -9, 4, '#222'], [5, -6, 3, '#222']], headSpot: '#222', ear: '#222', tail: '#222', eye: '#d4a400' },
  ju:   { body: '#f2a541', stripes: '#d17d1f', ear: '#d17d1f', tail: '#e48f2a', eye: '#5fb760', scale: 1.15, fat: 1.35 },
  hua:  { body: '#fbf7f0', spots: [[-4, -9, 4, '#e08a3c'], [4, -6, 3.5, '#2b2b2b']], headSpot: '#e08a3c', ear: '#2b2b2b', tail: '#e08a3c', eye: '#d4a400', scale: .95 },
  hua2: { body: '#fbf7f0', spots: [[-4, -8, 3.5, '#2b2b2b'], [5, -9, 3.5, '#e08a3c']], headSpot: '#2b2b2b', ear: '#e08a3c', tail: '#2b2b2b', eye: '#5fb760', scale: .9 },
  niu:  { body: '#fbfbfb', spots: [[-5, -8, 5, '#1d1d1d'], [3, -10, 4, '#1d1d1d'], [7, -5, 2.5, '#1d1d1d']], headSpot: '#1d1d1d', ear: '#1d1d1d', tail: '#1d1d1d', eye: '#e0b000', scale: 1.35 },
  mimi: { body: '#9b9b9b', stripes: '#6e6e6e', ear: '#6e6e6e', tail: '#7a7a7a', eye: '#7cc46a' },
  hei:  { body: '#2a2a2a', ear: '#1a1a1a', tail: '#2a2a2a', eye: '#f0c419' },
  hu:   { body: '#a5793f', stripes: '#5e3f1c', ear: '#5e3f1c', tail: '#8a6230', eye: '#7cc46a' },
  dog:  { body: '#d98f4a', ear: '#b86f2e', tail: '#f3e2c8', eye: '#222', scale: 1.15 },
};
const PAL_NAME = { mu: '小姆', fu: '阿福', ju: '胖橘', hua: '三花貓', hua2: '三花貓2' };
function ell(x, y, rx, ry) { G.beginPath(); G.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2); G.fill(); }
function tri(a, b, c, d, e, f) { G.beginPath(); G.moveTo(a, b); G.lineTo(c, d); G.lineTo(e, f); G.fill(); }
let PASS = 'all';   // 'shadow'：只畫影子；'body'：只畫身體（給描邊用）
function shade(rx, ry) { if (PASS !== 'body') { G.fillStyle = 'rgba(70,35,10,.25)'; ell(0, 0, rx, ry); } return PASS === 'shadow'; }
const blinking = t => (t % 3.9) < .13;
function catHead(p, hx, hy, t) {
  const tw = (t % 5.3) < .18 ? 2 : 0;   // 偶爾抖一下耳朵
  G.fillStyle = p.ear;
  tri(hx - 6, hy - 4, hx - 4, hy - 12 + tw, hx, hy - 5);
  tri(hx, hy - 5, hx + 4, hy - 12, hx + 6, hy - 3);
  G.fillStyle = '#f1a7b0'; tri(hx - 4.6, hy - 5, hx - 3.9, hy - 9.5 + tw, hx - 1.6, hy - 5.4); tri(hx + 1.4, hy - 5.2, hx + 3.8, hy - 9.5, hx + 4.8, hy - 4);
  G.fillStyle = p.body; ell(hx, hy, 7.5, 6.5);
  if (p.headSpot) { G.fillStyle = p.headSpot; ell(hx - 3, hy - 3, 3.5, 3); }
  if (p.blaze) {   // 深棕色面罩 + 中間白色倒 V + 白色嘴邊
    G.fillStyle = p.mask; ell(hx, hy - 1.8, 7.5, 5);
    G.fillStyle = p.body; tri(hx + .8, hy - 6.5, hx - 2.2, hy + 2.5, hx + 5, hy + 2.5);
    ell(hx + 2.5, hy + 3, 5, 3);
  } else if (p.mask) { G.fillStyle = p.mask; ell(hx + 1, hy - 1, 5.5, 3.5); }
  if (blinking(t)) {
    G.fillStyle = '#2b1a10'; G.fillRect(hx - 2, hy - 1, 3, 1); G.fillRect(hx + 2, hy - 1, 3, 1);
  } else if (p.almond) {   // 杏眼 + 一點點鬥雞眼（瞳孔往鼻子靠）
    const eye = (ex, rot, px) => {
      G.fillStyle = '#3a2418'; G.beginPath(); G.ellipse(ex, hy - 1, 2.2, 1.55, rot, 0, 7); G.fill();
      G.fillStyle = p.eye; G.beginPath(); G.ellipse(ex, hy - .95, 1.9, 1.3, rot, 0, 7); G.fill();
      G.fillStyle = '#16202a'; ell(ex + px, hy - .9, .85, 1.05);
      G.fillStyle = '#fff'; G.fillRect(ex + px - .9, hy - 1.9, .8, .8);
    };
    eye(hx - .6, .12, .7); eye(hx + 3.6, -.12, -.7);
  } else {
    G.fillStyle = p.eye; ell(hx - .5, hy - 1, 1.7, 1.9); ell(hx + 3.5, hy - 1, 1.7, 1.9);
    G.fillStyle = '#111'; ell(hx, hy - 1, .8, 1.2); ell(hx + 4, hy - 1, .8, 1.2);
    G.fillStyle = '#fff'; G.fillRect(hx - 1, hy - 2.5, 1, 1); G.fillRect(hx + 3, hy - 2.5, 1, 1);
  }
  G.fillStyle = 'rgba(255,120,130,.35)'; ell(hx + 1, hy + 2.6, 2, 1.1);   // 腮紅
  G.fillStyle = '#e88a9a'; ell(hx + 6.5, hy + 1.5, 1.3, 1);
}
function drawCat(x, y, p, dir, moving, t, k = 1, sit = false) {
  const s = (p.scale || 1) * k, fat = p.fat || 1;
  G.save(); G.translate(Math.round(x), Math.round(y)); G.scale(dir * s, s);
  if (shade(12 * fat, 4)) return G.restore();
  G.lineCap = 'round';
  if (sit && !moving) {   // 坐著：尾巴繞在腳邊，慢慢呼吸
    const br = Math.sin(t * 2.2) * .4;
    G.strokeStyle = p.tail; G.lineWidth = p.fluffy ? 6.5 : 4;
    G.beginPath(); G.moveTo(-6 * fat, -3); G.quadraticCurveTo(-15 * fat, -2, -13 * fat, -10 + Math.sin(t * 1.7) * 2.5); G.stroke();
    G.fillStyle = p.body; ell(-1, -9 - br / 2, 8 * fat, 9 + br);
    G.fillRect(2, -8, 3, 8); G.fillRect(5.5, -8, 3, 8);
    if (p.saddle) { G.fillStyle = p.saddle; ell(-4, -10.5 - br / 2, 5.5, 8); }
    if (p.fluffy) { G.fillStyle = p.body; ell(4, -11, 4.5, 5.5); tri(1, -6, 4, -2, 7, -6); }   // 胸前的蓬毛
    if (p.stripes) { G.strokeStyle = p.stripes; G.lineWidth = 2; for (const sx of [-6, -2]) { G.beginPath(); G.moveTo(sx, -15); G.lineTo(sx + 1, -9); G.stroke(); } }
    if (p.spots) for (const [sx, sy, r, c] of p.spots) { G.fillStyle = c; ell(sx * .6 - 1, sy - 2, r * .85, r * .8); }
    catHead(p, 4, -21 - br / 2, t);
    return G.restore();
  }
  const bob = moving ? Math.abs(Math.sin(t * 12)) * 2 : 0, lg = moving ? Math.sin(t * 12) * 2 : 0, br = moving ? 0 : Math.sin(t * 2.2) * .4;
  G.fillStyle = p.body;
  [[-7, lg], [-3, -lg], [4, lg], [8, -lg]].forEach(([lx, o]) => G.fillRect(lx - 1.5, -6 + o * .5, 3, 6));
  G.strokeStyle = p.tail; G.lineWidth = p.fluffy ? 6.5 : 4;
  G.beginPath(); G.moveTo(-9 * fat, -9 - bob); G.quadraticCurveTo(-18 * fat, -11 - bob, -15 * fat, -21 - bob + Math.sin(t * 3) * 2); G.stroke();
  if (p.fluffy) { G.fillStyle = p.tail; ell(-15 * fat, -21 - bob + Math.sin(t * 3) * 2, 3.8, 3.8); }
  G.fillStyle = p.body; ell(0, -9 - bob - br / 2, 11 * fat, 6.5 * Math.sqrt(fat) + br);
  if (p.saddle) { G.fillStyle = p.saddle; ell(-2, -11.5 - bob, 9.5, 4.6); ell(-8, -9.5 - bob, 4, 4.2); }   // 背上一大片深棕色
  if (p.fluffy) { G.fillStyle = p.body; ell(8, -9 - bob, 4.5, 5); tri(-4, -4 - bob, -1, -1 - bob, 2, -4 - bob); tri(2, -4 - bob, 5, -1 - bob, 8, -4 - bob); }
  if (p.stripes) { G.strokeStyle = p.stripes; G.lineWidth = 2; for (const sx of [-5, -1, 3]) { G.beginPath(); G.moveTo(sx, -14 - bob); G.lineTo(sx + 1, -8 - bob); G.stroke(); } }
  if (p.spots) for (const [sx, sy, r, c] of p.spots) { G.fillStyle = c; ell(sx, sy - bob, r, r * .8); }
  catHead(p, 10, -17 - bob, t);
  G.restore();
}
// 跳躍的動作：蹲低 → 扭屁股 → 伸長身體跳起來 → 落地壓扁一下
function drawRat(x, y, dir, t, k = 1) {
  const bob = Math.abs(Math.sin(t * 14)) * 1.5;
  G.save(); G.translate(Math.round(x), Math.round(y)); G.scale(dir * 1.2 * k, 1.2 * k);
  if (shade(14, 4)) return G.restore();
  G.strokeStyle = '#d9a0a0'; G.lineWidth = 2.5; G.lineCap = 'round';
  G.beginPath(); G.moveTo(-11, -6); G.quadraticCurveTo(-24, -2 + Math.sin(t * 6) * 3, -28, -10); G.stroke();
  G.fillStyle = '#6e6a66'; ell(0, -8 - bob, 13, 7);
  G.fillStyle = '#5c5854'; ell(12, -10 - bob, 7, 5);
  G.beginPath(); G.moveTo(16, -12 - bob); G.lineTo(23, -9 - bob); G.lineTo(16, -7 - bob); G.fill();
  G.fillStyle = '#d9a0a0'; ell(9, -15 - bob, 3, 3); ell(23, -9 - bob, 1.4, 1.4);
  G.fillStyle = '#ff3b30'; ell(15, -11 - bob, 1.6, 1.6);
  G.restore();
}
function shadeColor(hex, f) {
  const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
function drawHuman(x, y, look, dir, moving, t, k = 1) {
  const lg = moving ? Math.sin(t * 9) * 3 : 0, bob = moving ? Math.abs(Math.cos(t * 9)) : Math.sin(t * 2) * .3;
  if (INSIDE) k *= 1.9;   // 室內鏡頭比較近，人要畫大一點
  G.save(); G.translate(Math.round(x), Math.round(y)); G.scale(dir * k, k);
  if (shade(10, 4)) return G.restore();
  const sh = look.shirt, dark = shadeColor(sh, .75);
  G.fillStyle = '#2b2220'; G.fillRect(-5 + lg * .4, -2, 5, 2); G.fillRect(1 - lg * .4, -2, 5, 2);
  G.fillStyle = look.pants || '#3b3b48'; G.fillRect(-5 + lg * .3, -16, 4, 14); G.fillRect(1 - lg * .3, -16, 4, 14);
  const al = look.pockets ? 0 : lg;   // 手插口袋就不擺動
  G.save(); G.translate(-1, -33 - bob); G.rotate(-al * .12); G.fillStyle = dark; G.fillRect(-2, 0, 4, 13); G.restore();   // 後面的手
  if (look.long) { G.fillStyle = look.hair; G.fillRect(-8, -46 - bob, 7, 14); }
  if (look.bob) { G.fillStyle = look.hair; G.fillRect(-9, -47 - bob, 9, 12); }
  G.fillStyle = sh; G.beginPath(); G.roundRect(-8, -36 - bob, 16, look.coat ? 30 : 22, 4); G.fill();   // 長大衣會蓋到膝蓋
  if (look.check) {   // 千鳥格紋
    G.fillStyle = look.check;
    for (let yy = -34; yy < -7; yy += 2) for (let xx = -7 + (yy & 2 ? 1 : 0); xx < 8; xx += 2) G.fillRect(xx, yy - bob, 1, 1);
  }
  if (look.inner) { G.fillStyle = look.inner; G.fillRect(-1, -36 - bob, 5, 4); G.fillStyle = shadeColor(sh, 1.35); G.fillRect(-2, -36 - bob, 1, 5); G.fillRect(4, -36 - bob, 1, 5); }
  if (look.coat) { G.fillStyle = shadeColor(sh, .7); for (let yy = -30; yy < -8; yy += 6) G.fillRect(5, yy - bob, 1, 1); }
  if (look.scarf) { G.fillStyle = look.scarf; G.fillRect(-6, -36 - bob, 12, 3); G.fillRect(2, -34 - bob, look.coat ? 4 : 3, look.coat ? 18 : 7); }
  if (look.bag) { G.fillStyle = shadeColor(look.bag, .7); G.fillRect(-6, -36 - bob, 2, 12); G.fillStyle = look.bag; G.beginPath(); G.roundRect(-11, -26 - bob, 6, 8, 1); G.fill(); }
  G.save(); G.translate(1, -33 - bob); G.rotate(al * .12); G.fillStyle = sh; G.fillRect(-2, 0, 4, 12);
  if (look.check) { G.fillStyle = look.check; for (let yy = 1; yy < 12; yy += 2) G.fillRect(-1 + (yy & 2 ? 1 : 0), yy, 1, 1); }
  if (!look.pockets) { G.fillStyle = look.skin; G.fillRect(-2, 12, 4, 3); }
  if (look.cup) { G.fillStyle = '#f2efe6'; G.fillRect(-1, 9, 4, 5); G.fillStyle = '#8a5a32'; G.fillRect(-1, 11, 4, 1); }
  G.restore();
  G.fillStyle = look.skin; ell(0, -44 - bob, 8, 8.5);
  G.fillStyle = look.hair; G.beginPath(); G.arc(0, -46 - bob, 8.5, Math.PI, 0); G.fill(); G.fillRect(-8.5, -47 - bob, 5, 6);
  if (look.mid) { G.fillRect(-8.5, -47 - bob, 7, 7); G.fillRect(-2, -47 - bob, 3, 4); G.fillRect(0, -53 - bob, 6, 3); G.fillRect(5, -52 - bob, 3, 2); }   // 蓋住耳朵的中長髮、旁分瀏海
  if (look.bob) { G.fillRect(-9, -47 - bob, 7, 13); G.fillRect(2, -52 - bob, 7, 3); G.fillRect(7, -50 - bob, 2, 6); }    // 及肩短髮
  if (look.hat) { G.fillStyle = look.hat; G.beginPath(); G.arc(0, -48 - bob, 8.8, Math.PI, 0); G.fill(); G.fillRect(-9, -49 - bob, 18, 2); G.fillStyle = '#fff'; ell(0, -57 - bob, 2, 2); }
  G.fillStyle = '#222';
  if (blinking(t + x * .01)) G.fillRect(3, -44 - bob, 3, 1); else ell(4, -44 - bob, 1.2, 1.4);
  G.fillStyle = 'rgba(255,120,120,.35)'; ell(4, -40.5 - bob, 2, 1);
  G.fillStyle = '#8a4a3a'; G.fillRect(5, -40 - bob, 2, 1);
  G.restore();
}
function drawPigeon(x, y, t, k = 1, fly = false) {
  G.save(); G.translate(Math.round(x), Math.round(y)); G.scale(k, k);
  if (fly) {
    if (PASS === 'shadow') return G.restore();
    const fl = Math.sin(t * 26) * 5;
    G.fillStyle = '#8e95a3'; ell(0, -6, 8, 4);
    G.fillStyle = '#6f7787'; tri(-4, -7, 3, -7, -1, -11 - fl);
    G.fillStyle = '#5f6878'; ell(7, -8, 3.5, 3.5); G.fillStyle = '#e09a3c'; ell(10.5, -7.5, 1.8, .9);
    return G.restore();
  }
  if (shade(7, 2.5)) return G.restore();
  const peck = Math.max(0, Math.sin(t * 4)) * 3;
  G.fillStyle = '#e09a3c'; G.fillRect(-2, -2, 1, 2); G.fillRect(1, -2, 1, 2);
  G.fillStyle = '#8e95a3'; ell(0, -6, 8, 5);
  G.fillStyle = '#6f7787'; ell(-2, -6, 5, 3);
  G.fillStyle = '#7c9a8e'; ell(5, -8 + peck * .5, 3, 2.5);
  G.fillStyle = '#5f6878'; ell(6, -10 + peck, 4, 4);
  G.fillStyle = '#e09a3c'; ell(10, -9 + peck, 2, 1);
  G.fillStyle = '#111'; G.fillRect(7, -11 + peck, 1, 1);
  G.restore();
}
function drawSquirrel(x, y, t, k = 1) {
  G.save(); G.translate(Math.round(x), Math.round(y)); G.scale(k, k);
  if (shade(8, 3)) return G.restore();
  G.fillStyle = '#9a6a3a'; ell(-8, -12 + Math.sin(t * 5), 6, 10);
  G.fillStyle = '#b07b45'; ell(0, -7, 6, 6); ell(5, -13, 4.5, 4.5);
  G.fillStyle = '#e8c79a'; ell(2, -6, 3, 4);
  G.fillStyle = '#111'; ell(7, -14, 1, 1);
  G.restore();
}

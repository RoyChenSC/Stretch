'use strict';
// 人物動畫：骨架用「關節角度」驅動（角度量自示範影片），四肢、軀幹、鞋子是固定的圖形，每一格只更新位置與旋轉
// 座標：viewBox 0 0 200 200，腳踝在地面時 y = 178；側面圖面向右（flip 時整個人左右相反）
// 角度：0＝朝下、正值往前（正面／背面圖為往畫面右）；軀幹 t：0＝直立、正值往前倒
//
// 連續動作 anim.flow＝關鍵姿勢陣列，用平滑曲線串成循環：
//   d 到下一個姿勢的秒數、s 目前是第幾步、t 軀幹、hd 頭部額外偏轉、ar 背部彎曲、sf 肩膀往前（側面）、ts 軀幹遠近縮短、tw 肩膀扭轉（側面）、sh 肩膀傾斜（正面）、tn 臉轉向（正面）
//   on [腳, x, y] 踩在地上的腳（0＝遠側／畫面左、1＝近側／畫面右）；L、A [遠側, 近側] 腿、手
//   每一肢：[上段角度, 下段角度, 上段長度比例, 下段長度比例]，或固定的位置 { p: [x, y] }（踩地、扶牆）
//   toe [遠側, 近側] 腳掌角度（0＝平放朝前，正值往下）、sole 看到鞋底的程度、w 各肌肉的濃度（對應 mus）
//   馬克操沿用舊寫法：hip、feet、hands 或 arm（手肘固定 90 度）、hw、mk
// anim.mus＝[[肌肉代號, 'n' 近側／'f' 遠側／'' 軀幹, 用 w 的第幾個濃度], …]；anim.stills＝分解圖用第幾個關鍵姿勢
const FIG = (() => {
  const L = { torso: 56, neck: 17, upper: 30, fore: 28, thigh: 40, shin: 40 };
  const GROUND = 182, FOOT_Y = 178;
  const NS = 'http://www.w3.org/2000/svg';
  const TAU = Math.PI * 2;

  const rad = (d) => d * Math.PI / 180;
  const deg = (r) => r * 180 / Math.PI;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const mix = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  const down = (a, n) => [Math.sin(rad(a)) * n, Math.cos(rad(a)) * n];
  const ang = (p, q) => deg(Math.atan2(q[0] - p[0], q[1] - p[1]));
  const near = (a, ref) => a + 360 * Math.round((ref - a) / 360);   // 取最接近 ref 的同一個方向
  const f1 = (v) => (Math.round(v * 10) / 10).toString();

  /* ---------- 骨架 ---------- */
  // 兩節反向運動學：從 p 伸到 q，a、b 為兩節長度，s 為彎曲方向
  function ik(p, q, a, b, s) {
    let dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 0.001;
    const max = a + b, k = max * 0.008, lim = max - k;   // 接近打直時平滑收斂，關節不會瞬間跳動
    if (d > lim) { const e = lim + k * (1 - Math.exp((lim - d) / k)); dx *= e / d; dy *= e / d; d = e; }
    const ux = dx / d, uy = dy / d;
    const al = Math.acos(Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d)))) * s;
    return [[p[0] + a * (ux * Math.cos(al) - uy * Math.sin(al)), p[1] + a * (ux * Math.sin(al) + uy * Math.cos(al))], [p[0] + dx, p[1] + dy]];
  }
  // 一肢：角度或固定位置 → [根部, 中間關節, 末端]
  function limb(p, m, l1, l2) {
    const a = l1 * m.sc[0], b = l2 * m.sc[1];
    if (m.a) { const j = add(p, down(m.a[0], a)); return [p, j, add(j, down(m.a[1], b))]; }
    const [j, e] = ik(p, m.p, a, b, m.b);
    return [p, j, e];
  }

  // 把各種寫法整理成同一種格式（hip、legs、arms 都算好）
  const ARM_D = deg(Math.atan2(L.fore, L.upper));
  function norm(k, view) {
    if (k._n) return k;
    const front = (view || k.view || 'side') !== 'side';
    const kb = k.kb || (front ? [1, -1] : [-1, -1]), eb = k.eb || (front ? [1, -1] : [1, 1]);
    const o = { _n: 1, view: view || k.view || 'side', d: k.d, s: k.s || 0, t: k.t || 0, hd: k.hd || k.head || 0, ar: k.ar || 0, sf: k.sf || 0, ts: k.ts || 1, tw: k.tw || 0,
      sh: k.sh || 0, tn: k.tn || 0, mk: k.mk || 0, toe: k.toe || [0, 0], sole: k.sole || [0, 0], w: k.w || k.hw || [], br: 0 };
    const one = (m, b) => (Array.isArray(m) ? { a: [m[0], m[1]], sc: [m[2] || 1, m[3] || 1] } : { p: m.p, sc: m.sc || [1, 1], b: m.b || b });
    o.legs = [0, 1].map((i) => one(k.L ? k.L[i] : { p: k.feet[i] }, kb[i]));
    o.arms = [0, 1].map((i) => one(k.A ? k.A[i] : k.arm ? [k.arm[i] - ARM_D, k.arm[i] - ARM_D + 90] : { p: k.hands[i] }, eb[i]));
    if (k.hip) o.hip = k.hip;
    else {   // 由踩在地上的腳往回推髖部位置，再把那隻腳固定住
      const [i, x, y = FOOT_Y] = k.on, m = o.legs[i];
      o.hip = [0, 0];
      const off = joints(o).legs[i];
      o.hip = [x - off[2][0], y - off[2][1]];
      o.legs[i] = { p: [x, y], sc: m.sc, b: m.a[1] <= m.a[0] ? -1 : 1 };
    }
    return o;
  }

  function joints(P) {
    const front = P.view !== 'side';
    const up = [Math.sin(rad(P.t)), -Math.cos(rad(P.t))], side = [-up[1], up[0]];
    const tl = L.torso * P.ts, at = (n, w) => [P.hip[0] + up[0] * n + side[0] * w, P.hip[1] + up[1] * n + side[1] * w];
    const neck = at(tl, 0), ht = P.t * (front ? 1 : 1) + P.hd;
    const nl = L.neck * (front ? 0.55 + 0.45 * P.ts : 1);
    const head = [neck[0] + Math.sin(rad(ht)) * nl, neck[1] - Math.cos(rad(ht)) * nl];
    const out = { neck, head, hipC: P.hip, legs: [], arms: [] };
    const sr = rad(P.sh);
    [0, 1].forEach((i) => {
      const g = i ? 1 : -1;
      const hip = front ? at(0, 9 * g) : P.hip;
      const sh = front ? at(tl - 9.5 * P.ts - Math.sin(sr) * 12.6 * g + P.br * 0.35, 12.6 * g * Math.cos(sr)) : at(tl - 4 + P.br * 0.35, P.sf - 13 * P.tw * g);
      out.legs.push(limb(hip, P.legs[i], L.thigh, L.shin));
      out.arms.push(limb(sh, P.arms[i], L.upper, L.fore));
    });
    return out;
  }
  const solve = (P) => joints(norm(P));

  /* ---------- 連續動作 ---------- */
  // 不會超出範圍的三次曲線（單調 Hermite）：停留處自然靜止，開始與結束都有緩衝
  const slopes = (v, d) => {
    const n = v.length, s = v.map((a, i) => a.map((x, j) => (v[(i + 1) % n][j] - x) / d[i]));
    return v.map((a, i) => a.map((_, j) => { const p = s[(i + n - 1) % n][j], q = s[i][j]; return p * q <= 0 ? 0 : 2 * p * q / (p + q); }));
  };
  const LIMBS = [['legs', 0], ['legs', 1], ['arms', 0], ['arms', 1]];
  function flowOf(anim) {
    if (anim._f) return anim._f;
    const keys = anim.flow.map((k) => norm(k, anim.view)), n = keys.length, d = keys.map((k) => k.d);
    const base = keys.map((k) => [...k.hip, k.t, k.hd, k.ar, k.ts, k.tw, k.sh, k.tn, k.mk, k.sf, ...k.toe, ...k.sole, ...k.w]);
    const sol = keys.map(joints);
    const lim = LIMBS.map(([g, i]) => {
      const a = keys.map((k, j) => { const [p, q, r] = sol[j][g][i], m = k[g][i]; return m.a ? [...m.a] : [ang(p, q), ang(q, r)]; });
      // 角度連續：固定位置的姿勢換算出來的角度，轉到最接近前一個姿勢的方向
      for (let j = 1; j < n; j++) if (!keys[j][g][i].a) a[j] = a[j].map((x, c) => near(x, a[j - 1][c]));
      if (!keys[0][g][i].a) { const nx = a.findIndex((_, j) => keys[j][g][i].a); if (nx > 0) a[0] = a[0].map((x, c) => near(x, a[nx][c])); }
      const v = a.map((x, j) => [...x, ...keys[j][g][i].sc]);
      const pt = keys.map((k) => k[g][i].p || null);
      const zero = [0, 0];
      const pm = pt.map((p, j) => {   // 固定位置之間的移動（例：腳在地上滑動）
        const q = pt[(j + 1) % n], o = pt[(j + n - 1) % n];
        if (!p || !q || !o) return zero;
        return p.map((x, c) => { const s0 = (x - o[c]) / d[(j + n - 1) % n], s1 = (q[c] - x) / d[j]; return s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1); });
      });
      return { v, m: slopes(v, d), pt, pm };
    });
    return (anim._f = { keys, n, d, base, m: slopes(base, d), lim, total: d.reduce((a, b) => a + b, 0) });
  }
  function flowAt(anim, sec) {
    const f = flowOf(anim);
    let t = ((sec % f.total) + f.total) % f.total, i = 0;
    while (i < f.n - 1 && t >= f.d[i]) t -= f.d[i++];
    const h = f.d[i], u = Math.min(1, t / h), j = (i + 1) % f.n, u2 = u * u, u3 = u2 * u;
    const A = 2 * u3 - 3 * u2 + 1, B = (u3 - 2 * u2 + u) * h, C = 3 * u2 - 2 * u3, D = (u3 - u2) * h;
    const cur = (v, m) => v[i].map((a, k) => A * a + B * m[i][k] + C * v[j][k] + D * m[j][k]);
    const b = cur(f.base, f.m), k = f.keys[i];
    const P = { _n: 1, view: k.view, s: k.s, hip: [b[0], b[1]], t: b[2], hd: b[3], ar: b[4], ts: b[5], tw: b[6], sh: b[7], tn: b[8], mk: b[9], sf: b[10],
      toe: [b[11], b[12]], sole: [b[13], b[14]], w: b.slice(15), br: Math.sin(sec * TAU / 3.6), legs: [], arms: [], label: anim._lab ? anim._lab[k.s] : '' };
    f.lim.forEach((l, q) => {
      const v = cur(l.v, l.m), sc = [v[2], v[3]];
      const both = l.pt[i] && l.pt[j];
      P[LIMBS[q][0]][LIMBS[q][1]] = both ? { p: cur(l.pt, l.pm), sc, b: k[LIMBS[q][0]][LIMBS[q][1]].b } : { a: [v[0], v[1]], sc };
    });
    return P;
  }
  // 頭比身體慢一點點跟上，動作不會像機器人
  function poseAt(anim, ms) {
    const sec = ms / 1000, P = flowAt(anim, sec);
    P.hd += (flowAt(anim, sec - 0.09).t - P.t) * 0.55;
    if (!anim.map) { const sw = 0.55 * Math.sin(sec * TAU / 5.3); P.t += 0.6 * P.br + sw; P.hd -= 0.8 * P.br + sw * 0.5; }   // 呼吸與站穩時的微動
    const s = joints(P);
    P.feet = s.legs.map((l) => l[2]); P.hands = s.arms.map((a) => a[2]);
    return P;
  }

  /* ---------- 圖形：每一段都在自己的座標畫（x 沿著骨頭往外、-y 為身體前側） ---------- */
  const SIDE = {
    thigh: 'M0,-8.8C9,-10.2 22,-9.2 33,-6.4C36,-5.8 38,-5.7 40,-5.7A5.7,5.7 0 0 1 40,5.7C36,5.5 32,5.7 27,7C18,9.4 8,9.8 0,9.2A9,9 0 0 1 0,-8.8Z',
    shin: 'M0,-5.7C7,-6 14,-5.1 22,-4.2C30,-3.5 35,-3.3 40,-3.2A3.3,3.3 0 0 1 40,3.4C35,3.4 31,4 26,5.7C19,8.8 10,9 4,6.6C2,5.9 1,5.7 0,5.7A5.7,5.7 0 0 1 0,-5.7Z',
    shorts: 'M-1,-10.2C8,-11.5 16,-11 24,-9.7L25,10C16,11.6 8,11.6 -1,10.6A10.4,10.4 0 0 1 -1,-10.2Z',
    hem: 'M22.6,-9.9L23.6,10.2', knee: 'M36.5,-3.6Q40.5,-4.6 43,-2.2',
    pelvis: 'M11,-9.4C5,-12.6 -6,-12.8 -9.4,-6.2C-11,-1 -9.4,7.4 -4,9.6C2,10.8 8,10.4 11,9.8Z',
  };
  const FRONT = {   // 正面、背面共用外形（+y 為內側）
    thigh: 'M0,-7C8,-9.6 22,-8.8 34,-6.4C37,-5.9 40,-5.8 40,-5.8A5.8,5.8 0 0 1 40,5.8C35,5.9 30,6.7 24,7.9C15,9.8 7,10.3 0,9.4A8.2,8.2 0 0 1 0,-7Z',
    shin: 'M0,-5.8C6,-7.4 14,-7.8 20,-6.2C28,-4.1 35,-3.5 40,-3.5A3.5,3.5 0 0 1 40,3.5C35,3.5 28,4.3 21,6.6C14,8.4 6,7.6 0,5.8A5.8,5.8 0 0 1 0,-5.8Z',
    shorts: 'M0,-7.4C6,-9.8 14,-10.6 24,-10.4L25,9.8C16,11.2 8,10.8 0,9.8A8.7,8.7 0 0 1 0,-7.4Z',
    hem: 'M22.6,-10.3L23.6,10', knee: 'M37,-3.4Q42.6,0 37,3.4',
    pelvis: 'M9,-11.6C3,-13 -4,-14.6 -8,-15L-10,0L-8,15C-4,14.6 3,13 9,11.6Z',
  };
  const SOCK = 'M29.5,-4.3L40,-3.8A3.8,3.8 0 0 1 40,4L29.5,5Z', STRIPE = 'M31.6,-4.2L31.8,4.6M33.6,-4.1L33.8,4.4';
  const UPPER = 'M0,-5.6C6,-6.3 14,-5.2 28,-4.2A4.2,4.2 0 0 1 28,4.2C18,5.2 8,6 0,5.6A5.6,5.6 0 0 1 0,-5.6Z';
  const FORE = 'M0,-4.2C8,-5 16,-3.7 27,-2.7A2.7,2.7 0 0 1 27,2.7C18,3.7 8,4.9 0,4.2A4.2,4.2 0 0 1 0,-4.2Z';
  const HAND = 'M25.6,-2.7C28.4,-3.7 32.4,-3.4 34,-1.7C35,-0.3 34.4,2.1 32.2,2.8C29.8,3.4 27.2,3.2 25.6,2.6Z', THUMB = 'M27.4,-2.5C28.6,-5 31,-5.6 31.6,-4.4C31.8,-3.4 30.6,-2.4 29.4,-1.6Z';
  const SLEEVE = 'M-0.5,-6.2C5,-7 10,-6.9 14.6,-6.5L15.2,6.6C10,7.2 4,7 -0.5,6.2A6.2,6.2 0 0 1 -0.5,-6.2Z';
  // 鞋子：原點在腳踝，x 往腳尖、y 往下
  const SHOE = `<path class="shoe" d="M-5.4,-2.6C-5.6,-4.9 -2.4,-5 0,-4.8L3.4,-4.5C5.2,-2.4 8.6,-1 12.2,0.2C15.2,1.1 16.4,2.6 16.2,4L-5.9,4C-6.3,1.6 -5.9,-0.6 -5.4,-2.6Z"/>
    <path class="shoe-s" d="M-6.1,2.8C1,3.8 9,3.7 16.3,3.2C16.8,4.8 15.8,5.6 14.4,5.6L-4.6,5.6C-6.1,5.6 -6.6,4.4 -6.1,2.8Z"/>
    <path class="shoe-l" d="M3.4,-3.4L6,-3.9M5.4,-2.2L8,-2.8M7.4,-1.2L10,-1.7"/><path class="shoe-a" d="M-2.6,2.2C0.4,1.6 3.4,0.2 5.4,-1.6M0.6,2.6C3.4,2 6,0.8 7.8,-0.6"/>`;
  const SHOE_F = `<path class="shoe" d="M-4,-3.6C-5.2,-1 -6.2,2 -5.7,4.4L5.7,4.4C6.2,2 5.2,-1 4,-3.6C2,-5 -2,-5 -4,-3.6Z"/>
    <path class="shoe-s" d="M-5.9,2.9C-2,4 2,4 5.9,2.9C6.3,4.7 5.6,5.6 4.4,5.6L-4.4,5.6C-5.6,5.6 -6.3,4.7 -5.9,2.9Z"/><path class="shoe-l" d="M-2.4,-2.2L2.4,-2.2M-2.8,-0.6L2.8,-0.6M-3,1L3,1"/>`;
  const SHOE_B = `<path class="shoe" d="M-3.9,-3.8C-4.9,-1 -5.3,2 -5,4.4L5,4.4C5.3,2 4.9,-1 3.9,-3.8C2,-4.8 -2,-4.8 -3.9,-3.8Z"/>
    <path class="shoe-s" d="M-5.2,3C-2,3.9 2,3.9 5.2,3C5.6,4.8 5,5.6 4,5.6L-4,5.6C-5,5.6 -5.6,4.8 -5.2,3Z"/><path class="shoe-a" d="M0,-3.4L0,1.6"/>`;
  const SOLE = `<path class="shoe-s" d="M-6.4,-3.4C-2.6,-5.6 2,-4.2 6,-4.9C11,-5.8 16.4,-4 17,0C17.2,4 12,5.4 7,4.6C2.4,3.8 -1.6,4.9 -5.4,3.6C-8.8,2.2 -9,-1.6 -6.4,-3.4Z"/>
    <path class="shoe-g" d="M-5,-2.6C-2.4,-3.8 1.4,-3 5,-3.5C10,-4.2 15,-2.8 15.4,0C15.4,2.8 11.4,3.9 7,3.2C2.6,2.5 -1.4,3.5 -4.6,2.4C-7,1.4 -7,-1.4 -5,-2.6Z"/>
    <path class="shoe-t" d="M-3.6,-1.4L-3,1.6M-0.6,-1.6L-0.2,1.7M3.4,-2L3.8,1.8M6.8,-2.3L7.2,2M10.2,-2.2L10.4,2"/>`;

  // 肌肉：[所在部位, 外形, 纖維線]；部位 th 大腿、sh 小腿、pe 骨盆、tr 軀幹（軀幹用 [沿脊椎比例, 前後位置] 的點）
  const MUS_SIDE = {
    quad: [['th', 'M4,-6.8C12,-9.8 24,-8.9 36,-5C32,-1.8 20,-0.4 10,-1.4C5,-2.2 3,-4.6 4,-6.8Z', 'M7,-6.6C16,-8.6 26,-7.4 34,-4.8M7,-5C16,-6.6 26,-5.6 34.5,-4M8,-3.4C16,-4.6 26,-4 33,-3.2']],
    ham: [['th', 'M3,3C12,1.2 24,1.2 37,3.6C31,6.4 22,8.8 12,9C5,8.8 1.6,6 3,3Z', 'M6,3.8C16,2.6 26,2.8 34.5,4M5.6,5.4C15,4.6 25,4.4 33,4.8M7,7.2C15,6.8 23,6.2 30,5.6']],
    ilio: [['th', 'M-3,-6.4C2,-9.4 9,-9.4 15,-8C11,-4.4 5,-2.8 -1,-2.6C-3.6,-3.4 -4,-5 -3,-6.4Z', 'M0,-6.4C5,-7.8 9,-7.8 12.6,-7.4M0,-4.6C4,-5.6 8,-6 11,-6.6'],
      ['tr', [[0.02, 8], [0.12, 8.4], [0.26, 6.6], [0.36, 2.4], [0.3, 0.6], [0.16, 2.4], [0.03, 4.4]], [[[0.04, 6.6], [0.16, 6.6], [0.32, 2.6]], [[0.05, 5], [0.16, 4.6], [0.3, 1.6]]]]],
    itb: [['th', 'M-4,-5C4,-5.6 10,-4 16,-2.2C24,-1.2 32,-0.8 40,-0.6L40,1.6C30,1.6 20,1.8 10,1.4C4,1 -3,0.6 -4,-5Z', 'M-1,-3.6C6,-3.6 11,-2.2 17,-0.9C25,-0.2 32,0.2 39,0.4M0,-1.6C8,-1 16,0.2 24,0.7']],
    gas: [['sh', 'M1.6,1.2C8,0.4 17,1.2 23.6,3.6C19.6,7.6 11,9 5,6.8C1.6,5.4 0.6,2.8 1.6,1.2Z', 'M4,2.2C10,1.8 16,2.6 21,3.8M4,3.8C9,3.6 14,4.2 19,5M5.4,5.4C9,5.8 13,6 16.4,6.2']],
    sol: [['sh', 'M13,3.2C20,2 26,1.6 32,1.9C29.6,4 25,6 20,7.2C16,7.8 11.8,5.6 13,3.2Z', 'M16,4C21,3 26,2.6 30,2.6M16.6,5.6C21,5 25,4 28.4,3.4']],
    ach: [['sh', 'M27,2.6C31,1.7 36,1.2 41,1.2L41,3.5C36,3.4 31,4 27.4,5.2Z', 'M29,3.2L40,2.3']],
    glute: [['pe', 'M9.6,-8.8C5,-12.4 -5.6,-12.6 -9,-6.2C-10.2,-2 -7,1.4 -2,0.6C4,-0.4 8.4,-4 9.6,-8.8Z', 'M7.6,-7.8C3,-9.4 -3,-8.8 -6.6,-4.8M6.6,-5.8C2.4,-7 -2,-6.4 -5.6,-2.6M4.6,-3.6C1.4,-4.4 -1.4,-3.8 -3.8,-1']],
    gmed: [['pe', 'M12.6,-7.4C14,-2.6 12.6,2.8 9.6,6C5.4,3.8 1.4,0.6 -0.8,-2.2C3,-5 7.8,-7 12.6,-7.4Z', 'M11,-5.6C7.6,-4.4 4,-3 1,-1.6M11.6,-2.4C8.4,-2 5,-1.6 2,-0.8M11,1C8,0.6 5.6,0.4 3.4,0.2M9.4,4C7.6,3 6,2 4.6,1.2']],
    piri: [['pe', 'M4.4,-9.6C4,-5.4 1.6,-1.6 -1.6,1.4C-3.4,0.4 -4.4,-1 -4.6,-2.4C-3.2,-5.4 -0.4,-8 4.4,-9.6Z', 'M2.8,-8C1,-5 -1,-2.2 -2.8,-0.4M1.4,-7.4C-0.4,-5.2 -2.2,-3 -3.6,-1.8']],
    abs: [['tr', [[0.06, 8.6], [0.24, 9], [0.42, 9.6], [0.6, 10.2], [0.6, 6], [0.42, 5.4], [0.24, 5], [0.06, 4.6]], [[[0.18, 9], [0.18, 4.8]], [[0.32, 9.4], [0.32, 5.2]], [[0.46, 9.8], [0.46, 5.6]]]]],
    obl: [['tr', [[0.08, 5], [0.2, 5.4], [0.4, 5.4], [0.56, 3], [0.5, -4.4], [0.32, -5.6], [0.12, -5]], [[[0.12, 3.6], [0.26, 0], [0.4, -4.6]], [[0.22, 4.4], [0.34, 1], [0.48, -3.4]], [[0.34, 4.6], [0.44, 2], [0.53, -0.8]]]]],
    ribs: [['tr', [[0.4, 5.8], [0.56, 7], [0.76, 4.4], [0.8, -2], [0.68, -6.6], [0.5, -6.4], [0.42, -1]], [[[0.48, 6], [0.52, 0], [0.5, -5.4]], [[0.58, 6.2], [0.62, 0], [0.58, -5.8]], [[0.68, 5], [0.71, -0.4], [0.67, -5.4]]]]],
    ere: [['tr', [[0.02, -9.6], [0.2, -8], [0.45, -8.2], [0.6, -9.4], [0.58, -5], [0.42, -3.8], [0.2, -3.6], [0.02, -4.8]], [[[0.05, -8], [0.24, -6.6], [0.55, -7.8]], [[0.05, -6.2], [0.24, -5], [0.54, -6]]]]],
    tho: [['tr', [[0.5, -8.4], [0.7, -10], [0.88, -8.4], [0.92, -4], [0.8, -2.4], [0.62, -3.4]], [[[0.56, -7.4], [0.7, -8.4], [0.86, -7]], [[0.6, -5.4], [0.72, -6], [0.87, -4.8]]]]],
  };
  const MUS_FRONT = {
    quad: [['th', 'M3,-7.6C14,-9.4 26,-7.4 36,-4.4C37.6,-1 37,2.6 35,4.2C26,5 14,3.6 5,1C1.6,-1.6 1.4,-5 3,-7.6Z', 'M6,-6C16,-7 26,-5.4 34,-3.2M5.6,-3.6C16,-3.8 26,-2.4 35,-0.6M7,-1C16,-0.2 26,1.6 34,2.4']],
    add: [['th', 'M-4,8.6C6,10.4 20,8.2 35,5C27,1.6 14,-1.4 3,-1C-2.4,1.2 -5.2,5 -4,8.6Z', 'M-1,7.4C8,8.2 20,6.8 31,4.6M0,5C9,5.6 19,4.8 28,3.4M2,2.4C9,2.6 16,2.6 22,2.2']],
    itb: [['th', 'M-5,-6.4C3,-9.4 15,-10 26,-8.2C32,-7 36,-6 39.6,-5.6L39.4,-3C30,-4.4 20,-5.2 10,-4.6C2,-3.8 -4,-2.6 -5,-6.4Z', 'M-2,-6.6C6,-8.4 18,-8.2 28,-6.6C32,-5.8 36,-5 39,-4.6M-2,-4.8C6,-6.4 14,-6.6 22,-6.2']],
    ilio: [['th', 'M-6,-2C0,-6.4 8,-7 14,-5.4C11,-1 5,2.4 -2,4C-6,3.4 -7.4,0.4 -6,-2Z', 'M-4,0C1,-3 7,-4.6 12,-4.8M-3,2C2,0 6,-1.6 9.6,-3']],
    gmed: [['pe1', 'M12,8.4C12.6,13 6,15.4 -3,15.4C-5,12.6 -4.6,9.6 -3,7.8C2,6.6 8,6.6 12,8.4Z', 'M9.6,9.4C5.6,10.4 1,12 -2.4,13.6M8.6,8C4.6,8.4 0.4,9.4 -3,11']],
    ere: [['tr2', [[0.04, 8.6], [0.2, 8], [0.4, 8.6], [0.4, 5], [0.2, 4.2], [0.04, 5]], [[[0.07, 7], [0.22, 6.2], [0.38, 6.8]]]]],
    obl: [['tr1', [[0.06, 10], [0.24, 9.4], [0.46, 10.6], [0.6, 11.6], [0.56, 6], [0.34, 4.4], [0.1, 5.6]], [[[0.12, 6.4], [0.28, 8], [0.44, 10]], [[0.24, 5.4], [0.38, 7.2], [0.54, 10]]]]],
  };
  const MUS_BACK = {
    ham: [['th', 'M4,-6.6C14,-8.2 26,-6.6 37,-4.4C37,-2 34,-0.6 31,-0.4C22,-0.2 12,-0.4 5,-1.2C2.4,-3 2.4,-5 4,-6.6ZM4,1C12,0.4 22,0.8 31,1C34,1.4 37,2.6 37,4.4C27,6.6 15,8.6 5,7.6C2,6 2,3 4,1Z', 'M7,-5.4C16,-6.4 26,-5 34,-3.6M7,-3C16,-3.4 25,-2.6 32,-2M7,3C16,2.6 25,2.6 32,2.6M7,5.8C16,6 25,5 33,4']],
    glute: [['pe1', 'M8,1C10,6 8,12 1,14C-6,15 -12,11 -11.4,5C-11,1.6 -7,0.6 -3,0.6Z', 'M6.4,3C3,6 -3,8.6 -9.4,8.4M6.4,6.4C3,9 -2,11 -7.4,11M4.4,10C2,11.6 -1,12.6 -4,12.8']],
    gmed: [['pe1', 'M13,4C14,9 10.6,13.4 5,14.8C2.4,12.6 2.6,9.4 4.4,6.6C7,4.4 10,3.4 13,4Z', 'M11,6C8.6,8 6.4,10.6 5,13M12,8.4C10,10 8,11.6 6.6,13.4']],
    add: [['th', 'M-3,9C6,10.6 20,8.4 34,5.2C26,3.4 12,3.6 2,4.4C-2.6,5.4 -4,7.4 -3,9Z', 'M0,8C9,8.6 20,7.2 30,5.2M2,6C9,6.2 17,5.6 24,5']],
    sol: [['sh', 'M17,-5.8C23,-5 28,-3.8 32,-2.6C29,-0.9 22,-1.2 17.4,-2.2ZM18,5.6C24,4.8 29,3.6 32,2.6C29,0.9 22,1.2 18,2.2Z', 'M19,-4.4C23,-3.8 27,-3 30,-2.4M19,4.2C23,3.8 27,3 30,2.4']],
    ach: [['sh', 'M26,-1.9C31,-1.5 36,-1.4 41,-1.6L41,1.6C36,1.4 31,1.5 26,1.9Z', 'M28,0L40,0']],
    piri: [['pe1', 'M4.6,1.6C5.6,5 5.6,9 6.4,13C4,13.4 1.8,13 0.6,12.2C0.4,8 1.6,4 4.6,1.6Z', 'M4.4,3.6C4.2,6.6 4.4,9.6 5,12.4M3,5.4C2.6,8 2.6,10 2.8,12.2']],
    ere: [['tr2', [[0.03, 7.4], [0.2, 6.2], [0.42, 6.8], [0.6, 7], [0.62, 2.4], [0.42, 1.4], [0.2, 1.4], [0.03, 1.8]], [[[0.06, 5.4], [0.24, 4.4], [0.56, 5.2]], [[0.06, 3.4], [0.24, 2.8], [0.56, 3.6]]]]],
    tho: [['tr2', [[0.56, 7.6], [0.72, 9.4], [0.88, 7.8], [0.94, 3.4], [0.8, 1.4], [0.6, 1.4]], [[[0.6, 5.6], [0.74, 7], [0.88, 5.6]], [[0.62, 3.4], [0.76, 4], [0.9, 3.4]]]]],
    gas: [['sh', 'M2,-5.4C9,-7.6 16,-7 21,-4.6C20,-1.6 14,-0.4 8,-0.4C3,-1 1,-3.4 2,-5.4ZM2,5.4C9,7.8 17,7.4 23,4.6C21,1.6 14,0.4 8,0.4C3,1 1,3.4 2,5.4Z', 'M5,-4.6C10,-5.6 15,-5 18.6,-3.8M5,-2.4C10,-2.8 14,-2.4 17,-2M5,4.6C10,5.8 16,5.2 20,3.8M5,2.4C10,2.8 14,2.4 18,2']],
  };
  const MUS = { side: MUS_SIDE, front: MUS_FRONT, back: MUS_BACK };

  // 頭部（局部座標：頭中心為原點、側面臉朝 +x）
  const HEAD = {
    side: `<ellipse class="ear" cx="-1.4" cy="1.6" rx="2.3" ry="3"/>
      <path class="skin" d="M-7.6,-3C-7.4,-8.4 -2.4,-10.8 2.6,-10.2C7,-9.6 9.2,-6.4 9.5,-3C9.6,-2 9.7,-1.4 10.1,-0.7C10.8,0.6 12,1.9 11.7,2.7C11.4,3.3 10.4,3.3 9.9,3.5C10.2,4.2 10.5,4.6 10.1,5.1C10.3,5.7 10.2,6.2 9.8,6.5C9.9,8.4 8.8,10 6.4,10.2C3.6,10.4 0.4,9.4 -2,7.8C-5.6,6.4 -7.6,1.8 -7.6,-3Z"/>
      <path class="jaw" d="M-2,7.6C0.4,9.4 3.4,10.4 6.4,10.2C3.8,9.2 1.4,7.4 0,5Z"/>
      <path class="hair" d="M-4.6,6.8C-9.4,5.4 -12.2,0.6 -11.4,-4.4C-10.4,-10.4 -4.6,-13.8 1.6,-13.4C5.4,-14.4 10.2,-11.6 10.8,-6.6C10.9,-5.6 10.4,-5 9.6,-5.4C7.8,-7.2 5,-7.8 2.4,-7.2C1.2,-5.6 0.4,-3.6 0.2,-1.4C-0.8,-2 -2.4,-1.8 -3.4,-0.4C-4,1.6 -3.4,3.4 -2.6,4.4C-3,5.6 -3.8,6.4 -4.6,6.8Z"/>
      <path class="hairl" d="M-8.6,-5.4C-7.4,-9.4 -3,-11.6 1.6,-11.2M-6.2,-4.4C-5.2,-7.2 -2.4,-9 0.8,-9"/>
      <ellipse class="ear" cx="-1.4" cy="1.6" rx="2" ry="2.7"/><path class="earin" d="M-1.6,0.1Q-0.2,1.6 -1.6,3.1"/>
      <g class="eyes"><ellipse class="eye" cx="6.2" cy="-0.8" rx="1" ry="1.5"/><circle class="glint" cx="6.6" cy="-1.3" r="0.4"/><path class="lash" d="M4.8,-2.1Q6.4,-3 7.7,-1.9"/></g>
      <path class="brow" d="M4.3,-4.1Q6.3,-5.3 8.4,-4.3"/><path class="mouth" d="M7.2,5.6Q8.6,6.5 10,5.3"/><circle class="blush" cx="4.4" cy="3.6" r="2"/>`,
    front: `<g class="ears"><ellipse class="ear" cx="-9.8" cy="1.2" rx="2.1" ry="2.9"/><ellipse class="ear" cx="9.8" cy="1.2" rx="2.1" ry="2.9"/></g>
      <path class="hair" d="M-10.4,2C-12.4,-7 -6.4,-13.4 0.4,-13.4C7,-13.4 12.2,-7 10.4,2C10,3 9.4,2 9,0L-9,0C-9.4,2 -10,3 -10.4,2Z"/>
      <path class="skin" d="M-9.2,-2C-9,-7.4 -4.8,-9 0,-9C4.8,-9 9,-7.4 9.2,-2C9.4,4.8 5.4,10.4 0,10.4C-5.4,10.4 -9.4,4.8 -9.2,-2Z"/>
      <path class="jaw" d="M-6.6,7C-3.6,9.4 3.6,9.4 6.6,7C4.8,9.4 2.6,10.4 0,10.4C-2.6,10.4 -4.8,9.4 -6.6,7Z"/>
      <path class="hair" d="M-9.8,-1.6C-10.2,-8.6 -5,-12.6 0.8,-12.4C6.4,-12.2 10.4,-8 9.8,-1.6C8.8,-4.4 7.6,-5.8 5.8,-6.6C3.8,-5.4 1,-5.4 -1.4,-6.4C-3.4,-5.2 -6,-5.4 -7.4,-6C-8.6,-4.8 -9.4,-3.4 -9.8,-1.6Z"/>
      <path class="hairl" d="M-7,-8.4C-4.6,-10.8 -0.6,-11.6 3,-10.8M-4,-7.8C-2.2,-9 0.4,-9.4 2.6,-9"/>
      <g class="face"><g class="eyes"><ellipse class="eye" cx="-3.7" cy="0" rx="1.05" ry="1.5"/><ellipse class="eye" cx="3.7" cy="0" rx="1.05" ry="1.5"/><circle class="glint" cx="-3.3" cy="-0.5" r="0.4"/><circle class="glint" cx="4.1" cy="-0.5" r="0.4"/>
      <path class="lash" d="M-5.2,-1.2Q-3.8,-2.2 -2.3,-1.3M2.3,-1.3Q3.8,-2.2 5.2,-1.2"/></g>
      <path class="brow" d="M-5.8,-3.4Q-3.8,-4.6 -1.9,-3.7M1.9,-3.7Q3.8,-4.6 5.8,-3.4"/><path class="nosel" d="M0.2,1Q-0.9,3.4 0.6,3.7"/>
      <path class="mouth" d="M-2.3,6Q0,7.8 2.3,6"/><circle class="blush" cx="-5.6" cy="3.6" r="1.9"/><circle class="blush" cx="5.6" cy="3.6" r="1.9"/></g>`,
    back: `<ellipse class="ear" cx="-9.8" cy="1.4" rx="2" ry="2.8"/><ellipse class="ear" cx="9.8" cy="1.4" rx="2" ry="2.8"/>
      <path class="skin" d="M-7,2C-6,8.4 -3,10.4 0,10.4C3,10.4 6,8.4 7,2Z"/>
      <path class="hair" d="M-9.8,1.6C-11.8,-7 -6.4,-13.2 0,-13.2C6.4,-13.2 11.8,-7 9.8,1.6C9,5.4 6.6,7.2 5,7C3.4,6.6 1.4,7.8 0,7.6C-1.4,7.8 -3.4,6.6 -5,7C-6.6,7.2 -9,5.4 -9.8,1.6Z"/>
      <path class="hairl" d="M-6.6,-7.4C-4.4,-10.2 -0.4,-11.2 3.2,-10.4M-1,-9C-0.4,-5 0.6,-1 0,4"/>`,
  };

  /* ---------- 道具、記號 ---------- */
  function propSvg(p) {
    const H = GROUND + 1;
    switch (p.type) {
      case 'wall': return `<g class="prop"><rect x="${p.x}" y="${p.y}" width="11" height="${H - p.y}" rx="2"/><path class="pl" d="M${p.x + 3},${p.y + 3}V${H - 2}"/></g>`;
      case 'rail': return `<g class="prop">${p.posts.map((x) => `<rect x="${x - 2.5}" y="${p.y}" width="5" height="${H - p.y}" rx="2.5"/>`).join('')}
        <rect x="${p.x1}" y="${p.y - 2.5}" width="${p.x2 - p.x1}" height="5.4" rx="2.7"/><rect x="${p.x1 + 2}" y="${p.y + 42}" width="${p.x2 - p.x1 - 4}" height="3.6" rx="1.8"/><path class="pl" d="M${p.x1 + 4},${p.y - 1}H${p.x2 - 4}"/></g>`;
      case 'pole': return `<g class="prop"><rect x="${p.x - 5}" y="${p.y}" width="10" height="${H - p.y}" rx="4"/><path class="pl" d="M${p.x - 2},${p.y + 4}V${H - 3}"/></g>`;
      case 'mat': return `<rect class="prop mat" x="${p.x}" y="${GROUND - 1.6}" width="${p.w}" height="4.6" rx="2.3"/>`;
      default: return '';
    }
  }
  // 角度記號：box 淡色塊（直角、扇形）、guide 虛線、txt [x, y, 文字]
  function markSvg(m) {
    if (!m) return '';
    return `<g class="mk">${m.guide ? `<path class="mk-guide" d="${m.guide}"/>` : ''}${m.box.map((d) => `<path class="mk-box" d="${d}"/>`).join('')}
      ${m.txt.map(([x, y, t]) => `<text class="mk-txt" x="${x}" y="${y}">${t}</text>`).join('')}</g>`;
  }
  // 移動路線：腳（nF、fF）或手（nH、fH）、膝（nK）、髖（hip）、頭（head）在兩個關鍵姿勢之間走過的曲線
  function trailSvg(anim, uid) {
    const tr = anim.trail, [a, b] = tr, id = tr[2] || 'nF', d = anim.flow.map((k) => k.d);
    const at = (i) => d.slice(0, i).reduce((x, y) => x + y, 0), t0 = at(a), t1 = at(b), pt = [];
    for (let i = 0; i <= 28; i++) {
      const s = joints(flowAt(anim, t0 + (t1 - t0) * i / 28 - (i === 28 ? 1e-4 : 0)));
      const k = id[0] === 'n' ? 1 : 0;
      pt.push(id === 'hip' ? s.hipC : id === 'head' ? s.head : id[1] === 'H' ? s.arms[k][2] : s.legs[k][id[1] === 'K' ? 1 : 2]);
    }
    return `<polyline class="trail" points="${pt.map((p) => p.map(f1).join(',')).join(' ')}" marker-end="url(#ah${uid})"/>`;
  }

  /* ---------- 建立圖形 ---------- */
  const shaded = (cls, d, g, uid) => `<path class="${cls}" d="${d}"/><path class="sd" d="${d}" fill="url(#${g}${uid})"/>`;
  let seq = 0;

  // still：只畫一個姿勢（分解圖用），不畫移動路線
  function create(anim0, still) {
    const view = anim0.view || 'side', uid = ++seq, S = view === 'side' ? SIDE : FRONT, mus = anim0.mus || [];
    const anim = anim0._ready || (anim0._ready = { ...anim0, view, _lab: (anim0.labels || []).map((t, i) => `${'①②③④⑤'[i]} ${t}`) });
    if (!anim.poses) anim.poses = anim.stills.map((i, n) => ({ ...norm(anim.flow[i], view), s: n, label: anim._lab[n] }));
    const pad = anim0.pad || 0, wide = !!anim0.wide;   // 馬克操：說明文字放在圖外，人物可以大一點
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', wide ? '13 6 174 184' : `${f1(-0.4464 * pad)} ${-24 - pad} ${f1(200 + 0.8928 * pad)} ${224 + pad}`);
    svg.setAttribute('class', `fig ${view}${wide ? ' flow' : ''}`);
    svg.setAttribute('aria-hidden', 'true');
    const M = MUS[view], capK = 1 + 0.004464 * pad;   // capK：畫面範圍縮放時，說明文字維持一樣大
    // 肌肉圖形：放進所在的部位，跟著一起動
    const muIn = (part, side) => mus.map(([id, w, n], j) => [id, w, n === undefined ? j : n]).map(([id, w, i]) => (!M[id] ? '' : M[id].filter((x) => x[0] === part && (part.length > 2 || part === 'pe' || part === 'tr' || w === side)).map((x) => ((s) => (anim0.map && x[0] === 'pe1' ? `${s}<g transform="scale(1,-1)">${s}</g>` : s))(Array.isArray(x[1])
      ? `<g class="mu" data-i="${i}" data-tr="${id}"><path class="mu-g"/><path class="mu-b" fill="url(#mu${uid})"/><path class="mu-f"/></g>`
      : `<g class="mu" data-i="${i}"><path class="mu-g" d="${x[1]}"/><path class="mu-b" d="${x[1]}" fill="url(#mu${uid})"/><path class="mu-f" d="${x[2]}"/></g>`)).join(''))).join('');
    const flipY = (i) => (view !== 'side' && i === 0 ? ' transform="scale(1,-1)"' : '');   // 正面圖：左右腿的內外側相反
    const leg = (i) => { const c = i ? 'near' : 'far', w = i ? 'n' : 'f';
      return `<g class="${c} leg"><g class="shin"><g${flipY(i)}>${shaded('skin', S.shin, 'gl', uid)}<path class="sock" d="${SOCK}"/><path class="stripe" d="${STRIPE}"/>${muIn('sh', w)}</g></g>
        <g class="foot"><g class="f1">${view === 'side' ? SHOE : view === 'front' ? SHOE_F : SHOE_B}</g><g class="f2">${SOLE}</g></g>
        <g class="thigh"><g${flipY(i)}>${shaded('skin', S.thigh, 'gl', uid)}<path class="kn" d="${S.knee}"/>${shaded('shorts', S.shorts, 'gl', uid)}<path class="hem" d="${S.hem}"/>${muIn('th', w)}</g></g></g>`; };
    const arm = (i) => `<g class="${i ? 'near' : 'far'} arm"><g class="upper">${shaded('skin', UPPER, 'ga', uid)}</g>
        <g class="fore">${shaded('skin', FORE, 'ga', uid)}<path class="skin" d="${THUMB}"/><path class="skin" d="${HAND}"/><path class="fing" d="M30.6,-0.6L33.8,-0.5M30.6,1L33.4,1.2"/></g>
        <g class="sleeve">${shaded('shirt', SLEEVE, 'ga', uid)}<path class="hem" d="M13.2,-6.8L13.7,6.9"/></g></g>`;
    const pelvis = `<g class="pelvis">${shaded('shorts', S.pelvis, 'gt', uid)}</g>`;
    const torso = `<path class="skin neckp"/><g class="torso"><path class="shirt body"/><path class="sd body" fill="url(#gt${uid})"/><path class="fold"/><path class="collar"/>${muIn('tr', '')}${muIn('tr1', '')}${muIn('tr2', '')}</g><g class="pelvis pm">${muIn('pe', '')}${muIn('pe1', '')}</g>`;
    const head = `<g class="headg">${HEAD[view]}</g>`;
    const parts = view === 'side' ? [arm(0), leg(0), pelvis, leg(1), torso, head, arm(1)]
      : view === 'front' ? [leg(1), leg(0), pelvis, torso, arm(0), arm(1), head] : [arm(0), arm(1), leg(1), leg(0), pelvis, torso, head];
    svg.innerHTML = `<defs>
        <marker id="ah${uid}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="ahead"/></marker>
        <linearGradient id="gl${uid}" gradientUnits="userSpaceOnUse" x1="0" y1="-9" x2="0" y2="9"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#4A1E08" stop-opacity="0"/><stop offset="1" stop-color="#4A1E08" stop-opacity=".3"/></linearGradient>
        <linearGradient id="ga${uid}" gradientUnits="userSpaceOnUse" x1="0" y1="-5.4" x2="0" y2="5.4"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#4A1E08" stop-opacity="0"/><stop offset="1" stop-color="#4A1E08" stop-opacity=".28"/></linearGradient>
        <linearGradient id="gt${uid}" gradientUnits="userSpaceOnUse" x1="0" y1="-12" x2="0" y2="12"><stop offset="0" stop-color="#021" stop-opacity=".34"/><stop offset=".42" stop-color="#021" stop-opacity="0"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
        <linearGradient id="mu${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8A73"/><stop offset=".55" stop-color="#EE4B40"/><stop offset="1" stop-color="#C92A2A"/></linearGradient>
        <radialGradient id="fl${uid}"><stop offset="0" class="fl0"/><stop offset="1" class="fl1"/></radialGradient>
        <radialGradient id="sw${uid}"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".6" stop-color="#000" stop-opacity=".14"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      </defs>
      <ellipse cx="100" cy="${GROUND + 3}" rx="96" ry="11" fill="url(#fl${uid})" class="floor"/>
      <g class="who"${anim.flip ? ' transform="translate(200,0) scale(-1,1)"' : ''}>
      ${(anim.props || []).map(propSvg).join('')}
      <ellipse class="sha sha0" cy="${GROUND + 1.8}" ry="3.4" fill="url(#sw${uid})"/><ellipse class="sha sha1" cy="${GROUND + 1.8}" ry="3.4" fill="url(#sw${uid})"/><ellipse class="sha sha2" cy="${GROUND + 1.8}" ry="4.4" fill="url(#sw${uid})"/>
      ${anim.trail && (still === undefined || still === anim.trailStill) ? trailSvg(anim, uid) : ''}
      ${parts.join('')}
      ${anim.arrow && (still === undefined || still === anim.trailStill) ? `<path class="trail push" d="${anim.arrow}" marker-end="url(#ah${uid})"/>` : ''}
      </g>
      ${markSvg(anim.marks)}
      <text class="cap" x="${f1(6 * capK - 0.4464 * pad)}" y="${f1(17 * capK - 24 - pad)}" style="font-size:${f1(15 * capK)}px"></text>`;
    svg._map = !!anim0.map;
    svg._anim = still === undefined ? anim : null;
    if (svg._anim) watch(svg);
    draw(svg, anim.poses[still || 0]);
    return svg;
  }

  function q(svg) {
    if (svg._q) return svg._q;
    const g = (s) => svg.querySelector(s), all = (s) => [...svg.querySelectorAll(s)];
    const two = (f) => ['.far', '.near'].map(f);
    svg._q = {
      legs: two((c) => ({ thigh: g(`${c}.leg .thigh`), shin: g(`${c}.leg .shin`), foot: g(`${c}.leg .foot`), f1: g(`${c}.leg .f1`), f2: g(`${c}.leg .f2`) })),
      arms: two((c) => ({ upper: g(`${c}.arm .upper`), fore: g(`${c}.arm .fore`), sleeve: g(`${c}.arm .sleeve`) })),
      pelvis: all('.pelvis'), torso: g('.torso'), body: all('.torso .body'), fold: g('.fold'), collar: g('.collar'), neck: g('.neckp'), head: g('.headg'), eyes: g('.eyes'), face: g('.face'), ears: g('.ears'),
      sha: all('.sha'), mu: all('.mu').map((e) => ({ e, i: +e.dataset.i, tr: e.dataset.tr, part: e.closest('.pelvis') ? 'pe' : '' })), cap: g('.cap'), mk: g('.mk'),
    };
    return svg._q;
  }

  /* ---------- 每一格 ---------- */
  // 值沒變就不寫，減少重畫
  const sa = (el, k, v) => { const c = el._c || (el._c = {}); if (c[k] !== v) { c[k] = v; el.setAttribute(k, v); } };
  const so1 = (el, v) => { if (el._op !== v) { el._op = v; el.style.opacity = v; } };
  const f2 = (v) => Math.round(v * 100) / 100;
  const put = (el, p, a, sx = 1, sy = 1) => sa(el, 'transform', `translate(${f2(p[0])} ${f2(p[1])}) rotate(${f2(a)})${sx !== 1 || sy !== 1 ? ` scale(${sx.toFixed(3)} ${sy.toFixed(3)})` : ''}`);
  // 通過所有點的平滑封閉曲線（Catmull-Rom）
  function smooth(pt, open) {
    const n = pt.length, g = (i) => (open ? pt[Math.max(0, Math.min(n - 1, i))] : pt[(i + n) % n]);
    let d = `M${f2(pt[0][0])},${f2(pt[0][1])}`;
    for (let i = 0; i < (open ? n - 1 : n); i++) {
      const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2);
      d += `C${f2(b[0] + (c[0] - a[0]) / 6)},${f2(b[1] + (c[1] - a[1]) / 6)} ${f2(c[0] - (e[0] - b[0]) / 6)},${f2(c[1] - (e[1] - b[1]) / 6)} ${f2(c[0])},${f2(c[1])}`;
    }
    return open ? d : `${d}Z`;
  }
  // 軀幹外形：[沿脊椎比例, 前後（或左右）位置]
  const BODY_SIDE = [[-0.06, -11.2], [0.08, -10.4], [0.26, -8.4], [0.46, -8.8], [0.7, -10.8], [0.88, -8.8], [0.98, -4.8], [1.02, 0], [0.97, 4.6], [0.88, 8.8], [0.7, 11.8], [0.46, 10.2], [0.26, 9.6], [0.08, 10], [-0.06, 10.6], [-0.09, 0]];
  const BODY_FRONT = [[-0.08, -14.2], [0.08, -12.4], [0.28, -10.2], [0.5, -11.4], [0.7, -12.6], [0.84, -14.4], [0.94, -13.2], [1, -6.8], [0.985, 0], [1, 6.8], [0.94, 13.2], [0.84, 14.4], [0.7, 12.6], [0.5, 11.4], [0.28, 10.2], [0.08, 12.4], [-0.08, 14.2], [-0.11, 0]];

  function draw(svg, P0) {
    const P = norm(P0), s = joints(P), Q = q(svg), side = P.view === 'side';
    [0, 1].forEach((i) => {
      const [hip, knee, ankle] = s.legs[i], l = Q.legs[i];
      const a1 = 90 - ang(hip, knee), a2 = 90 - ang(knee, ankle);
      put(l.thigh, hip, a1, Math.max(0.2, Math.hypot(knee[0] - hip[0], knee[1] - hip[1]) / L.thigh), 1);
      put(l.shin, knee, a2, Math.max(0.12, Math.hypot(ankle[0] - knee[0], ankle[1] - knee[1]) / L.shin), 1);
      put(l.foot, ankle, P.toe[i]);
      const so = P.sole[i];
      so1(l.f1, so > 0.5 ? 0 : 1); so1(l.f2, so > 0.5 ? 1 : 0);
      const [sh, el, ha] = s.arms[i], a = Q.arms[i];
      const u = 90 - ang(sh, el), v = 90 - ang(el, ha), k1 = Math.max(0.25, Math.hypot(el[0] - sh[0], el[1] - sh[1]) / L.upper), k2 = Math.max(0.2, Math.hypot(ha[0] - el[0], ha[1] - el[1]) / L.fore);
      put(a.upper, sh, u, k1, 1); put(a.sleeve, sh, u, k1, 1); put(a.fore, el, v, k2, 1);
      // 腳下的影子：離地越高越淡越小
      const h = Math.max(0, Math.min(1, 1 - (FOOT_Y - ankle[1]) / 46)), e = Q.sha[i];
      sa(e, 'cx', f2(ankle[0] + (side ? 5 : 0))); sa(e, 'rx', f2(8 + 7 * h)); so1(e, (0.15 + 0.85 * h).toFixed(2));
    });
    const low = Math.max(0, Math.min(1, (s.hipC[1] - 90) / 70)), b = Q.sha[2];
    sa(b, 'cx', f2(s.hipC[0])); sa(b, 'rx', f2(26 + 14 * low)); so1(b, (0.35 + 0.5 * low).toFixed(2));

    // 軀幹：沿著脊椎彎曲（ar），吸氣時胸口微微撐開
    const T = L.torso * P.ts, br = P.br, wide = side ? 1 + 0.3 * Math.abs(P.tw) : 1;
    const at = (u, w) => {
      const c = side ? -P.ar * 4 * u * (1 - u) * (u > 0 && u < 1 ? 1 : 0) : 0, sl = side ? -P.ar * 4 * (1 - 2 * u) / L.torso : 0;
      const puff = u > 0.4 && u < 0.92 ? 1 + 0.035 * br : 1, tilt = side ? 0 : -Math.tan(rad(P.sh)) * w * Math.max(0, u);
      return [u * T - sl * w * wide * 0.7 + tilt, c + w * wide * puff];
    };
    const d = smooth((side ? BODY_SIDE : BODY_FRONT).map(([u, w]) => at(u, w)));
    Q.body.forEach((e) => sa(e, 'd', d));
    put(Q.torso, s.hipC, P.t - 90);
    Q.pelvis.forEach((e) => put(e, s.hipC, P.t - 90));
    sa(Q.fold, 'd', side ? smooth([at(0.06, -4), at(0.16, 1), at(0.2, 6)], 1) + smooth([at(0.78, 9), at(0.7, 4), at(0.68, 0)], 1)
      : smooth([at(0.08, -7), at(0.16, -3), at(0.18, 2)], 1) + smooth([at(0.5, 9), at(0.36, 7), at(0.24, 7.6)], 1));
    sa(Q.collar, 'd', side ? smooth([at(0.99, -4.4), at(0.965, 0.6), at(0.945, 5)], 1) : smooth([at(0.995, -6), at(P.view === 'front' ? 0.93 : 0.975, 0), at(0.995, 6)], 1));
    const hn = add(s.head, down(P.t + P.hd, side ? 5 : 3)), nk = mix(s.hipC, s.neck, 0.94);
    const vx = hn[0] - nk[0], vy = hn[1] - nk[1], vl = Math.hypot(vx, vy) || 1, nx = -vy / vl, ny = vx / vl;
    sa(Q.neck, 'd', `M${f2(nk[0] + nx * 4.9)},${f2(nk[1] + ny * 4.9)}L${f2(hn[0] + nx * 4.2)},${f2(hn[1] + ny * 4.2)}L${f2(hn[0] - nx * 4.2)},${f2(hn[1] - ny * 4.2)}L${f2(nk[0] - nx * 4.9)},${f2(nk[1] - ny * 4.9)}Z`);
    put(Q.head, s.head, P.t + P.hd);
    if (Q.face) {   // 正面圖轉頭：五官往轉的方向移，耳朵往反方向
      sa(Q.face, 'transform', `translate(${f2(P.tn * 4.6)} 0) scale(${(1 - 0.16 * Math.abs(P.tn)).toFixed(3)} 1)`);
      sa(Q.ears, 'transform', `translate(${f2(-P.tn * 2.4)} 0)`);
    }
    if (Q.eyes) sa(Q.eyes, 'transform', svg._ms % 4300 > 4170 ? 'translate(0 -0.7) scale(1 0.12)' : '');   // 眨眼

    // 肌肉：濃度跟著拉伸程度變化；軀幹上的肌肉跟著彎曲
    Q.mu.forEach((m) => {
      so1(m.e, (P.w[m.i] === undefined ? 1 : P.w[m.i]).toFixed(2));
      if (!m.tr) return;
      const def = MUS[P.view][m.tr].find((x) => Array.isArray(x[1])), k = m.e.children;
      const sg = def[0] === 'tr2' || svg._map ? [1, -1] : [1];
      const o = sg.map((g) => smooth(def[1].map(([u, w]) => at(u, w * g)))).join('');
      sa(k[0], 'd', o); sa(k[1], 'd', o);
      sa(k[2], 'd', sg.map((g) => def[2].map((l) => smooth(l.map(([u, w]) => at(u, w * g)), 1)).join('')).join(''));
    });
    if (Q.mk) so1(Q.mk, P.mk.toFixed(2));
    if (svg._onStep && svg._s !== P.s) { svg._s = P.s; svg._onStep(P.s); }   // 換到下一步時通知外面的說明文字
    const capEl = svg._capEl || Q.cap;   // _capEl：外部指定的說明文字位置
    if (capEl.textContent !== (P.label || '')) capEl.textContent = P.label || '';
  }

  /* ---------- 播放 ---------- */
  // 系統設定「減少動態效果」：不做連續動作，每 3 秒直接換到下一個步驟姿勢
  const reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function stepPose(anim, ms) { return anim.poses[Math.floor(ms / 3000) % anim.poses.length]; }

  // 會動的動畫都登記起來；IntersectionObserver 標記哪些在畫面上（捲到外面、所在頁面隱藏的都不畫）
  const live = new Set();
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => { es.forEach((e) => { e.target._vis = e.isIntersecting; }); if (es.some((e) => e.isIntersecting)) wake(); }, { rootMargin: '80px 0px' })
    : null;
  function watch(svg) { svg._vis = !io; live.add(svg); if (io) io.observe(svg); }

  let raf = 0, idle = 0;
  function wake() { if (idle) { clearTimeout(idle); idle = 0; raf = requestAnimationFrame(frame); } }   // 有動畫出現就立刻開始動
  let last = 0;
  function frame(now) {
    const dt = last ? Math.min(now - last, 100) : 0;   // 切回畫面時不要一次跳很多
    last = now;
    let drawn = 0;
    live.forEach((svg) => {
      if (!svg.isConnected) { live.delete(svg); if (io) io.unobserve(svg); return; }   // 已移除的動畫
      if (!svg._vis || (!io && svg.getClientRects().length === 0)) return;          // 看不到的不畫
      if (!svg._paused && !svg._hold) svg._ms = (svg._ms || 0) + dt;                // 暫停時停在目前姿勢
      draw(svg, svg._hold || (reduce.matches ? stepPose(svg._anim, svg._ms || 0) : poseAt(svg._anim, svg._ms || 0)));
      drawn++;
    });
    // 畫面上沒有動畫（首頁、紀錄、設定）時改成每 0.5 秒檢查一次，省電
    if (drawn) raf = requestAnimationFrame(frame);
    else { last = 0; idle = setTimeout(wake, 500); }
  }
  // 連續動作停在第 i 步；i 為 null 時從那一步繼續
  function hold(svg, i) {
    const an = svg._anim;
    svg._hold = i === null ? null : an.poses[i];
    if (i !== null) svg._ms = reduce.matches ? i * 3000 : an.flow.slice(0, an.stills[i]).reduce((a, k) => a + k.d, 0) * 1000;
    if (i !== null) draw(svg, svg._hold);   // 點了立刻停，不等下一格
  }
  function start() { if (!raf) raf = requestAnimationFrame(frame); }

  /* ---------- 肌肉圖：正面＋背面，[主要], [次要]，names＝{ 代號: [名稱, 位置] } ---------- */
  const MAP_AT = {   // 標線指到的位置（站立姿勢）
    front: { ilio: [90, 95], quad: [87, 122], add: [97, 116], itb: [80, 110], obl: [91, 74] },
    back: { tho: [108, 58], ere: [104, 84], gmed: [113, 91], piri: [107, 97], glute: [111, 102], ham: [111, 124], gas: [113, 150], sol: [115, 160], ach: [113, 172] },
  };
  function muscleMap([main, sub], names) {
    const all = [...main, ...sub], pose = { d: 1, s: 0, hip: [100, 99], L: [[-4, -2], [4, 2]], A: [[-15, -9], [15, 9]], w: all.map((_, i) => (i < main.length ? 1 : 0.5)) };
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 360 262'); svg.setAttribute('class', 'bodymap'); svg.setAttribute('aria-hidden', 'true');
    let lab = '';
    ['front', 'back'].forEach((view, v) => {
      const has = all.filter((id) => MUS[view][id]);
      const f = create({ view, map: 1, labels: [''], stills: [0], flow: [pose], mus: has.flatMap((id) => [[id, 'n', all.indexOf(id)], [id, 'f', all.indexOf(id)]]) }, 0);
      const K = 1.36, x0 = v ? 183 : 63;
      f.setAttribute('viewBox', '58 11 84 179');
      Object.entries({ x: x0, y: 0, width: 84 * K, height: 179 * K }).forEach(([a, b]) => f.setAttribute(a, b));
      svg.append(f);
      lab += `<text class="bm-t" x="${x0 + 42 * K}" y="258">${v ? '背面' : '正面'}</text>`;
      // 名稱排在外側，太靠近的往下錯開
      let last = -20;
      all.filter((id) => MAP_AT[view][id]).map((id) => ({ id, p: MAP_AT[view][id] })).sort((a, b) => a.p[1] - b.p[1]).forEach(({ id, p }) => {
        const px = f1(x0 + (p[0] - 58) * K), py = f1((p[1] - 11) * K), y = Math.max(+py, last + 18), tx = v ? 292 : 68; last = y;
        const c = main.includes(id) ? '' : ' sub';
        lab += `<path class="bm-l" d="M${px},${py}L${v ? tx - 12 : tx + 12},${f1(y)}H${v ? tx - 2 : tx + 2}"/><circle class="bm-d${c}" cx="${px}" cy="${py}" r="2.2"/><text class="bm-n${c}" x="${tx}" y="${f1(y + 4.4)}" text-anchor="${v ? 'start' : 'end'}">${names[id][0]}</text>`;
      });
    });
    const g = document.createElementNS(NS, 'g'); g.innerHTML = lab; svg.append(g);
    return svg;
  }

  return { create, draw, solve, norm, poseAt, start, hold, muscleMap, GROUND };
})();

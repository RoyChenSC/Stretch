'use strict';
// 小人動畫：用「關節目標位置＋兩節反向運動學」畫出姿勢，兩個（或多個）姿勢之間來回補間
// 座標：viewBox 0 0 200 200，地面 y = 182；側面圖面向右（+x）
// 姿勢欄位：
//   hip [x,y]、t 軀幹角度（0＝直立，正值往右／往前傾，度）
//   feet [[x,y],[x,y]]、hands [[x,y],[x,y]]：0＝遠側（淡色）、1＝近側（深色）；正面圖 0＝左、1＝右
//   kb／eb 膝、肘彎曲方向（-1 往前、1 往後），toe 腳掌角度（0＝平放朝前，正值往下＝墊腳）
//   head 頭部額外偏轉（度，用於回頭看）
// 連續動作（馬克操用）：anim.flow＝關鍵姿勢陣列，用平滑曲線串成循環，每個姿勢多了
//   arm [遠側, 近側] 手擺動的角度（0＝朝下、正值往前；手肘固定 90 度，不寫 arm 就用 hands）、d 到下一個姿勢的秒數、s 目前是第幾步、hw 各紅色部位的濃度（對應 hl）、mk 角度記號的濃度（0～1）
//   anim.stills＝分解圖用第幾個關鍵姿勢；anim.trail＝[起, 訖] 要畫移動路線的關鍵姿勢；anim.marks＝角度記號
const FIG = (() => {
  const L = { torso: 56, neck: 17, head: 11, upper: 26, fore: 25, thigh: 40, shin: 40, foot: 13 };
  const GROUND = 182;
  const NS = 'http://www.w3.org/2000/svg';

  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const rad = (d) => d * Math.PI / 180;
  const dirUp = (deg) => [Math.sin(rad(deg)), -Math.cos(rad(deg))];

  // 兩節反向運動學：從 p 伸到 target，a、b 為兩節長度，s 為彎曲方向
  function ik(p, target, a, b, s) {
    let dx = target[0] - p[0], dy = target[1] - p[1];
    let d = Math.hypot(dx, dy) || 0.001;
    const max = a + b - 0.01;
    if (d > max) { dx *= max / d; dy *= max / d; d = max; }
    const ux = dx / d, uy = dy / d;
    const cos = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d)));
    const al = Math.acos(cos) * s;
    const jx = p[0] + a * (ux * Math.cos(al) - uy * Math.sin(al));
    const jy = p[1] + a * (ux * Math.sin(al) + uy * Math.cos(al));
    return [[jx, jy], [p[0] + dx, p[1] + dy]];
  }

  function solve(P) {
    const front = P.view === 'front';
    const up = dirUp(P.t || 0);
    const side = [up[1] * -1, up[0]];                 // 垂直軀幹的方向（正面圖用來分開左右）
    const hipC = P.hip;
    const neck = add(hipC, [up[0] * L.torso, up[1] * L.torso]);
    const shC = add(hipC, [up[0] * (L.torso - 4), up[1] * (L.torso - 4)]);
    const hd = dirUp((P.t || 0) + (P.head || 0));
    const head = add(neck, [hd[0] * L.neck, hd[1] * L.neck]);
    const out = { neck, head, hipC, legs: [], arms: [] };
    [0, 1].forEach((k) => {
      const sgn = k === 0 ? -1 : 1;
      const hip = front ? add(hipC, [side[0] * 9 * sgn, side[1] * 9 * sgn]) : hipC;
      const sh = front ? add(shC, [side[0] * 14 * sgn, side[1] * 14 * sgn]) : shC;
      // 預設：側面膝蓋往前、手肘往後；正面膝蓋與手肘往外
      const kb = (P.kb || (front ? [1, -1] : [-1, -1]))[k], eb = (P.eb || (front ? [1, -1] : [1, 1]))[k];
      const [knee, ankle] = ik(hip, P.feet[k], L.thigh, L.shin, kb);
      const ta = rad((P.toe || [0, 0])[k]);
      const fdir = front ? [0, 0] : [Math.cos(ta), Math.sin(ta)];
      const toe = front ? add(ankle, [sgn * 6, 2]) : add(ankle, [fdir[0] * L.foot, fdir[1] * L.foot]);
      const [elbow, hand] = ik(sh, P.hands[k], L.upper, L.fore, eb);
      out.legs.push([hip, knee, ankle, toe]);
      out.arms.push([sh, elbow, hand]);
    });
    return out;
  }

  // 補間兩個姿勢（數字或巢狀陣列逐一內插）
  function lerp(a, b, u) {
    if (typeof a === 'number') return a + (b - a) * u;
    if (Array.isArray(a)) return a.map((v, i) => lerp(v, b[i], u));
    if (a && typeof a === 'object') {
      const o = {};
      Object.keys(a).forEach((k) => { o[k] = k in b ? lerp(a[k], b[k], u) : a[k]; });
      return o;
    }
    return a;
  }

  const pts = (arr) => arr.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

  function propSvg(pr) {
    switch (pr.type) {
      case 'wall': return `<rect class="prop" x="${pr.x}" y="${pr.y || 40}" width="10" height="${GROUND - (pr.y || 40)}" rx="2"/>`;
      case 'bar': return `<rect class="prop" x="${pr.x1}" y="${pr.y}" width="${pr.x2 - pr.x1}" height="7" rx="3.5"/>
        <rect class="prop" x="${pr.x1}" y="${pr.y}" width="6" height="${GROUND - pr.y}" rx="2"/><rect class="prop" x="${pr.x2 - 6}" y="${pr.y}" width="6" height="${GROUND - pr.y}" rx="2"/>`;
      case 'post': return `<rect class="prop" x="${pr.x - 3}" y="${pr.y}" width="6" height="${GROUND - pr.y}" rx="3"/>`;
      case 'step': return `<rect class="prop" x="${pr.x}" y="${GROUND - pr.h}" width="${pr.w}" height="${pr.h}" rx="3"/>`;
      case 'mat': return `<rect class="prop soft" x="${pr.x}" y="${GROUND - 3}" width="${pr.w}" height="5" rx="2.5"/>`;
      case 'arrow': return `<path class="arrow" d="${pr.d}"/>`;
      default: return '';
    }
  }

  // 部位代號：n／f＝近側／遠側，L0 大腿、L1 小腿、A0 上臂、A1 前臂；T＝軀幹
  function segOf(s, id) {
    if (id === 'T') return [s.hipC, s.neck];
    const k = id[0] === 'n' ? 1 : 0;
    const limb = id[1] === 'L' ? s.legs[k] : s.arms[k];
    const j = +id[2];
    return [limb[j], limb[j + 1]];
  }

  // 關節代號：nF／fF 腳、nK／fK 膝、nH／fH 手、hip、head
  function jointOf(s, id) {
    if (id === 'hip') return s.hipC;
    if (id === 'head') return s.head;
    const k = id[0] === 'n' ? 1 : 0;
    return { F: s.legs[k][2], K: s.legs[k][1], H: s.arms[k][2] }[id[1]];
  }

  // 動作軌跡：把姿勢之間補間的點連成虛線，尾端加箭頭（來回動作兩端都有箭頭）
  function tracePath(anim, uid) {
    const ps = anim.poses;
    const pairs = anim.loop ? ps.map((_, i) => [i, (i + 1) % ps.length]) : ps.slice(0, -1).map((_, i) => [i, i + 1]);
    return pairs.map(([a, b]) => {
      const pt = [];
      for (let i = 0; i <= 16; i++) pt.push(jointOf(solve(lerp(ps[a], ps[b], i / 16)), anim.trace));
      return `<polyline class="trail" points="${pts(pt)}" marker-end="url(#ah${uid})"${anim.loop ? '' : ` marker-start="url(#ah${uid})"`}/>`;
    }).join('');
  }

  // 膠囊形（兩端半圓、粗細可不同）：用來畫有粗細變化的四肢與軀幹
  function cap(p, ra, q, rb) {
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 0.01;
    const nx = -dy / len, ny = dx / len;
    const f = (v) => v.toFixed(1);
    return `M${f(p[0] + nx * ra)},${f(p[1] + ny * ra)}L${f(q[0] + nx * rb)},${f(q[1] + ny * rb)}`
      + `A${rb},${rb} 0 0 0 ${f(q[0] - nx * rb)},${f(q[1] - ny * rb)}`
      + `L${f(p[0] - nx * ra)},${f(p[1] - ny * ra)}A${ra},${ra} 0 0 0 ${f(p[0] + nx * ra)},${f(p[1] + ny * ra)}Z`;
  }
  const mix = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];

  // 一隻腿：大腿（皮膚＋短褲）、小腿、鞋子；一隻手：上臂（袖子）、前臂、手掌
  const LEG = '<path class="skin thigh"/><path class="skin shin"/><path class="shorts"/><path class="shoe"/>';
  const ARM = '<path class="skin upper"/><path class="skin fore"/><circle class="skin palm" r="3.9"/><path class="shirt sleeve"/>';

  // 頭部（局部座標：頭中心為原點、臉朝 +x、上方為 -y；正面圖臉朝觀看者）
  const HEAD_SIDE = `
    <circle class="skin facec" r="10.2"/>
    <path class="hair back" d="M-8.4,7.6 C-12.8,2.4 -12.4,-8 -4.6,-11.9 C2.4,-14.6 10.6,-11.2 11.2,-4.2 C9.2,-6.2 6.4,-6.9 3.6,-6.5 C0.4,-6 -2.2,-3.8 -3.6,-0.6 C-4.8,2.4 -6,5.6 -8.4,7.6 Z"/>
    <path class="skin nose" d="M9.4,-1.6 C11.4,0.6 12,2 11.6,2.8 C11.1,3.5 10,3.4 9.4,3.2 Z"/>
    <ellipse class="ear" cx="-0.8" cy="1.4" rx="2.3" ry="3"/>
    <path class="earin" d="M-0.8,-0.2 Q0.4,1.4 -0.8,3"/>
    <ellipse class="eye" cx="5.6" cy="-0.6" rx="1.05" ry="1.45"/>
    <circle class="glint" cx="5.95" cy="-1.1" r="0.38"/>
    <path class="brow" d="M3.7,-3.9 Q5.6,-5 7.6,-4.1"/>
    <path class="mouth" d="M7.2,5.5 Q8.6,6.5 9.8,5.3"/>
    <circle class="blush" cx="5" cy="3.6" r="1.9"/>`;
  const HEAD_FRONT = `
    <ellipse class="ear" cx="-10" cy="1.2" rx="2.2" ry="3"/>
    <ellipse class="ear" cx="10" cy="1.2" rx="2.2" ry="3"/>
    <path class="hair back" d="M-10.6,2.6 C-12.2,-6.6 -6.4,-12.6 0,-12.6 C6.4,-12.6 12.2,-6.6 10.6,2.6 C9.6,-2.4 8,-5.2 5.6,-6.6 C2.6,-4.4 -2.6,-4.2 -6.6,-6 C-8.8,-4.2 -10,-1.2 -10.6,2.6 Z"/>
    <path class="skin facef" d="M-9.4,-2.4 C-9.4,-8.6 -5,-6.4 0,-5.2 C5,-6.8 9.4,-8.6 9.4,-2.4 C9.4,5.6 5.4,10.2 0,10.2 C-5.4,10.2 -9.4,5.6 -9.4,-2.4 Z"/>
    <path class="hair fringe" d="M-9.8,-3.2 C-9.6,-9.4 -4.2,-11.8 1.2,-11.2 C5.8,-10.6 9.4,-7.6 9.8,-3.2 C7.6,-6.2 4.6,-7 1.6,-6.4 C-1.6,-5.8 -4.6,-6.6 -6.6,-7.8 C-8,-6.6 -9.2,-5.2 -9.8,-3.2 Z"/>
    <ellipse class="eye" cx="-3.7" cy="0.2" rx="1.05" ry="1.45"/>
    <ellipse class="eye" cx="3.7" cy="0.2" rx="1.05" ry="1.45"/>
    <circle class="glint" cx="-3.35" cy="-0.3" r="0.38"/>
    <circle class="glint" cx="4.05" cy="-0.3" r="0.38"/>
    <path class="brow" d="M-5.6,-3.2 Q-3.7,-4.3 -1.8,-3.4"/>
    <path class="brow" d="M1.8,-3.4 Q3.7,-4.3 5.6,-3.2"/>
    <path class="nosel" d="M0.2,1.4 Q-0.9,3.6 0.5,3.9"/>
    <path class="mouth" d="M-2.3,6 Q0,7.8 2.3,6"/>
    <circle class="blush" cx="-5.8" cy="3.8" r="1.9"/>
    <circle class="blush" cx="5.8" cy="3.8" r="1.9"/>`;

  // 角度記號：box 淡色塊（直角、扇形）、guide 虛線、txt [x, y, 文字]
  function markSvg(m) {
    if (!m) return '';
    return `<g class="mk">${m.guide ? `<path class="mk-guide" d="${m.guide}"/>` : ''}${m.box.map((d) => `<path class="mk-box" d="${d}"/>`).join('')}
      ${m.txt.map(([x, y, t]) => `<text class="mk-txt" x="${x}" y="${y}">${t}</text>`).join('')}</g>`;
  }

  // 連續動作：把關鍵姿勢攤平成數字，用不會超出範圍的三次曲線（單調 Hermite）串起來，停留處自然靜止
  // 手肘 90 度時手的位置：繞著肩膀轉 deg 度
  const ARM_R = Math.hypot(L.upper, L.fore);
  const arm = (hip, deg) => [hip[0] + ARM_R * Math.sin(rad(deg)), hip[1] - (L.torso - 4) + ARM_R * Math.cos(rad(deg))];
  const flat = (k) => [...k.hip, k.t || 0, ...k.feet.flat(), ...(k.arm ? [k.arm[0], 0, k.arm[1], 0] : k.hands.flat()), ...(k.toe || [0, 0]), k.mk || 0, ...k.hw];
  const unflat = (v, s) => ({ hip: [v[0], v[1]], t: v[2], feet: [[v[3], v[4]], [v[5], v[6]]], hands: [[v[7], v[8]], [v[9], v[10]]],
    toe: [v[11], v[12]], mk: v[13], hw: v.slice(14), s });
  function flowOf(keys) {
    if (keys._f) return keys._f;
    const n = keys.length, v = keys.map(flat), d = keys.map((k) => k.d);
    const slope = v.map((a, i) => a.map((x, j) => (v[(i + 1) % n][j] - x) / d[i]));
    const m = v.map((a, i) => a.map((_, j) => {
      const p = slope[(i + n - 1) % n][j], q = slope[i][j];
      return p * q <= 0 ? 0 : 2 * p * q / (p + q);
    }));
    return (keys._f = { n, v, d, m, total: d.reduce((a, b) => a + b, 0) });
  }
  function flowAt(keys, sec) {
    const f = flowOf(keys);
    let t = sec % f.total, i = 0;
    while (i < f.n - 1 && t >= f.d[i]) t -= f.d[i++];
    const h = f.d[i], u = Math.min(1, t / h), j = (i + 1) % f.n, u2 = u * u, u3 = u2 * u;
    const P = unflat(f.v[i].map((a, k) => (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * h * f.m[i][k]
      + (3 * u2 - 2 * u3) * f.v[j][k] + (u3 - u2) * h * f.m[j][k]), keys[i].s);
    if (keys[i].arm) P.hands = P.hands.map((a) => arm(P.hip, a[0]));
    return P;
  }
  // 連續動作的移動路線：近側腳從第 a 個到第 b 個關鍵姿勢走過的曲線
  function flowTrail(anim, uid) {
    const [a, b] = anim.trail, d = anim.flow.map((k) => k.d);
    const at = (i) => d.slice(0, i).reduce((x, y) => x + y, 0);
    const t0 = at(a), t1 = at(b), pt = [];
    for (let i = 0; i <= 28; i++) pt.push(flowAt(anim.flow, t0 + (t1 - t0) * i / 28 - (i === 28 ? 1e-4 : 0)).feet[1]);
    return `<polyline class="trail" points="${pts(pt)}" marker-end="url(#ah${uid})"/>`;
  }

  let seq = 0;

  // still：只畫一個姿勢（分解圖用），不畫軌跡
  function create(anim, still) {
    const labels = anim.labels || [], flow = anim.flow;
    if (flow) anim = { ...anim, poses: anim.stills.map((i) => flow[i]) };
    anim = { ...anim, poses: anim.poses.map((p, i) => ({ ...p, label: labels[i] ? `${'①②③④'[i]} ${labels[i]}` : '' })) };
    if (still !== undefined) anim = { ...anim, poses: [anim.poses[still]] };
    const uid = ++seq;   // 每個動畫自己的 ID，避免整頁重複（隱藏頁面裡的同名定義在部分瀏覽器會失效）
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', flow ? '13 6 174 184' : '0 -24 200 224');   // 連續動作的說明文字放在圖外，人物可以大一點
    svg.setAttribute('class', flow ? 'fig flow' : 'fig');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<defs>
        <marker id="ah${uid}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" class="ahead"/></marker>
        <filter id="soft${uid}" filterUnits="userSpaceOnUse" x="-20" y="-40" width="240" height="260"><feGaussianBlur stdDeviation="3.2"/></filter>
      </defs>
      <ellipse class="floor" cx="100" cy="${GROUND + 2}" rx="88" ry="7"/>
      <line class="ground" x1="10" y1="${GROUND + 1}" x2="190" y2="${GROUND + 1}"/>
      ${(anim.props || []).map(propSvg).join('')}
      <ellipse class="shadow" cy="${GROUND + 1.5}" rx="30" ry="3.6"/>
      ${anim.trace && still === undefined ? tracePath(anim, uid) : ''}
      ${anim.trail && (still === undefined || still === anim.trailStill) ? flowTrail(anim, uid) : ''}
      <g class="hls" filter="url(#soft${uid})">${(anim.hl || []).map(() => '<line class="hl"/>').join('')}</g>
      <g class="far arm">${ARM}</g>
      <g class="far leg">${LEG}</g>
      <g class="near leg">${LEG}</g>
      <g class="body"><path class="skin neckp"/><path class="shirt torso"/><path class="collar"/></g>
      <g class="headg">${anim.poses[0].view === 'front' ? HEAD_FRONT : HEAD_SIDE}</g>
      <g class="near arm">${ARM}</g>
      ${markSvg(anim.marks)}
      <text class="cap" x="6" y="-7"></text>`;
    svg._anim = still === undefined && anim.poses.length > 1 ? anim : null;
    if (svg._anim) watch(svg);
    svg._still = anim;
    svg._front = anim.poses[0].view === 'front';
    draw(svg, anim.poses[0]);
    return svg;
  }

  function q(svg) {
    if (svg._q) return svg._q;
    const g = (sel) => svg.querySelector(sel);
    const limb = (sel, parts) => Object.fromEntries(parts.map((p) => [p, g(`${sel} .${p}`)]));
    svg._q = {
      legs: [limb('.far.leg', ['thigh', 'shin', 'shorts', 'shoe']), limb('.near.leg', ['thigh', 'shin', 'shorts', 'shoe'])],
      arms: [limb('.far.arm', ['upper', 'fore', 'palm', 'sleeve']), limb('.near.arm', ['upper', 'fore', 'palm', 'sleeve'])],
      neck: g('.neckp'), torso: g('.torso'), collar: g('.collar'), headg: g('.headg'), shadow: g('.shadow'),
      hl: svg.querySelectorAll('.hl'), cap: g('.cap'), mk: g('.mk'),
    };
    return svg._q;
  }

  function draw(svg, P) {
    const s = solve(P);
    const Q = q(svg);
    const front = svg._front;
    [0, 1].forEach((k) => {
      const [hip, knee, ankle, toe] = s.legs[k];
      const l = Q.legs[k];
      l.thigh.setAttribute('d', cap(hip, 8.4, knee, 6.2));
      l.shin.setAttribute('d', cap(knee, 6.2, ankle, 4.2));
      l.shorts.setAttribute('d', cap(hip, 9.6, mix(hip, knee, 0.55), 8));
      const heel = front ? [ankle[0], ankle[1] + 1] : mix(toe, ankle, 1.25);
      l.shoe.setAttribute('d', cap(heel, 4.4, toe, 3.4));
      const [sh, elbow, hand] = s.arms[k];
      const a = Q.arms[k];
      a.upper.setAttribute('d', cap(sh, 5.3, elbow, 4.3));
      a.fore.setAttribute('d', cap(elbow, 4.3, hand, 3.4));
      a.palm.setAttribute('cx', hand[0].toFixed(1)); a.palm.setAttribute('cy', hand[1].toFixed(1));
      a.sleeve.setAttribute('d', cap(sh, 6.4, mix(sh, elbow, 0.42), 5.4));
    });
    // 軀幹：腰比胸窄；正面圖比較寬
    const chest = mix(s.hipC, s.neck, 0.86);
    if (front) {
      // 正面：肩寬腰窄的上衣，肩膀圓弧、下擺微彎
      const u = dirUp(P.t || 0), sd = [-u[1], u[0]], h = s.hipC, sh = mix(s.hipC, s.neck, 0.9);
      const pt = (b, k, m = 0) => [b[0] + sd[0] * k + u[0] * m, b[1] + sd[1] * k + u[1] * m];
      const f1 = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
      Q.torso.setAttribute('d', `M${f1(pt(h, -11.5, -2))}L${f1(pt(sh, -15, -4))}C${f1(pt(sh, -15.5, 3))} ${f1(pt(sh, -9, 5))} ${f1(pt(sh, 0, 5))}`
        + `C${f1(pt(sh, 9, 5))} ${f1(pt(sh, 15.5, 3))} ${f1(pt(sh, 15, -4))}L${f1(pt(h, 11.5, -2))}Q${f1(pt(h, 0, -5))} ${f1(pt(h, -11.5, -2))}Z`);
    } else Q.torso.setAttribute('d', cap(s.hipC, 10, chest, 11.5));
    Q.neck.setAttribute('d', cap(s.neck, 4.2, mix(s.neck, s.head, 0.7), 4));
    // 頭：頭髮在後上方，臉往前偏一點（正面圖頭髮在上方）
    // 頭：跟著軀幹角度（加上回頭的角度）旋轉；正面圖的回頭用小角度歪頭表示
    const ang = (P.t || 0) + (P.head || 0) * (front ? 0.6 : 1);
    Q.headg.setAttribute('transform', `translate(${s.head[0].toFixed(1)} ${s.head[1].toFixed(1)}) rotate(${ang.toFixed(1)})`);
    // 領口：上衣頂端一道淺色弧線
    const nb = mix(s.hipC, s.neck, 0.93), up2 = dirUp(P.t || 0), sd = [-up2[1], up2[0]], w = front ? 6 : 4.5;
    Q.collar.setAttribute('d', `M${(nb[0] - sd[0] * w).toFixed(1)},${(nb[1] - sd[1] * w).toFixed(1)} Q${(nb[0] + up2[0] * -2.5).toFixed(1)},${(nb[1] + up2[1] * -2.5).toFixed(1)} ${(nb[0] + sd[0] * w).toFixed(1)},${(nb[1] + sd[1] * w).toFixed(1)}`);
    Q.shadow.setAttribute('cx', s.hipC[0].toFixed(1));
    // 伸展部位：柔和光暈
    const ids = (svg._anim || svg._still || {}).hl || [];
    Q.hl.forEach((ln, i) => {
      const [p, r] = segOf(s, ids[i]);
      ln.setAttribute('x1', p[0]); ln.setAttribute('y1', p[1]); ln.setAttribute('x2', r[0]); ln.setAttribute('y2', r[1]);
    });
    if (P.hw) Q.hl.forEach((ln, i) => { ln.style.opacity = (P.hw[i] * 0.5).toFixed(2); });
    if (Q.mk) Q.mk.style.opacity = (P.mk || 0).toFixed(2);
    if (svg._onStep && svg._s !== P.s) { svg._s = P.s; svg._onStep(P.s); }   // 換到下一步時通知外面的說明文字
    const capEl = svg._capEl || Q.cap;   // _capEl：外部指定的說明文字位置
    if (capEl.textContent !== (P.label || '')) capEl.textContent = P.label || '';
  }

  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

  // 依時間算出姿勢：每段 move 秒移動、hold 秒停留，依 poses 順序循環
  function poseAt(anim, ms) {
    if (anim.flow) return flowAt(anim.flow, ms / 1000);
    const ps = anim.poses;
    const mv = (anim.move || 1) * 1000, hold = (anim.hold || 0) * 1000;
    const seq = anim.loop ? ps.map((_, i) => [i, (i + 1) % ps.length])
      : ps.map((_, i) => [i, i + 1]).slice(0, -1).concat(ps.map((_, i) => [ps.length - 1 - i, ps.length - 2 - i]).slice(0, -1));
    const step = mv + hold;
    const total = step * seq.length;
    const t = ms % total;
    const k = Math.floor(t / step), r = t - k * step;
    const [a, b] = seq[k];
    if (r < hold) return ps[a];
    return lerp(ps[a], ps[b], ease((r - hold) / mv));
  }

  // 系統設定「減少動態效果」：不做連續動作，每 3 秒直接換到下一個步驟姿勢
  const reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function stepPose(anim, ms) { return anim.poses[Math.floor(ms / 3000) % anim.poses.length]; }

  // 會動的動畫都登記起來；IntersectionObserver 標記哪些在畫面上（捲到外面、所在頁面隱藏的都不畫）
  const live = new Set();
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => es.forEach((e) => { e.target._vis = e.isIntersecting; }), { rootMargin: '80px 0px' })
    : null;
  function watch(svg) { svg._vis = !io; live.add(svg); if (io) io.observe(svg); }

  let raf = 0;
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
    else { last = 0; raf = setTimeout(() => requestAnimationFrame(frame), 500); }
  }
  // 連續動作停在第 i 步；i 為 null 時從那一步繼續
  function hold(svg, i) {
    const an = svg._anim;
    svg._hold = i === null ? null : an.poses[i];
    if (i !== null) svg._ms = reduce.matches ? i * 3000 : an.flow.slice(0, an.stills[i]).reduce((a, k) => a + k.d, 0) * 1000;
    if (i !== null) draw(svg, svg._hold);   // 點了立刻停，不等下一格
  }
  function start() { if (!raf) raf = requestAnimationFrame(frame); }

  return { create, draw, solve, poseAt, start, arm, hold, GROUND };
})();

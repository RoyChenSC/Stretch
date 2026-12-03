'use strict';
// 小人動畫：用「關節目標位置＋兩節反向運動學」畫出姿勢，兩個（或多個）姿勢之間來回補間
// 座標：viewBox 0 0 200 200，地面 y = 182；側面圖面向右（+x）
// 姿勢欄位：
//   hip [x,y]、t 軀幹角度（0＝直立，正值往右／往前傾，度）
//   feet [[x,y],[x,y]]、hands [[x,y],[x,y]]：0＝遠側（淡色）、1＝近側（深色）；正面圖 0＝左、1＝右
//   kb／eb 膝、肘彎曲方向（-1 往前、1 往後），toe 腳掌角度（0＝平放朝前，正值往下＝墊腳）
//   head 頭部額外偏轉（度，用於回頭看）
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
  function tracePath(anim) {
    const ps = anim.poses;
    const pairs = anim.loop ? ps.map((_, i) => [i, (i + 1) % ps.length]) : ps.slice(0, -1).map((_, i) => [i, i + 1]);
    return pairs.map(([a, b]) => {
      const pt = [];
      for (let i = 0; i <= 16; i++) pt.push(jointOf(solve(lerp(ps[a], ps[b], i / 16)), anim.trace));
      return `<polyline class="trail" points="${pts(pt)}" marker-end="url(#ah)"${anim.loop ? '' : ' marker-start="url(#ah)"'}/>`;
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

  // still：只畫一個姿勢（分解圖用），不畫軌跡
  function create(anim, still) {
    const labels = anim.labels || [];
    anim = { ...anim, poses: anim.poses.map((p, i) => ({ ...p, label: labels[i] ? `${'①②③④'[i]} ${labels[i]}` : '' })) };
    if (still !== undefined) anim = { ...anim, poses: [anim.poses[still]] };
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 -24 200 224');
    svg.setAttribute('class', 'fig');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<defs>
        <marker id="ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" class="ahead"/></marker>
        <filter id="soft" filterUnits="userSpaceOnUse" x="-20" y="-40" width="240" height="260"><feGaussianBlur stdDeviation="3.2"/></filter>
      </defs>
      <ellipse class="floor" cx="100" cy="${GROUND + 2}" rx="88" ry="7"/>
      <line class="ground" x1="10" y1="${GROUND + 1}" x2="190" y2="${GROUND + 1}"/>
      ${(anim.props || []).map(propSvg).join('')}
      <ellipse class="shadow" cy="${GROUND + 1.5}" rx="30" ry="3.6"/>
      ${anim.trace && still === undefined ? tracePath(anim) : ''}
      <g class="hls" filter="url(#soft)">${(anim.hl || []).map(() => '<line class="hl"/>').join('')}</g>
      <g class="far arm">${ARM}</g>
      <g class="far leg">${LEG}</g>
      <g class="near leg">${LEG}</g>
      <g class="body"><path class="skin neckp"/><path class="shirt torso"/><circle class="hair"/><circle class="skin face"/></g>
      <g class="near arm">${ARM}</g>
      <text class="cap" x="6" y="-7"></text>`;
    svg._anim = still === undefined && anim.poses.length > 1 ? anim : null;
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
      neck: g('.neckp'), torso: g('.torso'), hair: g('.hair'), face: g('.face'), shadow: g('.shadow'),
      hl: svg.querySelectorAll('.hl'), cap: g('.cap'),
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
    Q.torso.setAttribute('d', front ? cap(s.hipC, 11.5, chest, 13.5) : cap(s.hipC, 10, chest, 11.5));
    Q.neck.setAttribute('d', cap(s.neck, 4.2, mix(s.neck, s.head, 0.7), 4));
    // 頭：頭髮在後上方，臉往前偏一點（正面圖頭髮在上方）
    const up = dirUp((P.t || 0) + (P.head || 0));
    const fwd = front ? [0, 0] : [-up[1], up[0]];
    Q.hair.setAttribute('cx', (s.head[0] + up[0] * 1.6 - fwd[0] * 1.6).toFixed(1));
    Q.hair.setAttribute('cy', (s.head[1] + up[1] * 1.6 - fwd[1] * 1.6).toFixed(1));
    Q.hair.setAttribute('r', '11.6');
    Q.face.setAttribute('cx', (s.head[0] - up[0] * 1.2 + fwd[0] * 1.2).toFixed(1));
    Q.face.setAttribute('cy', (s.head[1] - up[1] * 1.2 + fwd[1] * 1.2).toFixed(1));
    Q.face.setAttribute('r', '10.2');
    Q.shadow.setAttribute('cx', s.hipC[0].toFixed(1));
    // 伸展部位：柔和光暈
    const ids = (svg._anim || svg._still || {}).hl || [];
    Q.hl.forEach((ln, i) => {
      const [p, r] = segOf(s, ids[i]);
      ln.setAttribute('x1', p[0]); ln.setAttribute('y1', p[1]); ln.setAttribute('x2', r[0]); ln.setAttribute('y2', r[1]);
    });
    const capEl = svg._capEl || Q.cap;   // _capEl：外部指定的說明文字位置
    if (capEl.textContent !== (P.label || '')) capEl.textContent = P.label || '';
  }

  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

  // 依時間算出姿勢：每段 move 秒移動、hold 秒停留，依 poses 順序循環
  function poseAt(anim, ms) {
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

  let raf = 0;
  let last = 0;
  function frame(now) {
    const dt = last ? Math.min(now - last, 100) : 0;   // 切回畫面時不要一次跳很多
    last = now;
    let drawn = 0;
    document.querySelectorAll('svg.fig').forEach((svg) => {
      if (!svg._anim || svg.getClientRects().length === 0) return;   // 看不到的不畫
      if (!svg._paused) svg._ms = (svg._ms || 0) + dt;                // 暫停時停在目前姿勢
      draw(svg, reduce.matches ? stepPose(svg._anim, svg._ms || 0) : poseAt(svg._anim, svg._ms || 0));
      drawn++;
    });
    // 畫面上沒有動畫（首頁、紀錄、設定）時改成每 0.5 秒檢查一次，省電
    if (drawn) raf = requestAnimationFrame(frame);
    else { last = 0; raf = setTimeout(() => requestAnimationFrame(frame), 500); }
  }
  function start() { if (!raf) raf = requestAnimationFrame(frame); }

  return { create, draw, solve, poseAt, start, GROUND };
})();

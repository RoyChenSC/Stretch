'use strict';
// 跑步暖身收操：動作內容整理自 YouTube「哲睿Jerry」新手友善特區（暖身、收操）與「光頭神童 李翰暄」動態伸展
const VERSION = '1.8.0';
const KEY = 'warmcool-v1';
const RING = 552.92;          // 2π × 88

// 影片來源：J＝哲睿Jerry 暖身、C＝哲睿Jerry 收操、M＝哲睿Jerry 馬克操、S＝光頭神童 李翰暄 動態伸展（無口述，依畫面整理）
const VIDEOS = {
  J: { id: 'TIJtdYjZX1k', who: '哲睿Jerry', title: '只要10分鐘~就提高跑步運動表現！熱身！' },
  S: { id: 'cDzhxa1aOqM', who: '光頭神童 李翰暄', title: '7分鐘跑步必做 動態伸展' },
  M: { id: 'wa6b_mUDbHE', who: '哲睿Jerry', title: '超重要的跑步教學！馬克操ABC' },
  C: { id: 'RRvW_NBtjmo', who: '哲睿Jerry', title: '跟著做！可以降低下次受傷風險！收操' },
};

// mode：time＝計時（秒數依設定，預設每組 15 秒）
// perSide：左右各做一次；parts：同一邊連續做的分段（例：弓箭步 → 往後坐）
// src：[影片代號, 示範開始秒數]；photo：assets/photos/ 有影片截圖
// anim：人物動畫（ANIM）；mus：[主要肌肉, 次要肌肉]
// ---------- 動作姿勢：角度量自示範影片（寫法見 fig.js 開頭） ----------
const K = (d, s, o) => ({ d, s, w: [0.35], ...o });
// 左右輪流的動作：同一組姿勢左右對調再做一次（front：正面圖要左右鏡射）
const other = (k, front) => {
  const sw = (a) => a && [a[1], a[0]], o = { ...k };
  const m = (l) => (!front ? l : l.p ? { ...l, p: [200 - l.p[0], l.p[1]] } : [-l[0], -l[1], ...l.slice(2)]);
  o.L = sw(k.L).map(m); o.A = sw(k.A).map(m);
  if (k.toe) o.toe = front ? sw(k.toe).map((a) => -a) : sw(k.toe);
  if (k.sole) o.sole = sw(k.sole);
  if (k.w.length === 2) o.w = sw(k.w);
  if (k.tw) o.tw = -k.tw;
  if (k.on) o.on = [1 - k.on[0], front ? 200 - k.on[1] : k.on[1], ...k.on.slice(2)];
  if (front) { ['t', 'sh', 'tn'].forEach((c) => { if (k[c]) o[c] = -k[c]; }); if (k.hip) o.hip = [200 - k.hip[0], k.hip[1]]; }
  return o;
};
const both = (keys, front) => [...keys, ...keys.map((k) => other(k, front))];
const at = (x, y, sc) => ({ p: [x, y], ...(sc ? { sc } : {}) });   // 固定在一個位置（踩地、扶牆）

const ANIM = {
  // 扶牆左右擺腿（背面：右腳＝畫面右）
  w1: (() => {
    const A = [at(77, 69, [0.62, 0.55]), at(121, 69, [0.62, 0.55])], b = { on: [0, 97], t: -3.5, A };
    const inn = { ...b, L: [[8, 7], [-104, -52, 0.82, 0.98]], toe: [0, 52], w: [1] }, mid = { ...b, L: [[7, 6], [10, 15, 0.96, 0.95]], toe: [0, -12] };
    const out = { ...b, L: [[8, 7], [118, 100, 0.8, 1.05]], toe: [0, -100], w: [1] };
    return { view: 'back', labels: ['往內擺', '往外擺'], stills: [0, 3], trail: [1, 3], props: [{ type: 'rail', x1: 40, x2: 160, y: 72, posts: [47, 153] }], mus: [['gmed', '', 0], ['glute', '', 0], ['add', 'n', 0]],
      flow: [K(0.06, 0, inn), K(0.31, 1, inn), K(0.31, 1, mid), K(0.06, 1, out), K(0.31, 0, out), K(0.31, 0, mid)] };
  })(),
  // 扶牆前後擺腿
  w2: (() => {
    const A = [at(160, 49), [-32, 20]], b = { on: [0, 96], A };
    const fr = { ...b, t: 9, L: [[1, -3], [88, 42]], toe: [0, -40], w: [1, 0] }, dn = { ...b, t: 11, L: [[2, -4], [16, -24]], toe: [0, 18], w: [0.3, 0.3] };
    const bk = { ...b, t: 17, L: [[2, -4], [-63, -95]], toe: [0, 100], w: [0, 1] };
    return { labels: ['往前擺', '往後擺'], stills: [0, 3], trail: [1, 3], props: [{ type: 'pole', x: 166, y: 4 }], mus: [['ham', 'n', 0], ['glute', '', 0], ['quad', 'n', 1], ['ilio', 'n', 1]],
      flow: [K(0.05, 0, fr), K(0.3, 1, fr), K(0.3, 1, dn), K(0.05, 1, bk), K(0.3, 0, bk), K(0.3, 0, dn)] };
  })(),
  // 抱膝墊腳走
  w3: { labels: ['抱膝到胸口', '支撐腳墊高', '放下，往前走一步'], stills: [0, 1, 3], mus: [['glute', '', 0], ['ham', 'n', 0], ['ham', 'f', 1]],
    flow: both([
      K(0.7, 0, { on: [0, 98], t: -3, L: [[3, -9], [136, 4]], A: [[16, 108], [14, 108]], toe: [0, -6], w: [1, 0.2] }),
      K(0.7, 1, { on: [0, 99, 169.5], t: -3, L: [[2, -5], [142, 9]], A: [[12, 117], [10, 116]], toe: [45, 0], w: [1, 0.4] }),
      K(0.3, 1, { on: [0, 98, 169.5], t: -3, L: [[2, -5], [142, 9]], A: [[12, 117], [10, 116]], toe: [45, 0], w: [1, 0.4] }),
      K(0.36, 2, { on: [0, 95], t: 1, L: [[-3, -8], [62, 14]], A: [[14, 66], [4, 60]], toe: [0, -16], w: [0.4, 0.2] }),
      K(0.48, 2, { on: [1, 114], t: 2, L: [[-16, -30], [16, 6]], A: [[24, 74], [-22, 22]], toe: [30, 0], w: [0.2, 0.2] })]) },
  // 抱腳走（臀外側）
  w4: { labels: ['抱起小腿，鞋底朝外', '往胸口拉', '放下，往前走一步'], stills: [0, 1, 3], mus: [['glute', '', 0], ['gmed', '', 0], ['piri', '', 0]],
    flow: both([
      K(0.65, 0, { on: [0, 98], t: -2, L: [[3, -10], [128, -26, 0.96, 0.72]], A: [[14, 112], [18, 52, 1, 0.8]], toe: [0, 8], sole: [0, 1], w: [0.8, 0.3] }),
      K(0.7, 1, { on: [0, 98], t: -3, L: [[3, -10], [139, -29, 1, 0.7]], A: [[12, 118], [20, 56, 1, 0.75]], toe: [0, 4], sole: [0, 1], w: [1, 0.3] }),
      K(0.3, 1, { on: [0, 98], t: -3, L: [[3, -10], [139, -29, 1, 0.7]], A: [[12, 118], [20, 56, 1, 0.75]], toe: [0, 4], sole: [0, 1], w: [1, 0.3] }),
      K(0.36, 2, { on: [0, 95], t: 1, L: [[-3, -8], [58, 4]], A: [[14, 66], [4, 60]], toe: [0, -6], w: [0.4, 0.3] }),
      K(0.48, 2, { on: [1, 114], t: 2, L: [[-16, -30], [16, 6]], A: [[24, 74], [-22, 22]], toe: [30, 0], w: [0.3, 0.3] })]) },
  // 行進股四頭伸展
  w5: { pad: 22, labels: ['抓腳背，另一手往上伸', '身體前傾，手往前伸', '放下，往前走一步'], stills: [0, 2, 5], trail: [1, 2, 'fH'], trailStill: 1, mus: [['quad', 'n', 0], ['quad', 'f', 1], ['ilio', 'n', 0], ['ilio', 'f', 1]],
    flow: both([
      K(0.55, 0, { on: [0, 96], t: 1, L: [[-3, -7], [20, -134]], A: [[154, 158], [-16, -13]], toe: [0, 166], w: [1, 0] }),
      K(0.8, 1, { on: [0, 96], t: 0, L: [[-3, -7], [18, -136]], A: [[156, 160], [-17, -14]], toe: [0, 168], w: [1, 0] }),
      K(0.6, 1, { on: [0, 96], t: 62, L: [[27, -9], [-48, -190]], A: [[82, 92], [-79, -83]], toe: [0, 244], w: [1, 0] }),
      K(0.7, 0, { on: [0, 96], t: 62, L: [[27, -9], [-48, -190]], A: [[82, 92], [-79, -83]], toe: [0, 244], w: [1, 0] }),
      K(0.3, 0, { on: [0, 96], t: 0, L: [[-3, -7], [20, -134]], A: [[152, 157], [-16, -13]], toe: [0, 166], w: [1, 0] }),
      K(0.36, 2, { on: [0, 95], t: 1, L: [[-3, -8], [44, -28]], A: [[30, 80], [-14, 20]], toe: [0, 20], w: [0.2, 0] }),
      K(0.48, 2, { on: [1, 114], t: 2, L: [[-16, -30], [16, 6]], A: [[24, 74], [-22, 22]], toe: [30, 0], w: [0.1, 0.1] })]) },
  // 坐姿划船
  w6: { pad: 8, labels: ['手往後擺，屁股後坐', '手劃過地面', '手往前伸', '站起來，手往上'], stills: [0, 2, 3, 4], trail: [0, 4, 'nH'], trailStill: 9, mus: [['ham', 'n', 0], ['ham', 'f', 1], ['gas', 'n', 0], ['gas', 'f', 1]],
    flow: both([
      K(0.6, 0, { on: [1, 128], t: 28, L: [at(89, 178), [34, 32]], A: [[-84, -86], [-86, -90]], toe: [0, -22], w: [0.5, 0.1] }),
      K(0.36, 1, { on: [1, 128], t: 63, L: [at(89, 178), [44, 35]], A: [[-58, -70], [-60, -72]], toe: [0, -24], w: [0.9, 0.2] }),
      K(0.36, 1, { on: [1, 128], t: 65, L: [at(89, 178), [45, 37]], A: [[-9, -14], [-11, -17]], toe: [0, -24], w: [1, 0.2] }),
      K(0.58, 2, { on: [1, 128], t: 58, L: [at(89, 178), [43, 37]], A: [[62, 88], [60, 90]], toe: [0, -24], w: [1, 0.2] }),
      K(0.5, 3, { on: [1, 126], t: 8, L: [at(83, 175), [17, 9]], A: [[150, 163], [148, 162]], toe: [12, 0], w: [0.3, 0.1] }),
      K(0.5, 3, { on: [1, 112], t: 6, L: [[-2, -40], [6, -2]], A: [[80, 100], [70, 95]], toe: [40, 0], w: [0.1, 0.1] })]) },
  // 側弓箭步（正面）
  w7: { view: 'front', pad: -34, labels: ['雙腳打開，手放腿上', '往一側蹲，另腳伸直'], stills: [0, 1], mus: [['add', 'f', 0], ['add', 'n', 1]],
    flow: both([
      K(0.52, 0, { hip: [100, 126], t: 0, ts: 0.86, L: [at(52, 178, [0.76, 1]), at(148, 178, [0.76, 1])], A: [[-20, 0], [20, 2]], w: [0.5, 0.5] }),
      K(0.36, 1, { hip: [119, 133], t: -12, ts: 0.62, sh: 4, L: [at(52, 178, [0.86, 1]), at(148, 178, [0.6, 0.93])], A: [[-37, 24, 0.8, 0.9], [44, 2, 0.55, 0.75]], w: [1, 0.1] }),
      K(0.52, 1, { hip: [120, 134], t: -13, ts: 0.6, sh: 4, L: [at(52, 178, [0.86, 1]), at(148, 178, [0.6, 0.93])], A: [[-38, 23, 0.8, 0.9], [46, 2, 0.52, 0.75]], w: [1, 0.1] })], true) },
  // 跨欄走
  w8: { labels: ['腿往後擺', '往前高抬，跨過欄架', '放下，往前走一步'], stills: [0, 3, 4], trail: [0, 3], mus: [['ilio', 'n', 0], ['ilio', 'f', 1], ['quad', 'n', 0], ['quad', 'f', 1]],
    flow: both([
      K(0.3, 0, { on: [0, 98], t: 17, L: [[3, -6], [-53, -91]], A: [[-53, -64], [42, 104]], toe: [0, 104], w: [1, 0] }),
      K(0.23, 1, { on: [0, 98], t: 7, L: [[3, -7], [8, -34]], A: [[8, 34], [-4, 24]], toe: [0, 34], w: [0.3, 0] }),
      K(0.22, 1, { on: [0, 98], t: 5, L: [[7, -4], [103, 62]], A: [[46, 112], [-34, -22]], toe: [0, -58], w: [0.1, 0] }),
      K(0.32, 1, { on: [0, 98], t: 1, L: [[5, -9], [136, 71]], A: [[94, 100], [-48, -24]], toe: [0, -76], w: [0, 0] }),
      K(0.34, 2, { on: [0, 95], t: 2, L: [[-3, -8], [62, 14]], A: [[40, 84], [-24, 4]], toe: [0, -16], w: [0, 0.1] }),
      K(0.44, 0, { on: [1, 114], t: 8, L: [[-14, -28], [16, 6]], A: [[4, 44], [-6, 34]], toe: [28, 0], w: [0, 0.3] })]) },
  // 弓箭步轉體
  w9: (() => {
    const lu = { on: [1, 134], t: 5, L: [[-55, -83], [86, 3]], A: [[-19, 73], [-19, 73]], toe: [100, 0], w: [0.6, 0.1] };
    const dn = { on: [1, 134], t: 76, L: [[-60, -95], [95, -5]], A: [[6, -12, 0.95, 0.72], [-3, -22, 1, 0.6]], toe: [106, 0], w: [0.8, 0.3] };
    const up = { on: [1, 134], t: 53, tw: 0.55, hd: -8, L: [[-55, -96], [102, 0]], A: [[-2, -13], [183, 176]], toe: [106, 0], w: [1, 1] };
    return { labels: ['弓箭步站穩', '手肘靠近前腳', '轉體，手往上伸'], stills: [0, 2, 4], trail: [3, 4, 'nH'], trailStill: 2, mus: [['ilio', 'f', 0], ['quad', 'f', 0], ['tho', '', 1], ['obl', '', 1]],
      flow: [K(0.5, 0, lu), K(0.7, 1, lu), K(0.5, 1, dn), K(0.75, 2, dn), K(1.3, 2, up), K(0.9, 0, up)] };
  })(),
  // 單腳前後延伸
  w10: (() => {
    const a = { on: [1, 95], t: 1, L: [[47, -52], [7, -4]], A: [[14, 108], [16, 112]], toe: [44, 0], w: [0.2] };
    const b = { on: [1, 95], t: 60, hd: 6, L: [[-90, -89], [25, -12]], A: [[82, 94], [84, 96]], toe: [92, 0], w: [1] };
    return { labels: ['單腳站，抬膝 45 度', '往前延伸成一直線'], stills: [0, 2], trail: [1, 2, 'fF'], trailStill: 1, mus: [['ham', 'n', 0], ['glute', '', 0], ['ere', '', 0]],
      flow: [K(0.6, 0, a), K(1.0, 1, a), K(1.6, 1, b), K(0.9, 0, b)] };
  })(),
  // 直膝前彎
  c1: (() => {
    const a = { on: [1, 104], t: 3, L: [at(100, 178), [3, 0]], A: [[4, 8], [2, 7]], w: [0.15] };
    const m = { on: [1, 104], t: 84, ar: 3, sf: 10, hd: 10, L: [at(100, 178), [13, 12]], A: [[-2, -5], [-4, -7]], w: [0.8] };
    const b = { on: [1, 104], t: 90, ar: 4, sf: 12, hd: 16, L: [at(100, 178), [18, 14]], A: [[-3, -6], [-5, -8]], w: [1] };
    return { labels: ['站直，膝蓋打直', '往下彎', '吐氣，再往下一點'], stills: [0, 2, 3], trail: [1, 2, 'head'], trailStill: 1, mus: [['ham', 'n', 0], ['gas', 'n', 0], ['ham', 'f', 0], ['gas', 'f', 0]],
      flow: [K(0.8, 0, a), K(1.3, 1, a), K(1.1, 2, m), K(1.8, 2, b), K(1.3, 0, b)] };
  })(),
  // 交叉步前彎（人物左右鏡射，面向左；近側＝左腳在後）
  c2: (() => {
    const a = { on: [1, 98], t: 14, L: [at(97, 175), [6, 3]], A: [[24, 34], [20, 30]], w: [0.2] };
    const m = { on: [1, 98], t: 78, ar: 3, sf: 8, hd: 8, L: [at(97, 175), [25, 22]], A: [[-22, -15], [-24, -16]], w: [0.8] };
    const b = { on: [1, 98], t: 84, ar: 4, sf: 10, hd: 12, L: [at(97, 175), [28, 24]], A: [[-22, -14], [-24, -15]], w: [1] };
    return { flip: true, labels: ['前後腳交叉', '往下彎，後腳打直', '吐氣，再往下一點'], stills: [0, 2, 3], trail: [1, 2, 'head'], trailStill: 1, mus: [['ham', 'n', 0], ['gas', 'n', 0]],
      flow: [K(0.8, 0, a), K(1.3, 1, a), K(1.1, 2, m), K(1.8, 2, b), K(1.3, 0, b)] };
  })(),
  // 髂脛束側推（正面）
  c3: (() => {
    const f = [at(117, 179), at(95, 178)];
    const a = { hip: [103, 101], t: 0, L: f, A: [[-24, 44, 0.86, 0.86], [10, 6]], toe: [0, 0], w: [0.2] };
    const b = { hip: [113, 103.5], t: -17, hd: -6, sh: 10, L: f, A: [[-8, 50, 0.84, 0.84], [214, 240]], w: [0.9] };
    const c = { hip: [114.5, 104], t: -21, hd: -7, sh: 12, L: f, A: [[-6, 52, 0.84, 0.84], [218, 246]], w: [1] };
    return { view: 'front', pad: 14, labels: ['腳交叉，手撐腰', '髖往外推，手過頭側彎', '吐氣，再彎一點'], stills: [0, 2, 3], trail: [1, 2, 'nH'], trailStill: 1, mus: [['itb', 'n', 0], ['gmed', '', 0], ['obl', '', 0]],
      flow: [K(0.8, 0, a), K(1.3, 1, a), K(1.1, 2, b), K(1.8, 2, c), K(1.3, 0, c)] };
  })(),
  // 馬步轉肩（正面）
  c4: (() => {
    const f = [at(59, 178, [0.86, 1]), at(141, 178, [0.86, 1])];
    const a = { hip: [100, 134], t: 0, ts: 0.86, L: f, A: [[-21, -18], [20, 18]], w: [0.6] };
    const b = { hip: [98, 136], t: 6, ts: 0.84, sh: 15, hd: 12, tn: 1, L: f, A: [[-39, -52, 0.95, 0.95], [37, 34, 0.9, 0.9]], w: [1] };
    return { view: 'front', pad: -34, labels: ['蹲馬步，手撐大腿', '肩往下壓，頭轉向後'], stills: [0, 2], trail: [1, 2, 'head'], trailStill: 1, mus: [['add', 'n', 0], ['add', 'f', 0], ['obl', '', 0]],
      flow: [K(0.8, 0, a), K(1.1, 1, a), K(1.8, 1, b), K(1.1, 0, b)] };
  })(),
  // 跪姿弓箭步（鏡射，面向左；近側＝左膝著地）
  c5a: (() => {
    const F = at(133, 176);
    const a = { hip: [89, 140], t: 4, L: [F, [-25, -111, 1, 0.8]], A: [[45, 45, 0.9, 0.9], [42, 42, 0.9, 0.9]], toe: [0, 118], w: [0.3] };
    const b = { hip: [99.8, 147], t: -1, hd: -22, L: [F, [-44, -118, 1, 0.76]], A: [[50, 48, 0.84, 0.84], [47, 45, 0.84, 0.84]], toe: [0, 120], w: [1] };
    return { flip: true, pad: -30, labels: ['後膝著地，身體打直', '屁股往前推，頭往上'], stills: [0, 2], arrow: 'M56,132H75', trailStill: 1, props: [{ type: 'mat', x: 22, w: 66 }], mus: [['ilio', 'n', 0], ['quad', 'n', 0]],
      flow: [K(0.8, 0, a), K(1.5, 1, a), K(1.5, 1, b), K(1.4, 0, b)] };
  })(),
  c5b: (() => {
    const F = at(141, 175), T = [-58, 100];
    const a = { hip: [70, 147], t: 17, L: [F, [47, -100]], A: [[34, 52], [30, 48]], toe: T, w: [0.4] };
    const b = { hip: [69, 147], t: 50, ar: 2, sf: 4, L: [F, [47, -102]], A: [[56, 62], [54, 61]], toe: T, w: [0.8] };
    const c = { hip: [68, 147], t: 60, ar: 3, sf: 6, L: [F, [47, -103]], A: [[58, 54], [56, 53]], toe: T, w: [1] };
    return { flip: true, pad: -30, labels: ['往後坐，前腳打直', '往前摸腳尖', '吐氣，再往前一點'], stills: [0, 2, 3], props: [{ type: 'mat', x: 44, w: 66 }], mus: [['ham', 'f', 0], ['gas', 'f', 0]],
      flow: [K(0.8, 0, a), K(1.5, 1, a), K(1.1, 2, b), K(1.5, 2, c), K(1.4, 0, c)] };
  })(),
  // 翹腳前壓（鏡射，面向左；近側＝左腳踩地，右腳翹上去）
  c6: (() => {
    const F = at(134, 178), H = [at(84, 172), at(87, 174.5)], sole = [1, 0];
    const a = { hip: [104, 171], t: -40, hd: 18, L: [[150, 40, 1.05, 0.72], F], A: H, toe: [16, 0], sole, w: [0.4] };
    const b = { hip: [111, 161], t: -33, hd: 16, L: [[158, 42, 1.05, 0.72], F], A: H, toe: [18, 0], sole, w: [0.7] };
    const c = { hip: [111, 166], t: -14, hd: 8, L: [[160, 40, 1.02, 0.72], F], A: H, toe: [18, 0], sole, w: [1] };
    return { flip: true, pad: -44, labels: ['坐姿翹腳，手撐後方', '屁股離地', '往小腿靠近'], stills: [0, 2, 3], mus: [['glute', '', 0], ['gmed', '', 0], ['piri', '', 0]],
      flow: [K(0.8, 0, a), K(1.2, 1, a), K(1.2, 2, b), K(1.8, 2, c), K(1.4, 0, c)] };
  })(),
  // 股四頭肌伸展
  c7: (() => {
    const F = at(125, 178), H = [at(48, 168), at(51, 170)];
    const a = { hip: [84, 169], t: -38, hd: 34, L: [at(125, 178, [1, 0.76]), [85, -98]], A: H, toe: [0, 82], w: [0.5] };
    const b = { hip: [93, 154], t: -33, hd: 42, L: [F, [55, -105]], A: H, toe: [0, 78], w: [1] };
    return { pad: -40, labels: ['坐姿，一腳往後折', '屁股抬起，膝往下壓'], stills: [0, 2], mus: [['quad', 'n', 0], ['ilio', 'n', 0]],
      flow: [K(0.8, 0, a), K(1.6, 1, a), K(1.6, 1, b), K(1.5, 0, b)] };
  })(),
  // 扶牆小腿伸展（鏡射，面向左；近側＝左腳在後）
  c8: (() => {
    const N = at(42, 178), H = [at(155, 62), at(156, 65)];
    const a = { hip: [74, 105], t: 25, L: [at(96, 178), N], A: H, w: [0.3] };
    const m = { hip: [86, 113], t: 14, L: [at(110, 170), N], A: H, toe: [-10, 0], w: [0.6] };
    const b = { hip: [97, 122], t: 4, L: [at(120, 178), N], A: H, w: [1] };
    return { flip: true, labels: ['手撐牆，前後腳站開', '往前跨，後腳跟踩地'], stills: [0, 3], arrow: 'M46,112H64', trailStill: 1, props: [{ type: 'wall', x: 164, y: 4 }], mus: [['gas', 'n', 0], ['sol', 'n', 0], ['ach', 'n', 0]],
      flow: [K(0.8, 0, a), K(0.6, 1, a), K(0.6, 1, m), K(2.0, 1, b), K(0.6, 0, b), K(0.6, 0, m)] };
  })(),
};

// 肌肉：[名稱, 位置]
const MUSCLE = {
  quad: ['股四頭肌', '大腿前側'], ham: ['腿後側肌群', '大腿後側'], ilio: ['髂腰肌', '髖部前側'], itb: ['闊筋膜張肌', '大腿外側上方，連著髂脛束'],
  gas: ['腓腸肌', '小腿肚'], sol: ['比目魚肌', '小腿肚下方'], ach: ['跟腱', '腳跟上方'], glute: ['臀大肌', '屁股'], gmed: ['臀中肌', '屁股外側上方'],
  piri: ['梨狀肌', '屁股深層'], add: ['內收肌群', '大腿內側'], obl: ['腹斜肌', '側腹'], ere: ['豎脊肌', '下背'], tho: ['胸椎旁肌肉', '上背'],
};

const ROUTINES = {
  warm: {
    name: '跑前暖身', videos: ['J', 'S'],
    moves: [
      { name: '扶牆左右擺腿', target: '臀肌・髖關節', mus: [['glute', 'gmed'], ['add']], mode: 'time', perSide: true, src: [['J', 44], ['S', 383]],
        why: '坐了一整天，先打開臀肌與髖關節，開跑比較順', warn: '一開始就甩太大、太快；要由小到大、由慢到快', sides: ['擺右腳', '擺左腳'], voice: '由小到大',
        cues: ['面向牆或欄杆，雙手扶好站穩', '一腳在身體前方左右擺動', '幅度由小到大、速度由慢到快，可以加一點墊腳'],
        anim: ANIM.w1 },
      { name: '扶牆前後擺腿', target: '髖關節・腿後側・臀部', mus: [['ham', 'glute'], ['ilio', 'quad']], mode: 'time', perSide: true, src: [['J', 85], ['S', 367]],
        why: '換個角度活動髖關節、腿後側與臀部', warn: '身體跟著前後晃；上半身保持直立，只有腿在動', sides: ['擺右腳', '擺左腳'], voice: '身體保持直立',
        cues: ['側身扶著牆或欄杆，另一手叉腰', '外側腳往前、往後擺動抬高', '同樣由小到大、由慢到快，身體保持直立'],
        anim: ANIM.w2 },
      { name: '抱膝墊腳走', target: '臀大肌・腿後側・核心・踝關節', mus: [['glute', 'ham'], []], mode: 'time', perSide: false, src: [['J', 146], ['S', 27]],
        why: '啟動腿後側與臀部，同時練核心和腳踝的穩定', warn: '肚子沒出力，身體歪來歪去', voice: '肚子穩定',
        note: '左右交替往前走（約 10～15 公尺）',
        cues: ['站直，雙手抱住膝蓋往胸口拉', '支撐腳往上墊腳、站穩', '放下往前走一步換邊，肚子穩定不要歪'],
        anim: ANIM.w3 },
      { name: '抱腳走（臀外側）', target: '臀部外側・髖關節', mus: [['glute', 'gmed'], ['piri']], mode: 'time', perSide: false, src: [['S', 47]],
        why: '放鬆臀部外側、打開髖關節', warn: '駝背往前彎；身體要站高，把腳拉上來而不是彎腰去抱', voice: '膝蓋朝外', byEye: true,
        note: '左右交替往前走',
        cues: ['抬起一腳，膝蓋朝外、小腿橫在身體前', '雙手抱住小腿與腳踝，往胸口拉', '支撐腳站直，放下往前走一步換邊'],
        anim: ANIM.w4 },
      { name: '行進股四頭伸展', target: '大腿前側・髖屈肌', mus: [['quad'], ['ilio']], mode: 'time', perSide: false, src: [['S', 75]],
        why: '拉開大腿前側，跑步抬腿更順', warn: '膝蓋往外開、腰往後凹；兩膝靠攏、肚子出力', voice: '膝蓋朝下', byEye: true,
        note: '左右交替往前走',
        cues: ['一手抓住同側腳背，把腳跟拉向屁股', '另一手往上伸直，身體站高、膝蓋朝下', '接著身體慢慢前傾、手往前伸，再站直放下，往前走一步換邊'],
        anim: ANIM.w5 },
      { name: '坐姿划船', target: '大腿・小腿後側', mus: [['ham', 'gas'], []], mode: 'time', perSide: false, src: [['J', 203], ['S', 7]],
        why: '熱身大腿、小腿與膝蓋後方的軟組織', warn: '步伐太大會不穩；前後腳距離不要超過一個腳掌', voice: '前腳腳跟著地',
        note: '左右交替往前走',
        cues: ['前腳小步往前，前後腳距離不超過一個腳掌', '前腳腳跟著地、膝蓋打直，後腳微彎、屁股往後坐', '雙手從後面往下劃過地面，再往前、往上延伸'],
        anim: ANIM.w6 },
      { name: '側弓箭步', target: '大腿內側（內收肌）', mus: [['add'], []], mode: 'time', perSide: false, src: [['S', 111]],
        why: '打開大腿內側（內收肌）', warn: '蹲的那腳膝蓋往內倒；膝蓋要和腳尖同方向', voice: '另一腳伸直', byEye: true,
        note: '左右交替',
        cues: ['雙腳打開約兩倍肩寬，腳尖朝前', '雙手放在腿上，往一側蹲、屁股往後坐，另一腳伸直、腳掌貼地', '感覺伸直腳的大腿內側被拉開，再換邊'],
        anim: ANIM.w7 },
      { name: '跨欄走（開髖）', target: '髖關節・髖部前側', mus: [['ilio'], ['quad']], mode: 'time', perSide: false, src: [['S', 187]],
        why: '前後活動髖關節，跑步邁步更順', warn: '抬腿時身體往後倒或歪斜；上半身保持正、肚子穩定', voice: '身體不要歪', byEye: true,
        note: '左右交替往前走',
        cues: ['一腳先往後擺，身體微微前傾', '再往前高抬，像跨過一道欄架，雙手跟著前後大擺', '放下往前走一步，換另一腳'],
        anim: ANIM.w8 },
      { name: '弓箭步轉體', target: '後腿髖關節・胸椎・軀幹', mus: [['ilio', 'tho'], ['quad', 'obl']], mode: 'time', perSide: false, src: [['J', 288], ['S', 279]],
        why: '打開後腿髖關節並啟動胸椎，跑步擺手更順', warn: '後腳伸太直反而拉不到；後腳膝蓋微彎往下', voice: '手往上轉',
        note: '左右交替往前',
        cues: ['弓箭步，前腳大腿小腿成 90 度、軀幹打直', '同側手肘往下靠近前腳', '再轉體、手往天空延伸，接著往前換邊'],
        anim: ANIM.w9 },
      { name: '單腳前後延伸', target: '踝關節・腿後側・臀部・核心', mus: [['ham', 'glute'], ['ere']], mode: 'time', perSide: true, src: [['J', 379]],
        why: '一次啟動腳踝、髖關節與核心', warn: '上半身往下掉、後腳勾起來或身體歪斜；側面要成一直線', sides: ['右腳站、左腳往後', '左腳站、右腳往後'], voice: '身體成一直線',
        note: '慢慢往前往後延伸，做到換邊',
        cues: ['單腳站穩，另一腳抬起約 45 度', '身體往前、雙手往前伸，後腳往後延伸，側面看成一直線', '軀幹正面朝地板不要歪，肚子穩定'],
        anim: ANIM.w10 },
    ],
  },
  cool: {
    name: '跑後收操', videos: ['C'],
    moves: [
      { name: '直膝前彎', target: '大腿後側・小腿後側', mus: [['ham', 'gas'], []], mode: 'time', perSide: false, src: [['C', 58]],
        memo: [[65, '直膝下彎｜大腿小腿後側']],
        why: '放鬆跑完最緊的大腿與小腿後側', warn: '膝蓋彎曲；碰不到腳尖沒關係，膝蓋打直最重要', voice: '膝蓋打直',
        cues: ['雙腳併攏，膝蓋打直往下彎', '碰不到腳尖沒關係，膝蓋打直最重要', '吸氣，吐氣時放鬆再往下一點'],
        anim: ANIM.c1 },
      { name: '交叉步前彎', target: '後腳的大腿後側', mus: [['ham', 'gas'], []], mode: 'time', perSide: true, src: [['C', 96]],
        memo: [[99, '交叉下彎｜大腿小腿後側']],
        why: '加強伸展後腳的腿後側', warn: '後腳膝蓋彎曲；前腳要把後腳往後推直', sides: ['右腳在前繞過左腳（拉左腿）', '左腳在前繞過右腳（拉右腿）'], voice: '後腳打直',
        cues: ['前腳繞過後腳，前後交叉', '往下延伸，前腳把後腳往後推直', '感覺後面這隻腿的腿後側被拉開'],
        anim: ANIM.c2 },
      { name: '髂脛束側推', target: '大腿外側・臀中肌・臀大肌', mus: [['itb', 'gmed'], ['glute', 'obl']], mode: 'time', perSide: true, src: [['C', 148]],
        memo: [[200, '腳交叉，手反方向推出｜髂脛束、臀大腿外側、膝蓋痛']],
        why: '預防跑者常見的膝蓋外側痛（髂脛束症候群）與髖關節緊繃', warn: '只彎上半身、髖沒有推出去', sides: ['左腳站穩、右腳往前交叉（伸展左腳）', '右腳站穩、左腳往前交叉（伸展右腳）'], voice: '髖往外推',
        cues: ['要伸展的腳站穩，另一腳往前交叉約兩個腳寬', '一手撐腰，髖部往反方向推出去', '另一手舉過頭往側邊彎，感覺大腿外側連到屁股被拉開'],
        anim: ANIM.c3 },
      { name: '馬步轉肩', target: '大腿內側・下背', mus: [['add', 'ere'], ['obl']], mode: 'time', perSide: true, src: [['C', 233]],
        memo: [[246, '蹲馬步，手撐肩下壓｜大腿內側、下背']],
        why: '伸展大腿內側與下背', warn: '支撐手彎曲或憋氣；手肘打直、持續呼吸', sides: ['右肩往左下方壓', '左肩往右下方壓'], voice: '手打直，不要憋氣',
        cues: ['蹲馬步，雙手撐在大腿內側把腿撐開', '一邊肩膀往對側下方壓，支撐手打直', '頭往後看，軀幹往後轉'],
        anim: ANIM.c4 },
      { name: '跪姿弓箭步＋後坐', target: '髖關節・髂腰肌・前腳腿後', mus: [['ilio', 'ham'], ['quad', 'gas']], mode: 'time', perSide: true, src: [['C', 306]],
        memo: [[316, '弓箭步，臀前推｜後腿髖關節'], [347, '後坐，腳伸直，前伸展｜大腿後側']],
        why: '伸展髖屈肌（髂腰肌），再接著加強前腳的腿後側', warn: '後腳腳尖往內凹會拉錯位置；腳尖朝正前方、軀幹打直', sides: ['右腳在前、左膝著地', '左腳在前、右膝著地'], voice: '腳尖朝前，屁股往前推',
        parts: [
          { name: '屁股往前推', cues: ['後腳膝蓋著地（可墊東西），後腳腳尖朝正前方', '屁股往前推，身體軀幹打直、頭往上', '感覺後腿髖關節被拉開，不要往內凹'],
            anim: ANIM.c5a },
          { name: '往後坐，前彎摸腳尖', cues: ['屁股往後坐在後腳上', '前腳打直、腳跟著地', '往前延伸摸腳尖，伸展更深層的腿後側'],
            anim: ANIM.c5b },
        ] },
      { name: '翹腳前壓', target: '臀部外側', mus: [['glute', 'piri'], ['gmed']], mode: 'time', perSide: true, src: [['C', 400]],
        memo: [[401, '蹺腳前壓｜股外側']],
        why: '放鬆臀部外側', warn: '屁股坐在地上效果有限；屁股要離地再往前壓', sides: ['右腳翹到左膝上', '左腳翹到右膝上'], voice: '屁股離地',
        cues: ['坐在地上，雙手撐在身後，一腳踩地', '另一腳翹到踩地腳的膝蓋上，屁股離地（坐地上效果有限）', '身體重心往前壓靠近小腿，膝蓋往外壓'],
        anim: ANIM.c6 },
      { name: '股四頭肌伸展', target: '大腿前側', mus: [['quad'], ['ilio']], mode: 'time', perSide: true, src: [['C', 447]],
        memo: [[453, '一腳踩穩，一腳前推｜大腿前側（股四頭）'], [500, '換腳動作']],
        why: '大腿前側太緊容易鐵腿或引起髂脛束問題', warn: '太勉強硬壓；做不到就從起跑預備姿勢開始，手慢慢往後移', sides: ['右腳往後折', '左腳往後折'], voice: '慢慢往後，不要硬壓',
        cues: ['坐姿，一腳踩穩，另一腳膝蓋彎曲往後折、腳跟靠近屁股', '雙手往後撐地，屁股抬起、膝蓋往下壓，感覺大腿前側被拉開', '太難的話：從起跑預備姿勢開始，手慢慢往後移'],
        anim: ANIM.c7 },
      { name: '扶牆小腿伸展', target: '小腿・跟腱', mus: [['gas', 'ach'], ['sol']], mode: 'time', perSide: true, src: [['C', 510]],
        memo: [[519, '扶牆，弓箭步｜跟腱小腿']],
        why: '放鬆小腿（比目魚肌、腓腸肌），也能降低足底筋膜炎的機會', warn: '後腳跟離地就沒效果；腳跟盡量往下踩', sides: ['左腳在後（拉左小腿）', '右腳在後（拉右小腿）'], voice: '腳跟踩地',
        cues: ['雙手撐牆，一腳在前、一腳在後', '前腳往前跨、屁股往前推，後腳跟踩地不要離地', '也可以踩台階或拉筋板，身體往前壓'],
        anim: ANIM.c8 },
    ],
  },
};

// 馬克操（只有講解，不計時、不記錄）：依哲睿Jerry「馬克操ABC」整理
// cues [重點, 說明]、wrongs [錯誤, 改法]、levels 循序練法 [影片秒數, 階段, 說明]；動畫為連續動作（見 fig.js 開頭說明）
const M_G = [100, 178], M_W = [[106, 88], [106, 90]];   // 站立腳、插腰的手
const mk = (d, s, feet, o = {}) => {
  const k = { hip: [100, 99], toe: [0, 0], mk: 0, hw: [0, 0], d, s, feet, ...(o.hands ? {} : { arm: [36, 36] }), ...o };
  return k;
};
// 兩腳輪流：up 抬起時腳的位置、rise 抬腿途中、fall 放下途中、toe 抬起時腳掌角度、t [停留, 放下, 著地, 站穩, 離地, 抬起] 秒數
const mSwap = (up, rise, fall, toe, t) => {
  const half = (n) => {   // n＝1 近側腳先抬、0 遠側腳
    const f = (p) => (n ? [M_G, p] : [p, M_G]), next = (p) => (n ? [p, M_G] : [M_G, p]), low = { hip: [100, 100] };
    const U = { arm: n ? [88, -16] : [-16, 88], toe: n ? [0, toe] : [toe, 0], mk: 1, hw: n ? [0, 1] : [1, 0] }, after = n ? 2 : 0;
    return [mk(t[0], n ? 0 : 2, f(up), U), mk(t[1], 1, f(up), U), mk(t[2], 1, f(fall)), mk(t[3], 1, f(M_G), low), mk(t[4], after, f(M_G), low), mk(t[5], after, next(rise))];
  };
  return [...half(1), ...half(0)];
};
const M_90 = { box: ['M111,81H121V91H111Z', 'M123,106H134V116H123Z', 'M145,124H155V134H145Z'], txt: [[124, 89, '90°'], [116, 126, '90°'], [158, 132, '90°']] };
const M_UP = { hw: [1, 1], mk: 1, hands: M_W };
const MACH = {
  name: '馬克操', videos: ['M'],
  lead: '把跑步的一步拆成三個動作，一個一個練熟。',
  flow: ['抬腿', '下抓', '後收'],
  facts: [
    ['有什麼用', '腳收得快、抬得快，跑起來更省力'],
    ['什麼時候做', '暖身之後、跑步之前'],
    ['怎麼練', '照 A → B → C 的順序。先用走的，做穩了再墊步'],
    ['什麼是墊步', '抬一拍、點地一拍，像小跳步'],
    ['做多少', '各做 2～3 趟，每趟 10～30 公尺'],
    ['小提醒', '慢慢往前，動作做對比較重要；走樣了就休息'],
  ],
  foot: '馬克操由田徑教練 Gerard Mach 設計。影片沒有說要做多少，趟數與距離參考其他教練的建議。',
  moves: [
    { name: '抬腿', mus: [['ilio', 'quad'], []], say: '大腿抬平，做出三個 90 度', at: 129,
      why: '這是跑步時把腿往前抬的動作，也是 B 和 C 的基礎。',
      cues: [['站直', '身體打直，眼睛看前方'], ['抬腿', '身體和大腿、大腿和小腿、小腿和腳掌，都是 90 度'], ['擺手', '手肘彎 90 度前後擺，用手帶動腳'], ['踩下', '腳踩回身體正下方，再換另一腳']],
      wrongs: [['屁股往下坐、身體往後倒', '身體打直，屁股往前推'], ['腳抬太低', '大腿抬到和地面平行'], ['手往後擺時，手肘打開了', '手肘一直保持 90 度']],
      levels: [[137, '原地', '站好，先把三個 90 度做對'], [200, '走路', '抬腿、換邊，慢慢往前走'], [234, '墊步', '一拍抬、一拍點，慢慢往前'],
        [281, '抓節奏', '跟不上時，單腳原地跳兩下，在空中換腳'], [304, '往前', '單腳兩下、空中換腳，邊做邊前進']],
      anim: { labels: ['三個 90 度', '踩回身體正下方', '換另一腳'], wide: true, mus: [['quad', 'f', 0], ['quad', 'n', 1], ['ilio', 'n', 1]], stills: [0, 3, 6], marks: M_90,
        flow: mSwap([140, 138], [106, 158], [128, 165], 0, [1.1, 0.3, 0.25, 0.75, 0.2, 0.25]) } },
    { name: '下抓', mus: [['ham', 'glute'], []], say: '腳畫一個圓，往下抓回來', at: 329,
      why: '練習讓腳踩在身體下方，不要伸到身體前面才著地。',
      cues: [['抬腿', '先和 A 一樣，抬出三個 90 度'], ['放鬆', '小腿放鬆，不要用力往前踢'], ['畫圓', '腳往前、往下畫圓，抓回另一腳旁邊'], ['推臀', '腳抓回來時，屁股往前推']],
      wrongs: [['小腿往前踢出去，屁股留在後面', '小腿放鬆，讓腳畫圓往下抓'], ['一開始就把小腿往前伸', '先抬好三個 90 度，再畫圓'], ['手跟著腳一起畫圓', '先插腰練，熟了再擺手']],
      note: '有些國外教學會把小腿往前伸直再掃回來；這裡照影片的做法，小腿不踢出去。',
      levels: [[337, '放鬆', '雙手抱住大腿再放開，讓腳自然掉下來'], [371, '走路', '抬腿、畫圓，腳拉回另一腳旁邊'], [424, '墊步', '第一拍抬腿，第二拍畫圓下抓'], [482, '加強', '單腳做兩次，在空中換腳']],
      anim: { labels: ['三個 90 度', '小腿放鬆，往下畫圓', '抓回另一腳旁邊'], wide: true, mus: [['ham', 'n', 0], ['glute', '', 1]], stills: [0, 3, 5], marks: M_90, trail: [1, 4], trailStill: 1,
        flow: [mk(1.1, 0, [M_G, [140, 138]], M_UP), mk(0.45, 1, [M_G, [140, 138]], M_UP), mk(0.4, 1, [M_G, [151, 149]], { hands: M_W, hw: [1, 1], toe: [0, -6] }),
          mk(0.4, 1, [M_G, [140, 165]], { hands: M_W, hw: [1, 1] }), mk(0.25, 2, [M_G, [115, 176]], { hands: M_W, hw: [1, 1] }), mk(1.1, 2, [M_G, [101, 178]], { hands: M_W, hw: [0.7, 0.7] }),
          mk(0.3, 0, [M_G, [101, 178]], { hands: M_W, hw: [0.7, 0.7] }), mk(0.3, 0, [M_G, [106, 158]], { hands: M_W, hw: [1, 1] })] } },
    { name: '後收', mus: [['ham', 'ilio'], []], say: '腳從屁股正下方直直收上來', at: 544,
      why: '讓腳離地後馬上收回來，不要拖在身體後面。',
      cues: [['夾腿', '大腿主動往上抬，大約 45 度就好'], ['放鬆', '小腿不出力，跟著大腿上來，腳踝在屁股正下方'], ['擺手', '手肘往後推，到髖關節旁邊就停'], ['踩下', '前腳掌先碰地，再換另一腳']],
      wrongs: [['小腿刻意往上勾', '只抬大腿，小腿會自己跟上'], ['落地時腳跟先碰地', '前腳掌先碰地'], ['手往後擺太多，身體跟著轉', '手肘到髖關節旁邊就停']],
      note: '各家對 C 的教法不同，也有人練腳跟踢屁股或往後蹬；這裡照影片的做法。',
      levels: [[562, '認識', '大腿抬約 45 度，腳踝在屁股正下方'], [589, '走路', '夾腿、換邊，小腿跟著上來'], [629, '墊步', '一拍夾、一拍點，慢慢往前'],
        [670, '結合 A', '兩次 45 度（C），接一次 90 度（A）'], [702, '連續', '把上面的動作連起來，不停頓往前']],
      anim: { labels: ['大腿抬 45 度', '踩回身體正下方', '換另一腳'], wide: true, mus: [['ham', 'f', 0], ['ham', 'n', 1], ['ilio', 'n', 1]], stills: [0, 3, 6],
        marks: { box: ['M100,99V131A32,32 0 0 0 122.6,121.6Z'], guide: 'M100,131V150', txt: [[125, 146, '45°']] },
        flow: mSwap([100, 155.5], [101, 168], [100, 168], 38, [1.1, 0.28, 0.2, 0.8, 0.18, 0.2]) } },
  ],
};

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const mmss = (s) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
const ytUrl = (id, t) => `https://www.youtube.com/watch?v=${id}${t ? `&t=${t}s` : ''}`;
const srcUrl = ([v, t]) => ytUrl(VIDEOS[v].id, t);
const photoUrl = (rid, mi) => `assets/photos/${rid}-${mi + 1}.jpg`;

// ---------- 資料 ----------
const DEFAULTS = { sec: 15, prep: 5, voice: true, beep: true };
let db = load();

function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
  if (!d || typeof d !== 'object') d = {};
  const records = Array.isArray(d.records) ? d.records.filter((r) => r && ROUTINES[r.type] && r.date) : [];
  const settings = { ...DEFAULTS, ...(d.settings && typeof d.settings === 'object' ? d.settings : {}) };
  if (![15, 20, 30].includes(settings.sec)) settings.sec = DEFAULTS.sec;
  if (![3, 5, 10].includes(settings.prep)) settings.prep = DEFAULTS.prep;
  settings.voice = !!settings.voice;
  settings.beep = !!settings.beep;
  return { records, settings };
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { toast('無法儲存（儲存空間不足或被瀏覽器封鎖）'); }
}

// ---------- 組出每一段 ----------
// 每段：{ mi, move, side(0/1/null), pi, part, mode, sec, prep }
function buildSegs(rid, s = db.settings) {
  const segs = [];
  ROUTINES[rid].moves.forEach((move, mi) => {
    const sides = move.perSide ? [0, 1] : [null];
    const parts = move.parts || [null];
    sides.forEach((side) => parts.forEach((part, pi) => {
      segs.push({ mi, move, side, pi, part, mode: 'time', sec: s.sec, prep: pi === 0 ? s.prep : 0 });
    }));
  });
  return segs;
}

function estimate(rid) {
  const total = buildSegs(rid).reduce((a, g) => a + g.sec + g.prep, 0);
  return Math.max(1, Math.round(total / 60));
}

// ---------- 聲音、語音、螢幕常亮 ----------
let actx = null;
function unlockAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!actx && AC) actx = new AC();
    if (actx && actx.state === 'suspended') actx.resume();
  } catch (e) { actx = null; }
}
function beep(freq = 880, ms = 130) {
  if (!db.settings.beep || !actx) return;
  try {
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g); g.connect(actx.destination);
    o.start(t); o.stop(t + ms / 1000 + 0.03);
  } catch (e) { /* 不支援就不響 */ }
}
function buzz(ms) { try { if (typeof navigator.vibrate === 'function') navigator.vibrate(ms); } catch (e) { /* iPhone 不支援 */ } }

let zhVoice;
function pickVoice() {
  if (zhVoice !== undefined) return zhVoice;
  const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
  if (!vs.length) return null;
  zhVoice = vs.find((v) => /zh[-_]TW/i.test(v.lang)) || vs.find((v) => /^zh/i.test(v.lang)) || null;
  return zhVoice;
}
// iPhone：語音必須先在「點擊」當下說過一次，之後計時器才能發聲，所以開始時一定在點擊裡呼叫
// iPhone（WebKit bug 191745）：cancel() 後立刻 speak() 可能整句被吞掉 →
// 沒在說話就直接說（保持在點擊當下）；正在說話才中斷，稍等 120ms 再說，並呼叫 resume() 保險
let sayTok = 0;
const speaking = () => { try { return !!window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending); } catch (e) { return false; } };
function say(text) {
  if (!db.settings.voice || !('speechSynthesis' in window)) return;
  const tok = ++sayTok;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-TW'; u.rate = 1.05;
    const v = pickVoice(); if (v) u.voice = v;
    const go = () => {
      if (tok !== sayTok) return;   // 等待期間又有新的一句，舊的就不說
      try { speechSynthesis.speak(u); speechSynthesis.resume(); } catch (e) { /* 不支援就不說 */ }
    };
    if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); setTimeout(go, 120); }
    else go();
  } catch (e) { /* 不支援就不說 */ }
}

let wake = null;
async function keepAwake(on) {
  try {
    if (on) {
      if (!wake && 'wakeLock' in navigator && document.visibilityState === 'visible') {
        wake = await navigator.wakeLock.request('screen');
        wake.addEventListener('release', () => { wake = null; });
      }
    } else if (wake) { const w = wake; wake = null; await w.release(); }
  } catch (e) { wake = null; }
}

// ---------- 跟著做 ----------
let run = null;   // { rid, segs, i, phase:'prep'|'go', endAt, total, left, paused, startedAt, done:Set, lastSec, half }
let timer = 0;

// 跟著做時在瀏覽紀錄加一筆，Android 返回鍵（或手勢返回）會先觸發 popstate，而不是直接離開 App
let inPlayer = false;
function enterPlayerState() { if (!inPlayer) { history.pushState({ player: 1 }, ''); inPlayer = true; } }
function leavePlayerState() { if (inPlayer) { inPlayer = false; history.back(); } }

function startRoutine(rid) {
  unlockAudio();
  enterPlayerState();
  run = { rid, segs: buildSegs(rid), i: 0, phase: '', endAt: 0, total: 0, left: 0, paused: false,
    startedAt: Date.now(), done: new Set(), lastSec: -1, half: false };
  const p = $('#player');
  p.className = `player ${rid}`;
  p.hidden = false;
  $('#pRoutine').textContent = ROUTINES[rid].name;
  $('#pBar').innerHTML = ROUTINES[rid].moves.map(() => '<i></i>').join('');
  keepAwake(true);
  clearInterval(timer);
  timer = setInterval(tick, 200);
  enterSeg(0, `${ROUTINES[rid].name}開始。`);
}

function enterSeg(i, lead = '') {
  const seg = run.segs[i];
  const prev = run.segs[run.i];
  run.i = i; run.paused = false; run.lastSec = -1; run.half = false;
  const sameMove = i > 0 && prev && prev !== seg && prev.mi === seg.mi;
  let words;
  if (seg.prep) {
    setPhase('prep', seg.prep);
    // 準備只有 3～5 秒：語音只唸動作名稱與姿勢提醒，做法（例：左右交替往前走）看畫面
    const tip = seg.move.voice ? `。${seg.move.voice}` : '';
    words = lead + (sameMove && seg.side === 1 ? `換邊${seg.move.sides ? '，' + seg.move.sides[1] : ''}`
      : `${i ? '下一個，' : ''}${seg.move.name}${tip}`);
  } else {
    setPhase('go', seg.sec);
    words = lead + (seg.part ? seg.part.name : '開始');
  }
  say(words);
  render();
}

function setPhase(phase, sec) {
  run.phase = phase;
  run.total = sec * 1000;
  run.endAt = Date.now() + run.total;
  run.lastSec = -1; run.half = false;
}

function tick() {
  if (!run || run.paused) return;
  const left = run.endAt - Date.now();
  const sec = Math.ceil(left / 1000);
  if (left <= 0) {
    if (run.phase === 'prep') {
      setPhase('go', run.segs[run.i].sec);
      beep(1175, 220); buzz(80);
      // 準備的提醒還沒唸完就不切斷，開始改由提示音與震動表示
      if (!speaking()) say(run.segs[run.i].part ? run.segs[run.i].part.name : '開始');
      render();
    } else {
      beep(1320, 300); buzz(200);
      run.done.add(run.i);
      next();
    }
    return;
  }
  if (sec !== run.lastSec) {
    run.lastSec = sec;
    if (sec <= 3) beep(sec === 1 ? 990 : 880);
    if (run.phase === 'go' && !run.half && run.total >= 14000 && left <= run.total / 2 && left > 4000) {
      run.half = true; say(run.rid === 'warm' ? '保持節奏' : '吸氣，吐氣放鬆');
    }
  }
  renderClock();
}

function next() {
  if (run.i + 1 < run.segs.length) enterSeg(run.i + 1);
  else finish();
}

function togglePause() {
  if (!run) return;
  if (run.paused) { run.paused = false; run.endAt = Date.now() + run.left; unlockAudio(); keepAwake(true); }
  else { run.paused = true; run.left = Math.max(0, run.endAt - Date.now()); sayTok++; if (window.speechSynthesis) speechSynthesis.cancel(); }
  render();
}

function stopRun() {
  clearInterval(timer); timer = 0;
  sayTok++;
  if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) { /* 略 */ }
  keepAwake(false);
  $('#player').hidden = true;
}

function finish() {
  const r = run;
  const dur = Math.round((Date.now() - r.startedAt) / 1000);
  const now = new Date();
  // 完成不到一半（例如一路按「下一個」跳過）就不記錄，避免紀錄、本週次數、首頁打勾失真
  const counted = r.done.size >= Math.ceil(r.segs.length / 2);
  if (counted) {
    db.records.push({ id: now.getTime().toString(36) + Math.random().toString(36).slice(2, 6), type: r.rid,
      date: ymd(now), t: now.getTime(), dur, done: r.done.size, total: r.segs.length });
    save();
  }
  stopRun();
  run = null;
  const f = $('#finish');
  f.className = `player finish ${r.rid}`;
  $('#fTitle').textContent = counted ? `${ROUTINES[r.rid].name}完成！` : `${ROUTINES[r.rid].name}結束`;
  $('#fInfo').textContent = `用時 ${mmss(dur)}・完成 ${r.done.size}／${r.segs.length} 段`
    + (counted ? '' : '・完成不到一半，這次不記錄');
  $('#fTip').textContent = !counted ? '下次試著跟著計時做完，效果會比較好。'
    : r.rid === 'warm' ? '身體準備好了，出發吧！跑完記得回來收操。' : '辛苦了！好好補充水分，讓肌肉準備下一次訓練。';
  f.hidden = false;
  say(!counted ? '已結束' : r.rid === 'warm' ? '暖身完成，出發吧' : '收操完成，辛苦了');
  renderHome(); renderLog();
}

function render() {
  if (!run) return;
  const seg = run.segs[run.i];
  const move = seg.move;
  const moves = ROUTINES[run.rid].moves;
  const p = $('#player');
  p.classList.toggle('prep', run.phase === 'prep');
  $('#pCount').textContent = `第 ${seg.mi + 1}／${moves.length} 個動作`;
  $$('#pBar i').forEach((el, k) => { el.className = k < seg.mi ? 'done' : k === seg.mi ? 'now' : ''; });
  $('#pTarget').textContent = move.target;
  $('#pName').textContent = move.name;
  const hint = seg.side !== null && move.sides ? `：${move.sides[seg.side]}` : '';
  const side = seg.side === null ? '' : (seg.side === 0 ? '第一邊' : '換邊') + hint;
  $('#pSide').textContent = seg.side === null && move.note ? move.note : [side, seg.part ? seg.part.name : ''].filter(Boolean).join('・');
  $('#pCues').innerHTML = (seg.part ? seg.part.cues : move.cues).map((c) => `<li>${esc(c)}</li>`).join('')
    + (move.warn ? `<li class="warn">${esc(move.warn)}</li>` : '');
  $('#pVideo').href = srcUrl(move.src[0]);
  setStage(run.rid, seg);
  const main = $('#pMain');
  main.textContent = run.paused ? '繼續' : '暫停';
  // 3. 暫停時動畫也停住
  const fig = $('#pFig svg.fig');
  if (fig) fig._paused = run.paused;
  renderClock();
}

function renderClock() {
  const num = $('#pNum'), ph = $('#pPhase'), ring = $('#pRing');
  const left = run.paused ? run.left : Math.max(0, run.endAt - Date.now());
  num.textContent = Math.ceil(left / 1000); num.className = '';
  ph.innerHTML = run.paused ? '已暫停' : run.phase === 'prep' ? '準備' : `秒<span>・${run.rid === 'warm' ? '保持節奏' : '配合呼吸'}</span>`;
  ring.style.strokeDashoffset = RING * (1 - left / run.total);
}

// 動畫／照片區：有影片截圖的動作可以點一下切換
let figMode = 'anim';
let stageKey = '';
function setStage(rid, seg) {
  const anim = (seg.part && seg.part.anim) || seg.move.anim;
  const key = `${rid}-${seg.mi}-${seg.pi}-${figMode}`;
  const btn = $('#pFigBtn');
  btn.hidden = !seg.move.photo;
  btn.textContent = figMode === 'photo' ? '看動畫' : '看照片';
  if (key === stageKey) return;
  stageKey = key;
  const box = $('#pFig');
  const old = box.querySelector('svg, img');
  let el = null;
  if (figMode === 'photo' && seg.move.photo) {
    el = new Image();
    el.src = photoUrl(rid, seg.mi); el.alt = `${seg.move.name} 影片截圖`;
  } else if (anim) { el = FIG.create(anim); el._capEl = $('#pStep'); }
  $('#pStep').textContent = el && el._capEl ? FIG.poseAt(el._anim, 0).label : '';
  if (old && el) box.replaceChild(el, old);
  else if (el) box.prepend(el);
  else if (old) old.replaceWith(document.createComment(''));
}

// ---------- 頁面 ----------
function renderHome() {
  const today = ymd(new Date());
  const doneToday = new Set(db.records.filter((r) => r.date === today).map((r) => r.type));
  ['warm', 'cool'].forEach((rid) => {
    const n = ROUTINES[rid].moves.length;
    $(`#meta${rid === 'warm' ? 'Warm' : 'Cool'}`).textContent = `${n} 個動作・約 ${estimate(rid)} 分鐘`;
    $(`.routine.${rid}`).classList.toggle('done', doneToday.has(rid));
  });
  const d = new Date();
  const w = '日一二三四五六'[d.getDay()];
  const msg = doneToday.size === 2 ? '今天暖身、收操都完成了 👍'
    : doneToday.has('warm') ? '已暖身，跑完記得收操'
      : doneToday.has('cool') ? '今天已收操' : '跑前暖身、跑後收操，降低受傷風險';
  $('#todayInfo').textContent = `${d.getMonth() + 1}/${d.getDate()}（${w}）${msg}`;
}

let moveTab = 'warm';
function renderMoves() {
  const R = moveTab === 'mach' ? MACH : ROUTINES[moveTab];
  $$('#moveSeg button').forEach((b) => b.classList.toggle('on', b.dataset.r === moveTab));
  const vc = $('#videoCard');
  vc.innerHTML = R.videos.map((v) => `<a class="video-card" href="${ytUrl(VIDEOS[v].id)}" target="_blank" rel="noopener">
    <span class="play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>
    <span>${esc(VIDEOS[v].title)}<small>${esc(VIDEOS[v].who)}・在 YouTube 觀看完整影片</small></span></a>`).join('');
  $('#photoNote').hidden = !R.moves.some((m) => m.photo);   // 沒有截圖（線上版、馬克操）就不提截圖版權
  if (R === MACH) { renderMach(); return; }
  const kind = moveTab === 'warm' ? '活動到的肌肉' : '伸展到的肌肉';
  $('#moveList').innerHTML = R.moves.map((m, k) => {
    const dose = `${m.perSide ? '每邊 ' : ''}${db.settings.sec} 秒`;
    const steps = m.parts
      ? m.parts.map((p, j) => `<li><b>${j + 1}. ${esc(p.name)}</b>：${p.cues.map(esc).join('；')}</li>`).join('')
      : m.cues.map((c) => `<li>${esc(c)}</li>`).join('');
    return `<article class="move">
      <div class="move-head"><span class="move-no">${k + 1}</span>
        <div><b>${esc(m.name)}</b><small>${esc(m.target)}</small></div><span class="dose">${esc(dose)}</span></div>
      <div class="media" data-mi="${k}"></div>
      <ol${m.parts ? ' style="list-style:none;padding-left:4px"' : ''}>${steps}</ol>
      ${m.note ? `<p class="note">${esc(m.note)}</p>` : ''}
      ${m.sides ? `<p class="note">左右順序：先${esc(m.sides[0])}，再${esc(m.sides[1])}</p>` : ''}
      ${m.warn ? `<p class="warn">${esc(m.warn)}</p>` : ''}
      ${muscleHtml(m, kind)}
      ${m.why ? `<p class="why"><b>為什麼做</b>：${esc(m.why)}</p>` : ''}
      ${m.byEye ? '<p class="note">※ 此影片沒有口述，要點依畫面整理</p>' : ''}
      <div class="links">${m.src.map((sv) => `<a href="${srcUrl(sv)}" target="_blank" rel="noopener">▶ ${esc(VIDEOS[sv[0]].who)} ${mmss(sv[1])}</a>`).join('')}</div>
      ${m.memo ? `<div class="memo"><span>網友整理（YouTube 留言 @j-xsx）</span>${m.memo.map(([t, x]) =>
        `<a href="${srcUrl([m.src[0][0], t])}" target="_blank" rel="noopener"><b>${mmss(t)}</b>${esc(x)}</a>`).join('')}</div>` : ''}
    </article>`;
  }).join('');
  // 上排：動畫＋影片截圖；下排：分解步驟
  $$('#moveList .media').forEach((box) => {
    const m = R.moves[+box.dataset.mi];
    const anims = m.parts ? m.parts.map((x) => x.anim) : [m.anim];
    const top = document.createElement('div'); top.className = 'media-top';
    const rows = anims.map((an) => {
      const row = document.createElement('div'); row.className = `steps n${an.labels.length}`;
      top.appendChild(FIG.create(an));
      an.labels.forEach((x, i) => {
        const f = document.createElement('figure');
        f.innerHTML = `<figcaption><b>${i + 1}</b><span>${esc(x)}</span></figcaption>`;
        f.prepend(FIG.create(an, i));
        row.appendChild(f);
      });
      return row;
    });
    if (m.photo) {
      const img = new Image();
      img.src = photoUrl(moveTab, +box.dataset.mi); img.alt = `${m.name} 影片截圖`; img.loading = 'lazy';
      top.appendChild(img);
    }
    box.append(top, ...rows);
  });
  fillMuscles(R);
}

// 肌肉圖：正面、背面各一個人，紅色＝主要、淡紅＝次要，旁邊標名稱
function muscleHtml(m, title) {
  const li = (ids, cls, t) => (ids.length ? `<li class="${cls}"><b>${t}</b>${ids.map((x) => `${MUSCLE[x][0]}<small>（${MUSCLE[x][1]}）</small>`).join('、')}</li>` : '');
  return `<section class="mus"><h3>${title}</h3><div class="mus-map"></div><ul>${li(m.mus[0], 'main', '主要')}${li(m.mus[1], 'sub', '次要')}</ul></section>`;
}
function fillMuscles(R) {
  $$('#moveList .mus-map').forEach((el, k) => el.append(FIG.muscleMap(R.moves[k].mus, MUSCLE)));
}

// 馬克操講解頁：總覽（A→B→C）＋三張動作卡
function renderMach() {
  const L = 'ABC';
  const link = (t) => `href="${ytUrl(VIDEOS.M.id, t)}" target="_blank" rel="noopener"`;
  $('#moveList').innerHTML = `<section class="card m-intro">
      <p class="m-lead">${esc(MACH.lead)}</p>
      <div class="m-flow">${MACH.flow.map((t, k) => `<button data-go="${k}"><span class="m-pic"></span><b>${L[k]}</b>${esc(t)}</button>`).join('<i aria-hidden="true">→</i>')}</div>
      <dl class="m-facts">${MACH.facts.map(([t, x]) => `<div><dt>${esc(t)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
      <p class="m-foot">${esc(MACH.foot)}</p>
    </section>` + MACH.moves.map((m, k) => `<article class="move m-card">
      <header class="m-head"><span class="m-no">${L[k]}</span><div><h2>${esc(m.name)}</h2><p>${esc(m.say)}</p></div></header>
      <div class="m-stage" data-mi="${k}"><p class="m-cap"></p></div>
      <div class="m-steps"></div>
      <p class="m-tip" aria-live="polite"></p>
      <h3>怎麼做</h3>
      <ol class="m-cues">${m.cues.map(([t, x]) => `<li><b>${esc(t)}</b><span>${esc(x)}</span></li>`).join('')}</ol>
      <h3>常見錯誤</h3>
      <ul class="m-wrongs">${m.wrongs.map(([w, f]) => `<li><span class="bad">${esc(w)}</span><span class="good">${esc(f)}</span></li>`).join('')}</ul>
      <h3>為什麼要練</h3>
      <p class="m-why">${esc(m.why)}</p>
      ${muscleHtml(m, '用到的肌肉')}
      <h3>由簡單到難，一步一步練</h3>
      <div class="m-levels">${m.levels.map(([t, n, x]) => `<a ${link(t)}><b>${esc(n)}</b><span>${esc(x)}</span><time>▶ ${mmss(t)}</time></a>`).join('')}</div>
      ${m.note ? `<p class="m-foot">${esc(m.note)}</p>` : ''}
      <a class="m-video" ${link(m.at)}>▶ 看影片示範（${mmss(m.at)}）</a>
    </article>`).join('');
  fillMuscles(MACH);
  $$('#moveList .m-pic').forEach((el, k) => el.append(FIG.create(MACH.moves[k].anim, k === 1 ? 1 : 0)));
  $$('#moveList .m-stage').forEach((box) => {
    const { anim } = MACH.moves[+box.dataset.mi], cap = box.querySelector('.m-cap'), steps = box.nextElementSibling;
    const say = (i) => `<i>${i + 1}</i>${esc(anim.labels[i])}`;
    const svg = FIG.create(anim), tip = steps.nextElementSibling;
    let held = null;
    // 點小圖：動畫停在那一步；再點一次繼續
    const hold = (i) => {
      held = i;
      FIG.hold(svg, i);
      [...steps.children].forEach((f, j) => f.setAttribute('aria-pressed', j === i));
      tip.textContent = i === null ? '點小圖，可以停在那一步慢慢看' : '已停在這一步，再點一次繼續';
    };
    anim.labels.forEach((_, i) => {
      const f = document.createElement('button');
      f.innerHTML = `<span class="m-lbl">${say(i)}</span>`;
      f.prepend(FIG.create(anim, i));
      f.addEventListener('click', () => hold(held === i ? null : i));
      steps.append(f);
    });
    hold(null);
    // 動畫做到哪一步，上方文字與下方分解圖跟著亮
    svg._onStep = (i) => { cap.innerHTML = say(i); [...steps.children].forEach((f, j) => f.classList.toggle('on', j === i)); };
    svg._onStep(0);
    box.append(svg);
  });
  $$('#moveList [data-go]').forEach((b) => b.addEventListener('click', () => {
    $$('#moveList .m-card')[+b.dataset.go].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }));
}

function weekStart(d) {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  s.setDate(s.getDate() - ((s.getDay() + 6) % 7));   // 週一開始
  return ymd(s);
}

function streakDays() {
  const dates = new Set(db.records.map((r) => r.date));
  const d = new Date();
  if (!dates.has(ymd(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (dates.has(ymd(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function renderLog() {
  const now = new Date();
  const ws = weekStart(now);
  const week = db.records.filter((r) => r.date >= ws);
  $('#weekWarm').textContent = week.filter((r) => r.type === 'warm').length;
  $('#weekCool').textContent = week.filter((r) => r.type === 'cool').length;
  $('#streak').textContent = streakDays();

  const days = [];
  for (let k = 13; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - k);
    const key = ymd(d);
    const types = new Set(db.records.filter((r) => r.date === key).map((r) => r.type));
    days.push(`<div class="${k === 0 ? 'today' : ''}"><i class="${types.has('warm') ? 'w' : ''}"></i><i class="${types.has('cool') ? 'c' : ''}"></i>${d.getDate()}</div>`);
  }
  $('#days').innerHTML = days.join('');

  const list = [...db.records].sort((a, b) => b.t - a.t).slice(0, 60);
  if (!list.length) { $('#logList').innerHTML = '<div class="empty">還沒有紀錄。做完一次暖身或收操就會出現在這裡。</div>'; }
  else {
    const groups = new Map();
    list.forEach((r) => { if (!groups.has(r.date)) groups.set(r.date, []); groups.get(r.date).push(r); });
    $('#logList').innerHTML = [...groups].map(([date, rs]) => {
      const d = new Date(`${date}T00:00:00`);
      return `<div class="day-row">${d.getMonth() + 1}/${d.getDate()}（${'日一二三四五六'[d.getDay()]}）</div>
      <div class="records">${rs.map((r) => {
        const t = new Date(r.t);
        return `<div class="rec"><span class="dot ${r.type}"></span>
          <div class="mid">${ROUTINES[r.type].name}<small>${pad(t.getHours())}:${pad(t.getMinutes())}・用時 ${mmss(r.dur || 0)}・${r.done}／${r.total} 段</small></div>
          <button class="del" data-del="${esc(r.id)}" aria-label="刪除這筆">✕</button></div>`;
      }).join('')}</div>`;
    }).join('');
  }
  $('#countInfo').textContent = `共 ${db.records.length} 筆`;
}

function renderSettings() {
  $$('[data-set]').forEach((g) => {
    const k = g.dataset.set;
    const v = typeof db.settings[k] === 'boolean' ? (db.settings[k] ? '1' : '0') : String(db.settings[k]);
    g.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  });
  $('#version').textContent = `版本 ${VERSION}`;
}

let toastTimer = 0;
function toast(text) {
  const t = $('#toast');
  t.textContent = text; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

function showView(v) {
  $$('.view').forEach((el) => el.classList.toggle('active', el.id === `view-${v}`));
  $$('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
  window.scrollTo(0, 0);
}

// ---------- 事件 ----------
$('#tabbar').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (b) showView(b.dataset.view);
});
$$('[data-start]').forEach((b) => b.addEventListener('click', () => startRoutine(b.dataset.start)));
$('#moveSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (b) { moveTab = b.dataset.r; renderMoves(); }
});
$('#pMain').addEventListener('click', togglePause);
$('#pNext').addEventListener('click', () => { unlockAudio(); next(); });
$('#pPrev').addEventListener('click', () => {
  unlockAudio();
  const cur = run.segs[run.i];
  // 回到上一個動作的第一段；已經在第一段就重來
  let k = run.i;
  while (k > 0 && run.segs[k - 1].mi === cur.mi) k--;
  if (k === run.i && k > 0) { k--; while (k > 0 && run.segs[k - 1].mi === run.segs[k].mi) k--; }
  enterSeg(k);
});
// 中途結束：先暫停、確認後才結束；回傳是否真的結束
function confirmEnd() {
  if (!run) return true;
  const wasPaused = run.paused;
  if (!wasPaused) togglePause();
  if (confirm('還沒做完，確定要結束嗎？（這次不會記錄）')) { stopRun(); run = null; return true; }
  if (!wasPaused) togglePause();
  return false;
}
$('#pClose').addEventListener('click', () => { if (confirmEnd()) leavePlayerState(); });
window.addEventListener('popstate', () => {
  if (!inPlayer) return;
  inPlayer = false;                       // 這一筆瀏覽紀錄已被返回鍵用掉
  if (run) {
    if (confirmEnd()) showView('home');
    else enterPlayerState();              // 不結束：補回一筆，下次返回還會再問
  } else if (!$('#finish').hidden) { $('#finish').hidden = true; showView('home'); }
});
$('#pFigBtn').addEventListener('click', () => {
  figMode = figMode === 'photo' ? 'anim' : 'photo';
  if (run) setStage(run.rid, run.segs[run.i]);
});
$('#fHome').addEventListener('click', () => { $('#finish').hidden = true; showView('home'); leavePlayerState(); });

$('#logList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  if (!confirm('刪除這筆紀錄？')) return;
  db.records = db.records.filter((r) => r.id !== b.dataset.del);
  save(); renderLog(); renderHome();
});

$$('[data-set]').forEach((g) => g.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const k = g.dataset.set;
  db.settings[k] = typeof DEFAULTS[k] === 'boolean' ? b.dataset.v === '1' : Number(b.dataset.v);
  save(); renderSettings(); renderHome(); renderMoves();
}));
$('#btnTest').addEventListener('click', () => {
  unlockAudio();
  if (!db.settings.voice && !db.settings.beep) { toast('語音與提示音都已關閉'); return; }
  beep(880); setTimeout(() => beep(1320, 300), 400);
  say('吸氣，吐氣放鬆');
});
$('#btnClear').addEventListener('click', () => {
  if (!db.records.length) { toast('目前沒有紀錄'); return; }
  if (!confirm(`確定清除全部 ${db.records.length} 筆紀錄？清除後無法復原。`)) return;
  db.records = []; save(); renderLog(); renderHome(); toast('已清除');
});

// 切到別的 App 或關螢幕：自動暫停；回來時重新要求螢幕常亮
// App 留在背景跨過午夜：回來時重新整理首頁與紀錄頁的「今天」
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { renderHome(); renderLog(); }
  if (!run) return;
  if (document.hidden) { if (!run.paused) togglePause(); }
  else keepAwake(true);
});
if (window.speechSynthesis) speechSynthesis.addEventListener?.('voiceschanged', () => { zhVoice = undefined; });

// ---------- 啟動 ----------
renderHome(); renderMoves(); renderLog(); renderSettings();
FIG.start();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // 同網域其他 App 可能清掉本 App 的離線快取 → 每次開啟都請 service worker 檢查並補回
  navigator.serviceWorker.ready.then((r) => { if (r.active) r.active.postMessage('heal'); }).catch(() => {});
}

'use strict';
// 跑步暖身收操：動作內容整理自 YouTube「哲睿Jerry」新手友善特區（暖身、收操）與「光頭神童 李翰暄」動態伸展
const VERSION = '1.4.0';
const KEY = 'warmcool-v1';
const REPS_EST = 60;          // 次數型動作估計秒數（只用來顯示「約幾分鐘」）
const RING = 552.92;          // 2π × 88

// 影片來源：J＝哲睿Jerry 暖身、C＝哲睿Jerry 收操、S＝光頭神童 李翰暄 動態伸展（無口述，依畫面整理）
const VIDEOS = {
  J: { id: 'TIJtdYjZX1k', who: '哲睿Jerry', title: '只要10分鐘~就提高跑步運動表現！熱身！' },
  S: { id: 'cDzhxa1aOqM', who: '光頭神童 李翰暄', title: '7分鐘跑步必做 動態伸展' },
  C: { id: 'RRvW_NBtjmo', who: '哲睿Jerry', title: '跟著做！可以降低下次受傷風險！收操' },
};

// mode：time＝計時（秒數依設定）、reps＝做完按「完成」
// perSide：左右各做一次；parts：同一邊連續做的分段（例：弓箭步 → 往後坐）
// src：[影片代號, 示範開始秒數]；photo：assets/photos/ 有影片截圖
// anim：小人動畫（fig.js），poses 之間來回補間
const STAND = { hip: [100, 99], t: 0, feet: [[96, 178], [104, 178]], hands: [[97, 140], [104, 140]] };
const FSTAND = { view: 'front', hip: [100, 99], t: 0, feet: [[91, 178], [109, 178]], hands: [[80, 140], [120, 140]] };
const P = (o, base = STAND) => ({ ...base, ...o });

const ROUTINES = {
  warm: {
    name: '跑前暖身', videos: ['J', 'S'],
    moves: [
      { name: '扶牆左右擺腿', target: '臀肌・髖關節', mode: 'time', perSide: true, src: [['J', 44], ['S', 383]],
        cues: ['面向牆或欄杆，雙手扶好站穩', '一腳在身體前方左右擺動', '幅度由小到大、速度由慢到快，可以加一點墊腳'],
        anim: { labels: ['往內擺', '往外擺'], hl: ['nL0'], trace: 'nF', move: 0.7, props: [{ type: 'bar', x1: 56, x2: 144, y: 96 }], poses: [
          P({ feet: [[91, 178], [74, 168]], hands: [[80, 98], [120, 98]] }, FSTAND),
          P({ feet: [[91, 178], [150, 160]], hands: [[80, 98], [120, 98]] }, FSTAND)] } },
      { name: '扶牆前後擺腿', target: '髖關節・腿後側・臀部', mode: 'time', perSide: true, src: [['J', 85], ['S', 367]],
        cues: ['側身扶著牆或欄杆', '外側腳往前、往後擺動抬高', '同樣由小到大、由慢到快，身體保持直立'],
        anim: { labels: ['往前擺', '往後擺'], hl: ['nL0'], trace: 'nF', move: 0.8, props: [{ type: 'bar', x1: 56, x2: 150, y: 92 }], poses: [
          P({ feet: [[100, 178], [158, 128]], hands: [[106, 94], [92, 134]], toe: [0, -20] }),
          P({ feet: [[100, 178], [44, 160]], hands: [[106, 94], [110, 132]], toe: [0, 40] })] } },
      { name: '抱膝墊腳走', target: '臀大肌・腿後側・核心・踝關節', mode: 'time', perSide: false, src: [['J', 146], ['S', 27]],
        note: '左右交替往前走（約 10～15 公尺）',
        cues: ['站直，雙手抱住膝蓋往胸口拉', '支撐腳往上墊腳、站穩', '放下往前走一步換邊，肚子穩定不要歪'],
        anim: { labels: ['站直', '抱膝到胸口・墊腳'], hl: ['nL0'], trace: 'nK', move: 0.8, hold: 0.6, poses: [STAND,
          P({ hip: [100, 94], feet: [[100, 178], [112, 126]], toe: [55, 20], hands: [[132, 98], [134, 96]] })] } },
      { name: '抱腳走（臀外側）', target: '臀部外側・髖關節', mode: 'time', perSide: false, src: [['S', 47]],
        note: '左右交替往前走',
        cues: ['抬起一腳，膝蓋朝外、小腿橫在身體前', '雙手抱住小腿與腳踝，往胸口拉', '支撐腳站直，放下往前走一步換邊'],
        anim: { labels: ['站直', '小腿抱到胸前・膝朝外'], hl: ['nL0'], trace: 'nF', move: 0.8, hold: 0.6, poses: [FSTAND,
          P({ hip: [100, 96], feet: [[91, 178], [84, 124]], kb: [1, -1], hands: [[86, 122], [124, 112]] }, FSTAND)] } },
      { name: '行進股四頭伸展', target: '大腿前側・髖屈肌', mode: 'time', perSide: false, src: [['S', 75]],
        note: '左右交替往前走',
        cues: ['一手抓住同側腳背，把腳跟拉向屁股', '另一手往上伸直，身體站高', '膝蓋朝下、不要往外開，放下往前走換邊'],
        anim: { labels: ['站直', '抓腳跟貼屁股・手上舉'], hl: ['nL0'], trace: 'nF', move: 0.8, hold: 0.7, poses: [STAND,
          P({ feet: [[100, 178], [82, 104]], toe: [0, -60], hands: [[108, 30], [80, 116]] })] } },
      { name: '坐姿划船', target: '大腿・小腿後側', mode: 'time', perSide: false, src: [['J', 203], ['S', 7]],
        note: '左右交替往前走',
        cues: ['前腳小步往前，前後腳距離不超過一個腳掌', '前腳腳跟著地、膝蓋打直，後腳微彎、屁股往後坐', '雙手往下划過地面，再往上延伸'],
        anim: { labels: ['手往上延伸', '屁股後坐・手往下划'], hl: ['nL0', 'nL1'], trace: 'nH', move: 1.0, hold: 0.3, poses: [
          P({ hip: [92, 104], t: 10, feet: [[92, 178], [124, 178]], toe: [0, -35], hands: [[106, 4], [110, 4]] }),
          P({ hip: [84, 114], t: 62, feet: [[92, 178], [124, 178]], toe: [0, -35], hands: [[136, 172], [140, 170]] })] } },
      { name: '側弓箭步', target: '大腿內側（內收肌）', mode: 'time', perSide: false, src: [['S', 111]],
        note: '左右交替',
        cues: ['雙腳打開約兩倍肩寬，腳尖朝前', '往一側蹲、屁股往後坐，另一腳伸直、腳掌貼地', '感覺伸直腳的大腿內側被拉開，再換邊'],
        anim: { labels: ['雙腳打開', '往一側蹲・另腳伸直'], hl: ['fL0'], trace: 'hip', move: 1.0, hold: 0.5, poses: [
          P({ hip: [100, 103], feet: [[62, 178], [138, 178]], hands: [[94, 134], [106, 134]] }, FSTAND),
          P({ hip: [126, 128], feet: [[62, 178], [138, 178]], hands: [[118, 150], [130, 150]] }, FSTAND)] } },
      { name: '跨欄走（開髖）', target: '髖關節・鼠蹊部', mode: 'time', perSide: false, src: [['S', 187]],
        note: '左右交替往前走',
        cues: ['想像跨過身旁的欄架：膝蓋抬起往外打開', '由側面繞到前方再放下，往前走一步', '身體保持直立不要歪，換另一腳'],
        anim: { labels: ['站直', '膝蓋往外抬', '繞到前方放下'], hl: ['nL0'], trace: 'nK', move: 0.7, hold: 0.2, loop: true, poses: [FSTAND,
          P({ hip: [100, 97], feet: [[91, 178], [150, 132]], kb: [1, 1], hands: [[78, 128], [124, 126]] }, FSTAND),
          P({ hip: [100, 97], feet: [[91, 178], [116, 132]], kb: [1, 1], hands: [[78, 128], [124, 126]] }, FSTAND)] } },
      { name: '弓箭步轉體', target: '後腿髖關節・胸椎・軀幹', mode: 'time', perSide: false, src: [['J', 288], ['S', 279]],
        note: '左右交替往前',
        cues: ['弓箭步，前腳大腿小腿成 90 度、軀幹打直', '同側手肘往下靠近前腳', '再轉體、手往天空延伸，接著往前換邊'],
        anim: { labels: ['手肘靠近前腳', '轉體・手往上'], hl: ['fL0', 'T'], trace: 'nH', move: 1.0, hold: 0.6, poses: [
          P({ hip: [96, 136], t: 62, feet: [[40, 178], [138, 178]], kb: [-1, -1], toe: [40, 0], hands: [[128, 178], [134, 170]] }),
          P({ hip: [96, 136], t: 12, feet: [[40, 178], [138, 178]], kb: [-1, -1], toe: [40, 0], hands: [[124, 172], [116, 30]] })] } },
      { name: '單腳前後延伸', target: '踝關節・腿後側・臀部・核心', mode: 'time', perSide: true, src: [['J', 379]],
        note: '慢慢往前往後延伸，做到換邊',
        cues: ['單腳站穩，另一腳抬起約 45 度', '身體往前、後腳往後延伸，側面看成一直線', '軀幹正面朝地板不要歪，肚子穩定'],
        anim: { labels: ['單腳站穩', '身體往前・後腳往後'], hl: ['fL0', 'fL1'], trace: 'nF', move: 1.2, hold: 0.8, poses: [
          P({ feet: [[100, 178], [80, 160]], hands: [[98, 140], [104, 140]] }),
          P({ hip: [100, 104], t: 84, feet: [[100, 178], [22, 100]], toe: [0, 80], hands: [[150, 146], [154, 146]] })] } },
    ],
  },
  cool: {
    name: '跑後收操', videos: ['C'],
    moves: [
      { name: '直膝前彎', target: '大腿後側・小腿後側', mode: 'time', perSide: false, src: [['C', 58]],
        cues: ['雙腳併攏，膝蓋打直往下彎', '碰不到腳尖沒關係，膝蓋打直最重要', '吸氣，吐氣時放鬆再往下一點'],
        anim: { labels: ['膝蓋打直往下彎', '吐氣・摸腳尖'], hl: ['fL0', 'fL1', 'nL0', 'nL1'], trace: 'head', move: 1.6, hold: 1.2, poses: [P({ t: 35, hip: [96, 99], hands: [[110, 138], [112, 138]] }),
          P({ t: 150, hip: [90, 100], hands: [[108, 174], [112, 174]] })] } },
      { name: '交叉步前彎', target: '後腳的大腿後側', mode: 'time', perSide: true, src: [['C', 96]],
        cues: ['前腳繞過後腳，前後交叉', '往下延伸，前腳把後腳往後推直', '感覺後面這隻腿的腿後側被拉開'],
        anim: { labels: ['前後腳交叉', '往下・拉後腳腿後'], hl: ['fL0', 'fL1'], trace: 'head', move: 1.6, hold: 1.2, poses: [
          P({ t: 35, hip: [96, 99], feet: [[90, 178], [110, 178]], hands: [[110, 138], [112, 138]] }),
          P({ t: 148, hip: [92, 100], feet: [[90, 178], [110, 178]], hands: [[110, 174], [114, 174]] })] } },
      { name: '髂脛束側推', target: '大腿外側・臀中肌・臀大肌', mode: 'time', perSide: true, src: [['C', 148]],
        cues: ['要伸展的腳站穩，另一腳往前交叉約兩個腳寬', '一手撐腰，髖部往反方向推出去', '另一手舉過頭往側邊彎，感覺大腿外側連到屁股被拉開'],
        anim: { labels: ['腳交叉・手撐腰', '髖往側推・手過頭側彎'], hl: ['nL0', 'T'], trace: 'nH', move: 1.6, hold: 1.2, poses: [
          P({ hip: [100, 100], feet: [[118, 178], [104, 178]], hands: [[86, 104], [126, 138]], eb: [1, -1] }, FSTAND),
          P({ hip: [116, 100], t: -22, feet: [[118, 178], [104, 178]], hands: [[94, 104], [62, 32]], eb: [1, 1] }, FSTAND)] } },
      { name: '馬步轉肩', target: '大腿內側・下背', mode: 'time', perSide: true, src: [['C', 233]],
        cues: ['蹲馬步，雙手撐在大腿內側把腿撐開', '一邊肩膀往對側下方壓，支撐手打直', '頭往後看，軀幹往後轉'],
        anim: { labels: ['馬步・手撐大腿', '肩往下壓・回頭看'], hl: ['fL0', 'nL0'], trace: 'head', move: 1.6, hold: 1.2, poses: [
          P({ hip: [100, 130], feet: [[60, 178], [140, 178]], hands: [[70, 142], [130, 142]] }, FSTAND),
          P({ hip: [100, 130], t: -24, head: -15, feet: [[60, 178], [140, 178]], hands: [[70, 142], [130, 142]] }, FSTAND)] } },
      { name: '跪姿弓箭步＋後坐', target: '髖關節・髂腰肌・前腳腿後', mode: 'time', perSide: true, src: [['C', 306]],
        parts: [
          { name: '屁股往前推', cues: ['後腳膝蓋著地（可墊東西），後腳腳尖朝正前方', '屁股往前推，身體軀幹打直、頭往上', '感覺後腿髖關節被拉開，不要往內凹'],
            anim: { labels: ['跪姿弓箭步', '屁股往前推'], hl: ['fL0'], trace: 'hip', move: 1.6, hold: 1.2, props: [{ type: 'mat', x: 40, w: 50 }], poses: [
              P({ hip: [96, 140], feet: [[46, 172], [138, 178]], kb: [1, -1], toe: [10, 0], hands: [[118, 138], [122, 136]] }),
              P({ hip: [108, 144], t: -4, feet: [[46, 172], [138, 178]], kb: [1, -1], toe: [10, 0], hands: [[124, 140], [128, 138]] })] } },
          { name: '往後坐，前彎摸腳尖', cues: ['屁股往後坐在後腳上', '前腳打直、腳跟著地', '往前延伸摸腳尖，伸展更深層的腿後側'],
            anim: { labels: ['往後坐', '前彎摸腳尖'], hl: ['nL0', 'nL1'], trace: 'nH', move: 1.6, hold: 1.2, props: [{ type: 'mat', x: 40, w: 50 }], poses: [
              P({ hip: [66, 150], t: 45, feet: [[46, 172], [140, 178]], kb: [1, -1], toe: [10, -40], hands: [[124, 160], [128, 160]] }),
              P({ hip: [64, 152], t: 66, feet: [[46, 172], [140, 178]], kb: [1, -1], toe: [10, -40], hands: [[140, 170], [144, 168]] })] } },
        ] },
      { name: '翹腳前壓', target: '臀部外側', mode: 'time', perSide: true, src: [['C', 400]],
        cues: ['坐在地上，雙手撐在身後，一腳踩地', '另一腳翹到踩地腳的膝蓋上，屁股離地（坐地上效果有限）', '身體重心往前壓靠近小腿，膝蓋往外壓'],
        anim: { labels: ['坐姿翹腳・手撐後方', '屁股離地・往前壓'], hl: ['nL0'], trace: 'hip', move: 1.6, hold: 1.2, poses: [
          P({ hip: [90, 156], t: -62, feet: [[128, 178], [118, 136]], toe: [0, 0], hands: [[44, 176], [48, 176]] }),
          P({ hip: [100, 146], t: -40, feet: [[128, 178], [120, 132]], toe: [0, 0], hands: [[46, 176], [50, 176]] })] } },
      { name: '股四頭肌伸展', target: '大腿前側', mode: 'time', perSide: true, src: [['C', 447]],
        cues: ['坐姿，一腳踩穩，另一腳膝蓋彎曲往後折、腳跟靠近屁股', '雙手往後撐地，身體慢慢往後躺', '太難的話：從起跑預備姿勢開始，手慢慢往後移'],
        anim: { labels: ['坐姿・一腳往後折', '身體往後躺・手撐地'], hl: ['nL0'], trace: 'head', move: 1.6, hold: 1.2, poses: [
          P({ hip: [84, 166], t: -30, feet: [[124, 178], [86, 176]], kb: [-1, -1], toe: [0, 180], hands: [[52, 178], [56, 178]] }),
          P({ hip: [84, 168], t: -58, feet: [[124, 178], [86, 176]], kb: [-1, -1], toe: [0, 180], hands: [[34, 178], [38, 178]] })] } },
      { name: '扶牆小腿伸展', target: '小腿・跟腱', mode: 'time', perSide: true, src: [['C', 510]],
        cues: ['雙手撐牆，一腳在前、一腳在後', '屁股往前推，後腳跟踩地不要離地', '也可以踩台階或拉筋板，身體往前壓'],
        anim: { labels: ['雙手撐牆', '屁股往前・腳跟踩地'], hl: ['fL1'], trace: 'hip', move: 1.6, hold: 1.2, props: [{ type: 'wall', x: 160, y: 30 }], poses: [
          P({ hip: [104, 102], t: 18, feet: [[64, 178], [126, 178]], hands: [[158, 64], [160, 66]] }),
          P({ hip: [114, 106], t: 24, feet: [[64, 178], [126, 178]], hands: [[158, 66], [160, 68]] })] } },
    ],
  },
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
    if (move.mode === 'reps') { segs.push({ mi, move, side: null, pi: 0, part: null, mode: 'time', perSide: false, sec: 0, prep: 0 }); return; }
    const sides = move.perSide ? [0, 1] : [null];
    const parts = move.parts || [null];
    sides.forEach((side) => parts.forEach((part, pi) => {
      segs.push({ mi, move, side, pi, part, mode: 'time', sec: s.sec, prep: pi === 0 ? s.prep : 0 });
    }));
  });
  return segs;
}

function estimate(rid) {
  const total = buildSegs(rid).reduce((a, g) => a + (g.mode === 'reps' ? REPS_EST : g.sec + g.prep), 0);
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
function say(text) {
  if (!db.settings.voice || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-TW'; u.rate = 1.05;
    const v = pickVoice(); if (v) u.voice = v;
    speechSynthesis.speak(u);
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
let run = null;   // { rid, segs, i, phase:'prep'|'go'|'reps', endAt, total, left, paused, startedAt, done:Set, lastSec, half }
let timer = 0;

function startRoutine(rid) {
  unlockAudio();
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
  if (seg.mode === 'reps') {
    run.phase = 'reps';
    words = `${lead}${seg.move.name}，${seg.move.note}`;
  } else if (seg.prep) {
    setPhase('prep', seg.prep);
    words = lead + (sameMove && seg.side === 1 ? '換邊' : `${i ? '下一個，' : ''}${seg.move.name}`);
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
  if (!run || run.paused || run.phase === 'reps') return;
  const left = run.endAt - Date.now();
  const sec = Math.ceil(left / 1000);
  if (left <= 0) {
    if (run.phase === 'prep') {
      setPhase('go', run.segs[run.i].sec);
      beep(1175, 220); buzz(80);
      say(run.segs[run.i].part ? run.segs[run.i].part.name : '開始');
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
      run.half = true; say('吸氣，吐氣放鬆');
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
  if (run.phase === 'reps') { run.done.add(run.i); beep(1320, 200); next(); return; }
  if (run.paused) { run.paused = false; run.endAt = Date.now() + run.left; unlockAudio(); keepAwake(true); }
  else { run.paused = true; run.left = Math.max(0, run.endAt - Date.now()); if (window.speechSynthesis) speechSynthesis.cancel(); }
  render();
}

function stopRun() {
  clearInterval(timer); timer = 0;
  if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) { /* 略 */ }
  keepAwake(false);
  $('#player').hidden = true;
}

function finish() {
  const r = run;
  const dur = Math.round((Date.now() - r.startedAt) / 1000);
  const now = new Date();
  db.records.push({ id: now.getTime().toString(36) + Math.random().toString(36).slice(2, 6), type: r.rid,
    date: ymd(now), t: now.getTime(), dur, done: r.done.size, total: r.segs.length });
  save();
  stopRun();
  run = null;
  const f = $('#finish');
  f.className = `player finish ${r.rid}`;
  $('#fTitle').textContent = `${ROUTINES[r.rid].name}完成！`;
  $('#fInfo').textContent = `用時 ${mmss(dur)}・完成 ${r.done.size}／${r.segs.length} 段`;
  $('#fTip').textContent = r.rid === 'warm' ? '身體準備好了，出發吧！跑完記得回來收操。' : '辛苦了！好好補充水分，讓肌肉準備下一次訓練。';
  f.hidden = false;
  say(r.rid === 'warm' ? '暖身完成，出發吧' : '收操完成，辛苦了');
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
  const side = seg.side === null ? '' : seg.side === 0 ? '第一邊' : '第二邊（換邊）';
  $('#pSide').textContent = seg.mode === 'reps' || (seg.side === null && move.note) ? move.note : [side, seg.part ? seg.part.name : ''].filter(Boolean).join('・');
  $('#pCues').innerHTML = (seg.part ? seg.part.cues : move.cues).map((c) => `<li>${esc(c)}</li>`).join('');
  $('#pVideo').href = srcUrl(move.src[0]);
  setStage(run.rid, seg);
  const main = $('#pMain');
  main.textContent = run.phase === 'reps' ? '完成 ✓' : run.paused ? '繼續' : '暫停';
  renderClock();
}

function renderClock() {
  const num = $('#pNum'), ph = $('#pPhase'), ring = $('#pRing');
  if (run.phase === 'reps') {
    const m = run.segs[run.i].move;
    num.textContent = m.big; num.className = m.big.length > 3 ? 'small' : '';
    ph.textContent = '做完按完成';
    ring.style.strokeDashoffset = 0;
    return;
  }
  const left = run.paused ? run.left : Math.max(0, run.endAt - Date.now());
  num.textContent = Math.ceil(left / 1000); num.className = '';
  ph.textContent = run.paused ? '已暫停' : run.phase === 'prep' ? '準備' : '秒・配合呼吸';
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
  $('#pStep').textContent = '';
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
  const R = ROUTINES[moveTab];
  $$('#moveSeg button').forEach((b) => b.classList.toggle('on', b.dataset.r === moveTab));
  const vc = $('#videoCard');
  vc.innerHTML = R.videos.map((v) => `<a class="video-card" href="${ytUrl(VIDEOS[v].id)}" target="_blank" rel="noopener">
    <span class="play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>
    <span>${esc(VIDEOS[v].title)}<small>${esc(VIDEOS[v].who)}・在 YouTube 觀看完整影片</small></span></a>`).join('');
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
      <div class="links">${m.src.map((sv) => `<a href="${srcUrl(sv)}" target="_blank" rel="noopener">▶ ${esc(VIDEOS[sv[0]].who)} ${mmss(sv[1])}</a>`).join('')}</div>
    </article>`;
  }).join('');
  // 上排：動畫＋影片截圖；下排：分解步驟
  $$('#moveList .media').forEach((box) => {
    const m = R.moves[+box.dataset.mi];
    const anims = m.parts ? m.parts.map((x) => x.anim) : [m.anim];
    const top = document.createElement('div'); top.className = 'media-top';
    const steps = document.createElement('div'); steps.className = 'steps';
    anims.forEach((an) => {
      top.appendChild(FIG.create(an));
      an.poses.forEach((_, i) => steps.appendChild(FIG.create(an, i)));
    });
    if (m.photo) {
      const img = new Image();
      img.src = photoUrl(moveTab, +box.dataset.mi); img.alt = `${m.name} 影片截圖`; img.loading = 'lazy';
      top.appendChild(img);
    }
    box.append(top, steps);
  });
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
$('#pClose').addEventListener('click', () => {
  if (!run) return;
  const wasPaused = run.paused;
  if (!wasPaused && run.phase !== 'reps') togglePause();
  if (confirm('還沒做完，確定要結束嗎？（這次不會記錄）')) { stopRun(); run = null; }
  else if (!wasPaused && run.phase !== 'reps') togglePause();
});
$('#pFigBtn').addEventListener('click', () => {
  figMode = figMode === 'photo' ? 'anim' : 'photo';
  if (run) setStage(run.rid, run.segs[run.i]);
});
$('#fHome').addEventListener('click', () => { $('#finish').hidden = true; showView('home'); });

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
document.addEventListener('visibilitychange', () => {
  if (!run) return;
  if (document.hidden) { if (!run.paused && run.phase !== 'reps') togglePause(); }
  else keepAwake(true);
});
if (window.speechSynthesis) speechSynthesis.addEventListener?.('voiceschanged', () => { zhVoice = undefined; });

// ---------- 啟動 ----------
renderHome(); renderMoves(); renderLog(); renderSettings();
FIG.start();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

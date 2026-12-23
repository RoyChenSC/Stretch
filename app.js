'use strict';
// 跑步暖身收操：動作內容整理自 YouTube「哲睿Jerry」新手友善特區（暖身、收操）與「光頭神童 李翰暄」動態伸展
const VERSION = '1.7.1';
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
// anim：小人動畫（fig.js），poses 之間來回補間
const STAND = { hip: [100, 99], t: 0, feet: [[96, 178], [104, 178]], hands: [[97, 140], [104, 140]] };
const FSTAND = { view: 'front', hip: [100, 99], t: 0, feet: [[91, 178], [109, 178]], hands: [[80, 140], [120, 140]] };
const P = (o, base = STAND) => ({ ...base, ...o });

const ROUTINES = {
  warm: {
    name: '跑前暖身', videos: ['J', 'S'],
    moves: [
      { name: '扶牆左右擺腿', target: '臀肌・髖關節', mode: 'time', perSide: true, src: [['J', 44], ['S', 383]],
        why: '坐了一整天，先打開臀肌與髖關節，開跑比較順', warn: '一開始就甩太大、太快；要由小到大、由慢到快', sides: ['先擺右腳', '換擺左腳'], voice: '由小到大',
        cues: ['面向牆或欄杆，雙手扶好站穩', '一腳在身體前方左右擺動', '幅度由小到大、速度由慢到快，可以加一點墊腳'],
        anim: { labels: ['往內擺', '往外擺'], hl: ['nL0'], trace: 'nF', move: 0.7, props: [{ type: 'bar', x1: 56, x2: 144, y: 96 }], poses: [
          P({ feet: [[91, 178], [74, 168]], hands: [[80, 98], [120, 98]] }, FSTAND),
          P({ feet: [[91, 178], [150, 160]], hands: [[80, 98], [120, 98]] }, FSTAND)] } },
      { name: '扶牆前後擺腿', target: '髖關節・腿後側・臀部', mode: 'time', perSide: true, src: [['J', 85], ['S', 367]],
        why: '換個角度活動髖關節、腿後側與臀部', warn: '身體跟著前後晃；上半身保持直立，只有腿在動', sides: ['先擺右腳', '換擺左腳'], voice: '身體保持直立',
        cues: ['側身扶著牆或欄杆', '外側腳往前、往後擺動抬高', '同樣由小到大、由慢到快，身體保持直立'],
        anim: { labels: ['往前擺', '往後擺'], hl: ['nL0'], trace: 'nF', move: 0.8, props: [{ type: 'bar', x1: 56, x2: 150, y: 92 }], poses: [
          P({ feet: [[100, 178], [158, 128]], hands: [[106, 94], [92, 134]], toe: [0, -20] }),
          P({ feet: [[100, 178], [44, 160]], hands: [[106, 94], [110, 132]], toe: [0, 40] })] } },
      { name: '抱膝墊腳走', target: '臀大肌・腿後側・核心・踝關節', mode: 'time', perSide: false, src: [['J', 146], ['S', 27]],
        why: '啟動腿後側與臀部，同時練核心和腳踝的穩定', warn: '肚子沒出力，身體歪來歪去', voice: '肚子穩定',
        note: '左右交替往前走（約 10～15 公尺）',
        cues: ['站直，雙手抱住膝蓋往胸口拉', '支撐腳往上墊腳、站穩', '放下往前走一步換邊，肚子穩定不要歪'],
        anim: { labels: ['站直', '抱膝到胸口・墊腳'], hl: ['nL0'], trace: 'nK', move: 0.8, hold: 0.6, poses: [STAND,
          P({ hip: [100, 94], feet: [[100, 178], [112, 126]], toe: [55, 20], hands: [[132, 98], [134, 96]] })] } },
      { name: '抱腳走（臀外側）', target: '臀部外側・髖關節', mode: 'time', perSide: false, src: [['S', 47]],
        why: '放鬆臀部外側、打開髖關節', warn: '駝背往前彎；身體要站高，把腳拉上來而不是彎腰去抱', voice: '膝蓋朝外', byEye: true,
        note: '左右交替往前走',
        cues: ['抬起一腳，膝蓋朝外、小腿橫在身體前', '雙手抱住小腿與腳踝，往胸口拉', '支撐腳站直，放下往前走一步換邊'],
        anim: { labels: ['站直', '小腿抱到胸前・膝朝外'], hl: ['nL0'], trace: 'nF', move: 0.8, hold: 0.6, poses: [FSTAND,
          P({ hip: [100, 96], feet: [[91, 178], [84, 124]], kb: [1, -1], hands: [[86, 122], [124, 112]] }, FSTAND)] } },
      { name: '行進股四頭伸展', target: '大腿前側・髖屈肌', mode: 'time', perSide: false, src: [['S', 75]],
        why: '拉開大腿前側，跑步抬腿更順', warn: '膝蓋往外開或身體往前傾；兩膝靠攏、身體站直', voice: '膝蓋朝下', byEye: true,
        note: '左右交替往前走',
        cues: ['一手抓住同側腳背，把腳跟拉向屁股', '另一手往上伸直，身體站高', '膝蓋朝下、不要往外開，放下往前走換邊'],
        anim: { labels: ['站直', '抓腳跟貼屁股・手上舉'], hl: ['nL0'], trace: 'nF', move: 0.8, hold: 0.7, poses: [STAND,
          P({ feet: [[100, 178], [82, 104]], toe: [0, -60], hands: [[108, 30], [80, 116]] })] } },
      { name: '坐姿划船', target: '大腿・小腿後側', mode: 'time', perSide: false, src: [['J', 203], ['S', 7]],
        why: '熱身大腿、小腿與膝蓋後方的軟組織', warn: '步伐太大會不穩；前後腳距離不要超過一個腳掌', voice: '前腳腳跟著地',
        note: '左右交替往前走',
        cues: ['前腳小步往前，前後腳距離不超過一個腳掌', '前腳腳跟著地、膝蓋打直，後腳微彎、屁股往後坐', '雙手往下划過地面，再往上延伸'],
        anim: { labels: ['手往上延伸', '屁股後坐・手往下划'], hl: ['nL0', 'nL1'], trace: 'nH', move: 1.0, hold: 0.3, poses: [
          P({ hip: [92, 104], t: 10, feet: [[92, 178], [124, 178]], toe: [0, -35], hands: [[106, 4], [110, 4]] }),
          P({ hip: [84, 114], t: 62, feet: [[92, 178], [124, 178]], toe: [0, -35], hands: [[136, 172], [140, 170]] })] } },
      { name: '側弓箭步', target: '大腿內側（內收肌）', mode: 'time', perSide: false, src: [['S', 111]],
        why: '打開大腿內側（內收肌）', warn: '蹲的那腳膝蓋往內倒；膝蓋要和腳尖同方向', voice: '另一腳伸直', byEye: true,
        note: '左右交替',
        cues: ['雙腳打開約兩倍肩寬，腳尖朝前', '往一側蹲、屁股往後坐，另一腳伸直、腳掌貼地', '感覺伸直腳的大腿內側被拉開，再換邊'],
        anim: { labels: ['雙腳打開', '往一側蹲・另腳伸直'], hl: ['fL0'], trace: 'hip', move: 1.0, hold: 0.5, poses: [
          P({ hip: [100, 103], feet: [[62, 178], [138, 178]], hands: [[94, 134], [106, 134]] }, FSTAND),
          P({ hip: [126, 128], feet: [[62, 178], [138, 178]], hands: [[118, 150], [130, 150]] }, FSTAND)] } },
      { name: '跨欄走（開髖）', target: '髖關節・鼠蹊部', mode: 'time', perSide: false, src: [['S', 187]],
        why: '活動髖關節的旋轉角度', warn: '抬腳時身體跟著歪斜；上半身保持正、肚子穩定', voice: '身體不要歪', byEye: true,
        note: '左右交替往前走',
        cues: ['想像跨過身旁的欄架：膝蓋抬起往外打開', '由側面繞到前方再放下，往前走一步', '身體保持直立不要歪，換另一腳'],
        anim: { labels: ['站直', '膝蓋往外抬', '繞到前方放下'], hl: ['nL0'], trace: 'nK', move: 0.7, hold: 0.2, loop: true, poses: [FSTAND,
          P({ hip: [100, 97], feet: [[91, 178], [150, 132]], kb: [1, 1], hands: [[78, 128], [124, 126]] }, FSTAND),
          P({ hip: [100, 97], feet: [[91, 178], [116, 132]], kb: [1, 1], hands: [[78, 128], [124, 126]] }, FSTAND)] } },
      { name: '弓箭步轉體', target: '後腿髖關節・胸椎・軀幹', mode: 'time', perSide: false, src: [['J', 288], ['S', 279]],
        why: '打開後腿髖關節並啟動胸椎，跑步擺手更順', warn: '後腳伸太直反而拉不到；後腳膝蓋微彎往下', voice: '手往上轉',
        note: '左右交替往前',
        cues: ['弓箭步，前腳大腿小腿成 90 度、軀幹打直', '同側手肘往下靠近前腳', '再轉體、手往天空延伸，接著往前換邊'],
        anim: { labels: ['手肘靠近前腳', '轉體・手往上'], hl: ['fL0', 'T'], trace: 'nH', move: 1.0, hold: 0.6, poses: [
          P({ hip: [96, 136], t: 62, feet: [[40, 178], [138, 178]], kb: [-1, -1], toe: [40, 0], hands: [[128, 178], [134, 170]] }),
          P({ hip: [96, 136], t: 12, feet: [[40, 178], [138, 178]], kb: [-1, -1], toe: [40, 0], hands: [[124, 172], [116, 30]] })] } },
      { name: '單腳前後延伸', target: '踝關節・腿後側・臀部・核心', mode: 'time', perSide: true, src: [['J', 379]],
        why: '一次啟動腳踝、髖關節與核心', warn: '上半身往下掉、後腳勾起來或身體歪斜；側面要成一直線', sides: ['右腳站、左腳往後', '左腳站、右腳往後'], voice: '身體成一直線',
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
        memo: [[65, '直膝下彎｜大腿小腿後側']],
        why: '放鬆跑完最緊的大腿與小腿後側', warn: '膝蓋彎曲；碰不到腳尖沒關係，膝蓋打直最重要', voice: '膝蓋打直',
        cues: ['雙腳併攏，膝蓋打直往下彎', '碰不到腳尖沒關係，膝蓋打直最重要', '吸氣，吐氣時放鬆再往下一點'],
        anim: { labels: ['膝蓋打直往下彎', '吐氣・摸腳尖'], hl: ['fL0', 'fL1', 'nL0', 'nL1'], trace: 'head', move: 1.6, hold: 1.2, poses: [P({ t: 35, hip: [96, 99], hands: [[110, 138], [112, 138]] }),
          P({ t: 150, hip: [90, 100], hands: [[108, 174], [112, 174]] })] } },
      { name: '交叉步前彎', target: '後腳的大腿後側', mode: 'time', perSide: true, src: [['C', 96]],
        memo: [[99, '交叉下彎｜大腿小腿後側']],
        why: '加強伸展後腳的腿後側', warn: '後腳膝蓋彎曲；前腳要把後腳往後推直', sides: ['右腳在前繞過左腳（拉左腿）', '左腳在前繞過右腳（拉右腿）'], voice: '後腳打直',
        cues: ['前腳繞過後腳，前後交叉', '往下延伸，前腳把後腳往後推直', '感覺後面這隻腿的腿後側被拉開'],
        anim: { labels: ['前後腳交叉', '往下・拉後腳腿後'], hl: ['fL0', 'fL1'], trace: 'head', move: 1.6, hold: 1.2, poses: [
          P({ t: 35, hip: [96, 99], feet: [[90, 178], [110, 178]], hands: [[110, 138], [112, 138]] }),
          P({ t: 148, hip: [92, 100], feet: [[90, 178], [110, 178]], hands: [[110, 174], [114, 174]] })] } },
      { name: '髂脛束側推', target: '大腿外側・臀中肌・臀大肌', mode: 'time', perSide: true, src: [['C', 148]],
        memo: [[200, '腳交叉，手反方向推出｜髂脛束、臀大腿外側、膝蓋痛']],
        why: '預防跑者常見的膝蓋外側痛（髂脛束症候群）與髖關節緊繃', warn: '只彎上半身、髖沒有推出去', sides: ['左腳站穩、右腳往前交叉（伸展左腳）', '右腳站穩、左腳往前交叉（伸展右腳）'], voice: '髖往外推',
        cues: ['要伸展的腳站穩，另一腳往前交叉約兩個腳寬', '一手撐腰，髖部往反方向推出去', '另一手舉過頭往側邊彎，感覺大腿外側連到屁股被拉開'],
        anim: { labels: ['腳交叉・手撐腰', '髖往側推・手過頭側彎'], hl: ['nL0', 'T'], trace: 'nH', move: 1.6, hold: 1.2, poses: [
          P({ hip: [100, 100], feet: [[118, 178], [104, 178]], hands: [[86, 104], [126, 138]], eb: [1, -1] }, FSTAND),
          P({ hip: [116, 100], t: -22, feet: [[118, 178], [104, 178]], hands: [[94, 104], [62, 32]], eb: [1, 1] }, FSTAND)] } },
      { name: '馬步轉肩', target: '大腿內側・下背', mode: 'time', perSide: true, src: [['C', 233]],
        memo: [[246, '蹲馬步，手撐肩下壓｜大腿內側、下背']],
        why: '伸展大腿內側與下背', warn: '支撐手彎曲或憋氣；手肘打直、持續呼吸', sides: ['右肩往左下方壓', '左肩往右下方壓'], voice: '手打直，不要憋氣',
        cues: ['蹲馬步，雙手撐在大腿內側把腿撐開', '一邊肩膀往對側下方壓，支撐手打直', '頭往後看，軀幹往後轉'],
        anim: { labels: ['馬步・手撐大腿', '肩往下壓・回頭看'], hl: ['fL0', 'nL0'], trace: 'head', move: 1.6, hold: 1.2, poses: [
          P({ hip: [100, 130], feet: [[60, 178], [140, 178]], hands: [[70, 142], [130, 142]] }, FSTAND),
          P({ hip: [100, 130], t: -24, head: -15, feet: [[60, 178], [140, 178]], hands: [[70, 142], [130, 142]] }, FSTAND)] } },
      { name: '跪姿弓箭步＋後坐', target: '髖關節・髂腰肌・前腳腿後', mode: 'time', perSide: true, src: [['C', 306]],
        memo: [[316, '弓箭步，臀前推｜後腿髖關節'], [347, '後坐，腳伸直，前伸展｜大腿後側']],
        why: '伸展髖屈肌（髂腰肌），再接著加強前腳的腿後側', warn: '後腳腳尖往內凹會拉錯位置；腳尖朝正前方、軀幹打直', sides: ['右腳在前、左膝著地', '左腳在前、右膝著地'], voice: '腳尖朝前，屁股往前推',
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
        memo: [[401, '蹺腳前壓｜股外側']],
        why: '放鬆臀部外側', warn: '屁股坐在地上效果有限；屁股要離地再往前壓', sides: ['右腳翹到左膝上', '左腳翹到右膝上'], voice: '屁股離地',
        cues: ['坐在地上，雙手撐在身後，一腳踩地', '另一腳翹到踩地腳的膝蓋上，屁股離地（坐地上效果有限）', '身體重心往前壓靠近小腿，膝蓋往外壓'],
        anim: { labels: ['坐姿翹腳・手撐後方', '屁股離地・往前壓'], hl: ['nL0'], trace: 'hip', move: 1.6, hold: 1.2, poses: [
          P({ hip: [90, 156], t: -62, feet: [[128, 178], [118, 136]], toe: [0, 0], hands: [[44, 176], [48, 176]] }),
          P({ hip: [100, 146], t: -40, feet: [[128, 178], [120, 132]], toe: [0, 0], hands: [[46, 176], [50, 176]] })] } },
      { name: '股四頭肌伸展', target: '大腿前側', mode: 'time', perSide: true, src: [['C', 447]],
        memo: [[453, '一腳踩穩，一腳前推｜大腿前側（股四頭）'], [500, '換腳動作']],
        why: '大腿前側太緊容易鐵腿或引起髂脛束問題', warn: '太勉強硬壓；做不到就從起跑預備姿勢開始，手慢慢往後移', sides: ['右腳往後折', '左腳往後折'], voice: '慢慢往後，不要硬壓',
        cues: ['坐姿，一腳踩穩，另一腳膝蓋彎曲往後折、腳跟靠近屁股', '雙手往後撐地，身體慢慢往後躺', '太難的話：從起跑預備姿勢開始，手慢慢往後移'],
        anim: { labels: ['坐姿・一腳往後折', '身體往後躺・手撐地'], hl: ['nL0'], trace: 'head', move: 1.6, hold: 1.2, poses: [
          P({ hip: [84, 166], t: -30, feet: [[124, 178], [86, 176]], kb: [-1, -1], toe: [0, 180], hands: [[52, 178], [56, 178]] }),
          P({ hip: [84, 168], t: -58, feet: [[124, 178], [86, 176]], kb: [-1, -1], toe: [0, 180], hands: [[34, 178], [38, 178]] })] } },
      { name: '扶牆小腿伸展', target: '小腿・跟腱', mode: 'time', perSide: true, src: [['C', 510]],
        memo: [[519, '扶牆，弓箭步｜跟腱小腿']],
        why: '放鬆小腿（比目魚肌、腓腸肌），也能降低足底筋膜炎的機會', warn: '後腳跟離地就沒效果；腳跟盡量往下踩', sides: ['左腳在後（拉左小腿）', '右腳在後（拉右小腿）'], voice: '腳跟踩地',
        cues: ['雙手撐牆，一腳在前、一腳在後', '屁股往前推，後腳跟踩地不要離地', '也可以踩台階或拉筋板，身體往前壓'],
        anim: { labels: ['雙手撐牆', '屁股往前・腳跟踩地'], hl: ['fL1'], trace: 'hip', move: 1.6, hold: 1.2, props: [{ type: 'wall', x: 160, y: 30 }], poses: [
          P({ hip: [104, 102], t: 18, feet: [[64, 178], [126, 178]], hands: [[158, 64], [160, 66]] }),
          P({ hip: [114, 106], t: 24, feet: [[64, 178], [126, 178]], hands: [[158, 66], [160, 68]] })] } },
    ],
  },
};

// 馬克操（只有講解，不計時、不記錄）：依哲睿Jerry「馬克操ABC」整理
// cues [重點, 說明]、wrongs [錯誤, 改法]、levels 循序練法 [影片秒數, 階段, 說明]；動畫為連續動作（見 fig.js 開頭說明）
const M_G = [100, 178], M_W = [[106, 88], [106, 90]];   // 站立腳、插腰的手
const mk = (d, s, feet, o = {}) => {
  const k = { hip: [100, 99], toe: [0, 0], mk: 0, hw: [0, 0], d, s, feet, ...(o.hands ? {} : { arm: [36, 36] }), ...o };
  return k.arm ? { ...k, hands: k.arm.map((a) => FIG.arm(k.hip, a)) } : k;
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
    { name: '抬腿', say: '大腿抬平，做出三個 90 度', at: 129,
      why: '這是跑步時把腿往前抬的動作，也是 B 和 C 的基礎。',
      cues: [['站直', '身體打直，眼睛看前方'], ['抬腿', '身體和大腿、大腿和小腿、小腿和腳掌，都是 90 度'], ['擺手', '手肘彎 90 度前後擺，用手帶動腳'], ['踩下', '腳踩回身體正下方，再換另一腳']],
      wrongs: [['屁股往下坐、身體往後倒', '身體打直，屁股往前推'], ['腳抬太低', '大腿抬到和地面平行'], ['手往後擺時，手肘打開了', '手肘一直保持 90 度']],
      levels: [[137, '原地', '站好，先把三個 90 度做對'], [200, '走路', '抬腿、換邊，慢慢往前走'], [234, '墊步', '一拍抬、一拍點，慢慢往前'],
        [281, '抓節奏', '跟不上時，單腳原地跳兩下，在空中換腳'], [304, '往前', '單腳兩下、空中換腳，邊做邊前進']],
      anim: { labels: ['三個 90 度', '踩回身體正下方', '換另一腳'], hl: ['fL0', 'nL0'], stills: [0, 3, 6], marks: M_90,
        flow: mSwap([140, 138], [106, 158], [128, 165], 0, [1.1, 0.3, 0.25, 0.75, 0.2, 0.25]) } },
    { name: '下抓', say: '腳畫一個圓，往下抓回來', at: 329,
      why: '練習讓腳踩在身體下方，不要伸到身體前面才著地。',
      cues: [['抬腿', '先和 A 一樣，抬出三個 90 度'], ['放鬆', '小腿放鬆，不要用力往前踢'], ['畫圓', '腳往前、往下畫圓，抓回另一腳旁邊'], ['推臀', '腳抓回來時，屁股往前推']],
      wrongs: [['小腿往前踢出去，屁股留在後面', '小腿放鬆，讓腳畫圓往下抓'], ['一開始就把小腿往前伸', '先抬好三個 90 度，再畫圓'], ['手跟著腳一起畫圓', '先插腰練，熟了再擺手']],
      note: '有些國外教學會把小腿往前伸直再掃回來；這裡照影片的做法，小腿不踢出去。',
      levels: [[337, '放鬆', '雙手抱住大腿再放開，讓腳自然掉下來'], [371, '走路', '抬腿、畫圓，腳拉回另一腳旁邊'], [424, '墊步', '第一拍抬腿，第二拍畫圓下抓'], [482, '加強', '單腳做兩次，在空中換腳']],
      anim: { labels: ['三個 90 度', '小腿放鬆，往下畫圓', '抓回另一腳旁邊'], hl: ['nL0', 'nL1'], stills: [0, 3, 5], marks: M_90, trail: [1, 4], trailStill: 1,
        flow: [mk(1.1, 0, [M_G, [140, 138]], M_UP), mk(0.45, 1, [M_G, [140, 138]], M_UP), mk(0.4, 1, [M_G, [146, 151]], { hands: M_W, hw: [1, 1], toe: [0, -6] }),
          mk(0.4, 1, [M_G, [132, 167]], { hands: M_W, hw: [1, 1] }), mk(0.25, 2, [M_G, [115, 176]], { hands: M_W, hw: [1, 1] }), mk(1.1, 2, [M_G, [101, 178]], { hands: M_W, hw: [0.7, 0.7] }),
          mk(0.3, 0, [M_G, [101, 178]], { hands: M_W, hw: [0.7, 0.7] }), mk(0.3, 0, [M_G, [106, 158]], { hands: M_W, hw: [1, 1] })] } },
    { name: '後收', say: '腳從屁股正下方直直收上來', at: 544,
      why: '讓腳離地後馬上收回來，不要拖在身體後面。',
      cues: [['夾腿', '大腿主動往上抬，大約 45 度就好'], ['放鬆', '小腿不出力，跟著大腿上來，腳踝在屁股正下方'], ['擺手', '手肘往後推，到髖關節旁邊就停'], ['踩下', '前腳掌先碰地，再換另一腳']],
      wrongs: [['小腿刻意往上勾', '只抬大腿，小腿會自己跟上'], ['落地時腳跟先碰地', '前腳掌先碰地'], ['手往後擺太多，身體跟著轉', '手肘到髖關節旁邊就停']],
      note: '各家對 C 的教法不同，也有人練腳跟踢屁股或往後蹬；這裡照影片的做法。',
      levels: [[562, '認識', '大腿抬約 45 度，腳踝在屁股正下方'], [589, '走路', '夾腿、換邊，小腿跟著上來'], [629, '墊步', '一拍夾、一拍點，慢慢往前'],
        [670, '結合 A', '兩次 45 度（C），接一次 90 度（A）'], [702, '連續', '把上面的動作連起來，不停頓往前']],
      anim: { labels: ['大腿抬 45 度', '踩回身體正下方', '換另一腳'], hl: ['fL0', 'nL0'], stills: [0, 3, 6],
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
  ph.textContent = run.paused ? '已暫停' : run.phase === 'prep' ? '準備' : run.rid === 'warm' ? '秒・保持節奏' : '秒・配合呼吸';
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
  const R = moveTab === 'mach' ? MACH : ROUTINES[moveTab];
  $$('#moveSeg button').forEach((b) => b.classList.toggle('on', b.dataset.r === moveTab));
  const vc = $('#videoCard');
  vc.innerHTML = R.videos.map((v) => `<a class="video-card" href="${ytUrl(VIDEOS[v].id)}" target="_blank" rel="noopener">
    <span class="play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>
    <span>${esc(VIDEOS[v].title)}<small>${esc(VIDEOS[v].who)}・在 YouTube 觀看完整影片</small></span></a>`).join('');
  $('#photoNote').hidden = !R.moves.some((m) => m.photo);   // 沒有截圖（線上版、馬克操）就不提截圖版權
  if (R === MACH) { renderMach(); return; }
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
      <h3>由簡單到難，一步一步練</h3>
      <div class="m-levels">${m.levels.map(([t, n, x]) => `<a ${link(t)}><b>${esc(n)}</b><span>${esc(x)}</span><time>▶ ${mmss(t)}</time></a>`).join('')}</div>
      ${m.note ? `<p class="m-foot">${esc(m.note)}</p>` : ''}
      <a class="m-video" ${link(m.at)}>▶ 看影片示範（${mmss(m.at)}）</a>
    </article>`).join('');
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

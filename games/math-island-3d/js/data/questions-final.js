/**
 * 3D 數學立體群島大冒險 - 期末複習群島（第 6～9 單元）全觀念動態題庫
 * 涵蓋康軒 6 上：
 *  - 第 06 單元：圓周長與扇形周長（齒輪鐘錶島，6 關）
 *  - 第 07 單元：圓面積與扇形面積（披薩農莊島，6 關）
 *  - 第 08 單元：認識速率（蒸氣競速島，6 關）
 *  - 第 09 單元：放大圖、縮圖與比例尺（微縮模型島，6 關）
 *
 * 支援 5 大防猜互動測驗模式：
 *  - mcq: 觀念診斷選擇題
 *  - numeric: 數值／分數＋單位填空題
 *  - slider-calc: 互動式圓心角／等分切割器＋計算
 *  - grid-draw: SVG 方格紙互動點擊繪圖（2 倍放大圖）
 *  - step-sort: 解題步驟拼圖（含迷思干擾步驟）
 *  - rank-sort: 拖曳／點擊比較排序（速率換算大小比較）
 */

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

export const FINAL_ISLANDS_METADATA = [
  {
    id: 6,
    name: "齒輪鐘錶島",
    name_en: "Clockwork Gear Island",
    unitName: "第06單元・圓周長與扇形周長",
    unitName_en: "Unit 06: Circumference & Sector Perimeter",
    themeColor: "#fbbf24",
    islandPos: [-32, 0, -24]
  },
  {
    id: 7,
    name: "披薩農莊島",
    name_en: "Pizza Orchard Island",
    unitName: "第07單元・圓面積與扇形面積",
    unitName_en: "Unit 07: Circle & Sector Area",
    themeColor: "#4ade80",
    islandPos: [32, 0, -24]
  },
  {
    id: 8,
    name: "蒸氣競速島",
    name_en: "Steam Railway Island",
    unitName: "第08單元・認識速率",
    unitName_en: "Unit 08: Understanding Speed",
    themeColor: "#38bdf8",
    islandPos: [-32, 0, 24]
  },
  {
    id: 9,
    name: "微縮模型島",
    name_en: "Scale Workshop Island",
    unitName: "第09單元・放大圖、縮圖與比例尺",
    unitName_en: "Unit 09: Enlargement, Reduction & Scale",
    themeColor: "#c084fc",
    islandPos: [32, 0, 24]
  }
];

export const FINAL_QUESTIONS_DATA = [
  // =========================================================================
  // 第 06 單元：圓周長與扇形周長 (Island 6)
  // =========================================================================
  {
    id: "6-1",
    unitId: 6,
    levelNum: 1,
    mode: "mcq",
    type: "觀念暖身・選擇",
    type_en: "Concept Warmup",
    title: "圓周率的秘密",
    title_en: "Secret of Pi",
    story: "齒輪工坊裡有大小兩顆圓形齒輪，學徒爭論著哪一顆的圓周率比較大。",
    story_en: "Two gears—one large, one small—sit in the workshop. Apprentices debate which has a larger Pi.",
    generate() {
      const ratio = pick([2, 3, 4, 5]);
      return {
        question: `大齒輪的直徑是小齒輪直徑的 ${ratio} 倍，關於這兩顆圓形齒輪的「圓周率」，下列敘述何者正確？`,
        question_en: `The large gear's diameter is ${ratio} times the small gear's. Which statement about their ratio Pi (π) is correct?`,
        options: [
          "大齒輪的圓周率是小齒輪的 " + ratio + " 倍",
          "無論圓的大小如何，圓周率都是固定不變的（約 3.14）",
          "圓周率是「直徑 ÷ 圓周長」的比值",
          "圓周率會隨著半徑變大而變大"
        ],
        options_en: [
          `The large gear's Pi is ${ratio} times the small gear's`,
          "Regardless of circle size, Pi is constant (approx. 3.14)",
          "Pi is the ratio of diameter divided by circumference",
          "Pi increases as the radius grows larger"
        ],
        correctIndex: 1,
        misconception: "圓周率是「圓周長 ÷ 直徑」的固定比值（約 3.14），與圓的大小、半徑或圓心角完全無關；直徑變為幾倍，圓周長才會跟著變為幾倍。",
        hint: "想想看：圓周長 = 直徑 × 圓周率，如果大圓小圓都在同一把數學尺下，圓周率會改變嗎？",
        solution: "1. 圓周率定義：圓周長 ÷ 直徑 ≈ 3.14。\n2. 任何大小的圓，其圓周長與直徑的比值永遠固定，因此兩顆齒輪的圓周率一樣大。",
        svg: `<svg viewBox="0 0 320 110" class="hint-svg"><circle cx="80" cy="55" r="36" fill="#fef3c7" stroke="#d97706" stroke-width="3"/><line x1="44" y1="55" x2="116" y2="55" stroke="#b45309" stroke-dasharray="4"/><text x="80" y="104" font-size="11" text-anchor="middle" fill="#92400e">大圓：圓周 ÷ 直徑 ≈ 3.14</text><circle cx="230" cy="55" r="18" fill="#dbeafe" stroke="#2563eb" stroke-width="3"/><line x1="212" y1="55" x2="248" y2="55" stroke="#1d4ed8" stroke-dasharray="4"/><text x="230" y="104" font-size="11" text-anchor="middle" fill="#1e40af">小圓：圓周 ÷ 直徑 ≈ 3.14</text></svg>`
      };
    }
  },
  {
    id: "6-2",
    unitId: 6,
    levelNum: 2,
    mode: "numeric",
    type: "核心計算・填空",
    type_en: "Core Calculation",
    title: "測距輪量廣場",
    title_en: "Measuring Wheel & Plaza",
    story: "工作人員推著測距輪繞著圓形鐘錶廣場外圍滾動，請幫他算出廣場的直徑！",
    story_en: "A worker rolls a measuring wheel around the circular plaza. Find the plaza's diameter!",
    generate() {
      const combos = [
        { wheelCm: 60, turns: 157, ansM: 30 },
        { wheelCm: 50, turns: 157, ansM: 25 },
        { wheelCm: 80, turns: 157, ansM: 40 },
        { wheelCm: 40, turns: 314, ansM: 40 },
        { wheelCm: 50, turns: 314, ansM: 50 }
      ];
      const c = pick(combos);
      const totalCm = c.wheelCm * c.turns;
      const totalM = round2(totalCm / 100);
      return {
        question: `用一個圓周長為 ${c.wheelCm} cm 的測距輪，繞著圓形廣場外圍滾動一圈，測距輪剛好轉了 ${c.turns} 圈。請問這座圓形廣場的「直徑」大約是多少公尺？`,
        question_en: `A measuring wheel with circumference ${c.wheelCm} cm rolls ${c.turns} full turns around a circular plaza. What is the plaza's diameter?`,
        answer: c.ansM,
        unit: "m",
        unitOptions: ["cm", "m", "m²"],
        tolerance: 0.05,
        hint: `先算出測距輪總共滾了幾公分（${c.wheelCm} × ${c.turns}），換算成「公尺」就是廣場的圓周長，再除以 3.14 就是直徑！`,
        solution: `1. 廣場圓周長 = ${c.wheelCm} × ${c.turns} = ${totalCm} cm = ${totalM} m\n2. 直徑 = 圓周長 ÷ 3.14 = ${totalM} ÷ 3.14 = ${c.ansM} m`,
        svg: `<svg viewBox="0 0 320 110" class="hint-svg"><circle cx="95" cy="55" r="35" fill="none" stroke="#f59e0b" stroke-width="4" stroke-dasharray="6 3"/><line x1="60" y1="55" x2="130" y2="55" stroke="#dc2626" stroke-width="2"/><text x="95" y="48" font-size="11" text-anchor="middle" fill="#dc2626">直徑 = ?</text><text x="225" y="45" font-size="12" text-anchor="middle" fill="#1e293b">周長 = ${c.wheelCm} × ${c.turns} cm</text><text x="225" y="68" font-size="12" text-anchor="middle" fill="#0369a1">換成 m 後再 ÷ 3.14</text></svg>`
      };
    }
  },
  {
    id: "6-3",
    unitId: 6,
    levelNum: 3,
    mode: "slider-calc",
    type: "互動操作・滑桿",
    type_en: "Interactive Slider",
    title: "鐘面扇形弧長",
    title_en: "Clock Sector Arc",
    story: "先拖動下方滑桿把扇形調到題目指定的圓心角，再計算這段扇形的「弧長」是多少！",
    story_en: "Drag the slider to match the target central angle, then calculate the sector's arc length!",
    generate() {
      const scenarios = [
        { r: 10, angle: 90, frac: "1/4", arc: 15.7 },
        { r: 15, angle: 120, frac: "1/3", arc: 31.4 },
        { r: 20, angle: 90, frac: "1/4", arc: 31.4 },
        { r: 10, angle: 180, frac: "1/2", arc: 31.4 },
        { r: 12, angle: 60, frac: "1/6", arc: 12.56 },
        { r: 20, angle: 270, frac: "3/4", arc: 94.2 }
      ];
      const s = pick(scenarios);
      return {
        question: `鐘面上有一個半徑 ${s.r} cm、圓心角 ${s.angle}° 的扇形裝飾片。請先用滑桿調整出 ${s.angle}° 的扇形，再輸入它的「弧長」：`,
        question_en: `A clock sector has radius ${s.r} cm and central angle ${s.angle}°. Adjust the slider to ${s.angle}°, then enter its arc length:`,
        sliderLabel: "圓心角設定",
        sliderMin: 30,
        sliderMax: 330,
        sliderStep: 30,
        targetAngle: s.angle,
        answer: s.arc,
        unit: "cm",
        unitOptions: ["cm", "cm²"],
        tolerance: 0.05,
        hint: `圓心角 ${s.angle}° 佔整個圓（360°）的 ${s.frac}。弧長 = (半徑 × 2 × 3.14) × ${s.frac}。`,
        solution: `1. 完整圓周長 = ${s.r} × 2 × 3.14 = ${round2(s.r * 2 * 3.14)} cm\n2. 圓心角比例 = ${s.angle}° ÷ 360° = ${s.frac}\n3. 弧長 = ${round2(s.r * 2 * 3.14)} × ${s.frac} = ${s.arc} cm`,
        svg: ""
      };
    }
  },
  {
    id: "6-4",
    unitId: 6,
    levelNum: 4,
    mode: "step-sort",
    type: "解題拼圖・排序",
    type_en: "Step Puzzle",
    title: "LED 燈條外圍陷阱",
    title_en: "Sector Perimeter Trap",
    story: "工人想沿著扇形裝飾板的「外圍一圈」貼上 LED 燈條，請選出正確算式並依序排好（小心干擾項！）。",
    story_en: "Place LED strips around the entire outer boundary of a sector. Select and order the valid steps!",
    generate() {
      const r = pick([15, 20, 30]);
      const angle = pick([90, 120]);
      const frac = angle === 90 ? "1/4" : "1/3";
      const circ = round2(r * 2 * 3.14);
      const arc = round2((circ * angle) / 360);
      const perim = round2(arc + r * 2);
      return {
        question: `半徑 ${r} cm、圓心角 ${angle}° 的扇形裝飾板，沿「外圍一圈」貼燈條需要幾公分？請點選正確步驟並依序排列：`,
        question_en: `For a sector with radius ${r} cm and angle ${angle}°, order the correct steps to find its full perimeter:`,
        correctSteps: [
          `算完整圓周長：${r} × 2 × 3.14 = ${circ} cm`,
          `乘以圓心角比例（${angle}°÷360° = ${frac}）得弧長：${arc} cm`,
          `加上兩條半徑（${r} × 2）：${arc} + ${r * 2} = ${perim} cm`
        ],
        distractorSteps: [
          `弧長加上一條半徑：${arc} + ${r} = ${round2(arc + r)} cm`,
          `用半徑相乘算扇形：${r} × ${r} × 3.14 × ${frac} = ${round2((r * r * 3.14 * angle) / 360)} cm²`
        ],
        hint: "扇形的外圍一圈包含「弧長」＋「左邊一條半徑」＋「右邊一條半徑」，千萬不能只算弧長！",
        solution: `扇形周長 = 弧長 + 半徑 × 2。\n弧長為 ${arc} cm，加上兩條半徑 ${r * 2} cm，總長 ${perim} cm。`,
        svg: `<svg viewBox="0 0 320 110" class="hint-svg"><path d="M120 90 L120 20 A70 70 0 0 1 190 90 Z" fill="#fef3c7" stroke="#f59e0b" stroke-width="3"/><text x="155" y="18" font-size="11" fill="#d97706">① 弧長</text><text x="95" y="58" font-size="11" fill="#dc2626">② 半徑</text><text x="155" y="105" font-size="11" fill="#dc2626">③ 半徑</text></svg>`
      };
    }
  },
  {
    id: "6-5",
    unitId: 6,
    levelNum: 5,
    mode: "numeric",
    type: "陷阱進階・填空",
    type_en: "Trap Challenge",
    title: "長方形剪最大圓",
    title_en: "Max Circle in Rectangle",
    story: "美宣組想在一張長方形海報上剪出一個「最大的圓形」徽章底板，直徑會受到哪一條邊的限制呢？",
    story_en: "Cut the largest possible circle from a rectangular poster. Which side limits the diameter?",
    generate() {
      const w = pick([20, 30, 40, 50]);
      const l = w + pick([15, 25, 30]);
      const ans = round2(w * 3.14);
      return {
        question: `在一張長 ${l} cm、寬 ${w} cm 的長方形海報紙上，剪出一個「最大的圓形」。請問這個最大圓形的「圓周長」大約是多少？`,
        question_en: `From a ${l} cm × ${w} cm rectangular poster, cut the largest possible circle. What is its circumference?`,
        answer: ans,
        unit: "cm",
        unitOptions: ["cm", "cm²"],
        tolerance: 0.05,
        hint: `最大圓的直徑不能超過長方形比較短的那一邊（寬 = ${w} cm）！`,
        solution: `1. 最大圓的直徑受限於長方形的寬，因此直徑 = ${w} cm。\n2. 圓周長 = ${w} × 3.14 = ${ans} cm。`,
        svg: `<svg viewBox="0 0 320 110" class="hint-svg"><rect x="70" y="15" width="180" height="80" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/><circle cx="160" cy="55" r="40" fill="#fef08a" stroke="#ca8a04" stroke-width="2.5"/><line x1="160" y1="15" x2="160" y2="95" stroke="#dc2626" stroke-dasharray="4"/><text x="20" y="58" font-size="11" fill="#0369a1">寬 ${w}cm</text><text x="160" y="108" font-size="11" text-anchor="middle" fill="#dc2626">最大直徑 = 寬 = ${w} cm</text></svg>`
      };
    }
  },
  {
    id: "6-6",
    unitId: 6,
    levelNum: 6,
    mode: "numeric",
    type: "魔王綜合・填空",
    type_en: "Boss Challenge",
    title: "彩繪扇環周長",
    title_en: "Annular Sector Perimeter",
    story: "終極機關！由一個大 1/4 圓減去同圓心小 1/4 圓所圍成的「彩繪扇環」，外圍一圈究竟有多長？",
    story_en: "Final lock! Find the total perimeter of the shaded ring sector formed by two quarter-circles.",
    generate() {
      const pairs = [
        { R: 20, r: 10 },
        { R: 30, r: 10 },
        { R: 30, r: 20 },
        { R: 40, r: 20 }
      ];
      const p = pick(pairs);
      const outerArc = round2(p.R * 2 * 3.14 * 0.25);
      const innerArc = round2(p.r * 2 * 3.14 * 0.25);
      const straight = (p.R - p.r) * 2;
      const ans = round2(outerArc + innerArc + straight);
      return {
        question: `一個半徑 ${p.R} cm 的 1/4 圓減去同圓心、半徑 ${p.r} cm 的 1/4 圓所圍成的「扇環」圖形，請問它的「周長」大約是多少？`,
        question_en: `A ring sector is formed by a ${p.R} cm quarter-circle minus a concentric ${p.r} cm quarter-circle. Find its total perimeter:`,
        answer: ans,
        unit: "cm",
        unitOptions: ["cm", "cm²"],
        tolerance: 0.05,
        hint: `用手指描一次周長：外面大弧長 + 裡面小弧長 + 兩段直邊（每段都是 ${p.R} - ${p.r} = ${p.R - p.r} cm）。`,
        solution: `1. 大弧長 = ${p.R} × 2 × 3.14 ÷ 4 = ${outerArc} cm\n2. 小弧長 = ${p.r} × 2 × 3.14 ÷ 4 = ${innerArc} cm\n3. 兩段直邊 = (${p.R} - ${p.r}) × 2 = ${straight} cm\n4. 總周長 = ${outerArc} + ${innerArc} + ${straight} = ${ans} cm`,
        svg: `<svg viewBox="0 0 320 120" class="hint-svg"><path d="M90 100 L90 20 A80 80 0 0 1 170 100 L130 100 A40 40 0 0 0 90 60 Z" fill="#fde68a" stroke="#d97706" stroke-width="2.5"/><text x="155" y="40" font-size="11" fill="#b45309">大弧 (${p.R}cm)</text><text x="135" y="82" font-size="11" fill="#0369a1">小弧 (${p.r}cm)</text><text x="72" y="44" font-size="11" fill="#dc2626">${p.R - p.r}</text><text x="150" y="114" font-size="11" fill="#dc2626">${p.R - p.r}</text></svg>`
      };
    }
  },

  // =========================================================================
  // 第 07 單元：圓面積與扇形面積 (Island 7)
  // =========================================================================
  {
    id: "7-1",
    unitId: 7,
    levelNum: 1,
    mode: "mcq",
    type: "觀念暖身・選擇",
    type_en: "Concept Warmup",
    title: "圓形草皮鋪設公式",
    title_en: "Circle Area Formula",
    story: "園藝組要在圓形花圃鋪設草皮，工頭給了四個算式，哪一個才能正確算出面積？",
    story_en: "Gardeners need to lay turf on a circular flowerbed. Which formula correctly calculates its area?",
    generate() {
      const d = pick([10, 12, 16, 20]);
      return {
        question: `想在直徑 ${d} m 的圓形花圃鋪設草皮，下列哪一個算式可以算出這個圓形花圃的「面積」（平方公尺）？`,
        question_en: `To lay turf on a circular flowerbed with diameter ${d} m, which expression calculates its area (m²)?`,
        options: [
          `${d} × 3.14`,
          `${d} × 2 × 3.14`,
          `${d} × ${d} × 3.14`,
          `(${d} ÷ 2) × (${d} ÷ 2) × 3.14`
        ],
        options_en: [
          `${d} × 3.14`,
          `${d} × 2 × 3.14`,
          `${d} × ${d} × 3.14`,
          `(${d} ÷ 2) × (${d} ÷ 2) × 3.14`
        ],
        correctIndex: 3,
        misconception: "圓面積公式是「半徑 × 半徑 × 3.14」，題目給的是「直徑」，必須先除以 2 換成半徑，再自乘兩次乘以 3.14。",
        hint: "注意題目給的是「直徑」還是「半徑」？圓面積需要的是半徑喔！",
        solution: `1. 半徑 = 直徑 ÷ 2 = ${d} ÷ 2 = ${d / 2} m。\n2. 圓面積 = (${d} ÷ 2) × (${d} ÷ 2) × 3.14。`,
        svg: `<svg viewBox="0 0 320 100" class="hint-svg"><circle cx="160" cy="50" r="36" fill="#dcfce7" stroke="#16a34a" stroke-width="2.5"/><line x1="124" y1="50" x2="196" y2="50" stroke="#64748b" stroke-dasharray="4"/><line x1="160" y1="50" x2="196" y2="50" stroke="#dc2626" stroke-width="3"/><text x="178" y="44" font-size="11" text-anchor="middle" fill="#dc2626">半徑=${d / 2}</text></svg>`
      };
    }
  },
  {
    id: "7-2",
    unitId: 7,
    levelNum: 2,
    mode: "numeric",
    type: "核心計算・填空",
    type_en: "Core Calculation",
    title: "噴水池面積與倍數",
    title_en: "Fountain Area",
    story: "農莊入口要建造一座圓形噴水池，請計算它的水面面積。",
    story_en: "Build a circular fountain at the orchard entrance and calculate its water surface area.",
    generate() {
      const r = pick([6, 8, 10, 12, 15]);
      const ans = round2(r * r * 3.14);
      return {
        question: `農莊入口有一個半徑 ${r} m 的圓形噴水池，這個噴水池的「面積」大約是多少？`,
        question_en: `A circular fountain at the entrance has a radius of ${r} m. What is its area?`,
        answer: ans,
        unit: "m²",
        unitOptions: ["m", "m²", "cm²"],
        tolerance: 0.1,
        hint: `圓面積 = 半徑 × 半徑 × 3.14 = ${r} × ${r} × 3.14。別忘了面積單位是平方公尺 (m²)！`,
        solution: `${r} × ${r} × 3.14 = ${r * r} × 3.14 = ${ans} m²`,
        svg: `<svg viewBox="0 0 320 100" class="hint-svg"><circle cx="160" cy="50" r="36" fill="#bae6fd" stroke="#0284c7" stroke-width="2.5"/><line x1="160" y1="50" x2="196" y2="50" stroke="#dc2626" stroke-width="2.5"/><text x="178" y="43" font-size="11" text-anchor="middle" fill="#dc2626">${r} m</text></svg>`
      };
    }
  },
  {
    id: "7-3",
    unitId: 7,
    levelNum: 3,
    mode: "slider-calc",
    type: "互動操作・切披薩",
    type_en: "Interactive Pizza Cut",
    title: "烘焙工坊披薩分享",
    title_en: "Pizza Sector Area",
    story: "把大披薩切成指定圓心角的扇形份量！先用滑桿對準正確圓心角，再算出這份披薩的面積。",
    story_en: "Set the central angle with the slider for the pizza slice, then calculate its area!",
    generate() {
      const cases = [
        { r: 20, denom: 8, numer: 3, angle: 135, area: 471 },
        { r: 20, denom: 8, numer: 2, angle: 90, area: 314 },
        { r: 10, denom: 4, numer: 3, angle: 270, area: 235.5 },
        { r: 12, denom: 6, numer: 1, angle: 60, area: 75.36 },
        { r: 30, denom: 6, numer: 2, angle: 120, area: 942 }
      ];
      const c = pick(cases);
      return {
        question: `將一個半徑 ${c.r} cm 的圓形大披薩平分成 ${c.denom} 等分，取其中的 ${c.numer} 等分（圓心角 ${c.angle}°）。請先用滑桿拉出 ${c.angle}°，再輸入這份披薩的「面積」：`,
        question_en: `A ${c.r} cm-radius pizza is cut into ${c.denom} equal slices, taking ${c.numer} slices (${c.angle}°). Set slider to ${c.angle}° and enter the area:`,
        sliderLabel: "披薩圓心角",
        sliderMin: 15,
        sliderMax: 345,
        sliderStep: 15,
        targetAngle: c.angle,
        answer: c.area,
        unit: "cm²",
        unitOptions: ["cm", "cm²"],
        tolerance: 0.2,
        hint: `先算出整張披薩面積（${c.r} × ${c.r} × 3.14），再乘以「${c.numer}/${c.denom}」即可！`,
        solution: `1. 圓心角 = 360° × ${c.numer}/${c.denom} = ${c.angle}°\n2. 面積 = ${c.r} × ${c.r} × 3.14 × ${c.numer}/${c.denom} = ${c.area} cm²`,
        svg: ""
      };
    }
  },
  {
    id: "7-4",
    unitId: 7,
    levelNum: 4,
    mode: "step-sort",
    type: "解題拼圖・扣除法",
    type_en: "Step Puzzle",
    title: "生態磚模型面積",
    title_en: "Composite Tile Area",
    story: "正方形生態磚中間挖掉了左右兩個半圓，請排出計算「鋪色剩餘面積」的正確步驟！",
    story_en: "A square tile has two semicircles removed on left and right. Order the steps to find the shaded area!",
    generate() {
      const side = pick([10, 20]);
      const r = side / 2;
      const sq = side * side;
      const cir = round2(r * r * 3.14);
      const ans = round2(sq - cir);
      return {
        question: `邊長 ${side} cm 的正方形，內部扣除左右兩個直徑 ${side} cm 的半圓。請選出正確算式步驟並依序排好：`,
        question_en: `A ${side} cm square minus two semicircles of diameter ${side} cm. Order the correct solution steps:`,
        unorderedPrefixCount: 2,
        correctSteps: [
          `算正方形面積：${side} × ${side} = ${sq} cm²`,
          `兩半圓合成 1 個整圓（半徑 ${r} cm）：${r} × ${r} × 3.14 = ${cir} cm²`,
          `用正方形減去整圓面積：${sq} - ${cir} = ${ans} cm²`
        ],
        distractorSteps: [
          `算整圓面積：${side} × ${side} × 3.14 = ${round2(side * side * 3.14)} cm²`,
          `將兩圖形面積相加：${sq} + ${cir} = ${round2(sq + cir)} cm²`
        ],
        hint: "左右兩個半徑相同的半圓，拼在一起剛好是一個完整的圓喔！",
        solution: `正方形面積 ${sq} cm²，減去直徑 ${side} cm（半徑 ${r} cm）的整圓面積 ${cir} cm²，得 ${ans} cm²。`,
        svg: `<svg viewBox="0 0 320 110" class="hint-svg"><rect x="115" y="10" width="90" height="90" fill="#86efac" stroke="#15803d" stroke-width="2"/><path d="M115 10 A45 45 0 0 1 115 100 Z" fill="#ffffff" stroke="#15803d"/><path d="M205 10 A45 45 0 0 0 205 100 Z" fill="#ffffff" stroke="#15803d"/><text x="160" y="58" font-size="11" text-anchor="middle" fill="#14532d">兩半圓 = 1 整圓</text></svg>`
      };
    }
  },
  {
    id: "7-5",
    unitId: 7,
    levelNum: 5,
    mode: "numeric",
    type: "陷阱進階・比較",
    type_en: "Perimeter vs Area",
    title: "同周長圍繩大比拚",
    title_en: "Same Rope Area Battle",
    story: "用兩條一樣長的麻繩分別圍出「圓形花圃」與「正方形花圃」，面積竟然差很多！請算出兩者面積「相差」多少？",
    story_en: "Two equal ropes form a circle and a square. How much larger is the circle's area than the square's?",
    generate() {
      const combos = [
        { rope: 62.8, r: 10, sqSide: 15.7 },
        { rope: 125.6, r: 20, sqSide: 31.4 }
      ];
      const c = pick(combos);
      const circleArea = round2(c.r * c.r * 3.14);
      const sqArea = round2(c.sqSide * c.sqSide);
      const diff = round2(circleArea - sqArea);
      return {
        question: `用兩條各長 ${c.rope} m 的麻繩，分別圍出一個「圓形」與一個「正方形」。請問這兩個花圃的面積「相差」多少平方公尺？`,
        question_en: `Two ropes of length ${c.rope} m each form a circle and a square. What is the difference in their areas (m²)?`,
        answer: diff,
        unit: "m²",
        unitOptions: ["m", "m²"],
        tolerance: 0.2,
        hint: `先用 ${c.rope} ÷ 3.14 ÷ 2 算出圓的半徑；再用 ${c.rope} ÷ 4 算出正方形的邊長！`,
        solution: `1. 圓半徑 = ${c.rope} ÷ 3.14 ÷ 2 = ${c.r} m → 面積 = ${circleArea} m²\n2. 正方形邊長 = ${c.rope} ÷ 4 = ${c.sqSide} m → 面積 = ${sqArea} m²\n3. 相差 = ${circleArea} - ${sqArea} = ${diff} m²`,
        svg: `<svg viewBox="0 0 320 100" class="hint-svg"><circle cx="85" cy="50" r="34" fill="#bbf7d0" stroke="#16a34a" stroke-width="2"/><text x="85" y="54" font-size="11" text-anchor="middle" fill="#14532d">半徑=${c.r}</text><rect x="185" y="20" width="60" height="60" fill="#fed7aa" stroke="#ea580c" stroke-width="2"/><text x="215" y="54" font-size="11" text-anchor="middle" fill="#9a3412">邊長=${c.sqSide}</text></svg>`
      };
    }
  },
  {
    id: "7-6",
    unitId: 7,
    levelNum: 6,
    mode: "numeric",
    type: "魔王綜合・填空",
    type_en: "Boss Challenge",
    title: "可愛動物區栓羊吃草",
    title_en: "Goat Grazing Area",
    story: "小羊被長繩拴在長方形木屋的角落，繩長比木屋的寬還要長！小羊轉過牆角後還能繼續吃到草，請算出最大吃草面積！",
    story_en: "A goat is tethered to the corner of a rectangular cabin with a rope longer than the cabin's width. Find its max grazing area!",
    generate() {
      const combos = [
        { L: 12, W: 8, rope: 10 },
        { L: 14, W: 10, rope: 12 },
        { L: 10, W: 6, rope: 10 }
      ];
      const c = pick(combos);
      const r1 = c.rope;
      const r2 = c.rope - c.W;
      const a1 = round2(r1 * r1 * 3.14 * 0.75);
      const a2 = round2(r2 * r2 * 3.14 * 0.25);
      const ans = round2(a1 + a2);
      return {
        question: `長 ${c.L} m、寬 ${c.W} m 的長方形木屋周圍都是草地，用長 ${c.rope} m 的繩子將小羊拴在木屋角落。請問小羊最多可以吃到草的面積大約是多少？`,
        question_en: `A goat is tied with a ${c.rope} m rope to the corner of a ${c.L} m × ${c.W} m cabin surrounded by grass. Find the total grazing area:`,
        answer: ans,
        unit: "m²",
        unitOptions: ["m", "m²"],
        tolerance: 0.2,
        hint: `拆成兩塊：① 半徑 ${r1} m 的 3/4 圓；② 繩子繞過「寬 ${c.W} m」的牆角後，還剩 ${r2} m 可掃出一個 1/4 小圓！`,
        solution: `1. 主要活動區（3/4 圓）：${r1} × ${r1} × 3.14 × 3/4 = ${a1} m²\n2. 繞過寬邊牆角（1/4 小圓，半徑 ${r1} - ${c.W} = ${r2} m）：${r2} × ${r2} × 3.14 × 1/4 = ${a2} m²\n3. 總面積 = ${a1} + ${a2} = ${ans} m²`,
        svg: `<svg viewBox="0 0 320 120" class="hint-svg"><path d="M160 65 L160 15 A50 50 0 1 0 210 65 Z" fill="#bbf7d0" stroke="#16a34a" stroke-width="2"/><path d="M160 65 L210 65 A20 20 0 0 1 190 85 Z" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/><rect x="160" y="65" width="75" height="30" fill="#92400e"/><circle cx="160" cy="65" r="4" fill="#dc2626"/><text x="197" y="84" font-size="10" fill="#fff">木屋 ${c.L}×${c.W}</text><text x="115" y="45" font-size="11" fill="#15803d">3/4 大圓 (r=${r1})</text><text x="235" y="55" font-size="10" fill="#b45309">1/4 小圓 (r=${r2})</text></svg>`
      };
    }
  },

  // =========================================================================
  // 第 08 單元：認識速率 (Island 8)
  // =========================================================================
  {
    id: "8-1",
    unitId: 8,
    levelNum: 1,
    mode: "mcq",
    type: "觀念暖身・選擇",
    type_en: "Concept Warmup",
    title: "誰跑得比較快？",
    title_en: "Who Runs Faster?",
    story: "車站前廣場舉辦短跑與折返跑比賽，搞懂「距離」與「時間」誰固定，就能一眼判斷誰更快！",
    story_en: "Compare sprints with fixed distance or fixed time. Which statement about speed is true?",
    generate() {
      return {
        question: "關於比較物體移動快慢（速率）的方法，下列敘述何者「正確」？",
        question_en: "Which statement about comparing speed is CORRECT?",
        options: [
          "移動相同距離時，花的時間越長，速率越快",
          "移動相同距離時，花的時間越短，速率越快",
          "在相同時間內，移動的距離越短，速率越快",
          "速率只跟移動距離有關，跟時間無關"
        ],
        options_en: [
          "For the same distance, longer time means faster speed",
          "For the same distance, shorter time means faster speed",
          "In the same time, shorter distance means faster speed",
          "Speed only depends on distance, not time"
        ],
        correctIndex: 1,
        misconception: "距離相同時，花越少時間跑到終點的人越快；時間相同時，跑出越遠距離的人越快。",
        hint: "想想看 100 公尺賽跑：跑出「14 秒」和「16 秒」，誰比較快？",
        solution: "1. 速率 = 距離 ÷ 時間。\n2. 距離固定時，時間越短，速率越快。",
        svg: `<svg viewBox="0 0 320 95" class="hint-svg"><rect x="30" y="20" width="200" height="14" rx="7" fill="#38bdf8"/><text x="240" y="31" font-size="11" fill="#0369a1">15秒 (較快)</text><rect x="30" y="52" width="200" height="14" rx="7" fill="#94a3b8"/><text x="240" y="63" font-size="11" fill="#475569">18秒 (較慢)</text></svg>`
      };
    }
  },
  {
    id: "8-2",
    unitId: 8,
    levelNum: 2,
    mode: "numeric",
    type: "核心計算・時間跨度",
    type_en: "Core Calculation",
    title: "生態步道健行分速",
    title_en: "Trail Hiking Speed",
    story: "師生一早出發健行，請先算出經過了幾分鐘，再求出平均「分速」是多少公尺！",
    story_en: "Students hike along the trail. Find the elapsed minutes first, then compute the average speed in m/min!",
    generate() {
      const scenarios = [
        { distKm: 6.3, start: "8:45", end: "10:30", mins: 105, ans: 60 },
        { distKm: 4.5, start: "9:15", end: "10:30", mins: 75, ans: 60 },
        { distKm: 5.4, start: "8:30", end: "10:00", mins: 90, ans: 60 },
        { distKm: 4.8, start: "8:40", end: "10:00", mins: 80, ans: 60 },
        { distKm: 6.0, start: "9:10", end: "10:25", mins: 75, ans: 80 }
      ];
      const s = pick(scenarios);
      return {
        question: `生態步道全長 ${s.distKm} 公里，隊伍上午 ${s.start} 出發、上午 ${s.end} 抵達終點。請問平均「分速」是多少公尺/分？`,
        question_en: `A ${s.distKm} km trail hike starts at ${s.start} AM and finishes at ${s.end} AM. What is the average speed in m/min?`,
        answer: s.ans,
        unit: "m/min",
        unitOptions: ["m/min", "km/h", "m/s"],
        tolerance: 0.05,
        hint: `① ${s.distKm} 公里 = ${s.distKm * 1000} 公尺；② 從 ${s.start} 到 ${s.end} 共經過 ${s.mins} 分鐘；③ 距離 ÷ 時間！`,
        solution: `1. ${s.distKm} 公里 = ${s.distKm * 1000} 公尺\n2. 經過時間 = ${s.mins} 分鐘\n3. 分速 = ${s.distKm * 1000} ÷ ${s.mins} = ${s.ans} 公尺/分`,
        svg: `<svg viewBox="0 0 320 95" class="hint-svg"><line x1="40" y1="50" x2="280" y2="50" stroke="#0284c7" stroke-width="3"/><circle cx="40" cy="50" r="6" fill="#16a34a"/><circle cx="280" cy="50" r="6" fill="#dc2626"/><text x="40" y="75" font-size="11" text-anchor="middle">${s.start}</text><text x="280" y="75" font-size="11" text-anchor="middle">${s.end}</text><text x="160" y="38" font-size="11" text-anchor="middle" fill="#0369a1">${s.distKm * 1000} m ÷ ${s.mins} 分</text></svg>`
      };
    }
  },
  {
    id: "8-3",
    unitId: 8,
    levelNum: 3,
    mode: "rank-sort",
    type: "互動操作・換算排序",
    type_en: "Speed Ranking",
    title: "海陸空速率大排行",
    title_en: "Speed Unit Conversion",
    story: "老鷹用時速、自行車用分速、滑板車用秒速！請統一換算成相同單位後，由「快到慢」依序排列。",
    story_en: "Convert km/h, m/min, and m/s into the same unit, then rank them from FASTEST to SLOWEST!",
    generate() {
      const sets = [
        {
          items: [
            { id: "B", label: "B：自行車 分速 1500 公尺", val: 25 },
            { id: "A", label: "A：老鷹 時速 72 公里", val: 20 },
            { id: "C", label: "C：滑板車 秒速 12 公尺", val: 12 }
          ],
          explain: "統一換成秒速：B = 1500÷60 = 25 m/s；A = 72000÷3600 = 20 m/s；C = 12 m/s。故 B > A > C。"
        },
        {
          items: [
            { id: "A", label: "A：老鷹 時速 90 公里", val: 25 },
            { id: "C", label: "C：滑板車 秒速 22 公尺", val: 22 },
            { id: "B", label: "B：自行車 分速 900 公尺", val: 15 }
          ],
          explain: "統一換成秒速：A = 90000÷3600 = 25 m/s；C = 22 m/s；B = 900÷60 = 15 m/s。故 A > C > B。"
        }
      ];
      const chosen = pick(sets);
      return {
        question: "請將下列三種移動方式，依照「速率由快到慢」（第 1 名最快 → 第 3 名最慢）排序：",
        question_en: "Rank the three speeds from FASTEST (1st) to SLOWEST (3rd):",
        items: chosen.items,
        hint: "小撇步：時速(km/h) ÷ 3.6 = 秒速(m/s)；分速(m/min) ÷ 60 = 秒速(m/s)！全部換成秒速就能比！",
        solution: chosen.explain,
        svg: `<svg viewBox="0 0 320 95" class="hint-svg"><text x="160" y="32" font-size="12" text-anchor="middle" fill="#0369a1">時速 (km/h) → ×1000 ÷60 → 分速 (m/min)</text><text x="160" y="58" font-size="12" text-anchor="middle" fill="#0f766e">分速 (m/min) → ÷60 → 秒速 (m/s)</text></svg>`
      };
    }
  },
  {
    id: "8-4",
    unitId: 8,
    levelNum: 4,
    mode: "step-sort",
    type: "解題拼圖・來回速率差",
    type_en: "Step Puzzle",
    title: "遊覽車去回程比快",
    title_en: "Round-Trip Speed Diff",
    story: "遊覽車去程塞車、回程順暢，請排好計算「回程時速比去程快多少」的正確步驟！",
    story_en: "Order the steps to calculate how much faster the return trip was than the outbound trip!",
    generate() {
      const dist = pick([108, 144]);
      const t1 = 1.5;
      const t2 = 1.2;
      const v1 = dist / t1;
      const v2 = dist / t2;
      const diff = v2 - v1;
      return {
        question: `遊覽車去程行駛 ${dist} 公里花 ${t1} 小時，回程沿原路花 ${t2} 小時。請排出算出「回程時速比去程快幾公里」的步驟：`,
        question_en: `A bus travels ${dist} km in ${t1} hr outbound and ${t2} hr returning. Order the steps to find the speed difference:`,
        unorderedPrefixCount: 2,
        correctSteps: [
          `算去程時速：${dist} ÷ ${t1} = ${v1} km/h`,
          `算回程時速：${dist} ÷ ${t2} = ${v2} km/h`,
          `計算速率差：${v2} - ${v1} = ${diff} km/h`
        ],
        distractorSteps: [
          `用時間差除距離：${dist} ÷ (${t1} - ${t2}) = ${round2(dist / (t1 - t2))} km/h`,
          `距離乘以去程時間：${dist} × ${t1} = ${round2(dist * t1)} km/h`
        ],
        hint: "不能直接用距離除以時間差！必須「分別算出兩段速率」再相減。",
        solution: `去程 ${v1} km/h，回程 ${v2} km/h，回程比去程快 ${diff} km/h。`,
        svg: `<svg viewBox="0 0 320 90" class="hint-svg"><text x="160" y="34" font-size="12" text-anchor="middle" fill="#1e293b">去程：${dist} ÷ ${t1} = ${v1} km/h</text><text x="160" y="58" font-size="12" text-anchor="middle" fill="#0369a1">回程：${dist} ÷ ${t2} = ${v2} km/h</text></svg>`
      };
    }
  },
  {
    id: "8-5",
    unitId: 8,
    levelNum: 5,
    mode: "numeric",
    type: "陷阱進階・追趕相遇",
    type_en: "Chase & Meet",
    title: "雙車同向追趕挑戰",
    title_en: "Catch-Up Problem",
    story: "甲車先出發領先一段距離，乙車從後方用更快的速率追趕，幾分鐘後會追上呢？",
    story_en: "Train A has a head start, and faster Train B chases from behind. How many minutes until B catches A?",
    generate() {
      const combos = [
        { vA: 60, vB: 80, leadMin: 10, ans: 30 },
        { vA: 50, vB: 75, leadMin: 10, ans: 20 },
        { vA: 70, vB: 90, leadMin: 10, ans: 35 }
      ];
      const c = pick(combos);
      const leadDist = c.vA * c.leadMin;
      return {
        question: `甲車分速 ${c.vA} 公尺，先出發 ${c.leadMin} 分鐘後，乙車以分速 ${c.vB} 公尺從同地點同方向追趕。請問乙車出發幾「分鐘」後會追上甲車？`,
        question_en: `Train A (speed ${c.vA} m/min) leaves ${c.leadMin} mins early. Train B (${c.vB} m/min) chases in the same direction. How many minutes to catch up?`,
        answer: c.ans,
        unit: "min",
        unitOptions: ["min", "m", "m/min"],
        tolerance: 0.05,
        hint: `① 甲先走了 ${c.vA} × ${c.leadMin} = ${leadDist} m；② 乙每分鐘追近 (${c.vB} - ${c.vA}) = ${c.vB - c.vA} m！`,
        solution: `1. 相距距離 = ${c.vA} × ${c.leadMin} = ${leadDist} m\n2. 速率差 = ${c.vB} - ${c.vA} = ${c.vB - c.vA} m/min\n3. 追上時間 = ${leadDist} ÷ ${c.vB - c.vA} = ${c.ans} 分鐘`,
        svg: `<svg viewBox="0 0 320 95" class="hint-svg"><line x1="30" y1="55" x2="290" y2="55" stroke="#64748b" stroke-width="2"/><circle cx="50" cy="55" r="7" fill="#3b82f6"/><text x="50" y="38" font-size="11" text-anchor="middle" fill="#1d4ed8">乙 ${c.vB}m/分</text><circle cx="150" cy="55" r="7" fill="#f59e0b"/><text x="150" y="38" font-size="11" text-anchor="middle" fill="#b45309">甲 ${c.vA}m/分</text><text x="100" y="78" font-size="11" text-anchor="middle" fill="#dc2626">領先 ${leadDist} m</text></svg>`
      };
    }
  },
  {
    id: "8-6",
    unitId: 8,
    levelNum: 6,
    mode: "numeric",
    type: "魔王綜合・小數時間",
    type_en: "Boss Challenge",
    title: "老鷹俯衝距離計算",
    title_en: "Eagle Dive Distance",
    story: "觀測站發現老鷹以秒速俯衝，但時間給的單位是「分鐘」！小心單位換算陷阱！",
    story_en: "An eagle dives at m/s, but the time is given in minutes! Watch out for the unit conversion trap!",
    generate() {
      const combos = [
        { v: 25, min: 0.4, ans: 600 },
        { v: 20, min: 0.5, ans: 600 },
        { v: 30, min: 0.3, ans: 540 },
        { v: 18, min: 0.5, ans: 540 }
      ];
      const c = pick(combos);
      const secs = round2(c.min * 60);
      return {
        question: `猛禽觀察站觀測到一隻老鷹以秒速 ${c.v} 公尺俯衝，連續俯衝了 ${c.min} 分鐘。請問老鷹一共飛行了多少公尺？`,
        question_en: `An eagle dives at ${c.v} m/s for ${c.min} minutes. How many meters does it fly in total?`,
        answer: c.ans,
        unit: "m",
        unitOptions: ["m", "km", "m/s"],
        tolerance: 0.1,
        hint: `秒速要配「秒」！先把 ${c.min} 分鐘乘以 60 換成「${secs} 秒」，再乘以秒速！`,
        solution: `1. ${c.min} 分鐘 = ${c.min} × 60 = ${secs} 秒\n2. 距離 = ${c.v} × ${secs} = ${c.ans} 公尺`,
        svg: `<svg viewBox="0 0 320 95" class="hint-svg"><text x="160" y="36" font-size="13" text-anchor="middle" fill="#dc2626">⚠ 單位對齊：秒速 × 秒數</text><text x="160" y="62" font-size="12" text-anchor="middle" fill="#0369a1">${c.min} 分鐘 × 60 = ${secs} 秒 → ${c.v} × ${secs} = ${c.ans} m</text></svg>`
      };
    }
  },

  // =========================================================================
  // 第 09 單元：放大圖、縮圖與比例尺 (Island 9)
  // =========================================================================
  {
    id: "9-1",
    unitId: 9,
    levelNum: 1,
    mode: "mcq",
    type: "觀念暖身・選擇",
    type_en: "Concept Warmup",
    title: "放大圖的變與不變",
    title_en: "Enlargement Properties",
    story: "微縮工坊將三角形指標牌放大，究竟「角度、邊長、面積」誰會變、誰不變？",
    story_en: "A triangular sign is enlarged in the workshop. Which properties stay the same, and which change?",
    generate() {
      const k = pick([2, 3, 4]);
      return {
        question: `將一個三角形指標牌畫成「${k} 倍放大圖」，下列敘述何者「正確」？`,
        question_en: `A triangle sign is enlarged into a "${k}x enlargement". Which statement is CORRECT?`,
        options: [
          `放大後的每個內角都變成原圖對應角的 ${k} 倍`,
          `放大後的每條邊長都是原圖對應邊長的 ${k} 倍`,
          `放大後的面積是原圖面積的 ${k} 倍`,
          `原圖是放大圖的 1/${k * k} 倍縮圖`
        ],
        options_en: [
          `Each interior angle becomes ${k} times larger`,
          `Each side length becomes ${k} times the original side`,
          `The enlarged area is ${k} times the original area`,
          `The original is a 1/${k * k} reduction of the enlargement`
        ],
        correctIndex: 1,
        misconception: `放大或縮小時，「對應角的大小永遠不變」，「對應邊長」變為 ${k} 倍，而「面積」會變為 ${k} × ${k} = ${k * k} 倍！`,
        hint: `想想看：三角形三個內角加起來永遠是 180°，如果每個角都放大 ${k} 倍就變成 ${180 * k}° 啦！`,
        solution: `1. 對應角相等（形狀不變）。\n2. 對應邊長變 ${k} 倍。\n3. 面積變 ${k}² = ${k * k} 倍。`,
        svg: `<svg viewBox="0 0 320 100" class="hint-svg"><polygon points="45,80 95,80 70,40" fill="#e9d5ff" stroke="#9333ea" stroke-width="2"/><polygon points="160,85 260,85 210,15" fill="#ddd6fe" stroke="#7c3aed" stroke-width="2"/><text x="70" y="96" font-size="11" text-anchor="middle">原圖</text><text x="210" y="98" font-size="11" text-anchor="middle">${k}倍放大：角不變，邊×${k}</text></svg>`
      };
    }
  },
  {
    id: "9-2",
    unitId: 9,
    levelNum: 2,
    mode: "numeric",
    type: "核心計算・縮放面積",
    type_en: "Scaled Triangle Area",
    title: "直角三角形縮圖面積",
    title_en: "Reduced Triangle Area",
    story: "將工坊裡的直角三角形零件縮小成 1/2 倍縮圖，請算出縮圖後的面積是多少！",
    story_en: "Reduce a right triangle part to a 1/2 scale drawing. What is the area of the reduced triangle?",
    generate() {
      const pairs = [
        { a: 6, b: 8, ans: 6 },
        { a: 8, b: 10, ans: 10 },
        { a: 10, b: 12, ans: 15 },
        { a: 12, b: 16, ans: 24 }
      ];
      const p = pick(pairs);
      return {
        question: `有一個直角三角形，兩股長分別為 ${p.a} cm 與 ${p.b} cm。將它畫成「1/2 倍縮圖」後，縮圖的面積是多少平方公分？`,
        question_en: `A right triangle has legs ${p.a} cm and ${p.b} cm. After reducing it to a 1/2 scale drawing, what is the reduced area (cm²)?`,
        answer: p.ans,
        unit: "cm²",
        unitOptions: ["cm", "cm²"],
        tolerance: 0.05,
        hint: `先把兩股各縮小 1/2（變成 ${p.a / 2} cm 與 ${p.b / 2} cm），再用 底 × 高 ÷ 2 算面積！（或是原面積 ÷ 4）`,
        solution: `1. 縮圖兩股：${p.a} ÷ 2 = ${p.a / 2} cm、${p.b} ÷ 2 = ${p.b / 2} cm\n2. 縮圖面積 = ${p.a / 2} × ${p.b / 2} ÷ 2 = ${p.ans} cm²`,
        svg: `<svg viewBox="0 0 320 100" class="hint-svg"><polygon points="50,80 130,80 50,20" fill="#e9d5ff" stroke="#7c3aed" stroke-width="2"/><text x="90" y="95" font-size="11" text-anchor="middle">原圖 ${p.a}×${p.b}÷2</text><polygon points="200,80 240,80 200,50" fill="#bbf7d0" stroke="#16a34a" stroke-width="2"/><text x="220" y="95" font-size="11" text-anchor="middle">縮圖 ${p.a / 2}×${p.b / 2}÷2</text></svg>`
      };
    }
  },
  {
    id: "9-3",
    unitId: 9,
    levelNum: 3,
    mode: "grid-draw",
    type: "互動操作・方格作圖",
    type_en: "Interactive Grid Draw",
    title: "方格紙 2 倍放大圖",
    title_en: "Draw 2x Enlargement",
    story: "請在右側方格紙上，以紅點 A' 作為 A 的對應點，點擊 4 個頂點畫出左側圖形的「2 倍放大圖」！",
    story_en: "On the right grid, using the red point A' as the corresponding point of A, click 4 vertices to draw the 2x enlargement!",
    generate() {
      // 原圖在左方格紙 (座標以格點計)：A=(1,2), B=(3,2), C=(4,4), D=(1,4) -> 上底2, 下底3, 高2
      // 放大 2 倍從 A'=(6,1) 開始 -> 應畫出上底4, 下底6, 高4: (6,1)->(10,1)->(12,5)->(6,5)
      const variants = [
        {
          cols: 14,
          rows: 7,
          orig: [[1, 2], [3, 2], [4, 4], [1, 4]],
          anchor: [6, 1],
          expected: [[6, 1], [10, 1], [12, 5], [6, 5]],
          desc: "上底 2 格、下底 3 格、高 2 格的直角梯形"
        },
        {
          cols: 14,
          rows: 7,
          orig: [[1, 2], [3, 2], [3, 4], [1, 4]],
          anchor: [6, 1],
          expected: [[6, 1], [10, 1], [10, 5], [6, 5]],
          desc: "邊長 2 格的正方形"
        }
      ];
      const v = pick(variants);
      return {
        question: `請在方格紙右側，以紅點 A' 作為 A 的對應點，依序點擊 4 個頂點畫出左側圖形（${v.desc}）的「2 倍放大圖」！`,
        question_en: `Click 4 vertices on the grid starting at red point A' to draw the 2x enlargement of the left shape:`,
        gridConfig: v,
        hint: "先數清楚原圖每一條邊占幾格，放大 2 倍後每一條邊的格數都要 × 2（斜邊只要找對端點連起來即可）！",
        solution: "原圖各邊格數乘以 2 後，從對應點 A' 依序向右、向下、向左定出 4 個頂點並連成封閉圖形。",
        svg: ""
      };
    }
  },
  {
    id: "9-4",
    unitId: 9,
    levelNum: 4,
    mode: "numeric",
    type: "核心計算・圖示比例尺",
    type_en: "Graphic Scale Bar",
    title: "導覽地圖比例尺判讀",
    title_en: "Read Scale Bar",
    story: "觀察地圖角落的線段比例尺，寫出這張地圖用「比」表示時，後面那個數字是多少（1 : ？）。",
    story_en: "Read the map's graphic scale bar and find the denominator N in the ratio 1 : N.",
    generate() {
      const scales = [
        { cm: 1, m: 50, ans: 5000 },
        { cm: 1, m: 20, ans: 2000 },
        { cm: 1, m: 100, ans: 10000 },
        { cm: 2, m: 100, ans: 5000 },
        { cm: 2, m: 50, ans: 2500 }
      ];
      const s = pick(scales);
      return {
        question: `園區導覽地圖上的圖示比例尺標示「地圖上 ${s.cm} cm 代表實際長度 ${s.m} m」。若用「比」寫成「1 : □」，請問 □ 應該填多少？`,
        question_en: `A map scale bar shows ${s.cm} cm represents ${s.m} m in reality. Written as 1 : N, what is N?`,
        answer: s.ans,
        unit: "無單位(比)",
        unitOptions: ["無單位(比)", "m", "cm"],
        tolerance: 0,
        hint: `單位要統一成公分！${s.m} m = ${s.m * 100} cm，所以是 ${s.cm} : ${s.m * 100}，再化簡成 1 : □。`,
        solution: `1. 統一單位：${s.m} m = ${s.m * 100} cm\n2. 比例尺 = ${s.cm} : ${s.m * 100} = 1 : ${s.ans}`,
        svg: `<svg viewBox="0 0 320 90" class="hint-svg"><rect x="60" y="35" width="100" height="12" fill="#1e293b"/><rect x="160" y="35" width="100" height="12" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/><text x="60" y="65" font-size="11" text-anchor="middle">0</text><text x="160" y="65" font-size="11" text-anchor="middle">${s.m} m (${s.cm}cm)</text><text x="260" y="65" font-size="11" text-anchor="middle">${s.m * 2} m</text></svg>`
      };
    }
  },
  {
    id: "9-5",
    unitId: 9,
    levelNum: 5,
    mode: "step-sort",
    type: "陷阱進階・實際面積",
    type_en: "Scale Area Trap",
    title: "露營區實際面積陷阱",
    title_en: "Actual Area from Scale",
    story: "超級大陷阱！許多同學算地圖上的實際面積時，會忘記長跟寬都要放大！請排出正確算式順序。",
    story_en: "Classic trap! Don't multiply the map area by the scale once—order the correct steps to find actual area!",
    generate() {
      const scale = 4000;
      const lCm = 3;
      const wCm = 2;
      const lM = (lCm * scale) / 100;
      const wM = (wCm * scale) / 100;
      const area = lM * wM;
      return {
        question: `在比例尺 1 : ${scale} 的地圖上，長方形露營區長 ${lCm} cm、寬 ${wCm} cm。請排出計算「實際面積（平方公尺）」的正確步驟：`,
        question_en: `On a 1 : ${scale} map, a camp is ${lCm} cm × ${wCm} cm. Order the steps to find its actual area (m²):`,
        unorderedPrefixCount: 2,
        correctSteps: [
          `換算實際長：${lCm} × ${scale} = ${lCm * scale} cm = ${lM} m`,
          `換算實際寬：${wCm} × ${scale} = ${wCm * scale} cm = ${wM} m`,
          `實際長 × 實際寬：${lM} × ${wM} = ${area} m²`
        ],
        distractorSteps: [
          `圖上面積乘比例尺：(${lCm} × ${wCm}) × ${scale} = ${lCm * wCm * scale} m²`,
          `圖上面積乘 40：(${lCm} × ${wCm}) × 40 = ${lCm * wCm * 40} m²`
        ],
        hint: "長度要放大 4000 倍，所以「長」跟「寬」要分別先換成實際公尺，再相乘！",
        solution: `實際長 ${lM} m，實際寬 ${wM} m，實際面積 = ${lM} × ${wM} = ${area} m²。`,
        svg: `<svg viewBox="0 0 320 95" class="hint-svg"><rect x="45" y="25" width="60" height="40" fill="#ddd6fe" stroke="#7c3aed" stroke-width="2"/><text x="75" y="49" font-size="11" text-anchor="middle">${lCm}×${wCm}cm</text><text x="140" y="49" font-size="16" fill="#dc2626">➔</text><rect x="175" y="15" width="105" height="65" fill="#bbf7d0" stroke="#16a34a" stroke-width="2"/><text x="227" y="51" font-size="11" text-anchor="middle">${lM}m × ${wM}m</text></svg>`
      };
    }
  },
  {
    id: "9-6",
    unitId: 9,
    levelNum: 6,
    mode: "numeric",
    type: "魔王綜合・雙地圖轉換",
    type_en: "Boss Challenge",
    title: "雙比例尺長度換算",
    title_en: "Two-Map Conversion",
    story: "同一條木棧道在甲地圖與乙地圖上的長度不一樣！先算出木棧道「實際長度」，再換算到乙地圖上吧！",
    story_en: "Convert a trail's length from Map A to actual length, then find its length on Map B!",
    generate() {
      const combos = [
        { s1: 2500, cm1: 12, s2: 1500, ans: 20 },
        { s1: 2000, cm1: 15, s2: 3000, ans: 10 },
        { s1: 4000, cm1: 6, s2: 2000, ans: 12 },
        { s1: 5000, cm1: 8, s2: 2500, ans: 16 }
      ];
      const c = pick(combos);
      const actualCm = c.cm1 * c.s1;
      return {
        question: `在比例尺 1 : ${c.s1} 的甲圖上，一條木棧道長 ${c.cm1} cm。如果改畫在比例尺 1/${c.s2} 的乙圖上，這條木棧道會是多少公分？`,
        question_en: `A boardwalk is ${c.cm1} cm on Map A (scale 1 : ${c.s1}). How many cm is it on Map B (scale 1/${c.s2})?`,
        answer: c.ans,
        unit: "cm",
        unitOptions: ["cm", "m"],
        tolerance: 0.05,
        hint: `實際長度固定不變！① 先算實際長度 = ${c.cm1} × ${c.s1} = ${actualCm} cm；② 再除以乙圖比例尺分母 ${c.s2}！`,
        solution: `1. 實際長度 = ${c.cm1} × ${c.s1} = ${actualCm} cm\n2. 乙圖長度 = ${actualCm} ÷ ${c.s2} = ${c.ans} cm`,
        svg: `<svg viewBox="0 0 320 95" class="hint-svg"><text x="160" y="32" font-size="11" text-anchor="middle" fill="#6d28d9">甲圖 (${c.cm1}cm) × ${c.s1} = 實際長度 ${actualCm} cm</text><text x="160" y="60" font-size="11" text-anchor="middle" fill="#0369a1">實際長度 ${actualCm} cm ÷ ${c.s2} = 乙圖 ${c.ans} cm</text></svg>`
      };
    }
  }
];

/**
 * 依據關卡定義產生一個「當次作答題目實例」
 */
export function instantiateQuestion(qDef) {
  if (!qDef) return null;
  const generated = typeof qDef.generate === "function" ? qDef.generate() : {};
  const inst = {
    ...qDef,
    ...generated
  };

  // 選擇題每次動態洗牌選項順序，避免學生背誦固定選項位置 (A/B/C/D)
  if (inst.mode === "mcq" && Array.isArray(inst.options) && typeof inst.correctIndex === "number") {
    const indices = inst.options.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    inst.options = indices.map(i => inst.options[i]);
    if (Array.isArray(inst.options_en)) {
      inst.options_en = indices.map(i => inst.options_en[i]);
    }
    inst.correctIndex = indices.indexOf(inst.correctIndex);
  }

  return inst;
}

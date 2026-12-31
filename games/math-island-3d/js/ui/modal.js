/**
 * 3D 數學立體群島大冒險 - 五合一防猜互動測驗彈窗 (QuizModal)
 * 支援題型：
 *  1. mcq: 觀念診斷選擇題（相容期中物件格式與期末字串格式）
 *  2. numeric: 數值／分數＋單位填空題
 *  3. slider-calc: 互動式圓心角滑桿＋即時 SVG 扇形＋計算
 *  4. grid-draw: SVG 方格紙互動點擊連線繪圖（2 倍放大圖）
 *  5. step-sort: 解題步驟拼圖（含迷思干擾步驟）
 *  6. rank-sort: 速率換算大小排序
 * 並整合「💡 觀念提示與動態 SVG 鷹架」以及「每次作答歷程記錄回呼」
 */

import { sound } from "../audio.js";
import { i18n } from "../i18n.js";

function parseNumberOrFraction(raw) {
  const s = String(raw || "").trim();
  if (!s) return NaN;
  if (s.includes("/")) {
    const parts = s.split("/");
    if (parts.length === 2) {
      const a = parseFloat(parts[0]);
      const b = parseFloat(parts[1]);
      if (!Number.isNaN(a) && !Number.isNaN(b) && b !== 0) return a / b;
    }
    return NaN;
  }
  return parseFloat(s);
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export class QuizModal {
  constructor(container, onLevelCompleted, onAttemptLogged = null) {
    this.container = container;
    this.onLevelCompleted = onLevelCompleted;
    this.onAttemptLogged = onAttemptLogged;
    this.currentQuestion = null;
    this.selectedOptionIndex = -1;
    this.attempts = 0;
    this.usedHint = false;

    // 互動題型狀態
    this.selectedUnit = "";
    this.sliderValue = 90;
    this.gridPoints = [];
    this.stepSelected = [];
    this.stepPool = [];
    this.rankItems = [];

    this.renderContainer();
    this.bindEvents();
  }

  renderContainer() {
    this.container.innerHTML = `
      <div id="quizOverlay" class="quiz-overlay">
        <div class="quiz-modal-box toy-pop">
          <!-- 頂部標題列 -->
          <div class="quiz-header">
            <div class="quiz-badge-row">
              <span id="quizUnitBadge" class="quiz-pill pill-unit">單元</span>
              <span id="quizTypeBadge" class="quiz-pill pill-type">題型</span>
              <span id="quizStatusBadge" class="quiz-pill pill-status">狀態</span>
            </div>
            <button id="btnQuizClose" class="quiz-close-btn" title="關閉視窗 (Esc)">✕</button>
          </div>

          <!-- 主體內容區 (可滾動) -->
          <div class="quiz-body" id="quizScrollBody">
            <h2 id="quizTitle" class="quiz-title">關卡名稱</h2>

            <!-- RPG 劇情情境引導 -->
            <div id="quizStoryBox" class="quiz-story-box">
              <span class="story-icon">📜</span>
              <p id="quizStoryText" class="story-text"></p>
            </div>

            <!-- 核心數學題目 -->
            <div class="quiz-question-box">
              <div class="q-header-row">
                <span class="q-label">【試煉題目】</span>
                <button id="btnQuizHint" class="quiz-hint-btn" type="button">💡 觀念提示</button>
              </div>
              <p id="quizQuestionText" class="question-text"></p>
              <div id="quizHintBox" class="quiz-hint-box" style="display: none;"></div>
            </div>

            <!-- 互動答題區（依 mode 動態渲染） -->
            <div id="quizInteractiveArea"></div>

            <!-- 作答結果反饋區 -->
            <div id="quizFeedbackBox" class="quiz-feedback-box" style="display: none;"></div>
          </div>

          <!-- 底部操作列 -->
          <div class="quiz-footer">
            <button id="btnQuizSubmit" class="quiz-btn-primary" disabled>
              ⚡ 提交驗證解答
            </button>
          </div>
        </div>
      </div>
    `;
  }

  bindEvents() {
    document.getElementById("btnQuizClose").addEventListener("click", () => {
      sound.playClick();
      this.close();
    });

    document.getElementById("quizOverlay").addEventListener("click", e => {
      if (e.target.id === "quizOverlay") {
        sound.playClick();
        this.close();
      }
    });

    window.addEventListener("keydown", e => {
      if (e.key === "Escape" && this.isOpen()) {
        this.close();
      }
    });

    document.getElementById("btnQuizHint").addEventListener("click", () => {
      this.toggleHint();
    });
  }

  toggleHint() {
    const hintBox = document.getElementById("quizHintBox");
    if (!hintBox || !this.currentQuestion) return;
    sound.playClick();
    if (hintBox.style.display === "none") {
      this.usedHint = true;
      const hintText = this.currentQuestion.hint || "仔細觀察題目給的條件與單位喔！";
      const svgHtml = this.currentQuestion.svg || "";
      hintBox.innerHTML = `
        <div class="hint-text">💡 <strong>解題提示：</strong>${hintText}</div>
        ${svgHtml ? `<div class="hint-svg-wrap">${svgHtml}</div>` : ""}
      `;
      hintBox.style.display = "block";
    } else {
      hintBox.style.display = "none";
    }
  }

  open(question, currentStars = 0) {
    this.currentQuestion = question;
    this.selectedOptionIndex = -1;
    this.attempts = 0;
    this.usedHint = false;
    this.selectedUnit = "";
    this.gridPoints = [];
    this.stepSelected = [];

    const lang = i18n.getLang();
    const unitText = lang === "en"
      ? `${question.unitId}-0${question.levelNum} | Unit 0${question.unitId}`
      : `${question.unitId}-0${question.levelNum} | 第 0${question.unitId} 單元`;
    const typeText = lang === "en" ? (question.type_en || question.type) : question.type;
    const titleText = lang === "en" ? (question.title_en || question.title) : question.title;
    const storyText = lang === "en" ? (question.story_en || question.story) : question.story;
    const questionText = lang === "en" ? (question.question_en || question.question) : question.question;

    document.getElementById("quizUnitBadge").innerText = unitText;
    document.getElementById("quizTypeBadge").innerText = typeText;
    document.getElementById("quizTitle").innerText = titleText;
    document.getElementById("quizStoryText").innerText = storyText;
    document.getElementById("quizQuestionText").innerText = questionText;

    const qLabel = document.querySelector(".quiz-question-box .q-label");
    if (qLabel) qLabel.innerText = i18n.t("qLabel");

    const hintBtn = document.getElementById("btnQuizHint");
    const hintBox = document.getElementById("quizHintBox");
    if (hintBox) hintBox.style.display = "none";
    if (hintBtn) {
      hintBtn.style.display = (question.hint || question.svg) ? "inline-flex" : "none";
    }

    const statusBadge = document.getElementById("quizStatusBadge");
    if (statusBadge) {
      if (currentStars > 0) {
        statusBadge.innerText = i18n.t("statusCleared", { s: currentStars });
        statusBadge.className = "quiz-pill pill-status cleared";
      } else {
        statusBadge.innerText = i18n.t("statusNew");
        statusBadge.className = "quiz-pill pill-status new";
      }
    }

    const feedbackBox = document.getElementById("quizFeedbackBox");
    feedbackBox.style.display = "none";
    feedbackBox.className = "quiz-feedback-box";

    const submitBtn = document.getElementById("btnQuizSubmit");
    submitBtn.disabled = true;
    submitBtn.className = "quiz-btn-primary";
    submitBtn.innerText = i18n.t("submitBtn");
    submitBtn.onclick = () => this.submitAnswer();

    this.renderInteractiveMode();

    const scrollBody = document.getElementById("quizScrollBody");
    if (scrollBody) scrollBody.scrollTop = 0;

    const overlay = document.getElementById("quizOverlay");
    overlay.classList.add("active");
    sound.playClick();
  }

  renderInteractiveMode() {
    const area = document.getElementById("quizInteractiveArea");
    const mode = this.currentQuestion.mode || "mcq";

    if (mode === "numeric") {
      this.renderNumericMode(area);
    } else if (mode === "slider-calc") {
      this.renderSliderCalcMode(area);
    } else if (mode === "grid-draw") {
      this.renderGridDrawMode(area);
    } else if (mode === "step-sort") {
      this.renderStepSortMode(area);
    } else if (mode === "rank-sort") {
      this.renderRankSortMode(area);
    } else {
      this.renderMcqMode(area);
    }
  }

  // ==========================================
  // 1. 選擇題 (相容期中物件選項 & 期末字串選項)
  // ==========================================
  renderMcqMode(area) {
    const letters = ["A", "B", "C", "D"];
    const lang = i18n.getLang();
    const opts = lang === "en" && this.currentQuestion.options_en
      ? this.currentQuestion.options_en
      : this.currentQuestion.options;

    area.innerHTML = `<div id="quizOptionsList" class="quiz-options-grid">
      ${opts.map((opt, idx) => {
        const optText = typeof opt === "string"
          ? opt
          : (lang === "en" ? (opt.text_en || opt.text) : opt.text);
        return `
          <div class="option-card" data-idx="${idx}">
            <span class="opt-letter">${letters[idx]}</span>
            <div class="opt-text">${optText}</div>
          </div>
        `;
      }).join("")}
    </div>`;

    area.querySelectorAll(".option-card").forEach(card => {
      card.addEventListener("click", () => {
        sound.playSelect();
        const idx = parseInt(card.getAttribute("data-idx"), 10);
        this.selectedOptionIndex = idx;
        area.querySelectorAll(".option-card").forEach((c, i) => {
          c.classList.toggle("selected", i === idx);
          c.classList.remove("correct", "wrong");
          const oldTag = c.querySelector(".opt-status-tag");
          if (oldTag) oldTag.remove();
        });
        const submitBtn = document.getElementById("btnQuizSubmit");
        submitBtn.disabled = false;
        submitBtn.innerText = i18n.t("submitBtn");
        submitBtn.className = "quiz-btn-primary";
        submitBtn.onclick = () => this.submitAnswer();
      });
    });
  }

  // ==========================================
  // 2. 數值與單位填空題
  // ==========================================
  renderNumericMode(area) {
    const units = this.currentQuestion.unitOptions || [this.currentQuestion.unit || ""];
    this.selectedUnit = units.length === 1 ? units[0] : "";

    area.innerHTML = `
      <div class="numeric-input-panel">
        <div class="numeric-row">
          <label class="numeric-lbl">✏️ 輸入答案數值（可填整數、小數或分數如 3/4）：</label>
          <input id="numericAnswerInput" type="text" inputmode="decimal" class="numeric-textbox" placeholder="請輸入計算結果..." autocomplete="off" />
        </div>
        ${units.length > 0 && units[0] !== "" ? `
          <div class="unit-row">
            <span class="numeric-lbl">📏 選擇正確單位：</span>
            <div class="unit-pills" id="unitPills">
              ${units.map(u => `
                <button type="button" class="unit-pill-btn ${this.selectedUnit === u ? "active" : ""}" data-unit="${u}">${u}</button>
              `).join("")}
            </div>
          </div>
        ` : ""}
      </div>
    `;

    const input = document.getElementById("numericAnswerInput");
    const checkReady = () => {
      const hasVal = input.value.trim().length > 0;
      const hasUnit = units.length === 0 || units[0] === "" || this.selectedUnit !== "";
      document.getElementById("btnQuizSubmit").disabled = !(hasVal && hasUnit);
    };

    input.addEventListener("input", checkReady);
    input.addEventListener("keydown", e => {
      if (e.key === "Enter" && !document.getElementById("btnQuizSubmit").disabled) {
        this.submitAnswer();
      }
    });

    area.querySelectorAll(".unit-pill-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        sound.playSelect();
        this.selectedUnit = btn.getAttribute("data-unit");
        area.querySelectorAll(".unit-pill-btn").forEach(b => b.classList.toggle("active", b === btn));
        checkReady();
      });
    });
  }

  // ==========================================
  // 3. 互動式圓心角滑桿 + 數值計算
  // ==========================================
  renderSliderCalcMode(area) {
    const q = this.currentQuestion;
    this.sliderValue = q.sliderMin || 60;
    const units = q.unitOptions || [q.unit || "cm"];
    this.selectedUnit = units.length === 1 ? units[0] : "";

    area.innerHTML = `
      <div class="slider-calc-panel">
        <div class="slider-svg-stage">
          <svg id="sectorLiveSvg" viewBox="0 0 220 220" class="sector-live-svg"></svg>
          <div class="slider-readout">
            <span>${q.sliderLabel || "圓心角"}：</span>
            <strong id="sliderAngleValue">${this.sliderValue}°</strong>
          </div>
        </div>
        <div class="slider-control-row">
          <span>${q.sliderMin}°</span>
          <input id="sectorAngleSlider" type="range" min="${q.sliderMin}" max="${q.sliderMax}" step="${q.sliderStep}" value="${this.sliderValue}" class="sector-range" />
          <span>${q.sliderMax}°</span>
        </div>
        <div class="numeric-input-panel" style="margin-top: 12px;">
          <div class="numeric-row">
            <label class="numeric-lbl">✏️ 調整好圓心角後，請輸入計算結果：</label>
            <input id="numericAnswerInput" type="text" inputmode="decimal" class="numeric-textbox" placeholder="輸入數值..." autocomplete="off" />
          </div>
          <div class="unit-row">
            <span class="numeric-lbl">📏 選擇單位：</span>
            <div class="unit-pills">
              ${units.map(u => `
                <button type="button" class="unit-pill-btn ${this.selectedUnit === u ? "active" : ""}" data-unit="${u}">${u}</button>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
    `;

    this.drawSectorLiveSvg(this.sliderValue);

    const slider = document.getElementById("sectorAngleSlider");
    const input = document.getElementById("numericAnswerInput");
    const checkReady = () => {
      const hasVal = input.value.trim().length > 0;
      const hasUnit = this.selectedUnit !== "";
      document.getElementById("btnQuizSubmit").disabled = !(hasVal && hasUnit);
    };

    slider.addEventListener("input", () => {
      this.sliderValue = parseInt(slider.value, 10);
      document.getElementById("sliderAngleValue").innerText = `${this.sliderValue}°`;
      this.drawSectorLiveSvg(this.sliderValue);
    });
    input.addEventListener("input", checkReady);

    area.querySelectorAll(".unit-pill-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        sound.playSelect();
        this.selectedUnit = btn.getAttribute("data-unit");
        area.querySelectorAll(".unit-pill-btn").forEach(b => b.classList.toggle("active", b === btn));
        checkReady();
      });
    });
  }

  drawSectorLiveSvg(angleDeg) {
    const svg = document.getElementById("sectorLiveSvg");
    if (!svg) return;
    const cx = 110, cy = 110, r = 82;
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    const x2 = cx + r * Math.cos(rad);
    const y2 = cy + r * Math.sin(rad);
    const largeArc = angleDeg > 180 ? 1 : 0;

    svg.innerHTML = `
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5 4" />
      <path d="M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z"
            fill="#fde047" stroke="#d97706" stroke-width="3" />
      <circle cx="${cx}" cy="${cy}" r="4" fill="#b45309" />
    `;
  }

  // ==========================================
  // 4. SVG 方格紙互動點擊繪圖 (2 倍放大圖)
  // ==========================================
  renderGridDrawMode(area) {
    const cfg = this.currentQuestion.gridConfig;
    this.gridPoints = [];
    const cell = 30;
    const pad = 20;
    const width = cfg.cols * cell + pad * 2;
    const height = cfg.rows * cell + pad * 2;

    const toPx = ([gx, gy]) => [pad + gx * cell, pad + gy * cell];
    const origPtsStr = cfg.orig.map(p => toPx(p).join(",")).join(" ");
    const [ax, ay] = toPx(cfg.anchor);

    let gridLines = "";
    for (let c = 0; c <= cfg.cols; c++) {
      const x = pad + c * cell;
      gridLines += `<line x1="${x}" y1="${pad}" x2="${x}" y2="${height - pad}" stroke="${c === 5 ? "#94a3b8" : "#e2e8f0"}" stroke-width="${c === 5 ? 2 : 1}" />`;
    }
    for (let r = 0; r <= cfg.rows; r++) {
      const y = pad + r * cell;
      gridLines += `<line x1="${pad}" y1="${y}" x2="${width - pad}" y2="${y}" stroke="#e2e8f0" stroke-width="1" />`;
    }

    let hitDots = "";
    for (let c = 5; c <= cfg.cols; c++) {
      for (let r = 0; r <= cfg.rows; r++) {
        const [px, py] = toPx([c, r]);
        hitDots += `<circle class="grid-hit-dot" data-gx="${c}" data-gy="${r}" cx="${px}" cy="${py}" r="8" fill="transparent" />`;
      }
    }

    area.innerHTML = `
      <div class="grid-draw-panel">
        <div class="grid-toolbar">
          <span id="gridPointCounter" class="grid-counter">已選頂點：0 / ${cfg.expected.length}（請先點紅點 A' 作為第 1 點）</span>
          <div class="grid-btns">
            <button type="button" id="btnGridUndo" class="grid-tool-btn">↩ 退回一點</button>
            <button type="button" id="btnGridClear" class="grid-tool-btn">🗑️ 清空重畫</button>
          </div>
        </div>
        <div class="grid-svg-scroll">
          <svg id="gridDrawSvg" viewBox="0 0 ${width} ${height}" class="grid-draw-svg">
            ${gridLines}
            <!-- 左側原圖 -->
            <polygon points="${origPtsStr}" fill="rgba(56, 189, 248, 0.35)" stroke="#0284c7" stroke-width="2.5" />
            <circle cx="${toPx(cfg.orig[0])[0]}" cy="${toPx(cfg.orig[0])[1]}" r="5" fill="#0284c7" />
            <text x="${toPx(cfg.orig[0])[0] - 12}" y="${toPx(cfg.orig[0])[1] - 6}" font-size="13" font-weight="bold" fill="#0369a1">A</text>

            <!-- 學生作圖預覽層 -->
            <g id="studentGridLayer"></g>

            <!-- 對應起點 A' -->
            <circle cx="${ax}" cy="${ay}" r="6" fill="#ef4444" />
            <text x="${ax - 14}" y="${ay - 8}" font-size="13" font-weight="bold" fill="#dc2626">A'</text>

            <!-- 右側格點感應圓 -->
            ${hitDots}
          </svg>
        </div>
      </div>
    `;

    const updateGridDrawing = () => {
      const layer = document.getElementById("studentGridLayer");
      const counter = document.getElementById("gridPointCounter");
      const pxPts = this.gridPoints.map(p => toPx(p));
      let html = "";
      if (pxPts.length >= 2) {
        const lineStr = pxPts.map(p => p.join(",")).join(" ");
        if (pxPts.length === cfg.expected.length) {
          html += `<polygon points="${lineStr}" fill="rgba(74, 222, 128, 0.35)" stroke="#16a34a" stroke-width="3" />`;
        } else {
          html += `<polyline points="${lineStr}" fill="none" stroke="#16a34a" stroke-width="3" />`;
        }
      }
      pxPts.forEach(([x, y], i) => {
        html += `<circle cx="${x}" cy="${y}" r="5.5" fill="#16a34a" stroke="#fff" stroke-width="1.5" />`;
        html += `<text x="${x + 7}" y="${y - 6}" font-size="11" font-weight="bold" fill="#15803d">${i + 1}</text>`;
      });
      layer.innerHTML = html;
      counter.innerText = `已選頂點：${this.gridPoints.length} / ${cfg.expected.length}`;
      document.getElementById("btnQuizSubmit").disabled = this.gridPoints.length !== cfg.expected.length;
    };

    area.querySelectorAll(".grid-hit-dot").forEach(dot => {
      dot.addEventListener("click", () => {
        if (this.gridPoints.length >= cfg.expected.length) return;
        sound.playSelect();
        const gx = parseInt(dot.getAttribute("data-gx"), 10);
        const gy = parseInt(dot.getAttribute("data-gy"), 10);
        this.gridPoints.push([gx, gy]);
        updateGridDrawing();
      });
    });

    document.getElementById("btnGridUndo").addEventListener("click", () => {
      if (this.gridPoints.length > 0) {
        sound.playClick();
        this.gridPoints.pop();
        updateGridDrawing();
      }
    });

    document.getElementById("btnGridClear").addEventListener("click", () => {
      sound.playClick();
      this.gridPoints = [];
      updateGridDrawing();
    });
  }

  // ==========================================
  // 5. 解題步驟拼圖 (含迷思干擾步驟)
  // ==========================================
  renderStepSortMode(area) {
    const q = this.currentQuestion;
    const all = [
      ...q.correctSteps.map((text, idx) => ({ id: `c_${idx}`, text, correctOrder: idx })),
      ...(q.distractorSteps || []).map((text, idx) => ({ id: `d_${idx}`, text, correctOrder: -1 }))
    ];
    this.stepPool = shuffleArray(all);
    this.stepSelected = [];

    const render = () => {
      area.innerHTML = `
        <div class="step-sort-panel">
          <div class="step-zone">
            <div class="step-zone-title">📌 已排入的解題步驟（共需 ${q.correctSteps.length} 步，點擊可退回）：</div>
            <div class="step-drop-list">
              ${this.stepSelected.length === 0
                ? `<div class="step-placeholder">請從下方點選正確的算式步驟，依順序排到這裡</div>`
                : this.stepSelected.map((item, idx) => `
                  <button type="button" class="step-card chosen" data-id="${item.id}">
                    <span class="step-num">${idx + 1}</span>
                    <span>${item.text}</span>
                  </button>
                `).join("")}
            </div>
          </div>
          <div class="step-zone" style="margin-top: 12px;">
            <div class="step-zone-title">🧩 候選算式卡片（含錯誤迷思干擾項，請小心挑選）：</div>
            <div class="step-pool-list">
              ${this.stepPool.map(item => `
                <button type="button" class="step-card pool" data-id="${item.id}">${item.text}</button>
              `).join("")}
            </div>
          </div>
        </div>
      `;

      area.querySelectorAll(".step-card.pool").forEach(btn => {
        btn.addEventListener("click", () => {
          sound.playSelect();
          const id = btn.getAttribute("data-id");
          const idx = this.stepPool.findIndex(x => x.id === id);
          if (idx >= 0) {
            this.stepSelected.push(this.stepPool.splice(idx, 1)[0]);
            render();
          }
        });
      });

      area.querySelectorAll(".step-card.chosen").forEach(btn => {
        btn.addEventListener("click", () => {
          sound.playClick();
          const id = btn.getAttribute("data-id");
          const idx = this.stepSelected.findIndex(x => x.id === id);
          if (idx >= 0) {
            this.stepPool.push(this.stepSelected.splice(idx, 1)[0]);
            render();
          }
        });
      });

      document.getElementById("btnQuizSubmit").disabled = this.stepSelected.length !== q.correctSteps.length;
    };
    render();
  }

  // ==========================================
  // 6. 速率大小比較排序
  // ==========================================
  renderRankSortMode(area) {
    this.rankItems = shuffleArray(this.currentQuestion.items);
    const render = () => {
      area.innerHTML = `
        <div class="rank-sort-panel">
          <div class="step-zone-title">🏆 請使用上下按鈕調整順序（第 1 名最快 ➔ 第 ${this.rankItems.length} 名最慢）：</div>
          <div class="rank-list">
            ${this.rankItems.map((item, idx) => `
              <div class="rank-card">
                <span class="rank-badge">第 ${idx + 1} 名</span>
                <span class="rank-label">${item.label}</span>
                <div class="rank-arrows">
                  <button type="button" class="rank-move-btn" data-idx="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""}>▲</button>
                  <button type="button" class="rank-move-btn" data-idx="${idx}" data-dir="1" ${idx === this.rankItems.length - 1 ? "disabled" : ""}>▼</button>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
      area.querySelectorAll(".rank-move-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          sound.playSelect();
          const idx = parseInt(btn.getAttribute("data-idx"), 10);
          const dir = parseInt(btn.getAttribute("data-dir"), 10);
          const target = idx + dir;
          if (target >= 0 && target < this.rankItems.length) {
            [this.rankItems[idx], this.rankItems[target]] = [this.rankItems[target], this.rankItems[idx]];
            render();
          }
        });
      });
      document.getElementById("btnQuizSubmit").disabled = false;
    };
    render();
  }

  // ==========================================
  // 統一驗證引擎
  // ==========================================
  evaluateSubmission() {
    const q = this.currentQuestion;
    const mode = q.mode || "mcq";
    const lang = i18n.getLang();

    if (mode === "mcq") {
      if (this.selectedOptionIndex < 0) return null;
      const opt = q.options[this.selectedOptionIndex];
      if (typeof opt === "string") {
        const isCorrect = this.selectedOptionIndex === q.correctIndex;
        return {
          isCorrect,
          studentAnswer: opt,
          reason: isCorrect ? "觀念完全正確！" : (q.misconception || "再檢查一下定義與公式喔！")
        };
      } else {
        return {
          isCorrect: Boolean(opt.isCorrect),
          studentAnswer: lang === "en" ? (opt.text_en || opt.text) : opt.text,
          reason: lang === "en" ? (opt.reason_en || opt.reason) : opt.reason
        };
      }
    }

    if (mode === "numeric") {
      const raw = document.getElementById("numericAnswerInput").value.trim();
      const val = parseNumberOrFraction(raw);
      const tol = q.tolerance !== undefined ? q.tolerance : 0.05;
      const unitOk = !q.unit || this.selectedUnit === q.unit;
      const numOk = !Number.isNaN(val) && Math.abs(val - q.answer) <= tol;
      let reason = "計算完全正確，單位也正確無誤！";
      if (!numOk && !unitOk) reason = "數值與單位都有誤，請再算一次並確認題目要求的單位。";
      else if (!numOk) reason = `數值計算有誤（你填的是 ${raw}），請展開提示檢視步驟！`;
      else if (!unitOk) reason = `數值算對了，但單位選成「${this.selectedUnit}」，請檢查題目問的是長度還是面積喔！`;
      return {
        isCorrect: numOk && unitOk,
        studentAnswer: `${raw} ${this.selectedUnit}`.trim(),
        reason
      };
    }

    if (mode === "slider-calc") {
      const raw = document.getElementById("numericAnswerInput").value.trim();
      const val = parseNumberOrFraction(raw);
      const tol = q.tolerance !== undefined ? q.tolerance : 0.1;
      const angleOk = this.sliderValue === q.targetAngle;
      const unitOk = !q.unit || this.selectedUnit === q.unit;
      const numOk = !Number.isNaN(val) && Math.abs(val - q.answer) <= tol;
      let reason = "圓心角滑桿、計算數值與單位全部精準命中！";
      if (!angleOk) reason = `你的滑桿停在 ${this.sliderValue}°，題目要求的是 ${q.targetAngle}° 喔！`;
      else if (!numOk || !unitOk) reason = "圓心角位置正確！但計算數值或單位有誤，請再驗算一次。";
      return {
        isCorrect: angleOk && numOk && unitOk,
        studentAnswer: `${this.sliderValue}° / ${raw} ${this.selectedUnit}`,
        reason
      };
    }

    if (mode === "grid-draw") {
      const exp = q.gridConfig.expected;
      const expRev = [...exp].reverse();
      const samePoint = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
      const matchesCyclic = target => {
        if (this.gridPoints.length !== target.length) return false;
        for (let offset = 0; offset < target.length; offset++) {
          const ok = target.every((pt, i) => samePoint(pt, this.gridPoints[(i + offset) % target.length]));
          if (ok) return true;
        }
        return false;
      };
      const isCorrect = matchesCyclic(exp) || matchesCyclic(expRev);
      return {
        isCorrect,
        studentAnswer: JSON.stringify(this.gridPoints),
        reason: isCorrect
          ? "方格放大圖頂點座標與邊長比例 100% 精準！"
          : "畫出來的圖形邊長比例或位置不對，請檢查原圖各邊格數是否都乘以 2！"
      };
    }

    if (mode === "step-sort") {
      const prefixN = q.unorderedPrefixCount || 0;
      const isCorrect = this.stepSelected.length === q.correctSteps.length &&
        this.stepSelected.every((item, idx) => {
          if (item.correctOrder < 0) return false;
          if (idx < prefixN) return item.correctOrder < prefixN;
          return item.correctOrder === idx;
        });
      const hasDistractor = this.stepSelected.some(item => item.correctOrder === -1);
      return {
        isCorrect,
        studentAnswer: this.stepSelected.map(s => s.text).join(" -> "),
        reason: isCorrect
          ? "解題步驟邏輯完全正確，成功避開迷思陷阱！"
          : (hasDistractor ? "你選到了錯誤的迷思干擾算式，請再檢查一次步驟！" : "步驟卡片都選對了，但前後順序不對喔！")
      };
    }

    if (mode === "rank-sort") {
      const isCorrect = this.rankItems.every((item, i) => i === 0 || this.rankItems[i - 1].val >= item.val);
      return {
        isCorrect,
        studentAnswer: this.rankItems.map(x => x.id).join(">"),
        reason: isCorrect
          ? "速率單位換算與快慢排序完全正確！"
          : "排序有誤！請把時速、分速全部換算成「秒速」再比比看。"
      };
    }

    return null;
  }

  submitAnswer() {
    if (!this.currentQuestion) return;
    const result = this.evaluateSubmission();
    if (!result) return;

    this.attempts++;
    const feedbackBox = document.getElementById("quizFeedbackBox");
    const submitBtn = document.getElementById("btnQuizSubmit");
    const lang = i18n.getLang();
    const solutionText = lang === "en" ? (this.currentQuestion.solution_en || this.currentQuestion.solution) : this.currentQuestion.solution;

    // 記錄每一次作答明細給進度與教師戰情室
    if (this.onAttemptLogged) {
      this.onAttemptLogged({
        questionId: this.currentQuestion.id,
        unitId: this.currentQuestion.unitId,
        mode: this.currentQuestion.mode || "mcq",
        title: this.currentQuestion.title,
        questionSummary: (this.currentQuestion.question || "").slice(0, 60),
        studentAnswer: result.studentAnswer,
        isCorrect: result.isCorrect,
        usedHint: this.usedHint,
        attemptNum: this.attempts,
        timestamp: new Date().toISOString()
      });
    }

    if (result.isCorrect) {
      sound.playCorrect();
      this.playResultAnimation(true, result.isCorrect);
      if ((this.currentQuestion.mode || "mcq") === "mcq") {
        const selectedCard = document.querySelector(`.option-card[data-idx="${this.selectedOptionIndex}"]`);
        if (selectedCard) {
          selectedCard.classList.remove("selected", "wrong");
          selectedCard.classList.add("correct");
        }
      }

      let stars = 3;
      if (this.attempts === 2 || this.usedHint) stars = 2;
      if (this.attempts >= 3) stars = 1;
      const starStr = "⭐".repeat(stars);

      const statusBadge = document.getElementById("quizStatusBadge");
      if (statusBadge) {
        statusBadge.innerText = i18n.t("statusAnsweredCorrect", { s: stars });
        statusBadge.className = "quiz-pill pill-status cleared";
      }

      feedbackBox.className = "quiz-feedback-box success toy-pop";
      feedbackBox.innerHTML = `
        <div class="feedback-hero-banner">
          <div class="hero-top-row">
            <span class="hero-icon">🎉</span>
            <div class="hero-title-group">
              <h2 class="hero-main-title">${i18n.t("correctBanner")}</h2>
              <div class="hero-stars-pill">${starStr}</div>
            </div>
          </div>
          <p class="hero-reason">✓ ${result.reason}</p>
        </div>

        <div class="solution-card">
          <div class="solution-card-header">
            <span class="solution-badge-icon">📝</span>
            <h3 class="solution-card-title">${i18n.t("solutionTitle")}</h3>
          </div>
          <div class="solution-card-body">
            <pre class="solution-steps-text">${solutionText}</pre>
            ${this.currentQuestion.svg ? `<div class="hint-svg-wrap" style="margin-top:10px;">${this.currentQuestion.svg}</div>` : ""}
          </div>
        </div>
      `;
      feedbackBox.style.display = "block";
      setTimeout(() => feedbackBox.scrollIntoView({ behavior: "smooth", block: "start" }), 80);

      submitBtn.disabled = false;
      submitBtn.innerText = i18n.t("submitNext");
      submitBtn.className = "quiz-btn-primary success-btn";
      submitBtn.onclick = () => {
        this.close();
        if (this.onLevelCompleted) {
          this.onLevelCompleted(this.currentQuestion.id, stars);
        }
      };
    } else {
      sound.playWrong();
      this.playResultAnimation(false);
      if ((this.currentQuestion.mode || "mcq") === "mcq") {
        const selectedCard = document.querySelector(`.option-card[data-idx="${this.selectedOptionIndex}"]`);
        if (selectedCard) {
          selectedCard.classList.remove("selected", "correct");
          selectedCard.classList.add("wrong");
        }
        submitBtn.disabled = true;
      }

      feedbackBox.className = "quiz-feedback-box error toy-pop";
      feedbackBox.innerHTML = `
        <div class="feedback-header">
          <span class="feedback-icon">❌</span>
          <div class="feedback-title">
            <h3 style="color: #b91c1c; font-size: 1.25rem;">${i18n.t("wrongTitle")}</h3>
            <span class="feedback-sub" style="color: #991b1b; font-size: 1.0rem; font-weight: 700;">${result.reason}</span>
          </div>
        </div>
        <p class="error-tip">💡 可點擊題目右上角「💡 觀念提示」查看圖解鷹架後再試一次！</p>
      `;
      feedbackBox.style.display = "block";
      setTimeout(() => feedbackBox.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);
      submitBtn.innerText = "🔄 修改答案再驗證";
    }
  }

  playResultAnimation(isWin) {
    const box = document.querySelector(".quiz-modal-box");
    if (box) {
      box.classList.remove("anim-shake", "anim-success");
      void box.offsetWidth; // 強制重繪以重複觸發動畫
      box.classList.add(isWin ? "anim-success" : "anim-shake");
    }

    // 浮動遊戲感徽章 (+⭐ / 再試一次)
    const oldBadge = document.querySelector(".quiz-float-badge");
    if (oldBadge) oldBadge.remove();
    const badge = document.createElement("div");
    badge.className = `quiz-float-badge ${isWin ? "win" : "oops"}`;
    badge.innerText = isWin ? "🌟 過關成功！+⭐" : "💥 差一點點！再想一想";
    document.body.appendChild(badge);
    setTimeout(() => badge.remove(), 1300);

    // 答對時噴發彩色禮花與星星粒子
    if (isWin) {
      const canvas = document.createElement("canvas");
      canvas.className = "quiz-fx-canvas";
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      document.body.appendChild(canvas);
      const ctx = canvas.getContext("2d");
      const colors = ["#fbbf24", "#22c55e", "#38bdf8", "#f43f5e", "#a855f7", "#fde047"];
      const particles = Array.from({ length: 48 }, () => {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 9;
        return {
          x: canvas.width / 2,
          y: canvas.height * 0.45,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 4,
          size: 6 + Math.random() * 7,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.25,
          life: 1
        };
      });

      const tick = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let alive = false;
        particles.forEach(p => {
          if (p.life <= 0) return;
          alive = true;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.28; // 重力
          p.rot += p.vRot;
          p.life -= 0.018;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        });
        if (alive) {
          requestAnimationFrame(tick);
        } else {
          canvas.remove();
        }
      };
      requestAnimationFrame(tick);
    }
  }

  close() {
    const overlay = document.getElementById("quizOverlay");
    if (overlay) overlay.classList.remove("active");
  }

  isOpen() {
    const overlay = document.getElementById("quizOverlay");
    return overlay && overlay.classList.contains("active");
  }
}

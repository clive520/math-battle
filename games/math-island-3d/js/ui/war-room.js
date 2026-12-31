/**
 * 教師戰情室（Google 試算表後端版）：
 * 1. 支援貼上 Google 試算表 Apps Script 網頁應用程式網址 + 教師密碼登入（預設 math2026）
 * 2. 教師開設班級與建立學生座號名冊（無姓名個資）
 * 3. 投影查看全班各島征服進度、錯題熱區排行（點擊可直接投影觀念 SVG 圖解）
 * 4. 檢視單一學生（座號）逐題作答情況，並匯出全班平時成績總表 CSV
 */

import { sheetsService } from "../sheets-service.js";
import { sound } from "../audio.js";

export class TeacherWarRoom {
  constructor(container, onRosterUpdated = null) {
    this.container = container;
    this.onRosterUpdated = onRosterUpdated;
    this.season = "final";
    this.questionsData = [];
    this.islandsMeta = [];
    this.roster = [];
    this.records = [];
    this.classFilter = "ALL";
    this.demoMode = false;
    this.selectedStudentKey = null;
  }

  async open(season, questionsData, islandsMeta) {
    this.season = season;
    this.questionsData = questionsData;
    this.islandsMeta = islandsMeta;
    this.demoMode = false;
    this.selectedStudentKey = null;

    await sheetsService.init();
    await this.refreshData();
    this.render();

    const overlay = document.getElementById("warRoomOverlay");
    if (overlay) overlay.classList.add("active");
  }

  async refreshData() {
    this.roster = await sheetsService.fetchRoster(this.season);
    if (sheetsService.isTeacherLoggedIn() && !this.demoMode) {
      try {
        this.records = await sheetsService.fetchAllStudentRecords(this.season, this.classFilter);
      } catch (e) {
        this.records = [];
      }
    }
  }

  loadDemoData() {
    this.demoMode = true;
    const demoSeats = [1, 2, 3, 4, 5, 6, 7, 8];
    this.records = demoSeats.map(seat => {
      const levelStars = {};
      const attemptLogs = [];
      this.questionsData.forEach((q, idx) => {
        const failTrap = (q.id === "6-6" || q.id === "7-6" || q.id === "9-5") && seat % 2 === 1;
        const cleared = seat <= 6 || idx < 14;
        if (cleared) {
          levelStars[q.id] = failTrap ? 1 : (seat % 3 === 0 ? 2 : 3);
          if (failTrap) {
            attemptLogs.push({ questionId: q.id, title: q.title, studentAnswer: "迷思算式", isCorrect: false, usedHint: true, attemptNum: 1, timestamp: new Date().toISOString() });
          }
          attemptLogs.push({ questionId: q.id, title: q.title, studentAnswer: "正解", isCorrect: true, usedHint: failTrap, attemptNum: failTrap ? 3 : 1, timestamp: new Date().toISOString() });
        }
      });
      const clearedCount = Object.keys(levelStars).length;
      const totalScore = Math.round((Object.values(levelStars).reduce((s, st) => s + (st === 3 ? 1 : st === 2 ? 0.8 : 0.6), 0) / this.questionsData.length) * 1000) / 10;
      return {
        classId: "601",
        seatNumber: seat,
        levelStars,
        totalScore,
        clearedCount,
        attemptLogs
      };
    });
  }

  render() {
    let overlay = document.getElementById("warRoomOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "warRoomOverlay";
      overlay.className = "app-modal-overlay";
      this.container.appendChild(overlay);
    }

    const needLogin = !sheetsService.isTeacherLoggedIn() && !this.demoMode;

    overlay.innerHTML = `
      <div class="app-modal-box warroom-box toy-pop">
        <div class="app-modal-header" style="background:linear-gradient(135deg,#065f46 0%,#0f766e 100%);">
          <h2>🏫 教師戰情室・Google 試算表成績與錯題熱區看板</h2>
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:0.82rem;color:#a7f3d0;">${sheetsService.enabled ? "🟢 已連線 Google 試算表" : "🟡 本機離線模式"}</span>
            ${sheetsService.isTeacherLoggedIn() ? `<button type="button" id="btnTeacherLogout" class="btn-action-sm red">登出</button>` : ""}
            <button type="button" id="btnCloseWarRoom" class="quiz-close-btn">✕</button>
          </div>
        </div>

        <div class="app-modal-body">
          ${needLogin ? this.renderLoginGate() : this.renderDashboard()}
        </div>
      </div>
    `;

    this.bindEvents();
  }

  renderLoginGate() {
    const savedUrl = sheetsService.getGasUrl();
    return `
      <div style="max-width:600px;margin:10px auto;padding:10px;">
        <div style="text-align:center;margin-bottom:18px;">
          <div style="font-size:2.8rem;">📊</div>
          <h3 style="margin:6px 0;color:#0f172a;font-size:1.35rem;">教師戰情室登入（Google 試算表版）</h3>
          <p style="color:#475569;font-size:0.92rem;margin:0;">
            所有班級名冊、學生登錄與作答成績皆直接儲存在您的 Google 試算表中！
          </p>
        </div>

        <div class="warroom-section">
          <label class="numeric-lbl">🔗 Google 試算表 Apps Script 網址（未填則使用本機模式）：</label>
          <input id="gasUrlInput" type="url" class="checkin-input" value="${savedUrl}" placeholder="https://script.google.com/macros/s/.../exec" />
          <div style="margin-top:12px;">
            <label class="numeric-lbl">🔑 教師管理密碼（試算表 config 分頁預設：<code>math2026</code>）：</label>
            <input id="teacherPwInput" type="password" class="checkin-input" placeholder="請輸入教師密碼（預設 math2026）" />
          </div>
          <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;">
            <button type="button" id="btnTeacherLogin" class="btn-action-sm green" style="padding:11px 22px;font-size:0.98rem;">
              🔓 登入並連線試算表
            </button>
            <button type="button" id="btnWarRoomDemo" class="btn-action-sm amber" style="padding:11px 18px;font-size:0.95rem;">
              🧪 預覽示範全班投影畫面
            </button>
          </div>
          <div id="teacherAuthError" style="color:#dc2626;font-weight:800;margin-top:10px;"></div>
        </div>

        <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:12px;padding:12px 14px;font-size:0.86rem;color:#14532d;line-height:1.6;">
          <strong>📝 如何建立自己的 Google 試算表資料庫？</strong><br/>
          1. 建立新試算表（<code>sheets.new</code>）➔ 點選「擴充功能」➔「Apps Script」<br/>
          2. 貼入專案內的 <code>games/math-island-3d/google-apps-script/Code.gs</code> 並部署為「網頁應用程式（所有人可存取）」<br/>
          3. 將產生的網址貼到上方欄位即可完成！（密碼可在試算表 <code>config</code> 分頁修改）
        </div>
      </div>
    `;
  }

  renderDashboard() {
    const filtered = this.records.filter(r => this.classFilter === "ALL" || r.classId === this.classFilter);
    const totalStudents = filtered.length;
    const avgScore = totalStudents > 0
      ? Math.round((filtered.reduce((s, r) => s + Number(r.totalScore || 0), 0) / totalStudents) * 10) / 10
      : 0;
    const fullConquerCount = filtered.filter(r => (r.clearedCount || 0) >= this.questionsData.length).length;

    const islandStats = this.islandsMeta.map(meta => {
      const unitQs = this.questionsData.filter(q => q.unitId === meta.id);
      let conqueredStudents = 0;
      let starSum = 0;
      filtered.forEach(r => {
        const starsObj = r.levelStars || {};
        const clearedInUnit = unitQs.filter(q => (starsObj[q.id] || 0) > 0).length;
        if (unitQs.length > 0 && clearedInUnit === unitQs.length) conqueredStudents++;
        unitQs.forEach(q => { starSum += (starsObj[q.id] || 0); });
      });
      const maxStars = Math.max(1, totalStudents * unitQs.length * 3);
      return {
        meta,
        conqueredStudents,
        pct: totalStudents > 0 ? Math.round((starSum / maxStars) * 100) : 0
      };
    });

    const qStats = {};
    this.questionsData.forEach(q => {
      qStats[q.id] = { q, wrongCount: 0, totalAttempts: 0 };
    });
    filtered.forEach(r => {
      (r.attemptLogs || []).forEach(l => {
        if (qStats[l.questionId]) {
          qStats[l.questionId].totalAttempts++;
          if (!l.isCorrect) qStats[l.questionId].wrongCount++;
        }
      });
    });
    const hotspots = Object.values(qStats)
      .filter(s => s.wrongCount > 0)
      .sort((a, b) => b.wrongCount - a.wrongCount)
      .slice(0, 5);

    const selectedStudent = filtered.find(r => `${r.classId}_${r.seatNumber}` === this.selectedStudentKey);

    return `
      <!-- 1. 教師開設班級與座號管理 -->
      <div class="warroom-section">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <h3 style="margin:0;color:#0f172a;">🏫 班級與座號名冊管理（同步寫入試算表 roster 分頁）</h3>
          <div style="display:flex;gap:8px;">
            <button type="button" id="btnRefreshSheets" class="btn-action-sm">🔄 重新整理試算表</button>
            <button type="button" id="btnWarRoomDemo" class="btn-action-sm amber">🧪 載入示範全班數據</button>
            <button type="button" id="btnExportClassCsv" class="btn-action-sm green">📥 匯出全班總成績 CSV</button>
          </div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
          <input id="newClassId" type="text" placeholder="班級代碼 (如 601)" class="checkin-input" style="width:140px;margin:0;" />
          <input id="newClassName" type="text" placeholder="班級名稱 (如 六年1班)" class="checkin-input" style="width:170px;margin:0;" />
          <input id="newSeatMax" type="number" min="1" max="60" value="28" class="checkin-input" style="width:110px;margin:0;" title="建立 1 至幾號" />
          <button type="button" id="btnCreateClass" class="btn-action-sm green">➕ 開設 / 更新班級座號 (1~N號)</button>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${this.roster.map(r => `
            <div style="background:#ffffff;border:1.5px solid #cbd5e1;border-radius:10px;padding:6px 12px;font-size:0.85rem;font-weight:800;display:flex;align-items:center;gap:8px;">
              <span>${r.className} (${r.classId})・${r.seats.length} 位</span>
              <button type="button" class="btn-del-class" data-cid="${r.classId}" style="border:none;background:none;color:#dc2626;cursor:pointer;font-weight:900;">✕</button>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- 2. 班級篩選與全班 KPI -->
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:10px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <strong>篩選班級：</strong>
          <select id="warRoomClassFilter" class="checkin-select" style="width:auto;margin:0;padding:6px 12px;">
            <option value="ALL" ${this.classFilter === "ALL" ? "selected" : ""}>全部班級</option>
            ${this.roster.map(r => `<option value="${r.classId}" ${this.classFilter === r.classId ? "selected" : ""}>${r.className} (${r.classId})</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-val">${totalStudents} 人</div><div class="kpi-lbl">已作答學生數</div></div>
        <div class="kpi-card"><div class="kpi-val">${avgScore} 分</div><div class="kpi-lbl">全班平均平時成績</div></div>
        <div class="kpi-card"><div class="kpi-val">${fullConquerCount} 人</div><div class="kpi-lbl">四島全制霸人數</div></div>
      </div>

      <!-- 3. 各島征服進度 & 錯題熱區排行 -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;margin-bottom:16px;">
        <div class="warroom-section" style="margin:0;">
          <h3 style="margin:0 0 12px 0;color:#0f172a;">🏝️ 各單元島嶼全班征服進度</h3>
          ${islandStats.map(st => `
            <div class="unit-bar-row">
              <div class="unit-bar-label" style="width:150px;">${st.meta.name}</div>
              <div class="unit-bar-track"><div class="unit-bar-fill" style="width:${st.pct}%"></div></div>
              <div class="unit-bar-pct" style="width:95px;">${st.pct}% (${st.conqueredStudents}人完)</div>
            </div>
          `).join("")}
        </div>

        <div class="warroom-section" style="margin:0;">
          <h3 style="margin:0 0 12px 0;color:#991b1b;">🔥 錯題熱區排行（點擊投影講解）</h3>
          ${hotspots.length === 0
            ? `<p style="color:#64748b;font-size:0.9rem;">目前尚無錯題熱區紀錄。</p>`
            : hotspots.map((h, i) => `
              <div class="hotspot-item">
                <div>
                  <strong>#${i + 1} 【${h.q.id}】${h.q.title}</strong>
                  <div style="font-size:0.82rem;color:#9f1239;">錯誤 ${h.wrongCount} 次 / 總作答 ${h.totalAttempts} 次</div>
                </div>
                <button type="button" class="btn-action-sm red btn-project-hotspot" data-qid="${h.q.id}">🖼️ 投影講解</button>
              </div>
            `).join("")}
          <div id="hotspotProjectBox" style="display:none;margin-top:10px;background:#fff;border:2px solid #f43f5e;border-radius:12px;padding:12px;"></div>
        </div>
      </div>

      <!-- 4. 全班座號進度矩陣 -->
      <div class="warroom-section" style="margin:0;">
        <h3 style="margin:0 0 8px 0;color:#0f172a;">📋 全班座號成績與作答明細（無姓名，點擊座號查看逐題作答）</h3>
        <div style="overflow-x:auto;">
          <table class="report-table">
            <thead>
              <tr>
                <th>班級</th>
                <th>座號</th>
                <th>平時總分</th>
                <th>完成關卡</th>
                <th>各島進度</th>
                <th>明細</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0
                ? `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:16px;">尚無學生作答資料</td></tr>`
                : filtered.sort((a, b) => a.seatNumber - b.seatNumber).map(r => {
                  const starsObj = r.levelStars || {};
                  const islandBadges = this.islandsMeta.map(m => {
                    const qs = this.questionsData.filter(q => q.unitId === m.id);
                    const done = qs.filter(q => (starsObj[q.id] || 0) > 0).length;
                    return `<span style="margin-right:6px;">島${m.id}:${done}/${qs.length}</span>`;
                  }).join("");
                  const sKey = `${r.classId}_${r.seatNumber}`;
                  return `
                    <tr>
                      <td>${r.classId}</td>
                      <td><strong>${String(r.seatNumber).padStart(2, "0")} 號</strong></td>
                      <td><strong style="color:#0284c7;">${r.totalScore || 0} 分</strong></td>
                      <td>${r.clearedCount || 0} / ${this.questionsData.length}</td>
                      <td style="font-size:0.82rem;">${islandBadges}</td>
                      <td><button type="button" class="btn-action-sm btn-inspect-student" data-skey="${sKey}">查看作答</button></td>
                    </tr>
                  `;
                }).join("")}
            </tbody>
          </table>
        </div>
        ${selectedStudent ? `
          <div style="margin-top:14px;background:#fff;border:2px solid #38bdf8;border-radius:12px;padding:12px;">
            <h4 style="margin:0 0 8px 0;">🔍 ${selectedStudent.classId} 班 ${String(selectedStudent.seatNumber).padStart(2, "0")} 號 逐題作答紀錄</h4>
            <div style="max-height:200px;overflow-y:auto;">
              ${(selectedStudent.attemptLogs || []).slice().reverse().map(l => `
                <div style="font-size:0.85rem;padding:4px 0;border-bottom:1px solid #f1f5f9;">
                  <strong>[${l.questionId}]</strong> ${l.title || ""} → 作答：<code>${l.studentAnswer}</code>
                  ${l.isCorrect ? `<span class="badge-ok">✓ 正確</span>` : `<span class="badge-err">✕ 錯誤</span>`}
                  ${l.usedHint ? "💡用提示" : ""}
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      </div>
    `;
  }

  bindEvents() {
    document.getElementById("btnCloseWarRoom")?.addEventListener("click", () => {
      sound.playClick();
      document.getElementById("warRoomOverlay").classList.remove("active");
    });

    document.getElementById("btnTeacherLogin")?.addEventListener("click", async () => {
      const urlVal = document.getElementById("gasUrlInput")?.value.trim() || "";
      const pwVal = document.getElementById("teacherPwInput")?.value || "";
      const errEl = document.getElementById("teacherAuthError");
      try {
        sheetsService.setGasUrl(urlVal);
        await sheetsService.loginTeacher(pwVal);
        await this.refreshData();
        this.render();
      } catch (err) {
        if (errEl) errEl.innerText = `❌ ${err.message}`;
      }
    });

    document.getElementById("btnTeacherLogout")?.addEventListener("click", () => {
      sheetsService.logoutTeacher();
      this.demoMode = false;
      this.render();
    });

    document.getElementById("btnRefreshSheets")?.addEventListener("click", async () => {
      sound.playClick();
      this.demoMode = false;
      await this.refreshData();
      this.render();
    });

    document.getElementById("btnWarRoomDemo")?.addEventListener("click", () => {
      sound.playClick();
      this.loadDemoData();
      this.render();
    });

    document.getElementById("btnCreateClass")?.addEventListener("click", async () => {
      const cid = document.getElementById("newClassId").value.trim();
      const cname = document.getElementById("newClassName").value.trim() || cid;
      const maxSeat = parseInt(document.getElementById("newSeatMax").value, 10) || 28;
      if (!cid) return alert("請輸入班級代碼（例如 601）");
      const seats = Array.from({ length: maxSeat }, (_, i) => i + 1);
      await sheetsService.saveClassRoster(this.season, { classId: cid, className: cname, seats });
      await this.refreshData();
      this.render();
      if (this.onRosterUpdated) this.onRosterUpdated();
    });

    document.querySelectorAll(".btn-del-class").forEach(btn => {
      btn.addEventListener("click", async () => {
        const cid = btn.getAttribute("data-cid");
        if (!confirm(`確定移除班級 ${cid} 名冊嗎？`)) return;
        await sheetsService.deleteClassRoster(this.season, cid);
        await this.refreshData();
        this.render();
        if (this.onRosterUpdated) this.onRosterUpdated();
      });
    });

    document.getElementById("warRoomClassFilter")?.addEventListener("change", async e => {
      this.classFilter = e.target.value;
      await this.refreshData();
      this.render();
    });

    document.querySelectorAll(".btn-project-hotspot").forEach(btn => {
      btn.addEventListener("click", () => {
        const qid = btn.getAttribute("data-qid");
        const qDef = this.questionsData.find(q => q.id === qid);
        const box = document.getElementById("hotspotProjectBox");
        if (!qDef || !box) return;
        const inst = typeof qDef.generate === "function" ? { ...qDef, ...qDef.generate() } : qDef;
        box.style.display = "block";
        box.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="color:#be123c;font-size:1.05rem;">📢 考前講解投影：【${inst.id}】${inst.title}</strong>
            <button type="button" onclick="this.parentElement.parentElement.style.display='none'" class="btn-action-sm">收起</button>
          </div>
          <p style="margin:8px 0;font-weight:700;color:#1e293b;">${inst.question}</p>
          ${inst.svg ? `<div class="hint-svg-wrap">${inst.svg}</div>` : ""}
          <pre style="background:#f8fafc;padding:10px;border-radius:8px;white-space:pre-wrap;font-size:0.9rem;color:#0f172a;">${inst.solution || ""}</pre>
        `;
      });
    });

    document.querySelectorAll(".btn-inspect-student").forEach(btn => {
      btn.addEventListener("click", () => {
        this.selectedStudentKey = btn.getAttribute("data-skey");
        this.render();
      });
    });

    document.getElementById("btnExportClassCsv")?.addEventListener("click", () => {
      const filtered = this.records.filter(r => this.classFilter === "ALL" || r.classId === this.classFilter);
      const rows = [
        ["班級", "座號", "平時總分", "完成關卡數", ...this.questionsData.map(q => q.id)]
      ];
      filtered.forEach(r => {
        const stars = r.levelStars || {};
        rows.push([
          r.classId,
          r.seatNumber,
          r.totalScore || 0,
          r.clearedCount || 0,
          ...this.questionsData.map(q => stars[q.id] || 0)
        ]);
      });
      const csv = "\uFEFF" + rows.map(r => r.map(c => `"${String(c)}"`).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `全班數學平時成績總表_${this.season}_${this.classFilter}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }
}

/**
 * 教師戰情室（投影專用）：
 * 1. Google 教師帳號登入＋白名單驗證（未設定 Firebase 時亦可在本機離線模式操作）
 * 2. 教師開設班級與建立學生座號名冊（無姓名個資）
 * 3. 投影查看全班各島征服進度、錯題熱區排行（點擊可直接投影觀念 SVG 圖解）
 * 4. 檢視單一學生（座號）逐題作答情況，並匯出全班平時成績總表 CSV
 */

import { firebaseService } from "../firebase-service.js";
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

    await firebaseService.init();
    await this.refreshData();
    this.render();

    const overlay = document.getElementById("warRoomOverlay");
    if (overlay) overlay.classList.add("active");
  }

  async refreshData() {
    this.roster = await firebaseService.fetchRoster(this.season);
    const canRead = !firebaseService.enabled || firebaseService.isTeacherUser();
    if (canRead && !this.demoMode) {
      this.records = await firebaseService.fetchAllStudentRecords(this.season, this.classFilter);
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

    const needLogin = firebaseService.enabled && !firebaseService.isTeacherUser() && !this.demoMode;
    const teacherInfo = firebaseService.getTeacherInfo();

    overlay.innerHTML = `
      <div class="app-modal-box warroom-box toy-pop">
        <div class="app-modal-header" style="background:linear-gradient(135deg,#312e81 0%,#4c1d95 100%);">
          <h2>🏫 教師戰情室・全班征服進度與錯題熱區投影看板</h2>
          <div style="display:flex;align-items:center;gap:10px;">
            ${teacherInfo ? `<span style="font-size:0.85rem;color:#ddd6fe;">👤 ${teacherInfo.email}</span>` : ""}
            ${teacherInfo ? `<button type="button" id="btnTeacherLogout" class="btn-action-sm red">登出</button>` : ""}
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
    return `
      <div style="text-align:center;padding:30px 16px;">
        <div style="font-size:3rem;margin-bottom:10px;">🔐</div>
        <h3 style="margin:0 0 8px 0;color:#1e1b4b;font-size:1.35rem;">教師專用權限驗證</h3>
        <p style="color:#475569;max-width:520px;margin:0 auto 20px auto;line-height:1.6;">
          為保護學生作答資料，必須使用<strong>白名單內的教師 Google 帳號</strong>登入，才可開設班級座號並讀取各班成績。
        </p>
        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
          <button type="button" id="btnGoogleTeacherLogin" class="btn-action-sm purple" style="padding:12px 24px;font-size:1rem;">
            🔑 使用 Google 教師帳號登入
          </button>
          <button type="button" id="btnWarRoomDemo" class="btn-action-sm amber" style="padding:12px 20px;font-size:0.95rem;">
            🧪 預覽示範全班投影畫面
          </button>
        </div>
        <div id="teacherAuthError" style="color:#dc2626;font-weight:800;margin-top:14px;"></div>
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

    // 計算四座島嶼全班征服統計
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

    // 計算錯題熱區排行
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
      ${!firebaseService.enabled ? `
        <div style="background:#fef3c7;border:1.5px solid #f59e0b;padding:10px 14px;border-radius:12px;margin-bottom:14px;font-size:0.88rem;color:#92400e;font-weight:700;">
          ℹ️ 目前為「本機離線模式」（尚未填入 Firebase 設定）。填入 <code>firebase-config.js</code> 後即可跨裝置即時同步全班成績。
        </div>
      ` : ""}

      <!-- 1. 教師開設班級與座號管理 -->
      <div class="warroom-section">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <h3 style="margin:0;color:#1e1b4b;">🏫 班級與座號名冊管理（學生僅能選填此處開設的班級與座號）</h3>
          <div style="display:flex;gap:8px;">
            <button type="button" id="btnWarRoomDemo" class="btn-action-sm amber">🧪 載入示範全班數據</button>
            <button type="button" id="btnExportClassCsv" class="btn-action-sm green">📥 匯出全班總成績 CSV</button>
          </div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
          <input id="newClassId" type="text" placeholder="班級代碼 (如 601)" class="checkin-input" style="width:140px;margin:0;" />
          <input id="newClassName" type="text" placeholder="班級名稱 (如 六年1班)" class="checkin-input" style="width:170px;margin:0;" />
          <input id="newSeatMax" type="number" min="1" max="60" value="28" class="checkin-input" style="width:110px;margin:0;" title="建立 1 至幾號" />
          <button type="button" id="btnCreateClass" class="btn-action-sm purple">➕ 開設 / 更新班級座號 (1~N號)</button>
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

    document.getElementById("btnGoogleTeacherLogin")?.addEventListener("click", async () => {
      try {
        await firebaseService.signInTeacherWithGoogle();
        await this.refreshData();
        this.render();
      } catch (err) {
        const msg = err.message === "NOT_TEACHER_ALLOWLIST"
          ? "❌ 此 Google 帳號不在教師白名單 (TEACHER_EMAILS) 內！"
          : `❌ 登入失敗：${err.message}`;
        const el = document.getElementById("teacherAuthError");
        if (el) el.innerText = msg;
      }
    });

    document.getElementById("btnTeacherLogout")?.addEventListener("click", async () => {
      await firebaseService.signOutTeacher();
      this.demoMode = false;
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
      await firebaseService.saveClassRoster(this.season, { classId: cid, className: cname, seats });
      await this.refreshData();
      this.render();
      if (this.onRosterUpdated) this.onRosterUpdated();
    });

    document.querySelectorAll(".btn-del-class").forEach(btn => {
      btn.addEventListener("click", async () => {
        const cid = btn.getAttribute("data-cid");
        if (!confirm(`確定移除班級 ${cid} 名冊嗎？`)) return;
        await firebaseService.deleteClassRoster(this.season, cid);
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

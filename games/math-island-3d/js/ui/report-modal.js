/**
 * 學生報到卡（僅選填班級與座號，無姓名）與個人平時成績報告彈窗
 */

import { firebaseService } from "../firebase-service.js";
import { sound } from "../audio.js";

export function computeStudentSummary(progress, questionsData, islandsMeta) {
  const totalQ = questionsData.length || 1;
  const maxPerQ = 100 / totalQ;
  let totalScore = 0;
  const unitScores = {};

  islandsMeta.forEach(m => {
    unitScores[m.id] = { earned: 0, max: 0, cleared: 0, total: 0, name: m.unitName || m.name };
  });

  questionsData.forEach(q => {
    const stars = progress.getLevelStars(q.id);
    let ratio = 0;
    if (stars === 3) ratio = 1.0;
    else if (stars === 2) ratio = 0.8;
    else if (stars === 1) ratio = 0.6;

    const pts = maxPerQ * ratio;
    totalScore += pts;

    if (unitScores[q.unitId]) {
      unitScores[q.unitId].total += 1;
      unitScores[q.unitId].max += maxPerQ;
      unitScores[q.unitId].earned += pts;
      if (stars > 0) unitScores[q.unitId].cleared += 1;
    }
  });

  const roundedTotal = Math.round(totalScore * 10) / 10;
  const logs = progress.getAttemptLogs();
  const firstAttempts = {};
  logs.forEach(l => {
    if (!firstAttempts[l.questionId]) firstAttempts[l.questionId] = l.isCorrect;
  });
  const firstKeys = Object.keys(firstAttempts);
  const firstCorrect = firstKeys.filter(k => firstAttempts[k]).length;
  const firstAccuracy = firstKeys.length > 0 ? Math.round((firstCorrect / firstKeys.length) * 100) : 0;

  let gradeLabel = "加油";
  if (roundedTotal >= 90) gradeLabel = "優等 🏆";
  else if (roundedTotal >= 80) gradeLabel = "甲等 ⭐";
  else if (roundedTotal >= 60) gradeLabel = "乙等 👍";

  return {
    totalScore: roundedTotal,
    gradeLabel,
    firstAccuracy,
    unitScores,
    clearedCount: progress.getClearedCount(),
    totalQuestions: totalQ
  };
}

export class StudentCheckinModal {
  constructor(container, onCheckinComplete) {
    this.container = container;
    this.onCheckinComplete = onCheckinComplete;
    this.roster = [];
  }

  async open(season, currentIdentity) {
    this.roster = await firebaseService.fetchRoster(season);
    this.render(currentIdentity);
  }

  render(currentIdentity) {
    let overlay = document.getElementById("checkinOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "checkinOverlay";
      overlay.className = "app-modal-overlay";
      this.container.appendChild(overlay);
    }

    const hasClasses = this.roster.length > 0;
    const selectedClassId = currentIdentity?.classId && this.roster.some(r => r.classId === currentIdentity.classId)
      ? currentIdentity.classId
      : (hasClasses ? this.roster[0].classId : "");

    overlay.innerHTML = `
      <div class="app-modal-box checkin-box toy-pop">
        <div class="app-modal-header">
          <h2>🎒 冒險者登島報到（免帳號）</h2>
          <button type="button" id="btnCloseCheckin" class="quiz-close-btn">✕</button>
        </div>
        <div class="app-modal-body">
          ${!hasClasses ? `
            <div style="background:#fef2f2;border:2px solid #fecaca;padding:14px;border-radius:14px;color:#991b1b;font-weight:700;">
              ⚠️ 老師尚未開設班級與座號名冊！<br/>
              請先請老師點擊右上角「🏫 教師戰情室」登入並建立班級與座號後，即可開始選填作答。
            </div>
          ` : `
            <p style="margin-top:0;color:#475569;font-weight:700;font-size:0.95rem;">
              請選擇你的<strong>班級</strong>與<strong>座號</strong>（系統不記錄姓名），作答紀錄將同步作為平時成績參考：
            </p>
            <div style="margin-bottom:14px;">
              <label class="numeric-lbl">🏫 選擇班級：</label>
              <select id="checkinClassSelect" class="checkin-select">
                ${this.roster.map(r => `
                  <option value="${r.classId}" ${r.classId === selectedClassId ? "selected" : ""}>
                    ${r.className} (${r.classId})
                  </option>
                `).join("")}
              </select>
            </div>
            <div style="margin-bottom:18px;">
              <label class="numeric-lbl">🪑 選擇座號：</label>
              <select id="checkinSeatSelect" class="checkin-select"></select>
            </div>
            <button type="button" id="btnConfirmCheckin" class="quiz-btn-primary" style="width:100%;">
              🚀 確認報到，開始闖關複習！
            </button>
          `}
        </div>
      </div>
    `;

    const populateSeats = cid => {
      const seatSel = document.getElementById("checkinSeatSelect");
      if (!seatSel) return;
      const cls = this.roster.find(r => r.classId === cid);
      const seats = cls ? cls.seats : [];
      seatSel.innerHTML = seats.map(s => `
        <option value="${s}" ${Number(currentIdentity?.seatNumber) === s ? "selected" : ""}>
          ${String(s).padStart(2, "0")} 號
        </option>
      `).join("");
    };

    if (hasClasses) {
      populateSeats(selectedClassId);
      document.getElementById("checkinClassSelect").addEventListener("change", e => {
        populateSeats(e.target.value);
      });
      document.getElementById("btnConfirmCheckin").addEventListener("click", () => {
        sound.playCorrect();
        const cid = document.getElementById("checkinClassSelect").value;
        const seat = parseInt(document.getElementById("checkinSeatSelect").value, 10);
        const cls = this.roster.find(r => r.classId === cid);
        overlay.classList.remove("active");
        if (this.onCheckinComplete) {
          this.onCheckinComplete({
            classId: cid,
            className: cls ? cls.className : cid,
            seatNumber: seat
          });
        }
      });
    }

    document.getElementById("btnCloseCheckin").addEventListener("click", () => {
      sound.playClick();
      overlay.classList.remove("active");
    });

    overlay.classList.add("active");
  }
}

export class ReportModal {
  constructor(container) {
    this.container = container;
  }

  open(progress, questionsData, islandsMeta) {
    let overlay = document.getElementById("reportOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "reportOverlay";
      overlay.className = "app-modal-overlay";
      this.container.appendChild(overlay);
    }

    const id = progress.getIdentity();
    const summary = computeStudentSummary(progress, questionsData, islandsMeta);
    const logs = [...progress.getAttemptLogs()].reverse();

    overlay.innerHTML = `
      <div class="app-modal-box toy-pop">
        <div class="app-modal-header">
          <h2>📊 我的平時成績與答題紀錄（${id.classId ? `${id.classId} 班 ${String(id.seatNumber).padStart(2, "0")} 號` : "尚未報到"}）</h2>
          <button type="button" id="btnCloseReport" class="quiz-close-btn">✕</button>
        </div>
        <div class="app-modal-body">
          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-val">${summary.totalScore} 分</div>
              <div class="kpi-lbl">平時換算總分（${summary.gradeLabel}）</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-val">${summary.clearedCount} / ${summary.totalQuestions}</div>
              <div class="kpi-lbl">已征服關卡數</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-val">${summary.firstAccuracy}%</div>
              <div class="kpi-lbl">首次作答正確率</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-val">${progress.getTotalStars()} ⭐</div>
              <div class="kpi-lbl">累積榮譽星級</div>
            </div>
          </div>

          <h3 style="margin:0 0 10px 0;color:#0f172a;">🏝️ 各單元得分表現</h3>
          <div style="margin-bottom:18px;">
            ${Object.values(summary.unitScores).map(u => {
              const pct = u.max > 0 ? Math.round((u.earned / u.max) * 100) : 0;
              return `
                <div class="unit-bar-row">
                  <div class="unit-bar-label">${u.name}</div>
                  <div class="unit-bar-track"><div class="unit-bar-fill" style="width:${pct}%"></div></div>
                  <div class="unit-bar-pct">${pct}% (${u.cleared}/${u.total})</div>
                </div>
              `;
            }).join("")}
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <h3 style="margin:0;color:#0f172a;">📝 逐次作答明細（共 ${logs.length} 筆）</h3>
            <div style="display:flex;gap:8px;">
              <button type="button" id="btnExportStudentCsv" class="btn-action-sm green">📥 匯出 CSV 成績單</button>
              <button type="button" id="btnPrintStudentReport" class="btn-action-sm">🖨️ 列印 / 另存 PDF</button>
            </div>
          </div>

          <div style="overflow-x:auto;">
            <table class="report-table">
              <thead>
                <tr>
                  <th>時間</th>
                  <th>關卡</th>
                  <th>題目名稱</th>
                  <th>學生作答</th>
                  <th>結果</th>
                  <th>提示</th>
                </tr>
              </thead>
              <tbody>
                ${logs.length === 0
                  ? `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:18px;">尚無作答紀錄，快去挑戰學習島吧！</td></tr>`
                  : logs.slice(0, 60).map(l => `
                    <tr>
                      <td>${new Date(l.timestamp).toLocaleTimeString("zh-TW", { hour12: false })}</td>
                      <td><strong>${l.questionId}</strong></td>
                      <td>${l.title || ""}</td>
                      <td>${l.studentAnswer || ""}</td>
                      <td>${l.isCorrect ? `<span class="badge-ok">✓ 正確</span>` : `<span class="badge-err">✕ 錯誤</span>`}</td>
                      <td>${l.usedHint ? "💡 有" : "無"}</td>
                    </tr>
                  `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById("btnCloseReport").addEventListener("click", () => {
      sound.playClick();
      overlay.classList.remove("active");
    });

    document.getElementById("btnExportStudentCsv").addEventListener("click", () => {
      const rows = [
        ["班級", "座號", "總分", "等第", "完成關卡", "首次正確率"],
        [id.classId || "未填", id.seatNumber || "未填", summary.totalScore, summary.gradeLabel, `${summary.clearedCount}/${summary.totalQuestions}`, `${summary.firstAccuracy}%`],
        [],
        ["時間", "關卡", "題目", "作答內容", "是否正確", "嘗試次數", "使用提示"]
      ];
      logs.forEach(l => {
        rows.push([
          l.timestamp,
          l.questionId,
          l.title || "",
          String(l.studentAnswer || "").replace(/,/g, " "),
          l.isCorrect ? "正確" : "錯誤",
          l.attemptNum || 1,
          l.usedHint ? "是" : "否"
        ]);
      });
      const csv = "\uFEFF" + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `數學學習島成績_${id.classId || "class"}_${id.seatNumber || "00"}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById("btnPrintStudentReport").addEventListener("click", () => {
      window.print();
    });

    overlay.classList.add("active");
  }
}

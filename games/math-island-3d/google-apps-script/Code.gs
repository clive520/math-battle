/**
 * 🏝️ 3D 數學期末複習群島 — Google 試算表後端 (Google Apps Script)
 *
 * 【部署步驟（只需 2 分鐘）】
 * 1. 新增一個 Google 試算表（https://sheets.new）
 * 2. 點選上方選單「擴充功能」➔「Apps Script」
 * 3. 將本檔案全部程式碼貼上取代原有內容並儲存（Ctrl+S）
 * 4. 點選右上角「部署」➔「新增部署作業」
 *    - 類型選擇：「網頁應用程式」
 *    - 執行身分：「我（您的 Google 帳號）」
 *    - 誰可以存取：「所有人」
 * 5. 點選「部署」並授權存取試算表後，複製產生的「網頁應用程式網址 (URL)」
 * 6. 將網址貼入 games/math-island-3d/js/sheets-config.js 的 GAS_WEB_APP_URL（或直接在網頁的教師戰情室貼上）
 */

function ensureSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. config 分頁（存放教師登入密碼）
  let cfgSheet = ss.getSheetByName("config");
  if (!cfgSheet) {
    cfgSheet = ss.insertSheet("config");
    cfgSheet.appendRow(["key", "value", "note"]);
    cfgSheet.appendRow(["teacher_password", "math2026", "教師戰情室登入密碼（可自行修改）"]);
  }

  // 2. roster 分頁（教師開設的班級與座號範圍，無姓名）
  let rosterSheet = ss.getSheetByName("roster");
  if (!rosterSheet) {
    rosterSheet = ss.insertSheet("roster");
    rosterSheet.appendRow(["classId", "className", "seatsJson", "updatedAt"]);
    const defaultSeats = [];
    for (let i = 1; i <= 28; i++) defaultSeats.push(i);
    rosterSheet.appendRow(["601", "六年1班", JSON.stringify(defaultSeats), new Date().toISOString()]);
  }

  // 3. students 分頁（每位學生最新成績總覽，無姓名）
  let stuSheet = ss.getSheetByName("students");
  if (!stuSheet) {
    stuSheet = ss.insertSheet("students");
    stuSheet.appendRow([
      "season", "classId", "seatNumber", "totalScore",
      "clearedCount", "levelStarsJson", "unitScoresJson", "updatedAt"
    ]);
  }

  // 4. attempt_logs 分頁（逐次作答明細，供錯題熱區與過程檢視）
  let logSheet = ss.getSheetByName("attempt_logs");
  if (!logSheet) {
    logSheet = ss.insertSheet("attempt_logs");
    logSheet.appendRow([
      "timestamp", "season", "classId", "seatNumber",
      "questionId", "title", "studentAnswer", "isCorrect", "usedHint", "attemptNum"
    ]);
  }

  return { ss, cfgSheet, rosterSheet, stuSheet, logSheet };
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getTeacherPassword_(cfgSheet) {
  const rows = cfgSheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === "teacher_password") {
      return String(rows[i][1]).trim();
    }
  }
  return "math2026";
}

function verifyTeacher_(cfgSheet, password) {
  return String(password || "").trim() === getTeacherPassword_(cfgSheet);
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || "getRoster";
    const { cfgSheet, rosterSheet, stuSheet, logSheet } = ensureSheets_();

    if (action === "getRoster") {
      return jsonOut_({ ok: true, roster: readRoster_(rosterSheet) });
    }

    if (action === "getAllRecords") {
      const pw = e.parameter.password || "";
      if (!verifyTeacher_(cfgSheet, pw)) {
        return jsonOut_({ ok: false, error: "TEACHER_AUTH_FAILED" });
      }
      const season = e.parameter.season || "final";
      const classFilter = e.parameter.classFilter || "ALL";
      return jsonOut_({
        ok: true,
        roster: readRoster_(rosterSheet),
        records: readStudentRecords_(stuSheet, logSheet, season, classFilter)
      });
    }

    return jsonOut_({ ok: true, status: "Math Island Google Sheets API Ready" });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const body = JSON.parse(raw);
    const action = body.action || "";
    const { cfgSheet, rosterSheet, stuSheet, logSheet } = ensureSheets_();

    if (action === "teacherLogin") {
      if (!verifyTeacher_(cfgSheet, body.password)) {
        return jsonOut_({ ok: false, error: "INVALID_PASSWORD" });
      }
      return jsonOut_({ ok: true });
    }

    if (action === "saveRoster") {
      if (!verifyTeacher_(cfgSheet, body.password)) {
        return jsonOut_({ ok: false, error: "TEACHER_AUTH_FAILED" });
      }
      const saved = upsertRoster_(rosterSheet, body.classId, body.className, body.seats || []);
      return jsonOut_({ ok: true, item: saved });
    }

    if (action === "deleteRoster") {
      if (!verifyTeacher_(cfgSheet, body.password)) {
        return jsonOut_({ ok: false, error: "TEACHER_AUTH_FAILED" });
      }
      deleteRosterRow_(rosterSheet, body.classId);
      return jsonOut_({ ok: true });
    }

    if (action === "syncStudent") {
      upsertStudentRow_(stuSheet, logSheet, body);
      return jsonOut_({ ok: true });
    }

    return jsonOut_({ ok: false, error: "UNKNOWN_ACTION" });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function readRoster_(rosterSheet) {
  const rows = rosterSheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const cid = String(rows[i][0] || "").trim();
    if (!cid) continue;
    let seats = [];
    try { seats = JSON.parse(rows[i][2] || "[]"); } catch (e) {}
    list.push({
      classId: cid,
      className: String(rows[i][1] || cid),
      seats: seats,
      updatedAt: String(rows[i][3] || "")
    });
  }
  return list.sort((a, b) => a.classId.localeCompare(b.classId));
}

function upsertRoster_(rosterSheet, classId, className, seats) {
  const cid = String(classId || "").trim();
  const cname = String(className || cid).trim();
  const now = new Date().toISOString();
  const seatsJson = JSON.stringify(seats);

  const rows = rosterSheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === cid) {
      rosterSheet.getRange(i + 1, 1, 1, 4).setValues([[cid, cname, seatsJson, now]]);
      return { classId: cid, className: cname, seats: seats, updatedAt: now };
    }
  }
  rosterSheet.appendRow([cid, cname, seatsJson, now]);
  return { classId: cid, className: cname, seats: seats, updatedAt: now };
}

function deleteRosterRow_(rosterSheet, classId) {
  const cid = String(classId || "").trim();
  const rows = rosterSheet.getDataRange().getValues();
  for (let i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0]).trim() === cid) {
      rosterSheet.deleteRow(i + 1);
    }
  }
}

function upsertStudentRow_(stuSheet, logSheet, body) {
  const season = String(body.season || "final");
  const cid = String(body.classId || "").trim();
  const seat = parseInt(body.seatNumber, 10);
  if (!cid || !seat) return;

  const now = new Date().toISOString();
  const totalScore = Number(body.totalScore || 0);
  const clearedCount = Number(body.clearedCount || 0);
  const levelStarsJson = JSON.stringify(body.levelStars || {});
  const unitScoresJson = JSON.stringify(body.unitScores || {});

  const rows = stuSheet.getDataRange().getValues();
  let foundRow = -1;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === season && String(rows[i][1]) === cid && parseInt(rows[i][2], 10) === seat) {
      foundRow = i + 1;
      break;
    }
  }

  const rowData = [season, cid, seat, totalScore, clearedCount, levelStarsJson, unitScoresJson, now];
  if (foundRow > 0) {
    stuSheet.getRange(foundRow, 1, 1, 8).setValues([rowData]);
  } else {
    stuSheet.appendRow(rowData);
  }

  // 若有傳入單筆最新作答紀錄，附加寫入 attempt_logs 分頁
  if (body.latestAttempt) {
    const a = body.latestAttempt;
    logSheet.appendRow([
      a.timestamp || now,
      season,
      cid,
      seat,
      a.questionId || "",
      a.title || "",
      String(a.studentAnswer || ""),
      a.isCorrect ? "TRUE" : "FALSE",
      a.usedHint ? "TRUE" : "FALSE",
      Number(a.attemptNum || 1)
    ]);
  }
}

function readStudentRecords_(stuSheet, logSheet, season, classFilter) {
  const stuRows = stuSheet.getDataRange().getValues();
  const logRows = logSheet.getDataRange().getValues();

  // 先整理每位學生的 attemptLogs
  const logsByStudent = {};
  for (let i = 1; i < logRows.length; i++) {
    const r = logRows[i];
    if (String(r[1]) !== season) continue;
    const cid = String(r[2]);
    if (classFilter !== "ALL" && cid !== classFilter) continue;
    const key = cid + "_" + parseInt(r[3], 10);
    if (!logsByStudent[key]) logsByStudent[key] = [];
    logsByStudent[key].push({
      timestamp: String(r[0]),
      questionId: String(r[4]),
      title: String(r[5]),
      studentAnswer: String(r[6]),
      isCorrect: String(r[7]) === "TRUE" || r[7] === true,
      usedHint: String(r[8]) === "TRUE" || r[8] === true,
      attemptNum: Number(r[9] || 1)
    });
  }

  const results = [];
  for (let i = 1; i < stuRows.length; i++) {
    const r = stuRows[i];
    if (String(r[0]) !== season) continue;
    const cid = String(r[1]);
    if (classFilter !== "ALL" && cid !== classFilter) continue;
    const seat = parseInt(r[2], 10);
    let levelStars = {};
    let unitScores = {};
    try { levelStars = JSON.parse(r[5] || "{}"); } catch (e) {}
    try { unitScores = JSON.parse(r[6] || "{}"); } catch (e) {}

    const key = cid + "_" + seat;
    results.push({
      classId: cid,
      seatNumber: seat,
      totalScore: Number(r[3] || 0),
      clearedCount: Number(r[4] || 0),
      levelStars: levelStars,
      unitScores: unitScores,
      attemptLogs: logsByStudent[key] || [],
      updatedAt: String(r[7] || "")
    });
  }
  return results;
}

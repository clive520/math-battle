/**
 * Google 試算表雲端成績與班級名冊服務 (支援未設定試算表網址時自動降級為本機 localStorage)
 * - 學生端：免登入，直接讀取老師在試算表開設的班級與座號，作答後即時寫入試算表
 * - 教師端：使用試算表設定的教師管理密碼（預設 math2026）登入戰情室，開設班級與查看全班成績
 */

import { getGasUrl, setCustomGasUrl, isSheetsConfigured } from "./sheets-config.js";

const LOCAL_ROSTER_KEY = "math_3d_island_local_roster_v1";
const LOCAL_CLASS_RECORDS_KEY = "math_3d_island_local_class_records_v1";
const TEACHER_SESSION_KEY = "math_3d_island_teacher_pw_v1";

class SheetsService {
  constructor() {
    this.initialized = false;
    this.teacherPassword = sessionStorage.getItem(TEACHER_SESSION_KEY) || "";
  }

  get enabled() {
    return isSheetsConfigured();
  }

  async init() {
    if (this.initialized) return this.enabled;
    this.initialized = true;
    this.ensureDefaultLocalRoster();
    return this.enabled;
  }

  ensureDefaultLocalRoster() {
    try {
      const existing = localStorage.getItem(LOCAL_ROSTER_KEY);
      if (!existing) {
        const defaultRoster = {
          "601": {
            classId: "601",
            className: "六年1班",
            seats: Array.from({ length: 28 }, (_, i) => i + 1),
            updatedAt: new Date().toISOString()
          }
        };
        localStorage.setItem(LOCAL_ROSTER_KEY, JSON.stringify(defaultRoster));
      }
    } catch (e) {}
  }

  setGasUrl(url) {
    setCustomGasUrl(url);
  }

  getGasUrl() {
    return getGasUrl();
  }

  isTeacherLoggedIn() {
    return Boolean(this.teacherPassword);
  }

  async loginTeacher(password) {
    const pw = String(password || "").trim();
    if (!pw) throw new Error("請輸入教師管理密碼");

    if (!this.enabled) {
      // 本機離線模式預設密碼 math2026
      if (pw !== "math2026") throw new Error("本機模式預設密碼為 math2026");
      this.teacherPassword = pw;
      sessionStorage.setItem(TEACHER_SESSION_KEY, pw);
      return true;
    }

    const res = await fetch(getGasUrl(), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "teacherLogin", password: pw })
    });
    const data = await res.json();
    if (!data.ok) {
      throw new Error(data.error === "INVALID_PASSWORD" ? "教師密碼錯誤（請確認試算表 config 分頁）" : (data.error || "登入失敗"));
    }

    this.teacherPassword = pw;
    sessionStorage.setItem(TEACHER_SESSION_KEY, pw);
    return true;
  }

  logoutTeacher() {
    this.teacherPassword = "";
    sessionStorage.removeItem(TEACHER_SESSION_KEY);
  }

  async fetchRoster(season = "final") {
    await this.init();
    if (!this.enabled) {
      try {
        const raw = localStorage.getItem(LOCAL_ROSTER_KEY);
        const map = raw ? JSON.parse(raw) : {};
        return Object.values(map).sort((a, b) => a.classId.localeCompare(b.classId));
      } catch (e) {
        return [];
      }
    }

    try {
      const url = `${getGasUrl()}?action=getRoster&season=${encodeURIComponent(season)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.ok && Array.isArray(data.roster)) {
        return data.roster;
      }
    } catch (err) {
      console.warn("[SheetsService] 讀取試算表名冊失敗，改用本機快取:", err);
    }
    return [];
  }

  async saveClassRoster(season = "final", { classId, className, seats }) {
    await this.init();
    const cleanClassId = String(classId).trim();
    const cleanClassName = String(className || cleanClassId).trim();
    const cleanSeats = Array.from(new Set(seats.map(n => parseInt(n, 10)).filter(n => Number.isInteger(n) && n > 0 && n <= 99)))
      .sort((a, b) => a - b);

    const payload = {
      classId: cleanClassId,
      className: cleanClassName,
      seats: cleanSeats,
      updatedAt: new Date().toISOString()
    };

    if (!this.enabled) {
      const raw = localStorage.getItem(LOCAL_ROSTER_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[cleanClassId] = payload;
      localStorage.setItem(LOCAL_ROSTER_KEY, JSON.stringify(map));
      return payload;
    }

    const res = await fetch(getGasUrl(), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "saveRoster",
        password: this.teacherPassword,
        season,
        ...payload
      })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "儲存班級失敗");
    return data.item || payload;
  }

  async deleteClassRoster(season = "final", classId) {
    await this.init();
    const cleanClassId = String(classId).trim();

    if (!this.enabled) {
      const raw = localStorage.getItem(LOCAL_ROSTER_KEY);
      const map = raw ? JSON.parse(raw) : {};
      delete map[cleanClassId];
      localStorage.setItem(LOCAL_ROSTER_KEY, JSON.stringify(map));
      return;
    }

    const res = await fetch(getGasUrl(), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "deleteRoster",
        password: this.teacherPassword,
        season,
        classId: cleanClassId
      })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "刪除班級失敗");
  }

  async syncStudentProgress(season = "final", record, latestAttempt = null) {
    await this.init();
    if (!record || !record.classId || !record.seatNumber) return;

    const seatNum = parseInt(record.seatNumber, 10);
    const key = `${record.classId}_${String(seatNum).padStart(2, "0")}`;

    // 同步寫入本機彙整快取
    try {
      const raw = localStorage.getItem(LOCAL_CLASS_RECORDS_KEY);
      const all = raw ? JSON.parse(raw) : {};
      if (!all[season]) all[season] = {};
      all[season][key] = {
        ...record,
        seatNumber: seatNum,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(LOCAL_CLASS_RECORDS_KEY, JSON.stringify(all));
    } catch (e) {}

    if (!this.enabled) return;

    try {
      await fetch(getGasUrl(), {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "syncStudent",
          season,
          classId: String(record.classId),
          seatNumber: seatNum,
          totalScore: Number(record.totalScore || 0),
          clearedCount: Number(record.clearedCount || 0),
          levelStars: record.levelStars || {},
          unitScores: record.unitScores || {},
          latestAttempt
        })
      });
    } catch (err) {
      console.warn("[SheetsService] 寫入 Google 試算表失敗（已保留本機存檔）:", err);
    }
  }

  async fetchAllStudentRecords(season = "final", classFilter = "ALL") {
    await this.init();

    if (!this.enabled) {
      try {
        const raw = localStorage.getItem(LOCAL_CLASS_RECORDS_KEY);
        const all = raw ? JSON.parse(raw) : {};
        const seasonMap = all[season] || {};
        return Object.values(seasonMap).filter(r => classFilter === "ALL" || r.classId === classFilter);
      } catch (e) {
        return [];
      }
    }

    const url = `${getGasUrl()}?action=getAllRecords&season=${encodeURIComponent(season)}&classFilter=${encodeURIComponent(classFilter)}&password=${encodeURIComponent(this.teacherPassword)}`;
    const res = await fetch(url);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "讀取試算表成績失敗");
    return data.records || [];
  }
}

export const sheetsService = new SheetsService();

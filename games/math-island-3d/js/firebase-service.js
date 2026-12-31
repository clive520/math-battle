/**
 * Firebase 雲端成績與班級名冊服務 (支援無設定時自動降級為本機 localStorage 模式)
 * - 學生端：背景 Anonymous Auth，僅可讀取班級名冊、寫入自己 uid 擁有的紀錄（無姓名個資）
 * - 教師端：Google Sign-In + 白名單驗證，可開設班級／座號並讀取全班成績與作答明細
 */

import { FIREBASE_CONFIG, TEACHER_EMAILS, isFirebaseConfigured } from "./firebase-config.js";

const LOCAL_ROSTER_KEY = "math_3d_island_local_roster_v1";
const LOCAL_CLASS_RECORDS_KEY = "math_3d_island_local_class_records_v1";

class FirebaseService {
  constructor() {
    this.enabled = isFirebaseConfigured();
    this.app = null;
    this.auth = null;
    this.db = null;
    this.sdk = null;
    this.initialized = false;
    this.currentUser = null;
  }

  async init() {
    if (this.initialized) return this.enabled;
    this.initialized = true;

    if (!this.enabled) {
      this.ensureDefaultLocalRoster();
      return false;
    }

    try {
      const [appMod, authMod, fsMod] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")
      ]);

      this.sdk = { ...appMod, ...authMod, ...fsMod };
      this.app = appMod.initializeApp(FIREBASE_CONFIG);
      this.auth = authMod.getAuth(this.app);
      this.db = fsMod.getFirestore(this.app);

      authMod.onAuthStateChanged(this.auth, user => {
        this.currentUser = user || null;
      });

      return true;
    } catch (err) {
      console.warn("[FirebaseService] SDK 載入失敗，自動切換為本機離線模式:", err);
      this.enabled = false;
      this.ensureDefaultLocalRoster();
      return false;
    }
  }

  ensureDefaultLocalRoster() {
    try {
      const existing = localStorage.getItem(LOCAL_ROSTER_KEY);
      if (!existing) {
        // 本機離線測試預設提供一個範例班級，教師可在戰情室隨時新增/修改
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

  isTeacherUser(user = this.currentUser) {
    if (!user || user.isAnonymous || !user.email) return false;
    return TEACHER_EMAILS.map(e => e.toLowerCase()).includes(user.email.toLowerCase());
  }

  getTeacherInfo() {
    if (!this.isTeacherUser()) return null;
    return {
      uid: this.currentUser.uid,
      email: this.currentUser.email,
      displayName: this.currentUser.displayName || this.currentUser.email
    };
  }

  async ensureStudentAnonymousAuth() {
    await this.init();
    if (!this.enabled || !this.auth) return { uid: "local-anon-uid" };

    if (this.auth.currentUser) {
      return this.auth.currentUser;
    }
    const cred = await this.sdk.signInAnonymously(this.auth);
    this.currentUser = cred.user;
    return cred.user;
  }

  async signInTeacherWithGoogle() {
    await this.init();
    if (!this.enabled || !this.auth) {
      throw new Error("FIREBASE_NOT_CONFIGURED");
    }
    const provider = new this.sdk.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const cred = await this.sdk.signInWithPopup(this.auth, provider);
    this.currentUser = cred.user;

    if (!this.isTeacherUser(cred.user)) {
      await this.sdk.signOut(this.auth);
      this.currentUser = null;
      throw new Error("NOT_TEACHER_ALLOWLIST");
    }
    return this.getTeacherInfo();
  }

  async signOutTeacher() {
    if (this.enabled && this.auth) {
      await this.sdk.signOut(this.auth);
      this.currentUser = null;
    }
  }

  /**
   * 讀取老師已開設的班級與座號名冊 (無學生姓名)
   */
  async fetchRoster(season = "final") {
    await this.init();
    if (!this.enabled || !this.db) {
      try {
        const raw = localStorage.getItem(LOCAL_ROSTER_KEY);
        const map = raw ? JSON.parse(raw) : {};
        return Object.values(map).sort((a, b) => a.classId.localeCompare(b.classId));
      } catch (e) {
        return [];
      }
    }

    await this.ensureStudentAnonymousAuth();
    const colRef = this.sdk.collection(this.db, "seasons", season, "roster");
    const snap = await this.sdk.getDocs(colRef);
    const list = [];
    snap.forEach(docSnap => list.push(docSnap.data()));
    return list.sort((a, b) => String(a.classId).localeCompare(String(b.classId)));
  }

  /**
   * 教師開設或更新班級與座號範圍
   */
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

    if (!this.enabled || !this.db) {
      const raw = localStorage.getItem(LOCAL_ROSTER_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[cleanClassId] = payload;
      localStorage.setItem(LOCAL_ROSTER_KEY, JSON.stringify(map));
      return payload;
    }

    if (!this.isTeacherUser()) {
      throw new Error("TEACHER_AUTH_REQUIRED");
    }

    const docRef = this.sdk.doc(this.db, "seasons", season, "roster", cleanClassId);
    await this.sdk.setDoc(docRef, {
      ...payload,
      createdBy: this.currentUser.uid,
      updatedAt: this.sdk.serverTimestamp()
    }, { merge: true });
    return payload;
  }

  /**
   * 教師刪除班級名冊
   */
  async deleteClassRoster(season = "final", classId) {
    await this.init();
    const cleanClassId = String(classId).trim();
    if (!this.enabled || !this.db) {
      const raw = localStorage.getItem(LOCAL_ROSTER_KEY);
      const map = raw ? JSON.parse(raw) : {};
      delete map[cleanClassId];
      localStorage.setItem(LOCAL_ROSTER_KEY, JSON.stringify(map));
      return;
    }
    if (!this.isTeacherUser()) throw new Error("TEACHER_AUTH_REQUIRED");
    await this.sdk.deleteDoc(this.sdk.doc(this.db, "seasons", season, "roster", cleanClassId));
  }

  /**
   * 同步單一學生（班級＋座號）成績與逐題答題紀錄
   */
  async syncStudentProgress(season = "final", record) {
    await this.init();
    if (!record || !record.classId || !record.seatNumber) return;

    const seatNum = parseInt(record.seatNumber, 10);
    const key = `${record.classId}_${String(seatNum).padStart(2, "0")}`;

    // 一律同步寫入本機班級彙整快取（供離線或單機演示即時查看）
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

    if (!this.enabled || !this.db) return;

    try {
      const user = await this.ensureStudentAnonymousAuth();
      const docId = `${String(seatNum).padStart(2, "0")}_${user.uid.slice(0, 8)}`;
      const docRef = this.sdk.doc(this.db, "seasons", season, "classes", record.classId, "students", docId);
      await this.sdk.setDoc(docRef, {
        ownerUid: user.uid,
        classId: String(record.classId),
        seatNumber: seatNum,
        levelStars: record.levelStars || {},
        unitScores: record.unitScores || {},
        totalScore: Number(record.totalScore || 0),
        clearedCount: Number(record.clearedCount || 0),
        attemptLogs: (record.attemptLogs || []).slice(-250),
        updatedAt: this.sdk.serverTimestamp()
      }, { merge: true });
    } catch (err) {
      console.warn("[FirebaseService] 寫入 Firestore 失敗（已保留本機存檔）:", err);
    }
  }

  /**
   * 教師讀取全班／各班學生成績與答題紀錄
   */
  async fetchAllStudentRecords(season = "final", classFilter = "ALL") {
    await this.init();

    if (!this.enabled || !this.db) {
      try {
        const raw = localStorage.getItem(LOCAL_CLASS_RECORDS_KEY);
        const all = raw ? JSON.parse(raw) : {};
        const seasonMap = all[season] || {};
        return Object.values(seasonMap).filter(r => classFilter === "ALL" || r.classId === classFilter);
      } catch (e) {
        return [];
      }
    }

    if (!this.isTeacherUser()) {
      throw new Error("TEACHER_AUTH_REQUIRED");
    }

    const roster = await this.fetchRoster(season);
    const targetClasses = classFilter === "ALL"
      ? roster.map(r => r.classId)
      : [classFilter];

    const results = [];
    for (const cid of targetClasses) {
      const colRef = this.sdk.collection(this.db, "seasons", season, "classes", cid, "students");
      const snap = await this.sdk.getDocs(colRef);
      snap.forEach(docSnap => {
        const data = docSnap.data();
        results.push({
          ...data,
          updatedAt: data.updatedAt && data.updatedAt.toDate ? data.updatedAt.toDate().toISOString() : (data.updatedAt || "")
        });
      });
    }
    return results;
  }
}

export const firebaseService = new FirebaseService();

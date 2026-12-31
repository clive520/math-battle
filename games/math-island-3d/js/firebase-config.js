/**
 * Firebase 專案設定與教師白名單
 *
 * 【啟用雲端同步與教師 Google 登入步驟】
 * 1. 前往 Firebase Console (https://console.firebase.google.com/) 建立專案
 * 2. 啟用 Authentication -> Sign-in method：開啟「匿名 (Anonymous)」與「Google」
 * 3. 在 Authentication -> Settings -> Authorized domains 加入：
 *    - localhost
 *    - 您的 GitHub Pages 網域 (例如 clive520.github.io)
 * 4. 啟用 Cloud Firestore，並將專案根目錄的 firestore.rules 部署至規則分頁
 * 5. 將網頁應用程式的 firebaseConfig 貼到下方，並將教師 Gmail 加入 TEACHER_EMAILS
 */

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDm2MCsTFcQjQx-J-YZyV9tFCI_RT0xWps",
  authDomain: "my-teaching-tools-235a0.firebaseapp.com",
  projectId: "my-teaching-tools-235a0",
  storageBucket: "my-teaching-tools-235a0.firebasestorage.app",
  messagingSenderId: "607804261156",
  appId: "1:607804261156:web:bca3b440fb00f7a3f729b1"
};

/**
 * 允許登入「教師戰情室」讀取全班成績與開設班級的教師 Gmail 白名單
 * （請同步更新根目錄 firestore.rules 中的 isTeacher() 允許清單）
 */
export const TEACHER_EMAILS = [
  "clive520@gmail.com"
];

export function isFirebaseConfigured() {
  return Boolean(
    FIREBASE_CONFIG &&
    FIREBASE_CONFIG.apiKey &&
    FIREBASE_CONFIG.apiKey !== "YOUR_API_KEY" &&
    FIREBASE_CONFIG.projectId &&
    FIREBASE_CONFIG.projectId !== "YOUR_PROJECT_ID"
  );
}

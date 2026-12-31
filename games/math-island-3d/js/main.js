/**
 * 3D 數學立體群島大冒險 - 主程式控制器與狀態中樞
 * 支援雙季別切換：
 *  - midterm: 第一次定期評量（第 1～5 單元）
 *  - final: 期末考複習（第 6～9 單元，五合一防猜互動題型＋Firebase 成績紀錄＋教師戰情室）
 */

import { WorldScene } from "./3d/scene.js";
import { IslandsBuilder } from "./3d/islands.js";
import { CameraFlightController } from "./3d/camera-controls.js";
import { LevelMarkers } from "./3d/markers.js";
import { GameHUD } from "./ui/hud.js";
import { QuizModal } from "./ui/modal.js";
import { VictoryCelebration } from "./ui/victory.js";
import { StudentCheckinModal, ReportModal, computeStudentSummary } from "./ui/report-modal.js";
import { TeacherWarRoom } from "./ui/war-room.js";
import { QUESTIONS_DATA, ISLANDS_METADATA } from "./data/questions.js";
import { FINAL_QUESTIONS_DATA, FINAL_ISLANDS_METADATA, instantiateQuestion } from "./data/questions-final.js";
import { sheetsService } from "./sheets-service.js";
import { sound } from "./audio.js";
import { i18n } from "./i18n.js";

class GameProgress {
  constructor(season = "midterm") {
    this.setSeason(season);
  }

  setSeason(season) {
    this.season = season;
    this.storageKey = season === "final"
      ? "math_3d_island_final_v1"
      : "math_3d_island_save_free_v2";
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          levelStars: parsed.levelStars || {},
          attemptLogs: parsed.attemptLogs || [],
          identity: parsed.identity || { classId: "", className: "", seatNumber: 0 }
        };
      }
    } catch (e) {}

    return {
      levelStars: {},
      attemptLogs: [],
      identity: { classId: "", className: "", seatNumber: 0 }
    };
  }

  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.data));
    } catch (e) {}
  }

  getIdentity() {
    return this.data.identity || { classId: "", className: "", seatNumber: 0 };
  }

  setIdentity(identity) {
    this.data.identity = identity;
    this.save();
  }

  isLevelUnlocked() {
    return true;
  }

  getLevelStars(levelId) {
    return this.data.levelStars[levelId] || 0;
  }

  getAttemptLogs() {
    return this.data.attemptLogs || [];
  }

  logAttempt(entry) {
    if (!this.data.attemptLogs) this.data.attemptLogs = [];
    this.data.attemptLogs.push(entry);
    if (this.data.attemptLogs.length > 300) {
      this.data.attemptLogs = this.data.attemptLogs.slice(-300);
    }
    this.save();
  }

  completeLevel(levelId, stars) {
    const currentStars = this.data.levelStars[levelId] || 0;
    this.data.levelStars[levelId] = Math.max(currentStars, stars);
    this.save();
  }

  getClearedCount() {
    return Object.keys(this.data.levelStars).filter(id => this.data.levelStars[id] > 0).length;
  }

  getTotalStars() {
    return Object.values(this.data.levelStars).reduce((sum, s) => sum + s, 0);
  }

  reset() {
    this.data.levelStars = {};
    this.data.attemptLogs = [];
    this.save();
  }
}

class App {
  constructor() {
    const params = new URLSearchParams(window.location.search);
    this.season = params.get("season") === "final" ? "final" : "midterm";
    this.progress = new GameProgress(this.season);
    this.clock = new THREE.Clock();

    this.init();
  }

  getSeasonDatasets() {
    if (this.season === "final") {
      return {
        islandsMetadata: FINAL_ISLANDS_METADATA,
        questionsData: FINAL_QUESTIONS_DATA
      };
    }
    return {
      islandsMetadata: ISLANDS_METADATA,
      questionsData: QUESTIONS_DATA
    };
  }

  init() {
    const canvasContainer = document.getElementById("canvasContainer");
    const hudContainer = document.getElementById("hudContainer");
    const modalContainer = document.getElementById("modalContainer");
    const victoryContainer = document.getElementById("victoryContainer");

    const { islandsMetadata, questionsData } = this.getSeasonDatasets();

    // 1. 啟動 Three.js 場景
    this.scene = new WorldScene(canvasContainer);

    // 2. 構建主題幾何島嶼
    this.islands = new IslandsBuilder(this.scene.scene, islandsMetadata);

    // 3. 相機俯衝運鏡控制器
    this.cameraFlight = new CameraFlightController(this.scene.camera, this.scene.controls);

    // 4. 建立關卡 3D 浮標與島嶼點擊放大監聽
    this.markers = new LevelMarkers(
      this.scene.scene,
      this.scene.camera,
      this.scene.renderer.domElement,
      this.islands,
      (question, markerPos) => this.onSelectLevelMarker(question, markerPos),
      islandMeta => this.onSelectIslandMesh(islandMeta),
      questionsData,
      islandsMetadata
    );
    this.markers.updateProgress(this.progress);
    this.updateIslandConquestBeacons();

    // 5. 初始化報到卡、個人成績單、教師戰情室
    this.checkinModal = new StudentCheckinModal(document.body, identity => {
      this.progress.setIdentity(identity);
      this.hud.updateStats(this.progress);
      this.syncCloudProgress();
      this.hud.showToast(`🎒 已報到：${identity.classId}班 ${String(identity.seatNumber).padStart(2, "0")}號`, "success");
    });

    this.reportModal = new ReportModal(document.body);
    this.warRoom = new TeacherWarRoom(document.body, () => {
      this.hud.showToast("🏫 班級座號名冊已更新！", "info");
    });

    // 6. 初始化 HUD 介面
    this.hud = new GameHUD(hudContainer, {
      onToggleSeason: () => this.toggleSeason(),
      onOpenCheckin: () => this.checkinModal.open(this.season, this.progress.getIdentity()),
      onOpenReport: () => {
        const ds = this.getSeasonDatasets();
        this.reportModal.open(this.progress, ds.questionsData, ds.islandsMetadata);
      },
      onOpenWarRoom: () => {
        const ds = this.getSeasonDatasets();
        this.warRoom.open(this.season, ds.questionsData, ds.islandsMetadata);
      },
      onToggleLanguage: () => {
        const newLang = i18n.toggle();
        this.hud.render();
        this.hud.bindEvents();
        this.hud.updateStats(this.progress);
        this.hud.setActiveIsland(this.hud.currentIslandId);
        this.victory.render();
        this.victory.bindEvents();

        if (this.modal.isOpen() && this.modal.currentQuestion) {
          const currentStars = this.progress.getLevelStars(this.modal.currentQuestion.id);
          this.modal.open(this.modal.currentQuestion, currentStars);
        }

        const toastMsg = newLang === "en" ? "🌐 Switched to: English" : "🌐 已切換為：繁體中文";
        this.hud.showToast(toastMsg, "info");
      },
      onResetCamera: () => this.cameraFlight.flyToOverview(),
      onChangeTimeMode: mode => this.scene.setTimeMode(mode),
      onSelectIsland: islandId => {
        const ds = this.getSeasonDatasets();
        const meta = ds.islandsMetadata.find(i => i.id === islandId);
        if (meta) {
          this.cameraFlight.flyToIsland(meta.islandPos);
        }
      },
      onDirectOpenLevel: levelId => {
        const ds = this.getSeasonDatasets();
        const qDef = ds.questionsData.find(item => item.id === levelId);
        if (qDef) {
          sound.playClick();
          const currentStars = this.progress.getLevelStars(qDef.id);
          const qInstance = instantiateQuestion(qDef);
          this.modal.open(qInstance, currentStars);
        }
      }
    }, {
      season: this.season,
      islandsMetadata,
      questionsData
    });
    this.hud.updateStats(this.progress);

    // 7. 初始化試煉視窗與結業證書典禮
    this.modal = new QuizModal(
      modalContainer,
      (levelId, stars) => this.onLevelCompleted(levelId, stars),
      attemptEntry => {
        this.progress.logAttempt(attemptEntry);
        this.syncCloudProgress(attemptEntry);
      }
    );

    this.victory = new VictoryCelebration(victoryContainer, () => {
      this.progress.reset();
      this.markers.updateProgress(this.progress);
      this.hud.updateStats(this.progress);
      this.updateIslandConquestBeacons();
      this.cameraFlight.flyToOverview();
    });

    // 8. 期末模式若尚未報到班級座號，主動引導學生點選班級與座號
    sheetsService.init().then(() => {
      const ident = this.progress.getIdentity();
      if (this.season === "final" && (!ident || !ident.classId || !ident.seatNumber)) {
        setTimeout(() => {
          this.checkinModal.open(this.season, ident);
        }, 600);
      }
    });

    // 9. 開啟動畫渲染迴圈
    this.animate();
  }

  toggleSeason() {
    this.season = this.season === "final" ? "midterm" : "final";
    this.progress.setSeason(this.season);
    const { islandsMetadata, questionsData } = this.getSeasonDatasets();

    this.islands.rebuild(islandsMetadata);
    this.markers.rebuild(questionsData, islandsMetadata);
    this.markers.updateProgress(this.progress);
    this.updateIslandConquestBeacons();

    this.hud.setSeasonData(this.season, islandsMetadata, questionsData);
    this.hud.updateStats(this.progress);
    this.cameraFlight.flyToOverview(1000);

    const msg = this.season === "final"
      ? "🚀 已切換至：期末考複習群島（第 6～9 單元）"
      : "📚 已切換至：期中評量群島（第 1～5 單元）";
    this.hud.showToast(msg, "info");
  }

  syncCloudProgress(latestAttempt = null) {
    const ident = this.progress.getIdentity();
    if (!ident || !ident.classId || !ident.seatNumber) return;
    const { islandsMetadata, questionsData } = this.getSeasonDatasets();
    const summary = computeStudentSummary(this.progress, questionsData, islandsMetadata);

    const unitSimple = {};
    Object.keys(summary.unitScores).forEach(uid => {
      const u = summary.unitScores[uid];
      unitSimple[uid] = u.max > 0 ? Math.round((u.earned / u.max) * 100) : 0;
    });

    sheetsService.syncStudentProgress(this.season, {
      classId: ident.classId,
      seatNumber: ident.seatNumber,
      levelStars: this.progress.data.levelStars,
      unitScores: unitSimple,
      totalScore: summary.totalScore,
      clearedCount: summary.clearedCount,
      attemptLogs: this.progress.getAttemptLogs()
    }, latestAttempt);
  }

  updateIslandConquestBeacons() {
    const { islandsMetadata, questionsData } = this.getSeasonDatasets();
    islandsMetadata.forEach(meta => {
      const unitQs = questionsData.filter(q => q.unitId === meta.id);
      const isConquered = unitQs.length > 0 && unitQs.every(q => this.progress.getLevelStars(q.id) > 0);
      this.islands.setIslandConquered(meta.id, isConquered);
    });
  }

  onSelectIslandMesh(islandMeta) {
    sound.playClick();
    this.hud.setActiveIsland(islandMeta.id);
    this.cameraFlight.flyToIsland(islandMeta.islandPos, 1400);
    const islandName = i18n.getLang() === "en" ? (islandMeta.name_en || islandMeta.name) : islandMeta.name;
    this.hud.showToast(i18n.t("focusToast", { id: islandMeta.id, name: islandName }), "info");
  }

  onSelectLevelMarker(questionDef, markerPos) {
    sound.playClick();
    this.cameraFlight.flyToMarker(markerPos, 900);

    setTimeout(() => {
      const currentStars = this.progress.getLevelStars(questionDef.id);
      const qInstance = instantiateQuestion(questionDef);
      this.modal.open(qInstance, currentStars);
    }, 380);
  }

  onLevelCompleted(levelId, stars) {
    this.progress.completeLevel(levelId, stars);
    this.markers.updateProgress(this.progress);
    this.hud.updateStats(this.progress);
    this.updateIslandConquestBeacons();
    this.syncCloudProgress();

    const { questionsData } = this.getSeasonDatasets();
    const clearedCount = this.progress.getClearedCount();

    if (clearedCount >= questionsData.length) {
      setTimeout(() => {
        this.victory.show(this.progress.getTotalStars());
      }, 500);
    } else {
      this.hud.showToast(`🎉 你答對了！獲得 ${stars} 顆星！累計已完成 ${clearedCount} / ${questionsData.length} 關！`, "success");
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const delta = this.clock.getDelta();
    const elapsedTime = this.clock.getElapsedTime();

    this.cameraFlight.update();
    this.scene.update(delta);
    this.islands.update(elapsedTime);
    this.markers.update(elapsedTime);
    this.scene.render();
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new App();
});

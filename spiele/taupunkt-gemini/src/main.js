// Haupt-Einstiegspunkt für TAUPUNKT — verbindet Simulation, 3D-Welt, Steuerung, echten Klang, UI, Speichern & SW
import { STORAGE_KEYS, GAME_VERSION } from './version.js';
import {
  createInitialState,
  computeRoomClimates,
  getOutsideConditions,
  detectRoomAt,
  markPlayerPosition,
  cycleMechanism,
  buyGood,
  placeCarriedOrNewOnShelf,
  moveGoodToInventory,
  careForBatch,
  harvestBatch,
  unlockRoom,
  refillIce,
  repairWallCrack,
  advancePhase,
  migrateSave,
  decodeBackupCode,
} from './simulation.js';
import { CellarWorld3D } from './world3d.js';
import { PlayerControls } from './controls.js';
import { CellarAudio } from './audio.js';
import { CellarUI } from './ui.js';

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.save);
    if (!raw) return null;
    return migrateSave(JSON.parse(raw));
  } catch {
    return null;
  }
}

function saveStateNow(state) {
  try {
    localStorage.setItem(STORAGE_KEYS.save, JSON.stringify(state));
  } catch {
    // Safari Private Mode o. ä.
  }
}

function loadSettings() {
  const defaults = { muted: false, leftHanded: false, sensitivity: 1.0, quality: 'auto' };
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return defaults;
}

function saveSettings(cfg) {
  try {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

class TaupunktApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.audio = new CellarAudio();
    this.settings = loadSettings();

    const loaded = loadSavedState();
    this.hasExistingSave = !!loaded;
    this.state = loaded || createInitialState();
    this.outside = getOutsideConditions(this.state);
    this.climates = computeRoomClimates(this.state);
    this.started = false;
    this.advancing = false;
    this.lastRoomId = detectRoomAt(this.state.player.x, this.state.player.z);
    this.focusedTarget = null;
    this.prevCondensation = this.climates.vorkeller.condensation || this.climates.hauptgewoelbe.condensation;

    this.world = new CellarWorld3D(this.canvas);
    this.world.setPlayerPose(
      this.state.player.x,
      this.state.player.z,
      this.state.player.yaw,
      this.state.player.pitch
    );
    this.world.stepCallback = () => {
      this.audio.play('footstep', { volume: 0.36, rateJitter: 0.1 });
    };

    this.ui = new CellarUI({
      getState: () => this.state,
      getClimates: () => this.climates,
      getSettings: () => this.settings,
      onStartPlay: () => this.startGame(false),
      onStartNewGame: () => this.startGame(true),
      onModalVisibilityChange: (open) => {
        this.controls.setEnabled(this.started && !open);
      },
      onCycleMechanism: (id) => this.handleCycleMechanism(id),
      onBuyGood: (goodId) => this.handleBuyGood(goodId),
      onPlaceOnShelf: (slotId, invIdx) => this.handlePlaceOnShelf(slotId, invIdx),
      onPickupBatch: (slotId) => this.handlePickupBatch(slotId),
      onCareBatch: (slotId) => this.handleCareBatch(slotId),
      onHarvestBatch: (slotId) => this.handleHarvestBatch(slotId),
      onUnlockRoom: (roomId) => this.handleUnlockRoom(roomId),
      onRefillIce: () => this.handleRefillIce(),
      onRepairCrack: () => this.handleRepairCrack(),
      onToggleLantern: () => this.handleToggleLantern(),
      onAdvancePhase: () => this.handleAdvancePhase(),
      onRestoreBackupCode: (code) => this.handleRestoreBackupCode(code),
      onUpdateSettings: (patch) => this.applySettings(patch),
      onDismissPwaTip: () => {
        try {
          localStorage.setItem(STORAGE_KEYS.pwaDismissed, '1');
        } catch {
          // ignore
        }
      },
    });

    this.controls = new PlayerControls(this.canvas, {
      onTapWorld: (clientX, clientY) => this.handleTapWorld(clientX, clientY),
      onInteractKey: () => this.handleQuickInteract(),
      onLanternToggle: () => this.handleToggleLantern(),
      onAnyGesture: () => {
        this.audio.unlock();
        this.ui.hideTouchZoneHint();
      },
    });
    this.controls.setEnabled(false);

    this.applySettings(this.settings, false);
    this.ui.configureTitleScreen(this.hasExistingSave);
    this.refreshWorldAndHud();

    window.addEventListener('resize', () => this.world.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.world.resize(), 120));

    // Safari-Schutz: Bei Tab-Wechsel oder Schließen sofort speichern!
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.persist();
    });
    window.addEventListener('pagehide', () => this.persist());

    // Service Worker registrieren (nur für spiele/taupunkt-gemini/)
    this.registerServiceWorker();

    // Saubere Prüf-Schnittstelle für automatische Browser-Tests & Messungen
    window.__TAUPUNKT__ = {
      version: GAME_VERSION,
      getState: () => this.state,
      getClimates: () => this.climates,
      getFps: () => this.world.currentFps,
      getQuality: () => this.world.qualityTier,
      getAudioLog: () => this.audio.playLog,
      loadStateObject: (obj) => {
        const migrated = migrateSave(obj);
        if (!migrated) return false;
        this.state = migrated;
        this.world.setPlayerPose(
          this.state.player.x,
          this.state.player.z,
          this.state.player.yaw,
          this.state.player.pitch
        );
        this.refreshWorldAndHud();
        this.persist();
        return true;
      },
      setPose: (x, z, yaw, pitch = -0.05) => {
        this.world.setPlayerPose(x, z, yaw, pitch);
        markPlayerPosition(this.state, x, z, yaw, pitch);
        this.refreshWorldAndHud();
      },
    };

    this.lastTime = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              nw.postMessage({ type: 'SKIP_WAITING' });
              this.ui.showToast('Neue Fassung von TAUPUNKT geladen — bereit beim nächsten Start.', 5000);
            }
          });
        });
      })
      .catch(() => {
        // Auf file:// oder ohne HTTPS still überspringen
      });
  }

  applySettings(patch, persistFlag = true) {
    this.settings = { ...this.settings, ...patch };
    this.audio.setMuted(this.settings.muted);
    this.controls.setLeftHanded(this.settings.leftHanded);
    this.controls.setSensitivity(this.settings.sensitivity);
    if (this.settings.quality === 'auto') {
      this.world.autoQuality = true;
    } else {
      this.world.autoQuality = false;
      this.world.setQualityTier(this.settings.quality);
    }
    if (persistFlag) saveSettings(this.settings);
  }

  startGame(fresh) {
    this.audio.unlock();
    if (fresh) {
      this.state = createInitialState();
      this.persist();
    }
    this.world.setPlayerPose(
      this.state.player.x,
      this.state.player.z,
      this.state.player.yaw,
      this.state.player.pitch
    );
    this.started = true;
    this.ui.hideTitleScreen();
    this.controls.setEnabled(true);
    this.refreshWorldAndHud();
    this.audio.play('wood_hatch', { volume: 0.4 });
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      this.ui.showTouchZoneHint();
    }
    this.maybeShowPwaTip();
  }

  maybeShowPwaTip() {
    if (this.state.tutorial && this.state.tutorial.active) return;
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (isStandalone) return;
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(STORAGE_KEYS.pwaDismissed) === '1';
    } catch {
      dismissed = false;
    }
    if (!dismissed) {
      this.ui.showPwaTip();
    }
  }

  persist() {
    markPlayerPosition(
      this.state,
      this.world.playerPos.x,
      this.world.playerPos.z,
      this.world.yaw,
      this.world.pitch
    );
    saveStateNow(this.state);
  }

  refreshWorldAndHud() {
    this.outside = getOutsideConditions(this.state);
    this.climates = computeRoomClimates(this.state);
    this.world.syncState(this.state, this.outside, this.climates);
    const roomId = detectRoomAt(this.world.playerPos.x, this.world.playerPos.z);
    this.ui.updateHud(this.state, roomId, this.outside, this.climates, this.world.yaw);

    const nowCond = this.climates.vorkeller.condensation || this.climates.hauptgewoelbe.condensation;
    if (nowCond && !this.prevCondensation && this.started) {
      this.audio.play('dew_warning', { volume: 0.55 });
    }
    this.prevCondensation = nowCond;
  }

  // Direktes Antippen / Klicken auf ein 3D-Objekt im Raum
  handleTapWorld(clientX, clientY) {
    if (!this.started || this.ui.modalOpen) return;
    const rect = this.canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ndcY = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    const hit = this.world.pickInteractable(ndcX, ndcY, 5.2);
    if (hit) {
      this.executeDefaultAction(hit);
    }
  }

  handleQuickInteract() {
    if (!this.started || this.ui.modalOpen) return;
    const target = this.world.findFocusTarget() || this.focusedTarget;
    if (target) {
      this.executeDefaultAction(target);
    }
  }

  executeDefaultAction(target) {
    if (target.type === 'mechanism') {
      this.handleCycleMechanism(target.id);
    } else if (target.type === 'board') {
      this.ui.openModal('orders', 'auftraege');
    } else if (target.type === 'clock') {
      this.handleAdvancePhase();
    } else if (target.type === 'barrier') {
      this.ui.openModal('orders', 'ausbau');
    } else if (target.type === 'crack') {
      this.handleRepairCrack();
    } else if (target.type === 'shelf') {
      const batch = this.state.shelves[target.id];
      if (!batch) {
        if (this.state.inventory.length === 1) {
          this.handlePlaceOnShelf(target.id, 0);
        } else if (this.state.inventory.length > 1) {
          this.ui.openShelfPickerModal(target.id);
        } else {
          this.ui.openModal('orders', 'markt');
        }
      } else if (batch.ready) {
        this.handleHarvestBatch(target.id);
      } else if (batch.careNeeded && !batch.careDone) {
        this.handleCareBatch(target.id);
      } else {
        this.ui.openBatchInspectModal(target.id);
      }
    }
  }

  handleCycleMechanism(mechId) {
    const res = cycleMechanism(this.state, mechId);
    if (!res.ok) {
      this.ui.showToast(res.reason);
      return;
    }
    if (mechId === 'eichentuer') this.audio.play('oak_door', { volume: 0.65 });
    else if (mechId === 'sicker_schleuse') this.audio.play('water_sluice', { volume: 0.62 });
    else if (mechId === 'kuehldom_luke') this.audio.play('ice_crunch', { volume: 0.62 });
    else this.audio.play('wood_hatch', { volume: 0.68 });

    this.ui.showToast(res.message);
    this.refreshWorldAndHud();
    this.persist();
  }

  handleBuyGood(goodId) {
    const res = buyGood(this.state, goodId);
    if (!res.ok) {
      this.ui.showToast(res.reason);
      return;
    }
    this.audio.play('wood_hatch', { volume: 0.52 });
    this.ui.showToast(res.message);
    this.refreshWorldAndHud();
    this.persist();
  }

  handlePlaceOnShelf(slotId, invIdx) {
    const res = placeCarriedOrNewOnShelf(this.state, slotId, invIdx);
    if (!res.ok) {
      this.ui.showToast(res.reason);
      return;
    }
    this.audio.play('barrel_tap', { volume: 0.65 });
    this.ui.showToast(res.message);
    this.refreshWorldAndHud();
    this.persist();
  }

  handlePickupBatch(slotId) {
    const res = moveGoodToInventory(this.state, slotId);
    if (!res.ok) {
      this.ui.showToast(res.reason);
      return;
    }
    this.audio.play('wood_hatch', { volume: 0.55 });
    this.ui.showToast(res.message);
    this.refreshWorldAndHud();
    this.persist();
  }

  handleCareBatch(slotId) {
    const res = careForBatch(this.state, slotId);
    if (!res.ok) {
      this.ui.showToast(res.reason);
      return;
    }
    this.audio.play('barrel_tap', { volume: 0.65, rateJitter: 0.06 });
    this.ui.showToast(res.message);
    this.refreshWorldAndHud();
    this.persist();
  }

  handleHarvestBatch(slotId) {
    const res = harvestBatch(this.state, slotId);
    if (!res.ok) {
      this.ui.showToast(res.reason);
      return;
    }
    this.audio.play('glass_reward', { volume: 0.72 });
    this.refreshWorldAndHud();
    this.persist();
    this.ui.openHarvestResultModal(res);
    this.maybeShowPwaTip();
  }

  handleUnlockRoom(roomId) {
    const res = unlockRoom(this.state, roomId);
    if (!res.ok) {
      this.ui.showToast(res.reason);
      return;
    }
    this.audio.play('oak_door', { volume: 0.72 });
    this.ui.showToast(res.message, 5000);
    this.refreshWorldAndHud();
    this.persist();
  }

  handleRefillIce() {
    const res = refillIce(this.state);
    if (!res.ok) {
      this.ui.showToast(res.reason);
      return;
    }
    this.audio.play('ice_crunch', { volume: 0.7 });
    this.ui.showToast(res.message);
    this.refreshWorldAndHud();
    this.persist();
  }

  handleRepairCrack() {
    const res = repairWallCrack(this.state);
    if (!res.ok) {
      this.ui.showToast(res.reason);
      return;
    }
    this.audio.play('wood_hatch', { volume: 0.72 });
    this.ui.showToast(res.message);
    this.refreshWorldAndHud();
    this.persist();
  }

  handleToggleLantern() {
    this.state.lanternDimmed = !this.state.lanternDimmed;
    this.audio.play('wood_hatch', { volume: 0.32 });
    this.ui.showToast(
      this.state.lanternDimmed
        ? 'Laterne abgeblendet — lichtscheue Kulturen gedeihen ruhiger.'
        : 'Laterne wieder hell aufgedreht.'
    );
    this.refreshWorldAndHud();
    this.persist();
  }

  async handleAdvancePhase() {
    if (this.advancing) return;
    this.advancing = true;
    this.controls.setEnabled(false);
    this.audio.play('phase_chime', { volume: 0.58 });

    const res = advancePhase(this.state);
    await this.ui.playPhaseCurtain(res.outside);

    this.refreshWorldAndHud();
    this.persist();
    for (const n of res.notices.slice(0, 2)) {
      this.ui.showToast(n, 4500);
    }
    if (this.climates.vorkeller.condensation || this.climates.hauptgewoelbe.condensation) {
      this.audio.play('dew_warning', { volume: 0.58 });
    }
    if (res.yearReport) {
      this.audio.play('glass_reward', { volume: 0.72 });
      this.ui.openYearReportModal(res.yearReport);
    }
    this.advancing = false;
    if (!this.ui.modalOpen) this.controls.setEnabled(true);
  }

  handleRestoreBackupCode(codeStr) {
    const res = decodeBackupCode(codeStr);
    if (!res.ok) return res;
    this.state = res.state;
    this.world.setPlayerPose(
      this.state.player.x,
      this.state.player.z,
      this.state.player.yaw,
      this.state.player.pitch
    );
    this.refreshWorldAndHud();
    this.persist();
    this.ui.showToast('Spielstand aus Sicherungscode geladen!', 4200);
    return { ok: true };
  }

  loop(now) {
    const dt = (now - this.lastTime) / 1000;
    this.lastTime = now;

    if (!this.started) {
      // Sanftes Atmen der Kamera auf dem Titelbildschirm
      const gentleYaw = Math.sin(now * 0.0003) * 0.14;
      this.world.setPlayerPose(0, 1.55, gentleYaw, -0.04);
      this.world.update(dt, { forward: 0, strafe: 0, dYaw: 0, dPitch: 0 }, this.state, this.climates);
      requestAnimationFrame(this.loop);
      return;
    }

    const input = this.ui.modalOpen
      ? { forward: 0, strafe: 0, dYaw: 0, dPitch: 0 }
      : this.controls.sample(dt);

    const prevTutStep = this.state.tutorial?.step;
    this.world.update(dt, input, this.state, this.climates);

    markPlayerPosition(
      this.state,
      this.world.playerPos.x,
      this.world.playerPos.z,
      this.world.yaw,
      this.world.pitch
    );
    this.ui.updateCompass(this.world.yaw);

    const roomId = detectRoomAt(this.world.playerPos.x, this.world.playerPos.z);
    if (roomId !== this.lastRoomId || this.state.tutorial?.step !== prevTutStep) {
      this.lastRoomId = roomId;
      this.refreshWorldAndHud();
      this.persist();
    }

    if (this.ui.modalOpen) {
      this.focusedTarget = null;
    } else if (!this.lastFocusCheck || now - this.lastFocusCheck >= 80) {
      this.lastFocusCheck = now;
      this.focusedTarget = this.world.findFocusTarget();
    }
    this.world.setHighlightedTarget(this.focusedTarget);
    this.ui.updateFocusContext(this.focusedTarget, this.state, this.climates);

    requestAnimationFrame(this.loop);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new TaupunktApp();
});

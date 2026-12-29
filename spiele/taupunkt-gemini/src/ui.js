// Benutzeroberfläche für TAUPUNKT: Messing-Instrumente, Kontext-Aktionen, Auftragsbrett, Kellerbuch & Sicherung
import { ROOMS, SHELF_SLOTS, GOODS, MECHANISMS } from './data.js';
import {
  getOutsideConditions,
  getWeatherForDay,
  getSlotClimate,
  evaluateFit,
  getTutorialHint,
  getAttentionCounts,
  getCompletedChallenges,
  encodeBackupCode,
} from './simulation.js';
import { GAME_VERSION } from './version.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtAirflow(a) {
  if (a < 0.2) return 'Still';
  if (a < 0.5) return 'Sanft';
  if (a < 0.78) return 'Frisch';
  return 'Stark';
}

function fmtCompass(yaw) {
  const dirs = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  const deg = (((-yaw * 180) / Math.PI) % 360 + 360) % 360;
  return dirs[Math.round(deg / 45) % 8];
}

function fmtGradeBadge(gradeId) {
  if (gradeId === 'raritaet') return 'Jahrgangs-Rarität';
  if (gradeId === 'meisterstueck') return 'Meisterstück';
  if (gradeId === 'landware') return 'Landware';
  return 'Notverwertung';
}

export class CellarUI {
  constructor(handlers) {
    this.h = handlers;
    this.modalOpen = false;
    this.activeModalKind = null;
    this.activeTab = null;
    this.lastContextKey = '';
    this.touchHintTimer = null;

    this.el = {
      hud: document.getElementById('hud'),
      titleOverlay: document.getElementById('title-overlay'),
      titleVersion: document.getElementById('title-version'),
      btnStartPlay: document.getElementById('btn-start-play'),
      btnNewGame: document.getElementById('btn-new-game'),
      crosshair: document.getElementById('crosshair'),

      hudCompass: document.getElementById('hud-compass'),
      hudRoom: document.getElementById('hud-room'),
      hudTemp: document.getElementById('hud-temp'),
      hudHum: document.getElementById('hud-hum'),
      hudAir: document.getElementById('hud-air'),
      hudDew: document.getElementById('hud-dew'),
      hudTaler: document.getElementById('hud-taler'),
      hudDate: document.getElementById('hud-date'),
      hudCarryText: document.getElementById('hud-carry-text'),
      bookDot: document.getElementById('book-dot'),

      tutBanner: document.getElementById('tutorial-banner'),
      tutStepBadge: document.getElementById('tut-step-badge'),
      tutText: document.getElementById('tut-text'),
      pwaTipBar: document.getElementById('pwa-tip-bar'),
      btnPwaOpen: document.getElementById('btn-pwa-open'),
      btnPwaDismiss: document.getElementById('btn-pwa-dismiss'),
      touchZoneHint: document.getElementById('touch-zone-hint'),
      toastStack: document.getElementById('toast-stack'),

      ctxCard: document.getElementById('context-card'),
      ctxTitle: document.getElementById('ctx-title'),
      ctxSub: document.getElementById('ctx-sub'),
      ctxActions: document.getElementById('ctx-actions'),

      btnOrders: document.getElementById('btn-orders'),
      btnBook: document.getElementById('btn-book'),
      btnMenu: document.getElementById('btn-menu'),
      btnLantern: document.getElementById('btn-lantern'),
      lanternLabel: document.getElementById('lantern-label'),
      btnAdvance: document.getElementById('btn-advance'),
      advanceLabel: document.getElementById('advance-label'),

      modalOverlay: document.getElementById('modal-overlay'),
      modalTitle: document.getElementById('modal-title'),
      modalTabs: document.getElementById('modal-tabs'),
      modalBody: document.getElementById('modal-body'),
      btnModalClose: document.getElementById('btn-modal-close'),

      curtain: document.getElementById('phase-curtain'),
      curtainTitle: document.getElementById('curtain-title'),
      curtainSub: document.getElementById('curtain-sub'),
    };

    if (this.el.titleVersion) {
      this.el.titleVersion.textContent = `Fassung ${GAME_VERSION}`;
    }
    this.bindStaticButtons();
  }

  bindStaticButtons() {
    this.el.btnStartPlay.addEventListener('click', () => this.h.onStartPlay());
    this.el.btnNewGame.addEventListener('click', () => this.h.onStartNewGame());
    this.el.btnOrders.addEventListener('click', () => this.openModal('orders', 'auftraege'));
    this.el.btnBook.addEventListener('click', () => this.openModal('book', 'klima'));
    this.el.btnMenu.addEventListener('click', () => this.openModal('menu', 'sicherung'));
    this.el.btnLantern.addEventListener('click', () => this.h.onToggleLantern());
    this.el.btnAdvance.addEventListener('click', () => this.h.onAdvancePhase());
    this.el.btnModalClose.addEventListener('click', () => this.closeModal());
    if (this.el.btnPwaOpen) {
      this.el.btnPwaOpen.addEventListener('click', () => {
        this.hidePwaTip();
        this.h.onDismissPwaTip();
        this.openModal('menu', 'hilfe');
      });
    }
    if (this.el.btnPwaDismiss) {
      this.el.btnPwaDismiss.addEventListener('click', () => {
        this.hidePwaTip();
        this.h.onDismissPwaTip();
      });
    }
    this.el.modalOverlay.addEventListener('click', (e) => {
      if (e.target === this.el.modalOverlay) this.closeModal();
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.modalOpen) {
        this.closeModal();
      }
    });
  }

  configureTitleScreen(hasExistingSave) {
    this.el.btnStartPlay.textContent = hasExistingSave ? 'Weiterspielen' : 'Hinabsteigen';
    this.el.btnNewGame.classList.toggle('hidden', !hasExistingSave);
  }

  hideTitleScreen() {
    this.el.titleOverlay.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
  }

  showTouchZoneHint() {
    if (!this.el.touchZoneHint) return;
    this.el.touchZoneHint.classList.remove('hidden', 'fading');
    if (this.touchHintTimer) clearTimeout(this.touchHintTimer);
    this.touchHintTimer = setTimeout(() => this.hideTouchZoneHint(), 4500);
  }

  hideTouchZoneHint() {
    if (!this.el.touchZoneHint || this.el.touchZoneHint.classList.contains('hidden')) return;
    this.el.touchZoneHint.classList.add('fading');
    setTimeout(() => this.el.touchZoneHint?.classList.add('hidden'), 450);
  }

  showPwaTip() {
    this.el.pwaTipBar?.classList.remove('hidden');
  }

  hidePwaTip() {
    this.el.pwaTipBar?.classList.add('hidden');
  }

  showToast(message, durationMs = 3800) {
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = message;
    this.el.toastStack.appendChild(div);
    while (this.el.toastStack.children.length > 3) {
      this.el.toastStack.removeChild(this.el.toastStack.firstChild);
    }
    setTimeout(() => {
      div.remove();
    }, durationMs);
  }

  async playPhaseCurtain(nextOutside) {
    this.el.curtainTitle.textContent =
      nextOutside.phase === 'night'
        ? `Nacht bricht an · ${nextOutside.seasonName} Tag ${nextOutside.dayInSeason}`
        : `Neuer Tag · ${nextOutside.seasonName} Tag ${nextOutside.dayInSeason}`;
    this.el.curtainSub.textContent = `Außen ${nextOutside.temp.toFixed(0)} °C · ${nextOutside.hum} % rF · ${nextOutside.weatherName}`;
    this.el.curtain.classList.add('show');
    await new Promise((r) => setTimeout(r, 650));
    this.el.curtain.classList.remove('show');
  }

  updateCompass(yaw) {
    if (this.el.hudCompass) {
      this.el.hudCompass.textContent = fmtCompass(yaw);
    }
  }

  updateHud(state, roomId, outside, climates, yaw = 0) {
    const room = ROOMS[roomId] || ROOMS.vorkeller;
    const rc = climates[roomId] || climates.vorkeller;

    this.updateCompass(yaw);
    this.el.hudRoom.textContent = room.shortName;
    this.el.hudTemp.textContent = `${rc.temp.toFixed(1).replace('.', ',')} °C`;
    this.el.hudHum.textContent = `${rc.hum} %`;
    this.el.hudAir.textContent = `Zug: ${fmtAirflow(rc.airflow)}`;

    if (rc.condensation) {
      this.el.hudDew.textContent = 'Taupunkt! Wände schwitzen';
      this.el.hudDew.className = 'metric-chip dew-alert';
    } else {
      this.el.hudDew.textContent = 'Kein Kondensat';
      this.el.hudDew.className = 'metric-chip dew-ok';
    }

    this.el.hudTaler.textContent = `${state.taler} Taler · Ansehen ${state.reputation}`;
    this.el.hudDate.textContent = `${outside.seasonName} · T${outside.dayInSeason} · ${outside.phaseLabel}`;
    this.el.advanceLabel.textContent =
      state.phase === 'day' ? 'Nacht einläuten' : 'Morgen anbrechen';

    this.el.lanternLabel.textContent = state.lanternDimmed ? 'Gedimmt' : 'Laterne';

    const attn = getAttentionCounts(state);
    if (this.el.bookDot) {
      this.el.bookDot.classList.toggle('hidden', attn.total === 0);
    }

    if (state.inventory.length === 0) {
      this.el.hudCarryText.textContent = 'Leer';
    } else {
      const first = GOODS[state.inventory[0].goodId];
      const more = state.inventory.length > 1 ? ` (+${state.inventory.length - 1})` : '';
      this.el.hudCarryText.textContent = `${first ? first.shortName : 'Gut'}${more}`;
    }

    // Geführter 4-Schritte-Einstieg
    const tut = getTutorialHint(state);
    if (tut) {
      this.el.tutBanner.classList.remove('hidden');
      this.el.tutStepBadge.textContent = `Schritt ${tut.step}/${tut.total}`;
      this.el.tutText.innerHTML = `<strong>${esc(tut.title)}:</strong> ${esc(tut.text)}`;
    } else {
      this.el.tutBanner.classList.add('hidden');
    }
  }

  // Kontextkarte für das gerade anvisierte 3D-Objekt (auf Touch und Desktop gleich bequem!)
  updateFocusContext(target, state, climates) {
    this.el.crosshair.classList.toggle('focused', !!target);
    if (!target || this.modalOpen) {
      if (this.lastContextKey !== '') {
        this.lastContextKey = '';
        this.el.ctxCard.classList.add('hidden');
      }
      return;
    }

    const key = this.buildContextKey(target, state, climates);
    if (key === this.lastContextKey) return;
    this.lastContextKey = key;

    this.el.ctxCard.classList.remove('hidden');
    this.el.ctxActions.innerHTML = '';

    const addBtn = (label, cls, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn ${cls}`;
      b.textContent = label;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        onClick();
      });
      this.el.ctxActions.appendChild(b);
    };

    if (target.type === 'mechanism') {
      const def = MECHANISMS[target.id];
      const curState = state.mechanisms[target.id];
      this.el.ctxTitle.textContent = def.name;
      this.el.ctxSub.textContent = `Aktuell: ${def.stateLabels[curState]}`;
      addBtn('Umstellen', 'btn-primary', () => this.h.onCycleMechanism(target.id));
      if (target.id === 'kuehldom_luke') {
        addBtn(`Eis (${state.iceBlocks}/12)`, 'btn-accent', () => this.h.onRefillIce());
      }
      return;
    }

    if (target.type === 'board') {
      this.el.ctxTitle.textContent = 'Auftrags- & Wettertafel';
      this.el.ctxSub.textContent = `${state.orders.length} offene Stadt-Aufträge & Einkauf`;
      addBtn('Tafel öffnen', 'btn-primary', () => this.openModal('orders', 'auftraege'));
      return;
    }

    if (target.type === 'clock') {
      this.el.ctxTitle.textContent = 'Kellerglocke';
      this.el.ctxSub.textContent =
        state.phase === 'day'
          ? 'Schaltet zur Nacht weiter — Güter reifen um eine Phase.'
          : 'Lässt den nächsten Tag anbrechen.';
      addBtn(state.phase === 'day' ? 'Nacht einläuten' : 'Nächster Tag', 'btn-primary', () =>
        this.h.onAdvancePhase()
      );
      return;
    }

    if (target.type === 'barrier') {
      const room = ROOMS[target.id];
      this.el.ctxTitle.textContent = room.name;
      this.el.ctxSub.textContent = `Freilegen: ${room.unlockCost} Taler · Ansehen ${room.unlockReputation || 0}`;
      addBtn('Ausbau prüfen', 'btn-primary', () => this.openModal('orders', 'ausbau'));
      return;
    }

    if (target.type === 'crack') {
      this.el.ctxTitle.textContent = 'Sandstein-Riss im Gewölbe';
      this.el.ctxSub.textContent = 'Feuchte hat den Bogen gelockert — mit Eichenkeilen abstützen.';
      addBtn('Jetzt abstützen', 'btn-danger', () => this.h.onRepairCrack());
      return;
    }

    if (target.type === 'shelf') {
      const slot = SHELF_SLOTS.find((s) => s.id === target.id);
      const sc = getSlotClimate(state, target.id, climates);
      const batch = state.shelves[target.id];

      if (!batch) {
        this.el.ctxTitle.textContent = slot.label;
        this.el.ctxSub.textContent = `Klima hier: ${sc.temp.toFixed(1).replace('.', ',')} °C · ${sc.hum} % rF · Zug ${fmtAirflow(sc.airflow)}`;
        if (state.inventory.length > 0) {
          const item = state.inventory[0];
          const good = GOODS[item.goodId];
          const fit = evaluateFit(item.goodId, sc, state.lanternDimmed);
          const fitWord = fit.status === 'ideal' ? 'Ideal' : fit.status === 'ok' ? 'Gut' : 'Ungünstig';
          addBtn(`${good.shortName} abstellen (${fitWord})`, 'btn-primary', () =>
            this.h.onPlaceOnShelf(slot.id, 0)
          );
          if (state.inventory.length > 1) {
            addBtn('Anderes Gut wählen', 'btn-accent', () => this.openShelfPickerModal(slot.id));
          }
        } else {
          addBtn('Gut einkaufen', 'btn-accent', () => this.openModal('orders', 'markt'));
        }
      } else {
        const good = GOODS[batch.goodId];
        const fit = evaluateFit(batch.goodId, sc, state.lanternDimmed);
        this.el.ctxTitle.textContent = `${good.shortName} (${batch.phasesDone}/${batch.phasesNeeded})`;
        if (batch.ready) {
          this.el.ctxSub.textContent = `Vollständig gereift · Wertung ca. ${batch.currentQuality}/100`;
          addBtn('Verkosten & entnehmen', 'btn-primary', () => this.h.onHarvestBatch(slot.id));
        } else {
          const note = fit.issues.length > 0 ? fit.issues[0] : 'Reift im Idealbereich';
          this.el.ctxSub.textContent = `Qualität ${batch.currentQuality}/100 · ${note}`;
          if (batch.careNeeded && !batch.careDone) {
            addBtn(good.careAction.label, 'btn-primary', () => this.h.onCareBatch(slot.id));
          }
          addBtn('Prüfen', 'btn-accent', () => this.openBatchInspectModal(slot.id));
          addBtn('Umsetzen', '', () => this.h.onPickupBatch(slot.id));
        }
      }
    }
  }

  buildContextKey(target, state, climates) {
    if (target.type === 'shelf') {
      const b = state.shelves[target.id];
      const sc = getSlotClimate(state, target.id, climates);
      return `s:${target.id}:${b ? `${b.uid}_${b.phasesDone}_${b.ready}_${b.careNeeded}_${b.currentQuality}` : 'empty'}:${state.inventory.length}:${state.inventory[0]?.uid || ''}:${sc.temp}:${sc.hum}:${sc.condensation}`;
    }
    if (target.type === 'mechanism') {
      return `m:${target.id}:${state.mechanisms[target.id]}:${state.iceBlocks}`;
    }
    return `${target.type}:${target.id}:${state.phase}:${state.orders.length}:${state.wallCrackActive}`;
  }

  // =========================================================
  // MODALE: AUFTRÄGE / MARKT / AUSBAU / KELLERBUCH / MENÜ
  // =========================================================
  openModal(kind, tab = null) {
    this.modalOpen = true;
    this.activeModalKind = kind;
    this.activeTab = tab;
    this.lastContextKey = '';
    this.el.ctxCard.classList.add('hidden');
    this.el.modalOverlay.classList.remove('hidden');
    this.h.onModalVisibilityChange(true);
    this.renderActiveModal();
  }

  closeModal() {
    if (!this.modalOpen) return;
    this.modalOpen = false;
    this.activeModalKind = null;
    this.el.modalOverlay.classList.add('hidden');
    this.h.onModalVisibilityChange(false);
  }

  renderActiveModal() {
    if (!this.modalOpen) return;
    const state = this.h.getState();
    const outside = getOutsideConditions(state);
    const climates = this.h.getClimates();

    if (this.activeModalKind === 'orders') {
      this.el.modalTitle.textContent = 'Aufträge, Markt & Ausbau';
      this.renderTabs([
        { id: 'auftraege', label: `Aufträge (${state.orders.length})` },
        { id: 'markt', label: 'Güter & Eis' },
        { id: 'ausbau', label: 'Keller-Ausbau' },
      ]);
      if (this.activeTab === 'markt') this.renderMarketTab(state, outside);
      else if (this.activeTab === 'ausbau') this.renderExpandTab(state);
      else this.renderOrdersTab(state);
    } else if (this.activeModalKind === 'book') {
      this.el.modalTitle.textContent = 'Kellerbuch & Chronik';
      this.renderTabs([
        { id: 'klima', label: 'Raumklima' },
        { id: 'wetter', label: '3-Tage-Wetter' },
        { id: 'chronik', label: `Chronik (${state.chronicle.length})` },
        { id: 'ziele', label: 'Meister-Ziele' },
      ]);
      if (this.activeTab === 'wetter') this.renderWeatherTab(state);
      else if (this.activeTab === 'chronik') this.renderChronicleTab(state);
      else if (this.activeTab === 'ziele') this.renderChallengesTab(state);
      else this.renderClimateTab(state, outside, climates);
    } else if (this.activeModalKind === 'menu') {
      this.el.modalTitle.textContent = 'Menü, Gerät & Sicherung';
      this.renderTabs([
        { id: 'sicherung', label: 'Sicherungscode' },
        { id: 'geraet', label: 'Steuerung & Klang' },
        { id: 'hilfe', label: 'Home-Bildschirm' },
      ]);
      if (this.activeTab === 'geraet') this.renderSettingsTab();
      else if (this.activeTab === 'hilfe') this.renderPwaHelpTab();
      else this.renderBackupTab(state);
    }
  }

  renderTabs(tabs) {
    this.el.modalTabs.classList.remove('hidden');
    this.el.modalTabs.innerHTML = '';
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tab-btn ${this.activeTab === t.id ? 'active' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        this.activeTab = t.id;
        this.renderActiveModal();
      });
      this.el.modalTabs.appendChild(btn);
    }
  }

  renderOrdersTab(state) {
    const html = state.orders
      .map((o) => {
        const g = GOODS[o.goodId];
        const rem = Math.max(1, o.expiresAtPhase - state.totalPhasesElapsed);
        return `<div class="info-card">
          <h3>${esc(o.client)}</h3>
          <div class="tag-row">
            <span class="tag good">${esc(g.name)}</span>
            <span class="tag">Mind. ${esc(fmtGradeBadge(o.minGrade))}</span>
            <span class="tag warn">+${o.bonusTaler} Taler Bonus</span>
            <span class="tag">Noch ${rem} Phasen</span>
          </div>
          <p>${esc(o.note)}</p>
          <p><strong>Zielklima:</strong> ${g.idealTemp[0]}–${g.idealTemp[1]} °C · ${g.idealHum[0]}–${g.idealHum[1]} % rF</p>
        </div>`;
      })
      .join('');

    this.el.modalBody.innerHTML = `
      <p style="margin-top:0;color:var(--ink-muted)">Wenn du ein passendes Gut in der geforderten Stufe verkostest, wird der Stadt-Auftrag automatisch erfüllt und bringt Bonus-Taler sowie Ansehen.</p>
      <div class="card-grid">${html || '<p>Derzeit keine offenen Aufträge.</p>'}</div>
    `;
  }

  renderMarketTab(state, outside) {
    const isFreeFrost = outside.weatherId === 'frost' || outside.temp <= 0;
    const isBailout =
      state.taler < GOODS.rotbier.cost &&
      state.inventory.length === 0 &&
      Object.keys(state.shelves).length === 0;

    let cards = '';
    for (const g of Object.values(GOODS)) {
      const unlocked = !!state.unlockedRooms[g.unlockRoom];
      if (!unlocked && g.secret) continue; // Spätere geheime Güter nicht spoilern!
      const price = isBailout && g.id === 'rotbier' ? 0 : g.cost;
      const canBuy = unlocked && state.taler >= price && state.inventory.length < 6;
      cards += `<div class="info-card">
        <div class="row-between">
          <h3>${esc(g.name)}</h3>
          <span class="tag ${canBuy ? 'good' : ''}">${price === 0 ? '0 Taler (Leih-Fass)' : `${price} Taler`}</span>
        </div>
        <div class="tag-row">
          <span class="tag">${g.idealTemp[0]}–${g.idealTemp[1]} °C</span>
          <span class="tag">${g.idealHum[0]}–${g.idealHum[1]} % rF</span>
          <span class="tag">${g.phasesNeeded} Phasen</span>
          <span class="tag good">Bis ${g.masterValue} Taler</span>
        </div>
        <p>${esc(g.hint)}</p>
        ${
          unlocked
            ? `<button class="btn btn-primary" data-buy="${g.id}" ${canBuy ? '' : 'disabled'}>In den Tragekorb</button>`
            : `<p style="color:var(--warn)">Benötigt erst: ${esc(ROOMS[g.unlockRoom].name)}</p>`
        }
      </div>`;
    }

    const iceCard = state.unlockedRooms.kuehldom
      ? `<div class="info-card" style="margin-bottom:12px">
          <div class="row-between">
            <h3>Natureis für den Kühldom (${state.iceBlocks}/12 Blöcke)</h3>
            <span class="tag ice">${isFreeFrost ? 'Frostnacht: Kostenlos!' : '14 Taler (+4 Blöcke)'}</span>
          </div>
          <p>Eis kühlt den Kühldom auf 2–4 °C und senkt bei geöffneter Luke die Temperatur im Hauptgewölbe — entscheidend gegen Sommerhitze.</p>
          <button class="btn btn-accent" id="btn-modal-ice" ${state.iceBlocks >= 12 || (!isFreeFrost && state.taler < 14) ? 'disabled' : ''}>
            ${isFreeFrost ? '+4 Natureis kostenlos schlagen' : '+4 Eisblöcke liefern lassen (14 Taler)'}
          </button>
        </div>`
      : '';

    this.el.modalBody.innerHTML = `
      <div class="row-between" style="margin-bottom:10px">
        <span>Kasse: <strong>${state.taler} Taler</strong></span>
        <span>Tragekorb: <strong>${state.inventory.length}/6 Güter</strong></span>
      </div>
      ${iceCard}
      <div class="card-grid">${cards}</div>
    `;

    this.el.modalBody.querySelectorAll('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.h.onBuyGood(btn.dataset.buy);
        this.renderActiveModal();
      });
    });
    const iceBtn = document.getElementById('btn-modal-ice');
    if (iceBtn) {
      iceBtn.addEventListener('click', () => {
        this.h.onRefillIce();
        this.renderActiveModal();
      });
    }
  }

  renderExpandTab(state) {
    const expandRooms = ['kuehldom', 'sickerstollen', 'quellgewoelbe'];
    const cards = expandRooms
      .map((id) => {
        const r = ROOMS[id];
        const unlocked = !!state.unlockedRooms[id];
        const canAfford = state.taler >= r.unlockCost && state.reputation >= (r.unlockReputation || 0);
        return `<div class="info-card">
          <div class="row-between">
            <h3>${esc(r.name)}</h3>
            <span class="tag ${unlocked ? 'good' : canAfford ? 'warn' : ''}">${unlocked ? 'Freigelegt' : `${r.unlockCost} Taler · Ansehen ${r.unlockReputation}`}</span>
          </div>
          <p>${esc(r.description)}</p>
          ${
            unlocked
              ? ''
              : `<button class="btn btn-primary" data-unlock="${id}" ${canAfford ? '' : 'disabled'}>Kammer freilegen</button>`
          }
        </div>`;
      })
      .join('');

    this.el.modalBody.innerHTML = `
      <p style="margin-top:0;color:var(--ink-muted)">Jede freigelegte Kammer erweitert deinen 3D-Keller räumlich und eröffnet neue Klimazonen sowie wertvolle Spezialitäten.</p>
      <div class="card-grid">${cards}</div>
    `;
    this.el.modalBody.querySelectorAll('[data-unlock]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.h.onUnlockRoom(btn.dataset.unlock);
        this.renderActiveModal();
      });
    });
  }

  buildFloorplanSvg(state, climates) {
    const sx = (wx) => Math.round((210 + wx * 17.5) * 10) / 10;
    const sy = (wz) => Math.round((224 + wz * 10.1) * 10) / 10;

    const boxes = [
      { id: 'vorkeller', name: 'Vorkeller', x1: -3.5, x2: 3.5, z1: -3.3, z2: 2.5 },
      { id: 'hauptgewoelbe', name: 'Hauptgewölbe', x1: -4.3, x2: 4.3, z1: -12.7, z2: -3.3 },
      { id: 'kuehldom', name: 'Kühldom', x1: -9.9, x2: -4.3, z1: -10.9, z2: -5.1 },
      { id: 'sickerstollen', name: 'Sickerstollen', x1: 4.3, x2: 10.3, z1: -10.9, z2: -5.1 },
      { id: 'quellgewoelbe', name: 'Sohle II', x1: -3.7, x2: 3.7, z1: -20.3, z2: -12.7 },
    ];

    const roomRects = boxes
      .map((b) => {
        const unlocked = !!state.unlockedRooms[b.id];
        const c = climates[b.id];
        const x = sx(b.x1);
        const y = sy(b.z1);
        const w = sx(b.x2) - x;
        const h = sy(b.z2) - y;
        const cx = x + w / 2;
        const cy = y + h / 2;
        let fill = 'rgba(255,255,255,0.03)';
        let stroke = 'rgba(181,172,153,0.28)';
        let dash = 'stroke-dasharray="4 3"';
        if (unlocked && c) {
          dash = '';
          stroke = c.condensation ? '#df6b57' : 'rgba(217,170,91,0.65)';
          if (c.condensation) fill = 'rgba(223,107,87,0.20)';
          else if (c.temp <= 6.5) fill = 'rgba(110,185,225,0.20)';
          else if (b.id === 'quellgewoelbe') fill = 'rgba(69,204,168,0.18)';
          else fill = 'rgba(217,170,91,0.11)';
        }
        const label2 = unlocked && c ? `${c.temp.toFixed(1).replace('.', ',')} °C · ${c.hum} %` : 'Verschlossen';
        return `<g>
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1.4" ${dash} />
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="${unlocked ? '#f0e7d6' : '#7b7870'}" font-size="10.5" font-weight="600" font-family="Source Sans 3, sans-serif">${esc(b.name)}</text>
          <text x="${cx}" y="${cy + 10}" text-anchor="middle" fill="${unlocked ? (c?.condensation ? '#ffb4a6' : '#d9aa5b') : '#66635c'}" font-size="9.2" font-family="Source Sans 3, sans-serif">${esc(label2)}</text>
        </g>`;
      })
      .join('');

    // Belegte Regalplätze als farbige Punkte einzeichnen (Gold=Reif, Türkis=Pflege, Moos=Reift)
    const shelfDots = SHELF_SLOTS.map((slot) => {
      const b = state.shelves[slot.id];
      if (!b || !state.unlockedRooms[slot.unlockedRoom]) return '';
      const cx = sx(slot.pos.x);
      const cy = sy(slot.pos.z);
      const col = b.ready ? '#f4c45d' : b.careNeeded ? '#69c7d9' : b.currentQuality < 62 ? '#df6b57' : '#7ac28c';
      return `<circle cx="${cx}" cy="${cy}" r="3.6" fill="${col}" stroke="#0d1218" stroke-width="1" />`;
    }).join('');

    // Spielerposition + Blickrichtungs-Pfeil (klar weiß-elfenbein, unterscheidbar von Gold-Reifepunkten!)
    const px = sx(state.player.x);
    const py = sy(state.player.z);
    const yaw = state.player.yaw || 0;
    const fx = -Math.sin(yaw);
    const fy = -Math.cos(yaw);
    const tipX = Math.round((px + fx * 13) * 10) / 10;
    const tipY = Math.round((py + fy * 13) * 10) / 10;

    return `<div class="floorplan-wrap">
      <svg class="floorplan-svg" viewBox="0 0 420 258" role="img" aria-label="Grundriss des Felsenkellers mit Live-Temperaturen">
        <text x="16" y="18" fill="#b5ac99" font-size="10" font-weight="600" font-family="Source Sans 3, sans-serif">N ↑</text>
        ${roomRects}
        ${shelfDots}
        <line x1="${px}" y1="${py}" x2="${tipX}" y2="${tipY}" stroke="#fff8e6" stroke-width="2.4" stroke-linecap="round" />
        <circle cx="${px}" cy="${py}" r="5.2" fill="#fff8e6" stroke="#141920" stroke-width="1.8" />
      </svg>
      <div class="floorplan-legend">
        <span class="legend-item"><span class="legend-swatch" style="background:#fff8e6;border:1px solid #555"></span>Du &amp; Blickrichtung</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#f4c45d"></span>Reif zur Verkostung</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#69c7d9"></span>Pflege fällig</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#df6b57"></span>Taupunkt / Warnung</span>
      </div>
    </div>`;
  }

  renderClimateTab(state, outside, climates) {
    const roomRows = Object.values(ROOMS)
      .filter((r) => state.unlockedRooms[r.id])
      .map((r) => {
        const c = climates[r.id];
        return `<div class="info-card">
          <div class="row-between">
            <h3>${esc(r.name)}</h3>
            <span class="tag ${c.condensation ? 'bad' : 'good'}">${c.condensation ? 'Taupunkt!' : 'Stabil'}</span>
          </div>
          <div class="tag-row">
            <span class="tag">${c.temp.toFixed(1).replace('.', ',')} °C</span>
            <span class="tag">${c.hum} % rF</span>
            <span class="tag">Zug: ${fmtAirflow(c.airflow)}</span>
            <span class="tag">Wand: ${c.wallTemp.toFixed(1).replace('.', ',')} °C</span>
          </div>
          <p>${esc(r.description)}</p>
        </div>`;
      })
      .join('');

    const outsideDanger = outside.dewPoint > climates.hauptgewoelbe.wallTemp + 1.0;

    this.el.modalBody.innerHTML = `
      ${this.buildFloorplanSvg(state, climates)}
      <div class="info-card" style="margin-bottom:12px">
        <div class="row-between">
          <h3>Außenluft jetzt (${esc(outside.seasonName)} · Tag ${outside.dayInSeason} · ${esc(outside.phaseLabel)})</h3>
          <span class="tag ${outsideDanger ? 'bad' : 'good'}">${outsideDanger ? 'Lüften löst Taupunkt aus!' : 'Lüften sicher'}</span>
        </div>
        <p>${outside.temp.toFixed(1).replace('.', ',')} °C · ${outside.hum} % rF · <strong>Taupunkt außen: ${outside.dewPoint.toFixed(1).replace('.', ',')} °C</strong> · ${esc(outside.weatherName)}</p>
        <p><strong>Die Taupunkt-Regel:</strong> Liegt der Taupunkt der Außenluft über der Temperatur deiner kalten Kellerwand, schlägt sich beim Lüften sofort Kondenswasser auf dem Stein nieder. Lüfte stattdessen in kühlen, trockenen Nächten!</p>
        <p><strong>Regalhöhen:</strong> Untere Plätze sind rund 1,1 °C kühler und feuchter; obere Bohlen sind ca. 1,5 °C wärmer und trockener.</p>
      </div>
      <div class="card-grid">${roomRows}</div>
    `;
  }

  renderWeatherTab(state) {
    const days = [0, 1, 2].map((d) => getWeatherForDay(state.worldSeed, state.absoluteDay + d));
    const cards = days
      .map((f, idx) => {
        const tagTitle = idx === 0 ? 'Heute' : idx === 1 ? 'Morgen' : 'Übermorgen';
        return `<div class="info-card">
          <div class="row-between">
            <h3>${tagTitle} · ${esc(f.seasonName)} Tag ${f.dayInSeason}</h3>
            <span class="tag">${esc(f.weatherName)}</span>
          </div>
          <div class="tag-row">
            <span class="tag warn">Tag: ${f.dayTemp} °C · ${f.dayHum} %</span>
            <span class="tag ice">Nacht: ${f.nightTemp} °C · ${f.nightHum} %</span>
          </div>
          <p>${esc(f.weatherTip)}</p>
        </div>`;
      })
      .join('');
    this.el.modalBody.innerHTML = `<div class="card-grid">${cards}</div>`;
  }

  renderChronicleTab(state) {
    const sealsHtml =
      Array.isArray(state.yearlySeals) && state.yearlySeals.length > 0
        ? state.yearlySeals
            .map(
              (s) => `<div class="seal-banner">
              <div class="row-between">
                <h3>Jahr ${s.year} · ${esc(s.sealTitle)}</h3>
                <span class="tag good">${s.masters} Meisterstücke · ${s.rarities} Raritäten</span>
              </div>
              <p style="margin:0;color:var(--ink-muted);font-size:0.86rem">${s.harvested} geprüfte Jahrgänge · Stand zum Jahreswechsel: ${s.taler} Taler, Ansehen ${s.reputation}</p>
            </div>`
            )
            .join('')
        : '';

    if (state.chronicle.length === 0) {
      this.el.modalBody.innerHTML =
        sealsHtml +
        '<p>Noch keine Jahrgänge eingetragen. Sobald du dein erstes gereiftes Gut verkostest, erscheint es hier in deiner Kellerchronik.</p>';
      return;
    }
    const cards = state.chronicle
      .map(
        (c) => `<div class="info-card">
        <div class="row-between">
          <h3>${esc(c.goodName)}</h3>
          <span class="tag ${c.gradeId === 'raritaet' || c.gradeId === 'meisterstueck' ? 'good' : ''}">${esc(c.gradeLabel)} (${c.score}/100)</span>
        </div>
        ${c.tastingNote ? `<div class="tasting-quote">${esc(c.tastingNote)}</div>` : ''}
        <p>Jahr ${c.year} · ${esc(c.seasonName)} Tag ${c.day} · Abnehmer: ${esc(c.client)} · +${c.payout} Taler</p>
      </div>`
      )
      .join('');
    this.el.modalBody.innerHTML = `${sealsHtml}<div class="card-grid">${cards}</div>`;
  }

  renderChallengesTab(state) {
    const list = getCompletedChallenges(state);
    const doneCount = list.filter((c) => c.done).length;
    const cards = list
      .map(
        (c) => `<div class="info-card">
        <div class="row-between">
          <h3>${esc(c.title)}</h3>
          <span class="tag ${c.done ? 'good' : ''}">${c.done ? 'Erfüllt' : 'Offen'}</span>
        </div>
        <p>${esc(c.desc)}</p>
      </div>`
      )
      .join('');
    this.el.modalBody.innerHTML = `
      <p style="margin-top:0;color:var(--ink-muted)">Meister-Ziele erfüllt: <strong>${doneCount}/${list.length}</strong>. Nach dem ersten vollen Jahr läuft dein Keller endlos weiter in Jahr 2, Jahr 3 …</p>
      <div class="card-grid">${cards}</div>
    `;
  }

  renderBackupTab(state) {
    const code = encodeBackupCode(state);
    this.el.modalBody.innerHTML = `
      <div class="info-card" style="margin-bottom:12px">
        <h3>Aktuellen Spielstand sichern</h3>
        <p>Safari löscht Speicher von Webseiten nach längerer Pause. Mit diesem Sicherungscode kannst du deinen Keller jederzeit wiederherstellen oder auf ein anderes Gerät (iPad ↔ Computer) mitnehmen.</p>
        <textarea class="code-area" id="backup-export" readonly>${esc(code)}</textarea>
        <div class="row-between">
          <button class="btn btn-primary" id="btn-copy-code" type="button">Sicherungscode kopieren</button>
          <span style="font-size:0.82rem;color:var(--ink-muted)">Fassung ${GAME_VERSION}</span>
        </div>
      </div>
      <div class="info-card">
        <h3>Spielstand wiederherstellen</h3>
        <p>Füge einen gespeicherten Sicherungscode (beginnt mit TP2- oder TP1-) hier ein:</p>
        <textarea class="code-area" id="backup-import" placeholder="TP2-…"></textarea>
        <div class="row-between">
          <button class="btn btn-accent" id="btn-restore-code" type="button">Spielstand laden</button>
          <span id="backup-msg" style="font-size:0.85rem;color:var(--brass-bright)"></span>
        </div>
      </div>
    `;

    document.getElementById('btn-copy-code').addEventListener('click', async () => {
      const ta = document.getElementById('backup-export');
      ta.select();
      try {
        await navigator.clipboard.writeText(ta.value);
        this.showToast('Sicherungscode in die Zwischenablage kopiert.');
      } catch {
        document.execCommand('copy');
        this.showToast('Code markiert — jetzt über Kopieren sichern.');
      }
    });

    document.getElementById('btn-restore-code').addEventListener('click', () => {
      const val = document.getElementById('backup-import').value;
      const res = this.h.onRestoreBackupCode(val);
      const msg = document.getElementById('backup-msg');
      if (res.ok) {
        msg.textContent = 'Spielstand erfolgreich wiederhergestellt!';
        this.closeModal();
      } else {
        msg.textContent = res.reason;
      }
    });
  }

  renderSettingsTab() {
    const cfg = this.h.getSettings();
    this.el.modalBody.innerHTML = `
      <div class="card-grid">
        <div class="info-card">
          <h3>Klang & Hörprobe</h3>
          <p>Alle Geräusche stammen aus echten, frei lizenzierten Aufnahmen. In der Hörprobe kannst du Alternativen vergleichen — deine Wahl gilt sofort im Spiel.</p>
          <div class="row-between">
            <button class="btn ${cfg.muted ? 'btn-danger' : 'btn-accent'}" id="btn-toggle-mute" type="button">
              ${cfg.muted ? 'Ton eingeschaltet: Aus' : 'Ton eingeschaltet: Ein'}
            </button>
            <a class="btn" href="./hoerprobe.html" target="_blank" rel="noopener">Hörprobe öffnen</a>
          </div>
        </div>
        <div class="info-card">
          <h3>Steuerung (iPad & Handy)</h3>
          <p>Linkshänder-Modus tauscht Lauf-Stick (links) und Blick-Ziehen (rechts).</p>
          <button class="btn ${cfg.leftHanded ? 'btn-primary' : ''}" id="btn-toggle-left" type="button">
            Linkshänder-Modus: ${cfg.leftHanded ? 'Ein' : 'Aus'}
          </button>
          <label style="font-size:0.86rem;margin-top:6px">Blick-Empfindlichkeit: <strong id="sens-val">${Math.round(cfg.sensitivity * 100)} %</strong></label>
          <input type="range" id="sens-range" min="0.5" max="1.8" step="0.1" value="${cfg.sensitivity}" />
        </div>
        <div class="info-card">
          <h3>Grafik & Bildrate</h3>
          <p>Bei Bedarf nimmt das Spiel automatisch Effekte zurück, damit es auf Handy und iPad flüssig bleibt.</p>
          <div class="row-between">
            <button class="btn ${cfg.quality === 'auto' ? 'btn-primary' : ''}" data-qual="auto">Auto</button>
            <button class="btn ${cfg.quality === 'high' ? 'btn-primary' : ''}" data-qual="high">Hoch</button>
            <button class="btn ${cfg.quality === 'low' ? 'btn-primary' : ''}" data-qual="low">Sparsam</button>
          </div>
        </div>
        <div class="info-card">
          <h3>Neubeginn</h3>
          <p>Startet einen frischen Felsenkeller ab Frühling Tag 1. Sichere vorher bei Bedarf deinen Code.</p>
          <button class="btn btn-danger" id="btn-reset-save" type="button">Neuen Keller beginnen</button>
        </div>
      </div>
    `;

    document.getElementById('btn-toggle-mute').addEventListener('click', () => {
      this.h.onUpdateSettings({ muted: !cfg.muted });
      this.renderActiveModal();
    });
    document.getElementById('btn-toggle-left').addEventListener('click', () => {
      this.h.onUpdateSettings({ leftHanded: !cfg.leftHanded });
      this.renderActiveModal();
    });
    document.getElementById('sens-range').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      document.getElementById('sens-val').textContent = `${Math.round(v * 100)} %`;
      this.h.onUpdateSettings({ sensitivity: v });
    });
    this.el.modalBody.querySelectorAll('[data-qual]').forEach((b) => {
      b.addEventListener('click', () => {
        this.h.onUpdateSettings({ quality: b.dataset.qual });
        this.renderActiveModal();
      });
    });
    document.getElementById('btn-reset-save').addEventListener('click', () => {
      this.closeModal();
      this.h.onStartNewGame();
    });
  }

  renderPwaHelpTab() {
    this.el.modalBody.innerHTML = `
      <div class="info-card">
        <h3>TAUPUNKT als App auf dem iPad & iPhone</h3>
        <p>Safari schließt Tabs im Hintergrund und leert gelegentlich den Speicher selten besuchter Seiten. Wenn du TAUPUNKT auf deinen Home-Bildschirm legst, startet es im Vollbild ohne Adressleiste und behält deinen Spielstand deutlich zuverlässiger:</p>
        <ol style="margin:8px 0 12px 20px;color:var(--ink);font-size:0.92rem">
          <li>Tippe in Safari auf das <strong>Teilen-Symbol</strong> (Quadrat mit Pfeil nach oben).</li>
          <li>Wähle <strong>„Zum Home-Bildschirm“</strong>.</li>
          <li>Tippe oben rechts auf <strong>„Hinzufügen“</strong>.</li>
        </ol>
        <p>Tipp: Speichere für längere Pausen zusätzlich einmal den Sicherungscode aus dem ersten Reiter in deinen Notizen.</p>
      </div>
    `;
  }

  // Detail-Modal zum Auswählen eines Guts aus dem Korb für einen bestimmten Regalplatz
  openShelfPickerModal(slotId) {
    const state = this.h.getState();
    const sc = getSlotClimate(state, slotId, this.h.getClimates());
    const slot = SHELF_SLOTS.find((s) => s.id === slotId);

    this.modalOpen = true;
    this.activeModalKind = 'picker';
    this.el.modalTitle.textContent = `Einlagern: ${slot.label}`;
    this.el.modalTabs.classList.add('hidden');
    this.el.modalOverlay.classList.remove('hidden');
    this.h.onModalVisibilityChange(true);

    const cards = state.inventory
      .map((item, idx) => {
        const g = GOODS[item.goodId];
        const fit = evaluateFit(item.goodId, sc, state.lanternDimmed);
        const cls = fit.status === 'ideal' ? 'good' : fit.status === 'ok' ? 'warn' : 'bad';
        const txt = fit.issues.length > 0 ? fit.issues.join(' · ') : 'Klima passt hervorragend!';
        return `<div class="info-card">
          <div class="row-between">
            <h3>${esc(g.name)}</h3>
            <span class="tag ${cls}">${fit.score}/100</span>
          </div>
          <p>${esc(txt)}</p>
          <button class="btn btn-primary" data-pick-idx="${idx}">Hier abstellen</button>
        </div>`;
      })
      .join('');

    this.el.modalBody.innerHTML = `
      <p style="margin-top:0;color:var(--ink-muted)">Platz-Klima: <strong>${sc.temp.toFixed(1).replace('.', ',')} °C · ${sc.hum} % rF · Zug ${fmtAirflow(sc.airflow)}</strong></p>
      <div class="card-grid">${cards}</div>
    `;
    this.el.modalBody.querySelectorAll('[data-pick-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        const idx = Number(b.dataset.pickIdx);
        this.closeModal();
        this.h.onPlaceOnShelf(slotId, idx);
      });
    });
  }

  // Detail-Prüfung eines reifenden Guts (zeigt transparent jede Phase!)
  openBatchInspectModal(slotId) {
    const state = this.h.getState();
    const batch = state.shelves[slotId];
    if (!batch) return;
    const g = GOODS[batch.goodId];
    const sc = getSlotClimate(state, slotId, this.h.getClimates());
    const fit = evaluateFit(batch.goodId, sc, state.lanternDimmed);

    this.modalOpen = true;
    this.activeModalKind = 'inspect';
    this.el.modalTitle.textContent = `Reifeprüfung · ${g.name}`;
    this.el.modalTabs.classList.add('hidden');
    this.el.modalOverlay.classList.remove('hidden');
    this.h.onModalVisibilityChange(true);

    const logHtml = batch.log.map((line) => `<li>${esc(line)}</li>`).join('');
    this.el.modalBody.innerHTML = `
      <div class="info-card" style="margin-bottom:12px">
        <div class="tag-row">
          <span class="tag">Fortschritt: ${batch.phasesDone}/${batch.phasesNeeded} Phasen</span>
          <span class="tag ${batch.currentQuality >= 78 ? 'good' : 'warn'}">Aktuelle Qualität: ${batch.currentQuality}/100</span>
          <span class="tag">${sc.temp.toFixed(1).replace('.', ',')} °C · ${sc.hum} % rF</span>
        </div>
        <p><strong>Soll-Klima:</strong> ${g.idealTemp[0]}–${g.idealTemp[1]} °C · ${g.idealHum[0]}–${g.idealHum[1]} % rF</p>
        <p><strong>Aktuelle Lage:</strong> ${fit.issues.length > 0 ? esc(fit.issues.join(' · ')) : 'Reift genau im Idealbereich.'}</p>
        <p><strong>Pflege (${esc(g.careAction.label)}):</strong> ${batch.careDone ? 'Erledigt' : batch.careNeeded ? 'Jetzt fällig!' : 'Wird zur Reifemitte fällig'}</p>
      </div>
      <div class="info-card">
        <h3>Kellerprotokoll</h3>
        <ul style="margin:4px 0 0 18px;font-size:0.88rem;color:var(--ink-muted)">${logHtml}</ul>
      </div>
    `;
  }

  // Belohnungs- und Auswertungs-Modal nach der Verkostung!
  openHarvestResultModal(result) {
    this.modalOpen = true;
    this.activeModalKind = 'harvest';
    this.el.modalTitle.textContent = `Verkostung · ${result.grade.label}`;
    this.el.modalTabs.classList.add('hidden');
    this.el.modalOverlay.classList.remove('hidden');
    this.h.onModalVisibilityChange(true);

    const e = result.chronicleEntry;
    const logHtml = result.log.map((line) => `<li>${esc(line)}</li>`).join('');
    const orderBlock = result.matchedOrder
      ? `<div class="info-card" style="border-color:var(--ok);margin-bottom:10px">
          <h3>Stadt-Auftrag erfüllt: ${esc(result.matchedOrder.client)}</h3>
          <p>Auftragsbonus: <strong>+${result.matchedOrder.bonusTaler} Taler</strong> · Ansehen +${result.matchedOrder.repReward}</p>
        </div>`
      : '';

    this.el.modalBody.innerHTML = `
      <div class="info-card" style="margin-bottom:12px">
        <div class="row-between">
          <h3>${esc(e.goodName)}</h3>
          <span class="tag ${result.grade.useSalvage ? 'warn' : 'good'}">${esc(result.grade.label)} · ${e.score}/100</span>
        </div>
        ${e.tastingNote ? `<div class="tasting-quote">${esc(e.tastingNote)}</div>` : ''}
        <p style="font-size:1.05rem;color:var(--brass-bright);font-weight:600">Erlös gesamt: +${result.payout} Taler${result.repGain > 0 ? ` · +${result.repGain} Ansehen` : ''}</p>
        ${result.grade.useSalvage ? '<p>Das Klima war diesmal zu weit vom Ideal entfernt — doch nichts geht ganz verloren: Als Notverwertung hat der Posten noch seinen Grundwert gerettet.</p>' : ''}
      </div>
      ${orderBlock}
      <div class="info-card" style="margin-bottom:12px">
        <h3>Warum dieses Ergebnis?</h3>
        <ul style="margin:4px 0 0 18px;font-size:0.88rem;color:var(--ink-muted)">${logHtml}</ul>
      </div>
      <button class="btn btn-primary" id="btn-harvest-ok" style="width:100%" type="button">In die Chronik eintragen</button>
    `;
    document.getElementById('btn-harvest-ok').addEventListener('click', () => this.closeModal());
  }

  // Feierliche Jahres-Kellerprobe am Ende eines vollen Jahres (Tag 28 -> Jahr N+1)
  openYearReportModal(report) {
    this.modalOpen = true;
    this.activeModalKind = 'year_report';
    this.el.modalTitle.textContent = `Jahres-Kellerprobe · Jahr ${report.year}`;
    this.el.modalTabs.classList.add('hidden');
    this.el.modalOverlay.classList.remove('hidden');
    this.h.onModalVisibilityChange(true);

    this.el.modalBody.innerHTML = `
      <div class="seal-banner">
        <h3>Verliehenes Siegel: ${esc(report.sealTitle)}</h3>
        <p style="margin:4px 0 0;color:var(--ink)">Ein volles Jahr mit vier Jahreszeiten liegt hinter deinem Felsenkeller. Die Zunft hat deine Chronik geprüft und dieses Siegel ins Kellerbuch geprägt.</p>
      </div>
      <div class="card-grid" style="margin-bottom:14px">
        <div class="info-card">
          <h3>Verkostete Jahrgänge</h3>
          <p style="font-size:1.25rem;color:var(--brass-bright);font-weight:600">${report.harvested}</p>
        </div>
        <div class="info-card">
          <h3>Meisterstücke &amp; Raritäten</h3>
          <p style="font-size:1.25rem;color:var(--ok);font-weight:600">${report.masters} (${report.rarities} Raritäten)</p>
        </div>
        <div class="info-card">
          <h3>Kasse &amp; Ansehen</h3>
          <p style="font-size:1.1rem;color:var(--ink);font-weight:600">${report.taler} Taler · Ansehen ${report.reputation}</p>
        </div>
      </div>
      <p style="color:var(--ink-muted);margin-bottom:12px">Der neue Frühling in Jahr ${report.year + 1} bricht an — dein Gewölbe, alle Kammern und deine Chronik laufen nahtlos weiter.</p>
      <button class="btn btn-primary" id="btn-year-continue" style="width:100%" type="button">In Jahr ${report.year + 1} weiterführen</button>
    `;
    document.getElementById('btn-year-continue').addEventListener('click', () => this.closeModal());
  }
}

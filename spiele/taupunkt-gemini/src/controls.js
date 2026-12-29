// Einheitliche 3D-Steuerung für iPad/Handy (schwimmender Stick + Blick-Ziehen + direktes Antippen) und Computer (WASD + Maus)

export class PlayerControls {
  constructor(canvas, { onTapWorld, onInteractKey, onLanternToggle, onAnyGesture } = {}) {
    this.canvas = canvas;
    this.onTapWorld = onTapWorld || (() => {});
    this.onInteractKey = onInteractKey || (() => {});
    this.onLanternToggle = onLanternToggle || (() => {});
    this.onAnyGesture = onAnyGesture || (() => {});

    this.leftHanded = false;
    this.sensitivity = 1.0;
    this.enabled = true;

    // Tastatur-Zustand
    this.keys = new Set();

    // Schwimmender Touch-Stick (erscheint genau dort, wo der Daumen aufsetzt)
    this.movePointerId = null;
    this.moveOrigin = { x: 0, y: 0 };
    this.moveCurrent = { x: 0, y: 0 };
    this.moveVec = { x: 0, y: 0 }; // x: rechts/links (-1..1), y: vor/zurück (-1..1)
    this.stickRadius = 56;
    this.stickDeadzone = 8;

    // Blick-Ziehen (Touch rechts oder Maus-Ziehen)
    this.lookPointerId = null;
    this.lookStart = { x: 0, y: 0 };
    this.lookLast = { x: 0, y: 0 };
    this.lookDragged = false;
    this.lookVelYaw = 0;
    this.lookVelPitch = 0;
    this.pendingYaw = 0;
    this.pendingPitch = 0;

    // Visuelles Feedback-Element für den schwimmenden Daumen-Stick
    this.stickEl = document.getElementById('touch-stick');
    this.knobEl = document.getElementById('touch-stick-knob');

    this.bindEvents();
  }

  setLeftHanded(val) {
    this.leftHanded = !!val;
  }

  setSensitivity(val) {
    this.sensitivity = Math.max(0.5, Math.min(2.0, Number(val) || 1.0));
  }

  setEnabled(val) {
    this.enabled = !!val;
    if (!this.enabled) {
      this.resetPointers();
      this.keys.clear();
    }
  }

  resetPointers() {
    this.movePointerId = null;
    this.lookPointerId = null;
    this.moveVec.x = 0;
    this.moveVec.y = 0;
    if (this.stickEl) this.stickEl.classList.remove('active');
  }

  bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e), { passive: false });
    window.addEventListener('pointermove', (e) => this.onPointerMove(e), { passive: false });
    window.addEventListener('pointerup', (e) => this.onPointerUp(e), { passive: false });
    window.addEventListener('pointercancel', (e) => this.onPointerUp(e), { passive: false });

    window.addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      this.onAnyGesture();
      const code = e.code;
      this.keys.add(code);
      if (code === 'KeyE' || code === 'Space' || code === 'Enter') {
        if (code === 'Space') e.preventDefault();
        this.onInteractKey();
      } else if (code === 'KeyL') {
        this.onLanternToggle();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.resetPointers();
    });
  }

  isMoveZone(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const relX = (clientX - rect.left) / Math.max(1, rect.width);
    const relY = (clientY - rect.top) / Math.max(1, rect.height);
    // Nur untere 72 % des linken (bzw. rechten bei Linkshänder) Bereichs aktivieren den Stick
    if (relY < 0.24) return false;
    return this.leftHanded ? relX > 0.56 : relX < 0.44;
  }

  onPointerDown(e) {
    if (!this.enabled) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    this.onAnyGesture();

    // Touch vs Maus: Mit der Maus immer Blick-Ziehen + Direktklick; per Touch schwimmender Stick + Blick-Ziehen!
    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    if (isTouch && this.movePointerId === null && this.isMoveZone(e.clientX, e.clientY)) {
      e.preventDefault();
      this.movePointerId = e.pointerId;
      this.moveOrigin = { x: e.clientX, y: e.clientY };
      this.moveCurrent = { x: e.clientX, y: e.clientY };
      this.moveVec = { x: 0, y: 0 };
      this.updateStickVisual(true);
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events
      }
      return;
    }

    if (this.lookPointerId === null) {
      if (isTouch) e.preventDefault();
      this.lookPointerId = e.pointerId;
      this.lookStart = { x: e.clientX, y: e.clientY };
      this.lookLast = { x: e.clientX, y: e.clientY };
      this.lookDragged = false;
      this.lookVelYaw = 0;
      this.lookVelPitch = 0;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  }

  onPointerMove(e) {
    if (!this.enabled) return;

    if (e.pointerId === this.movePointerId) {
      e.preventDefault();
      this.moveCurrent = { x: e.clientX, y: e.clientY };
      const dx = e.clientX - this.moveOrigin.x;
      const dy = e.clientY - this.moveOrigin.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= this.stickDeadzone) {
        this.moveVec.x = 0;
        this.moveVec.y = 0;
      } else {
        const clamped = Math.min(dist, this.stickRadius);
        const mag = (clamped - this.stickDeadzone) / (this.stickRadius - this.stickDeadzone);
        this.moveVec.x = (dx / dist) * mag;
        this.moveVec.y = (-dy / dist) * mag; // hoch = vorwärts (+1)
      }
      this.updateStickVisual(true);
      return;
    }

    if (e.pointerId === this.lookPointerId) {
      if (e.pointerType === 'touch') e.preventDefault();
      const dx = e.clientX - this.lookLast.x;
      const dy = e.clientY - this.lookLast.y;
      this.lookLast = { x: e.clientX, y: e.clientY };

      const totalDist = Math.hypot(e.clientX - this.lookStart.x, e.clientY - this.lookStart.y);
      if (totalDist > 10) {
        this.lookDragged = true;
      }

      const scale = (e.pointerType === 'touch' ? 0.0052 : 0.0038) * this.sensitivity;
      const dYaw = -dx * scale;
      const dPitch = -dy * scale;
      this.pendingYaw += dYaw;
      this.pendingPitch += dPitch;
      this.lookVelYaw = dYaw;
      this.lookVelPitch = dPitch;
    }
  }

  onPointerUp(e) {
    if (e.pointerId === this.movePointerId) {
      // Kurzer Tipp in der Stick-Zone ohne Ziehen kann trotzdem ein 3D-Objekt antippen!
      const moved = Math.hypot(e.clientX - this.moveOrigin.x, e.clientY - this.moveOrigin.y);
      this.movePointerId = null;
      this.moveVec.x = 0;
      this.moveVec.y = 0;
      this.updateStickVisual(false);
      if (moved < 10 && this.enabled) {
        this.onTapWorld(e.clientX, e.clientY);
      }
      return;
    }

    if (e.pointerId === this.lookPointerId) {
      const wasDrag = this.lookDragged;
      this.lookPointerId = null;
      this.lookDragged = false;
      if (!wasDrag && this.enabled) {
        this.onTapWorld(e.clientX, e.clientY);
      }
    }
  }

  updateStickVisual(active) {
    if (!this.stickEl || !this.knobEl) return;
    if (!active) {
      this.stickEl.classList.remove('active');
      return;
    }
    this.stickEl.classList.add('active');
    this.stickEl.style.left = `${this.moveOrigin.x}px`;
    this.stickEl.style.top = `${this.moveOrigin.y}px`;

    const dx = this.moveCurrent.x - this.moveOrigin.x;
    const dy = this.moveCurrent.y - this.moveOrigin.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, this.stickRadius);
    const ox = dist > 0.1 ? (dx / dist) * clamped : 0;
    const oy = dist > 0.1 ? (dy / dist) * clamped : 0;
    this.knobEl.style.transform = `translate(${ox}px, ${oy}px)`;
  }

  // Liefert Bewegungsvektor und Blickänderung für den aktuellen Frame
  sample(dt) {
    let forward = this.moveVec.y;
    let strafe = this.moveVec.x;
    let turn = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD')) strafe += 1;
    if (this.keys.has('KeyA')) strafe -= 1;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyQ')) turn += 1;
    if (this.keys.has('ArrowRight')) turn -= 1;

    const len = Math.hypot(forward, strafe);
    if (len > 1) {
      forward /= len;
      strafe /= len;
    }

    // Sanftes Nachgleiten nach Touch-Blick-Ziehen
    let dYaw = this.pendingYaw + turn * 1.85 * dt;
    let dPitch = this.pendingPitch;
    this.pendingYaw = 0;
    this.pendingPitch = 0;

    if (this.lookPointerId === null) {
      dYaw += this.lookVelYaw * 0.45;
      dPitch += this.lookVelPitch * 0.35;
      const damp = Math.exp(-12 * dt);
      this.lookVelYaw *= damp;
      this.lookVelPitch *= damp;
      if (Math.abs(this.lookVelYaw) < 0.0002) this.lookVelYaw = 0;
      if (Math.abs(this.lookVelPitch) < 0.0002) this.lookVelPitch = 0;
    }

    return { forward, strafe, dYaw, dPitch };
  }
}

// Prozedurale Material-Texturen (Farb- & Reliefkarten) für authentischen Sandstein, Eiche, Eis & Steinboden
import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function seededNoise(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function wrapTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Fränkischer Keuper-Sandstein: behauene Quader mit Mörtelfugen, feiner Körnung und leichter Feuchtepatina
export function createSandstoneTextures(repeatX = 3, repeatY = 2) {
  const w = 512;
  const h = 512;
  const cColor = makeCanvas(w, h);
  const ctx = cColor.getContext('2d');
  const cBump = makeCanvas(w, h);
  const btx = cBump.getContext('2d');
  const rng = seededNoise(4217);

  // Mörtelgrund
  ctx.fillStyle = '#3c362f';
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = '#242424';
  btx.fillRect(0, 0, w, h);

  const rows = 8;
  const rowH = h / rows;

  for (let r = 0; r < rows; r++) {
    const cols = 4 + (r % 2);
    const offset = (r % 2) * (w / cols) * 0.5;
    const colW = w / cols;
    for (let i = -1; i <= cols; i++) {
      const bx = i * colW + offset;
      const by = r * rowH;
      const pad = 4;

      // Warme Sandstein-Tönung (Ocker-Grau bis rötlicher Keuper)
      const baseL = 88 + Math.floor(rng() * 34);
      const rCol = Math.min(255, baseL + 22 + Math.floor(rng() * 14));
      const gCol = Math.min(255, baseL + 10 + Math.floor(rng() * 10));
      const bCol = Math.min(255, baseL - 8 + Math.floor(rng() * 10));

      ctx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      ctx.fillRect(bx + pad, by + pad, colW - pad * 2, rowH - pad * 2);

      // Feine behauene Kante (oberes Licht / unterer Schatten)
      ctx.fillStyle = 'rgba(255,244,220,0.09)';
      ctx.fillRect(bx + pad, by + pad, colW - pad * 2, 3);
      ctx.fillStyle = 'rgba(18,14,10,0.20)';
      ctx.fillRect(bx + pad, by + rowH - pad - 4, colW - pad * 2, 4);

      const bumpL = 165 + Math.floor(rng() * 55);
      btx.fillStyle = `rgb(${bumpL},${bumpL},${bumpL})`;
      btx.fillRect(bx + pad, by + pad, colW - pad * 2, rowH - pad * 2);
    }
  }

  // Sandsteinkörnung & dezente Feuchtespuren
  for (let i = 0; i < 6500; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const sz = 1 + rng() * 2.5;
    const dark = rng() > 0.45;
    ctx.fillStyle = dark ? 'rgba(25,20,16,0.14)' : 'rgba(235,220,192,0.09)';
    ctx.fillRect(x, y, sz, sz);
    btx.fillStyle = dark ? 'rgba(40,40,40,0.16)' : 'rgba(240,240,240,0.12)';
    btx.fillRect(x, y, sz, sz);
  }

  // Dunkle Feuchtestreifen unten an den Steinen
  const dampGrad = ctx.createLinearGradient(0, h * 0.6, 0, h);
  dampGrad.addColorStop(0, 'rgba(18,22,26,0)');
  dampGrad.addColorStop(1, 'rgba(16,22,26,0.26)');
  ctx.fillStyle = dampGrad;
  ctx.fillRect(0, 0, w, h);

  return {
    map: wrapTex(cColor, repeatX, repeatY, true),
    bumpMap: wrapTex(cBump, repeatX, repeatY, false),
  };
}

// Steinplatten-Kellerboden mit Fugen und abgelaufener Patina
export function createFloorTextures(repeatX = 4, repeatY = 6) {
  const w = 512;
  const h = 512;
  const cColor = makeCanvas(w, h);
  const ctx = cColor.getContext('2d');
  const cBump = makeCanvas(w, h);
  const btx = cBump.getContext('2d');
  const rng = seededNoise(9911);

  ctx.fillStyle = '#262421';
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = '#202020';
  btx.fillRect(0, 0, w, h);

  const grid = 4;
  const cell = w / grid;
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const shift = (y % 2) * (cell * 0.35);
      for (let rep = -1; rep <= 1; rep++) {
        const px = x * cell + shift + rep * w;
        if (px + cell < 0 || px > w) continue;
        const py = y * cell;
        const v = 58 + Math.floor(rng() * 24);
        ctx.fillStyle = `rgb(${v + 8},${v + 5},${v})`;
        ctx.fillRect(px + 3, py + 3, cell - 6, cell - 6);
        const bv = 155 + Math.floor(rng() * 60);
        btx.fillStyle = `rgb(${bv},${bv},${bv})`;
        btx.fillRect(px + 3, py + 3, cell - 6, cell - 6);
      }
    }
  }

  for (let i = 0; i < 4800; i++) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(15,15,14,0.16)' : 'rgba(195,186,170,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  return {
    map: wrapTex(cColor, repeatX, repeatY, true),
    bumpMap: wrapTex(cBump, repeatX, repeatY, false),
  };
}

// Gealtertes Eichenholz für Regale, Balken, Klappen und Trenntür
export function createOakTextures(repeatX = 1, repeatY = 1, tone = 'dark') {
  const w = 256;
  const h = 256;
  const cColor = makeCanvas(w, h);
  const ctx = cColor.getContext('2d');
  const cBump = makeCanvas(w, h);
  const btx = cBump.getContext('2d');
  const rng = seededNoise(tone === 'light' ? 3033 : 7177);

  ctx.fillStyle = tone === 'light' ? '#9e7c52' : '#573c25';
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = '#909090';
  btx.fillRect(0, 0, w, h);

  // Bohlen-Trennfugen
  const planks = 4;
  const pH = h / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * pH;
    const delta = (rng() - 0.5) * 18;
    const baseR = (tone === 'light' ? 156 : 88) + delta;
    const baseG = (tone === 'light' ? 122 : 61) + delta * 0.7;
    const baseB = (tone === 'light' ? 82 : 39) + delta * 0.5;
    ctx.fillStyle = `rgb(${Math.round(baseR)},${Math.round(baseG)},${Math.round(baseB)})`;
    ctx.fillRect(0, y0 + 2, w, pH - 3);

    // Maserungslinien
    for (let g = 0; g < 26; g++) {
      const gy = y0 + 3 + rng() * (pH - 6);
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(26,15,8,0.18)' : 'rgba(218,184,132,0.09)';
      ctx.lineWidth = 0.8 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(w * 0.33, gy + (rng() - 0.5) * 5, w * 0.66, gy + (rng() - 0.5) * 5, w, gy);
      ctx.stroke();

      btx.strokeStyle = rng() > 0.5 ? 'rgba(55,55,55,0.28)' : 'rgba(210,210,210,0.2)';
      btx.lineWidth = 1;
      btx.beginPath();
      btx.moveTo(0, gy);
      btx.lineTo(w, gy);
      btx.stroke();
    }

    ctx.fillStyle = 'rgba(18,10,5,0.55)';
    ctx.fillRect(0, y0, w, 2);
    btx.fillStyle = '#202020';
    btx.fillRect(0, y0, w, 2);
  }

  return {
    map: wrapTex(cColor, repeatX, repeatY, true),
    bumpMap: wrapTex(cBump, repeatX, repeatY, false),
  };
}

// Kristallines Natureis für den Kühldom
export function createIceTexture() {
  const w = 256;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = seededNoise(5151);

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#bfe0f2');
  grad.addColorStop(0.5, '#89bdd9');
  grad.addColorStop(1, '#cde9f7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Feine Eisrisse & Luftblasen
  for (let i = 0; i < 45; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.18 + rng() * 0.35})`;
    ctx.lineWidth = 0.8 + rng() * 1.6;
    const x1 = rng() * w;
    const y1 = rng() * h;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + (rng() - 0.5) * 90, y1 + (rng() - 0.5) * 90);
    ctx.stroke();
  }
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = 'rgba(245,252,255,0.35)';
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h, 0.8 + rng() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  return wrapTex(c, 1, 1, true);
}

// Dynamische Kreidetafel-Textur für die Auftrags- & Wettertafel im Vorkeller
export function createChalkboardTexture() {
  const canvas = makeCanvas(512, 340);
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function redraw(outside, ordersCount, taler) {
    ctx.fillStyle = '#1f2529';
    ctx.fillRect(0, 0, 512, 340);

    // Leichter Kreidestaub
    ctx.fillStyle = 'rgba(225,220,205,0.04)';
    for (let i = 0; i < 12; i++) {
      ctx.fillRect(20 + i * 38, 18, 22, 304);
    }

    ctx.strokeStyle = '#7f6240';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 330);

    ctx.fillStyle = '#e7dec7';
    ctx.font = '600 28px Georgia, serif';
    ctx.fillText('KELLERTAFEL', 32, 54);

    ctx.strokeStyle = 'rgba(231,222,199,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 68);
    ctx.lineTo(480, 68);
    ctx.stroke();

    ctx.font = '600 22px sans-serif';
    ctx.fillStyle = '#d7cbb0';
    ctx.fillText(`${outside.seasonName} · Tag ${outside.dayInSeason} (${outside.phaseLabel})`, 32, 110);

    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#b9d1de';
    ctx.fillText(`Außen: ${outside.temp.toFixed(0)} °C · ${outside.hum} % rF`, 32, 150);
    ctx.fillText(`Taupunkt außen: ${outside.dewPoint.toFixed(1)} °C`, 32, 182);
    ctx.fillText(`Wetter: ${outside.weatherName}`, 32, 214);

    ctx.fillStyle = '#e4bd74';
    ctx.fillText(`Offene Aufträge: ${ordersCount}   |   Kasse: ${taler} Taler`, 32, 266);

    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#9aa8b0';
    ctx.fillText('Antippen zum Öffnen des Auftragsbretts', 32, 306);

    tex.needsUpdate = true;
  }

  return { texture: tex, redraw };
}

// Weicher kreisförmiger Nebel-/Staub-/Rauch-Sprite (verhindert kantige Rechteck-Partikel!)
export function createSoftParticleTexture() {
  const s = 128;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.68, 'rgba(255,255,255,0.14)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Sanft auslaufender Lichtstrahl-Verlauf an allen 4 Rändern (keine harten Dreieckskanten!)
export function createLightBeamTexture() {
  const w = 128;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    const fadeV = Math.sin(Math.min(1, v * 1.15) * Math.PI) * (1 - v * 0.65);
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const fadeH = Math.pow(Math.sin(u * Math.PI), 2.2);
      const a = Math.max(0, Math.min(255, Math.round(fadeV * fadeH * 225)));
      const idx = (y * w + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = a;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Graviertes Messing-Hygrometer-Zifferblatt für das Hauptgewölbe
export function createHygrometerDialTexture() {
  const s = 256;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const cx = s / 2;
  const cy = s / 2;

  ctx.fillStyle = '#e7ddc4';
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  // Farbige Skalenbögen (trocken / ideal / Taupunkt)
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#c59d54';
  ctx.beginPath();
  ctx.arc(cx, cy, 94, Math.PI * 0.82, Math.PI * 1.18);
  ctx.stroke();

  ctx.strokeStyle = '#4e8a62';
  ctx.beginPath();
  ctx.arc(cx, cy, 94, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();

  ctx.strokeStyle = '#a84436';
  ctx.beginPath();
  ctx.arc(cx, cy, 94, Math.PI * 1.82, Math.PI * 2.18);
  ctx.stroke();

  // Feine Teilstriche
  ctx.strokeStyle = '#2d261e';
  for (let i = 0; i <= 12; i++) {
    const ang = Math.PI * 0.82 + (i / 12) * Math.PI * 1.36;
    const r0 = i % 3 === 0 ? 74 : 82;
    const r1 = 104;
    ctx.lineWidth = i % 3 === 0 ? 3.5 : 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.stroke();
  }

  ctx.fillStyle = '#2a2219';
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('FEUCHTE %', cx, cy - 28);
  ctx.font = '600 18px sans-serif';
  ctx.fillText('40', cx - 64, cy + 54);
  ctx.fillText('70', cx, cy - 52);
  ctx.fillText('100', cx + 62, cy + 54);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = '#7e3024';
  ctx.fillText('TAUPUNKT', cx, cy + 84);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Handwerkliche Käserinde (gebürsteter Bergkäse oder marmorierter Felsenkeller-Blauschimmel)
export function createCheeseRindTexture(isBlue = false) {
  const s = 256;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const rng = seededNoise(isBlue ? 8842 : 4419);

  ctx.fillStyle = isBlue ? '#d4d6ca' : '#d6a44e';
  ctx.fillRect(0, 0, s, s);

  if (isBlue) {
    // Organische blau-schieferfarbene Edelschimmel-Marmorierung + feine Pikier-Punkte
    for (let i = 0; i < 65; i++) {
      const x = rng() * s;
      const y = rng() * s;
      const r = 6 + rng() * 18;
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, 'rgba(54, 92, 114, 0.52)');
      g.addColorStop(1, 'rgba(54, 92, 114, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = 'rgba(38, 62, 78, 0.48)';
      ctx.beginPath();
      ctx.arc(rng() * s, rng() * s, 1.2 + rng() * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Gebürstete Naturrinde mit feiner Salz-Patina
    for (let y = 0; y < s; y += 3) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(130, 82, 24, 0.14)' : 'rgba(246, 224, 166, 0.14)';
      ctx.fillRect(0, y, s, 2);
    }
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rng() > 0.45 ? 'rgba(110, 68, 20, 0.18)' : 'rgba(255, 240, 205, 0.16)';
      ctx.fillRect(rng() * s, rng() * s, 2.5, 2.5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Geschnitztes Eichen-Holzschild über Gewölbe-Torbögen (z. B. KÜHLDOM, SICKERSTOLLEN, ANNO 1894)
export function createWoodSignTexture(title, subtitle = '') {
  const w = 384;
  const h = 112;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#3b2819';
  ctx.fillRect(0, 0, w, h);
  // Dezente Maserung
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20,11,5,0.22)' : 'rgba(180,136,84,0.08)';
    ctx.fillRect(0, i * 6, w, 3);
  }
  ctx.strokeStyle = '#9c7742';
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  ctx.fillStyle = '#ebd7b0';
  ctx.textAlign = 'center';
  ctx.font = '600 32px Georgia, serif';
  ctx.fillText(title, w / 2, subtitle ? 56 : 68);
  if (subtitle) {
    ctx.fillStyle = '#bda57d';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(subtitle, w / 2, 88);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}



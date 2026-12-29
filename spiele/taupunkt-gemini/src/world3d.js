// Echte 3D-Felsenkeller-Welt mit Three.js: Sandstein-Tonnengewölbe, Lichtschächte, Laterne mit Zugluft-Rauch,
// Taupunkt-Nebel, dynamische Reifegüter, interaktive Mechanismen und adaptives Qualitäts-Scaling.
import * as THREE from '../vendor/three.module.min.js';
import { ROOMS, SHELF_SLOTS, GOODS, MECHANISMS, SEASONS } from './data.js';
import {
  createSandstoneTextures,
  createFloorTextures,
  createOakTextures,
  createIceTexture,
  createChalkboardTexture,
  createSoftParticleTexture,
  createLightBeamTexture,
  createHygrometerDialTexture,
  createCheeseRindTexture,
  createWoodSignTexture,
} from './textures.js';
import { detectRoomAt, getTutorialHint } from './simulation.js';

export class CellarWorld3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0e12);
    this.scene.fog = new THREE.FogExp2(0x0d1116, 0.052);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.08, 42);
    this.camera.rotation.order = 'YXZ';

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.qualityTier = 'high'; // 'high' | 'medium' | 'low'
    this.autoQuality = true;
    this.fpsHistory = [];
    this.currentFps = 60;
    this.lowFpsTimer = 0;

    // Interaktive 3D-Objekte für Raycasting & Highlight
    this.interactables = []; // Array<{ mesh, hitObj, type, id, label, room, worldPos }>
    this.raycaster = new THREE.Raycaster();
    this.highlightedId = null;

    // Dynamische Szenen-Referenzen
    this.slotVisuals = new Map(); // slotId -> { group, marker, batchMesh, statusRing, lastKey }
    this.mechVisuals = {};
    this.barrierVisuals = {};
    this.iceBlockMeshes = [];
    this.waterMesh = null;
    this.crackGroup = null;
    this.shaftLight = null;
    this.shaftBeamMat = null;
    this.ventBeamMat = null;
    this.chalkboard = null;
    this.hygroNeedle = null;
    this.tutorialBeacon = null;

    // Laterne & Partikel
    this.lanternGroup = null;
    this.lanternLight = null;
    this.lanternFlame = null;
    this.smokeParticles = [];
    this.mistParticles = null;
    this.dustParticles = null;
    this.frostParticles = null;
    this.myceliumLights = [];

    // Lauf- & Schritt-Zustand
    this.playerPos = new THREE.Vector3(0, 1.62, 1.65);
    this.yaw = 0;
    this.pitch = -0.04;
    this.walkPhase = 0;
    this.lastStepIndex = 0;
    this.stepCallback = null;
    this.elapsed = 0;

    // Gemeinsame Materialien (für dynamische Feuchte-Reflexion bei Taupunkt!)
    this.sandstoneMat = null;
    this.floorMat = null;
    this.oakDarkMat = null;
    this.oakLightMat = null;
    this.ironMat = null;
    this.brassMat = null;
    this.iceMat = null;

    this.initMaterials();
    this.buildArchitecture();
    this.buildMechanisms();
    this.buildShelves();
    this.buildLantern();
    this.buildParticles();
    this.buildTutorialBeacon();
    this.resize();
  }

  initMaterials() {
    const wallTex = createSandstoneTextures(3, 2);
    const floorTex = createFloorTextures(4, 6);
    const oakDark = createOakTextures(1, 1, 'dark');
    const oakLight = createOakTextures(1, 1, 'light');
    const iceTex = createIceTexture();

    this.sandstoneMat = new THREE.MeshPhongMaterial({
      map: wallTex.map,
      specular: new THREE.Color(0x3a3228),
      shininess: 10,
    });

    this.vaultRibMat = new THREE.MeshPhongMaterial({
      color: 0xc2b29c,
      map: wallTex.map,
      specular: new THREE.Color(0x362e24),
      shininess: 12,
    });

    this.floorMat = new THREE.MeshPhongMaterial({
      map: floorTex.map,
      specular: new THREE.Color(0x3c3a34),
      shininess: 14,
    });

    this.oakDarkMat = new THREE.MeshPhongMaterial({
      map: oakDark.map,
      specular: new THREE.Color(0x2a1f15),
      shininess: 18,
    });

    this.oakLightMat = new THREE.MeshPhongMaterial({
      map: oakLight.map,
      specular: new THREE.Color(0x33271a),
      shininess: 16,
    });

    this.ironMat = new THREE.MeshPhongMaterial({
      color: 0x3b3e42,
      specular: new THREE.Color(0x6d747d),
      shininess: 48,
    });

    this.brassMat = new THREE.MeshPhongMaterial({
      color: 0xcba052,
      specular: new THREE.Color(0xffe1a0),
      shininess: 68,
    });

    this.iceMat = new THREE.MeshPhongMaterial({
      map: iceTex,
      color: 0xbbe6ff,
      specular: new THREE.Color(0xffffff),
      shininess: 80,
      transparent: true,
      opacity: 0.86,
      emissive: new THREE.Color(0x1f4966),
      emissiveIntensity: 0.45,
    });

    this.softParticleTex = createSoftParticleTexture();
    this.lightBeamTex = createLightBeamTexture();
    this.cheeseTex = createCheeseRindTexture(false);
    this.blueCheeseTex = createCheeseRindTexture(true);
  }

  addRoomSign(parent, x, y, z, rotY, title, subtitle = '') {
    const tex = createWoodSignTexture(title, subtitle);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.34, 0.05),
      new THREE.MeshPhongMaterial({ map: tex, shininess: 14 })
    );
    sign.position.set(x, y, z);
    sign.rotation.y = rotY;
    parent.add(sign);
  }

  // Hilfsfunktion: Tonnengewölbe (echter halbzylindrischer Bogen nach +Y statt flacher Decke!)
  addVaultSegment(parent, cx, cz, width, length, wallH, archRadius, axis = 'z', ribCount = 3) {
    // Boden
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, length), this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0, cz);
    parent.add(floor);

    // Gewölbe-Decke (Halbzylinder mit Öffnung nach unten, Scheitel nach +Y)
    const span = axis === 'z' ? width * 0.5 : length * 0.5;
    const run = axis === 'z' ? length : width;
    const archGeo = new THREE.CylinderGeometry(span, span, run, 20, 1, true, -Math.PI / 2, Math.PI);
    const archMat = this.sandstoneMat.clone();
    archMat.side = THREE.BackSide;
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.rotation.order = 'YXZ';
    arch.rotation.x = -Math.PI / 2;
    if (axis === 'x') {
      arch.rotation.y = Math.PI / 2;
    }
    arch.scale.set(1, 1, archRadius / span);
    arch.position.set(cx, wallH, cz);
    parent.add(arch);

    // Protrudierende Sandstein-Gurtbögen (echte räumliche Tiefe!)
    for (let i = 0; i < ribCount; i++) {
      const t = ribCount === 1 ? 0 : -0.42 + (i / (ribCount - 1)) * 0.84;
      const offset = t * run;
      const ribGeo = new THREE.TorusGeometry(span - 0.08, 0.16, 8, 22, Math.PI);
      const rib = new THREE.Mesh(ribGeo, this.vaultRibMat);
      if (axis === 'z') {
        rib.position.set(cx, wallH, cz + offset);
        rib.scale.set(1, archRadius / span, 1);
      } else {
        rib.rotation.y = Math.PI / 2;
        rib.position.set(cx + offset, wallH, cz);
        rib.scale.set(1, archRadius / span, 1);
      }
      parent.add(rib);

      // Wandpfeiler unter jedem Gurtbogen
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH, 0.36), this.vaultRibMat);
      const p2 = p1.clone();
      if (axis === 'z') {
        p1.position.set(cx - width / 2 + 0.14, wallH / 2, cz + offset);
        p2.position.set(cx + width / 2 - 0.14, wallH / 2, cz + offset);
      } else {
        p1.position.set(cx + offset, wallH / 2, cz - length / 2 + 0.14);
        p2.position.set(cx + offset, wallH / 2, cz + length / 2 - 0.14);
      }
      parent.add(p1, p2);
    }
  }

  addWall(parent, x, y, z, w, h, d, mat = this.sandstoneMat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  addPortalWall(parent, cx, cz, totalWidth, wallH, totalH, doorW, doorH, axis = 'z') {
    const sideW = (totalWidth - doorW) / 2;
    const thick = 0.42;
    if (axis === 'z') {
      this.addWall(parent, cx - doorW / 2 - sideW / 2, totalH / 2, cz, sideW, totalH, thick);
      this.addWall(parent, cx + doorW / 2 + sideW / 2, totalH / 2, cz, sideW, totalH, thick);
      this.addWall(parent, cx, doorH + (totalH - doorH) / 2, cz, doorW, totalH - doorH, thick);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(doorW / 2 + 0.04, 0.18, 8, 20, Math.PI), this.vaultRibMat);
      arch.position.set(cx, doorH - 0.35, cz);
      const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.56), this.vaultRibMat);
      keystone.position.set(cx, doorH + 0.68, cz);
      parent.add(arch, keystone);
    } else {
      this.addWall(parent, cx, totalH / 2, cz - doorW / 2 - sideW / 2, thick, totalH, sideW);
      this.addWall(parent, cx, totalH / 2, cz + doorW / 2 + sideW / 2, thick, totalH, sideW);
      this.addWall(parent, cx, doorH + (totalH - doorH) / 2, cz, thick, totalH - doorH, doorW);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(doorW / 2 + 0.04, 0.18, 8, 20, Math.PI), this.vaultRibMat);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(cx, doorH - 0.35, cz);
      const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.32), this.vaultRibMat);
      keystone.position.set(cx, doorH + 0.68, cz);
      parent.add(arch, keystone);
    }
  }

  buildArchitecture() {
    const archGroup = new THREE.Group();
    this.scene.add(archGroup);

    const hemi = new THREE.HemisphereLight(0x7c97b3, 0x2c2218, 0.56);
    this.scene.add(hemi);

    this.roomAccentLight = new THREE.PointLight(0xf1a84e, 1.85, 13.5, 1.45);
    this.roomAccentLight.position.set(0, 2.55, -10.5);
    this.scene.add(this.roomAccentLight);

    // ============================================================
    // 1. VORKELLER (x: -3.5..3.5, z: -3.3..3.5)
    // ============================================================
    this.addVaultSegment(archGroup, 0, 0.1, 7.0, 6.8, 2.25, 1.55, 'z', 2);
    this.addWall(archGroup, -3.55, 1.9, 0.1, 0.35, 3.8, 6.9);
    this.addWall(archGroup, 3.55, 1.9, 0.1, 0.35, 3.8, 6.9);
    this.addWall(archGroup, 0, 1.9, 3.55, 7.2, 3.8, 0.35);

    // Steintreppe zum Ausgang im Süden + Lichtschacht von oben
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 0.34), this.vaultRibMat);
      step.position.set(0, 0.12 + s * 0.24, 2.2 + s * 0.27);
      archGroup.add(step);
    }
    const grateFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 1.1), this.ironMat);
    grateFrame.position.set(0, 3.55, 2.75);
    archGroup.add(grateFrame);
    for (let b = -3; b <= 3; b++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 1.0), this.ironMat);
      bar.position.set(b * 0.22, 3.55, 2.75);
      archGroup.add(bar);
    }

    // Handwerkliche Vorkeller-Details: Reservefass in Südwestecke + schmale Kreideablage unter der Kellertafel
    const spareCask = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.84, 14), this.oakDarkMat);
    spareCask.position.set(-2.75, 0.42, 2.35);
    const spareHoop = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.018, 6, 16), this.ironMat);
    spareHoop.rotation.x = Math.PI / 2;
    spareHoop.position.set(-2.75, 0.65, 2.35);
    const chalkTray = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 1.48), this.oakDarkMat);
    chalkTray.position.set(3.22, 0.94, 1.85);
    archGroup.add(spareCask, spareHoop, chalkTray);

    // Weich auslaufender Lichtstrahl vom Treppen-Lichtschacht
    this.shaftBeamMat = new THREE.MeshBasicMaterial({
      color: 0xa4c6dc,
      map: this.lightBeamTex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beamA = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.6), this.shaftBeamMat);
    beamA.position.set(0, 1.85, 2.45);
    beamA.rotation.x = -0.22;
    const beamB = beamA.clone();
    beamB.rotation.y = Math.PI / 2;
    archGroup.add(beamA, beamB);

    this.shaftLight = new THREE.SpotLight(0xa7c9df, 2.9, 12, Math.PI / 4, 0.65, 1.3);
    this.shaftLight.position.set(0, 3.7, 2.85);
    this.shaftLight.target.position.set(0, 0.2, 1.2);
    this.scene.add(this.shaftLight, this.shaftLight.target);

    // Holzschilder über den Gewölbe-Durchgängen (sofortige Orientierung ohne Menü!)
    this.addRoomSign(archGroup, 0, 2.72, -3.05, 0, 'HAUPTGEWÖLBE', 'Reifekeller');
    this.addRoomSign(archGroup, 0, 2.72, -3.55, Math.PI, 'VORKELLER', 'Treppe & Schacht');

    // ============================================================
    // 2. HAUPTGEWÖLBE (x: -4.3..4.3, z: -12.7..-3.3)
    // ============================================================
    this.addPortalWall(archGroup, 0, -3.3, 8.6, 2.25, 4.1, 2.1, 2.55, 'z');
    this.addVaultSegment(archGroup, 0, -8.0, 8.6, 9.4, 2.35, 1.85, 'z', 4);

    this.addPortalWall(archGroup, -4.3, -8.0, 9.4, 2.35, 4.3, 2.2, 2.5, 'x');
    this.addPortalWall(archGroup, 4.3, -8.0, 9.4, 2.35, 4.3, 2.2, 2.5, 'x');
    this.addPortalWall(archGroup, 0, -12.7, 8.6, 2.35, 4.3, 2.2, 2.5, 'z');

    this.addRoomSign(archGroup, -4.05, 2.72, -8.0, Math.PI / 2, 'EIS-KÜHLDOM', 'Kälteschacht');
    this.addRoomSign(archGroup, 4.05, 2.72, -8.0, -Math.PI / 2, 'SICKERSTOLLEN', 'Quelle & Klüfte');
    this.addRoomSign(archGroup, 0, 2.72, -12.45, 0, 'SOHLE II', 'ANNO 1894');

    // Zentrale steinerne Entwässerungsrinne + getrocknete Hopfen- & Kräuterbündel am Gewölbe-Querbalken
    const drainStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.02, 8.8),
      new THREE.MeshPhongMaterial({ color: 0x22262b, specular: new THREE.Color(0x6d8796), shininess: 44 })
    );
    drainStrip.position.set(0, 0.01, -8.0);
    archGroup.add(drainStrip);

    const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.16, 0.18), this.oakDarkMat);
    tieBeam.position.set(0, 2.75, -6.4);
    archGroup.add(tieBeam);
    const herbMat = new THREE.MeshPhongMaterial({ color: 0x52633c, shininess: 8 });
    for (const hx of [-1.7, -0.85, 0.9, 1.75]) {
      const bundle = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 7), herbMat);
      bundle.position.set(hx, 2.48, -6.4);
      archGroup.add(bundle);
    }

    // Dauerhafte Eichen-Abstützung nach repariertem Sandstein-Riss (sichtbare Historie deiner Pflege!)
    this.repairedBraceGroup = new THREE.Group();
    this.repairedBraceGroup.position.set(-3.9, 0, -10.2);
    const braceBeam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.25, 0.18), this.oakLightMat);
    braceBeam.position.set(0.28, 1.08, 0);
    braceBeam.rotation.z = 0.24;
    const braceFoot = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.38), this.oakDarkMat);
    braceFoot.position.set(0.52, 0.06, 0);
    this.repairedBraceGroup.add(braceBeam, braceFoot);
    this.repairedBraceGroup.visible = false;
    archGroup.add(this.repairedBraceGroup);

    this.buildWallSconce(archGroup, -1.65, 2.18, -12.42, 0xf4b05a);
    this.buildWallSconce(archGroup, -3.28, 2.15, 0.9, 0xeba14e);
    this.buildWallSconce(archGroup, 3.85, 2.2, -10.5, 0xeba14e);

    // ============================================================
    // 3. EIS-KÜHLDOM (West: x: -9.9..-4.3, z: -10.9..-5.1)
    // ============================================================
    this.addVaultSegment(archGroup, -7.1, -8.0, 5.6, 5.8, 2.25, 1.75, 'x', 2);
    this.addWall(archGroup, -9.95, 2.0, -8.0, 0.35, 4.0, 6.0);
    this.addWall(archGroup, -7.1, 2.0, -10.95, 5.8, 4.0, 0.35);
    this.addWall(archGroup, -7.1, 2.0, -5.05, 5.8, 4.0, 0.35);

    // Decken-Eisschacht (Kühldom-Schlot über dem Eislager!)
    const iceChute = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.85, 0.9, 14, 1, true),
      this.vaultRibMat
    );
    iceChute.position.set(-7.1, 3.65, -9.7);
    const chuteGlow = new THREE.Mesh(
      new THREE.CircleGeometry(0.72, 14),
      new THREE.MeshBasicMaterial({ color: 0x6eaad1 })
    );
    chuteGlow.rotation.x = Math.PI / 2;
    chuteGlow.position.set(-7.1, 3.85, -9.7);
    archGroup.add(iceChute, chuteGlow);

    const icePit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 2.4), this.vaultRibMat);
    icePit.position.set(-7.1, 0.175, -9.9);
    archGroup.add(icePit);

    this.iceBlockMeshes = [];
    for (let i = 0; i < 12; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3) % 2;
      const layer = Math.floor(i / 6);
      const blk = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.52), this.iceMat);
      blk.position.set(-7.55 + col * 0.46, 0.52 + layer * 0.36, -10.15 + row * 0.56);
      blk.rotation.y = ((i % 3) - 1) * 0.05;
      archGroup.add(blk);
      this.iceBlockMeshes.push(blk);
    }

    // ============================================================
    // 4. SICKERSTOLLEN (Ost: x: 4.3..10.3, z: -10.9..-5.1)
    // ============================================================
    this.addVaultSegment(archGroup, 7.3, -8.0, 6.0, 5.8, 2.25, 1.6, 'x', 2);
    this.addWall(archGroup, 10.35, 2.0, -8.0, 0.35, 4.0, 6.0);
    this.addWall(archGroup, 7.3, 2.0, -10.95, 6.2, 4.0, 0.35);
    this.addWall(archGroup, 7.3, 2.0, -5.05, 6.2, 4.0, 0.35);

    const troughWall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.42, 0.18), this.vaultRibMat);
    troughWall.position.set(7.4, 0.21, -9.8);
    archGroup.add(troughWall);

    this.waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.7, 0.92),
      new THREE.MeshPhongMaterial({
        color: 0x3b6e7c,
        specular: new THREE.Color(0x9bd2e0),
        shininess: 90,
        transparent: true,
        opacity: 0.86,
      })
    );
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(7.4, 0.22, -10.32);
    archGroup.add(this.waterMesh);

    // Authentische eingetiefte Sandstein-Felsklüfte (Fleurines) mit Naturstein-Einfassung + feinem Luftzug-Hauch
    for (let k = 0; k < 2; k++) {
      const fz = -7.2 - k * 1.8;
      const darkCrack = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 1.25, 0.14),
        new THREE.MeshBasicMaterial({ color: 0x090e13 })
      );
      darkCrack.position.set(10.17, 1.72, fz);
      const ledgeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.32, 0.14), this.vaultRibMat);
      ledgeL.position.set(10.12, 1.72, fz - 0.13);
      const ledgeR = ledgeL.clone();
      ledgeR.position.set(10.12, 1.72, fz + 0.13);
      const draftWisp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.softParticleTex,
          color: 0xa9ccd6,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        })
      );
      draftWisp.position.set(9.85, 1.72, fz);
      draftWisp.scale.set(0.65, 0.95, 1);
      archGroup.add(darkCrack, ledgeL, ledgeR, draftWisp);
    }

    // Fallende Sickerwasser-Tropfen in die Quellrinne
    this.waterDrops = [];
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xaad8e6, transparent: true, opacity: 0.72 });
    for (let d = 0; d < 3; d++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), dropMat);
      drop.scale.set(0.7, 1.6, 0.7);
      const dx = 6.2 + d * 1.35;
      drop.position.set(dx, 2.5 - d * 0.7, -10.25);
      archGroup.add(drop);
      this.waterDrops.push({ mesh: drop, x: dx, phase: d * 0.33 });
    }

    // ============================================================
    // 5. SOHLE II · QUELLGEWÖLBE (Nord: x: -3.7..3.7, z: -20.3..-12.7)
    // ============================================================
    this.addVaultSegment(archGroup, 0, -16.5, 7.4, 7.6, 2.25, 1.8, 'z', 3);
    this.addWall(archGroup, -3.75, 2.0, -16.5, 0.35, 4.0, 7.8);
    this.addWall(archGroup, 3.75, 2.0, -16.5, 0.35, 4.0, 7.8);
    this.addWall(archGroup, 0, 2.0, -20.35, 7.6, 4.0, 0.35);

    // Historische ANNO-1894-Archivnische an der Nordwand von Sohle II
    const nicheBack = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 1.65, 0.16),
      new THREE.MeshPhongMaterial({ color: 0x2a2723, shininess: 14 })
    );
    nicheBack.position.set(0, 1.45, -20.12);
    const nicheArch = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.14, 8, 18, Math.PI), this.vaultRibMat);
    nicheArch.position.set(0, 2.1, -20.08);
    const nicheShelf = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.36), this.oakLightMat);
    nicheShelf.position.set(0, 1.25, -19.98);
    archGroup.add(nicheBack, nicheArch, nicheShelf);
    this.addRoomSign(archGroup, 0, 2.65, -20.05, 0, 'ARCHIV 1894', 'Tiefes Quellgewölbe');

    // Alte ruhende Archivflaschen in der Nische mit rotem Wachssiegel & kleinem Votivlicht
    const oldGlassMat = new THREE.MeshPhongMaterial({
      color: 0x2d6844,
      emissive: new THREE.Color(0x0c2418),
      specular: new THREE.Color(0x9bd6b2),
      shininess: 72,
    });
    const waxSealMat = new THREE.MeshPhongMaterial({ color: 0x9c3224, emissive: new THREE.Color(0x280c08), shininess: 22 });
    for (let fb = -2; fb <= 2; fb++) {
      const btl = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.28, 10), oldGlassMat);
      btl.position.set(fb * 0.24, 1.43, -19.96);
      const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.07, 8), waxSealMat);
      seal.position.set(fb * 0.24, 1.60, -19.96);
      archGroup.add(btl, seal);
    }
    const nicheHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.softParticleTex,
        color: 0xf2c374,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    nicheHalo.position.set(0, 1.68, -19.86);
    nicheHalo.scale.set(1.5, 1.1, 1);
    archGroup.add(nicheHalo);

    const deepPool = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 24),
      new THREE.MeshPhongMaterial({
        color: 0x1e474f,
        specular: new THREE.Color(0x6fd9be),
        shininess: 85,
      })
    );
    deepPool.rotation.x = -Math.PI / 2;
    deepPool.position.set(0, 0.02, -16.5);
    archGroup.add(deepPool);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.1, 8, 24), this.vaultRibMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.08, -16.5);
    archGroup.add(rim);

    // Natürliches smaragdgrünes Leuchtmyzel in den Ecken von Sohle II
    const glowSpots = [
      [-3.1, 1.1, -15.2],
      [3.1, 1.25, -15.8],
      [-2.7, 0.85, -19.5],
      [2.6, 0.95, -19.4],
    ];
    const glowMat = new THREE.MeshPhongMaterial({
      color: 0x62d9b8,
      emissive: new THREE.Color(0x2fb895),
      emissiveIntensity: 0.85,
      shininess: 22,
    });
    this.myceliumGlowMat = glowMat;
    this.myceliumHalos = [];
    for (const [gx, gy, gz] of glowSpots) {
      for (let c = 0; c < 4; c++) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.055 + (c % 2) * 0.025, 10, 8), glowMat);
        cap.scale.set(1.2, 0.55, 1.2);
        cap.position.set(gx + (c - 1.5) * 0.09, gy + (c % 2) * 0.06, gz + ((c % 3) - 1) * 0.08);
        archGroup.add(cap);
      }
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.softParticleTex,
          color: 0x45d9b2,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.position.set(gx * 0.92, gy + 0.1, gz);
      halo.scale.set(1.2, 1.2, 1);
      archGroup.add(halo);
      this.myceliumHalos.push(halo);
    }

    // ============================================================
    // VERSPERRUNGEN VOR FREISCHALTBAREN KAMMERN (interaktiv!)
    // ============================================================
    this.barrierVisuals.kuehldom = this.buildRoomBarrier(
      archGroup,
      -4.35,
      -8.0,
      'x',
      'kuehldom',
      'Eis-Kühldom (verschlossen)'
    );
    this.barrierVisuals.sickerstollen = this.buildRoomBarrier(
      archGroup,
      4.35,
      -8.0,
      'x',
      'sickerstollen',
      'Sickerstollen (verschlossen)'
    );
    this.barrierVisuals.quellgewoelbe = this.buildRoomBarrier(
      archGroup,
      0,
      -12.75,
      'z',
      'quellgewoelbe',
      'Vermauerter Bogen · Sohle II'
    );
  }

  buildWallSconce(parent, x, y, z, colorHex) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.16), this.ironMat);
    bracket.position.set(x, y, z);
    parent.add(bracket);

    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffdf99 })
    );
    flame.scale.set(0.7, 1.4, 0.7);
    flame.position.set(x, y + 0.16, z);
    parent.add(flame);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.softParticleTex,
        color: colorHex,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(x, y + 0.18, z);
    halo.scale.set(1.15, 1.15, 1);
    parent.add(halo);
  }

  buildRoomBarrier(parent, x, z, axis, roomId, label) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    if (axis === 'x') group.rotation.y = Math.PI / 2;

    if (roomId === 'quellgewoelbe') {
      // Altes bröckeliges Ziegel-/Sandsteinmauerwerk
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.45, 0.36), this.sandstoneMat);
      wall.position.set(0, 1.22, 0);
      group.add(wall);
    } else {
      // Gekreuzte Eichenbohlen als Absperrung
      for (let i = 0; i < 4; i++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.24, 0.09), this.oakDarkMat);
        plank.position.set(0, 0.45 + i * 0.52, 0);
        plank.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.04;
        group.add(plank);
      }
      const diag = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 0.1), this.oakLightMat);
      diag.position.set(0, 1.25, 0.07);
      diag.rotation.z = 0.52;
      group.add(diag);
    }

    // Messingplakette in der Mitte
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.06), this.brassMat);
    plaque.position.set(0, 1.35, 0.22);
    group.add(plaque);

    parent.add(group);
    this.registerInteractable(group, 'barrier', roomId, label, roomId, new THREE.Vector3(x, 1.3, z));
    return group;
  }

  buildMechanisms() {
    // 1. Wetterschacht-Klappe (Ostwand Vorkeller) — echte offene Mauernische mit Eisengitter & Holzklappe!
    const ventGroup = new THREE.Group();
    ventGroup.position.set(3.32, 1.65, -0.4);
    // 4 steinerne Rahmenbalken statt massivem Block (damit die Lichtöffnung sichtbar bleibt!)
    const jambTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 1.24), this.vaultRibMat);
    jambTop.position.set(0, 0.54, 0);
    const jambBot = jambTop.clone();
    jambBot.position.set(0, -0.54, 0);
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.18, 0.14), this.vaultRibMat);
    jambL.position.set(0, 0, -0.55);
    const jambR = jambL.clone();
    jambR.position.set(0, 0, 0.55);
    ventGroup.add(jambTop, jambBot, jambL, jambR);

    // Helle Außenluft-Öffnung im Schachthintergrund + Eisengitter
    const ventSky = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.96),
      new THREE.MeshBasicMaterial({ color: 0x9ec0d4 })
    );
    ventSky.rotation.y = -Math.PI / 2;
    ventSky.position.set(0.02, 0, 0);
    ventGroup.add(ventSky);

    for (let b = -2; b <= 2; b++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.96, 6), this.ironMat);
      bar.position.set(-0.04, 0, b * 0.18);
      ventGroup.add(bar);
    }

    // Beweglicher Holz-Klappenflügel an oberem Scharnier (schwingt klar nach innen-oben auf!)
    const ventPivot = new THREE.Group();
    ventPivot.position.set(-0.14, 0.48, 0);
    const ventDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.98), this.oakDarkMat);
    ventDoor.position.set(0, -0.48, 0);
    const ventStrap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.92), this.ironMat);
    ventStrap.position.set(0, -0.25, 0);
    const ventHandle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 14), this.brassMat);
    ventHandle.rotation.y = Math.PI / 2;
    ventHandle.position.set(-0.07, -0.78, 0);
    ventPivot.add(ventDoor, ventStrap, ventHandle);
    ventGroup.add(ventPivot);

    // Weich auslaufender Luft-/Lichtstrahl schräg aus dem Wetterschacht (ohne harte Kegelränder)
    this.ventBeamMat = new THREE.MeshBasicMaterial({
      color: 0xb7d4e6,
      map: this.lightBeamTex,
      transparent: true,
      opacity: 0.20,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const vBeam = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.2), this.ventBeamMat);
    vBeam.position.set(-0.9, -0.45, 0);
    vBeam.rotation.z = -0.82;
    ventGroup.add(vBeam);

    this.scene.add(ventGroup);
    this.mechVisuals.wetterschacht = { group: ventGroup, pivot: ventPivot, skyMat: ventSky.material, targetAngle: 0.95 };
    this.registerInteractable(
      ventGroup,
      'mechanism',
      'wetterschacht',
      MECHANISMS.wetterschacht.name,
      'vorkeller',
      new THREE.Vector3(3.1, 1.55, -0.4)
    );

    // 2. Schwere Eichen-Trenntür zwischen Vorkeller & Hauptgewölbe (z = -3.3)
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-1.02, 0, -3.3);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.04, 2.38, 0.14), this.oakDarkMat);
    doorLeaf.position.set(1.02, 1.19, 0);
    for (const yBand of [0.55, 1.75]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.1, 0.17), this.ironMat);
      strap.position.set(0.98, yBand, 0);
      doorPivot.add(strap);
    }
    for (const zSide of [-0.11, 0.11]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 14), this.brassMat);
      ring.position.set(1.75, 1.15, zSide);
      doorPivot.add(ring);
    }
    doorPivot.add(doorLeaf);
    this.scene.add(doorPivot);
    this.mechVisuals.eichentuer = { group: doorPivot, targetAngle: 1.55 };
    this.registerInteractable(
      doorPivot,
      'mechanism',
      'eichentuer',
      MECHANISMS.eichentuer.name,
      'hauptgewoelbe',
      new THREE.Vector3(0, 1.25, -3.3)
    );

    // 3. Kühldom-Luke (im Eis-Kühldom am Übergang)
    const iceHatchGroup = new THREE.Group();
    iceHatchGroup.position.set(-5.6, 1.4, -9.75);
    const ihFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.18), this.vaultRibMat);
    const ihPivot = new THREE.Group();
    ihPivot.position.set(0, 0.48, 0.1);
    const ihLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.08), this.oakLightMat);
    ihLeaf.position.set(0, -0.48, 0);
    const ihRing = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 14), this.brassMat);
    ihRing.position.set(0, -0.78, 0.06);
    ihPivot.add(ihLeaf, ihRing);
    iceHatchGroup.add(ihFrame, ihPivot);
    this.scene.add(iceHatchGroup);
    this.mechVisuals.kuehldom_luke = { group: iceHatchGroup, pivot: ihPivot, targetAngle: 0 };
    this.registerInteractable(
      iceHatchGroup,
      'mechanism',
      'kuehldom_luke',
      MECHANISMS.kuehldom_luke.name,
      'kuehldom',
      new THREE.Vector3(-5.6, 1.4, -9.5)
    );

    // 4. Sickerwasser-Schleuse (eisernes Handrad im Sickerstollen)
    const sluiceGroup = new THREE.Group();
    sluiceGroup.position.set(5.6, 1.05, -9.65);
    const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.25, 10), this.ironMat);
    sPost.position.set(0, -0.35, 0);
    const wheelGroup = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 18), this.ironMat);
    wheelGroup.add(rim);
    for (let sp = 0; sp < 4; sp++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 6), this.brassMat);
      spoke.rotation.z = (sp * Math.PI) / 4;
      wheelGroup.add(spoke);
    }
    wheelGroup.position.set(0, 0.28, 0.08);
    sluiceGroup.add(sPost, wheelGroup);
    this.scene.add(sluiceGroup);
    this.mechVisuals.sicker_schleuse = { group: sluiceGroup, wheel: wheelGroup, targetAngle: 0 };
    this.registerInteractable(
      sluiceGroup,
      'mechanism',
      'sicker_schleuse',
      MECHANISMS.sicker_schleuse.name,
      'sickerstollen',
      new THREE.Vector3(5.6, 1.15, -9.4)
    );

    // 5. Auftrags- & Wettertafel (Kreidetafel im Vorkeller Ostwand)
    this.chalkboard = createChalkboardTexture();
    const boardGroup = new THREE.Group();
    boardGroup.position.set(3.32, 1.52, 1.85);
    boardGroup.rotation.y = -Math.PI / 2;
    const boardPlane = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 1.05, 0.08),
      new THREE.MeshPhongMaterial({ map: this.chalkboard.texture, shininess: 8 })
    );
    boardGroup.add(boardPlane);
    this.scene.add(boardGroup);
    this.registerInteractable(
      boardGroup,
      'board',
      'keller_tafel',
      MECHANISMS.keller_tafel.name,
      'vorkeller',
      new THREE.Vector3(3.15, 1.52, 1.85)
    );

    // 6. Graviertes Messing-Wand-Hygrometer am Durchgang zum Hauptgewölbe (Westseite)
    const hygroTex = createHygrometerDialTexture();
    const hygroGroup = new THREE.Group();
    hygroGroup.position.set(-1.68, 1.60, -3.05);
    const dialCase = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.32, 0.08, 24), this.brassMat);
    dialCase.rotation.x = Math.PI / 2;
    const dialFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.26, 24),
      new THREE.MeshPhongMaterial({ map: hygroTex, shininess: 18 })
    );
    dialFace.position.z = 0.045;
    const needle = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.19, 0.015),
      new THREE.MeshBasicMaterial({ color: 0x9b2c20 })
    );
    needle.position.set(0, 0.06, 0.058);
    const pin = new THREE.Mesh(new THREE.CircleGeometry(0.026, 12), this.brassMat);
    pin.position.z = 0.064;
    const needlePivot = new THREE.Group();
    needlePivot.add(needle);
    hygroGroup.add(dialCase, dialFace, needlePivot, pin);
    this.scene.add(hygroGroup);
    this.hygroNeedle = needlePivot;

    // 7. Sandstein-Riss / Eichenstütze im Hauptgewölbe (sichtbar bei wallCrackActive!)
    this.crackGroup = new THREE.Group();
    this.crackGroup.position.set(-4.02, 1.4, -10.2);
    const crackLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.45, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x160e0a })
    );
    crackLine.rotation.x = 0.24;
    const warnOrb = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.34, 18),
      new THREE.MeshBasicMaterial({ color: 0xe07b42, side: THREE.DoubleSide })
    );
    warnOrb.rotation.y = Math.PI / 2;
    warnOrb.position.set(0.14, 0, 0);
    this.crackGroup.add(crackLine, warnOrb);
    this.crackGroup.visible = false;
    this.scene.add(this.crackGroup);
    this.registerInteractable(
      this.crackGroup,
      'crack',
      'wandriss',
      MECHANISMS.wandriss.name,
      'hauptgewoelbe',
      new THREE.Vector3(-3.8, 1.4, -10.2)
    );

    // 8. Treppen-Glocke / Phasenwechsel am Treppenaufgang
    const bellGroup = new THREE.Group();
    bellGroup.position.set(-1.3, 1.55, 2.55);
    const bellArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.07), this.ironMat);
    const bellCup = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 14), this.brassMat);
    bellCup.position.set(0.12, -0.16, 0);
    bellGroup.add(bellArm, bellCup);
    this.scene.add(bellGroup);
    this.registerInteractable(
      bellGroup,
      'clock',
      'keller_uhr',
      'Kellerglocke · Phase wechseln',
      'vorkeller',
      new THREE.Vector3(-1.2, 1.45, 2.55)
    );
  }

  buildShelves() {
    // Eichenholz-Regalgestelle paarweise (unten + oben) aus SHELF_SLOTS erzeugen
    const rackPositions = new Map();
    for (const slot of SHELF_SLOTS) {
      const rackKey = `${slot.pos.x.toFixed(2)}_${slot.pos.z.toFixed(2)}`;
      if (!rackPositions.has(rackKey)) {
        rackPositions.set(rackKey, slot);
        this.buildRackFrame(slot);
      }

      // Einzelner Regalplatz-Anker + interaktive Hitbox + dezenter Messing-Positionsring (nur wenn leer)
      const slotGroup = new THREE.Group();
      slotGroup.position.set(slot.pos.x, slot.pos.y, slot.pos.z);
      slotGroup.rotation.y = slot.rotY;

      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.88, 0.92),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.set(0, 0.36, 0);
      slotGroup.add(hitBox);

      const marker = new THREE.Mesh(
        new THREE.RingGeometry(0.20, 0.25, 20),
        new THREE.MeshBasicMaterial({
          color: 0xdab062,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.48,
        })
      );
      marker.rotation.x = -Math.PI / 2;
      marker.position.set(0, 0.015, 0);
      slotGroup.add(marker);

      // Saubere Status-Messingleiste an der Vorderkante der Eichenbohle (schneidet niemals in Käselaibe/Kisten!)
      const statusBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.045, 0.04),
        new THREE.MeshBasicMaterial({
          color: 0x7bc98f,
          transparent: true,
          opacity: 0.0,
        })
      );
      statusBar.position.set(0, -0.025, 0.43);
      slotGroup.add(statusBar);

      this.scene.add(slotGroup);
      this.slotVisuals.set(slot.id, {
        group: slotGroup,
        marker,
        statusBar,
        batchMesh: null,
        lastKey: '',
      });
      this.registerInteractable(
        slotGroup,
        'shelf',
        slot.id,
        slot.label,
        slot.room,
        new THREE.Vector3(slot.pos.x, slot.pos.y + 0.32, slot.pos.z)
      );
    }
  }

  buildRackFrame(slot) {
    const rack = new THREE.Group();
    rack.position.set(slot.pos.x, 0, slot.pos.z);
    rack.rotation.y = slot.rotY;

    // 4 massive Eichenpfosten
    for (const sx of [-0.62, 0.62]) {
      for (const sz of [-0.36, 0.36]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.05, 0.11), this.oakDarkMat);
        post.position.set(sx, 1.025, sz);
        rack.add(post);
      }
    }
    // Zwei Bohlen-Ebenen (unten y=0.52, oben y=1.50)
    for (const yPlank of [0.52, 1.50]) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 0.84), this.oakLightMat);
      plank.position.set(0, yPlank, 0);
      rack.add(plank);
    }
    this.scene.add(rack);
  }

  // Mehrteilige, sofort wiedererkennbare 3D-Modelle für jedes Reifegut (mit sichtbarem Reifegrad!)
  createGoodMesh(goodId, progress, ready, quality) {
    const g = new THREE.Group();
    const good = GOODS[goodId];
    const model = good ? good.model : 'barrel';

    if (model === 'barrel') {
      // Fränkisches Eichen-Rotbierfass (liegend auf Holzkeilen mit 4 Eisenreifen & Messingzapfen)
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.72, 16), this.oakDarkMat);
      body.rotation.z = Math.PI / 2;
      body.scale.set(1.0, 1.0, 1.12);
      body.position.set(0, 0.33, 0);
      g.add(body);

      for (const rx of [-0.26, -0.1, 0.1, 0.26]) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.018, 8, 18), this.ironMat);
        hoop.rotation.y = Math.PI / 2;
        hoop.position.set(rx, 0.33, 0);
        g.add(hoop);
      }
      // Messinghahn vorne
      const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), this.brassMat);
      tap.rotation.x = Math.PI / 2;
      tap.position.set(0, 0.26, 0.33);
      g.add(tap);

      // Zwei Lagerkeile
      for (const cx of [-0.22, 0.22]) {
        const chock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.56), this.oakLightMat);
        chock.position.set(cx, 0.045, 0);
        g.add(chock);
      }
    } else if (model === 'cheese_wheel' || model === 'blue_cheese') {
      // Fichtenbrett + fein texturierter Käselaib (Naturrinde / echte Blauschimmel-Marmorierung)
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.045, 0.62), this.oakLightMat);
      board.position.set(0, 0.025, 0);
      g.add(board);

      const rindTint =
        model === 'blue_cheese'
          ? new THREE.Color(0xf2f4f0).lerp(new THREE.Color(0xc4d8e2), progress * 0.75)
          : new THREE.Color(0xfff5db).lerp(new THREE.Color(0xe6b45c), progress * 0.85);
      const wheelMat = new THREE.MeshPhongMaterial({
        map: model === 'blue_cheese' ? this.blueCheeseTex : this.cheeseTex,
        color: rindTint,
        specular: new THREE.Color(0x3a3224),
        shininess: 14,
      });
      const h = model === 'blue_cheese' ? 0.27 : 0.21;
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, h, 20), wheelMat);
      wheel.position.set(0, 0.048 + h / 2, 0);
      g.add(wheel);

      // Feine Leinen-Banderole um den Laib + kleiner Messing-Käsestecher bei reifen Laiben
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.292, 0.294, 0.055, 20, 1, true),
        new THREE.MeshPhongMaterial({ color: model === 'blue_cheese' ? 0x3b5869 : 0x8f4328, shininess: 6 })
      );
      band.position.set(0, 0.048 + h / 2, 0);
      g.add(band);
    } else if (model === 'crock') {
      // Steingut-Topf mit Leinentuch & Kordel
      const potMat = new THREE.MeshPhongMaterial({
        color: 0x7b5e4c,
        specular: new THREE.Color(0xa68e7a),
        shininess: 42,
      });
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.42, 16), potMat);
      pot.position.set(0, 0.21, 0);
      const cloth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.20, 0.20, 0.08, 16),
        new THREE.MeshPhongMaterial({ color: 0xdccdb3, shininess: 6 })
      );
      cloth.position.set(0, 0.43, 0);
      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.015, 6, 16), this.oakDarkMat);
      cord.rotation.x = Math.PI / 2;
      cord.position.set(0, 0.40, 0);
      g.add(pot, cloth, cord);
    } else if (model === 'apple_crate') {
      // Lattenkiste mit roten & goldenen Winteräpfeln
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.52), this.oakLightMat);
      box.position.set(0, 0.13, 0);
      g.add(box);
      const redMat = new THREE.MeshPhongMaterial({ color: 0xa83226, specular: new THREE.Color(0x664038), shininess: 32 });
      const goldMat = new THREE.MeshPhongMaterial({ color: 0xc99c3c, specular: new THREE.Color(0x705d36), shininess: 30 });
      for (let i = 0; i < 9; i++) {
        const ax = -0.20 + (i % 3) * 0.20;
        const az = -0.14 + Math.floor(i / 3) * 0.14;
        const apple = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), i % 3 === 0 ? goldMat : redMat);
        apple.position.set(ax, 0.29 + (i % 2) * 0.02, az);
        g.add(apple);
      }
    } else if (model === 'mycelium') {
      // Feuchte Eichenholzschale mit natürlich-smaragdgrün glimmenden Kellerpilzen
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.14, 16), this.oakDarkMat);
      bowl.position.set(0, 0.07, 0);
      g.add(bowl);
      const glow = new THREE.MeshPhongMaterial({
        color: 0x76e8c8,
        emissive: new THREE.Color(0x2ec79d),
        emissiveIntensity: 0.45 + progress * 0.9,
        shininess: 26,
      });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.14, 6), glow);
        stem.position.set(Math.cos(a) * 0.11, 0.18, Math.sin(a) * 0.11);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), glow);
        cap.scale.set(1.2, 0.5, 1.2);
        cap.position.set(Math.cos(a) * 0.11, 0.25 + (i % 2) * 0.04, Math.sin(a) * 0.11);
        g.add(stem, cap);
      }
    } else if (model === 'vintage_bottle') {
      // Liegende Archiv-Flasche von 1894 in Holzwiege mit Wachssiegel
      const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.28), this.oakDarkMat);
      cradle.position.set(0, 0.05, 0);
      const glassMat = new THREE.MeshPhongMaterial({
        color: 0x1e432c,
        specular: new THREE.Color(0x88b896),
        shininess: 78,
      });
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.36, 14), glassMat);
      bottle.rotation.z = Math.PI / 2;
      bottle.position.set(-0.04, 0.17, 0);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.05, 0.2, 12), glassMat);
      neck.rotation.z = Math.PI / 2;
      neck.position.set(0.22, 0.17, 0);
      const wax = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.038, 0.06, 10),
        new THREE.MeshPhongMaterial({ color: 0x9b2d22, shininess: 24 })
      );
      wax.rotation.z = Math.PI / 2;
      wax.position.set(0.31, 0.17, 0);
      g.add(cradle, bottle, neck, wax);
    }

    // Dezenter goldener Reife-Glanzpunkt über reifen Meisterstücken
    if (ready && quality >= 78) {
      const crest = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.06, 0),
        new THREE.MeshBasicMaterial({ color: 0xf4c868 })
      );
      crest.position.set(0, 0.68, 0);
      crest.name = 'readyCrest';
      g.add(crest);
    }

    return g;
  }

  // Handgetragene Messing-Öllaterne (Hauptlichtquelle + physischer Luftzug-Anzeiger durch Rauchfäden!)
  buildLantern() {
    this.lanternGroup = new THREE.Group();
    this.lanternGroup.position.set(0.34, -0.34, -0.56);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.045, 12), this.brassMat);
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12),
      new THREE.MeshPhongMaterial({
        color: 0xffd78c,
        emissive: new THREE.Color(0xf2a84b),
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.55,
        shininess: 65,
      })
    );
    glass.position.y = 0.095;
    this.lanternGlassMat = glass.material;

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.07, 12), this.brassMat);
    cap.position.y = 0.195;

    // 3 Messing-Streben rund ums Glas
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.15, 6), this.brassMat);
      rod.position.set(Math.cos(a) * 0.062, 0.095, Math.sin(a) * 0.062);
      this.lanternGroup.add(rod);
    }

    this.lanternFlame = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff0be })
    );
    this.lanternFlame.scale.set(0.75, 1.55, 0.75);
    this.lanternFlame.position.set(0, 0.09, 0);

    // Feine, weiche Rauchschwaden-Sprites über der Laterne -> biegen sich sichtbar im Luftstrom!
    this.smokeParticles = [];
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.softParticleTex,
        color: 0xe3dccd,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      });
      const p = new THREE.Sprite(mat);
      p.position.set(0, 0.24 + i * 0.04, 0);
      p.scale.set(0.06, 0.06, 1);
      this.lanternGroup.add(p);
      this.smokeParticles.push({ mesh: p, phase: i / 6 });
    }

    this.lanternGroup.add(base, glass, cap, this.lanternFlame);
    this.camera.add(this.lanternGroup);

    // Die Hauptlichtquelle des gesamten Spiels: warmes, räumlich tragendes Bernsteinlicht!
    this.lanternLight = new THREE.PointLight(0xf6b15c, 3.1, 15.5, 1.32);
    this.lanternLight.position.set(0.18, -0.05, -0.25);
    this.camera.add(this.lanternLight);

    this.scene.add(this.camera);
  }

  buildParticles() {
    // 1. Schwebende Staubkörnchen im Kellerlicht (weicher Radial-Sprite, keine Quadrate!)
    const dustCount = 120;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 16;
      dustPos[i * 3 + 1] = 0.25 + Math.random() * 2.8;
      dustPos[i * 3 + 2] = 3.0 - Math.random() * 21;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    this.dustParticles = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        map: this.softParticleTex,
        color: 0xeedcb8,
        size: 0.085,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.scene.add(this.dustParticles);

    // 2. Weiche Kondensations-Nebelschwaden (schlank & überzeichnungsfrei für hohe Bildrate!)
    const mistCount = 38;
    const mistPos = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i++) {
      mistPos[i * 3] = (Math.random() - 0.5) * 7.4;
      mistPos[i * 3 + 1] = 0.35 + Math.random() * 2.1;
      mistPos[i * 3 + 2] = 2.2 - Math.random() * 14.0;
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
    this.mistMat = new THREE.PointsMaterial({
      map: this.softParticleTex,
      color: 0xb7d4e2,
      size: 0.56,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.mistParticles = new THREE.Points(mistGeo, this.mistMat);
    this.scene.add(this.mistParticles);

    // 3. Eiskristall-Funkeln im Kühldom
    const frostCount = 32;
    const frostPos = new Float32Array(frostCount * 3);
    for (let i = 0; i < frostCount; i++) {
      frostPos[i * 3] = -9.4 + Math.random() * 4.8;
      frostPos[i * 3 + 1] = 0.3 + Math.random() * 2.5;
      frostPos[i * 3 + 2] = -10.4 + Math.random() * 4.8;
    }
    const frostGeo = new THREE.BufferGeometry();
    frostGeo.setAttribute('position', new THREE.BufferAttribute(frostPos, 3));
    this.frostMat = new THREE.PointsMaterial({
      map: this.softParticleTex,
      color: 0xcbefff,
      size: 0.14,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.frostParticles = new THREE.Points(frostGeo, this.frostMat);
    this.scene.add(this.frostParticles);
  }

  // Dezenter goldener Wegweiser-Bodenring (verdeckt niemals Objekte im Raum!)
  buildTutorialBeacon() {
    const group = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.44, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf4c462,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.04;

    const innerGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.softParticleTex,
        color: 0xf4c462,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    innerGlow.position.set(0, 0.35, 0);
    innerGlow.scale.set(0.9, 0.9, 1);

    group.add(outerRing, innerGlow);
    group.visible = false;
    this.scene.add(group);
    this.tutorialBeacon = group;

    // Dezenter 3D-Fokus-Lichtpunkt am gerade anvisierten interaktiven Objekt
    this.focusHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.softParticleTex,
        color: 0xf4ca78,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.focusHalo.scale.set(0.62, 0.62, 1);
    this.focusHalo.visible = false;
    this.scene.add(this.focusHalo);
  }

  setHighlightedTarget(target) {
    if (!this.focusHalo) return;
    if (target && target.worldPos) {
      this.focusHalo.visible = true;
      this.focusHalo.position.copy(target.worldPos);
    } else {
      this.focusHalo.visible = false;
    }
  }

  registerInteractable(rootObj, type, id, label, room, worldPos) {
    rootObj.userData.interactable = { type, id, label, room, worldPos };
    rootObj.traverse((child) => {
      if (child.isMesh) {
        child.userData.interactable = rootObj.userData.interactable;
      }
    });
    this.interactables.push({ rootObj, type, id, label, room, worldPos });
  }

  // Synchronisiert die 3D-Szene vollständig mit dem aktuellen Spielzustand
  syncState(state, outside, climates) {
    // 1. Versperrungen für noch geschlossene Kammern
    for (const [roomId, mesh] of Object.entries(this.barrierVisuals)) {
      mesh.visible = !state.unlockedRooms[roomId];
    }

    // 2. Zielwinkel der Mechanismen
    const ventAngles = { closed: 0.0, half: 0.48, open: 0.98 };
    this.mechVisuals.wetterschacht.targetAngle = ventAngles[state.mechanisms.wetterschacht] ?? 0;

    this.mechVisuals.eichentuer.targetAngle = state.mechanisms.eichentuer === 'open' ? 1.56 : 0.0;

    const ihAngles = { closed: 0.0, half: 0.5, open: 1.05 };
    this.mechVisuals.kuehldom_luke.targetAngle = ihAngles[state.mechanisms.kuehldom_luke] ?? 0;

    const slAngles = { open: 0.0, half: 1.2, closed: 2.5 };
    this.mechVisuals.sicker_schleuse.targetAngle = slAngles[state.mechanisms.sicker_schleuse] ?? 1.2;

    // 3. Wasserstand im Sickerstollen
    if (this.waterMesh) {
      const level =
        state.mechanisms.sicker_schleuse === 'closed'
          ? 0.36
          : state.mechanisms.sicker_schleuse === 'half'
            ? 0.24
            : 0.11;
      this.waterMesh.position.y = level;
    }

    // 4. Sichtbare Eisblöcke im Kühldom
    const visibleIce = state.unlockedRooms.kuehldom ? Math.ceil(state.iceBlocks) : 0;
    this.iceBlockMeshes.forEach((m, idx) => {
      m.visible = idx < visibleIce;
    });
    if (this.frostMat) {
      this.frostMat.opacity =
        visibleIce > 0 && state.mechanisms.kuehldom_luke !== 'closed' ? 0.6 : visibleIce > 0 ? 0.26 : 0;
    }

    // 5. Sandstein-Riss & dauerhafte Eichen-Abstützung im Hauptgewölbe
    if (this.crackGroup) {
      this.crackGroup.visible = !!state.wallCrackActive;
    }
    if (this.repairedBraceGroup) {
      this.repairedBraceGroup.visible = !state.wallCrackActive && (state.stats?.cracksRepaired || 0) > 0;
    }

    // 6. Tages-/Nacht- & Jahreszeiten-Licht durch den Lichtschacht + Wetterschacht
    const season = SEASONS[outside.seasonIndex] || SEASONS[0];
    const shaftHex = outside.phase === 'day' ? season.lightColorDay : season.lightColorNight;
    if (this.shaftLight) {
      this.shaftLight.color.setHex(shaftHex);
      this.shaftLight.intensity = outside.phase === 'day' ? 3.2 : 1.15;
    }
    if (this.shaftBeamMat) {
      this.shaftBeamMat.color.setHex(shaftHex);
      this.shaftBeamMat.opacity = outside.phase === 'day' ? 0.22 : 0.09;
    }
    if (this.ventBeamMat) {
      this.ventBeamMat.color.setHex(shaftHex);
      const vOpen =
        state.mechanisms.wetterschacht === 'open'
          ? 1.0
          : state.mechanisms.wetterschacht === 'half'
            ? 0.5
            : 0.0;
      this.ventBeamMat.opacity = vOpen * (outside.phase === 'day' ? 0.22 : 0.08);
      this.mechVisuals.wetterschacht.skyMat.color.setHex(shaftHex);
    }

    // 7. Physische Taupunkt-Visualisierung: Wände glänzen nass & weicher Nebel schwebt durchs Gewölbe!
    const anyCondensation = climates.vorkeller.condensation || climates.hauptgewoelbe.condensation;
    this.sandstoneMat.shininess = anyCondensation ? 68 : 10;
    this.sandstoneMat.specular.setHex(anyCondensation ? 0x8ea8b8 : 0x3a3228);
    this.floorMat.shininess = anyCondensation ? 82 : 14;
    this.floorMat.specular.setHex(anyCondensation ? 0x99b3c4 : 0x3c3a34);
    this.targetMistOpacity = anyCondensation ? 0.22 : 0.0;
    this.scene.fog.density = anyCondensation ? 0.068 : 0.046;

    // 8. Messing-Hygrometer-Nadel im Hauptgewölbe (40 % -> +1.15 rad links, 100 % -> -1.15 rad rechts)
    if (this.hygroNeedle) {
      const norm = Math.max(0, Math.min(1, (climates.hauptgewoelbe.hum - 40) / 60));
      this.hygroNeedle.rotation.z = 1.15 - norm * 2.3;
    }

    // 9. Kreidetafel im Vorkeller live neu zeichnen
    if (this.chalkboard) {
      this.chalkboard.redraw(outside, state.orders.length, state.taler);
    }

    // 10. Gedimmte Laterne -> Leuchtmyzel in Sohle II strahlt spürbar intensiver!
    if (this.myceliumGlowMat) {
      this.myceliumGlowMat.emissiveIntensity = state.lanternDimmed ? 1.65 : 0.78;
    }
    for (const h of this.myceliumHalos || []) {
      h.material.opacity = state.lanternDimmed ? 0.62 : 0.30;
    }

    // 11. Reifegüter auf allen Regalplätzen synchronisieren
    for (const slot of SHELF_SLOTS) {
      const vis = this.slotVisuals.get(slot.id);
      if (!vis) continue;
      const batch = state.shelves[slot.id];
      const unlocked = !!state.unlockedRooms[slot.unlockedRoom];
      vis.group.visible = unlocked;

      if (!batch) {
        if (vis.batchMesh) {
          vis.group.remove(vis.batchMesh);
          vis.batchMesh = null;
          vis.lastKey = '';
        }
        vis.marker.visible = state.inventory.length > 0;
        vis.statusBar.material.opacity = 0;
      } else {
        vis.marker.visible = false;
        const progress = Math.min(1, batch.phasesDone / Math.max(1, batch.phasesNeeded));
        const key = `${batch.uid}_${Math.round(progress * 4)}_${batch.ready}_${batch.careNeeded}_${Math.round(batch.currentQuality / 10)}`;
        if (vis.lastKey !== key) {
          if (vis.batchMesh) vis.group.remove(vis.batchMesh);
          vis.batchMesh = this.createGoodMesh(batch.goodId, progress, batch.ready, batch.currentQuality);
          // Interaktiv-Tag auf neu erzeugte Child-Meshes kopieren!
          const tag = vis.group.userData.interactable;
          vis.batchMesh.traverse((ch) => {
            if (ch.isMesh) ch.userData.interactable = tag;
          });
          vis.group.add(vis.batchMesh);
          vis.lastKey = key;
        }
        // Status-Leiste an der Bohlen-Vorderkante (Gold = Reif!, Türkis = Pflege nötig!, Koralle = Klima-Warnung, Moos = Stabil)
        if (batch.ready) {
          vis.statusBar.material.color.setHex(0xf4c45d);
          vis.statusBar.material.opacity = 0.92;
        } else if (batch.careNeeded) {
          vis.statusBar.material.color.setHex(0x69c7d9);
          vis.statusBar.material.opacity = 0.88;
        } else if (batch.currentQuality < 62) {
          vis.statusBar.material.color.setHex(0xd96b52);
          vis.statusBar.material.opacity = 0.82;
        } else {
          vis.statusBar.material.color.setHex(0x7ac28c);
          vis.statusBar.material.opacity = 0.48;
        }
      }
    }

    // 12. Geführter Einstiegs-Wegweiser
    const tut = getTutorialHint(state);
    if (this.tutorialBeacon) {
      if (tut && tut.target) {
        this.tutorialBeacon.visible = true;
        this.tutorialBeacon.position.set(tut.target.x, 0, tut.target.z);
      } else {
        this.tutorialBeacon.visible = false;
      }
    }
  }

  // Kollisionsprüfung gegen Wände, verschlossene Türen und Regale mit weichem Gleiten!
  canStandAt(x, z, state) {
    const r = 0.42;
    const insideRect = (b) => x >= b.minX + r && x <= b.maxX - r && z >= b.minZ + r && z <= b.maxZ - r;

    // 1. Vorkeller
    const inVK = insideRect({ minX: -3.4, maxX: 3.4, minZ: -3.15, maxZ: 2.35 });
    // 2. Hauptgewölbe
    const inHG = insideRect({ minX: -4.15, maxX: 4.15, minZ: -12.55, maxZ: -3.45 });
    // Durchgang Vorkeller <-> Hauptgewölbe (nur begehbar wenn Eichentür offen!)
    const inPortalMain =
      state.mechanisms.eichentuer === 'open' &&
      Math.abs(x) <= 0.75 &&
      z >= -3.65 &&
      z <= -2.95;

    // 3. Kühldom & Durchgang
    const inKD =
      state.unlockedRooms.kuehldom &&
      insideRect({ minX: -9.75, maxX: -4.45, minZ: -10.75, maxZ: -5.25 });
    const inPortalKD =
      state.unlockedRooms.kuehldom &&
      x >= -4.7 &&
      x <= -3.9 &&
      Math.abs(z - -8.0) <= 0.78;

    // 4. Sickerstollen & Durchgang
    const inSS =
      state.unlockedRooms.sickerstollen &&
      insideRect({ minX: 4.45, maxX: 10.15, minZ: -10.75, maxZ: -5.25 });
    const inPortalSS =
      state.unlockedRooms.sickerstollen &&
      x >= 3.9 &&
      x <= 4.7 &&
      Math.abs(z - -8.0) <= 0.78;

    // 5. Sohle II · Quellgewölbe & Durchgang
    const inQG =
      state.unlockedRooms.quellgewoelbe &&
      insideRect({ minX: -3.55, maxX: 3.55, minZ: -20.15, maxZ: -12.85 });
    const inPortalQG =
      state.unlockedRooms.quellgewoelbe &&
      Math.abs(x) <= 0.78 &&
      z >= -13.1 &&
      z <= -12.3;

    if (!(inVK || inHG || inPortalMain || inKD || inPortalKD || inSS || inPortalSS || inQG || inPortalQG)) {
      return false;
    }

    // Regale nicht durchlaufen (kompakte Kollisionskästen)
    const rackObstacles = [
      { x: -2.65, z: -0.6, hw: 0.55, hd: 0.75 },
      { x: -3.35, z: -5.4, hw: 0.55, hd: 0.75 },
      { x: 3.35, z: -5.4, hw: 0.55, hd: 0.75 },
      { x: -2.4, z: -11.4, hw: 0.75, hd: 0.55 },
      { x: 2.4, z: -11.4, hw: 0.75, hd: 0.55 },
      { x: -8.6, z: -6.5, hw: 0.55, hd: 0.75 },
      { x: -8.6, z: -9.3, hw: 0.55, hd: 0.75 },
      { x: 9.0, z: -6.5, hw: 0.55, hd: 0.75 },
      { x: 9.0, z: -9.3, hw: 0.55, hd: 0.75 },
      { x: -2.4, z: -17.6, hw: 0.55, hd: 0.75 },
      { x: 2.4, z: -17.6, hw: 0.55, hd: 0.75 },
    ];
    for (const o of rackObstacles) {
      if (Math.abs(x - o.x) < o.hw + 0.34 && Math.abs(z - o.z) < o.hd + 0.34) {
        return false;
      }
    }
    return true;
  }

  setPlayerPose(x, z, yaw, pitch) {
    this.playerPos.set(x, 1.62, z);
    this.yaw = yaw;
    this.pitch = Math.max(-0.58, Math.min(0.62, pitch));
    this.camera.position.copy(this.playerPos);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  // Prüft, welches interaktive 3D-Objekt im Blickzentrum oder am angetippten Bildschirm-Punkt liegt
  pickInteractable(ndcX = 0, ndcY = 0, maxDist = 4.6) {
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const roots = this.interactables.map((it) => it.rootObj).filter((r) => r.visible);
    const hits = this.raycaster.intersectObjects(roots, true);
    for (const hit of hits) {
      if (hit.distance > maxDist) continue;
      const info = hit.object.userData.interactable;
      if (info) return { ...info, distance: hit.distance };
    }
    return null;
  }

  // Findet das nächstliegende Ziel im Blickfeld (für komfortable Touch-Kontexttaste!)
  findFocusTarget() {
    // 1. Zuerst direktes Fadenkreuz prüfen
    const direct = this.pickInteractable(0, 0, 4.4);
    if (direct) return direct;

    // 2. Sanfte Blickkegel-Hilfe (nur Objekte wirklich vor der Nase, ±27°)
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    let best = null;
    let bestScore = Infinity;
    for (const it of this.interactables) {
      if (!it.rootObj.visible) continue;
      const toObj = it.worldPos.clone().sub(this.camera.position);
      const dist = toObj.length();
      if (dist > 3.1) continue;
      const dot = forward.dot(toObj.normalize());
      if (dot < 0.89) continue;
      const score = dist * (1.25 - dot);
      if (score < bestScore) {
        bestScore = score;
        best = { ...it, distance: dist };
      }
    }
    return best;
  }

  update(dt, input, state, climates) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.elapsed += safeDt;

    // 1. Kamera-Drehung
    this.yaw += input.dYaw;
    this.pitch = Math.max(-0.58, Math.min(0.62, this.pitch + input.dPitch));

    // 2. Bewegung mit weichem Wandgleiten
    const speed = 3.15;
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const vx = (-sinY * input.forward + cosY * input.strafe) * speed * safeDt;
    const vz = (-cosY * input.forward - sinY * input.strafe) * speed * safeDt;

    let movedDist = 0;
    if (Math.abs(vx) > 0.0001 || Math.abs(vz) > 0.0001) {
      const nx = this.playerPos.x + vx;
      const nz = this.playerPos.z + vz;
      if (this.canStandAt(nx, nz, state)) {
        movedDist = Math.hypot(vx, vz);
        this.playerPos.x = nx;
        this.playerPos.z = nz;
      } else if (this.canStandAt(nx, this.playerPos.z, state)) {
        movedDist = Math.abs(vx);
        this.playerPos.x = nx;
      } else if (this.canStandAt(this.playerPos.x, nz, state)) {
        movedDist = Math.abs(vz);
        this.playerPos.z = nz;
      }
    }

    // Dezentes Kopf- & Laternen-Wiegen beim Gehen + echtes Schrittgeräusch!
    if (movedDist > 0.002) {
      this.walkPhase += movedDist * 3.1;
      const stepIdx = Math.floor(this.walkPhase / Math.PI);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        if (this.stepCallback) this.stepCallback();
      }
    }
    const bobY = Math.sin(this.walkPhase * 2) * (movedDist > 0.002 ? 0.032 : 0.006);
    this.camera.position.set(this.playerPos.x, 1.62 + bobY, this.playerPos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    // 3. Hand-Laterne: Flackern, Dimmen & Zugluft-Rauchfäden!
    const roomId = detectRoomAt(this.playerPos.x, this.playerPos.z);
    const rc = climates[roomId] || climates.hauptgewoelbe;
    const flicker =
      Math.sin(this.elapsed * 9.3) * 0.06 +
      Math.sin(this.elapsed * 17.1) * 0.04;
    const dimMul = state.lanternDimmed ? 0.32 : 1.0;

    if (this.lanternLight) {
      this.lanternLight.intensity = (3.1 + flicker * 2.2) * dimMul;
    }
    if (this.lanternGlassMat) {
      this.lanternGlassMat.emissiveIntensity = (0.78 + flicker) * dimMul;
    }
    if (this.lanternGroup) {
      const targetY = state.lanternDimmed ? -0.44 : -0.34;
      this.lanternGroup.position.y += (targetY + Math.sin(this.walkPhase) * 0.014 - this.lanternGroup.position.y) * Math.min(1, safeDt * 10);
      this.lanternGroup.position.x = 0.34 + Math.cos(this.walkPhase) * 0.01;
    }
    if (this.lanternFlame) {
      const bend = rc.airflow * 0.018;
      this.lanternFlame.position.x = bend * Math.sin(this.elapsed * 4.5 + 1.0);
      this.lanternFlame.scale.set(0.75 * (0.7 + 0.3 * dimMul), (1.45 + flicker * 1.4) * (0.65 + 0.35 * dimMul), 0.75);
    }
    for (const sp of this.smokeParticles) {
      sp.phase = (sp.phase + safeDt * (0.35 + rc.airflow * 0.7)) % 1;
      const t = sp.phase;
      sp.mesh.position.set(
        t * rc.airflow * 0.14 + Math.sin(this.elapsed * 3 + t * 5) * 0.01,
        0.22 + t * 0.22,
        -t * rc.airflow * 0.06
      );
      const sz = 0.045 + t * 0.085;
      sp.mesh.scale.set(sz, sz, 1);
      sp.mesh.material.opacity = Math.sin(t * Math.PI) * (0.10 + rc.airflow * 0.18);
    }

    // Dynamisches Kammer-Akzentlicht folgt weich der jeweiligen Gewölbe-Stimmung (spart 7 teure Shader-Lichter!)
    if (this.roomAccentLight) {
      const targetAccent =
        roomId === 'kuehldom'
          ? { pos: [-7.1, 2.7, -8.3], col: 0x7ac8f4, inten: state.iceBlocks > 0 ? 2.0 : 0.8 }
          : roomId === 'sickerstollen'
            ? { pos: [7.4, 2.4, -8.2], col: 0x80b6bc, inten: 1.45 }
            : roomId === 'quellgewoelbe'
              ? { pos: [0, 2.1, -16.5], col: 0x45cca8, inten: state.lanternDimmed ? 1.85 : 1.1 }
              : { pos: [0, 2.55, -10.5], col: 0xf1a84e, inten: 1.9 };
      const k = Math.min(1, safeDt * 3.5);
      this.roomAccentLight.position.x += (targetAccent.pos[0] - this.roomAccentLight.position.x) * k;
      this.roomAccentLight.position.y += (targetAccent.pos[1] - this.roomAccentLight.position.y) * k;
      this.roomAccentLight.position.z += (targetAccent.pos[2] - this.roomAccentLight.position.z) * k;
      this.roomAccentLight.color.lerp(new THREE.Color(targetAccent.col), k);
      this.roomAccentLight.intensity += (targetAccent.inten - this.roomAccentLight.intensity) * k;
    }

    // 4. Weiche Animation der Mechanismen (Klappe, Eichentür, Luke, Schleuse)
    const lerp = Math.min(1, safeDt * 6.5);
    const mv = this.mechVisuals;
    if (mv.wetterschacht) {
      mv.wetterschacht.pivot.rotation.z += (mv.wetterschacht.targetAngle - mv.wetterschacht.pivot.rotation.z) * lerp;
    }
    if (mv.eichentuer) {
      mv.eichentuer.group.rotation.y += (mv.eichentuer.targetAngle - mv.eichentuer.group.rotation.y) * lerp;
    }
    if (mv.kuehldom_luke) {
      mv.kuehldom_luke.pivot.rotation.x += (-mv.kuehldom_luke.targetAngle - mv.kuehldom_luke.pivot.rotation.x) * lerp;
    }
    if (mv.sicker_schleuse) {
      mv.sicker_schleuse.wheel.rotation.z += (mv.sicker_schleuse.targetAngle - mv.sicker_schleuse.wheel.rotation.z) * lerp;
    }

    // 5. Nebel-, Staub-, Tropfen-, Fokus- & Wegweiser-Animation
    if (this.mistMat && typeof this.targetMistOpacity === 'number') {
      this.mistMat.opacity += (this.targetMistOpacity - this.mistMat.opacity) * Math.min(1, safeDt * 2.5);
      if (this.mistMat.opacity > 0.01) {
        this.mistParticles.position.y = Math.sin(this.elapsed * 0.6) * 0.14;
        this.mistParticles.position.x = Math.cos(this.elapsed * 0.35) * 0.18;
      }
    }
    if (this.dustParticles && this.qualityTier !== 'low') {
      this.dustParticles.rotation.y = Math.sin(this.elapsed * 0.08) * 0.03;
    }
    if (this.tutorialBeacon && this.tutorialBeacon.visible) {
      const pulse = 0.92 + Math.sin(this.elapsed * 3.8) * 0.1;
      this.tutorialBeacon.scale.set(pulse, 1, pulse);
    }
    if (this.focusHalo && this.focusHalo.visible) {
      const s = 0.56 + Math.sin(this.elapsed * 4.5) * 0.08;
      this.focusHalo.scale.set(s, s, 1);
    }
    if (this.waterDrops && state.unlockedRooms.sickerstollen) {
      for (const wd of this.waterDrops) {
        wd.phase = (wd.phase + safeDt * 0.42) % 1;
        const dropY = 2.6 - wd.phase * wd.phase * 2.35;
        wd.mesh.position.y = Math.max(0.24, dropY);
      }
    }

    // Sanftes Drehen der Meisterstück-Krone über reifen Gütern
    for (const vis of this.slotVisuals.values()) {
      if (vis.batchMesh) {
        const crest = vis.batchMesh.getObjectByName('readyCrest');
        if (crest) {
          crest.rotation.y += safeDt * 1.6;
          crest.position.y = 0.66 + Math.sin(this.elapsed * 3.0) * 0.04;
        }
      }
    }

    // 6. Adaptiver Performance-Regler (drosselt Pixel-Ratio automatisch auf schwachen Mobilgeräten)
    this.updatePerformanceGovernor(dt);

    // 7. Rendern!
    this.renderer.render(this.scene, this.camera);
  }

  updatePerformanceGovernor(dt) {
    if (dt <= 0 || dt > 1) return;
    const fps = 1 / dt;
    this.fpsHistory.push(fps);
    if (this.fpsHistory.length > 30) this.fpsHistory.shift();
    const avg = this.fpsHistory.reduce((a, b) => a + b, 0) / this.fpsHistory.length;
    this.currentFps = Math.round(avg);

    if (!this.autoQuality) return;
    if (avg < 24) {
      this.lowFpsTimer += dt;
      if (this.lowFpsTimer > 2.0 && this.qualityTier === 'high') {
        this.setQualityTier('medium');
        this.lowFpsTimer = 0;
      } else if (this.lowFpsTimer > 2.5 && this.qualityTier === 'medium') {
        this.setQualityTier('low');
        this.lowFpsTimer = 0;
      }
    } else {
      this.lowFpsTimer = Math.max(0, this.lowFpsTimer - dt * 0.5);
    }
  }

  setQualityTier(tier) {
    this.qualityTier = tier;
    const cap = tier === 'high' ? 1.25 : tier === 'medium' ? 0.9 : 0.7;
    const dpr = Math.min(window.devicePixelRatio || 1, cap);
    this.renderer.setPixelRatio(dpr);
    if (this.dustParticles) this.dustParticles.visible = tier !== 'low';
  }

  resize() {
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    // Im Hochformat auf dem Handy etwas breiteres vertikales Sichtfeld für guten Raumüberblick!
    this.camera.fov = w < h ? 72 : 60;
    this.camera.updateProjectionMatrix();
    const cap = this.qualityTier === 'high' ? 1.25 : this.qualityTier === 'medium' ? 0.9 : 0.7;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    this.renderer.setSize(w, h, false);
  }
}

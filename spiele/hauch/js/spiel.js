import { Glas, DT, N as KN, weich, stufe } from './glas.js';
import { FORMEN, FORM, MOTIVE, profil, radius, eigenform } from './formen.js';
import { zufall, klemm, streu } from './zufall.js';
import { amBaum, finde, alter, rolle, TALENTE, uebernimm, HEUTE, START } from './familie.js';
import * as R from './regeln.js';
import * as St from './stand.js';
import * as Sp from './speicher.js';
import * as Z from './szene.js';
import { machMaler, bildVon, krone } from './malglas.js';
import { Klang, LIEDER } from './klang.js';

const $ = q => document.querySelector(q), ui = $('#ui'), blatt = $('#blatt'), cv = $('#bild'), x = cv.getContext('2d');
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const IK = { menue: '<path d="M4 7h16M4 12h16M4 17h16"/>', ton: '<path d="M4 9v6h4l5 4V5L8 9zM16 9q2 3 0 6M18.5 6.5q4 5.500 0 11"/>', stumm: '<path d="M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6"/>', neu: '<path d="M19 12a7 7 0 1 1-2-5M19 4v4h-4"/>' };
const ik = (n, id, l) => `<button class="ik" id="${id}" aria-label="${l}"><svg viewBox="0 0 24 24">${IK[n]}</svg></button>`;
const KERZE = '<svg viewBox="0 0 30 58"><path class="f" d="M15 2q8 11 0 19q-8-8 0-19" fill="#ffb53f"/><path class="f" d="M15 9q4 6 0 11q-4-5 0-11" fill="#fff2c4"/><path d="M15 21v5" stroke="#26170d" stroke-width="1.6"/><rect x="8" y="26" width="14" height="28" rx="1.5" fill="#8c1c13"/><path d="M11 28v24" stroke="#c4503c" stroke-width="2"/></svg>';
const param = new URLSearchParams(location.search), TEST = param.has('test');
let s, maler, klang, W = 0, H = 0, D = 1, quer = false, jetzt = 0, sicht = 'titel', vorher = 0, v = {}, schnee = new Z.Schnee(60), bilder = new Map(), raeume = {}, frisch = false;
const speicher = () => Sp.sichere(s);
const uhr = z => z > 900 ? 'ohne Uhr' : `${Math.floor(Math.max(0, z) / 60)}:${String(Math.floor(Math.max(0, z) % 60)).padStart(2, '0')}`;

// ---------- Maße ----------
function masse() {
  W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D; quer = W > H * 1.05; raeume = {}; bilder.clear();
  const cs = getComputedStyle(document.documentElement), ot = parseFloat(cs.getPropertyValue('--ot')) || 0; v.ot = ot;
  if (v.nachMass) v.nachMass();
}
const baumLage = () => {
  if (sicht === 'titel') { const th = quer ? Math.min(H * .86, W * .5) : Math.min(W * .94, H * .52); return { th, cx: quer ? W * .29 : W / 2, oben: quer ? H * .05 : H * .035 }; }
  if (sicht === 'bescherung') { const th = quer ? Math.min(H * .86, W * .46) : Math.min(W * .98, H * .52); return { th, cx: quer ? W * .30 : W / 2, oben: quer ? H * .06 : H * .05 }; }
  if (!quer && v.tafelH) { const oben = 26 + v.ot, th = klemm((H - v.tafelH - oben - 18) / 1.03, 150, Math.min(W * .96, 820)); return { th, cx: W / 2, oben: oben + Math.max(0, (H - v.tafelH - oben - 18 - th * 1.03) * .4) }; }
  const th = quer ? Math.min(H * .84, W * .48) : Math.min(W * .93, H * .475, 640); return { th, cx: quer ? Math.max(th * .55 + 8, W * .27) : W / 2, oben: quer ? H * .10 : Math.max(54, H * .055) };
};
const buehne = () => { const S = Math.min(W * (quer ? .60 : .85) / 1.06, H * (quer ? .29 : .27) / .30, 760); return { S, x0: quer ? Math.max(56, W * .12) : W * .115, ay: quer ? H * .40 : H * .37 }; };
const raum = (n, b, mach) => { const k = n + b; return raeume[n]?.k === k ? raeume[n].c : (raeume[n] = { k, c: mach() }).c; };
function pic(o, gr, kerz = 1, dreh) { const k = `${o.p || o.f + o.s}|${o.c}|${o.s}|${gr.toFixed(0)}|${kerz}|${maler?.neu}`; let c = bilder.get(k); if (!c) { const p = o.p ? Sp.entpackeProfil(o.p, o.l) : o.prof || R.musterProfil(o); c = maler ? bildVon(maler, p, o, gr * D, kerz, dreh) : notbild(p, o, gr * D); if (bilder.size > 160) bilder.clear(); bilder.set(k, c); } return c; }
function notbild(p, o, gr) { let rm = 0; for (const r of p.r) rm = Math.max(rm, r); const c = Z.leinwand(2 * rm * gr + 4, p.laenge * gr + gr * .09), y = c.getContext('2d'), F = { rot: '#b3150f', gold: '#e0a02c', gruen: '#15703a', blau: '#2041b0', silber: '#c7ced8' }[o.c], k = gr * .085, m = c.width / 2, g = y.createLinearGradient(0, 0, c.width, 0); g.addColorStop(0, '#1a0f08'); g.addColorStop(.35, F); g.addColorStop(.62, '#fff4d8'); g.addColorStop(.72, F); g.addColorStop(1, '#1a0f08'); y.fillStyle = g; y.beginPath(); p.r.forEach((r, i) => y.lineTo(m + r * gr, k + p.laenge * gr * i / (p.r.length - 1))); [...p.r].reverse().forEach((r, i) => y.lineTo(m - r * gr, k + p.laenge * gr * (1 - i / (p.r.length - 1)))); y.fill(); krone(y, m, k, gr); c.anker = [m, k * .12]; return c; }
const kopie = (c, cl = '') => { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); n.className = cl; return n; };
const setz = (el, o, gr = 150) => el?.prepend(kopie(pic(o, gr, .4)));
const med = p => Z.medaillon(p, alter(p, s.jahr), s.jahr, 60, 2);

// ---------- Stube ----------
function maleStube(t) {
  const b = baumLage(), k = [W, H, b.th.toFixed(0), b.cx.toFixed(0), b.oben.toFixed(0), s.jahr].join(), bg = raum('stube', k, () => { const c = Z.stube(W, H, { ...b, ot: v.ot }, s.jahr); return c; }), tn = raum('tanne', b.th.toFixed(0) + D, () => Z.tanne(b.th * D, 3));
  x.drawImage(bg, 0, 0, W, H); if (bg.fenster) schnee.male(x, ...bg.fenster, t, .8);
  const fest = sicht === 'bescherung' ? klemm((v.t || 0) / 2.5) : 0, titel = sicht === 'titel'; if (fest) { x.fillStyle = `rgba(4,3,6,${fest * .42})`; x.fillRect(0, 0, W, H); }
  x.drawImage(tn, b.cx - b.th * .62, b.oben, b.th * 1.24, b.th * 1.1);
  const r = v.schau || s.runde, baum = titel ? v.titelbaum : r?.baum; if (!baum) return b; const gr = b.th * (baum.haken.length < 6 ? .29 : .245);
  const pos = h => [b.cx + h.x * b.th * .90, b.oben + h.y * b.th]; v.pos = pos; v.gr = gr;
  baum.haken.forEach((h, i) => { if (!h.kerze) return; const [X, Y] = pos(h), n = v.kerzenAn ?? (titel ? 9 : 0), an = titel ? 1 : klemm(n - i * .3), sx = X + (Math.abs(h.x) < .12 ? (i % 2 ? 1 : -1) : -Math.sign(h.x)) * gr * .40; Z.kerze(x, sx, Y + gr * .12, gr * .22, t, sicht === 'bescherung' || titel ? an : .0, i); });
  baum.haken.forEach((h, i) => {
    const o = baum.haengt[i], [X, Y] = pos(h); if (!o) {
      if (titel) return; const frei = v.haengen && R.passt(r, v.haengen, i), puls = .5 + .5 * Math.sin(t * 4);
      if (sicht === 'bescherung') return; x.save(); x.lineWidth = 2; x.strokeStyle = v.haengen && !frei ? 'rgba(120,120,110,.5)' : '#f0c878'; x.shadowColor = '#000'; x.shadowBlur = 4;
      if (frei) { x.fillStyle = `rgba(255,205,110,${.16 + .16 * puls})`; x.beginPath(); x.arc(X, Y + gr * .12, gr * (.30 + .04 * puls), 0, 7); x.fill(); }
      x.beginPath(); x.arc(X, Y, gr * .055, Math.PI * .9, Math.PI * 2.4); x.lineTo(X, Y + gr * .18); x.stroke(); x.fillStyle = '#f5e6c8'; x.font = `600 ${Math.max(14, gr * .15)}px Grenze`; x.textAlign = 'center'; if (h.trag < 3 && !frei) { x.fillStyle = 'rgba(245,230,200,.85)'; x.fillText(h.trag === 1 ? 'leicht' : 'bis mittel', X, Y + gr * .36); } x.restore();
      if (r.katze === i) { x.save(); x.globalAlpha = .95; x.fillStyle = '#ffd25a'; for (const a of [-1, 1]) { x.beginPath(); x.ellipse(X + a * gr * .09, Y + gr * .50, gr * .055, (t % 4) < .12 ? 1 : gr * .035, 0, 0, 7); x.fill(); } x.restore(); }
      return;
    }
    const c = pic(o, gr, sicht === 'bescherung' || titel ? 1 : .4), sch = Math.sin(t * 1.3 + i * 2) * .025 * (v.weht?.i === i ? 1 + 9 * Math.exp(-(t - v.weht.t) * 1.6) : 1), fall = v.faellt?.[i];
    x.save(); x.translate(X, Y); if (fall != null) { x.translate(0, 900 * fall * fall); x.rotate(fall * 2.2); if (fall > .75) { x.restore(); return; } } x.rotate(sch); x.strokeStyle = 'rgba(230,200,140,.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -3); x.lineTo(0, 3); x.stroke(); x.drawImage(c, -c.anker[0] / D, 0, c.width / D, c.height / D); x.restore();
    if (r?.katze === i && sicht === 'stube') { x.fillStyle = '#ffd25a'; for (const a of [-1, 1]) { x.beginPath(); x.ellipse(X + a * gr * .09, Y + gr * .72, gr * .05, gr * .03, 0, 0, 7); x.fill(); } }
    if (v.leuchtet?.has(i)) { x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(X, Y + gr * .3, 0, X, Y + gr * .3, gr * .62); g.addColorStop(0, 'rgba(255,210,120,.42)'); g.addColorStop(1, 'rgba(255,170,60,0)'); x.fillStyle = g; x.fillRect(X - gr, Y - gr, gr * 2, gr * 2.6); x.restore(); }
  });
  if (r?.umstand === 'dunkel' && sicht === 'stube') { x.fillStyle = 'rgba(3,4,12,.35)'; x.fillRect(0, 0, W, H); }
  return b;
}
function panelLage() { const b = baumLage(); if (quer) { const l = Math.round(b.cx + b.th * .55 + 14); return `left:${l}px;right:calc(12px + var(--or));top:calc(58px + var(--ot));bottom:calc(10px + var(--ou));justify-content:center`; } return `left:calc(10px + var(--ol));right:calc(10px + var(--or));bottom:calc(10px + var(--ou));${W > 700 ? 'padding:0 8%;' : ''}`; }
const kopfzeile = () => `<div class="kopf">${ik('menue', 'zurueck', 'Zum Titel')}<h2>${s.jahr}</h2>${ik(s.einst.ton ? 'ton' : 'stumm', 'tonk', 'Ton an oder aus')}<div class="gas ${s.runde.zeit < 45 ? 'eng' : ''}"><i></i>${uhr(s.runde.zeit)}</div></div>`;
const wunschHtml = (w, i) => { const p = finde(s.familie, w.wer), z = R.wunschStand(s.runde, w); return `<button class="papier w ${z.ok ? 'ok' : ''}" data-w="${i}"><span class="med"></span><span><small>${esc(p?.name || 'Besuch')}, ${p ? rolle(s.familie, p, s.jahr) : ''}</small>${R.wunschText(w)}</span><b>${z.ok ? 'erfüllt' : z.stand}</b></button>`; };
function zeigeStube() {
  sicht = 'stube'; const r = St.beginne(s); v = { nachMass: zeigeStube, haengen: r.hand || null, ot: v.ot }; r.hand ? klang.musikAn('titel', s.jahr) : klang.art !== 'titel' && klang.musikAn('titel', s.jahr); klang.kraft = .4; speicher();
  if (!r.hand && (R.voll(r) || (r.zeit <= 0))) return zeigeBescherung();
  const u = R.UMSTAENDE[r.umstand], enger = quer && H < 480; let h = kopfzeile() + `<div class="tafel" style="${panelLage()}">`;
  if (u) h += `<div class="um"><b>${u.name}.</b> ${r.modefarbe ? `Alle wollen heuer ${R.FARBEN[r.modefarbe].name}: Es zählt anderthalbfach.` : u.text}</div>`; if (r.wuensche.length) h += `<div class="wl">${r.wuensche.map(wunschHtml).join('')}</div>`;
  if (r.hand) { const l = R.freieHaken(r, r.hand); h += `<div class="papier w"><span class="med" id="handstueck"></span><span>${l.length ? 'Tippe auf einen leuchtenden Haken.' : `Kein freier Haken trägt dieses Stück. ${FORM[r.hand.f].artikel === 'die' ? 'Sie' : FORM[r.hand.f].artikel === 'das' ? 'Es' : 'Er'} geht an die Nachbarn.`}<small>${FORM[r.hand.f].name}, Güte ${r.hand.g}, ${R.GEWICHT[FORM[r.hand.f].gewicht]}</small></span></div>`; if (!l.length) h += '<button class="k" id="weg">Verschenken und weiter</button>'; }
  else {
    h += `<div class="karten" style="--mb:${quer ? Math.round(klemm(H * .2 - 40, 34, 150)) : Math.round(klemm(H * .16 - 52, 52, 150))}px">` + r.muster.map((m, i) => { const f = FORM[m.f]; const passt = R.freieHaken(r, m).length; return `<button class="papier m ${passt ? '' : 'zu'}" data-m="${i}" ${passt ? '' : 'disabled'}><strong>${f.name}</strong><span>${passt ? `${R.GEWICHT[f.gewicht]}, ${MOTIVE[f.motiv]}` : `${R.GEWICHT[f.gewicht]}: kein Haken`}</span><div class="pips" aria-label="Schwierigkeit ${f.schwer} von 5">${'<i class="v"></i>'.repeat(f.schwer)}${'<i></i>'.repeat(5 - f.schwer)}</div></button>`; }).join('') + '</div>';
    const kn = []; if (r.partie > 0 && !R.UMSTAENDE[r.umstand]?.fest) kn.push(`<button class="k zwei klein" id="nach" ${r.zeit <= r.nachschub + 5 ? 'disabled' : ''}>Neue Muster −${r.nachschub} s</button>`); if (s.kiste.length && r.kisteRest > 0) kn.push('<button class="k zwei klein" id="kiste">Aus der Kiste</button>'); if (r.baum.haengt.some(Boolean)) kn.push('<button class="k zwei klein" id="fertig">Bescherung</button>'); if (kn.length) h += `<div class="zeile">${kn.join('')}</div>`;
  }
  ui.innerHTML = h + '</div>' + (r.partie === 0 && !r.hand && !r.baum.haengt.some(Boolean) ? `<div class="papier sag auf" style="${quer ? `top:${58 + v.ot}px;left:auto;right:calc(12px + var(--or));transform:none;max-width:${Math.round(W - baumLage().cx - baumLage().th * .55 - 26)}px` : `bottom:${Math.round(H * .3)}px;top:auto`}">Weihnachten ${START}. Kein Geld für Nüsse und Äpfel. Wähl ein Muster und blas es aus Glas.</div>` : '');
  ui.querySelectorAll('[data-w]').forEach((e, i) => { const p = finde(s.familie, r.wuensche[i].wer); if (p) e.querySelector('.med').append(med(p)); e.onclick = () => { v.leuchtet = new Set(R.wunschStand(r, r.wuensche[i]).haken); setTimeout(() => v.leuchtet = null, 1600); }; });
  ui.querySelectorAll('[data-m]').forEach((e, i) => { setz(e, r.muster[i], 130); e.onclick = () => { klang.start(); zeigeFlamme({ muster: r.muster[i], nr: i, runde: r }); }; });
  if (r.hand) $('#handstueck').append(kopie(pic(r.hand, 60, .4)));
  const tf = $('.tafel'); if (tf.scrollHeight > tf.clientHeight + 1) tf.classList.add('dicht');
  v.tafelH = Math.max(H * .3, $('.tafel').offsetHeight + 10); 
  const an = (q, f) => { const e = $(q); if (e) e.onclick = f; }; an('#zurueck', zeigeTitel); an('#tonk', () => { tonSchalter(); zeigeStube(); });
  an('#nach', () => { R.neueMuster(r); zeigeStube(); }); an('#kiste', () => zeigeKiste(true)); an('#fertig', () => R.voll(r) ? zeigeBescherung() : frage('Schon Bescherung?', `Es sind noch ${r.baum.haengt.filter(o => !o).length} Haken frei. Leere Haken bringen nichts.`, 'Kerzen anzünden', zeigeBescherung)); an('#weg', () => { r.hand = null; zeigeStube(); });
}
function haengeAn(i) {
  const r = s.runde, o = r.hand; if (!o || !R.haenge(r, o, i)) return; const vorherOk = r.wuensche.map(w => R.wunschStand(r, w).ok); r.hand = null; klang.stueck(o, .6); speicher(); zeigeStube(); if (sicht !== 'stube') return; v.weht = { i, t: jetzt };
  const st = v.leuchtet = new Set([i]); setTimeout(() => { if (v.leuchtet === st) v.leuchtet = null; }, 900);
}

// ---------- An der Flamme ----------
function zeigeFlamme(a) { // a: {muster, nr, runde} oder {muster, ueb:true|tag:true, zeit}
  sicht = 'flamme'; const p = a.prof || R.musterProfil(a.muster), r = a.runde, opt = r ? r.opt : {}, tal = r && TALENTE[finde(s.familie, r.meister)?.talent];
  v = { ...a, p, glas: new Glas(p, opt), opt, dreh: 0, funken: [], finger: null, stick: null, ein: { x: .2, an: 0, breit: 1.2, atem: 0, zug: 0 }, brenn: null, los: false, fein: tal?.fein || r?.zirkel || !r, schritt: 0, voll: (r ? r.partie : 9) > 0, dunkel: r?.umstand === 'dunkel', zugluft: r?.umstand === 'zugluft', nachMass: () => flammeUi(), ot: v.ot, rest: r ? r.zeit : a.zeit ?? 9999, treffer: 0 };
  klang.musikAn('werk', r ? s.jahr : 1960); klang.kraft = r ? .15 + .85 * r.baum.haengt.filter(Boolean).length / r.baum.haken.length : .5; klang.spiel('zuend', { v: .5 }); flammeUi();
}
function flammeUi() {
  const f = v.muster && FORM[v.muster.f]; ui.innerHTML = `<div class="fk">${ik('menue', 'pause', 'Pause')}<div class="name">${f ? f.name : 'Freie Form'}<small id="unter">${v.tag ? `Versuch ${v.versuch} von 3` : v.ueb ? 'Übung' : ''}</small></div><div class="gas" id="gas"><i></i><span>${uhr(v.rest)}</span></div><button class="k klein" id="fertig" disabled>Fertig</button></div><div class="papier sag" id="sag" style="top:${Math.round(quer ? 62 + v.ot : H * .085 + 26 + v.ot)}px;${quer ? `left:auto;right:calc(12px + var(--or));transform:none;max-width:${Math.round(W * .34)}px` : ''}" hidden></div>`;
  $('#fertig').onclick = () => fertigblasen(); $('#pause').onclick = pause; v.sagt = null;
}
function pause() {
  v.halt = true; const zu = () => { v.halt = false; schliesse(); }; bogen('Pause', `<p>Die Flamme brennt klein, die Uhr steht.</p><div class="reihe"><button class="k" id="w">Weiterblasen</button><button class="k zwei" id="n">Neu ansetzen</button>${v.runde ? '<button class="k zwei" id="b">Zum Baum</button>' : '<button class="k zwei" id="b">Aufhören</button>'}</div><p style="margin-top:14px">„Neu ansetzen“ und „Zum Baum“ werfen das Stück weg. Die verbrauchte Zeit bleibt verbraucht.</p>`, zu);
  $('#w').onclick = zu; $('#n').onclick = () => { zu(); v.glas = new Glas(v.p, v.opt); v.los = false; }; $('#b').onclick = () => { const r = v.runde; schliesse(); klang.stille(); if (r) { r.zeit = Math.max(1, v.rest); zeigeStube(); } else zeigeTitel(); };
}
function sag(t, art = '') { const e = $('#sag'); if (!e || v.sagt === t) return; v.sagt = t; e.hidden = !t; e.textContent = t || ''; e.classList.remove('auf'); void e.offsetWidth; e.classList.add('auf'); }
const stickLage = () => { const q = klemm(Math.min(W, H) * .15, 54, 84), li = s.einst.links; return { x: li ? q * 1.55 + 8 : W - q * 1.55 - 8, y: H - q * (quer ? 1.45 : 1.75) - 8, q }; };
function eingabe(e, art) {
  if (sicht === 'flamme' && !v.halt && !v.ende) {
    const k = stickLage(), X = e.clientX, Y = e.clientY;
    if (art === 'ab') { klang.start(); if (Math.hypot(X - k.x, Y - k.y) < k.q * 1.6 && !v.stick) v.stick = { id: e.pointerId, x: X, y: Y, ox: Math.hypot(X - k.x, Y - k.y) < k.q * .5 ? k.x : X, oy: Math.hypot(X - k.x, Y - k.y) < k.q * .5 ? k.y : Y }; else if (!v.finger) v.finger = { id: e.pointerId, x: X, y: Y }; try { cv.setPointerCapture(e.pointerId); } catch { /* künstliche Zeiger */ } }
    for (const n of ['finger', 'stick']) if (v[n]?.id === e.pointerId) { v[n].x = X; v[n].y = Y; if (art === 'auf') v[n] = null; }
  } else if (sicht === 'stube' && art === 'ab' && s.runde?.hand && v.pos) { let b = -1, d = 1e9; s.runde.baum.haken.forEach((h, i) => { const [a, c] = v.pos(h), q = Math.hypot(a - e.clientX, c + v.gr * .12 - e.clientY); if (q < d && R.passt(s.runde, s.runde.hand, i)) { d = q; b = i; } }); if (b >= 0 && d < Math.max(44, v.gr * .5)) haengeAn(b); }
  else if (sicht === 'bescherung' && art === 'ab') { if (v.blattZu) $('#wieder')?.click(); else v.eil = true; }
  else if ((sicht === 'titel' || sicht === 'stube') && art === 'ab' && v.pos) { const ba = sicht === 'titel' ? v.titelbaum : s.runde?.baum; ba?.haken.forEach((h, i) => { const [a, c] = v.pos(h); if (ba.haengt[i] && Math.hypot(a - e.clientX, c + v.gr * .35 - e.clientY) < v.gr * .4) { klang.start(); klang.stueck(ba.haengt[i], .6); v.weht = { i, t: jetzt }; } }); }
}
const tasten = {};
function steuer() {
  const b = buehne(), g = v.glas, e = v.ein, k = stickLage(), sp = g.spitze(); let atem = 0, zug = 0;
  if (v.stick) { const dx = (v.stick.x - v.stick.ox) / k.q, dy = (v.stick.oy - v.stick.y) / k.q, tot = q => Math.sign(q) * klemm((Math.abs(q) - .14) / .8); atem = tot(dy); zug = Math.abs(dx) > .3 ? tot(dx) : 0; if (Math.abs(zug) < Math.abs(atem) * .45) zug = 0; if (Math.abs(atem) < Math.abs(zug) * .45) atem = 0; }
  if (tasten.w || tasten[' ']) atem = .8; if (tasten.s) atem = -.8; if (tasten.d) zug = .8; if (tasten.a) zug = -.8;
  if (!v.voll) zug = 0; e.atem = atem; e.zug = zug;
  const nah = b.ay + b.S * .17, weit = nah + (quer ? H * .28 : H * .20);
  if (v.finger) { e.an = 1; e.x = klemm((v.finger.x - b.x0) / b.S, .02, 1.12); e.breit = klemm(.62 + (v.finger.y - 34 - nah) / (weit - nah) * 1.15, .62, 1.75); } else if (tasten.arrowleft || tasten.arrowright || tasten.arrowup) { e.an = 1; e.x = klemm(e.x + ((tasten.arrowright ? 1 : 0) - (tasten.arrowleft ? 1 : 0)) * .012, .02, 1.12); } else e.an = 0;
  v.eb = v.zugluft && e.an ? { ...e, x: e.x + Math.sin(jetzt * 1.7) * .05 + Math.sin(jetzt * .63) * .04 } : e; if (e.an || Math.abs(atem) > .1) v.los = true;
}
function flammeTakt(dt) {
  if (v.ende) { v.ende.t += dt; return; } if (v.halt) { klang.dauer('flamme', .02); klang.dauer('atem', 0); return; } steuer(); const g = v.glas, r = v.runde;
  if (v.los) { v.rest -= dt; if (r) r.zeit = Math.max(0, v.rest); }
  v.akku = Math.min(.1, (v.akku || 0) + dt); while (v.akku >= DT && !g.kaputt) { g.schritt(v.eb); v.akku -= DT; } v.dreh += dt * 2.1;
  klang.dauer('flamme', .08 + .36 * g.flamme.an, .85 + .25 / g.flamme.breit, 900 + 3000 * g.flamme.an / g.flamme.breit); klang.dauer('atem', Math.abs(g.P) ** 1.4 * .85, g.P < 0 ? .8 : 1 + g.P * .35, g.P < 0 ? 900 : 1400 + 2600 * g.P); klang.dauer('wind', r?.umstand === 'zugluft' || r?.umstand === 'frost' ? .30 : .12);
  if (g.kaputt && !v.platz) { v.platz = 1; klang.bruch(); const h = g.huelle(60, g.spitze()), b = buehne(); for (let i = 0; i < 90; i++) { const q = Math.random(), k = Math.floor(q * 59), a = Math.random() * 7; v.funken.push({ x: b.x0 + q * g.spitze() * b.S, y: b.ay + Math.sin(a) * h.r[k] * b.S, vx: (Math.random() - .4) * 340, vy: Math.sin(a) * 260 - 120, l: 1, g: 3 + Math.random() * 8, w: Math.random() * 7, T: h.T[k] }); } if (r) r.brueche++; v.bruecheHier = (v.bruecheHier || 0) + 1; sag('Gerissen. Was schillert, ist zu dünn: dort nicht weiterblasen.'); v.stick = v.finger = null; v.sperr = jetzt + 2.2; }
  if (v.platz) { v.platz -= dt * .9; if (v.platz <= 0) { v.platz = 0; v.glas = new Glas(v.p, v.opt); } }
  for (const f of v.funken) { f.vy += 700 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.w += dt * 6; f.l -= dt * .9; } v.funken = v.funken.filter(f => f.l > 0);
  if ((v.tick = (v.tick || 0) + 1) % 8 === 0) { v.wert = g.bewerte(); if ($('#gas')) { $('#gas span').textContent = uhr(v.rest); $('#gas').classList.toggle('eng', v.rest < 20); $('#fertig').disabled = !(v.wert.deckung > .3 && v.los && !g.kaputt); if (v.fein && v.los) $('#unter').textContent = `Güte ${v.wert.guete}`; } if (!v.sperr || jetzt > v.sperr) lehre(); }
  if (v.rest <= 0 && !g.kaputt) { fertigblasen(true); }
}
/** Führt Schritt für Schritt – reagiert auf das, was am Glas geschieht, nicht auf Zeit. */
function lehre() {
  const g = v.glas, p = v.runde ? s.partie : 99; if (g.riss > .25) return sag('Zu dünn! Atem wegnehmen.'); if (p > 4 && !v.lehr) return sag('');
  let weichT = 0; for (let i = 6; i < KN; i++) if (g.T[i] > .72) weichT++; weichT /= KN; const erste = p === 0 && !v.runde.baum.haengt.some(Boolean), w = v.wert, kurz = g.spitze() / v.p.laenge;
  if (erste) {
    if (v.schritt === 0) { if (weichT > .1) v.schritt = 1; return sag('Leg einen Finger unter das Glas und halte ihn. Der Brenner folgt dir.'); }
    if (v.schritt === 1) { if (weichT > .42) v.schritt = 2; return sag('Fahr langsam hin und her, bis alles glüht.'); }
    if (v.schritt === 2) { if (g.P > .3) v.schritt = 3; return sag('Jetzt pusten: rechts unten den Griff nach oben schieben.'); }
    if (w.guete > 74) return sag('Der Strich ist fast ganz golden. Tippe auf „Fertig“.');
    if (weichT < .12) return sag('Das Glas ist kalt und starr. Wieder heizen.'); return sag('Füll den Kreidestrich. Wo er golden wird, sitzt das Glas.');
  }
  if (p === 0) return sag(w.deckung < .5 && weichT < .1 ? 'Erst heizen, dann pusten.' : g.P > .2 || weichT < .2 ? '' : 'Finger tiefer: breite, weiche Flamme. Finger höher: schmale, scharfe.');
  if (p === 1) { if (!s.gezeigt.zug && kurz < .84 && weichT > .15) { if (Math.abs(g.Z) > .3) s.gezeigt.zug = 1; return sag('Neu: Griff nach rechts zieht das Glas lang, nach links staucht es.'); } if (!s.gezeigt.saug && w.deckung > .6 && zuDick(g)) { if (g.P < -.3) s.gezeigt.saug = 1; return sag('Über den Strich geraten? Heiß machen und den Griff nach unten ziehen.'); } }
  if (p <= 4 && w.deckung > .55) { if (kurz > 1.08) return sag('Zu lang: Spitze heizen, Griff nach links.'); if (kurz < .86) return sag('Zu kurz: heizen, Griff nach rechts.'); if (w.guete > 88) return sag('Schöner wird es selten. Fertig?'); }
  sag('');
}
function zuDick(g) { const L = g.spitze(), h = g.huelle(50, L); let d = 0; for (let i = 4; i < 50; i++) d = Math.max(d, h.r[i] - radius(v.p, L * i / 49)); return d > .035; }
function maleFlamme(t) {
  const b = buehne(), g = v.glas, { S, x0, ay } = b, tisch = Math.min(H * .86, ay + S * .36 + (quer ? 26 : 90)), bg = raum('werk' + (v.dunkel ? 'd' : ''), [W, H].join(), () => Z.werkstatt(W, H, { tisch }, v.dunkel)); x.drawImage(bg, 0, 0, W, H); if (bg.fenster) { schnee.male(x, ...bg.fenster, t, .7); Z.rahmen(x, ...bg.fenster); if (v.dunkel) { x.fillStyle = 'rgba(2,3,8,.6)'; const f = bg.fenster; x.fillRect(f[0] - 20, f[1] - 20, f[2] + 40, f[3] + 44); } }
  const en = v.ende, f = g.flamme, L = g.spitze(), h = v.h = g.huelle(128, L, v.h); let hitze = 0; for (let i = 0; i < 128; i++) hitze = Math.max(hitze, h.T[i]);
  if (en) return maleReveal(t, b, h, L);
  // warmer Schein des Glases auf der Wand
  if (!g.kaputt) { x.save(); x.globalCompositeOperation = 'lighter'; const gx = x0 + f.x * S, gl = klemm(hitze - .3); for (const [cx, r, c] of [[x0 + L * S * .6, S * .85, `rgba(255,130,40,${.20 * gl})`], [gx, S * .5, `rgba(90,120,255,${.16 * f.an})`]]) { const q = x.createRadialGradient(cx, ay, 0, cx, ay, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(cx - r, ay - r, 2 * r, 2 * r); } x.restore(); }
  // Kreidestrich des Musters
  const zi = v.p, n = 110; x.lineCap = 'round'; for (const sg of [1, -1]) for (let i = 1; i < n; i++) { const a = zi.laenge * (i - 1) / (n - 1), c = zi.laenge * i / (n - 1), ra = radius(zi, a), rc = radius(zi, c), mitte = (a + c) / 2, da = g.kaputt || mitte > L ? 9 : Math.abs(radius(zi, mitte) - h.r[Math.min(127, Math.round(mitte / L * 127))]), gut = klemm(1 - (da - .007) / .014), sicht = v.dunkel ? klemm(.05 + 1.2 * f.an * Math.exp(-(((mitte - f.x) / .13) ** 2)) + klemm(hitze - .5) * .25) : 1; if (!gut && i % 3 === 0) continue; x.strokeStyle = gut > .02 ? `rgba(255,${200 + 30 * gut | 0},${215 - 125 * gut | 0},${(.7 + .3 * gut) * sicht})` : `rgba(240,240,232,${.62 * sicht})`; x.lineWidth = gut > .4 ? 3 : 2; if (gut > .5) { x.shadowColor = '#ffb640'; x.shadowBlur = 9; } x.beginPath(); x.moveTo(x0 + a * S, ay + sg * ra * S); x.lineTo(x0 + c * S, ay + sg * rc * S); x.stroke(); x.shadowBlur = 0; }
  // Brenner und Flamme
  const gx = x0 + f.x * S, bei = klemm(Math.round(f.x / L * 127), 0, 127), unten = ay + (f.x <= L ? h.r[bei] : .03) * S, ab = 26 + (f.breit - .62) / 1.13 * (quer ? H * .12 : 62), ziely = Math.min(H - klemm(S * .12, 34, 62) * 1.5, f.an > .02 || v.finger ? unten + ab : tisch + 24); v.by = v.by == null ? ziely : v.by + (ziely - v.by) * .22; const bs = klemm(S * .12, 34, 62); Z.flamme(x, gx, v.by, v.by - ay + 6, 9 + f.breit * S * .052, f.an, t); Z.brenner(x, gx, v.by, bs);
  // Rohr und Glas
  rohr(x, x0, ay, S, v.dreh); if (!g.kaputt && !v.platz) glasBild(h, L, S, x0, ay, { heiz: f.an, zeit: t, dreh: v.dreh, lampe: [klemm((f.x - L / 2) * 1.6, -.8, .8), -.75] });
  if (g.riss > .06 && !g.kaputt) { // feine Sprünge an der dünnsten Stelle, bevor es reißt
    let k = 20, m = 9; for (let i = 8; i < 124; i++) if (h.w[i]) m = Math.min(m, h.w[i]); for (let i = 8, R = 0; i < 124; i++) if (h.w[i] && h.w[i] < m * 1.4 && h.r[i] > R) { R = h.r[i]; k = i; } const X = x0 + L * S * k / 127, R0 = h.r[k] * S; x.save(); x.strokeStyle = `rgba(255,255,255,${.35 + .6 * g.riss})`; x.lineWidth = 1.6; x.shadowColor = '#5fd8ff'; x.shadowBlur = 7; for (let a = 0; a < 5; a++) { const w0 = a * 1.257 + .4, len = R0 * (.2 + .5 * g.riss); let px = X, py = ay - R0 * .15; x.beginPath(); x.moveTo(px, py); for (let b2 = 1; b2 < 4; b2++) { px += Math.cos(w0 + (b2 % 2 ? .5 : -.5)) * len / 3; py += Math.sin(w0 + (b2 % 2 ? .5 : -.5)) * len / 3; x.lineTo(px, klemm(py, ay - R0, ay + R0)); } x.stroke(); } x.restore();
  }
  for (const q of v.funken) { x.save(); x.translate(q.x, q.y); x.rotate(q.w); x.globalAlpha = klemm(q.l * 1.4); x.fillStyle = q.T > .5 ? '#ffb056' : '#cfe6e4'; x.beginPath(); x.moveTo(-q.g, -q.g * .5); x.lineTo(q.g, 0); x.lineTo(-q.g * .3, q.g * .8); x.fill(); x.restore(); }
  griff(t);
}
function rohr(x, x0, ay, S, dreh) { const r = .046 * S, g = x.createLinearGradient(0, ay - r, 0, ay + r); g.addColorStop(0, 'rgba(190,225,220,.55)'); g.addColorStop(.25, 'rgba(230,250,250,.35)'); g.addColorStop(.5, 'rgba(120,160,155,.18)'); g.addColorStop(1, 'rgba(200,230,225,.5)'); x.fillStyle = g; x.fillRect(-2, ay - r, x0 + 3, 2 * r); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-2, ay - r * .55 + Math.sin(dreh) * 1.2, x0 + 2, 1.6); }
function glasBild(h, L, S, X, Y, o) { if (!maler) { x.fillStyle = 'rgba(255,170,90,.6)'; x.beginPath(); h.r.forEach((r, i) => x.lineTo(X + L * S * i / 127, Y - r * S)); [...h.r].reverse().forEach((r, i) => x.lineTo(X + L * S * (1 - i / 127), Y + r * S)); x.fill(); return; } const e = maler.male(h, L, S * D, o); x.drawImage(maler.cv, 0, 0, e.w, e.h, X - e.H * S, Y - e.h / D / 2, e.w / D, e.h / D); }
function griff() {
  const k = stickLage(), q = k.q, st = v.stick, ex = klemm(v.ein.zug, -1, 1) * q * .6, ey = -klemm(v.ein.atem, -1, 1) * q * .6, cx = k.x, cy = k.y; x.save(); x.fillStyle = 'rgba(20,12,7,.62)'; x.strokeStyle = 'rgba(217,179,102,.75)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, q, 0, 7); x.fill(); x.stroke();
  x.font = `600 ${Math.max(15, q * .25)}px Grenze`; x.textAlign = 'center'; x.textBaseline = 'middle'; const wort = (t, a, b, an) => { const w = x.measureText(t).width; x.fillStyle = an ? '#ffd98f' : 'rgba(245,230,200,.92)'; x.shadowColor = '#000'; x.shadowBlur = 5; x.fillText(t, klemm(a, w / 2 + 4, W - w / 2 - 4), b); x.shadowBlur = 0; };
  wort('pusten', cx, cy - q - 14, v.ein.atem > .1); wort('saugen', cx, cy + q + 14, v.ein.atem < -.1); if (v.voll) { x.save(); wort('kurz', cx - q * .62, cy + (st ? q * .0 : 0), v.ein.zug < -.1); wort('lang', cx + q * .62, cy, v.ein.zug > .1); x.restore(); }
  const g = x.createRadialGradient(cx + ex - q * .12, cy + ey - q * .14, 2, cx + ex, cy + ey, q * .38); g.addColorStop(0, '#fff0c4'); g.addColorStop(.35, '#d9a951'); g.addColorStop(1, '#5a3a10'); x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.arc(cx + ex + 2, cy + ey + 5, q * .34, 0, 7); x.fill(); x.fillStyle = g; x.beginPath(); x.arc(cx + ex, cy + ey, q * .34, 0, 7); x.fill(); x.fillStyle = '#2a1807'; x.beginPath(); x.arc(cx + ex, cy + ey, q * .09, 0, 7); x.fill(); x.restore();
}
function fertigblasen(gasaus) {
  if (v.ende) return; const g = v.glas, w = g.bewerte(); v.wert = w; const von = v.runde ? finde(s.familie, v.runde.meister).name : 'Hand', o = Sp.stueck(g, v.muster || { f: 'kugel', c: 'silber', s: 7 }, w.guete, v.runde ? s.jahr : new Date().getFullYear(), von);
  v.ende = { t: 0, o, gasaus, h0: g.huelle(128, g.spitze(), {}), L: g.spitze() }; v.finger = v.stick = null; klang.stille(); const rekord = v.muster ? (v.runde || v.ueb ? St.merke(s, { ...o }) : false) : false; v.ende.rekord = rekord; if (v.runde) { v.runde.hand = o; if (!v.runde.fremd) R.verbraucht(v.runde, v.nr); v.runde.zeit = Math.max(0, v.rest); } speicher();
  setTimeout(() => klang.stueck(o, .75), 1150); ui.innerHTML = ''; setTimeout(ergebnis, TEST ? 300 : 1500);
}
function maleReveal(t, b, h, L) {
  const e = v.ende, u = klemm(e.t / .9), w = u * u * (3 - 2 * u), sp = klemm((e.t - .7) / .9), S = b.S * (1 - w * .02), cx = quer ? W * .30 : W / 2, oben = quer ? H * .5 - L * S * .5 : Math.max(84, H * .30 - L * S * .42), k = Math.min(1, (quer ? H * .80 : H * .48) / (L * S + 40)); rohr(x, b.x0 * (1 - w) - 40 * w, b.ay, b.S, 0); if (!e.kalt) { e.kalt = 1; e.T0 = e.h0.T.slice(); } for (let i = 0; i < 128; i++) e.h0.T[i] = e.T0[i] * (1 - klemm(e.t * 1.3));
  const X = b.x0 + (cx - b.x0) * w, Y = b.ay + (oben - b.ay) * w, G = S * (1 + (k - 1) * w); x.save(); x.translate(X, Y); x.rotate(w * Math.PI / 2); const o = e.o;
  if (maler) { const q = maler.male(e.h0, L, G * D, { form: o.f, farbe: o.c, samen: o.s, spiegel: sp, dreh: v.dreh + e.t * .5, haengend: w > .5, kerz: .5 }); x.drawImage(maler.cv, 0, 0, q.w, q.h, -q.H * G, -q.h / D / 2, q.w / D, q.h / D); } else glasBild(e.h0, L, G, 0, 0, {});
  // Muster zum Vergleich
  if (e.t > 1.4) { x.globalAlpha = klemm((e.t - 1.4) * 2) * .95; x.strokeStyle = '#fff6e0'; x.setLineDash([5, 5]); x.lineWidth = 1.6; for (const sg of [1, -1]) { x.beginPath(); for (let i = 0; i < 100; i++) x.lineTo(v.p.laenge * i / 99 * G, sg * radius(v.p, v.p.laenge * i / 99) * G); x.stroke(); } x.setLineDash([]); x.globalAlpha = 1; }
  x.restore(); if (sp > 0) { x.globalAlpha = sp; krone(x, X, Y + 2, G); x.globalAlpha = 1; }
}
function ergebnis() {
  if (!v.ende) return; const w = v.wert, o = v.ende.o, r = v.runde, f = FORM[o.f]; const lage = quer ? `left:56%;right:calc(16px + var(--or));top:50%;translate:0 -50%` : `left:14px;right:14px;bottom:calc(16px + var(--ou));${W > 700 ? 'margin:0 auto;max-width:560px;' : ''}`;
  let text = w.hinweis, kn = ''; if (!v.voll) text = text.startsWith('Zu lang') ? 'Zu lang geworden: weniger an der Spitze heizen.' : text.startsWith('Zu kurz') ? 'Zu kurz geblieben: die Spitze länger heizen, dann pusten.' : text.replace('kürzer blasen oder heiß einfallen lassen', 'kürzer heizen und pusten'); if (v.tag) kn = '<button class="k" id="a">Weiter</button>'; else if (v.ueb) kn = '<button class="k" id="a">Noch einmal</button><button class="k zwei" id="z">Aufhören</button>'; else kn = `<button class="k" id="a">An den Baum</button>${r.zeit > 0 && w.guete < 80 ? '<button class="k zwei" id="z">Einschmelzen</button>' : ''}`;
  ui.innerHTML = `<div class="papier erg auf" style="${lage}">${v.ende.gasaus ? '<p><b>Das Gas ist aus.</b> Dieses Stück gilt, wie es ist.</p>' : ''}<div class="g"><b id="zahl">0</b><span>${stufe(w.guete)}${v.ende.rekord && s.buch[o.f]?.n > 1 ? ', deine beste ' + f.name : ''}</span></div><p>${esc(text)}</p><div class="zeile">${kn}</div></div>`;
  if (v.ende.rekord && s.buch[o.f]?.n > 1) $('.erg span').textContent = `${stufe(w.guete)} – so gut wie nie zuvor`; const e = $('#zahl'), t0 = performance.now(); (function zaehl() { if (!e.isConnected) return; const u = klemm((performance.now() - t0) / 700); e.textContent = Math.round(w.guete * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(zaehl); })();
  $('#a').onclick = () => { if (v.tag) return tagFertig(w.guete); if (v.ueb) return uebe(o.f); zeigeStube(); }; if ($('#z')) $('#z').onclick = () => { if (v.ueb) return zeigeTitel(); r.hand = null; zeigeStube(); };
}

// ---------- Bescherung ----------
function zeigeBescherung() {
  const r = s.runde; blatt.hidden = true; const schau = { ...r, baum: { ...r.baum, haengt: r.baum.haengt.slice() } }, e = St.beschere(s); speicher(); sicht = 'bescherung'; const kl = Object.keys(LIEDER); klang.stille(); klang.festlied = kl[s.partie % kl.length]; klang.musikAn(null); klang.spiel('kirche', { v: .5, dauer: 9 });
  v = { schau, e, t: 0, kerzenAn: 0, faellt: {}, leute: amBaum(s.familie, s.jahr).slice(0, 7), phase: 0, summe: 0, nachMass: () => { if (v.phase === 9) bescherungEnde(); }, ot: v.ot }; ui.innerHTML = '<div class="papier sag" id="sag" hidden></div>'; $('#sag').style.cssText = quer ? 'left:74%;top:44%;max-width:44vw' : `bottom:${Math.round(H * .20)}px`;
  v.akte = [{ t: 2.6, f: () => { klang.musikAn('fest', s.jahr); klang.kraft = 1; } }]; let t = 4.2;
  for (const g of e.gefallen) { v.akte.push({ t, f: () => { v.faellt[g.h] = 0; sag(r.umstand === 'katze' ? 'Die Katze springt.' : 'Eine kleine Hand greift zu.'); setTimeout(() => klang.bruch(), 620); } }); t += 2; } if (r.katze >= 0 && !e.gefallen.length) { v.akte.push({ t, f: () => sag(schau.baum.haengt[r.katze] ? 'Die Katze springt. Das Stück ist zu schwer und bleibt hängen.' : 'Die Katze findet nichts und rollt sich ein.') }); t += 2.4; }
  for (const q of e.stuecke) { v.akte.push({ t, f: () => { v.leuchtet = new Set([q.h]); v.weht = { i: q.h, t: jetzt }; v.summe += q.p; v.plus = { h: q.h, p: q.p, t: jetzt }; klang.stueck(schau.baum.haengt[q.h], .55); sag(''); } }); t += .62; } t += .3;
  for (const w of e.wuensche) { const p = finde(s.familie, w.wer); v.akte.push({ t, f: () => { v.spricht = w.wer; v.leuchtet = new Set(w.ok ? w.haken : []); v.summe += w.p; const t = w.ok ? z_ja(w) : z_nein(w); sag(`${p?.name || 'Besuch'}${t[0] === '„' ? ':' : ''} ${t}${w.ok ? ' +' + w.p : ''}`); if (w.ok) klang.note('v', 74 + (e.wuensche.indexOf(w) * 4), .5, 0, 0, klang.klang); } }); t += 2.1; }
  if (e.extra) { v.akte.push({ t, f: () => { v.summe += e.extra; sag(e.alleErfuellt ? `Alle Wünsche erfüllt! ${e.extra > 0 ? '+' : ''}${e.extra}` : e.extra > 0 ? `Drei gleiche Formen: die Bestellung ist fertig. +${e.extra}` : `Zerbrochenes Glas: ${e.extra}`); } }); t += 1.8; }
  v.akte.push({ t: t + .1, f: () => { v.spricht = null; v.leuchtet = null; sag(''); } }, { t: t + 2.6, f: bescherungEnde });
}
const z_ja = w => ['„Genau so.“', '„Das ist ja wie gemalt.“', '„Ach, schau.“', '„Dass du daran gedacht hast.“'][(w.wer + w.p) % 4], z_nein = w => ['schaut lange und sagt nichts.', '„Nächstes Jahr vielleicht.“', '„Macht nichts.“'][w.wer % 3];
function bescherungTakt(dt) {
  v.t += dt * (v.eil ? 3.2 : 1) * (TEST ? 6 : 1); v.kerzenAn = klemm((v.t - .8) / 2.6) * 6; for (const k in v.faellt) v.faellt[k] += dt; if (Object.values(v.faellt).some(q => q > .75)) for (const k in v.faellt) if (v.faellt[k] > .75) v.schau.baum.haengt[k] = null;
  while (v.akte.length && v.akte[0].t <= v.t) v.akte.shift().f(); klang.dauer('kamin', .5); if (v.schau.umstand === 'katze') klang.dauer('schnurren', v.t > 6 ? .5 : 0);
}
function maleBescherung(t) {
  const b = maleStube(t), an = klemm((v.t - 1) / 2), n = v.leute.length, links = quer ? b.cx + b.th * .46 : 0, breit = W - links - (quer ? 14 : 0), gr = klemm(breit / n * .95, 50, quer ? H * .28 : 150), y0 = H + gr * .25 - an * gr * (quer ? .78 : (v.phase === 9 ? .2 : .85)); if (v.phase !== 9 || v.blattZu) { const g = x.createLinearGradient(0, H - gr * 1.7, 0, H); g.addColorStop(0, 'rgba(190,105,45,0)'); g.addColorStop(.55, `rgba(190,105,45,${.34 * an})`); g.addColorStop(1, `rgba(150,75,30,${.42 * an})`); x.fillStyle = g; x.fillRect(0, H - gr * 1.7, W, gr * 1.7); }
  if (v.phase !== 9 || v.blattZu) v.leute.forEach((p, i) => { const a = alter(p, s.jahr), kl = a < 14 ? .62 + a * .024 : 1, X = links + breit * (i + .5) / n, mitte = X < b.cx ? 1 : -1, hopp = v.spricht === p.id ? Math.abs(Math.sin(t * 5)) * 5 : 0; if (a < 1) return; Z.kopf(x, p, a, s.jahr, X, y0 + (1 - kl) * gr * .75 - hopp, gr * kl, mitte, '#070404'); });
  if (v.schau.umstand === 'katze') { const l = quer ? b.cx + b.th * .40 : W * .87; Z.katze(x, l, quer ? H * .985 : b.oben + b.th * 1.08, b.th * .16, t); }
  if (v.plus && t - v.plus.t < .7) { const [X, Y] = v.pos(v.schau.baum.haken[v.plus.h]), u = (t - v.plus.t) / .7; x.save(); x.globalAlpha = 1 - u * u; x.font = `600 ${v.gr * .30}px Grenze`; x.textAlign = 'center'; x.fillStyle = '#ffe3a0'; x.shadowColor = '#000'; x.shadowBlur = 6; x.fillText('+' + v.plus.p, X, Y - 6 - u * 22); x.restore(); }
  if (v.phase !== 9 && v.summe) { x.save(); x.font = `600 ${quer ? 46 : 40}px Gotisch`; x.textAlign = 'center'; x.fillStyle = '#f5e6c8'; x.shadowColor = '#000'; x.shadowBlur = 8; x.fillText(v.summe, quer ? W * .74 : W * .86, quer ? H * .34 : 52 + v.ot); x.restore(); }
}
function bescherungEnde() {
  const e = v.e; v.phase = 9; v.akte = []; v.leuchtet = null; v.spricht = null; v.faellt = {}; for (const g of e.gefallen) v.schau.baum.haengt[g.h] = null; const neu = v.schau.baum.haengt.filter(o => o && !o.h), naechst = e.grenzen.find(g => g > e.punkte), wl = e.wuensche.filter(w => w.ok).length;
  ui.innerHTML = `<div class="papier erg auf" style="${quer ? 'left:58%;right:calc(12px + var(--or));top:50%;translate:0 -50%' : `left:12px;right:12px;bottom:calc(12px + var(--ou));${W > 700 ? 'margin:0 auto;max-width:600px;' : ''}`};max-height:calc(100% - 20px);overflow:auto"><button class="tipp" id="schau">Baum ansehen</button><div class="summe"><b>${e.punkte}</b><div class="kranz">${[0, 1, 2, 3].map(i => KERZE.replace('<svg', `<svg class="${i < e.kerzen ? 'an' : ''}"`)).join('')}</div></div><p style="text-align:center">${e.bestes ? '<b>So viel wie noch nie.</b> ' : ''}${e.kerzen === 4 ? 'Alle vier Kerzen brennen.' : `Noch ${naechst - e.punkte} ${naechst - e.punkte === 1 ? 'Punkt' : 'Punkte'} bis zur ${['ersten', 'zweiten', 'dritten', 'vierten'][e.kerzen]} Kerze.`}${e.wuensche.length ? ` ${wl} von ${e.wuensche.length} Wünschen erfüllt.` : ''}</p>${neu.length ? `<p><b>Ein Stück kommt in die Kiste.</b> Es hängt später wieder am Baum und wird mit jedem Jahr mehr wert.</p><div class="sam" id="wahl" style="grid-template-columns:repeat(${Math.min(neu.length, W > 700 ? 8 : quer ? 5 : 4)},1fr)"></div>` : ''}<button class="k" id="weiter" ${neu.length ? 'disabled' : ''}>${neu.length ? 'Erst ein Stück antippen' : 'Weiter'}</button></div>`;
  $('#schau').onclick = () => { v.blattZu = true; $('.erg').hidden = true; $('#ui').insertAdjacentHTML('beforeend', '<button class="k zwei zurueck" id="wieder">Zurück</button>'); $('#wieder').onclick = () => { v.blattZu = false; $('.erg').hidden = false; $('#wieder').remove(); }; };
  let wahl = null; neu.forEach((o, i) => { const k = document.createElement('button'); k.style.minHeight = '84px'; k.append(kopie(pic(o, 100, .6)), Object.assign(document.createElement('span'), { textContent: o.g })); k.setAttribute('aria-label', `${FORM[o.f].name}, Güte ${o.g}`); k.onclick = () => { wahl = o; klang.stueck(o, .6); $('#wahl').querySelectorAll('button').forEach(q => q.classList.toggle('an', q === k)); $('#weiter').disabled = false; $('#weiter').textContent = 'Weiter'; }; $('#wahl').append(k); });
  $('#weiter').onclick = () => { St.behalte(s, wahl, true); raeumeKiste(() => { const w = St.weiter(s); speicher(); zeigeJahre(w); }); };
}
/** Mehr als 36 Stücke passen nicht hinein: Was gehen muss, entscheidet der Spieler. */
function raeumeKiste(weiter) {
  if (s.kiste.length <= St.KISTE_MAX) return weiter(); bogen('Die Kiste ist voll', `<p>${St.KISTE_MAX} Stücke passen hinein. Welches bekommen die Nachbarn?</p><div class="sam" id="sam"></div><div class="reihe fest"><button class="k" id="ab" disabled>Erst ein Stück antippen</button></div>`); let w = -1;
  s.kiste.forEach((o, i) => { const k = document.createElement('button'); k.append(kopie(pic(o, 110, .6)), Object.assign(document.createElement('span'), { textContent: `${o.j}, ${o.g}` })); k.onclick = () => { w = i; $('#sam').querySelectorAll('button').forEach(q => q.classList.toggle('an', q === k)); $('#ab').disabled = false; $('#ab').textContent = `${FORM[o.f].name} von ${o.j} weggeben`; }; $('#sam').append(k); }); $('#ab').onclick = () => { s.kiste.splice(w, 1); speicher(); schliesse(); raeumeKiste(weiter); };
}
function werkwahl(weiter) {
  if (!s.werkwahl) return weiter(); bogen('Die Werkstatt wächst', `<p>${s.licht} Kerzen haben bei euch gebrannt. Das spricht sich herum. Such dir etwas für die Werkstatt aus, es bleibt in der Familie.</p>` + s.werkwahl.map(k => `<button class="wahlk eng" data-k="${k}"><span><strong>${R.WERKZEUGE[k].name}</strong><br>${R.WERKZEUGE[k].text}</span></button>`).join(''));
  blatt.querySelectorAll('.wahlk').forEach(e => e.onclick = () => { const k = e.dataset.k; St.nimmWerkzeug(s, k); s.chronik.push({ j: s.jahr, t: `Neu in der Werkstatt: ${R.WERKZEUGE[k].name}.`, art: 'flamme' }); speicher(); schliesse(); weiter(); });
}
function zeigeJahre({ neu, wahl, ende }) {
  ui.innerHTML = '';
  klang.musikAn('titel', s.jahr); const zeilen = neu.map(c => `<div class="jahr ${c.art}"><b>${c.j}</b><span>${esc(c.t)}</span></div>`).join('') || '<p>Ein ruhiges Jahr. Es hat viel geschneit.</p>'; const zu = () => { schliesse(); if (s.partie === 1 && !standalone()) return hinweisInstall(zeigeStube); zeigeStube(); };
  const nach = () => werkwahl(() => { if (ende) return finale(zu); zu(); });
  if (wahl) { const alt = finde(s.familie, s.familie.meister); bogen('Wer übernimmt die Flamme?', zeilen + `<p style="margin-top:12px">${alt && !alt.tot ? esc(alt.name) + ' gibt den Brenner weiter.' : 'Der Platz am Brenner ist leer.'}</p>` + wahl.map(id => { const p = finde(s.familie, id), t = TALENTE[p.talent]; return `<button class="wahlk" data-id="${id}"><span></span><span><strong>${esc(p.name)}</strong>, ${alter(p, s.jahr)}, ${rolle(s.familie, p, s.jahr)}<br><b>${t.name}.</b> ${t.text}</span></button>`; }).join('')); blatt.querySelectorAll('.wahlk').forEach(e => { const p = finde(s.familie, +e.dataset.id); e.firstChild.append(med(p)); e.onclick = () => { uebernimm(s.familie, p.id); s.wahl = null; s.chronik.push({ j: s.jahr, t: `${p.name} steht jetzt an der Flamme.`, art: 'flamme' }); speicher(); nach(); }; }); }
  else { bogen(s.jahr, zeilen + '<div class="reihe"><button class="k" id="w">In die Stube</button></div>'); $('#w').onclick = nach; }
}
function finale(weiter) {
  const alt = s.kiste.reduce((a, o) => !a || o.j < a.j ? o : a, null), n = s.hand.length, m = s.familie.leute.length; bogen('Die Kiste', `<p>${HEUTE - START} Jahre, ${s.partie} Weihnachten. ${s.kiste.length} Stücke haben alles überstanden.</p>${alt ? `<div class="sam" style="grid-template-columns:140px;justify-content:center"><button id="aelt"></button></div><p style="margin-top:10px">Das älteste ist ${FORM[alt.f].artikel === 'der' ? 'der' : FORM[alt.f].artikel} ${FORM[alt.f].name} von ${alt.j}. ${esc(alt.v)} hat ${FORM[alt.f].artikel === 'die' ? 'sie' : FORM[alt.f].artikel === 'das' ? 'es' : 'ihn'} geblasen, als in Lauscha noch Öllampen brannten.</p>` : ''}<p>Jetzt steht die Kiste bei dir. Such ein Stück aus und verschenk es: In der Kiste gibt es dafür einen Link. Das Glas darin hast du selbst geblasen.</p><p>Die Familie macht weiter. Von nun an vergeht zwischen zwei Weihnachten nur noch ein Jahr.</p><div class="reihe"><button class="k" id="w">Weiter</button></div>`); if (alt) $('#aelt').append(kopie(pic(alt, 150, 1)), Object.assign(document.createElement('span'), { textContent: alt.j })); $('#w').onclick = weiter;
}

// ---------- Titel und Blätter ----------
function zeigeTitel() {
  sicht = 'titel'; blatt.hidden = true; const b = R.neuerBaum(3, zufall(8)); b.haken.forEach((h, i) => h.kerze = i % 2 === 0); const l = s.kiste.slice().sort((a, c) => c.h - a.h || c.g - a.g), leer = [['nuss', 'gold'], ['kugel', 'rot'], ['glocke', 'gold'], ['zapfen', 'gruen'], ['birne', 'rot'], ['tropfen', 'gold'], ['apfel', 'rot'], ['eichel', 'gold']]; b.haengt = b.haken.map((_, i) => l[i] || (l.length ? null : { f: leer[i][0], c: leer[i][1], s: 40 + i * 97, prof: profil(FORM[leer[i][0]].teile), p: '', l: .5 }));
  v = { titelbaum: b, nachMass: zeigeTitel, ot: v.ot }; for (const o of b.haengt) if (o && !o.p) { o.p = Sp.packeProfil(o.prof.r); o.l = o.prof.laenge; } klang.stille(); klang.kraft = .5; klang.musikAn('titel', s.jahr);
  const neu = s.partie === 0 && !s.runde, d = heute(), tag = s.tag.d === d && s.tag.n ? s.tag : null; const erstes = s.einst.ton === null;
  ui.innerHTML = `<div class="titel"><h1>Hauch</h1><p>Ein Weihnachtsspiel aus Glas und Atem</p>${erstes ? '<button class="k haupt" id="mit">Mit Ton anfangen</button><button class="k zwei" id="ohne">Leise anfangen</button><div class="reihe"><button class="tipp" id="einst">Ich habe einen Sicherungscode</button></div>' : `<button class="k haupt" id="los">${neu ? 'Anfangen' : 'Weihnachten ' + s.jahr}</button>${neu ? '' : `<div class="gitter"><button class="k zwei klein" id="tag">Stück des Tages${tag ? ': ' + tag.best : ''}</button><button class="k zwei klein" id="kiste">Die Kiste (${s.kiste.length})</button><button class="k zwei klein" id="buch">Werkstattbuch</button><button class="k zwei klein" id="fam">Familie</button></div>`}<div class="reihe"><button class="tipp" id="einst">Einstellungen und Sicherung</button>${standalone() ? '' : '<button class="tipp" id="inst">Als App ablegen</button>'}</div>`}</div>`;
  const an = (q, f) => { const e = $(q); if (e) e.onclick = f; }; const los = ton => async () => { s.einst.ton = ton; if (ton) await klang.start(); speicher(); s.wahl ? zeigeJahre({ neu: [], wahl: s.wahl }) : raeumeKiste(() => werkwahl(zeigeStube)); };
  an('#mit', los(true)); an('#ohne', los(false)); an('#los', los(s.einst.ton)); an('#tag', zeigeTag); an('#kiste', () => zeigeKiste(false)); an('#buch', zeigeBuch); an('#fam', zeigeFamilie); an('#einst', zeigeEinst); an('#inst', () => hinweisInstall());
}
function bogen(titel, html, zu) { blatt.innerHTML = `<section class="papier bogen auf" role="dialog" aria-label="${esc(titel)}"><header><h2>${esc(titel)}</h2>${zu ? '<button id="zu" aria-label="Schließen">×</button>' : ''}</header><div>${html}</div></section>`; blatt.hidden = false; if (zu) $('#zu').onclick = zu; }
const schliesse = () => { blatt.hidden = true; blatt.innerHTML = ''; };
function frage(t, text, ja, f) { bogen(t, `<p>${text}</p><div class="reihe"><button class="k" id="ja">${ja}</button><button class="k zwei" id="nein">Noch nicht</button></div>`, schliesse); $('#ja').onclick = () => { schliesse(); f(); }; $('#nein').onclick = schliesse; }
function zeigeKiste(haengen) {
  const r = s.runde; bogen('Die Kiste', s.kiste.length ? `<p>${haengen ? 'Ein Stück je Weihnachten darf mit an den Baum. Es bringt für jedes Mal, das es schon hing, 3 Punkte extra. Fällt es, ist es für immer weg.' : 'Tippe ein Stück an.'}</p><div class="sam" id="sam"></div><div id="eins"></div>` : '<p>Noch leer. Nach jeder Bescherung kommt ein Stück hinein.</p>', schliesse);
  s.kiste.forEach((o, i) => { const k = document.createElement('button'); k.append(kopie(pic(o, 110, .6)), Object.assign(document.createElement('span'), { textContent: `${o.j}, ${o.g}` })); k.onclick = () => { klang.start(); klang.stueck(o, .6); $('#sam').querySelectorAll('button').forEach(q => q.classList.toggle('an', q === k)); const geht = haengen && R.freieHaken(r, o).length; $('#eins').innerHTML = `<p style="margin-top:12px"><b>${FORM[o.f].name} von ${o.j}.</b> ${esc(o.v)} hat ${FORM[o.f].artikel === 'die' ? 'sie' : FORM[o.f].artikel === 'das' ? 'es' : 'ihn'} geblasen, Güte ${o.g}. ${o.h > 1 ? `Hing ${o.h}-mal am Baum.` : 'Hing einmal am Baum.'}</p><div class="reihe">${haengen ? `<button class="k" id="h" ${geht ? '' : 'disabled'}>${geht ? 'An den Baum' : 'Kein Haken trägt es'}</button>` : '<button class="k" id="sch">Verschenken</button>'}</div>`; if ($('#h')) $('#h').onclick = () => { r.hand = St.nimmAusKiste(s, i); schliesse(); zeigeStube(); }; if ($('#sch')) $('#sch').onclick = () => verschenke(o); $('#eins').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; $('#sam').append(k); });
}
function verschenke(o) {
  bogen('Verschenken', `<p>Schreib einen Gruß dazu. Wer den Link öffnet, bekommt genau dieses Stück in seine Kiste. Deins behältst du.</p><textarea id="gr" maxlength="60" style="height:64px;font-family:inherit;font-size:19px">Frohe Weihnachten!</textarea><div class="reihe"><button class="k" id="t">Link teilen</button></div><p id="lk" style="margin-top:10px;word-break:break-all;user-select:text;-webkit-user-select:text;font-size:15px"></p>`, () => zeigeKiste(false));
  $('#t').onclick = async () => { const u = location.origin + location.pathname + '#g=' + Sp.alsGeschenk(o, $('#gr').value); $('#lk').textContent = u; if (navigator.share) try { await navigator.share({ title: 'Ein Stück Glas für dich', url: u }); return; } catch (e) { if (e.name === 'AbortError') return; } await kopiere(u, 'Link kopiert.'); };
}
async function kopiere(t, ok) { try { await navigator.clipboard.writeText(t); melde(ok); } catch { melde('Kopieren ging nicht. Halte den Text gedrückt und wähle „Kopieren“.'); } }
function geschenk() {
  const m = location.hash.match(/^#g=(.+)$/); if (!m) return; history.replaceState(null, '', location.pathname + location.search); const g = Sp.ausGeschenk(m[1]); if (!g) return melde('Der Geschenklink ist unvollständig.'); const o = g.stueck;
  bogen('Ein Geschenk', `<div class="sam" style="grid-template-columns:150px;justify-content:center"><button id="gs" style="min-height:190px"></button></div><p style="text-align:center;font-style:italic;margin-top:12px;font-size:22px">${esc(g.gruss)}</p><p style="text-align:center">${FORM[o.f].name}, geblasen von ${esc(o.v)} im Jahr ${o.j}. Güte ${o.g}.</p><div class="reihe"><button class="k" id="n">In die Kiste legen</button></div>`, schliesse); const c = kopie(pic(o, 170, 1)); c.style.height = '170px'; $('#gs').append(c); $('#gs').onclick = () => klang.start().then(() => klang.stueck(o, .7)); $('#n').onclick = () => { St.behalte(s, o, true); speicher(); schliesse(); raeumeKiste(() => { zeigeTitel(); melde('Liegt in der Kiste.'); }); };
}
function zeigeBuch() {
  const h = s.hand, d = St.handwert(s), da = FORMEN.filter(f => s.buch[f.id]), mw = l => Math.round(l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)); bogen('Werkstattbuch', `<p><b>Deine Hand: ${d}.</b> So gut waren deine letzten zehn Stücke im Schnitt.${h.length >= 20 ? ` Die ersten zehn hier: ${mw(h.slice(0, 10))}.` : ''}</p><canvas id="kurve" style="width:100%;height:76px"></canvas><p>${da.length} von ${FORMEN.length} Formen geblasen, ${da.filter(f => s.buch[f.id].best >= 92).length} davon meisterlich. Tippe eine Form an, um sie ohne Uhr zu üben.</p><div class="sam" id="sam"></div><div class="reihe"><button class="k zwei klein" id="frei">Eine Form, die es noch nie gab</button></div>`, schliesse);
  const k = $('#kurve'), w = k.clientWidth, y = k.getContext('2d'); k.width = w * 2; k.height = 152; y.scale(2, 2); y.strokeStyle = '#b8964f66'; for (const g of [0, 50, 100]) { y.beginPath(); y.moveTo(0, 70 - g * .62); y.lineTo(w, 70 - g * .62); y.stroke(); } h.forEach((g, i) => { y.fillStyle = g >= 92 ? '#8c1c13' : '#7a5424'; y.beginPath(); y.arc(6 + (w - 12) * i / Math.max(20, h.length - 1), 70 - g * .62, 2.6, 0, 7); y.fill(); }); y.strokeStyle = '#8c1c13'; y.lineWidth = 2; y.beginPath(); h.forEach((_, i) => { const a = h.slice(Math.max(0, i - 4), i + 1); y.lineTo(6 + (w - 12) * i / Math.max(20, h.length - 1), 70 - mw(a) * .62); }); y.stroke();
  for (const f of [...FORMEN].sort((a, c) => a.ab - c.ab)) { const b = s.buch[f.id], e = document.createElement('button'); if (b) { e.append(kopie(pic(b.o, 100, .6)), Object.assign(document.createElement('span'), { textContent: `${f.name} ${b.best}` })); e.onclick = () => { schliesse(); klang.start(); uebe(f.id); }; } else { e.className = 'leer'; e.textContent = f.ab <= s.jahr ? f.name : `ab ${f.ab}`; e.disabled = f.ab > s.jahr; e.onclick = () => { schliesse(); klang.start(); uebe(f.id); }; } $('#sam').append(e); }
  $('#frei').onclick = () => { schliesse(); klang.start(); const z = zufall(Math.random() * 1e9 | 0); zeigeFlamme({ prof: profil(eigenform(z)), muster: null, ueb: true }); };
}
function uebe(f) { zeigeFlamme({ muster: { f: f || 'kugel', c: Object.keys(R.FARBEN)[Math.random() * 5 | 0], s: 1 + (Math.random() * 1e9 | 0) }, ueb: true }); }
const heute = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
function zeigeTag() {
  const d = heute(); if (s.tag.d !== d) s.tag = { d, n: 0, best: 0 }; const z = zufall(streu('tag' + d)), f = z.aus(FORMEN.filter(q => q.schwer >= 2)), m = { f: f.id, c: z.aus(Object.keys(R.FARBEN)), s: z.ganz(1, 1e9) }; v.tagm = m; const zu = s.tag.n >= 3;
  bogen('Stück des Tages', `<p>${f.artikel === 'der' ? 'Ein' : f.artikel === 'die' ? 'Eine' : 'Ein'} ${f.name}, heute für alle genau gleich. Drei Versuche, je 60 Sekunden.</p><div class="sam" style="grid-template-columns:150px;justify-content:center"><button id="tb" style="min-height:180px" tabindex="-1"></button></div><p style="text-align:center;margin-top:10px">${s.tag.n ? `Bestes heute: <b>${s.tag.best}</b>. ` : ''}${zu ? 'Morgen gibt es ein neues.' : `Noch ${3 - s.tag.n} ${s.tag.n === 2 ? 'Versuch' : 'Versuche'}.`}</p><div class="reihe">${zu ? '' : '<button class="k" id="l">An die Flamme</button>'}${s.tag.n ? '<button class="k zwei" id="t">Ergebnis teilen</button>' : ''}</div>`, () => { schliesse(); zeigeTitel(); }); const c = kopie(pic(m, 170, 1)); c.style.height = '160px'; $('#tb').append(c);
  if ($('#l')) $('#l').onclick = () => { schliesse(); klang.start(); s.tag.n++; speicher(); zeigeFlamme({ muster: m, tag: true, versuch: s.tag.n, zeit: 60 }); }; if ($('#t')) $('#t').onclick = async () => { const t = `Hauch, Stück des Tages ${String(d).replace(/(....)(..)(..)/, '$3.$2.')}: ${f.name}, Güte ${s.tag.best} (${stufe(s.tag.best)}). ${location.origin + location.pathname}`; if (navigator.share) try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } kopiere(t, 'Kopiert.'); };
}
function tagFertig(g) { s.tag.best = Math.max(s.tag.best, g); speicher(); zeigeTitel(); zeigeTag(); }
function zeigeFamilie() {
  const l = amBaum(s.familie, s.jahr); bogen('Familie', `<div class="leute" id="lt"></div><h3 style="margin:18px 0 8px;font-size:26px">Werkstatt</h3><p>${s.licht} Kerzen gesammelt.${s.werk.length < R.WERKAB.length ? ` Das ${s.werk.length ? 'nächste' : 'erste'} Werkzeug gibt es bei ${R.WERKAB[s.werk.length]}.` : ''}</p>${s.werk.map(k => `<p><b>${R.WERKZEUGE[k].name}.</b> ${R.WERKZEUGE[k].text}</p>`).join('')}<h3 style="margin:18px 0 8px;font-size:26px">Chronik</h3>${[...s.chronik.map((c, i) => ({ ...c, i })), ...s.erg.map(q => ({ j: q.j, i: 1e6, art: 'erg', q }))].sort((a, c) => c.j - a.j || c.i - a.i).map(c => c.q ? `<div class="jahr"><b>${c.j}</b><span class="ke" aria-label="${c.q.k} Kerzen">${'<i class="v"></i>'.repeat(c.q.k)}${'<i></i>'.repeat(4 - c.q.k)} ${c.q.p} Punkte${c.q.p === Math.max(...s.erg.map(q => q.p)) && s.erg.length > 1 ? ', das beste Weihnachten' : ''}</span></div>` : `<div class="jahr ${c.art}"><b>${c.j}</b><span>${esc(c.t)}</span></div>`).join('')}`, schliesse);
  for (const p of l) { const e = document.createElement('div'); e.append(med(p)); e.insertAdjacentHTML('beforeend', `<b>${esc(p.name)}</b><small>${alter(p, s.jahr)}, ${rolle(s.familie, p, s.jahr)}<br>${p.id === s.familie.meister ? TALENTE[p.talent].name : 'mag ' + MOTIVE[p.motiv]}</small>`); $('#lt').append(e); }
}
function tonSchalter() { s.einst.ton = !s.einst.ton; if (s.einst.ton) klang.start().then(() => klang.ruhe(false)); klang.lautstaerke(); speicher(); }
function zeigeEinst() {
  const e = s.einst; bogen('Einstellungen', `<label class="regler">Ton<span><button class="k zwei klein" id="ton">${e.ton ? 'an' : 'aus'}</button></span></label><label class="regler">Musik<input type="range" id="mu" min="0" max="1" step=".05" value="${e.musik}"></label><label class="regler">Geräusche<input type="range" id="ge" min="0" max="1" step=".05" value="${e.klang}"></label><label class="regler">Griff<span><button class="k zwei klein" id="li">${e.links ? 'links' : 'rechts'}</button></span></label>
  <h3 style="margin:16px 0 6px;font-size:26px">Sicherungscode</h3><p>Safari kann den Fortschritt löschen, wenn du lange nicht hier warst. Kopier den Code in eine Notiz, dann ist alles wieder da.</p><textarea id="code" aria-label="Sicherungscode" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea><div class="reihe"><button class="k klein" id="ko">Code kopieren</button><button class="k zwei klein" id="wi">Aus Code wiederherstellen</button></div><p id="cm" role="status" style="margin-top:8px"></p>
  <h3 style="margin:16px 0 6px;font-size:26px">Von vorn</h3><p>Eine neue Familie. Kiste und Werkstattbuch bleiben.</p><button class="k zwei klein" id="neu">Neue Familie gründen</button><p style="margin-top:14px;font-size:15px;color:#6d5131">Fassung <span id="fas">…</span>. Klänge und Schriften: siehe README.</p>`, () => { schliesse(); zeigeTitel(); });
  Sp.alsCode(s).then(c => { const f = $('#code'); if (f && !f.value) f.value = c; }); $('#ton').onclick = () => { tonSchalter(); $('#ton').textContent = e.ton ? 'an' : 'aus'; }; $('#mu').oninput = q => { e.musik = +q.target.value; klang.lautstaerke(); speicher(); }; $('#ge').oninput = q => { e.klang = +q.target.value; klang.lautstaerke(); speicher(); }; $('#li').onclick = () => { e.links = !e.links; $('#li').textContent = e.links ? 'links' : 'rechts'; speicher(); };
  $('#ko').onclick = async () => { s.gezeigt.code = s.partie; $('#code').value = await Sp.alsCode(s); $('#code').select(); await kopiere($('#code').value, 'Code kopiert.'); }; $('#wi').onclick = async () => { try { const n = await Sp.ausCode($('#code').value); s = n; klang.e = s.einst; klang.lautstaerke(); speicher(); bilder.clear(); schliesse(); zeigeTitel(); melde(`Wieder da: Weihnachten ${s.jahr}.`); } catch (f) { $('#cm').textContent = f.message + ' Füg den ganzen Code in das Feld ein.'; } };
  $('#neu').onclick = () => frage('Neue Familie?', 'Die Chronik dieser Familie endet hier.', 'Neu gründen', () => { const n = St.neuerStand(); Object.assign(n, { kiste: s.kiste, buch: s.buch, hand: s.hand, einst: s.einst, tag: s.tag, gezeigt: s.gezeigt }); s = n; speicher(); zeigeTitel(); }); caches?.keys?.().then(k => { const c = k.find(n => n.startsWith('hauch-')); if ($('#fas')) $('#fas').textContent = c ? c.slice(6) : 'ohne Zwischenspeicher'; }).catch(() => {});
}
const standalone = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
let installAnfrage = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installAnfrage = e; });
function hinweisInstall(weiter) {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), zu = () => { schliesse(); weiter && weiter(); }; bogen('Auf den Home-Bildschirm', `<p>Als App bleibt dein Fortschritt sicher liegen, läuft ohne Netz und füllt den ganzen Bildschirm.</p>${installAnfrage ? '' : ios ? '<p>In Safari: <b>Teilen</b> antippen (das Kästchen mit dem Pfeil nach oben), dann <b>Zum Home-Bildschirm</b>.</p><p>Die App startet mit eigenem Speicher. Nimm deinen Stand mit: unter „Einstellungen und Sicherung“ den Code kopieren und dort in der App einfügen.</p>' : '<p>Im Menü des Browsers: <b>App installieren</b> oder <b>Zum Startbildschirm hinzufügen</b>.</p>'}<div class="reihe">${installAnfrage ? '<button class="k" id="in">Installieren</button>' : ''}<button class="k ${installAnfrage ? 'zwei' : ''}" id="ok">Verstanden</button></div>`, zu); $('#ok').onclick = zu; if ($('#in')) $('#in').onclick = async () => { installAnfrage.prompt(); installAnfrage = null; zu(); };
}
let meldeUhr; function melde(t, knopf, f) { const e = $('#hinweis'); e.textContent = t; if (knopf) { const k = document.createElement('button'); k.textContent = knopf; k.onclick = f; e.append(k); } e.hidden = false; clearTimeout(meldeUhr); if (!knopf) meldeUhr = setTimeout(() => e.hidden = true, 3200); }

// ---------- Schleife ----------
let bildFehler = 0;
function bild(ms) {
  requestAnimationFrame(bild); const dt = Math.min(.05, (ms - vorher) / 1000 || 0); vorher = ms; jetzt += dt; try {
    x.setTransform(D, 0, 0, D, 0, 0); if (sicht === 'flamme') { flammeTakt(dt); maleFlamme(jetzt); } else if (sicht === 'bescherung') { bescherungTakt(dt); maleBescherung(jetzt); } else { maleStube(jetzt); if (klang.c) { klang.dauer('kamin', .42); klang.dauer('wind', .10); klang.dauer('flamme', 0); klang.dauer('atem', 0); klang.dauer('schnurren', sicht === 'stube' && s.runde?.umstand === 'katze' ? .3 : 0); } }
  } catch (e) { if (!bildFehler++) console.error(e); }
}
async function los() {
  s = await Sp.lade(); frisch = !s; if (!s) { s = St.neuerStand(param.has('samen') ? +param.get('samen') : undefined); } if (s.runde?.fertig) { /* mitten in der Bescherung geschlossen: weiter ins nächste Jahr */ St.behalte(s, s.runde.baum.haengt.filter(o => o && !o.h).sort((a, b) => b.g - a.g)[0]); St.weiter(s); speicher(); }
  klang = new Klang(s.einst); try { maler = machMaler(); } catch (e) { console.error(e); maler = null; } try { await Promise.race([document.fonts.load('600 40px Gotisch').then(() => document.fonts.load('600 20px Grenze')), new Promise(r => setTimeout(r, 1500))]); } catch { /* Ersatzschrift */ }
  masse(); zeigeTitel(); geschenk(); let warte; addEventListener('resize', () => { clearTimeout(warte); warte = setTimeout(masse, 120); });
  for (const [n, a] of [['pointerdown', 'ab'], ['pointermove', 'zieh'], ['pointerup', 'auf'], ['pointercancel', 'auf']]) cv.addEventListener(n, e => { e.preventDefault(); eingabe(e, a); }); addEventListener('pointerdown', () => { if (s.einst.ton && klang.c?.state !== 'running') klang.start(); }, true);
  addEventListener('keydown', e => { if (e.target.tagName !== 'TEXTAREA') tasten[e.key.toLowerCase()] = true; }); addEventListener('keyup', e => { tasten[e.key.toLowerCase()] = false; }); for (const n of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, e => { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); }); document.addEventListener('touchmove', e => { if (!e.target.closest('.bogen>div,.erg,textarea,input')) e.preventDefault(); }, { passive: false });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (sicht === 'flamme' && !v.ende && !v.halt && v.los) pause(); klang.ruhe(true); speicher(); } else klang.ruhe(false); }); addEventListener('pagehide', speicher); addEventListener('hashchange', geschenk); navigator.storage?.persist?.().catch(() => {}); requestAnimationFrame(bild);
  if (TEST) window.hauch = { get s() { return s; }, get v() { return v; }, get sicht() { return sicht; }, buehne, stickLage, klang }; document.body.dataset.bereit = '1';
  if ('serviceWorker' in navigator && !param.has('ohnesw')) { let laedt = false; const hatte = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => { const bitte = () => reg.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) bitte(); }); setInterval(bitte, 36e5); const da = w => { if (w && navigator.serviceWorker.controller) melde('Eine neue Fassung ist da.', 'Neu laden', () => { w.postMessage('jetzt'); }); }; if (reg.waiting) da(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') da(w); }); }); }).catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatte && !laedt) { laedt = true; speicher(); location.reload(); } }); }
}
los();

// Wünsche der Hausbewohner. p: was zählt. lohn: was man bekommt. Alles Weitere erzeugt der Generator unten.
import { STUFEN, MERKMALE, ROHDINGE, rohStufe } from './daten.js';

export const LEUTE = {
  olm:   { name: 'Frau Olm', wo: '1. Stock', schrift: 'olm' },
  zwirn: { name: 'Herr Zwirn', wo: '2. Stock', schrift: 'zwirn' },
  kinder:{ name: 'Pia und Jon', wo: 'Dachboden', schrift: 'kinder' },
  kalk:  { name: 'Dr. Kalk', wo: '3. Stock', schrift: 'kalk' },
  unten: { name: 'Von unten', wo: 'ohne Absender', schrift: 'unten' },
};

export const WUENSCHE = [
  { id: 'kaese', von: 'olm', nach: [], text: 'Sie sind also neu im Keller. Oben steht Milch, und ich hätte gern Käse. Gehen Sie einfach ein Stück hinunter, der Rest passiert von selbst.',
    p: { m: ['kaese', 'essbar'] }, tipp: 'Nimm die Milch aufs Tablett und geh die Treppe hinunter. Unten vergeht die Zeit schneller. Kehr um, sobald es Käse ist.',
    danke: 'Na bitte. Ihr Vorgänger hat dafür zwei Jahre gebraucht, und dann war er weg. Seinen Schirm hat er dagelassen. Nehmen Sie ihn, da unten zieht es.', lohn: { schirm: true, roh: ['saft'] } },
  { id: 'wein', von: 'zwirn', nach: ['kaese'], text: 'Heute Abend kommt Besuch. Wein, bitte. Kein Saft, aber auch noch kein Essig. Dazwischen liegt, wie immer im Leben, der richtige Moment.',
    p: { m: ['wein'] }, tipp: 'Traubensaft wird unterwegs zu Most und dann zu Wein. Auch auf dem Rückweg reift er weiter.', danke: 'Der Besuch kam nicht. Der Wein war trotzdem gut.', lohn: { roh: ['kartoffel'] } },
  { id: 'haarig', von: 'kinder', nach: ['wein'], text: 'Wir brauchen eine Kartoffel mit Haaren. Für eine Mutprobe. Bitte nicht nachfragen!!',
    p: { s: ['keimkartoffel'] }, tipp: 'Bleib weit oben. Bei Kartoffeln geht es um Wochen, nicht um Jahre.', danke: 'JON HAT SIE ANGEFASST', lohn: { schluessel: 3, seilzug: true, roh: ['ei'] } },
  { id: 'blau', von: 'olm', nach: ['haarig'], text: 'Käse kann jeder. Ich möchte welchen mit blauen Adern. Der Schimmel dafür wohnt im Käsekeller, zweite Tür. Man muss ihm den Käse schon hinstellen.',
    p: { s: ['blaukaese'] }, tipp: 'Es zählt, wo ein Ding steht, wenn es sich verwandelt. Bring Frischkäse in den Käsekeller und warte dort.', danke: 'Herrlich. Das ganze Treppenhaus beschwert sich.', lohn: { roh: ['rhabarber_roh', 'salz'] } },
  { id: 'stinker', von: 'kinder', nach: ['haarig'], text: 'Wir haben gewettet, wer das Schlimmste mitbringt. Es muss STINKEN.',
    p: { m: ['stinkt'] }, tipp: 'Fast alles Essbare stinkt irgendwann. Eier besonders.', danke: 'Gewonnen. Wir müssen bis Freitag im Hof schlafen.', lohn: { roh: ['raupe'] } },
  { id: 'jahrgang', von: 'zwirn', nach: ['blau'], text: 'Ich habe vor, etwas Wichtiges zu sagen, und brauche dafür einen Großen Jahrgang. Er wird nur, wenn er im Weinkeller ruhen darf. Auf der Treppe verdirbt ihn das Geschaukel.',
    p: { s: ['grosswein'] }, tipp: 'Junger Wein muss im Weinkeller stehen, wenn er sich verwandelt. Danach zügig hinauf.', danke: 'Hervorragend. Gesagt habe ich dann doch nichts.', lohn: { roh: ['hut', 'geige'] } },
  { id: 'kuchen', von: 'olm', nach: ['blau'], text: 'Rhabarberkuchen! Aber mit dem zarten, rosafarbenen, der im Dunkeln wächst. Der holzige kommt mir nicht auf den Teller.',
    p: { s: ['rhabarber'] }, tipp: 'Zart ist er nur wenige Monate. Der Vorratskeller lässt dir Zeit, die Tiefe nicht.', danke: 'Ein Stück liegt für Sie im Aufzug. Lag. Die Kinder waren schneller.', lohn: { roh: ['kohl'] } },
  { id: 'kraut', von: 'olm', nach: ['kuchen'], text: 'Mein Großvater machte Sauerkraut nur aus Kohl, Salz und Geduld. Die Geduld haben Sie ja da unten.',
    p: { s: ['sauerkraut'] }, tipp: 'Dinge auf demselben Tablett beeinflussen sich. Stell das Salz neben den Kohl.', danke: 'Schmeckt wie 1961. Das ist ein Lob.', lohn: { roh: ['eisen'], kerze: 'bienen' } },
  { id: 'stein', von: 'kalk', nach: ['jahrgang', 'stinker'], text: 'Kalk mein Name, Geologe, wie passend. Man erzählt, im Tropfkeller werde alles zu Stein. Beweisen Sie es mir: etwas Weiches, das hart wie Fels geworden ist.',
    p: { m: ['stein'], aus: ['hut', 'milch', 'ei', 'eichel', 'farn'] }, tipp: 'Der Hut hält lange genug durch. Stell ihn im Tropfkeller ab und sieh ihm zu.', danke: 'Ich trage ihn. Mein Nacken nicht.', lohn: { roh: ['harz', 'farn'], glas: 'honig' }, vorab: { schluessel: 5 } },
  { id: 'baum', von: 'kinder', nach: ['stein'], text: 'Können Sie uns einen Baum machen? Einen kleinen. Fürs Fensterbrett. Die Eichel ist aus dem Park.',
    p: { s: ['eiche', 'eichling'] }, tipp: 'Eine Eichel überlebt den Weg zum Wurzelkeller nicht, außer im Honigglas. Dort hinein, unten wieder heraus, in die Erde.', danke: 'Er heißt Herbert. Danke!!', lohn: { roh: ['muschel'] }, vorab: { roh: ['eichel', 'honig'] } },
  { id: 'licht', von: 'olm', nach: ['baum'], text: 'Im Flur ist es dunkel, und eine Kerze ist mir zu gefährlich. Gibt es Licht, das nicht brennt?',
    p: { m: ['leuchtet'] }, tipp: 'Altes Holz, ein alter Hut, ein Ei oder ein Falter: In der Erde des Wurzelkellers fängt manches an zu leuchten.', danke: 'Grün steht dem Treppenhaus.', lohn: { roh: ['brief'], schluessel: 6 } },
  { id: 'geige', von: 'zwirn', nach: ['jahrgang'], text: 'Früher habe ich gespielt. Neue Geigen schreien mich an. Eine alte, in Ruhe gereifte, die würde mich vielleicht wieder nehmen.',
    p: { s: ['meistergeige'] }, tipp: 'Wie der Wein: Im Weinkeller muss sie stehen, wenn sie sich verwandelt.', danke: 'Sie werden mich hören. Entschuldigen Sie die falschen Töne. Zum Dank etwas Taktgefühl, davon habe ich noch übrig.', lohn: { takt: true } },
  { id: 'suess', von: 'kinder', nach: ['baum'], text: 'Quizfrage: Etwas Süßes, das älter ist als die Pyramiden UND das man noch essen kann. Pia sagt, das gibt es nicht.',
    p: { m: ['suess', 'essbar'], min: 4600 }, tipp: 'Fast alles verdirbt. Eine Sache aus deinem Regal nicht.', danke: 'Pia schuldet mir jetzt drei Wochen Müll. Jon', lohn: { roh: ['kupfer'] } },
  { id: 'brief', von: 'zwirn', nach: ['licht'], text: 'Diesen Brief habe ich vor langer Zeit geschrieben und nie abgeschickt. Lassen Sie ihn alt werden. Vielleicht traut er sich dann mehr als ich.',
    p: { s: ['altbrief'] }, tipp: 'Alt, aber noch lesbar: Papier hält Jahrzehnte, keine Jahrhunderte.', danke: 'Er lag heute Morgen vor ihrer Tür. Ich war das nicht. Doch.', lohn: { kerze: 'bienen2', schluessel: 7 } },
  { id: 'knopf', von: 'olm', nach: ['brief'], text: 'Jemand hat mir einen Brief geschrieben. An seinem Mantel fehlt seit Jahren ein Knopf. Ich nähe ihm einen an, aus Bernstein.',
    p: { s: ['bernstein', 'falterstein'] }, tipp: 'Harz braucht über eine halbe Million Jahre. Der Flöz schafft das in Sekunden.', danke: 'Er hat es sofort bemerkt. Und nichts gesagt. Und gelächelt.', lohn: { schluessel: 8, kerze: 'gruben' } },
  { id: 'falter', von: 'kalk', nach: ['knopf'], text: 'Mein Lebenstraum: ein Falter im Bernstein. Das Harz müsste genau dann erstarren, wenn einer danebensitzt. Lebendig. Das ist unmöglich, oder?',
    p: { s: ['falterstein'] }, tipp: 'Ein Falter im Honigglas bleibt am Leben. Er zählt als Nachbar.', danke: 'Ich habe geweint. Schreiben Sie das nicht auf.', lohn: { glas: 'salz' } },
  { id: 'ring', von: 'zwirn', nach: ['knopf'], text: 'Jetzt oder nie. Ich brauche etwas, das länger hält als wir beide zusammen, und es muss funkeln.',
    p: { s: ['diamant'] }, tipp: 'Farn wird Torf, Torf wird unter Druck zu Kohle. Und ganz unten wird aus Kohle etwas anderes.', danke: 'Sie hat Ja gesagt. Sie hat gesagt, sie habe schon auf den Wein gewartet.', lohn: { roh: ['zwiebel'] } },
];

// Bitten vom Grund, die zur Geschichte gehören. unten: Sie kommen nicht in den Aufzug, sondern in den Schacht.
WUENSCHE.push(
  { id: 'regen', von: 'unten', unten: true, post: true, nach: ['kaese'], text: 'He, ihr da oben! Manchmal fällt etwas herunter, dann bauen wir eine Stadt daraus. Es ist lange nichts gefallen. Bitte irgendetwas. Wir sind nicht wählerisch.',
    p: {}, tipp: 'Stell dich auf die Treppe, tippe ein Ding auf dem Tablett an und wirf es in den Schacht. Schau ihm nach.', danke: 'Es fiel etwas vom Himmel! Wir haben sofort alles umgebaut.' },
  { id: 'neu', von: 'unten', unten: true, nach: ['ring', 'falter'], text: 'Ihr habt uns so viel geschenkt, und alles war schon alt, wenn es ankam. Gibt es bei euch etwas, das hier erst anfängt?',
    p: { s: ['zwiebel', 'schneeglocke', 'blumenmeer'] }, tipp: 'Die Zwiebel aus dem Regal will wachsen, aber nicht unterwegs. In der Salzkristall-Dose kommt sie schlafend bis zum Grund. Werfen darfst du sie nicht.', danke: 'Es hat geblüht. Hier. Bei uns.', lohn: { ende: true } },
);

// ---- Prüfen und Beschreiben -------------------------------------------------
// GOLD.probe setzt regeln.js: Steht das Ding im goldenen Teil seines Balkens?
export const GOLD = { probe: null };
// Ein Wunsch kann zwei Dinge auf einmal verlangen (dazu). Dann passt jedes der beiden.
export function passt(wunsch, ding) { return trifft(wunsch.p, ding) || !!wunsch.dazu && trifft(wunsch.dazu, ding); }
export function trifft(p, ding) {
  if (!ding) return false; const s = STUFEN[ding.s]; if (!s) return false; if (p.gold && !GOLD.probe?.(ding)) return false;
  if (p.s && !p.s.includes(ding.s)) return false;
  if (p.m && !p.m.every(m => s.m.includes(m))) return false;
  if (p.nicht && p.nicht.some(m => s.m.includes(m))) return false;
  if (p.min != null && ding.a < p.min) return false;
  if (p.max != null && ding.a > p.max) return false;
  if (p.aus && !p.aus.includes(ding.roh)) return false;
  return true;
}
export function alterText(j) {
  if (j <= 0) return 'frisch';
  if (j < 1 / 52) return zahl(j * 365, 'Tag', 'Tage'); if (j < 0.165) return zahl(j * 52, 'Woche', 'Wochen'); if (j < 2) return zahl(j * 12, 'Monat', 'Monate');
  if (j < 10000) return zahl(j, 'Jahr', 'Jahre');
  if (j < 1e6) return Math.round(j / 1000).toLocaleString('de-DE') + ' Tsd. Jahre';
  if (j >= 1e12) return (j / 1e12).toLocaleString('de-DE', { maximumFractionDigits: j < 1e13 ? 1 : 0 }) + ' Bio. Jahre';
  if (j >= 1e9) return (j / 1e9).toLocaleString('de-DE', { maximumFractionDigits: j < 1e10 ? 1 : 0 }) + ' Mrd. Jahre';
  return (j / 1e6).toLocaleString('de-DE', { maximumFractionDigits: j < 1e7 ? 1 : 0 }) + ' Mio. Jahre';
}
const zahl = (x, e, m) => { const n = Math.max(1, Math.floor(x)); return n.toLocaleString('de-DE') + ' ' + (n === 1 ? e : m); };
function zwischen(a, b) { const fall = t => t.replace(/(Jahre|Monate|Tage)$/, '$1n'), x = fall(alterText(a)), y = fall(alterText(b)), e = x.split(' ').pop(); return `zwischen ${y.endsWith(' ' + e) ? x.slice(0, -e.length - 1) : x} und ${y} alt`; }
export function gesucht(w) {
  if (w.dazu) return gesucht({ id: w.id, p: w.p }) + ' und dazu ' + gesucht({ id: w.id, p: w.dazu }); const p = w.p, t = []; if (p.n) return p.n;
  if (p.m && !p.s && /^(tag|stamm|unten)-/.test(w.id || '')) { const a = [umschreibe(p.m)]; if (p.min != null) a.push('mindestens ' + alterText(p.min) + ' alt'); return a.join(', '); }
  if (p.s) t.push(p.s.map(s => STUFEN[s].n).join(' oder '));
  if (p.m) t.push(p.m.map(m => MERKMALE[m]).join(', '));
  if (p.nicht) t.push(p.nicht.map(m => 'nicht ' + MERKMALE[m]).join(', '));
  if (p.min != null && p.max != null) t.push(zwischen(p.min, p.max));
  else if (p.min != null) t.push('mindestens ' + alterText(p.min) + ' alt'); else if (p.max != null) t.push('höchstens ' + alterText(p.max) + ' alt');
  if (p.gold) t.push('auf den Punkt gereift');
  if (p.aus && w.id !== 'stein') t.push('gemacht aus ' + p.aus.map(r => STUFEN[rohStufe(r)].n).join(' oder '));
  return t.join(', ') || 'irgendetwas';
}

// Merkmale als Nebensatz: „etwas, das haarig ist und stinkt“
const SATZ = { essbar: 'man essen kann', trinkbar: 'man trinken kann', kaese: 'Käse ist', stinkt: 'stinkt', stein: 'aus Stein ist', lebt: 'lebt', wein: 'Wein ist', glitzert: 'glitzert', pflanze: 'eine Pflanze ist', leuchtet: 'leuchtet', samen: 'einmal wachsen will', holz: 'aus Holz ist', brennt: 'brennen würde', metall: 'aus Metall ist', farbe: 'färbt', stoff: 'man anziehen könnte', klingt: 'klingt', papier: 'aus Papier ist', falter: 'Flügel hat', salz: 'Salz ist', bluete: 'blüht', staub: 'Staub ist', klebt: 'klebt' };
const reihung = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l.at(-1);
export function umschreibe(m) {
  const t = m.map(x => SATZ[x] || (MERKMALE[x] + ' ist')), man = t.filter(x => x.startsWith('man ')), ohne = t.filter(x => !x.startsWith('man ')), ist = ohne.filter(x => x.endsWith(' ist')).map(x => x.slice(0, -4)), rest = ohne.filter(x => !x.endsWith(' ist'));
  const teile = [...(ist.length ? [reihung(ist) + ' ist'] : []), ...rest], a = []; if (teile.length) a.push(reihung(teile)); for (const x of man) a.push(x); return 'etwas, das ' + a.join(' und das ');
}

// ---- Generator für Tageswünsche --------------------------------------------
export function zufall(saat) { let a = 0; for (const c of String(saat)) a = Math.imul(a ^ c.charCodeAt(0), 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

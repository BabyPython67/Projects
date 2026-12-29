// Alles, was es im Keller gibt: Räume, Dinge, Verwandlungen. Reine Daten, ohne Browser.

// Je Ebene: Tiefe in Metern, Jahre je Sekunde, Klima des Raums dahinter.
export const EBENEN = [
  { id: 'vorkeller', name: 'Vorkeller',      klima: 'still',    rate: 0,       satz: 'Hier oben steht die Zeit.' },
  { id: 'vorrat',    name: 'Vorratskeller',  klima: 'trocken',  rate: 0.02,    satz: 'Trocken und luftig.' },
  { id: 'kaese',     name: 'Käsekeller',     klima: 'schimmel', rate: 0.25,    satz: 'Feucht. Auf allem liegt ein blauer Flaum.' },
  { id: 'wein',      name: 'Weinkeller',     klima: 'kuehl',    rate: 2.5,     satz: 'Kühl, still, immer gleich.' },
  { id: 'wurzel',    name: 'Wurzelkeller',   klima: 'erde',     rate: 25,      satz: 'Lockere Erde. Hier wächst, was noch lebt.' },
  { id: 'tropf',     name: 'Tropfkeller',    klima: 'kalk',     rate: 300,     satz: 'Kalkwasser tropft. Es macht alles zu Stein.' },
  { id: 'salz',      name: 'Salzkammer',     klima: 'salz',     rate: 5000,    satz: 'Salz in allen Wänden. Nichts verdirbt.' },
  { id: 'floez',     name: 'Flöz',           klima: 'druck',    rate: 100000,  satz: 'Der ganze Berg drückt von oben.' },
  { id: 'grund',     name: 'Grund',          klima: 'grund',    rate: 4000000, satz: 'Tiefer geht es nicht.' },
];
export const EBENENHOEHE = 5;

export const KLIMA = {
  treppe:   { name: 'Treppe', kurz: 'auf der Treppe' },
  still:    { name: 'Stillstand', kurz: 'oben' },
  trocken:  { name: 'trocken', kurz: 'im Vorratskeller' },
  schimmel: { name: 'Edelschimmel', kurz: 'im Käsekeller' },
  kuehl:    { name: 'kühl', kurz: 'im Weinkeller' },
  erde:     { name: 'Erde', kurz: 'im Wurzelkeller' },
  kalk:     { name: 'Kalkwasser', kurz: 'im Tropfkeller' },
  salz:     { name: 'Salz', kurz: 'in der Salzkammer' },
  druck:    { name: 'Druck', kurz: 'im Flöz' },
  grund:    { name: 'Grund', kurz: 'am Grund' },
};

// Stufe: n Name, t Satz fürs Kellerbuch, m Merkmale, d Dauer in Jahren bis zur Verwandlung,
// w wohin: _ überall sonst, sonst Klima; neben: { stufe-oder-merkmal: ziel } gilt vor dem Klima.
export const STUFEN = {
  // Milch
  milch:        { n: 'Milch', t: 'Schwappt.', m: ['trinkbar','weiss','frisch'], d: 0.03, w: { _: 'dickmilch' } },
  dickmilch:    { n: 'Dickmilch', t: 'Schwappt nicht mehr, wackelt nur noch.', m: ['essbar','weiss','weich','sauer'], d: 0.16, w: { _: 'frischkaese' } },
  frischkaese:  { n: 'Frischkäse', t: 'Mild, hell, ohne Meinung.', m: ['essbar','weiss','weich','kaese'], d: 1.2, w: { _: 'hartkaese', schimmel: 'blaukaese' }, neben: { salz: 'lakenkaese' } },
  lakenkaese:   { n: 'Lakenkäse', t: 'Salz hat ihn fest und haltbar gemacht.', m: ['essbar','weiss','salzig','kaese'], d: 25, w: { _: 'uraltkaese' } },
  hartkaese:    { n: 'Hartkäse', t: 'Jetzt mit Rinde und Rückgrat.', m: ['essbar','gelb','hart','kaese'], d: 14, w: { _: 'uraltkaese' } },
  uraltkaese:   { n: 'Uraltkäse', t: 'Wer hineinbeißt, verliert.', m: ['hart','gelb','kaese','stinkt'], d: 90, w: { _: 'staub', kalk: 'steinkaese' } },
  steinkaese:   { n: 'Steinkäse', t: 'Der Kalk war schneller als die Maus.', m: ['stein','hart'], d: 5e6, w: { _: 'staub', druck: 'marmor' } },
  blaukaese:    { n: 'Blauschimmelkäse', t: 'Adern wie ein alter Mann. Schmeckt auch so, und zwar gut.', m: ['essbar','blau','weich','kaese','stinkt'], d: 9, w: { _: 'wanderkaese' } },
  wanderkaese:  { n: 'Wanderkäse', t: 'Er hat Beine bekommen. Man sollte ihn nicht unbeaufsichtigt lassen.', m: ['lebt','blau','kaese','stinkt','haarig'], d: 45, w: { _: 'staub' } },
  // Trauben
  saft:         { n: 'Traubensaft', t: 'Süß und ahnungslos.', m: ['trinkbar','suess','rot','frisch'], d: 0.05, w: { _: 'most' } },
  most:         { n: 'Most', t: 'Es blubbert. Es weiß, was es werden will.', m: ['trinkbar','suess','rot'], d: 0.6, w: { _: 'jungwein', schimmel: 'essig' } },
  jungwein:     { n: 'Junger Wein', t: 'Laut, aber harmlos.', m: ['trinkbar','rot','wein'], d: 12, w: { _: 'wein', kuehl: 'grosswein' } },
  wein:         { n: 'Alter Wein', t: 'Auf der Treppe gereift, das schmeckt man.', m: ['trinkbar','rot','wein'], d: 28, w: { _: 'essig' } },
  grosswein:    { n: 'Großer Jahrgang', t: 'Kühl und in Ruhe gereift. Erst riechen, dann reden.', m: ['trinkbar','rot','wein','edel'], d: 110, w: { _: 'essig' } },
  essig:        { n: 'Essig', t: 'Zu lange gewartet. Für Salat reicht es.', m: ['fluessig','sauer','essbar'], d: 350, w: { _: 'weinstein' } },
  weinstein:    { n: 'Weinstein', t: 'Der Wein ist fort, seine Kristalle glitzern noch.', m: ['stein','glitzert','rot'], d: 2e6, w: { _: 'staub' } },
  // Kartoffel
  kartoffel:    { n: 'Kartoffel', t: 'Hat Augen, sagt aber nichts.', m: ['essbar','frisch','lebt','erdig'], d: 0.12, w: { _: 'keimkartoffel' } },
  keimkartoffel:{ n: 'Keimende Kartoffel', t: 'Sie sucht das Licht und findet dich.', m: ['lebt','haarig','erdig','giftig'], d: 0.5, w: { _: 'schrumpel', erde: 'kraut' } },
  schrumpel:    { n: 'Schrumpelkartoffel', t: 'Sieht aus wie jemand, den man kennt.', m: ['weich','stinkt','erdig'], d: 5, w: { _: 'staub' } },
  kraut:        { n: 'Kartoffeldschungel', t: 'Sie pflanzt sich selbst fort, Jahr um Jahr.', m: ['lebt','gruen','pflanze','erdig'], d: 3500, w: { _: 'staub' } },
  // Ei
  ei:           { n: 'Ei', t: 'Außen fertig, innen offen.', m: ['essbar','weiss','frisch','zerbrechlich','lebt'], d: 0.1, w: { _: 'faulei', erde: 'kueken', kalk: 'steinei', salz: 'jahrei' }, neben: { salz: 'solei' } },
  solei:        { n: 'Solei', t: 'In Salz eingelegt, wie in der alten Kneipe.', m: ['essbar','salzig'], d: 60, w: { _: 'jahrei' } },
  faulei:       { n: 'Faules Ei', t: 'Nicht. Fallen. Lassen.', m: ['stinkt','weiss','zerbrechlich'], d: 3, w: { _: 'windei' } },
  windei:       { n: 'Windei', t: 'Leer und federleicht.', m: ['weiss','zerbrechlich','leicht'], d: 700, w: { _: 'staub', kalk: 'steinei' } },
  jahrei:       { n: 'Tausendjähriges Ei', t: 'Bernsteinbraun und grün. Diesmal stimmt der Name.', m: ['essbar','gruen','salzig','edel'], d: 9000, w: { _: 'staub' } },
  steinei:      { n: 'Steinernes Ei', t: 'Kann herunterfallen. Der Boden verliert.', m: ['stein','hart','weiss'], d: 2e6, w: { _: 'fossilei' } },
  fossilei:     { n: 'Urzeit-Ei', t: 'Dr. Kalk wird behaupten, es sei von einem Saurier.', m: ['stein','edel','hart'], d: 6e7, w: { _: 'staub' } },
  kueken:       { n: 'Küken', t: 'Es hält dich für seine Mutter.', m: ['lebt','gelb','weich','haarig'], d: 90, w: { _: 'huhnvolk' } },
  huhnvolk:     { n: 'Kellerhuhn', t: 'Viele Generationen im Dunkeln: Es leuchtet inzwischen ein wenig.', m: ['lebt','leuchtet','haarig'], d: 6000, w: { _: 'staub' } },
  // Eichel
  eichel:       { n: 'Eichel', t: 'Ein Baum, sehr klein gefaltet.', m: ['frisch','lebt','braun','samen'], d: 0.8, w: { _: 'taubeichel', erde: 'eichling' } },
  taubeichel:   { n: 'Taube Eichel', t: 'Klappert. Da kommt nichts mehr.', m: ['hart','braun','leicht'], d: 50, w: { _: 'staub' } },
  eichling:     { n: 'Eichensprössling', t: 'Zwei Blätter und große Pläne.', m: ['lebt','gruen','pflanze'], d: 110, w: { _: 'eiche' } },
  eiche:        { n: 'Kleine Eiche', t: 'Ein ganzer Baum auf einem Tablett.', m: ['lebt','gruen','pflanze','holz'], d: 450, w: { _: 'holz' } },
  holz:         { n: 'Eichenholz', t: 'Trocken, schwer und verlässlich.', m: ['holz','hart','braun','brennt'], d: 1200, w: { _: 'morschholz', erde: 'leuchtholz', kalk: 'steinholz' } },
  morschholz:   { n: 'Morsches Holz', t: 'Zerfällt, wenn man es streng ansieht.', m: ['holz','weich','leicht'], d: 9000, w: { _: 'torf' } },
  leuchtholz:   { n: 'Leuchtholz', t: 'Pilzfäden leuchten darin, grün und ohne Flamme.', m: ['holz','leuchtet','gruen','lebt'], d: 9000, w: { _: 'torf' } },
  steinholz:    { n: 'Versteinertes Holz', t: 'Jeder Jahresring ist jetzt Stein.', m: ['stein','holz','hart','edel'], d: 9e7, w: { _: 'staub' } },
  // Eisen
  eisen:        { n: 'Hufeisen', t: 'Blank geputzt, bringt angeblich Glück.', m: ['metall','hart','glitzert'], d: 25, w: { _: 'rosteisen' } },
  rosteisen:    { n: 'Rostiges Hufeisen', t: 'Das Glück ist abgeblättert.', m: ['metall','rot','rost'], d: 500, w: { _: 'ocker' } },
  ocker:        { n: 'Ocker', t: 'Rotes Pulver. Damit hat man schon Höhlen bemalt.', m: ['farbe','rot','weich'], d: 3e7, w: { _: 'blutstein' } },
  blutstein:    { n: 'Blutstein', t: 'Aus Rost wurde Schmuck.', m: ['stein','rot','glitzert','edel'] },
  // Hut
  hut:          { n: 'Filzhut', t: 'Kleidsam.', m: ['stoff','weich','braun'], d: 60, w: { _: 'mottenhut' } },
  mottenhut:    { n: 'Mottenhut', t: 'Mehr Loch als Hut.', m: ['stoff','weich','leicht'], d: 1100, w: { _: 'staub', erde: 'pilzhut', kalk: 'steinhut' } },
  pilzhut:      { n: 'Hut mit Hüten', t: 'Darauf wachsen Pilze. Jeder trägt selbst einen.', m: ['lebt','weich','leuchtet','pflanze'], d: 4000, w: { _: 'staub' } },
  steinhut:     { n: 'Steinhut', t: 'Sitzt perfekt. Nackenschmerzen inklusive.', m: ['stein','hart','stoff'], d: 9e6, w: { _: 'staub' } },
  // Harz
  harz:         { n: 'Harz', t: 'Klebt an allem, auch an der Erinnerung.', m: ['golden','weich','klebt'], d: 500, w: { _: 'kopal' }, neben: { falter: 'falterkopal' } },
  kopal:        { n: 'Kopal', t: 'Nicht mehr Harz, noch nicht Bernstein.', m: ['golden','hart','durchsichtig'], d: 6e5, w: { _: 'bernstein' } },
  bernstein:    { n: 'Bernstein', t: 'Eingesperrtes Sonnenlicht.', m: ['golden','hart','durchsichtig','edel','stein','brennt'], d: 6e7, w: { _: 'staub' } },
  falterkopal:  { n: 'Kopal mit Falter', t: 'Er sah kurz nicht hin.', m: ['golden','hart','durchsichtig'], d: 6e5, w: { _: 'falterstein' } },
  falterstein:  { n: 'Falter im Bernstein', t: 'Ein Flügelschlag, angehalten für immer.', m: ['golden','durchsichtig','edel','stein'] },
  // Farn
  farn:         { n: 'Farn', t: 'Rollt sich noch auf.', m: ['lebt','gruen','pflanze','frisch'], d: 0.4, w: { _: 'trockenfarn' } },
  trockenfarn:  { n: 'Trockener Farn', t: 'Raschelt, wenn man an ihn denkt.', m: ['braun','leicht','brennt','pflanze'], d: 700, w: { _: 'torf', kalk: 'farnstein' } },
  farnstein:    { n: 'Farnabdruck', t: 'Der Farn ist weg, sein Schatten blieb im Stein.', m: ['stein','edel','pflanze'], d: 9e7, w: { _: 'staub' } },
  torf:         { n: 'Torf', t: 'Vergangenheit, zusammengeklebt.', m: ['braun','weich','brennt','erdig'], d: 5e5, w: { _: 'staub', druck: 'kohle' } },
  kohle:        { n: 'Kohle', t: 'Ein ganzer Wald in einer Hand.', m: ['schwarz','hart','brennt'], d: 1.2e7, w: { _: 'graphit', grund: 'diamant' } },
  graphit:      { n: 'Graphit', t: 'Weich und grau. Gut zum Schreiben, schlecht zum Angeben.', m: ['schwarz','weich','farbe'] },
  diamant:      { n: 'Diamant', t: 'War mal ein Farn. Oder ein Hut voll Holz.', m: ['edel','hart','durchsichtig','glitzert','stein'] },
  // Muschel
  muschel:      { n: 'Muschel', t: 'Behauptet, das Meer zu sein.', m: ['weiss','hart','klingt'], d: 20000, w: { _: 'kalkstein' } },
  kalkstein:    { n: 'Kalkstein', t: 'Sehr viele Muscheln, sehr geduldig.', m: ['stein','weiss','hart'], d: 5e5, w: { _: 'kalkstein', druck: 'marmor', grund: 'marmor' } },
  marmor:       { n: 'Marmor', t: 'Druck macht nicht alles schlechter.', m: ['stein','weiss','edel','hart'] },
  // Geige
  geige:        { n: 'Neue Geige', t: 'Quietscht vor Aufregung.', m: ['holz','klingt'], d: 40, w: { _: 'altgeige', kuehl: 'meistergeige' } },
  altgeige:     { n: 'Verstimmte Geige', t: 'Auf der Treppe hat sie sich verzogen.', m: ['holz','braun'], d: 300, w: { _: 'morschholz' } },
  meistergeige: { n: 'Meistergeige', t: 'Kühl gelagert. Ein Ton, und alle sind still.', m: ['holz','klingt','edel'], d: 350, w: { _: 'morschholz' } },
  // Brief
  brief:        { n: 'Brief', t: 'Zugeklebt. Geht dich nichts an.', m: ['papier','weiss','leicht'], d: 30, w: { _: 'altbrief' } },
  altbrief:     { n: 'Vergilbter Brief', t: 'Der Kleber hat aufgegeben. Es war ein Liebesbrief.', m: ['papier','gelb','leicht'], d: 160, w: { _: 'staub', kuehl: 'urkunde' } },
  urkunde:      { n: 'Zeitzeugnis', t: 'Jetzt würde ein Museum dafür anstehen.', m: ['papier','edel','gelb'], d: 1500, w: { _: 'staub' } },
  // Rhabarber
  wurzelstock:  { n: 'Rhabarberwurzel', t: 'Wartet auf den Winter.', m: ['lebt','erdig','braun','frisch'], d: 0.15, w: { _: 'rhabarber' } },
  rhabarber:    { n: 'Treibrhabarber', t: 'Im Dunkeln gewachsen, rosa und zart. Man hört ihn quietschen.', m: ['essbar','rosa','sauer','lebt','pflanze'], d: 0.7, w: { _: 'altrhabarber' } },
  altrhabarber: { n: 'Holziger Rhabarber', t: 'Kompott wird das keins.', m: ['hart','sauer','pflanze'], d: 4, w: { _: 'staub' } },
  // Kohl
  kohl:         { n: 'Kohlkopf', t: 'Dicht gepackt, wie ein Umzugskarton.', m: ['essbar','gruen','frisch'], d: 0.12, w: { _: 'faulkohl' }, neben: { salz: 'sauerkraut' } },
  sauerkraut:   { n: 'Sauerkraut', t: 'Kohl, Salz und Geduld.', m: ['essbar','sauer','salzig','gelb'], d: 6, w: { _: 'faulkohl' } },
  faulkohl:     { n: 'Fauler Kohl', t: 'Jetzt weiß es das ganze Haus.', m: ['stinkt','weich','braun'], d: 3, w: { _: 'staub' } },
  // Raupe
  raupe:        { n: 'Raupe', t: 'Frisst. Denkt nicht an morgen.', m: ['lebt','gruen','haarig','frisch'], d: 0.05, w: { _: 'puppe' } },
  puppe:        { n: 'Puppe', t: 'Bitte nicht stören, Umbau.', m: ['lebt','braun','leicht'], d: 0.14, w: { _: 'falter' } },
  falter:       { n: 'Kellerfalter', t: 'Er lebt kurz und schaut dabei gut aus.', m: ['lebt','leicht','falter','blau'], d: 0.45, w: { _: 'totfalter', erde: 'schwarm' } },
  totfalter:    { n: 'Stiller Falter', t: 'Seine Flügel sind noch schön.', m: ['leicht','blau','zerbrechlich'], d: 9, w: { _: 'staub' } },
  schwarm:      { n: 'Leuchtschwarm', t: 'Hundert Generationen ohne Sonne. Da macht man sich selbst Licht.', m: ['lebt','leuchtet','leicht','blau'], d: 8000, w: { _: 'staub' } },
  // Kupfer
  kupfer:       { n: 'Kupferkessel', t: 'Glänzt wie ein Versprechen.', m: ['metall','rot','glitzert'], d: 20, w: { _: 'braunkessel' } },
  braunkessel:  { n: 'Angelaufener Kessel', t: 'Hat Charakter bekommen.', m: ['metall','braun'], d: 260, w: { _: 'gruenkessel' } },
  gruenkessel:  { n: 'Grünspankessel', t: 'Grün wie ein Kirchdach.', m: ['metall','gruen','giftig','farbe'], d: 30000, w: { _: 'malachit' } },
  malachit:     { n: 'Malachit', t: 'Das Kupfer ist wieder nach Hause gegangen.', m: ['stein','gruen','edel'] },
  // Einfaches
  salz:         { n: 'Salz', t: 'Altert nicht. Ändert aber, was daneben steht.', m: ['salz','salzig','weiss','stein'] },
  honig:        { n: 'Honig', t: 'Verdirbt nie. In alten Gräbern fand man welchen, noch essbar.', m: ['suess','essbar','golden','klebt'], d: 5000, w: { _: 'zuckerhonig' } },
  zuckerhonig:  { n: 'Kandierter Honig', t: 'Fest geworden und trotzdem süß.', m: ['suess','hart','golden','essbar'], d: 2e5, w: { _: 'staub' } },
  zwiebel:      { n: 'Schneeglöckchen-Zwiebel', t: 'Schläft. Weiß aber, wie Frühling geht.', m: ['lebt','samen','braun','frisch'], d: 0.8, w: { _: 'taubzwiebel', erde: 'schneeglocke', grund: 'schneeglocke' } },
  taubzwiebel:  { n: 'Vertrocknete Zwiebel', t: 'Hat den Frühling verpasst.', m: ['leicht','braun'], d: 40, w: { _: 'staub' } },
  schneeglocke: { n: 'Schneeglöckchen', t: 'Weiß, leise und vollkommen neu.', m: ['lebt','weiss','pflanze','bluete'], d: 60, w: { _: 'staub', grund: 'blumenmeer' } },
  blumenmeer:   { n: 'Blumenmeer', t: 'Aus einer wurden alle.', m: ['lebt','weiss','pflanze','bluete'] },
  staub:        { n: 'Staub', t: 'Hier endet fast alles. Die unten bauen daraus.', m: ['staub','leicht'] },
};

// Rohdinge in der Reihenfolge, in der sie im Regal stehen. ab: wodurch sie dazukommen.
export const ROHDINGE = ['milch','saft','kartoffel','ei','rhabarber_roh','kohl','salz','raupe','eichel','hut','eisen','brief','geige','honig','harz','farn','muschel','kupfer','zwiebel'];
export const ROHSTUFE = { rhabarber_roh: 'wurzelstock' };
export const rohStufe = r => ROHSTUFE[r] || r;

export const MERKMALE = {
  essbar: 'essbar', trinkbar: 'trinkbar', weiss: 'weiß', frisch: 'frisch', weich: 'weich', sauer: 'sauer', kaese: 'Käse', salzig: 'salzig', gelb: 'gelb', hart: 'hart',
  stinkt: 'stinkt', stein: 'aus Stein', blau: 'blau', lebt: 'lebt', haarig: 'haarig', suess: 'süß', rot: 'rot', wein: 'Wein', edel: 'kostbar', fluessig: 'flüssig',
  glitzert: 'glitzert', erdig: 'erdig', giftig: 'giftig', gruen: 'grün', pflanze: 'eine Pflanze', zerbrechlich: 'zerbrechlich', leicht: 'leicht', leuchtet: 'leuchtet',
  braun: 'braun', samen: 'ein Samen', holz: 'aus Holz', brennt: 'brennbar', metall: 'aus Metall', rost: 'rostig', farbe: 'färbt', stoff: 'zum Anziehen', golden: 'golden',
  klebt: 'klebrig', durchsichtig: 'durchsichtig', schwarz: 'schwarz', klingt: 'klingt', papier: 'aus Papier', rosa: 'rosa', falter: 'ein Falter', salz: 'Salz', bluete: 'eine Blüte', staub: 'Staub',
};

// Das Volk am Grund: Jede Gabe von oben begründet ein neues Zeitalter. Reine Regeln und Texte, ohne Browser.
import { STUFEN, MERKMALE, rohStufe } from './daten.js';
import { WUENSCHE, passt, zufall } from './wuensche.js';
import { rateBei } from './geo.js';
import { reife, erreichbar, belohne, neueWuensche } from './regeln.js';

export const VOLKSRATE = 4000000; // Jahre je Sekunde am Grund
export function neuesVolk() { return { zeitalter: [], gaben: {}, zahl: 0, stufe: 0, stil: 'huette', wunsch: null, nr: 0, jahre: 0, andenken: [], gesehen: false }; }

// Stufe: [Baustil, Name des Zeitalters, was die Chronik darüber sagt]
export const ZEITALTER = {
  milch: ['kaese', 'Das weiße Zeitalter', 'Es regnete Milch. Man erfand den Eimer, dann die Kuh, in dieser Reihenfolge.'],
  dickmilch: ['kaese', 'Das wackelnde Zeitalter', 'Alle Häuser wurden weich gebaut. Bei Erdbeben blieb jedes stehen.'],
  frischkaese: ['kaese', 'Das milde Zeitalter', 'Drei Kriege wurden abgesagt, weil gerade Frühstück war.'],
  lakenkaese: ['kaese', 'Das salzige Zeitalter', 'Man hielt Tränen für ein Gewürz und war seltsam zufrieden.'],
  hartkaese: ['kaese', 'Das Zeitalter der Rinde', 'Die erste Stadtmauer war essbar. Die Belagerung dauerte bis zum Abendbrot.'],
  uraltkaese: ['kaese', 'Das zähe Zeitalter', 'Wer hineinbiss, wurde Zahnarzt.'],
  steinkaese: ['turm', 'Das Zeitalter der Enttäuschung', 'Es sah aus wie Käse. Man gründete die Wissenschaft, um das nie wieder zu erleben.'],
  blaukaese: ['kaese', 'Das Zeitalter der Tür', 'Der Geruch kam von oben. Man erfand die Tür.'],
  wanderkaese: ['kaese', 'Das Zeitalter des Nachbarn', 'Der Käse zog ein. Er grüßt und zahlt pünktlich.'],
  saft: ['flasche', 'Das klebrige Zeitalter', 'Man erfand den Händedruck und kam lange nicht davon los.'],
  most: ['flasche', 'Das blubbernde Zeitalter', 'Man hielt die Bläschen für Gedanken und hörte ihnen zu.'],
  jungwein: ['flasche', 'Das laute Zeitalter', 'Alle redeten gleichzeitig. Daraus entstand das Parlament.'],
  wein: ['flasche', 'Das fröhlichste Jahrhundert', 'Aufzeichnungen fehlen.'],
  grosswein: ['flasche', 'Das Zeitalter der Pause', 'Zum ersten Mal dachte jemand über einen Satz nach, bevor er ihn sagte.'],
  essig: ['flasche', 'Das saure Zeitalter', 'Die Kritik wurde erfunden. Sie hält bis heute an.'],
  weinstein: ['kristall', 'Das funkelnde Zeitalter', 'Man fand Kristalle, die nach alten Festen rochen, und feierte vorsichtshalber mit.'],
  kartoffel: ['huette', 'Das runde Zeitalter', 'Man verehrte sie, dann kochte man sie. Beides half.'],
  keimkartoffel: ['garten', 'Das haarige Zeitalter', 'Frisuren wurden Pflicht.'],
  schrumpel: ['huette', 'Das Zeitalter der Großmutter', 'Sie sah aus wie jemand, den alle kannten. Man hörte auf sie.'],
  kraut: ['garten', 'Das grüne Durcheinander', 'Niemand fand mehr nach Hause. Alle blieben, wo sie waren, und waren zufrieden.'],
  ei: ['kuppel', 'Das Zeitalter der Vorsicht', 'Niemand wusste, was herauskommt. Siebzig Generationen gingen auf Zehenspitzen.'],
  solei: ['flasche', 'Das Zeitalter der Kneipe', 'Erste Kneipe. Zweite Kneipe. Erste Philosophie.'],
  faulei: ['zelt', 'Das große Umziehen', 'Die Stadt liegt seitdem hundert Schritte weiter links.'],
  windei: ['zelt', 'Das leere Zeitalter', 'Innen war nichts. Man erfand die Null und rechnete los.'],
  jahrei: ['laterne', 'Das Zeitalter der Geduld', 'Tausend Jahre sollte man warten. Es war dann doch nur ein Wimpernschlag.'],
  steinei: ['turm', 'Das Zeitalter des Brütens', 'Man setzte sich abwechselnd darauf. Es schlüpfte nichts, aber man lernte sich kennen.'],
  fossilei: ['turm', 'Das Zeitalter der niedrigen Häuser', 'Man berechnete die Größe der Mutter und duckte sich.'],
  kueken: ['huette', 'Das Zeitalter des Riesen', 'Er war gelb, flauschig und an allem interessiert. Man baute Zäune.'],
  huhnvolk: ['laterne', 'Das Zeitalter des Weckers', 'Zum ersten Mal standen alle gleichzeitig auf. Es gefiel niemandem.'],
  eichel: ['garten', 'Das Zeitalter der Aussicht', 'Man setzte sich darunter und wartete auf den Schatten.'],
  taubeichel: ['huette', 'Das Zeitalter der Rassel', 'Sie klapperte. Man nannte es Musik, die Nachbarn nannten es anders.'],
  eichling: ['garten', 'Das Zeitalter des Schattens', 'Zwei Blätter, und schon stritt man um den Platz darunter.'],
  eiche: ['garten', 'Das Zeitalter der Höhe', 'Man zog in die Äste. Wer unten wohnte, galt als altmodisch.'],
  holz: ['huette', 'Das Zeitalter des Stuhls', 'Man konnte sich setzen. Der Fortschritt kam zum Erliegen.'],
  morschholz: ['huette', 'Das Zeitalter der leisen Schritte', 'Alles konnte jederzeit nachgeben. Man wurde höflich.'],
  leuchtholz: ['laterne', 'Das Zeitalter ohne Nacht', 'Es wurde nicht mehr dunkel. Man erfand die Müdigkeit.'],
  steinholz: ['turm', 'Das Zeitalter der Ringe', 'Man zählte sie und kam auf eine Zahl, die man lieber für sich behielt.'],
  eisen: ['kuppel', 'Das Zeitalter des Glücks', 'Ein Hufeisen fiel vom Himmel und traf niemanden. Das war das Glück.'],
  rosteisen: ['kuppel', 'Das quietschende Zeitalter', 'Die Maschinen sangen im Chor. Man nannte es Oper.'],
  ocker: ['huette', 'Das Zeitalter der Bilder', 'Man malte an die Wand, was man nicht verstand. Vor allem zwei riesige Schuhe.'],
  blutstein: ['kristall', 'Das Zeitalter des Schmucks', 'Jeder trug einen Splitter. Wer keinen hatte, erfand die Bescheidenheit.'],
  hut: ['zelt', 'Das Zeitalter unter dem Hut', 'Die ganze Stadt passte darunter. Es war ein gemütliches Jahrtausend.'],
  mottenhut: ['zelt', 'Das Zeitalter der Sterne', 'Durch die Löcher fiel Licht. Man gab jedem Loch einen Namen.'],
  pilzhut: ['laterne', 'Das Zeitalter des Grüßens', 'Jeder Pilz trug einen Hut, jeder Hut trug Pilze. Niemand wusste, wer zuerst grüßt.'],
  steinhut: ['turm', 'Das Zeitalter der Krone', 'Man krönte jemanden damit. Er sitzt noch dort.'],
  harz: ['kristall', 'Das haftende Zeitalter', 'Man blieb, wo man war. Viele Freundschaften gehen darauf zurück.'],
  kopal: ['kristall', 'Das halbgoldene Zeitalter', 'Nicht mehr weich, noch nicht hart. Man nannte es Jugend.'],
  bernstein: ['kristall', 'Das goldene Zeitalter', 'Man sah hindurch und fand die Welt wärmer. Fast alle blieben dabei.'],
  falterkopal: ['kristall', 'Das Zeitalter der Frage', 'Da war jemand drin. Man klopfte und wartete.'],
  falterstein: ['kristall', 'Das Zeitalter des Flügels', 'Man baute ihn nach, aus Papier und Mut. Der neunhundertste Versuch flog.'],
  farn: ['garten', 'Das Zeitalter des Waldes', 'Ein einziges Blatt. Man verlief sich drei Generationen lang darin.'],
  trockenfarn: ['huette', 'Das raschelnde Zeitalter', 'Niemand konnte sich mehr anschleichen. Die Diebe wurden Bäcker.'],
  farnstein: ['turm', 'Das Zeitalter des Abdrucks', 'Man begriff, dass etwas fort sein und trotzdem bleiben kann.'],
  torf: ['kuppel', 'Das warme Zeitalter', 'Zum ersten Mal fror niemand. Man hatte plötzlich Zeit für Unsinn.'],
  kohle: ['kuppel', 'Das Zeitalter des Rauchs', 'Alles fuhr, dampfte und pfiff. Die Wäsche wurde nie wieder weiß.'],
  graphit: ['zelt', 'Das Zeitalter der Post', 'Man konnte schreiben und stritt sich nun auch über größere Entfernungen.'],
  diamant: ['kristall', 'Das klare Zeitalter', 'Das Licht zerfiel in tausend Farben. Man vergaß, worüber man gestritten hatte.'],
  muschel: ['turm', 'Das Zeitalter des Rauschens', 'Man hörte darin ein Meer. Gesehen hatte es keiner, also baute man Boote.'],
  kalkstein: ['turm', 'Das Zeitalter der Treppe', 'Jemand schaute hinauf und sagte: Das können wir auch.'],
  marmor: ['turm', 'Das Zeitalter der Statuen', 'Am Ende gab es mehr Statuen als Leute, und die Statuen stimmten mit ab.'],
  geige: ['zelt', 'Das schreiende Zeitalter', 'Jemand übte. Tausend Jahre lang.'],
  altgeige: ['zelt', 'Das schiefe Zeitalter', 'Alles klang falsch, also tanzte man auch so.'],
  meistergeige: ['laterne', 'Das Zeitalter der Stille', 'Jemand spielte. Danach sagte ein Jahrhundert lang keiner etwas.'],
  brief: ['zelt', 'Das Zeitalter des Rätsels', 'Niemand konnte ihn lesen. Es gibt siebzehn Übersetzungen, alle mit Rezept.'],
  altbrief: ['zelt', 'Das Zeitalter der Liebe', 'Man verstand kein Wort und jedes Gefühl.'],
  urkunde: ['turm', 'Das Zeitalter des Stempels', 'Alles brauchte eine Genehmigung. Auch diese Zeile.'],
  wurzelstock: ['garten', 'Das Zeitalter des Nichtstuns', 'Er lag da. Man bewunderte ihn und tat es ihm gleich.'],
  rhabarber: ['garten', 'Das Zeitalter der Nachtmusik', 'Man hörte ihn wachsen und konnte nicht schlafen. Also sang man mit.'],
  altrhabarber: ['huette', 'Das holzige Zeitalter', 'Man baute Brücken daraus. Sie schmeckten sauer.'],
  kohl: ['garten', 'Das Zeitalter der Schichten', 'Unter jedem Blatt war noch ein Blatt. Man erfand die Verwaltung.'],
  sauerkraut: ['flasche', 'Das Zeitalter der Vorräte', 'Jemand dachte an morgen. Er wurde ausgelacht und dann sehr oft besucht.'],
  faulkohl: ['zelt', 'Das Zeitalter des Fensters', 'Jemand schlug ein Loch in die Wand und atmete. Man baute ihm ein Denkmal, mit Fenster.'],
  raupe: ['garten', 'Das Zeitalter der Straße', 'Wo sie gefressen hatte, konnte man gehen.'],
  puppe: ['huette', 'Das Zeitalter des Umbaus', 'Alle blieben zu Hause, machten die Tür zu und kamen anders wieder heraus.'],
  falter: ['laterne', 'Das Zeitalter des kurzen Wunders', 'Er flog einmal um die Stadt. Davon erzählte man länger, als Sprachen halten.'],
  totfalter: ['zelt', 'Das Zeitalter der Segel', 'Man hob einen Flügel auf, und der Wind nahm ihn mit. Und drei Leute.'],
  schwarm: ['laterne', 'Das Zeitalter des wandernden Himmels', 'Die Sterne gingen spazieren und kamen zum Abendessen.'],
  kupfer: ['kuppel', 'Das Zeitalter des Spiegels', 'Jeder sah sich selbst, verbeult und golden. Alle waren einverstanden.'],
  braunkessel: ['kuppel', 'Das Zeitalter der Suppe', 'Ein Topf für die ganze Stadt. Man redete mit vollem Mund und verstand sich.'],
  gruenkessel: ['kuppel', 'Das Zeitalter der grünen Dächer', 'Erst hielt man es für Moos, dann für Mode.'],
  malachit: ['kristall', 'Das grüne Zeitalter', 'Man baute einen Garten, der nie welkt. Dann vermisste man das Gießen.'],
  salz: ['kristall', 'Das haltbare Zeitalter', 'Nichts verdarb mehr, auch keine Beleidigung.'],
  honig: ['kaese', 'Das langsame Zeitalter', 'Alles floss, aber gemütlich.'],
  zuckerhonig: ['kristall', 'Das süße Zeitalter', 'Man baute Häuser daraus. Die Kinder waren nicht aufzuhalten.'],
  zwiebel: ['garten', 'Der erste Frühling', 'Etwas fing hier unten an. Niemand hatte ein Wort dafür. Jetzt heißt jeder Morgen so.'],
  taubzwiebel: ['huette', 'Das vergessene Zeitalter', 'Man wusste nur noch, dass etwas hätte kommen sollen.'],
  schneeglocke: ['garten', 'Der erste Frühling', 'Etwas war neu. Niemand hatte ein Wort dafür. Jetzt heißt jeder Morgen so.'],
  blumenmeer: ['garten', 'Das Zeitalter ohne Ende', 'Keiner hat es aufgeschrieben. Alle waren draußen.'],
  staub: ['zelt', 'Das Zeitalter des Regenschirms', 'Es rieselte von oben. Man erfand den Schirm, lange vor dem Regen.'],
};
// Staub ist nicht gleich Staub: Es kommt darauf an, was er einmal war
export const STAUBZEIT = {
  milch: ['kaese', 'Das Zeitalter des feinen Pulvers', 'Man rührte es in Wasser. Es schmeckte nach etwas, an das sich niemand erinnern konnte.'],
  kartoffel: ['huette', 'Das mehlige Zeitalter', 'Man buk daraus das erste Brot. Es war rund und hatte Augen.'],
  ei: ['kuppel', 'Das Zeitalter der Schale', 'Unter dem Staub lagen weiße Splitter. Man setzte sie zusammen und bekam eine Kuppel.'],
  rhabarber_roh: ['garten', 'Das Zeitalter der verzogenen Gesichter', 'Jemand probierte den Staub. Danach probierten alle, um das Gesicht zu verstehen.'],
  kohl: ['zelt', 'Das Zeitalter des Windes', 'Man sprach nicht darüber. Alle wussten es.'],
  raupe: ['laterne', 'Das schillernde Zeitalter', 'Der Staub glänzte wie Flügel. Man schminkte sich damit und tanzte bis zum nächsten Zeitalter.'],
  eichel: ['garten', 'Das Zeitalter des großen Versprechens', 'In einer alten Schrift stand: Daraus wird ein Baum. Man goss den Staub vierhundert Jahre lang.'],
  hut: ['zelt', 'Das Zeitalter des Filzes', 'Er legte sich auf jeden Kopf. Seitdem grüßt man sich mit der Hand am Scheitel.'],
  brief: ['turm', 'Das Zeitalter der Buchstaben', 'Zwischen den Flocken lag ein einzelnes L. Man baute eine Sprache darum.'],
  geige: ['laterne', 'Das summende Zeitalter', 'Wenn man den Staub aufwirbelte, klang er noch. Sehr leise, in D.'],
  honig: ['kaese', 'Das klebrig schöne Zeitalter', 'Der Regen schmeckte süß. Man nannte das Wetter gut und meinte es ernst.'],
  farn: ['garten', 'Das Zeitalter der grünen Träume', 'Alle träumten von demselben Wald. Man zeichnete eine Karte davon und verlief sich.'],
  zwiebel: ['garten', 'Das Zeitalter des Beinahe', 'Hier wäre fast etwas gewachsen. Man feiert es trotzdem, jedes Jahr, mit leeren Töpfen.'],
};
export const zeitVon = z => (z.s === 'staub' && STAUBZEIT[z.r]) || ZEITALTER[z.s];
// Zeitalter, in denen nichts von oben kam (nach einer Pause von mir)
export const WARTEZEIT = [
  ['Das Zeitalter des Wartens', 'Es fiel nichts. Man baute eine Uhr ohne Zeiger, um niemanden zu kränken.'],
  ['Das Zeitalter der Zweifler', 'Es hieß, dort oben sei gar niemand. Es wurde ein Fest gefeiert, vorsichtshalber laut.'],
  ['Das Zeitalter der Fernrohre', 'Man sah hinauf und entdeckte eine Tür. Sie war zu.'],
  ['Das Zeitalter der Lieder', 'In allen Strophen kommt eine Kerze vor.'],
  ['Das Zeitalter der Leiter', 'Man begann eine Leiter nach oben. Sie ist jetzt schon höher als der Käse von damals.'],
  ['Das stille Zeitalter', 'Die Kinder fragten jeden Morgen. Die Alten sagten: bald.'],
];
// Was die vorige Gabe mit der neuen zu tun hat: [vorher, jetzt, Satz]
const FOLGEN = [
  ['=', '=', 'Schon wieder. Man hielt es für ein Zeichen und stellte es neben das andere.'],
  ['brennt', 'metall', 'Mit dem Feuer von früher bog man es zurecht. Die erste Maschine machte vor allem Lärm.'],
  ['metall', 'brennt', 'Man steckte es in die alte Maschine. Sie fuhr los, ohne jemanden zu fragen.'],
  ['farbe', 'stein', 'Mit der Farbe von früher malte man ihm ein Gesicht auf. Er ist jetzt ein Nachbar.'],
  ['stein', 'farbe', 'Endlich bekamen die Statuen Gesichter. Sie schauen seitdem etwas überrascht.'],
  ['staub', 'glitzert', 'Unter all dem Staub fiel es erst nach hundert Jahren auf.'],
  ['staub', 'golden', 'Man wischte. Dann wischte man noch einmal, diesmal ehrfürchtig.'],
  ['salz', 'essbar', 'Und Salz war noch da! Es wurde das beste Essen der Geschichte.'],
  ['wein', 'kaese', 'Und Wein war noch da. So begann das Abendessen.'],
  ['kaese', 'wein', 'Und Käse war noch da. So begann das Abendessen.'],
  ['durchsichtig', 'leuchtet', 'Man stellte das alte Glas davor und hatte die erste Lampe.'],
  ['leuchtet', 'durchsichtig', 'Man stellte das alte Leuchten dahinter und hatte das erste Fenster mit Aussicht.'],
  ['schwarz', 'weiss', 'Schwarz hatte man schon. Man erfand das Schachspiel, und es wurde ruhig.'],
  ['weiss', 'schwarz', 'Weiß hatte man schon. Man erfand das Schachspiel, und es wurde ruhig.'],
  ['stinkt', 'stinkt', 'Man hatte sich gerade an den ersten Geruch gewöhnt.'],
  ['klingt', 'klingt', 'Das alte Instrument bekam Gesellschaft. Sie einigten sich auf einen Ton.'],
  ['edel', 'staub', 'Nach all der Pracht war man ehrlich gesagt erleichtert.'],
  // Ab hier nur anhängen: Spielstände merken sich die Nummer. Gesucht wird von hinten, #kennung meint genau dieses Ding.
  ['hart', 'hart', 'Man schlug das Neue gegen das Alte. Gewonnen hat keiner, aber der Klang gefiel.'],
  ['edel', 'edel', 'Zwei Schätze, ein Sockel. Man baute einen zweiten Sockel.'],
  ['stein', 'staub', 'Man hielt es für die Reste des alten Denkmals und sah vorsichtshalber nach. Es stand noch.'],
  ['staub', 'stein', 'Man fegte einen Platz frei und stellte es in die Mitte. Der Besen kam ins Museum.'],
  ['stein', 'essbar', 'Endlich etwas, an dem man sich nicht die Zähne ausbeißt.'],
  ['stein', 'trinkbar', 'Man meißelte zuerst Becher. Es war der fleißigste Tag der Geschichte.'],
  ['essbar', 'trinkbar', 'Zu essen hatte man. Nun stieß man darauf an.'],
  ['trinkbar', 'essbar', 'Zu trinken gab es schon. Jemand schlug vor, Stühle zu erfinden.'],
  ['stein', 'lebt', 'Zwischen all den Steinen lebte plötzlich etwas. Man flüsterte tagelang.'],
  ['lebt', 'stein', 'Das Lebendige vom letzten Mal setzte sich darauf und blieb.'],
  ['stein', 'metall', 'Stein hatte man genug. Nun ließ er sich endlich bearbeiten.'],
  ['stein', 'leuchtet', 'Man sah zum ersten Mal, wie die Statuen nachts gucken, und drehte sie um.'],
  ['stein', 'papier', 'Briefbeschwerer hatte man schon viele. Nun kam endlich der Brief.'],
  ['papier', 'stein', 'Der alte Brief flog immer weg. Nun liegt ein Stein darauf.'],
  ['stinkt', 'bluete', 'Nach dem Geruch vom letzten Mal war man besonders dankbar.'],
  ['weiss', 'rot', 'Auf dem Weiß sieht man das Rot erst richtig. So entstand die erste Fahne.'],
  ['rot', 'gruen', 'Zum Rot kam das Grün. Man erfand die Ampel, lange vor der Straße.'],
  ['gruen', 'rot', 'Zum Grün kam das Rot. Man erfand die Ampel, lange vor der Straße.'],
  ['#kohle', '#graphit', 'Aus dem Ruß wurde Schrift. Der erste Satz lautete: Bitte lüften.'],
  ['#graphit', '#kohle', 'Schreiben konnte man schon. Nun schrieb man Fahrpläne.'],
  ['#kohle', '#diamant', 'Derselbe Stoff wie die Kohle, sagten die Gelehrten. Die Heizer lachten bis zum Abend.'],
  ['#kohle', '#bernstein', 'Nach all dem Rauch sah man die Sonne wieder. Sie war kleiner und stand auf dem Markt.'],
  ['#bernstein', '#kohle', 'Beides brennt, stellte man fest. Beim Goldenen hat man es nur einmal versucht.'],
  ['#ocker', '#graphit', 'Erst die Bilder, dann die Buchstaben. Die Bilder waren ehrlicher.'],
  ['#staub', '#ocker', 'Man mischte das Rot in den Staub. Seitdem haben die Wege Farbe.'],
  ['#staub', '#steinhut', 'Der Hut kam gerade recht. Es rieselte noch immer.'],
  ['#marmor', '#steinhut', 'Endlich ein Hut für die größte Statue. Sie trägt ihn schief.'],
  ['#steinhut', '#marmor', 'Wer die Krone trug, bekam nun ein Denkmal. Es sieht ihm nicht ähnlich.'],
  ['#steinhut', '#fossilei', 'Der Gekrönte sollte sagen, was daraus schlüpft. Er bat um Bedenkzeit.'],
  ['#blutstein', '#steinhut', 'Man setzte den roten Stein in die Krone. Jetzt sieht sie nach etwas aus.'],
  ['#blutstein', '#diamant', 'Zum roten Schmuck kam der klare. Kurz darauf kamen die Elstern.'],
  ['#steinei', '#fossilei', 'Nun hatte man zwei. Das kleine galt fortan als Frühstück.'],
  ['#fossilei', '#steinei', 'Man hielt es für das Kleine vom Großen und stellte beide zusammen.'],
  ['#steinei', '#kalkstein', 'Man baute dem Ei ein Haus. Es ist bis heute das ruhigste der Straße.'],
  ['#steinkaese', '#steinei', 'Zum Käse das Ei. Man deckte den Tisch und wartete höflich, bis es weich wird.'],
  ['#steinkaese', '#salz', 'Man salzte den alten Käse. Er blieb aus Stein, aber man hatte es versucht.'],
  ['#weinstein', '#salz', 'Man streute es an den Rand der Gläser. Das Fest ging weiter.'],
  ['#salz', '#weinstein', 'Haltbar war schon alles. Nun hielten auch die Feste länger.'],
  ['#kalkstein', '#marmor', 'Man baute dieselbe Treppe noch einmal, nur in schön. Die alte benutzt man heimlich weiter.'],
  ['#marmor', '#kalkstein', 'Nach den Statuen baute man endlich Häuser. Die Statuen fanden es übertrieben.'],
  ['#farnstein', '#steinholz', 'Zum Farn kam der Baum. Sonntags ging man jetzt in den Wald, auch wenn er schwieg.'],
  ['#steinholz', '#farnstein', 'Zum Baum kam der Farn. Fertig war der Wald, und keiner musste gießen.'],
  ['#malachit', '#blumenmeer', 'Der Garten aus Stein bekam Besuch von einem echten. Sie verstehen sich.'],
];
const trifftFolge = (x, k) => x[0] === '#' ? x.slice(1) === k : STUFEN[k].m.includes(x);
export function folge(vorher, jetzt, schon = []) { // schon: was die Chronik erst kürzlich erzählt hat, kommt nicht gleich wieder
  if (!STUFEN[vorher] || !STUFEN[jetzt]) return -1; if (vorher === jetzt) return 0;
  for (let i = FOLGEN.length - 1; i > 0; i--) { const [x, y] = FOLGEN[i]; if (trifftFolge(x, vorher) && trifftFolge(y, jetzt) && !schon.some(q => q > 0 && (q === i || WIE[q] === WIE[i]))) return i; } return -1;
}
// Dieselbe Geschichte von zwei Seiten zählt als eine
const WIE = FOLGEN.map(([x, y]) => [x, y].sort().join('+'));
export const folgeSatz = i => FOLGEN[i]?.[2] || '';

// Bitten von unten: was fehlt, welche Merkmale helfen, ab welchem Wohlstand
const BITTEN = [
  [0, ['brennt'], 'Uns ist kalt. Habt ihr dort oben etwas, das brennt?', 'Es brennt! Wir sitzen alle drumherum und reden durcheinander.'],
  [0, ['farbe'], 'Alles hier ist grau. Wir hätten gern etwas, das färbt.', 'Wir haben alles angemalt. Auch Dinge, die sich bewegen.'],
  [0, ['golden'], 'Unsere Königin heiratet und hat nichts Goldenes anzuziehen.', 'Sie hat geglänzt. Der Bräutigam hat vor Rührung fast vergessen, Ja zu sagen.'],
  [0, ['durchsichtig'], 'Wir haben Wände erfunden. Jetzt sehen wir nichts mehr. Gibt es etwas Durchsichtiges?', 'Jetzt haben wir Fenster. Und Vorhänge, wegen der Nachbarn.'],
  [0, ['salzig'], 'Die Suppe schmeckt nach nichts. Etwas Salziges, bitte.', 'Die Suppe schmeckt! Es gab eine zweite. Und eine dritte.'],
  [0, ['weich'], 'Wir schlafen auf Stein. Habt ihr etwas Weiches?', 'Wir haben verschlafen. Alle. Ein ganzes Jahrhundert.'],
  [0, ['gruen'], 'Jemand hat geträumt, es gäbe etwas Grünes. Stimmt das?', 'Es stimmt! Wer davon geträumt hat, ist jetzt im Bürgermeisteramt.'],
  [0, ['rot'], 'Wir haben eine Fahne, aber keine Farbe dafür. Etwas Rotes!', 'Die Fahne ist rot! Wir haben gleich acht davon gemacht. Schaut hin!'],
  [0, ['leicht'], 'Wir möchten fliegen. Womit fängt man an? Mit etwas Leichtem?', 'Wir sind geflogen. Kurz. Aber geflogen.'],
  [0, ['glitzert'], 'Der Nachtwächter langweilt sich. Etwas, das glitzert, würde helfen.', 'Der Nachtwächter zählt jetzt das Funkeln. Er ist bei vier Millionen.'],
  [0, ['erdig'], 'Wir möchten etwas pflanzen und haben nur Fels. Etwas Erdiges, bitte.', 'Es wächst etwas. Wir wissen nicht, was. Wir gießen es trotzdem.'],
  [1, ['stein', 'weiss'], 'Unsere Brücke soll weiß werden, damit man sie im Dunkeln findet. Ein weißer Stein?', 'Man findet die Brücke jetzt im Dunkeln. Vorher fand man sie auch, aber mit dem Knie.'],
  [1, ['schwarz'], 'Es ist hier immer hell. Wir möchten wissen, was schwarz ist.', 'So sieht das also aus. Wir haben uns gleich ein Stück Nacht daraus gebaut.'],
  [1, ['holz'], 'Die Alten erzählen von einem Baum. Können wir ein Stück davon sehen?', 'Die Alten haben daran gerochen und geweint. Dann wollten alle daran riechen.'],
  [1, ['stein', 'edel'], 'Wir bauen ein Rathaus. Der Grundstein darf ruhig etwas hermachen.', 'Das Rathaus steht. Niemand will hinein, alle wollen davorstehen.'],
  [2, ['pflanze'], 'Was ist ein Blatt? Es kommt in all unseren Liedern vor.', 'Das ist ein Blatt! Wir mussten alle Lieder umschreiben. Es stand überall falsch drin.'],
  [2, ['stoff'], 'Unser König ist kahl und friert. Etwas zum Anziehen, für den Kopf.', 'Der König trägt es sogar beim Baden.'],
  [2, ['golden', 'edel'], 'Die Königin feiert Jubiläum. Diesmal bitte etwas Goldenes, das bleibt und kostbar ist.', 'Die Königin hat es angefasst und nichts gesagt. Das kommt sonst nie vor.'],
  [2, ['rot', 'glitzert'], 'Wir brauchen ein Herz für unsere große Uhr. Rot, und es muss glitzern.', 'Die Uhr schlägt. Sie klingt ein wenig verliebt.'],
  [2, ['schwarz', 'weich'], 'Wir haben das Schreiben erfunden und keinen Stift. Schwarz und weich wäre gut.', 'Das hier ist der erste Satz, den wir je geschrieben haben. Gefällt er euch?'],
  [3, ['gruen', 'edel'], 'Der Park braucht einen Mittelpunkt, der nicht welkt. Grün und kostbar.', 'Er steht mitten im Park. Dort treffen sich die Verliebten und die Zerstrittenen.'],
  [3, ['durchsichtig', 'hart', 'glitzert'], 'Die Sternwarte braucht eine Linse. Hart, durchsichtig, und funkeln muss sie auch.', 'Wir haben hinaufgeschaut. Ihr habt ja eine Kerze!'],
  [3, ['stein', 'pflanze'], 'Schickt uns ein Blatt, das nicht verwelkt. Eins aus Stein vielleicht?', 'Es verwelkt wirklich nicht. Wir haben zweitausend Jahre lang nachgesehen.'],
  [3, ['lebt'], 'Ist dort oben noch jemand? Schickt uns etwas, das lebt.', 'Es lebt! Wir sind nicht allein. Wir haben sofort aufgeräumt.'],
  [3, ['klingt'], 'Wir haben die Stille satt. Etwas, das klingt, bitte.', 'Jetzt summen alle. Auch die, die es nicht können.'],
  [3, ['stinkt'], 'Bei uns riecht nichts. Ist das normal? Wir hätten gern einen Vergleich.', 'Danke. Jetzt wissen wir, wie schön es vorher war.'],
  [3, ['suess'], 'Die Kinder haben ein Wort gefunden, das keiner mehr kennt: süß.', 'Das ist es also! Die Kinder haben uns das Wort erklärt.'],
  [4, ['leuchtet', 'lebt'], 'Unsere Lampen sind so tot. Gibt es Licht, das lebt?', 'Wir haben jetzt Lampen, die man streicheln kann.'],
  [4, ['trinkbar', 'edel'], 'Wir haben uns vertragen, alle, zum ersten Mal. Womit stößt man da an?', 'Wir haben angestoßen. Das Geräusch war fast das Beste daran.'],
  [4, ['papier'], 'Schreibt ihr uns auch einmal etwas? Irgendetwas aus Papier.', 'Wir haben es allen vorgelesen. Auch die leeren Stellen.'],
  [4, ['essbar', 'stinkt'], 'Wir haben Mut geübt. Schickt etwas, das stinkt und das man trotzdem essen kann.', 'Drei waren mutig. Nach ihnen sind jetzt Straßen benannt.'],
  [4, ['haarig', 'lebt'], 'Wir hätten gern ein Haustier. Es soll haarig sein.', 'Es heißt Wolke und schläft auf dem Rathaus.'],
];
export const ANDENKEN = [null,
  { id: 'uhr', n: 'Winzige Sanduhr', t: 'Auf jedem Etikett steht jetzt, wie viele Sekunden noch bleiben.' },
  { id: 'docht', n: 'Geflochtener Docht', t: 'Deine Kerze brennt ein Viertel länger.' },
  { id: 'sohlen', n: 'Zwei Filzsohlen', t: 'Damit gehst du ein gutes Stück schneller.' },
  { id: 'gloeckchen', n: 'Glöckchen am Faden', t: 'Es klingelt, sobald etwas Abgestelltes zu einem Wunsch passt.' },
  { id: 'spiegel', n: 'Polierter Splitter', t: 'Er steht hinter deiner Kerze. Sie leuchtet jetzt viel weiter.' },
  { id: 'atlas', n: 'Atlas der Möglichkeiten', t: 'Im Kellerbuch steht jetzt auch, wo die fehlenden Dinge entstehen.' },
  { id: 'krone', n: 'Goldenes Tablett', t: 'Es ist aus zehntausend Kronen gemacht. Sie brauchten sie nicht mehr.' },
];
export const hatAndenken = (stand, id) => stand.volk.andenken.includes(id);

// Freier Fall durch den Schacht: das Ding altert unterwegs durch alle Ebenen.
export function sturz(ding, y0) {
  const d = { ...ding }, er = []; let y = y0, v = 1.5, t = 0; const dt = 1 / 60;
  while (y > -43.9 && t < 9) { v = Math.min(15, v + 9.8 * dt); y -= v * dt; t += dt; for (const w of reife(d, rateBei(Math.max(0, -y)) * dt, 'treppe', [])) er.push({ t, y, zu: w.zu }); }
  return { ding: d, er, t };
}
export const sturzHoehe = (y0, t) => { const g = 9.8, v0 = 1.5, tk = (15 - v0) / g; return t < tk ? y0 - v0 * t - g * t * t / 2 : y0 - v0 * tk - g * tk * tk / 2 - 15 * (t - tk); };
// Was kann beim heutigen Keller überhaupt unten ankommen?
export function ankommend(stand) {
  const da = new Set(); for (const [s, i] of erreichbar(stand)) { const d = sturz({ s, roh: i.roh, a: i.a, st: 0 }, 0).ding; da.add(d.s); if (stand.offen >= 8 && (stand.glas === 'salz' || (STUFEN[s].d || 1e9) >= 1e6)) da.add(s); }
  return da;
}
export function neueBitte(stand) {
  const v = stand.volk, da = [...ankommend(stand)]; const letzte = v.zeitalter.filter(z => z.s).slice(-1)[0]; const geht = BITTEN.map((b, i) => ({ b, i })).filter(({ b, i }) => b[0] <= v.stufe && !(v.alt || []).includes(i) && da.some(s => (s !== 'staub' || da.length < 5) && b[1].every(m => STUFEN[s].m.includes(m))) && !(letzte && b[1].every(m => STUFEN[letzte.s]?.m.includes(m))));
  if (!geht.length) { if (v.alt?.length) { v.alt = []; return neueBitte(stand); } return null; }
  const r = zufall(stand.saat + '/unten/' + v.nr); const hoch = geht.filter(x => x.b[0] >= Math.min(4, v.stufe) - 1); const { b, i } = (hoch.length ? hoch : geht)[Math.floor(r() * (hoch.length || geht.length))];
  v.alt = [...(v.alt || []), i].slice(-10); return { id: 'unten-' + ++v.nr, von: 'unten', unten: true, text: b[2], p: { m: b[1] }, danke: b[3], tipp: rat(stand, b[1], da) };
}
function rat(stand, m, da) {
  const passend = s => m.every(x => STUFEN[s].m.includes(x)), wird = (s, roh, a = 0) => sturz({ s, roh, a, st: 0 }, 0).ding.s; const wie = stand.volk.nr < 2 ? 'Wirf ein Ding von der Treppe in den Schacht. Im Fallen altert es rasend schnell. ' : '';
  const roh = stand.roh.find(r => passend(wird(rohStufe(r), r))); if (roh) return wie + `Versuch es mit ${STUFEN[rohStufe(roh)].n}, frisch aus dem Regal und von ganz oben.`;
  const halb = [...erreichbar(stand)].sort((a, b) => a[1].a - b[1].a).find(([s, i]) => i.a > 0 && s !== 'staub' && passend(wird(s, i.roh, i.a))); if (halb) return wie + `Frisch aus dem Regal wird das nichts. Lass erst ${STUFEN[halb[0]].n} daraus werden${stand.buch[halb[0]] ? '' : `, am Anfang steht ${STUFEN[rohStufe(halb[1].roh)].n}`}, und wirf es dann.`;
  const gut = da.filter(passend); return wie + (gut.length ? `Im Glas altert nichts. Trag ${STUFEN[gut[0]].n} so bis zum Grund.` : 'Das kann dauern. Vielleicht braucht es erst einen tieferen Keller.');
}

// Eine Gabe kommt am Grund an.
export function gib(stand, ding) {
  const v = stand.volk, er = [], w = v.wunsch; const letzte = v.zeitalter.filter(z => z.s).slice(-1)[0]; const bitte = !!w && passt(w, ding), erste = !letzte, neu = !v.gaben[ding.s];
  v.gaben[ding.s] = (v.gaben[ding.s] || 0) + 1; v.zahl++; const e = { s: ding.s, j: v.jahre, f: letzte ? folge(letzte.s, ding.s, v.zeitalter.slice(-24).map(z => z.f)) : -1 }; if (bitte) { e.w = 1; if (w.p.m?.join() === 'rot') v.rot = 1; } if (ding.s === 'staub') e.r = ding.roh; v.zeitalter.push(e); if (v.zeitalter.length > 120) v.zeitalter.shift(); v.stil = zeitVon(e)[0];
  if (bitte) { stand.aktiv = stand.aktiv.filter(x => x !== w.id); stand.neu = stand.neu.filter(x => x !== w.id); v.wunsch = null; v.erfuellt = (v.erfuellt || 0) + 1; }
  let fest = null; for (const id of [...stand.aktiv]) { const f = WUENSCHE.find(w => w.unten && w.id === id); if (f && passt(f, ding)) { stand.aktiv = stand.aktiv.filter(x => x !== id); stand.neu = stand.neu.filter(x => x !== id); stand.erledigt.push(id); belohne(stand, f.lohn, er); if (f.lohn?.ende) stand.ende = true; neueWuensche(stand, er); fest = f; } }
  if (fest?.lohn?.ende) e.f = -1; // Das letzte Zeitalter steht für sich
  if (bitte || erste || fest) { if (v.stufe < 7) { v.stufe++; const a = ANDENKEN[v.stufe]; if (a && !v.andenken.includes(a.id)) { v.andenken.push(a.id); er.push({ art: 'lohn', was: 'andenken', id: a.id }); } } }
  bitteNach(stand);
  return { eintrag: e, zeit: zeitVon(e), folge: folgeSatz(e.f), bitte: bitte ? w : null, neu, erste, fest, er };
}

export function bitteNach(stand) { const v = stand.volk; if (v.wunsch || !v.zahl) return; const b = neueBitte(stand); if (b) { v.wunsch = b; stand.aktiv.push(b.id); stand.neu.push(b.id); } }
export const ORTSGROESSE = ['Ein paar Hütten um ein Feuer', 'Ein Dorf', 'Ein Dorf mit Marktplatz', 'Eine kleine Stadt', 'Eine Stadt mit Türmen', 'Eine große Stadt', 'Eine Hauptstadt', 'Eine Weltstadt, so breit wie ein Wagenrad'];
export const DANKE_UNTEN = ['Genau das! Woher wusstet ihr das?', 'Es kam an! Wir haben drei Tage gefeiert, also ungefähr elftausend Jahre.', 'Danke, ihr großen Schuhe!', 'Die Kinder haben eure Kerze an die Wand gemalt.', 'Wir haben euch ein Denkmal gebaut. Es zeigt eine Hand.', 'Alle haben gewinkt. Habt ihr es gesehen?'];

// Nach einer längeren Pause: Unten ist inzwischen sehr viel geschehen. Dazu ein kleines Fundstück.
export function warteten(stand, ms) {
  const v = stand.volk; if (!v.zahl || !(ms > 0)) return null; const jahre = ms / 1000 * VOLKSRATE; v.jahre += jahre; if (ms < 3600e3) return null; const r = zufall(stand.saat + '/pause/' + Math.round(ms) + v.zahl); const i = Math.floor(r() * WARTEZEIT.length); v.zeitalter.push({ warte: i, j: v.jahre - jahre }); if (v.zeitalter.length > 120) v.zeitalter.shift();
  const frei = [0, 1, 2, 3, 4].map(k => '0.' + k).find(k => !stand.plaetze[k]); let fund = null; if (frei) { const da = [...erreichbar(stand)].filter(([s, i]) => s !== 'staub' && i.a > 0), fremd = da.filter(([s]) => !WUENSCHE.some(w => w.p.s?.includes(s) && !stand.erledigt.includes(w.id))), neu = fremd.filter(([s]) => !stand.buch[s]), alle = neu.length ? neu : fremd.length ? fremd : da; const [s, inf] = alle[Math.floor(r() * alle.length)]; /* am liebsten etwas, das im Kellerbuch noch fehlt */ fund = { s, roh: inf.roh, a: inf.a, st: 0 }; stand.plaetze[frei] = fund; }
  return { jahre, zeit: WARTEZEIT[i], fund, platz: frei };
}
export const merkmalText = m => MERKMALE[m];

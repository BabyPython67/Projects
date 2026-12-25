# Hauch

**Ein Weihnachtsspiel aus Glas und Atem.** Du bläst Christbaumschmuck über einer offenen Flamme, hängst ihn an den Baum einer Familie in Lauscha und legst jedes Jahr ein Stück davon in eine Kiste. Das Spiel beginnt Weihnachten 1847.

- **Spielen (live erst, wenn der Ordner auf `main` übernommen ist):** <https://babypython67.github.io/Projects/spiele/hauch/>
- **Lokal starten:** `cd spiele/hauch && python3 -m http.server 8123`, dann <http://localhost:8123/> öffnen
- **Tests:** `npm test` (braucht Node ab 22 und Playwright mit Chromium), **Messung:** `npm run messung` (etwa drei Minuten)

Rein statisch: kein Bauschritt, kein Konto, keine Schlüssel, keine Anfragen an fremde Server.

## So spielt es sich

- **Linker Daumen: die Flamme.** Finger unter das Glas legen heizt, loslassen nimmt die Flamme weg. Weit oben ist sie schmal und scharf, weiter unten breit und weich.
- **Rechter Daumen: der Atem.** Griff nach oben pustet, nach unten saugt, nach rechts zieht das Glas lang, nach links staucht es.
- Der Kreidestrich zeigt das Muster. Wo er golden wird, sitzt das Glas. Schillert die Wand, ist sie zu dünn und reißt gleich.
- Mit Tastatur: Pfeile oder Maus für die Flamme, `W` `A` `S` `D` für den Atem.
- **Ein Weihnachten** ist ein Baum: Muster wählen, blasen, Haken aussuchen, Wünsche der Familie erfüllen, alles aus einer gemeinsamen Brennzeit. Am Ende brennen null bis vier Kerzen.
- Daneben gibt es ein **Stück des Tages** (für alle gleich, drei Versuche), ein **Werkstattbuch** zum Üben ohne Uhr und Stücke zum **Verschenken per Link**.

## Recherche

Alle Quellen sind über die Websuche gefunden und **geöffnet**. Wo ich nur einen Teil lesen konnte, steht es dabei.

| Quelle | Vermerk | Was ich übernommen habe |
|---|---|---|
| [Deutsches Historisches Museum: Von Glaskugeln und Spinnennetzen](https://www.dhm.de/journal/beitrag/von-glaskugeln-und-spinnennetzen-was-weihnachtsbaumschmuck-erzaehlt) | geöffnet | Christbaumschmuck war schlecht bezahlte Heimarbeit ganzer Familien, deshalb spielst du eine Familie und keinen Künstler. |
| [Museum für Glaskunst Lauscha bei Google Arts & Culture](https://artsandculture.google.com/story/museum-of-glass-art-lauscha/7AUhu6-8Sqd9tA) | geöffnet, gekürzt dargestellt | Silber innen erst ab etwa 1870: Im Spiel gibt es diese Farbe vorher nicht, und spätere Jahre folgen echten Wendepunkten des Handwerks. |
| [Thüringen entdecken: Die Wiege des Christbaumschmucks](https://www.thueringen-entdecken.de/w/die-wiege-des-christbaumschmucks) | geöffnet | Die Legende von 1847 (kein Geld für Nüsse und Äpfel, also aus Glas) ist die erste Partie. |
| [evangelisch.de: Weihnachtsschmuck aus Lauscha](https://www.evangelisch.de/inhalte/153487/12-12-2018/weihnachtsschmuck-aus-glas-aus-lauscha-thueringen) | geöffnet | Tausende verschiedene Formen: Die Muster kommen mit der Zeit dazu, statt von Anfang an alle da zu sein. |
| [Calendar Customs: The Devil's Knell](https://calendarcustoms.com/?p=2535) | geöffnet, abseits der Klassiker | In Dewsbury läutet an Heiligabend ein Schlag für jedes Jahr. Daher kommt der Gedanke, dass jede Partie ein Jahr ist und die Zahl selbst Gewicht hat. |
| [YACHT: 70 Jahre „Gruß an Bord“](https://www.yacht.de/special/menschen/weihnachtsbotschaften-70-jahre-gruss-an-bord-vom-ndr/) | geöffnet, abseits der Klassiker | Weihnachtsgrüße an Menschen, die fehlen: Wer am Baum fehlt, wird im Spiel bemerkt. Und ein Gruß darf hinausgehen, als Stück Glas im Link. |
| [Pichlmair & Johansen: Designing Game Feel](https://arxiv.org/abs/2011.09201) | geöffnet, Zusammenfassung gelesen, abseits der Klassiker | Spielgefühl braucht Feinabstimmung, Verstärkung und Unterstützung; so habe ich die Kernhandlung getrennt voneinander geprüft. |
| [Deterding u. a.: Mastering uncertainty](https://www.frontiersin.org/articles/10.3389/fpsyg.2022.924953/full) | geöffnet, teilweise gelesen, abseits der Klassiker | Freude entsteht, wenn man besser abschneidet als erwartet. Deshalb zeigt das Werkstattbuch die eigene Kurve und meldet Bestwerte je Form. |
| [Brändle, Wu, Schulz: Leveling up fun](https://doi.org/10.1038/s41598-025-14628-2) | geöffnet, Seiten 1–2 gelesen, abseits der Klassiker | Mittlere Schwierigkeit trägt am längsten: Muster werden passend zur Zahl der gespielten Weihnachten gezogen, und der Anspruch folgt den eigenen Ergebnissen. |

Nicht zu öffnen war `museum.wales/articles/1187/Christmas-Traditions/` (HTTP 403), deshalb zählt sie nicht.

## Wie die Idee entstand

**Liste 1, Verben:** 1 läuten, 2 formen, 3 falten, 4 verbinden, 5 reimen, 6 lauschen, 7 balancieren, 8 schleusen, 9 verstecken, 10 tauschen, 11 steuern, 12 abstimmen, 13 schichten, 14 züchten

**Liste 2, ungewohnte Seiten von Weihnachten:** 1 Glasbläser in Lauscha, 2 Mari Lwyd (Reimduell an der Haustür, Wales), 3 Devil's Knell (ein Schlag je Jahr, Dewsbury), 4 Gruß an Bord, 5 Heiligabend in der Telefonvermittlung, 6 Weihnachtspostamt und unzustellbare Briefe, 7 Krippenbauer in Neapel, 8 Parrandas (Feuerwerksduell, Kuba), 9 Mettenschicht der Bergleute, 10 Christbaumschiff über den Michigansee, 11 Spinnennetz am Baum (Ukraine), 12 Wichteln und der Streit um Geschenke, 13 Dienst im Krankenhaus an Heiligabend, 14 der Abbau am Dreikönigstag

**Gewürfelt** mit `shuf -i 1-14 -n 1`, je Liste einmal. Ergebnis: Verb **6 (lauschen)**, Seite **2 (Mari Lwyd)**.

**Die Ideen:**

1. **Das Duell an der Tür** (der gewürfelte Anker): Draußen singt die Pferdeschädel-Truppe, drinnen lauschst du auf Versmaß und Lücken und antwortest im Reim.
2. **Hauch:** Christbaumschmuck in Lauscha blasen, über Generationen einer Familie.
3. **Devil's Knell:** ein Glockenseil führen, sodass der letzte Schlag genau auf Mitternacht fällt.
4. **Gruß an Bord:** als Funker im Rauschen Schiffe finden und Grüße rechtzeitig durchbringen.
5. **Fernamt:** Heiligabend 1955 in der Telefonvermittlung, Stecker, Leitungen und Geduld.
6. **Krippenbauer in Neapel:** Figuren schnitzen und zwischen die Heiligen die Nachbarschaft schmuggeln.
7. **Das Christbaumschiff:** Tannen stapeln und über den winterlichen See bringen.
8. **Wichtelwerkstatt:** Geschenke am Fließband sortieren und ausliefern.

**Gestrichen als naheliegendste: die Wichtelwerkstatt.** Auf Geschenke am Band kommt jeder zuerst, die Handlung ist austauschbar, und mit Paketen statt Geschenken wäre es ein Lagerspiel.

**Warum Hauch und nicht der Anker?** Das Reimduell lebt von gesprochener Sprache. Nach zehn Partien kennt man die Verse, und ob ein Reim gut ist, kann ein Programm nicht ehrlich beurteilen. Vom Würfel geblieben ist das Lauschen: Jedes Stück hat seinen eigenen Ton (großes Glas tief, kleines hell), Flamme und Atem hört man, bevor man sie im Bild sieht. Glasblasen hat dagegen eine Handlung, die man fühlt, die nie zweimal gleich ausgeht und in der man wirklich besser wird. Und die Kugel am Baum ist genau dort erfunden worden.

## Was das Spiel reizvoll macht

- **Fesselnd über Wochen:** Jedes Weihnachten bringt eine andere Mischung aus Baum, Wünschen und Umstand, neue Formen kommen mit den Jahren. Gesammelte Kerzen bringen Werkzeuge, jeweils eins aus dreien. Dazu zieht die Neugier, wie es mit den Leuten am Baum weitergeht, denn sie altern, heiraten und haben eigene Vorlieben.
- **Tiefe zum Meistern:** Das Glas wird gerechnet, nicht abgespielt: 90 Ringe mit Hitze, Wandstärke und Zug. Dünnes Glas kühlt schneller, dickes braucht Geduld, eine ungleichmäßig heiße Wand beult. Es gibt keine richtige Tastenfolge, nur eine ruhigere Hand.
- **Lust zum Weitergeben:** Ein selbst geblasenes Stück lässt sich per Link verschenken und liegt dann beim anderen in der Kiste, mit Namen, Jahr und allen Beulen. Das Stück des Tages ist für alle gleich.
- **Ausbaufähig:** Eine neue Form ist eine Zeile Zahlen, ein neuer Wunsch eine Prüffunktion, ein neuer Umstand ein Eintrag. Alles Weitere (Bild, Ton, Bewertung, Bots) folgt daraus von selbst.

**Was ohne Weihnachten fehlte:** Der Anlass, das Ziel und das Gedächtnis. Der Baum ist das Spielbrett, die Bescherung die Auflösung, und die Kiste funktioniert nur, weil es dieses eine Fest gibt, an dem dieselben Dinge jedes Jahr wieder herausgeholt werden. Als „Glasbläserspiel“ bliebe ein Geschicklichkeitstest ohne Grund, ein krummes Stück aufzuheben.

## Handschrift

Mich lässt nicht los, dass in fast jeder Familie eine Schachtel existiert, in der etwas Hässliches liegt, das niemand wegwerfen darf. Irgendwer hat es gemacht. Davon handelt das Spiel: Dein erstes, schiefes Stück ist später mehr wert als das perfekte vom Vorjahr, weil es öfter am Baum hing.

- **Beulen bleiben.** Was du bläst, wird mit genau seiner Form gespeichert und hängt Jahrzehnte später so wieder da. Es gibt kein fertiges Bild, das deins ersetzt.
- **Menschen als Scherenschnitt.** Keine Gesichter mit Sprechblasen, sondern Schattenrisse, deren Nasen und Kinne sich vererben. Man erkennt eine Enkelin am Profil.
- **Die Chronik redet knapp.** Ein Satz je Jahr, ohne Belehrung. Was wehtut, steht in einem halben Satz und wird nicht erklärt.
- **Der Baum klingt nach dir.** Die Töne der Stücke gehören zu ihrer Form, die Lieder sind alt und gemeinfrei und wechseln mit der Zeit ihre Instrumente.

Wofür ich brenne: dass ein Druck mit dem Daumen sich anfühlt wie Atem in etwas Zerbrechlichem.

## Messung

`node test/messung.mjs 3 30` lässt vier Spielweisen je drei Familien über 30 Weihnachten spielen, mit derselben Glasphysik und denselben Regeln wie im Spiel. „Zufall“ bewegt Flamme und Atem wahllos und wählt Muster und Haken blind. „Neuling“ tut nur, was der Einstieg sagt (hin und her heizen, pusten, am Strich aufhören). „Gute Hand“ schaut, wo Glas fehlt, und heizt dort.

**(a) Zählt Können mehr als Glück? Ja.**

| Spielweise | Punkte im Mittel | mind. 3 Kerzen | 4 Kerzen | Wünsche erfüllt | Güte im Mittel |
|---|---:|---:|---:|---:|---:|
| Zufall | 33 | 0 % | 0 % | 32 % | 8 |
| Neuling | 130 | 4 % | 0 % | 28 % | 60 |
| Gute Hand, blinde Wahl | 289 | 57 % | 16 % | 46 % | 87 |
| Gute Hand, guter Plan | 339 | 77 % | 32 % | 65 % | 87 |

Der gute Bot holt **10,3-mal so viele Punkte** wie der Zufallsspieler (verlangt war das Doppelte). Die Hand zählt am meisten, aber auch das Planen lohnt: 17 % mehr Punkte, und vier Kerzen gelingen doppelt so oft (32 statt 16 %).

**(b) Gibt es nach der zehnten Partie noch Neues? Ja.** Mittel über zehn Familien mit je 60 Weihnachten, gezählt wird, was zum ersten Mal auftaucht:

| Partie | 1–10 | 11–20 | 21–30 | 31–45 | 46–60 |
|---|---:|---:|---:|---:|---:|
| Formen | 19,0 | 7,0 | 5,0 | 4,0 | 5,0 |
| Umstände | 6,0 | 4,4 | 0,8 | 2,0 | 1,7 |
| Wunscharten | 10,4 | 1,5 | 0,1 | 0,0 | 0,0 |
| Wunsch unter neuem Umstand | 22,3 | 25,4 | 20,2 | 25,0 | 22,0 |

Dieselbe Mischung aus Umstand, Baum und Wünschen kam in keiner Partie ein zweites Mal. Zu meistern bleibt noch mehr: Der Neuling schafft bei 1 von 40 Formen „meisterlich“ (ab Güte 92), die gute Hand im Schnitt bei 12. Der Anspruch folgt dabei dem Können: Der Neuling hält sich bei gut einer Kerze (1,6 in Partie 1–5, 1,3 in Partie 21–30), der gute Bot bei rund drei (3,6 und 2,8).

**Grenze der Messung:** Bots messen Regeln, nicht Freude. Ob Partie 30 einen Menschen noch reizt, kann nur ein Mensch sagen.

## Tests

`npm test` führt beides aus, nichts wird übersprungen:

- **18 Logik-Tests:** Formen, Glasphysik, Wünsche, Bescherung, 70 Weihnachten am Stück, Speichern und Laden, Sicherungscode, Geschenklink, und dass jeder Wunsch erfüllbar ist.
- **6 Browser-Tests** im Handy-Format mit echten Touch-Ereignissen: vom Start bis nach der Bescherung, Neuladen, gelöschter Speicher, Sicherungscode auf einem zweiten Gerät, Ton, Geschenk, offline, neue Fassung und sieben Bildschirmgrößen ohne Überstand. Jede Meldung in der Konsole lässt sie scheitern, außer Leistungshinweisen des Grafiktreibers.

## Kritik

Ein frischer Unteragent hat das Spiel ohne meine Begründungen gespielt und beurteilt. Eine Runde, **vor** den Änderungen unten:

| Kriterium | Urteil |
|---|---|
| Einstieg | bestanden |
| Kernhandlung und Tiefe | **nicht bestanden** |
| Abwechslung nach vielen Partien | **nicht bestanden** |
| Weihnachten im Kern | bestanden |
| Optik | **nicht bestanden**, knapp |
| Technik | bestanden |

**Was ich danach geändert habe**, in der Reihenfolge seiner Liste:

1. **Unerfüllbare Wünsche:** Jeder Wunsch wird vorab gegen Formen, Gewichte und Haken geprüft. Zwei leichte Stube-Formen sind neu. Ein Test prüft 25 Familien über je 62 Weihnachten.
2. **Oberster Haken nicht füllbar:** Leichte Formen sind immer im Vorrat, eine Karte passt immer an einen freien Haken, unpassende sind abgedunkelt und beschriftet.
3. **Kerzen ohne Folgen:** Sie sammeln sich, bringen Werkzeuge zur Auswahl und stehen mit dem Bestwert in der Chronik. Alle Wünsche zusammen geben 40 Punkte extra.
4. **Hinweis aufs Ziehen vor der Zeit:** Im ersten Jahr steht dort jetzt ein Rat, den man befolgen kann.
5. **Vierte Kerze im ersten Jahr:** Grenze gesenkt, Einschmelzen erlaubt.
6. **Warnung vor dem Reißen:** Dünnes Glas schillert auch in der Glut wie Seifenhaut und bekommt feine Sprünge.
7. **Verdeckter Baum:** Er leuchtet erst in Ruhe, im Hochformat lässt sich das Blatt wegklappen, im Querformat steht die Familie neben dem Baum.
8. **Steigende Ansprüche:** Sie folgen jetzt den eigenen Ergebnissen.
9. **Ab Partie 40 nichts Neues:** Sieben Formen und vier Umstände für die späten Jahre, dazu wechselnde Tapeten.
10. **Kleinere Überdeckungen:** Fenster kleiner und versetzt, Haken weiter innen, Brennerfuß im Querformat ganz im Bild.
11. **Kiste vergaß still:** Der Spieler entscheidet, was geht.
12. **Holpriger Satz:** berichtigt.

Eine zweite Runde gab es nicht. Ob die drei durchgefallenen Kriterien jetzt bestünden, ist also **nicht unabhängig bestätigt**.

<details>
<summary>Vorsicht, verrät spätere Inhalte: der ganze Bericht</summary>

[kritik.md](kritik.md)

</details>

## Prüfen auf dem iPad

1. Adresse in **Safari** öffnen. Auf dem Titel „Mit Ton anfangen“ tippen. Kein Ton? Lautlos-Modus im Kontrollzentrum prüfen.
2. **Einstieg:** Kommst du ohne diese Anleitung bis zur ersten Bescherung? Fühlt sich der rechte Griff unter dem Daumen richtig an? In den Einstellungen lässt er sich nach links legen.
3. **Zwei Finger gleichzeitig:** Flamme halten und dabei pusten. Es darf nichts zoomen, markieren oder scrollen.
4. **Hoch- und Querformat** mitten in einem Stück wechseln: Das Glas muss bleiben, nichts darf über den Rand stehen.
5. **App ablegen:** Teilen, dann „Zum Home-Bildschirm“. Die App hat einen eigenen Speicher: vorher in Safari unter „Einstellungen und Sicherung“ den Code kopieren, in der App auf dem ersten Bildschirm „Ich habe einen Sicherungscode“ antippen und einfügen.
6. **Flugmodus** an, App neu öffnen: Sie muss starten und weiterspielen.
7. **Unterbrechung:** Mitten im Blasen zum Home-Bildschirm wechseln und zurück. Die Uhr muss stehen.
8. **Ton anhören:** Passen Flamme, Atem und Musik zusammen, ist etwas zu laut oder nervt es nach zehn Minuten?

**Was in meiner Umgebung nicht ging:** Es gab kein echtes iPad und kein Safari, geprüft ist mit Chromium in iPad- und Handygröße samt echter Touch-Ereignisse. Ton konnte ich nicht hören, nur messen. Beides steht deshalb oben in der Liste.

## Ehrliche Einschätzung

- **Fesselnd über Wochen: trägt vermutlich, unbewiesen.** Neues gibt es bis über Partie 45 hinaus, und Kerzen haben jetzt Folgen. Ob das Menschen hält, weiß ich nicht: Gespielt haben bisher nur Bots und ein Kritiker, und der fand den Antrieb vor den Änderungen zu schwach. Nach Partie 60 bleiben Meisterschaft, Stück des Tages und die Familie.
- **Tiefe zum Meistern: Die Hand trägt, der Plan ist schwächer.** Das Blasen ist der beste Teil des Spiels. Kluges Planen bringt nur 17 % mehr Punkte, wer gut bläst, kommt auch ohne weit.
- **Lust zum Weitergeben: nett, aber klein.** Geschenklink und Stück des Tages funktionieren, eine gemeinsame Rangliste fehlt ohne Server.
- **Ausbaufähig: trägt.** Neun Formen, vier Umstände und acht Werkzeuge kamen nach der Kritik an einem Stück dazu.
- **Weihnachten im Kern: trägt.** Das hat auch der Kritiker so gesehen.
- **Handschrift: Die Kiste, die Scherenschnitte und die Chronik tragen.** Schwächer sind die Reaktionen bei der Bescherung, die sich nach einigen Partien wiederholen. Und die Rührung über ein altes, krummes Stück braucht Zeit: Wer nach drei Partien aufhört, erlebt sie nie.

**Was bis zur Veröffentlichung fehlt:** ein Durchgang auf einem echten iPad (Ton, Bildrate, Gefühl des Griffs) und zwei, drei Menschen, die ohne Erklärung anfangen. Danach würde ich zuerst die Stärke von Hitze und Atem nachstellen, denn die ist bisher nur an Bots geeicht.

## Entscheidungen

- **Echtzeit-Physik statt Zeitleiste.** Beim Bauen stellte sich heraus, dass ein Neuling anfangs bei jeder Form 0 von 100 erreichte. Danach heizt die Flamme stärker, das Glas fällt langsamer zusammen, und runde Formen gelingen ganz ohne Ziehen. Das prüft jetzt ein Test.
- **Der Grund steht dabei.** Nach jedem Stück liegt das Muster über dem Glas, dazu ein Satz, wo und warum es abweicht.
- **Uhr nur beim Blasen.** Nachdenken am Baum kostet nichts.
- **Echte Aufnahmen statt Synthese** für Klang und Instrumente, die Lieder spielt das Programm live, je Zeit mit anderem Instrument.
- **Speicher doppelt:** `localStorage` und IndexedDB, der jüngere Stand gewinnt. Dazu der Sicherungscode mit Prüfsumme.
- **Neue Fassungen:** Der Service Worker holt das Programm zuerst aus dem Netz und nur offline aus dem Speicher. Bei jeder Veröffentlichung `FASSUNG` in `sw.js` erhöhen, dann räumt er alte Dateien weg.
- **Lautstärke** gemessen mit `ffmpeg ebur128`: Titel −21,0, Werkstatt −22,0, Bescherung −20,0 LUFS, Spitzen unter −5,8 dBFS. Absichtlich etwas leiser als üblich.
- **Anspruch nach Können:** Nach starken Weihnachten steigt er, nach mageren sinkt er, damit langsam Lernende nicht immer schlechter dastehen.
- **Volle Kiste:** 36 Stücke passen hinein. Was gehen muss, entscheidet der Spieler.
- **Historie:** Die Familie ist erfunden. Die Legende von 1847 ist eine Legende; der älteste belegte Auftrag für Christbaumkugeln stammt von 1848.

<details>
<summary>Vorsicht, verrät spätere Inhalte: Umstände, Generationen, Finale</summary>

- **Umstände ab Partie 4:** Die Katze, Strenger Frost, Knappes Gas, Dunkle Stube, Besuch, Neuer Brenner, Zugluft, Bestellung, Eingeschneit, Leere Farbtöpfe, Kleine Hände, Stiller Abend. Später kommen Modefarbe (ab 1955), Das Fernsehen kommt (1967), Billiges Rohglas (1976) und Videoanruf (2006) dazu.
- **Nachfolge:** Ab 61 gibt der Meister den Brenner ab. Du wählst aus bis zu drei Anwärtern mit verschiedenen Talenten. Wer viele Wünsche erfüllt bekam, steht dir näher und wird eher angeboten.
- **Geschichte:** Kriege, Teilung und Wende kommen in der Chronik vor. Wer im Krieg ist, fehlt am Baum, und nicht alle kommen zurück.
- **Formen nach Zeit:** Luftschiff, Mikrofon, Rakete, Fernsehturm, Diskokugel und der Wichtel von 2024 kommen erst, wenn ihre Zeit da ist.
- **Werkzeuge:** bei 6, 10, 16, 25, 36, 50, 68 und 90 gesammelten Kerzen.
- **Tapeten:** Die Stube wird alle paar Jahrzehnte neu tapeziert.
- **Finale 2026:** Die Kiste wird geöffnet, das älteste erhaltene Stück gezeigt und du sollst eins verschenken. Danach geht es endlos weiter, ein Jahr je Partie.

</details>

## Klänge, Schriften, Lizenzen

Alles liegt im Ordner. Zugeschnitten mit `werkzeuge/klaenge.py`.

| Dateien | Quelle | Lizenz |
|---|---|---|
| `v*` Vibraphon, `g*` Glockenspiel, `p*` Klavier, `z*` Gitarre, `c*` Cello | [University of Iowa, Musical Instrument Samples](https://theremin.music.uiowa.edu/) | frei nutzbar ohne Einschränkung laut Anbieter |
| `flamme`, `atem`, `wind`, `zuend`, `bruch0–2`, `glasglocke` | Archive.org: [SSE_Library_AIR](https://archive.org/details/SSE_Library_AIR), [WIND](https://archive.org/details/SSE_Library_WIND), [FIRE](https://archive.org/details/SSE_Library_FIRE), [GLASS](https://archive.org/details/SSE_Library_GLASS), [BELLS](https://archive.org/details/SSE_Library_BELLS) | CC0 |
| `kamin` | [Piotrek Zyla, radio aporee](https://archive.org/details/aporee_60408_69385) | Public Domain Mark |
| `schnurren` | [Doro-Koeln, radio aporee](https://archive.org/details/aporee_20028_23325), gekürzt und als Schleife überblendet | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), gilt auch für die bearbeitete Datei |
| `kirche` | [Frank Schulte, radio aporee](https://archive.org/details/aporee_2164_3109), gekürzt | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), gilt auch für die bearbeitete Datei |
| Schriften Grenze und Grenze Gotisch | Omnibus-Type | SIL Open Font License 1.1, Texte in `schrift/` |

Die Lieder sind gemeinfreie Weisen, vom Programm selbst gespielt. Alle Bilder zeichnet das Programm.
